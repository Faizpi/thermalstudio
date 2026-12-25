import React, { useEffect, useMemo } from 'react';
import {
  AlignLeft,
  Barcode,
  Calculator,
  Image as ImageIcon,
  ListOrdered,
  Minus,
  QrCode,
  Scissors,
  Type,
} from 'lucide-react';
import {
  alignLine,
  calculateTotals,
  collectDocumentWarnings,
  formatItemsBlock,
  formatKeyValueRow,
  formatTotalsBlock,
  getEffectiveColumns,
  getPaperColumns,
  getPaperEffectiveWidthPx,
  interpolateTemplate,
  wrapText,
  type ItemsBlock,
  type LogoBlock,
  type ReceiptBlock,
} from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';
import { ditherImageSrc } from '../utils/imageDither';
import { BarcodeSvg, QrCanvas } from './BarcodeMedia';

const QUICK_ADD_BLOCKS: Array<{
  type: ReceiptBlock['type'];
  label: string;
  icon: React.ReactNode;
  full?: boolean;
}> = [
  { type: 'logo', label: 'Logo', icon: <ImageIcon size={12} /> },
  { type: 'text', label: 'Text / Header', icon: <Type size={12} /> },
  { type: 'kv', label: 'Key-Value', icon: <AlignLeft size={12} /> },
  { type: 'items', label: 'Line Items', icon: <ListOrdered size={12} /> },
  { type: 'totals', label: 'Totals & Tax', icon: <Calculator size={12} /> },
  { type: 'qr', label: 'QR Code', icon: <QrCode size={12} /> },
  { type: 'barcode', label: '1D Barcode', icon: <Barcode size={12} /> },
  { type: 'divider', label: 'Divider', icon: <Minus size={12} /> },
  { type: 'cut', label: 'Footer & Paper Cut', icon: <Scissors size={12} />, full: true },
];

