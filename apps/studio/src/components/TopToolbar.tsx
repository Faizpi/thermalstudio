import React, { useEffect, useRef, useState } from 'react';
import {
  Barcode,
  ChevronDown,
  Download,
  FileJson,
  FilePlus2,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  Printer,
  ReceiptText,
  Redo2,
  Sparkles,
  Tag,
  Undo2,
  Upload,
  Usb,
} from 'lucide-react';
import {
  LABEL_SIZE_PRESETS,
  PRESETS,
  validateDocument,
  type BlankDocumentKind,
} from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';
import { exportLabelSheetPng, exportReceiptPng } from '../utils/pngExport';
import { triggerDirectPrint } from '../utils/printSheet';
import { createShareUrl } from '../utils/shareUrl';

const BLANK_OPTIONS: Array<{
  kind: BlankDocumentKind;
  id: string;
  title: string;
  sub: string;
  badge: string;
  isLabel?: boolean;
}> = [
  {
    kind: 'receipt-58',
    id: 'new-blank-receipt-58',
    title: 'Blank Receipt (58mm)',
    sub: 'Kosong / mulai dari awal (32 col)',
    badge: '58mm',
  },
  {
    kind: 'receipt-80',
    id: 'new-blank-receipt-80',
    title: 'Blank Receipt (80mm)',
    sub: 'Kosong / mulai dari awal (48 col)',
    badge: '80mm',
  },
  {
    kind: 'receipt-starter-58',
    id: 'new-blank-receipt-starter-58',
    title: 'Minimal POS Starter',
    sub: 'Header + 1 Item + Totals + Cut',
    badge: 'Starter',
  },
  {
    kind: 'label-70x40',
    id: 'new-blank-label',
    title: 'Blank Sticker Label',
    sub: 'Stiker kosong (custom mm & CSV)',
    badge: 'Label',
    isLabel: true,
  },
];

