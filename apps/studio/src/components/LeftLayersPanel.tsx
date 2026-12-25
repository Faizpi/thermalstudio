import React, { useRef, useState } from 'react';
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Barcode,
  Calculator,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileSpreadsheet,
  GripVertical,
  Heading,
  Image as ImageIcon,
  ListOrdered,
  Minus,
  Plus,
  QrCode,
  Scissors,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  parseCsv,
  SAMPLE_WAREHOUSE_CSV,
  type LabelElement,
  type LabelElementType,
  type ReceiptBlock,
} from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';

const BLOCK_CATALOG: Array<{
  type: ReceiptBlock['type'];
  title: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  { type: 'logo', title: 'Logo / Image', desc: '1-bit Floyd-Steinberg or Threshold', icon: <ImageIcon size={13} /> },
  { type: 'text', title: 'Text / Header', desc: 'Bold, underline, invert, 1×1–2×2', icon: <Type size={13} /> },
  { type: 'kv', title: 'Key-Value Meta', desc: 'Auto left-right column padding', icon: <AlignLeft size={13} /> },
  { type: 'divider', title: 'Divider / Feed', desc: 'Repeat -, =, *, . or blank lines', icon: <Minus size={13} /> },
  { type: 'items', title: 'Line Items Table', desc: 'Two-line (58mm) or compact (80mm)', icon: <ListOrdered size={13} /> },
  { type: 'totals', title: 'Totals & Tax', desc: 'Discount, service, tax, rounding', icon: <Calculator size={13} /> },
  { type: 'qr', title: 'QR Code', desc: 'Native GS ( k or raster GS v 0', icon: <QrCode size={13} /> },
  { type: 'barcode', title: '1D Barcode', desc: 'CODE128, EAN13, CODE39 + HRI', icon: <Barcode size={13} /> },
  { type: 'cut', title: 'Footer & Cut', desc: 'Closing text, feedLines, cut', icon: <Scissors size={13} /> },
];

const LABEL_CATALOG: Array<{
  type: LabelElementType;
  title: string;
  icon: React.ReactNode;
}> = [
  { type: 'header', title: 'Header Title', icon: <Heading size={13} /> },
  { type: 'field', title: 'Key-Value Field', icon: <AlignLeft size={13} /> },
  { type: 'barcode', title: '1D Barcode', icon: <Barcode size={13} /> },
  { type: 'qr', title: 'QR Code', icon: <QrCode size={13} /> },
  { type: 'divider', title: 'Horizontal Rule', icon: <Minus size={13} /> },
];

function blockIcon(type: ReceiptBlock['type']): React.ReactNode {
  return BLOCK_CATALOG.find((c) => c.type === type)?.icon ?? <Type size={13} />;
}

function blockSummary(block: ReceiptBlock): string {
  switch (block.type) {
    case 'logo':
      return `${block.widthPx}px • ${block.dither}`;
    case 'text':
      return block.content.replace(/\n/g, ' ').slice(0, 26) || 'Empty text';
    case 'kv':
      return `${block.rows.length} row(s)`;
    case 'divider':
      return block.char === ' ' ? `Feed ${block.blankLines || 1} line` : `Repeat "${block.char}"`;
    case 'items':
      return `${block.items.length} item(s) • ${block.layout}`;
    case 'totals':
      return `${block.taxLabel} ${block.taxRate}% • Paid`;
    case 'qr':
      return `${block.renderMode} • ECC ${block.ecc}`;
    case 'barcode':
      return `${block.format} • ${block.value}`;
    case 'cut':
      return `${block.cutMode} cut • feed ${block.feedLines}`;
  }
}