const SerratedEdge: React.FC<{ position: 'top' | 'bottom'; width: number }> = ({
  position,
  width,
}) => {
  const teeth = Math.round(width / 12);
  const step = width / teeth;
  const pts: string[] = [];
  if (position === 'top') {
    pts.push(`0,9`);
    for (let i = 0; i < teeth; i += 1) {
      pts.push(`${(i * step + step / 2).toFixed(1)},0`);
      pts.push(`${((i + 1) * step).toFixed(1)},9`);
    }
  } else {
    pts.push(`0,0`);
    for (let i = 0; i < teeth; i += 1) {
      pts.push(`${(i * step + step / 2).toFixed(1)},9`);
      pts.push(`${((i + 1) * step).toFixed(1)},0`);
    }
  }
  return (
    <svg
      className="ts-paper-edge"
      viewBox={`0 0 ${width} 9`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polygon points={pts.join(' ')} fill="currentColor" />
    </svg>
  );
};

export const ReceiptPaper: React.FC = () => {
  const {
    document: doc,
    selectedBlockId,
    viewMode,
    showTemplateTokens,
    ditheredBitmaps,
    selectBlock,
    addBlock,
    setDitheredBitmap,
  } = useStudioStore();

  const widthMm = doc.paper.widthMm;
  const paperPixelW = widthMm === 80 ? 432 : 312;
  const padX = widthMm === 80 ? 22 : 18;
  const contentW = paperPixelW - padX * 2;
  const cols = getPaperColumns(widthMm, doc.paper.font);
  const effectiveHeadPx = getPaperEffectiveWidthPx(widthMm);

  // Calibrate monospace font-size so exactly `cols` characters fit precisely across `contentW`
  // JetBrains Mono glyph advance ratio is ~0.60em
  const fontSizePx = Number(((contentW / cols) / 0.602).toFixed(2));

  const enabledItems = useMemo(
    () => doc.blocks.filter((b): b is ItemsBlock => b.type === 'items' && b.enabled),
    [doc.blocks],
  );

  const warnings = useMemo(
    () => collectDocumentWarnings(doc, showTemplateTokens),
    [doc, showTemplateTokens],
  );
  const warnedIds = useMemo(() => new Set(warnings.map((w) => w.blockId)), [warnings]);

  // Keep 1-bit dithered bitmaps in sync for every enabled logo block
  const logoBlocksKey = doc.blocks
    .filter((b): b is LogoBlock => b.type === 'logo')
    .map((b) => `${b.id}|${b.src.slice(0, 48)}|${b.src.length}|${b.widthPx}|${b.dither}|${b.threshold}|${b.invert}`)
    .join(';;');

  useEffect(() => {
    let cancelled = false;
    const logos = doc.blocks.filter((b): b is LogoBlock => b.type === 'logo');

    for (const logo of logos) {
      if (!logo.src) {
        if (ditheredBitmaps[logo.id]) setDitheredBitmap(logo.id, null);
        continue;
      }
      ditherImageSrc(logo.src, {
        widthPx: logo.widthPx,
        maxWidthPx: effectiveHeadPx,
        method: logo.dither,
        threshold: logo.threshold,
        invert: logo.invert,
      })
        .then((res) => {
          if (!cancelled) setDitheredBitmap(logo.id, res);
        })
        .catch(() => {
          if (!cancelled) setDitheredBitmap(logo.id, null);
        });
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logoBlocksKey, effectiveHeadPx]);

  const rulerNumbers = useMemo(() => {
    const step = cols > 48 ? 8 : cols > 32 ? 4 : 4;
    return Array.from({ length: cols }, (_, idx) => {
      const colNum = idx + 1;
      if (colNum === 1 || colNum === cols || colNum % step === 0) return String(colNum);
      return '';
    });
  }, [cols]);

  return (
    <div className="ts-receipt-artboard" onClick={(e) => e.stopPropagation()}>
      <div className="ts-artboard-label">
        <strong>{doc.name}</strong>
        <span>
          {widthMm}mm roll • {doc.paper.printableWidthMm}mm print head ({effectiveHeadPx}px @203 DPI) • Font {doc.paper.font} ({cols} col)
        </span>
      </div>

      <div className={`ts-paper-shell ${viewMode === 'grid' ? 'flat' : ''}`}>
        {viewMode === 'paper' && <SerratedEdge position="top" width={paperPixelW} />}

        <div
          id="ts-receipt-paper"
          className={`ts-paper-sheet ${widthMm === 80 ? 'w80' : 'w58'} ${viewMode === 'grid' ? 'grid-mode' : ''}`}
          style={{ fontSize: `${fontSizePx}px` }}
        >
          {viewMode === 'grid' && (
            <div className="ts-col-ruler" id="ts-col-ruler">
              <div className="ts-col-ruler-meta">
                <span>1</span>
                <span>{doc.paper.printableWidthMm}mm effective area • {cols} cols</span>
                <span>{cols}</span>
              </div>
              <div
                className="ts-col-ruler-ticks"
                style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
              >
                {rulerNumbers.map((lbl, idx) => (
                  <span key={idx}>{lbl}</span>
                ))}
              </div>
            </div>
          )}

          <div className="ts-paper-print-area">
            {viewMode === 'grid' && (
              <div
                className="ts-col-grid-overlay"
                style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
                aria-hidden="true"
              >
                {Array.from({ length: cols }, (_, idx) => (
                  <div
                    key={idx}
                    className={`ts-col-grid-cell ${(idx + 1) % 8 === 0 ? 'major' : ''}`}
                  />
                ))}
              </div>
            )}

            {!doc.blocks.some((b) => b.enabled) && (
              <div className="ts-blank-builder" id="ts-blank-receipt-builder">
                <p className="ts-blank-title">Blank Receipt Canvas</p>
                <p className="ts-blank-sub">
                  Mulai susun strukmu sendiri — klik blok di bawah untuk menambahkan:
                </p>
                <div className="ts-blank-grid">
                  {QUICK_ADD_BLOCKS.map((item) => (
                    <button
                      key={item.type}
                      id={`blank-add-${item.type}`}
                      type="button"
                      className={`ts-blank-add-btn ${item.full ? 'full' : ''}`}
                      onClick={() => addBlock(item.type)}
                    >
                      {item.icon}
                      <span>+ {item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {doc.blocks.map((block) => {
              if (!block.enabled) return null;
              const isSelected = selectedBlockId === block.id;
              const hasWarn = warnedIds.has(block.id);

              let body: React.ReactNode = null;

              switch (block.type) {
                case 'logo': {
                  const entry = ditheredBitmaps[block.id];
                  const drawW = entry
                    ? Math.min(contentW, Math.round((entry.bitmap.widthPx / effectiveHeadPx) * contentW))
                    : 0;
                  body = entry ? (
                    <div
                      className="ts-logo-wrap"
                      style={{
                        justifyContent:
                          block.align === 'center'
                            ? 'center'
                            : block.align === 'right'
                              ? 'flex-end'
                              : 'flex-start',
                      }}
                    >
                      <img
                        src={entry.previewUrl}
                        alt={block.label || 'Thermal logo'}
                        className="ts-logo-img"
                        style={{ width: `${drawW}px` }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '10px 8px',
                        border: '1px dashed #cbd5e1',
                        textAlign: 'center',
                        fontSize: '10px',
                        fontFamily: 'var(--ts-font-ui)',
                        color: '#64748b',
                      }}
                    >
                      Upload PNG/JPG logo in Design panel
                    </div>
                  );
                  break;
                }
                case 'text': {
                  const blockFont = block.font ?? doc.paper.font;
                  const blockBaseCols = getPaperColumns(widthMm, blockFont);
                  const effCols = getEffectiveColumns(blockBaseCols, block.size);
                  const text = interpolateTemplate(block.content, doc.variables, showTemplateTokens);
                  const lines = wrapText(text, effCols);
                  const sizeScaleClass = block.size !== '1x1' ? `sz-${block.size}` : '';
                  const blockFontPx =
                    blockFont === doc.paper.font
                      ? fontSizePx
                      : Number(((contentW / blockBaseCols) / 0.602).toFixed(2));
                  body = (
                    <div style={{ fontSize: `${blockFontPx}px` }}>
                      {lines.map((line, i) => (
                        <div
                          key={i}
                          className={`ts-mono-line ${block.bold ? 'bold' : ''} ${block.underline ? 'underline' : ''} ${block.invert ? 'invert' : ''} ${sizeScaleClass} al-${block.align}`}
                        >
                          {alignLine(line, effCols, block.align)}
                        </div>
                      ))}
                    </div>
                  );
                  break;
                }
                case 'kv': {
                  const blockFont = block.font ?? doc.paper.font;
                  const bCols = getPaperColumns(widthMm, blockFont);
                  const bFontPx =
                    blockFont === doc.paper.font
                      ? fontSizePx
                      : Number(((contentW / bCols) / 0.602).toFixed(2));
                  body = (
                    <div style={{ fontSize: `${bFontPx}px` }}>
                      {block.rows.map((row) => {
                        const l = interpolateTemplate(row.left, doc.variables, showTemplateTokens);
                        const r = interpolateTemplate(row.right, doc.variables, showTemplateTokens);
                        return formatKeyValueRow(l, r, bCols).map((line, idx) => (
                          <div
                            key={`${row.id}-${idx}`}
                            className={`ts-mono-line ${row.bold ? 'bold' : ''}`}
                          >
                            {line}
                          </div>
                        ));
                      })}
                    </div>
                  );
                  break;
                }
                case 'divider': {
                  if (block.char === ' ') {
                    body = (
                      <div style={{ height: `${Math.max(1, block.blankLines || 1) * 1.2}em` }} />
                    );
                  } else {
                    body = (
                      <>
                        <div className="ts-mono-line">{block.char.repeat(cols)}</div>
                        {block.blankLines && block.blankLines > 0 ? (
                          <div style={{ height: `${block.blankLines * 1.15}em` }} />
                        ) : null}
                      </>
                    );
                  }
                  break;
                }
                case 'items': {
                  const lines = formatItemsBlock(
                    block,
                    cols,
                    doc.currency,
                    doc.variables,
                    showTemplateTokens,
                  );
                  body = (
                    <div>
                      {lines.map((line, idx) => (
                        <div key={idx} className={`ts-mono-line ${line.bold ? 'bold' : ''}`}>
                          {line.text}
                        </div>
                      ))}
                    </div>
                  );
                  break;
                }
                case 'totals': {
                  const res = calculateTotals(enabledItems, block);
                  const lines = formatTotalsBlock(res, block, cols, doc.currency);
                  body = (
                    <div>
                      {lines.map((line, idx) => (
                        <div key={idx} className={`ts-mono-line ${line.bold ? 'bold' : ''}`}>
                          {line.text}
                        </div>
                      ))}
                    </div>
                  );
                  break;
                }
                case 'qr': {
                  const val = interpolateTemplate(block.value, doc.variables, showTemplateTokens);
                  const sizePx = Math.min(contentW * 0.72, Math.max(76, block.size * 24));
                  body = (
                    <div className={`ts-media-wrap al-${block.align}`}>
                      <QrCanvas value={val} sizePx={sizePx} ecc={block.ecc} />
                      {block.caption && (
                        <div
                          className="ts-mono-line"
                          style={{ marginTop: 4, fontSize: `${fontSizePx * 0.9}px`, textAlign: block.align }}
                        >
                          {interpolateTemplate(block.caption, doc.variables, showTemplateTokens)}
                        </div>
                      )}
                    </div>
                  );
                  break;
                }
                case 'barcode': {
                  const val = interpolateTemplate(block.value, doc.variables, showTemplateTokens);
                  body = (
                    <div className={`ts-media-wrap al-${block.align}`}>
                      <BarcodeSvg
                        value={val}
                        format={block.format}
                        height={Math.min(76, block.height)}
                        moduleWidth={Math.min(2.2, block.moduleWidth * 0.9)}
                        showHri={block.showHri}
                        fontSize={10}
                      />
                    </div>
                  );
                  break;
                }
                case 'cut': {
                  body = (
                    <div>
                      {block.footerMessage &&
                        wrapText(
                          interpolateTemplate(block.footerMessage, doc.variables, showTemplateTokens),
                          cols,
                        ).map((line, idx) => (
                          <div
                            key={idx}
                            className={`ts-mono-line al-${block.footerAlign ?? 'center'}`}
                          >
                            {alignLine(line, cols, block.footerAlign ?? 'center')}
                          </div>
                        ))}
                      <div className="ts-cut-cue">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Scissors size={10} />
                          {block.cutMode === 'none' ? 'No cut' : `${block.cutMode} cut`}
                        </span>
                        <span>feed {block.feedLines}</span>
                      </div>
                    </div>
                  );
                  break;
                }
              }

              return (
                <div
                  key={block.id}
                  id={`paper-block-${block.id}`}
                  className={`ts-rblock ${isSelected ? 'selected' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectBlock(block.id);
                  }}
                >
                  {isSelected && (
                    <span className="ts-rblock-tag">
                      {block.type}
                      {block.type === 'text' && block.size !== '1x1' ? ` • ${block.size}` : ''}
                      {block.type === 'logo' ? ` • ${block.widthPx}px` : ''}
                    </span>
                  )}
                  {hasWarn && (
                    <span
                      className="ts-rblock-warn-dot"
                      title="Contains non-CP437 characters or invalid barcode"
                    />
                  )}
                  {body}
                </div>
              );
            })}
          </div>
        </div>

        {viewMode === 'paper' && <SerratedEdge position="bottom" width={paperPixelW} />}
      </div>
    </div>
  );
};
