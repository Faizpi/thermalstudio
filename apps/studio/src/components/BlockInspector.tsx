import React, { useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  Plus,
  Trash2,
  Underline,
  Upload,
} from 'lucide-react';
import {
  alignWidthToByte,
  calculateTotals,
  COFFEE_LOGO_SVG,
  formatCurrency,
  getEffectiveColumns,
  getPaperColumns,
  getPaperEffectiveWidthPx,
  makeBlockId,
  RETAIL_LOGO_SVG,
  WASTE_BANK_LOGO_SVG,
  type AlignType,
  type BarcodeBlock,
  type CutBlock,
  type DividerBlock,
  type ItemsBlock,
  type KvBlock,
  type LogoBlock,
  type QrBlock,
  type ReceiptBlock,
  type TextBlock,
  type TextSize,
  type TotalsBlock,
} from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';

const AlignPicker: React.FC<{
  value: AlignType;
  onChange: (align: AlignType) => void;
}> = ({ value, onChange }) => (
  <div className="ts-segmented compact">
    <button
      type="button"
      className={`ts-seg-btn ${value === 'left' ? 'active' : ''}`}
      onClick={() => onChange('left')}
      title="Align Left"
    >
      <AlignLeft size={12} />
    </button>
    <button
      type="button"
      className={`ts-seg-btn ${value === 'center' ? 'active' : ''}`}
      onClick={() => onChange('center')}
      title="Align Center"
    >
      <AlignCenter size={12} />
    </button>
    <button
      type="button"
      className={`ts-seg-btn ${value === 'right' ? 'active' : ''}`}
      onClick={() => onChange('right')}
      title="Align Right"
    >
      <AlignRight size={12} />
    </button>
  </div>
);