export const TopToolbar: React.FC = () => {
  const {
    document: doc,
    activePresetId,
    labelViewMode,
    ditheredBitmaps,
    past,
    future,
    setMode,
    loadPreset,
    createBlank,
    importDocument,
    setPaperWidth,
    setPaperFont,
    updateLabelConfig,
    setHardwareModalOpen,
    showToast,
    undo,
    redo,
  } = useStudioStore();

  const [openMenu, setOpenMenu] = useState<'new' | 'preset' | 'json' | 'png' | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const barRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, []);

  const currentPreset = PRESETS.find((p) => p.id === activePresetId);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'thermal-template'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setOpenMenu(null);
    showToast('Template JSON exported', 'success');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = validateDocument(parsed);
      if (!result.ok) {
        showToast(result.errors[0] || 'Invalid JSON schema', 'warning');
        return;
      }
      importDocument(result.document);
    } catch {
      showToast('Failed to parse JSON file', 'warning');
    }
    setOpenMenu(null);
  };

  const handleCopyShareLink = async () => {
    const { url, logoStripped } = createShareUrl(doc);
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        logoStripped
          ? 'Share link copied (large logo stripped to keep URL short)'
          : 'Shareable link copied to clipboard',
        logoStripped ? 'warning' : 'success',
      );
    } catch {
      showToast('Could not copy link automatically', 'warning');
    }
    setOpenMenu(null);
  };

  const handleExportPng = async (withPaperEdge: boolean) => {
    setOpenMenu(null);
    if (doc.mode === 'label') {
      await exportLabelSheetPng(doc, labelViewMode === 'batch');
      showToast('Exported label sheet PNG', 'success');
    } else {
      await exportReceiptPng(doc, { withPaperEdge, bitmaps: ditheredBitmaps });
      showToast(
        withPaperEdge ? 'Exported paper-edge PNG (@2x)' : 'Exported clean flat PNG (@2x)',
        'success',
      );
    }
  };

  return (
    <header ref={barRef} className="ts-topbar" id="ts-topbar">
      {/* Left: Brand + Dual Mode + Prominent New Blank CTA */}
      <div className="ts-topbar-left">
        <div className="ts-brand">
          <img src="./logo.png" alt="Thermal Studio" className="ts-brand-logo" />
          <h1 className="ts-brand-title">Thermal Studio</h1>
          <span className="ts-brand-badge">OSS</span>
        </div>

        <div className="ts-segmented" role="tablist" aria-label="Document mode">
          <button
            id="btn-mode-receipt"
            type="button"
            className={`ts-seg-btn ${doc.mode === 'receipt' ? 'active' : ''}`}
            onClick={() => setMode('receipt')}
          >
            <ReceiptText size={13} />
            Receipt
          </button>
          <button
            id="btn-mode-label"
            type="button"
            className={`ts-seg-btn ${doc.mode === 'label' ? 'active' : ''}`}
            onClick={() => setMode('label')}
          >
            <Tag size={13} />
            Label
          </button>
        </div>

        <div className="ts-dropdown">
          <button
            id="btn-new-blank"
            type="button"
            className="ts-btn accent-soft"
            onClick={() => setOpenMenu(openMenu === 'new' ? null : 'new')}
            title="Start a custom receipt or barcode label from scratch"
          >
            <FilePlus2 size={13} />
            <span>New Blank</span>
            <ChevronDown size={12} />
          </button>

          {openMenu === 'new' && (
            <div className="ts-menu left" id="menu-new-blank" style={{ minWidth: 274 }}>
              <div className="ts-menu-section-title">Buat Sendiri dari Awal</div>
              {BLANK_OPTIONS.map((opt) => (
                <button
                  key={opt.kind}
                  id={opt.id}
                  type="button"
                  className="ts-menu-item"
                  onClick={() => {
                    createBlank(opt.kind);
                    setOpenMenu(null);
                  }}
                >
                  <span
                    className="ts-layer-icon"
                    style={{ width: 26, height: 26, flexShrink: 0, color: 'var(--ts-accent)' }}
                  >
                    {opt.isLabel ? (
                      <Barcode size={14} />
                    ) : opt.kind === 'receipt-starter-58' ? (
                      <LayoutTemplate size={14} />
                    ) : (
                      <FilePlus2 size={14} />
                    )}
                  </span>
                  <div className="ts-menu-item-meta">
                    <span>{opt.title}</span>
                    <span className="ts-menu-item-sub">{opt.sub}</span>
                  </div>
                  <span className="ts-pill-tag">{opt.badge}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Center: Preset + Paper / Label Hardware Dimensions */}
      <div className="ts-topbar-center ts-hide-mobile">
        <div className="ts-dropdown">
          <button
            id="btn-preset-dropdown"
            type="button"
            className="ts-btn"
            onClick={() => setOpenMenu(openMenu === 'preset' ? null : 'preset')}
          >
            <Sparkles size={13} style={{ color: 'var(--ts-accent)' }} />
            <span>{currentPreset ? currentPreset.label : doc.name}</span>
            <ChevronDown size={13} style={{ color: 'var(--ts-text-tertiary)' }} />
          </button>

          {openMenu === 'preset' && (
            <div className="ts-menu left" style={{ minWidth: 282 }}>
              <div className="ts-menu-section-title">Start From Scratch</div>
              <button
                type="button"
                className="ts-menu-item"
                onClick={() => {
                  createBlank('receipt-58');
                  setOpenMenu(null);
                }}
              >
                <span className="ts-layer-icon" style={{ width: 26, height: 26, flexShrink: 0, color: 'var(--ts-accent)' }}>
                  <FilePlus2 size={14} />
                </span>
                <div className="ts-menu-item-meta">
                  <span>Blank Receipt (58mm)</span>
                  <span className="ts-menu-item-sub">Start empty with quick-add blocks</span>
                </div>
                <span className="ts-pill-tag">58mm</span>
              </button>
              <button
                type="button"
                className="ts-menu-item"
                onClick={() => {
                  createBlank('label-70x40');
                  setOpenMenu(null);
                }}
              >
                <span className="ts-layer-icon" style={{ width: 26, height: 26, flexShrink: 0, color: 'var(--ts-accent)' }}>
                  <Barcode size={14} />
                </span>
                <div className="ts-menu-item-meta">
                  <span>Blank Label (70×40mm)</span>
                  <span className="ts-menu-item-sub">Custom sticker fields &amp; CSV batch</span>
                </div>
                <span className="ts-pill-tag">Label</span>
              </button>
              <div className="ts-menu-sep" />
              <div className="ts-menu-section-title">Ready-to-Use Presets</div>
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  id={`preset-item-${preset.id}`}
                  type="button"
                  className={`ts-menu-item ${activePresetId === preset.id ? 'active' : ''}`}
                  onClick={() => {
                    loadPreset(preset.id);
                    setOpenMenu(null);
                  }}
                >
                  <span
                    className="ts-layer-icon"
                    style={{ width: 26, height: 26, flexShrink: 0 }}
                  >
                    {preset.document.mode === 'label' ? (
                      <Barcode size={14} />
                    ) : (
                      <ReceiptText size={14} />
                    )}
                  </span>
                  <div className="ts-menu-item-meta">
                    <span>{preset.label}</span>
                    <span className="ts-menu-item-sub">{preset.subtitle}</span>
                  </div>
                  <span className="ts-pill-tag">{preset.badge}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ts-vdiv" />

        {doc.mode === 'receipt' ? (
          <>
            <div className="ts-segmented compact" aria-label="Paper width">
              <button
                id="btn-paper-58"
                type="button"
                className={`ts-seg-btn ${doc.paper.widthMm === 58 ? 'active' : ''}`}
                onClick={() => setPaperWidth(58)}
              >
                58mm
              </button>
              <button
                id="btn-paper-80"
                type="button"
                className={`ts-seg-btn ${doc.paper.widthMm === 80 ? 'active' : ''}`}
                onClick={() => setPaperWidth(80)}
              >
                80mm
              </button>
            </div>
            <div className="ts-segmented compact" aria-label="ESC/POS Font">
              <button
                id="btn-font-a"
                type="button"
                className={`ts-seg-btn ${doc.paper.font === 'A' ? 'active' : ''}`}
                onClick={() => setPaperFont('A')}
                title="Font A (Standard 12x24): 32 col on 58mm / 48 col on 80mm"
              >
                Font A
              </button>
              <button
                id="btn-font-b"
                type="button"
                className={`ts-seg-btn ${doc.paper.font === 'B' ? 'active' : ''}`}
                onClick={() => setPaperFont('B')}
                title="Font B (Condensed 9x17): 42 col on 58mm / 64 col on 80mm"
              >
                Font B
              </button>
            </div>
          </>
        ) : (
          <div className="ts-segmented compact" aria-label="Label size presets">
            {LABEL_SIZE_PRESETS.map((sz) => {
              const active =
                doc.label.widthMm === sz.widthMm && doc.label.heightMm === sz.heightMm;
              return (
                <button
                  key={sz.id}
                  id={`btn-label-size-${sz.id}`}
                  type="button"
                  className={`ts-seg-btn ${active ? 'active' : ''}`}
                  onClick={() =>
                    updateLabelConfig({
                      widthMm: sz.widthMm,
                      heightMm: sz.heightMm,
                      gapMm: sz.gapMm,
                    })
                  }
                >
                  {sz.widthMm}×{sz.heightMm}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Undo/Redo, JSON, Hardware Print, PNG, Print */}
      <div className="ts-topbar-right">
        <div className="ts-hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            id="btn-undo"
            type="button"
            className="ts-icon-btn"
            disabled={past.length === 0}
            onClick={undo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={15} />
          </button>
          <button
            id="btn-redo"
            type="button"
            className="ts-icon-btn"
            disabled={future.length === 0}
            onClick={redo}
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 size={15} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImportJson(file);
            e.target.value = '';
          }}
        />

        <div className="ts-dropdown ts-hide-mobile">
          <button
            id="btn-json-menu"
            type="button"
            className="ts-btn"
            onClick={() => setOpenMenu(openMenu === 'json' ? null : 'json')}
          >
            <FileJson size={13} />
            JSON
          </button>
          {openMenu === 'json' && (
            <div className="ts-menu">
              <button
                id="btn-import-json"
                type="button"
                className="ts-menu-item"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={13} />
                Import template .json
              </button>
              <button
                id="btn-export-json"
                type="button"
                className="ts-menu-item"
                onClick={handleExportJson}
              >
                <Download size={13} />
                Export template .json
              </button>
              <div className="ts-menu-sep" />
              <button
                id="btn-copy-share-url"
                type="button"
                className="ts-menu-item"
                onClick={() => void handleCopyShareLink()}
              >
                <Link2 size={13} />
                Copy shareable URL
              </button>
            </div>
          )}
        </div>

        <button
          id="btn-hardware-print"
          type="button"
          className="ts-btn ts-hide-mobile"
          onClick={() => setHardwareModalOpen(true)}
          title="Direct hardware print via Web Serial, Web Bluetooth, WebUSB, or RawBT"
        >
          <Usb size={13} />
          USB / BT
        </button>

        <div className="ts-dropdown ts-hide-mobile">
          <button
            id="btn-export-png-menu"
            type="button"
            className="ts-btn"
            onClick={() => setOpenMenu(openMenu === 'png' ? null : 'png')}
          >
            <ImageIcon size={13} />
            PNG
            <ChevronDown size={12} style={{ color: 'var(--ts-text-tertiary)' }} />
          </button>
          {openMenu === 'png' && (
            <div className="ts-menu">
              <button
                id="btn-export-png-paper"
                type="button"
                className="ts-menu-item"
                onClick={() => void handleExportPng(true)}
              >
                <ImageIcon size={13} />
                {doc.mode === 'label' ? 'Export Label Sheet PNG' : 'Realistic Paper Edge PNG'}
              </button>
              {doc.mode === 'receipt' && (
                <button
                  id="btn-export-png-flat"
                  type="button"
                  className="ts-menu-item"
                  onClick={() => void handleExportPng(false)}
                >
                  <Download size={13} />
                  Clean Flat White PNG
                </button>
              )}
            </div>
          )}
        </div>

        <button
          id="btn-print"
          type="button"
          className="ts-btn primary"
          onClick={() => triggerDirectPrint(doc)}
        >
          <Printer size={13} />
          Print
        </button>
      </div>
    </header>
  );
};