export const LeftLayersPanel: React.FC = () => {
  const {
    document: doc,
    selectedBlockId,
    selectedLabelElementId,
    showTemplateTokens,
    selectBlock,
    addBlock,
    removeBlock,
    duplicateBlock,
    toggleBlock,
    moveBlock,
    selectLabelElement,
    updateLabelConfig,
    addLabelElement,
    removeLabelElement,
    toggleLabelElement,
    moveLabelElement,
    updateDocumentMeta,
    setShowTemplateTokens,
    setRightTab,
    showToast,
  } = useStudioStore();

  const [addOpen, setAddOpen] = useState(false);
  const [labelSubTab, setLabelSubTab] = useState<'fields' | 'csv'>('fields');
  const [dockOpen, setDockOpen] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const parsedCsv = parseCsv(doc.label.batchCsv);
  const varEntries = Object.entries(doc.variables);

  const handleCopyToken = async (token: string) => {
    try {
      await navigator.clipboard.writeText(`{{${token}}}`);
      showToast(`Copied {{${token}}}`, 'info');
    } catch {
      showToast(`Token: {{${token}}}`, 'info');
    }
  };

  if (doc.mode === 'label') {
    return (
      <aside className="ts-left-panel" id="ts-left-panel">
        <div className="ts-panel-header">
          <div className="ts-segmented compact" style={{ width: '100%' }}>
            <button
              id="btn-label-tab-fields"
              type="button"
              className={`ts-seg-btn ${labelSubTab === 'fields' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => setLabelSubTab('fields')}
            >
              Fields ({doc.label.elements.length})
            </button>
            <button
              id="btn-label-tab-csv"
              type="button"
              className={`ts-seg-btn ${labelSubTab === 'csv' ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => setLabelSubTab('csv')}
            >
              <FileSpreadsheet size={12} />
              CSV ({parsedCsv.rows.length})
            </button>
          </div>
        </div>

        {labelSubTab === 'fields' ? (
          <>
            <div className="ts-panel-header" style={{ padding: '8px 12px' }}>
              <h2 className="ts-panel-title">Sticker Layers</h2>
              <div className="ts-dropdown">
                <button
                  id="btn-add-label-field"
                  type="button"
                  className="ts-btn"
                  style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                  onClick={() => setAddOpen((v) => !v)}
                >
                  <Plus size={12} /> Add
                </button>
                {addOpen && (
                  <div className="ts-menu" style={{ minWidth: 190 }}>
                    {LABEL_CATALOG.map((item) => (
                      <button
                        key={item.type}
                        type="button"
                        className="ts-menu-item"
                        onClick={() => {
                          addLabelElement(item.type);
                          setAddOpen(false);
                        }}
                      >
                        {item.icon}
                        <span>{item.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="ts-layers-scroll">
              {doc.label.elements.length === 0 && (
                <div className="ts-empty-state" style={{ padding: '24px 12px' }}>
                  <span style={{ fontSize: 11.5 }}>Belum ada elemen sticker.</span>
                  <button
                    type="button"
                    className="ts-btn accent-soft"
                    onClick={() => setAddOpen(true)}
                  >
                    <Plus size={12} /> Add First Field
                  </button>
                </div>
              )}
              {doc.label.elements.map((el: LabelElement, idx: number) => (
                <div
                  key={el.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverIdx(idx);
                  }}
                  onDragLeave={() => setDragOverIdx(null)}
                  onDrop={() => {
                    if (dragIdx !== null) moveLabelElement(dragIdx, idx);
                    setDragIdx(null);
                    setDragOverIdx(null);
                  }}
                  onDragEnd={() => {
                    setDragIdx(null);
                    setDragOverIdx(null);
                  }}
                  onClick={() => {
                    selectLabelElement(el.id);
                    setRightTab('design');
                  }}
                  className={`ts-layer-row ${selectedLabelElementId === el.id ? 'active' : ''} ${!el.enabled ? 'disabled' : ''} ${dragIdx === idx ? 'dragging' : ''} ${dragOverIdx === idx && dragIdx !== idx ? 'drag-over' : ''}`}
                >
                  <span className="ts-layer-drag">
                    <GripVertical size={12} />
                  </span>
                  <span className="ts-layer-icon">
                    {LABEL_CATALOG.find((c) => c.type === el.type)?.icon ?? <AlignLeft size={12} />}
                  </span>
                  <div className="ts-layer-info">
                    <span className="ts-layer-name">{el.label || el.type.toUpperCase()}</span>
                    <span className="ts-layer-meta">
                      {el.value || '—'} • {el.colSpan === 1 ? '1/2 col' : 'Full'}
                    </span>
                  </div>
                  <div className="ts-layer-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="ts-icon-btn sm"
                      onClick={() => toggleLabelElement(el.id)}
                      title="Toggle visibility"
                    >
                      {el.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                    </button>
                    <button
                      type="button"
                      className="ts-icon-btn sm"
                      onClick={() => removeLabelElement(el.id)}
                      title="Delete field"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="ts-layers-scroll" style={{ padding: 12, gap: 10 }}>
            <div className="ts-field">
              <div className="ts-field-label">
                <span>Batch CSV Rows</span>
                <span className="ts-pill-tag">{parsedCsv.rows.length} labels</span>
              </div>
              <textarea
                id="input-batch-csv"
                className="ts-textarea mono"
                style={{ minHeight: 190 }}
                value={doc.label.batchCsv}
                placeholder="sku,product,lot_no,barcode&#10;SKU-01,Arabica Beans 250g,LOT-01,8990001"
                onChange={(e) => updateLabelConfig({ batchCsv: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                style={{ display: 'none' }}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const text = await file.text();
                    updateLabelConfig({ batchCsv: text });
                    showToast(`Imported CSV: ${file.name}`, 'success');
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className="ts-btn"
                style={{ flex: 1 }}
                onClick={() => csvInputRef.current?.click()}
              >
                <Upload size={12} /> Upload CSV
              </button>
              <button
                type="button"
                className="ts-btn"
                onClick={() => {
                  updateLabelConfig({ batchCsv: SAMPLE_WAREHOUSE_CSV });
                  showToast('Sample warehouse CSV loaded', 'info');
                }}
              >
                Sample
              </button>
            </div>

            {parsedCsv.headers.length > 0 && (
              <div className="ts-field">
                <span className="ts-field-label">Detected Columns (click to copy)</span>
                <div className="ts-chip-list">
                  {parsedCsv.headers.map((col) => (
                    <button
                      key={col}
                      type="button"
                      className="ts-chip"
                      onClick={() => void handleCopyToken(col)}
                    >
                      {`{{${col}}}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </aside>
    );
  }

  return (
    <aside className="ts-left-panel" id="ts-left-panel">
      <div className="ts-panel-header">
        <h2 className="ts-panel-title">Receipt Blocks ({doc.blocks.length})</h2>
        <div className="ts-dropdown">
          <button
            id="btn-add-block"
            type="button"
            className="ts-btn"
            style={{ height: 24, padding: '0 8px', fontSize: 11 }}
            onClick={() => setAddOpen((v) => !v)}
          >
            <Plus size={12} />
            Add
          </button>

          {addOpen && (
            <div className="ts-menu" style={{ minWidth: 236 }}>
              {BLOCK_CATALOG.map((item) => (
                <button
                  key={item.type}
                  id={`add-block-${item.type}`}
                  type="button"
                  className="ts-menu-item"
                  onClick={() => {
                    addBlock(item.type);
                    setAddOpen(false);
                  }}
                >
                  <span className="ts-layer-icon">{item.icon}</span>
                  <div className="ts-menu-item-meta">
                    <span>{item.title}</span>
                    <span className="ts-menu-item-sub">{item.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="ts-layers-scroll" id="ts-block-list">
        {doc.blocks.length === 0 && (
          <div className="ts-empty-state" style={{ padding: '28px 14px' }}>
            <span style={{ fontSize: 11.5 }}>
              Canvas kosong — mulai susun strukmu dari nol.
            </span>
            <button
              id="btn-add-first-block"
              type="button"
              className="ts-btn accent-soft"
              onClick={() => setAddOpen(true)}
            >
              <Plus size={12} /> Add First Block
            </button>
          </div>
        )}
        {doc.blocks.map((block, idx) => (
          <div
            key={block.id}
            id={`layer-block-${block.id}`}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverIdx(idx);
            }}
            onDragLeave={() => setDragOverIdx(null)}
            onDrop={() => {
              if (dragIdx !== null) moveBlock(dragIdx, idx);
              setDragIdx(null);
              setDragOverIdx(null);
            }}
            onDragEnd={() => {
              setDragIdx(null);
              setDragOverIdx(null);
            }}
            onClick={() => {
              selectBlock(block.id);
              setRightTab('design');
            }}
            className={`ts-layer-row ${selectedBlockId === block.id ? 'active' : ''} ${!block.enabled ? 'disabled' : ''} ${dragIdx === idx ? 'dragging' : ''} ${dragOverIdx === idx && dragIdx !== idx ? 'drag-over' : ''}`}
          >
            <span className="ts-layer-drag" title="Drag to reorder">
              <GripVertical size={12} />
            </span>
            <span className="ts-layer-icon">{blockIcon(block.type)}</span>
            <div className="ts-layer-info">
              <span className="ts-layer-name">{block.label || block.type.toUpperCase()}</span>
              <span className="ts-layer-meta">{blockSummary(block)}</span>
            </div>
            <div className="ts-layer-actions" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="ts-icon-btn sm"
                disabled={idx === 0}
                onClick={() => moveBlock(idx, idx - 1)}
                title="Move up"
              >
                <ArrowUp size={11} />
              </button>
              <button
                type="button"
                className="ts-icon-btn sm"
                disabled={idx === doc.blocks.length - 1}
                onClick={() => moveBlock(idx, idx + 1)}
                title="Move down"
              >
                <ArrowDown size={11} />
              </button>
              <button
                type="button"
                className="ts-icon-btn sm"
                onClick={() => toggleBlock(block.id)}
                title={block.enabled ? 'Hide block' : 'Show block'}
              >
                {block.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
              </button>
              <button
                type="button"
                className="ts-icon-btn sm"
                onClick={() => duplicateBlock(block.id)}
                title="Duplicate block"
              >
                <Copy size={11} />
              </button>
              <button
                type="button"
                className="ts-icon-btn sm"
                onClick={() => removeBlock(block.id)}
                title="Delete block"
              >
                <Trash2 size={11} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Collapsible Document Currency & Template Variables Dock */}
      <div className="ts-left-dock">
        <button
          id="btn-toggle-vars-dock"
          type="button"
          className="ts-dock-toggle"
          onClick={() => setDockOpen((v) => !v)}
        >
          <span>Variables &amp; Currency ({varEntries.length})</span>
          {dockOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </button>

        {dockOpen && (
          <div className="ts-dock-body">
            <div className="ts-switch-row">
              <span style={{ fontSize: 11, color: 'var(--ts-text-secondary)' }}>
                Preview raw {'{{tokens}}'}
              </span>
              <button
                type="button"
                className={`ts-switch ${showTemplateTokens ? 'on' : ''}`}
                onClick={() => setShowTemplateTokens(!showTemplateTokens)}
              />
            </div>

            <div className="ts-field-row">
              <div className="ts-field">
                <label className="ts-field-label">Symbol</label>
                <input
                  className="ts-input"
                  style={{ height: 24 }}
                  value={doc.currency.symbol}
                  onChange={(e) =>
                    updateDocumentMeta({
                      currency: { ...doc.currency, symbol: e.target.value },
                    })
                  }
                />
              </div>
              <div className="ts-field">
                <label className="ts-field-label">Decimals</label>
                <select
                  className="ts-select"
                  style={{ height: 24 }}
                  value={doc.currency.decimals}
                  onChange={(e) =>
                    updateDocumentMeta({
                      currency: { ...doc.currency, decimals: Number(e.target.value) },
                    })
                  }
                >
                  <option value={0}>0 (Rp)</option>
                  <option value={2}>2 ($ / €)</option>
                </select>
              </div>
            </div>

            {varEntries.map(([key, val]) => (
              <div key={key} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span
                  className="ts-chip"
                  style={{ cursor: 'pointer', flexShrink: 0 }}
                  onClick={() => void handleCopyToken(key)}
                  title="Click to copy token"
                >
                  {key}
                </span>
                <input
                  className="ts-input"
                  style={{ height: 24, fontSize: 11 }}
                  value={val}
                  onChange={(e) =>
                    updateDocumentMeta({
                      variables: { ...doc.variables, [key]: e.target.value },
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
