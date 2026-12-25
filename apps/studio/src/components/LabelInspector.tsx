import React from 'react';
import { Trash2 } from 'lucide-react';
import { parseCsv, type BarcodeFormat, type LabelElement, type QrEcc } from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';

export const LabelInspector: React.FC = () => {
  const {
    document: doc,
    selectedLabelElementId,
    updateLabelConfig,
    updateLabelElement,
    removeLabelElement,
  } = useStudioStore();

  const label = doc.label;
  const selectedEl = label.elements.find((e) => e.id === selectedLabelElementId) ?? null;
  const headers = parseCsv(label.batchCsv).headers;

  return (
    <div>
      {/* Sticker Physical Specs */}
      <div className="ts-insp-section">
        <span className="ts-insp-label">Sticker Dimensions (mm)</span>

        <div className="ts-field-row">
          <div className="ts-field">
            <label className="ts-field-label">Width (mm)</label>
            <input
              type="number"
              className="ts-input"
              min={20}
              max={150}
              value={label.widthMm}
              onChange={(e) => updateLabelConfig({ widthMm: Number(e.target.value) || 50 })}
            />
          </div>
          <div className="ts-field">
            <label className="ts-field-label">Height (mm)</label>
            <input
              type="number"
              className="ts-input"
              min={15}
              max={200}
              value={label.heightMm}
              onChange={(e) => updateLabelConfig({ heightMm: Number(e.target.value) || 30 })}
            />
          </div>
        </div>

        <div className="ts-field-row-3">
          <div className="ts-field">
            <label className="ts-field-label">Gap (mm)</label>
            <input
              type="number"
              step="0.5"
              className="ts-input"
              min={0}
              max={15}
              value={label.gapMm}
              onChange={(e) => updateLabelConfig({ gapMm: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="ts-field">
            <label className="ts-field-label">Pad (mm)</label>
            <input
              type="number"
              step="0.5"
              className="ts-input"
              min={0}
              max={12}
              value={label.paddingMm}
              onChange={(e) => updateLabelConfig({ paddingMm: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="ts-field">
            <label className="ts-field-label">DPI</label>
            <select
              className="ts-select"
              value={label.dpi}
              onChange={(e) => updateLabelConfig({ dpi: Number(e.target.value) === 300 ? 300 : 203 })}
            >
              <option value={203}>203</option>
              <option value={300}>300</option>
            </select>
          </div>
        </div>

        <div className="ts-switch-row">
          <span>Draw outer border box</span>
          <button
            type="button"
            className={`ts-switch ${label.showBorder ? 'on' : ''}`}
            onClick={() => updateLabelConfig({ showBorder: !label.showBorder })}
          />
        </div>
      </div>

      {/* Selected Element */}
      {selectedEl ? (
        <div className="ts-insp-section">
          <div className="ts-insp-heading">
            <span className="ts-insp-label">{selectedEl.type} Field</span>
            <button
              type="button"
              className="ts-icon-btn sm"
              onClick={() => removeLabelElement(selectedEl.id)}
              title="Delete field"
            >
              <Trash2 size={12} />
            </button>
          </div>

          <div className="ts-field">
            <span className="ts-field-label">Grid Width</span>
            <div className="ts-segmented compact" style={{ width: '100%' }}>
              <button
                type="button"
                className={`ts-seg-btn ${selectedEl.colSpan === 1 ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => updateLabelElement(selectedEl.id, { colSpan: 1 })}
              >
                Half (1/2)
              </button>
              <button
                type="button"
                className={`ts-seg-btn ${selectedEl.colSpan === 2 ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => updateLabelElement(selectedEl.id, { colSpan: 2 })}
              >
                Full (2/2)
              </button>
            </div>
          </div>

          {selectedEl.type === 'field' && (
            <div className="ts-field">
              <label className="ts-field-label">Caption / Label</label>
              <input
                className="ts-input"
                value={selectedEl.label ?? ''}
                onChange={(e) => updateLabelElement(selectedEl.id, { label: e.target.value })}
              />
            </div>
          )}

          {selectedEl.type !== 'divider' && (
            <div className="ts-field">
              <label className="ts-field-label">Value (supports CSV tokens)</label>
              <input
                className="ts-input"
                style={{ fontFamily: 'var(--ts-font-mono)' }}
                value={selectedEl.value}
                onChange={(e) => updateLabelElement(selectedEl.id, { value: e.target.value })}
              />
              {headers.length > 0 && (
                <div className="ts-chip-list">
                  {headers.map((col) => (
                    <button
                      key={col}
                      type="button"
                      className="ts-chip"
                      onClick={() => updateLabelElement(selectedEl.id, { value: `{{${col}}}` })}
                    >
                      {`{{${col}}}`}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {(selectedEl.type === 'header' || selectedEl.type === 'field') && (
            <>
              <div className="ts-field-row">
                <div className="ts-field">
                  <label className="ts-field-label">Font Size (mm)</label>
                  <input
                    type="number"
                    step="0.2"
                    min={1.5}
                    max={8}
                    className="ts-input"
                    value={selectedEl.fontSizeMm ?? 2.6}
                    onChange={(e) =>
                      updateLabelElement(selectedEl.id, { fontSizeMm: Number(e.target.value) || 2.5 })
                    }
                  />
                </div>
                <div className="ts-field">
                  <label className="ts-field-label">Align</label>
                  <select
                    className="ts-select"
                    value={selectedEl.align ?? 'left'}
                    onChange={(e) =>
                      updateLabelElement(selectedEl.id, {
                        align: e.target.value as LabelElement['align'],
                      })
                    }
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              </div>
              <div className="ts-switch-row">
                <span>Bold text</span>
                <button
                  type="button"
                  className={`ts-switch ${selectedEl.bold ? 'on' : ''}`}
                  onClick={() => updateLabelElement(selectedEl.id, { bold: !selectedEl.bold })}
                />
              </div>
            </>
          )}

          {selectedEl.type === 'barcode' && (
            <>
              <div className="ts-field-row">
                <div className="ts-field">
                  <label className="ts-field-label">Format</label>
                  <select
                    className="ts-select"
                    value={selectedEl.barcodeFormat ?? 'CODE128'}
                    onChange={(e) =>
                      updateLabelElement(selectedEl.id, {
                        barcodeFormat: e.target.value as BarcodeFormat,
                      })
                    }
                  >
                    <option value="CODE128">CODE128</option>
                    <option value="EAN13">EAN13</option>
                    <option value="CODE39">CODE39</option>
                  </select>
                </div>
                <div className="ts-field">
                  <label className="ts-field-label">Height (mm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={4}
                    max={30}
                    className="ts-input"
                    value={selectedEl.heightMm ?? 9}
                    onChange={(e) =>
                      updateLabelElement(selectedEl.id, { heightMm: Number(e.target.value) || 9 })
                    }
                  />
                </div>
              </div>
              <div className="ts-switch-row">
                <span>Show digits (HRI)</span>
                <button
                  type="button"
                  className={`ts-switch ${selectedEl.showHri !== false ? 'on' : ''}`}
                  onClick={() =>
                    updateLabelElement(selectedEl.id, { showHri: !(selectedEl.showHri !== false) })
                  }
                />
              </div>
            </>
          )}

          {selectedEl.type === 'qr' && (
            <div className="ts-field-row">
              <div className="ts-field">
                <label className="ts-field-label">Size (mm)</label>
                <input
                  type="number"
                  min={6}
                  max={35}
                  className="ts-input"
                  value={selectedEl.heightMm ?? 12}
                  onChange={(e) =>
                    updateLabelElement(selectedEl.id, { heightMm: Number(e.target.value) || 12 })
                  }
                />
              </div>
              <div className="ts-field">
                <label className="ts-field-label">ECC Level</label>
                <select
                  className="ts-select"
                  value={selectedEl.ecc ?? 'M'}
                  onChange={(e) =>
                    updateLabelElement(selectedEl.id, { ecc: e.target.value as QrEcc })
                  }
                >
                  <option value="L">L</option>
                  <option value="M">M</option>
                  <option value="Q">Q</option>
                  <option value="H">H</option>
                </select>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="ts-empty-state">
          <span>Click any field on the sticker to inspect and bind CSV columns.</span>
        </div>
      )}
    </div>
  );
};
