import React, { useMemo, useState } from 'react';
import { Bluetooth, Smartphone, Usb, X } from 'lucide-react';
import { encodeEscPos, encodeTspl } from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';
import {
  detectHardwareCapabilities,
  openRawBtAndroid,
  printViaWebBluetooth,
  printViaWebSerial,
  printViaWebUsb,
} from '../utils/hardwarePrint';

export const HardwarePrintModal: React.FC = () => {
  const {
    document: doc,
    hardwareModalOpen,
    ditheredBitmaps,
    setHardwareModalOpen,
    showToast,
  } = useStudioStore();

  const [baudRate, setBaudRate] = useState(9600);
  const [busy, setBusy] = useState<string | null>(null);
  const [statusLog, setStatusLog] = useState<string | null>(null);

  const caps = useMemo(() => detectHardwareCapabilities(), []);

  const payload = useMemo(() => {
    if (doc.mode === 'label') {
      const tspl = encodeTspl(doc.label);
      return {
        label: `TSPL2 • ${tspl.labelCount} label(s) • ${tspl.totalBytes} bytes`,
        bytes: tspl.bytes,
      };
    }
    const bitmapMap: Record<string, (typeof ditheredBitmaps)[string]['bitmap']> = {};
    for (const [k, v] of Object.entries(ditheredBitmaps)) bitmapMap[k] = v.bitmap;
    const enc = encodeEscPos(doc, { bitmaps: bitmapMap });
    return {
      label: `ESC/POS • ${doc.paper.widthMm}mm • ${enc.totalBytes} bytes`,
      bytes: enc.bytes,
    };
  }, [doc, ditheredBitmaps]);

  if (!hardwareModalOpen) return null;

  const runAdapter = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    setStatusLog(`Connecting via ${name}...`);
    try {
      await fn();
      setStatusLog(`Sent ${payload.bytes.length} bytes via ${name}.`);
      showToast(`Printed via ${name}`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatusLog(`Error: ${msg}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="ts-modal-backdrop"
      id="ts-hardware-modal"
      onClick={() => setHardwareModalOpen(false)}
    >
      <div className="ts-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ts-modal-header">
          <div>
            <h2 className="ts-modal-title">Direct Hardware Test Print</h2>
            <span style={{ fontSize: 11, color: 'var(--ts-text-secondary)', fontFamily: 'var(--ts-font-mono)' }}>
              {payload.label}
            </span>
          </div>
          <button
            type="button"
            className="ts-icon-btn"
            onClick={() => setHardwareModalOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <div className="ts-modal-body">
          <div className="ts-hw-card">
            <div className="ts-hw-info">
              <div className="ts-hw-name">
                <Usb size={14} />
                Web Serial (Recommended)
                <span className={`ts-status-pill ${caps.webSerial ? 'ok' : 'na'}`}>
                  {caps.webSerial ? 'Supported' : 'Chromium only'}
                </span>
              </div>
              <span className="ts-hw-desc">
                USB-Serial &amp; Bluetooth SPP COM ports. No WinUSB driver swap required.
              </span>
              <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 10.5, color: 'var(--ts-text-tertiary)' }}>Baud:</span>
                <select
                  className="ts-select"
                  style={{ height: 24, fontSize: 11 }}
                  value={baudRate}
                  onChange={(e) => setBaudRate(Number(e.target.value))}
                >
                  <option value={9600}>9600</option>
                  <option value={19200}>19200</option>
                  <option value={38400}>38400</option>
                  <option value={115200}>115200</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              className="ts-btn primary"
              disabled={!caps.webSerial || busy !== null}
              onClick={() => void runAdapter('Web Serial', () => printViaWebSerial(payload.bytes, baudRate))}
            >
              {busy === 'Web Serial' ? 'Sending...' : 'Test Print'}
            </button>
          </div>

          <div className="ts-hw-card">
            <div className="ts-hw-info">
              <div className="ts-hw-name">
                <Bluetooth size={14} />
                Web Bluetooth (BLE)
                <span className={`ts-status-pill ${caps.webBluetooth ? 'ok' : 'na'}`}>
                  {caps.webBluetooth ? 'Supported' : 'Chromium only'}
                </span>
              </div>
              <span className="ts-hw-desc">
                Streams 100-byte MTU chunks to portable BLE 58mm / label printers.
              </span>
            </div>
            <button
              type="button"
              className="ts-btn"
              disabled={!caps.webBluetooth || busy !== null}
              onClick={() => void runAdapter('Web Bluetooth', () => printViaWebBluetooth(payload.bytes))}
            >
              {busy === 'Web Bluetooth' ? 'Sending...' : 'Connect'}
            </button>
          </div>

          <div className="ts-hw-card">
            <div className="ts-hw-info">
              <div className="ts-hw-name">
                <Usb size={14} />
                WebUSB (Direct Class 7)
                <span className={`ts-status-pill ${caps.webUsb ? 'ok' : 'na'}`}>
                  {caps.webUsb ? 'Supported' : 'Chromium only'}
                </span>
              </div>
              <span className="ts-hw-desc">
                Note: On Windows, default printer drivers may lock the USB interface (use Serial/Print instead).
              </span>
            </div>
            <button
              type="button"
              className="ts-btn"
              disabled={!caps.webUsb || busy !== null}
              onClick={() => void runAdapter('WebUSB', () => printViaWebUsb(payload.bytes))}
            >
              {busy === 'WebUSB' ? 'Sending...' : 'Connect'}
            </button>
          </div>

          <div className="ts-hw-card">
            <div className="ts-hw-info">
              <div className="ts-hw-name">
                <Smartphone size={14} />
                RawBT Intent (Android POS)
                <span className="ts-status-pill ok">Always Ready</span>
              </div>
              <span className="ts-hw-desc">
                Opens raw ESC/POS / TSPL payload directly inside the RawBT Android app.
              </span>
            </div>
            <button
              type="button"
              className="ts-btn"
              onClick={() => {
                openRawBtAndroid(payload.bytes);
                showToast('Launched RawBT intent URI', 'info');
              }}
            >
              Send RawBT
            </button>
          </div>

          {statusLog && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '6px',
                background: statusLog.startsWith('Error') ? 'var(--ts-danger-bg)' : 'var(--ts-surface-active)',
                color: statusLog.startsWith('Error') ? 'var(--ts-danger)' : 'var(--ts-accent)',
                fontFamily: 'var(--ts-font-mono)',
                fontSize: 11,
              }}
            >
              {statusLog}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