export const BlockInspector: React.FC<{ block: ReceiptBlock }> = ({ block }) => {
  const {
    document: doc,
    updateBlock,
    duplicateBlock,
    removeBlock,
    showToast,
  } = useStudioStore();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const maxWidthPx = getPaperEffectiveWidthPx(doc.paper.widthMm);
  const varKeys = Object.keys(doc.variables);

  const patch = (next: Partial<ReceiptBlock>) => updateBlock(block.id, next);

  const handleUploadLogo = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        patch({ src: reader.result } as Partial<LogoBlock>);
        showToast(`Loaded ${file.name}`, 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      {/* Header */}
      <div className="ts-insp-section">
        <div className="ts-insp-heading">
          <span className="ts-insp-label">{block.type} Block</span>
          <div style={{ display: 'flex', gap: 2 }}>
            <button
              type="button"
              className="ts-icon-btn sm"
              onClick={() => duplicateBlock(block.id)}
              title="Duplicate block"
            >
              <Copy size={12} />
            </button>
            <button
              type="button"
              className="ts-icon-btn sm"
              onClick={() => removeBlock(block.id)}
              title="Delete block"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        <div className="ts-field">
          <label className="ts-field-label">Layer Name</label>
          <input
            className="ts-input"
            value={block.label ?? ''}
            placeholder={block.type.toUpperCase()}
            onChange={(e) => patch({ label: e.target.value })}
          />
        </div>
      </div>

      {/* LOGO */}
      {block.type === 'logo' && (
        <div className="ts-insp-section">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUploadLogo(f);
              e.target.value = '';
            }}
          />
          <div className="ts-dropzone" onClick={() => fileRef.current?.click()}>
            <Upload size={16} />
            <span style={{ fontSize: 11.5, fontWeight: 600 }}>Upload PNG / JPG / SVG Logo</span>
            <span style={{ fontSize: 10, color: 'var(--ts-text-tertiary)' }}>
              Auto-converted to 1-bit monochrome GS v 0
            </span>
          </div>

          <div className="ts-field">
            <span className="ts-field-label">Quick Sample Logos</span>
            <div className="ts-chip-list">
              <button type="button" className="ts-chip" onClick={() => patch({ src: COFFEE_LOGO_SVG } as Partial<LogoBlock>)}>
                Coffee
              </button>
              <button type="button" className="ts-chip" onClick={() => patch({ src: RETAIL_LOGO_SVG } as Partial<LogoBlock>)}>
                Retail
              </button>
              <button type="button" className="ts-chip" onClick={() => patch({ src: WASTE_BANK_LOGO_SVG } as Partial<LogoBlock>)}>
                Bank Sampah
              </button>
            </div>
          </div>

          <div className="ts-field">
            <div className="ts-field-label">
              <span>Dither Algorithm</span>
            </div>
            <select
              className="ts-select"
              value={block.dither}
              onChange={(e) => patch({ dither: e.target.value as LogoBlock['dither'] })}
            >
              <option value="floyd-steinberg">Floyd-Steinberg (Photos &amp; Gradients)</option>
              <option value="atkinson">Atkinson (Crisp Thermal Retro)</option>
              <option value="threshold">Binary Threshold (Sharp Logos)</option>
            </select>
          </div>

          <div className="ts-field">
            <div className="ts-field-label">
              <span>Width (byte-aligned ×8px)</span>
              <span style={{ fontFamily: 'var(--ts-font-mono)' }}>
                {block.widthPx}px • {block.widthPx / 8} B/row
              </span>
            </div>
            <input
              type="range"
              className="ts-range"
              min={64}
              max={maxWidthPx}
              step={8}
              value={Math.min(maxWidthPx, block.widthPx)}
              onChange={(e) =>
                patch({ widthPx: alignWidthToByte(Number(e.target.value), maxWidthPx) })
              }
            />
          </div>

          <div className="ts-field">
            <div className="ts-field-label">
              <span>Threshold</span>
              <span style={{ fontFamily: 'var(--ts-font-mono)' }}>{block.threshold}</span>
            </div>
            <input
              type="range"
              className="ts-range"
              min={16}
              max={240}
              step={1}
              value={block.threshold}
              onChange={(e) => patch({ threshold: Number(e.target.value) })}
            />
          </div>

          <div className="ts-switch-row">
            <span>Alignment</span>
            <AlignPicker value={block.align} onChange={(align) => patch({ align })} />
          </div>

          <div className="ts-switch-row">
            <span>Invert black / white</span>
            <button
              type="button"
              className={`ts-switch ${block.invert ? 'on' : ''}`}
              onClick={() => patch({ invert: !block.invert })}
            />
          </div>
        </div>
      )}

      {/* TEXT */}
      {block.type === 'text' && (() => {
        const baseCols = getPaperColumns(doc.paper.widthMm, block.font ?? doc.paper.font);
        const effCols = getEffectiveColumns(baseCols, block.size);
        return (
          <div className="ts-insp-section">
            <div className="ts-field">
              <div className="ts-field-label">
                <span>Content</span>
                <span className="ts-pill-tag">{effCols} cols</span>
              </div>
              <textarea
                id="insp-text-content"
                className="ts-textarea mono"
                value={block.content}
                onChange={(e) => patch({ content: e.target.value } as Partial<TextBlock>)}
              />
              {varKeys.length > 0 && (
                <div className="ts-chip-list">
                  {varKeys.map((k) => (
                    <button
                      key={k}
                      type="button"
                      className="ts-chip"
                      onClick={() =>
                        patch({ content: `${block.content}{{${k}}}` } as Partial<TextBlock>)
                      }
                    >
                      +{`{{${k}}}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="ts-switch-row">
              <span>Alignment</span>
              <AlignPicker value={block.align} onChange={(align) => patch({ align })} />
            </div>

            <div className="ts-switch-row">
              <span>Style</span>
              <div className="ts-segmented compact">
                <button
                  type="button"
                  className={`ts-seg-btn ${block.bold ? 'active' : ''}`}
                  onClick={() => patch({ bold: !block.bold })}
                  title="Bold (ESC E)"
                >
                  <Bold size={12} />
                </button>
                <button
                  type="button"
                  className={`ts-seg-btn ${block.underline ? 'active' : ''}`}
                  onClick={() => patch({ underline: !block.underline })}
                  title="Underline (ESC -)"
                >
                  <Underline size={12} />
                </button>
                <button
                  type="button"
                  className={`ts-seg-btn ${block.invert ? 'active' : ''}`}
                  onClick={() => patch({ invert: !block.invert })}
                  title="Reverse video (GS B)"
                >
                  INV
                </button>
              </div>
            </div>

            <div className="ts-field">
              <span className="ts-field-label">ESC/POS Scale (GS !)</span>
              <div className="ts-segmented compact" style={{ width: '100%' }}>
                {(['1x1', '2x1', '1x2', '2x2'] as TextSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`ts-seg-btn ${block.size === sz ? 'active' : ''}`}
                    style={{ flex: 1, fontFamily: 'var(--ts-font-mono)' }}
                    onClick={() => patch({ size: sz })}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="ts-field">
              <span className="ts-field-label">Font Override</span>
              <select
                className="ts-select"
                value={block.font ?? ''}
                onChange={(e) =>
                  patch({ font: e.target.value === '' ? undefined : (e.target.value as 'A' | 'B') })
                }
              >
                <option value="">Document Default (Font {doc.paper.font})</option>
                <option value="A">Font A ({getPaperColumns(doc.paper.widthMm, 'A')} col)</option>
                <option value="B">Font B ({getPaperColumns(doc.paper.widthMm, 'B')} col)</option>
              </select>
            </div>
          </div>
        );
      })()}

      {/* KEY-VALUE */}
      {block.type === 'kv' && (
        <div className="ts-insp-section">
          <div className="ts-insp-heading">
            <span className="ts-insp-label">Rows ({block.rows.length})</span>
            <button
              type="button"
              className="ts-btn"
              style={{ height: 24, padding: '0 8px', fontSize: 11 }}
              onClick={() =>
                patch({
                  rows: [...block.rows, { id: makeBlockId('kv'), left: 'Key', right: 'Value' }],
                } as Partial<KvBlock>)
              }
            >
              <Plus size={12} /> Add Row
            </button>
          </div>
          {block.rows.map((row, idx) => (
            <div key={row.id} className="ts-item-card">
              <div className="ts-field-row">
                <input
                  className="ts-input"
                  value={row.left}
                  placeholder="Left text"
                  onChange={(e) => {
                    const nextRows = block.rows.map((r, i) =>
                      i === idx ? { ...r, left: e.target.value } : r,
                    );
                    patch({ rows: nextRows } as Partial<KvBlock>);
                  }}
                />
                <input
                  className="ts-input"
                  value={row.right}
                  placeholder="Right text"
                  onChange={(e) => {
                    const nextRows = block.rows.map((r, i) =>
                      i === idx ? { ...r, right: e.target.value } : r,
                    );
                    patch({ rows: nextRows } as Partial<KvBlock>);
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  className={`ts-seg-btn ${row.bold ? 'active' : ''}`}
                  style={{ height: 22, padding: '0 8px', border: '1px solid var(--ts-border)' }}
                  onClick={() => {
                    const nextRows = block.rows.map((r, i) =>
                      i === idx ? { ...r, bold: !r.bold } : r,
                    );
                    patch({ rows: nextRows } as Partial<KvBlock>);
                  }}
                >
                  <Bold size={11} /> Bold
                </button>
                <button
                  type="button"
                  className="ts-icon-btn sm"
                  onClick={() =>
                    patch({ rows: block.rows.filter((r) => r.id !== row.id) } as Partial<KvBlock>)
                  }
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DIVIDER */}
      {block.type === 'divider' && (
        <div className="ts-insp-section">
          <div className="ts-field">
            <span className="ts-field-label">Pattern Character</span>
            <div className="ts-segmented compact" style={{ width: '100%' }}>
              {(['-', '=', '*', '.', ' '] as DividerBlock['char'][]).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  className={`ts-seg-btn ${block.char === ch ? 'active' : ''}`}
                  style={{ flex: 1, fontFamily: 'var(--ts-font-mono)' }}
                  onClick={() => patch({ char: ch } as Partial<DividerBlock>)}
                >
                  {ch === ' ' ? 'Blank' : ch}
                </button>
              ))}
            </div>
          </div>

          <div className="ts-field">
            <div className="ts-field-label">
              <span>Extra Blank Lines</span>
              <span style={{ fontFamily: 'var(--ts-font-mono)' }}>{block.blankLines ?? 0}</span>
            </div>
            <input
              type="range"
              className="ts-range"
              min={0}
              max={5}
              value={block.blankLines ?? 0}
              onChange={(e) => patch({ blankLines: Number(e.target.value) })}
            />
          </div>
        </div>
      )}

      {/* LINE ITEMS */}
      {block.type === 'items' && (
        <div className="ts-insp-section">
          <div className="ts-field">
            <span className="ts-field-label">Table Layout Mode</span>
            <div className="ts-segmented compact" style={{ width: '100%' }}>
              <button
                type="button"
                className={`ts-seg-btn ${block.layout === 'two-line' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => patch({ layout: 'two-line' } as Partial<ItemsBlock>)}
              >
                Two-line (58mm)
              </button>
              <button
                type="button"
                className={`ts-seg-btn ${block.layout === 'single-line' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => patch({ layout: 'single-line' } as Partial<ItemsBlock>)}
              >
                Compact (80mm)
              </button>
            </div>
          </div>

          <div className="ts-switch-row">
            <span>Show column header</span>
            <button
              type="button"
              className={`ts-switch ${block.showHeader ? 'on' : ''}`}
              onClick={() => patch({ showHeader: !block.showHeader })}
            />
          </div>

          <div className="ts-insp-heading" style={{ marginTop: 4 }}>
            <span className="ts-insp-label">Items ({block.items.length})</span>
            <button
              type="button"
              className="ts-btn"
              style={{ height: 24, padding: '0 8px', fontSize: 11 }}
              onClick={() =>
                patch({
                  items: [
                    ...block.items,
                    { id: makeBlockId('item'), name: 'Menu Baru', qty: 1, price: 20000 },
                  ],
                } as Partial<ItemsBlock>)
              }
            >
              <Plus size={12} /> Add Item
            </button>
          </div>

          {block.items.map((item, idx) => {
            const updateItem = (next: Partial<typeof item>) => {
              const items = block.items.map((it, i) => (i === idx ? { ...it, ...next } : it));
              patch({ items } as Partial<ItemsBlock>);
            };
            return (
              <div key={item.id} className="ts-item-card">
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <input
                    className="ts-input"
                    value={item.name}
                    placeholder="Item name"
                    onChange={(e) => updateItem({ name: e.target.value })}
                  />
                  <button
                    type="button"
                    className="ts-icon-btn sm"
                    onClick={() =>
                      patch({
                        items: block.items.filter((it) => it.id !== item.id),
                      } as Partial<ItemsBlock>)
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="ts-field-row-3">
                  <div className="ts-field">
                    <span className="ts-field-label" style={{ fontSize: 9.5 }}>Qty</span>
                    <input
                      type="number"
                      step="any"
                      className="ts-input"
                      value={item.qty}
                      onChange={(e) => updateItem({ qty: Number(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="ts-field">
                    <span className="ts-field-label" style={{ fontSize: 9.5 }}>Unit</span>
                    <input
                      className="ts-input"
                      value={item.unit ?? ''}
                      placeholder="pcs/kg"
                      onChange={(e) => updateItem({ unit: e.target.value || undefined })}
                    />
                  </div>
                  <div className="ts-field">
                    <span className="ts-field-label" style={{ fontSize: 9.5 }}>Price</span>
                    <input
                      type="number"
                      className="ts-input"
                      value={item.price}
                      onChange={(e) => updateItem({ price: Number(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="ts-field-row">
                  <input
                    className="ts-input"
                    placeholder="Modifier / note"
                    value={item.note ?? ''}
                    onChange={(e) => updateItem({ note: e.target.value || undefined })}
                  />
                  <input
                    type="number"
                    className="ts-input"
                    placeholder="Item discount"
                    value={item.discount ?? 0}
                    onChange={(e) => updateItem({ discount: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TOTALS */}
      {block.type === 'totals' && (() => {
        const itemsBlocks = doc.blocks.filter(
          (b): b is ItemsBlock => b.type === 'items' && b.enabled,
        );
        const calc = calculateTotals(itemsBlocks, block);
        return (
          <div className="ts-insp-section">
            <div className="ts-field-row">
              <div className="ts-field">
                <label className="ts-field-label">Discount</label>
                <input
                  type="number"
                  className="ts-input"
                  value={block.discount}
                  onChange={(e) =>
                    patch({ discount: Number(e.target.value) || 0 } as Partial<TotalsBlock>)
                  }
                />
              </div>
              <div className="ts-field">
                <label className="ts-field-label">Type</label>
                <select
                  className="ts-select"
                  value={block.discountType}
                  onChange={(e) =>
                    patch({
                      discountType: e.target.value as 'fixed' | 'percent',
                    } as Partial<TotalsBlock>)
                  }
                >
                  <option value="fixed">Fixed ({doc.currency.symbol})</option>
                  <option value="percent">Percent (%)</option>
                </select>
              </div>
            </div>

            <div className="ts-field-row-3">
              <div className="ts-field">
                <label className="ts-field-label">Service %</label>
                <input
                  type="number"
                  step="any"
                  className="ts-input"
                  value={block.serviceChargeRate}
                  onChange={(e) =>
                    patch({
                      serviceChargeRate: Number(e.target.value) || 0,
                    } as Partial<TotalsBlock>)
                  }
                />
              </div>
              <div className="ts-field">
                <label className="ts-field-label">Tax %</label>
                <input
                  type="number"
                  step="any"
                  className="ts-input"
                  value={block.taxRate}
                  onChange={(e) =>
                    patch({ taxRate: Number(e.target.value) || 0 } as Partial<TotalsBlock>)
                  }
                />
              </div>
              <div className="ts-field">
                <label className="ts-field-label">Tax Label</label>
                <input
                  className="ts-input"
                  value={block.taxLabel}
                  onChange={(e) => patch({ taxLabel: e.target.value } as Partial<TotalsBlock>)}
                />
              </div>
            </div>

            <div className="ts-switch-row">
              <span>Service charge before tax</span>
              <button
                type="button"
                className={`ts-switch ${block.serviceBeforeTax ? 'on' : ''}`}
                onClick={() => patch({ serviceBeforeTax: !block.serviceBeforeTax })}
              />
            </div>

            <div className="ts-switch-row">
              <span>Prices are tax-inclusive</span>
              <button
                type="button"
                className={`ts-switch ${block.taxInclusive ? 'on' : ''}`}
                onClick={() => patch({ taxInclusive: !block.taxInclusive })}
              />
            </div>

            <div className="ts-field-row">
              <div className="ts-field">
                <label className="ts-field-label">Rounding Step</label>
                <select
                  className="ts-select"
                  value={block.roundingStep}
                  onChange={(e) =>
                    patch({ roundingStep: Number(e.target.value) } as Partial<TotalsBlock>)
                  }
                >
                  <option value={0}>None</option>
                  <option value={100}>Nearest 100</option>
                  <option value={500}>Nearest 500</option>
                  <option value={1000}>Nearest 1.000</option>
                </select>
              </div>
              <div className="ts-field">
                <label className="ts-field-label">Paid Amount</label>
                <input
                  type="number"
                  className="ts-input"
                  value={block.paid}
                  onChange={(e) =>
                    patch({ paid: Number(e.target.value) || 0 } as Partial<TotalsBlock>)
                  }
                />
              </div>
            </div>

            <div className="ts-field">
              <label className="ts-field-label">Payment Label</label>
              <input
                className="ts-input"
                value={block.paymentLabel}
                onChange={(e) => patch({ paymentLabel: e.target.value } as Partial<TotalsBlock>)}
              />
            </div>

            <div className="ts-summary-box">
              <div className="ts-summary-line">
                <span>Subtotal</span>
                <span>{formatCurrency(calc.subtotal, doc.currency)}</span>
              </div>
              {calc.serviceCharge > 0 && (
                <div className="ts-summary-line">
                  <span>Service</span>
                  <span>{formatCurrency(calc.serviceCharge, doc.currency)}</span>
                </div>
              )}
              {calc.taxAmount > 0 && (
                <div className="ts-summary-line">
                  <span>{block.taxLabel}</span>
                  <span>{formatCurrency(calc.taxAmount, doc.currency)}</span>
                </div>
              )}
              <div className="ts-summary-line total">
                <span>GRAND TOTAL</span>
                <span>{formatCurrency(calc.grandTotal, doc.currency)}</span>
              </div>
              {block.paid > 0 && (
                <div className="ts-summary-line">
                  <span>Change</span>
                  <span>{formatCurrency(calc.change, doc.currency)}</span>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* QR */}
      {block.type === 'qr' && (
        <div className="ts-insp-section">
          <div className="ts-field">
            <label className="ts-field-label">QR Value / URL</label>
            <textarea
              className="ts-textarea mono"
              value={block.value}
              onChange={(e) => patch({ value: e.target.value } as Partial<QrBlock>)}
            />
          </div>

          <div className="ts-field">
            <label className="ts-field-label">Caption (optional)</label>
            <input
              className="ts-input"
              value={block.caption ?? ''}
              onChange={(e) => patch({ caption: e.target.value } as Partial<QrBlock>)}
            />
          </div>

          <div className="ts-field">
            <div className="ts-field-label">
              <span>Module Size</span>
              <span style={{ fontFamily: 'var(--ts-font-mono)' }}>{block.size}</span>
            </div>
            <input
              type="range"
              className="ts-range"
              min={2}
              max={8}
              value={block.size}
              onChange={(e) => patch({ size: Number(e.target.value) })}
            />
          </div>

          <div className="ts-field-row">
            <div className="ts-field">
              <label className="ts-field-label">Error Correction</label>
              <select
                className="ts-select"
                value={block.ecc}
                onChange={(e) => patch({ ecc: e.target.value as QrBlock['ecc'] })}
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </div>
            <div className="ts-field">
              <label className="ts-field-label">Alignment</label>
              <AlignPicker value={block.align} onChange={(align) => patch({ align })} />
            </div>
          </div>

          <div className="ts-field">
            <span className="ts-field-label">ESC/POS Render Mode</span>
            <select
              className="ts-select"
              value={block.renderMode}
              onChange={(e) =>
                patch({ renderMode: e.target.value as QrBlock['renderMode'] })
              }
            >
              <option value="raster">Raster GS v 0 (Works on ALL budget BT printers)</option>
              <option value="native">Native GS ( k (Smaller payload, Epson/modern)</option>
            </select>
          </div>
        </div>
      )}

      {/* BARCODE */}
      {block.type === 'barcode' && (
        <div className="ts-insp-section">
          <div className="ts-field">
            <label className="ts-field-label">Barcode Value</label>
            <input
              className="ts-input"
              style={{ fontFamily: 'var(--ts-font-mono)' }}
              value={block.value}
              onChange={(e) => patch({ value: e.target.value } as Partial<BarcodeBlock>)}
            />
          </div>

          <div className="ts-field-row">
            <div className="ts-field">
              <label className="ts-field-label">Symbology</label>
              <select
                className="ts-select"
                value={block.format}
                onChange={(e) =>
                  patch({ format: e.target.value as BarcodeBlock['format'] })
                }
              >
                <option value="CODE128">CODE128</option>
                <option value="EAN13">EAN13 (12-13 digits)</option>
                <option value="CODE39">CODE39 (A-Z, 0-9)</option>
              </select>
            </div>
            <div className="ts-field">
              <label className="ts-field-label">Module Width</label>
              <select
                className="ts-select"
                value={block.moduleWidth}
                onChange={(e) => patch({ moduleWidth: Number(e.target.value) })}
              >
                <option value={1}>1 (Narrow)</option>
                <option value={2}>2 (Standard)</option>
                <option value={3}>3 (Wide)</option>
                <option value={4}>4 (Extra Wide)</option>
              </select>
            </div>
          </div>

          <div className="ts-field">
            <div className="ts-field-label">
              <span>Height (dots)</span>
              <span style={{ fontFamily: 'var(--ts-font-mono)' }}>{block.height}</span>
            </div>
            <input
              type="range"
              className="ts-range"
              min={28}
              max={120}
              value={block.height}
              onChange={(e) => patch({ height: Number(e.target.value) })}
            />
          </div>

          <div className="ts-switch-row">
            <span>Show human-readable digits (HRI)</span>
            <button
              type="button"
              className={`ts-switch ${block.showHri ? 'on' : ''}`}
              onClick={() => patch({ showHri: !block.showHri })}
            />
          </div>

          <div className="ts-switch-row">
            <span>Alignment</span>
            <AlignPicker value={block.align} onChange={(align) => patch({ align })} />
          </div>
        </div>
      )}

      {/* CUT */}
      {block.type === 'cut' && (
        <div className="ts-insp-section">
          <div className="ts-field">
            <label className="ts-field-label">Closing / Footer Message</label>
            <textarea
              className="ts-textarea mono"
              value={block.footerMessage ?? ''}
              onChange={(e) => patch({ footerMessage: e.target.value } as Partial<CutBlock>)}
            />
          </div>

          <div className="ts-switch-row">
            <span>Footer Align</span>
            <AlignPicker
              value={block.footerAlign ?? 'center'}
              onChange={(footerAlign) => patch({ footerAlign })}
            />
          </div>

          <div className="ts-field">
            <div className="ts-field-label">
              <span>Paper Feed Lines</span>
              <span style={{ fontFamily: 'var(--ts-font-mono)' }}>{block.feedLines}</span>
            </div>
            <input
              type="range"
              className="ts-range"
              min={0}
              max={8}
              value={block.feedLines}
              onChange={(e) => patch({ feedLines: Number(e.target.value) })}
            />
          </div>

          <div className="ts-field">
            <span className="ts-field-label">Cut Mode (GS V)</span>
            <div className="ts-segmented compact" style={{ width: '100%' }}>
              {(['partial', 'full', 'none'] as CutBlock['cutMode'][]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`ts-seg-btn ${block.cutMode === mode ? 'active' : ''}`}
                  style={{ flex: 1, textTransform: 'capitalize' }}
                  onClick={() => patch({ cutMode: mode })}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
