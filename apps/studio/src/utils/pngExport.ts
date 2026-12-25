import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import {
  calculateTotals,
  expandLabelBatch,
  formatItemsBlock,
  formatKeyValueRow,
  formatTotalsBlock,
  getEffectiveColumns,
  getPaperColumns,
  interpolateTemplate,
  wrapText,
  type ItemsBlock,
  type MonoBitmap,
  type ThermalDocument,
} from '@thermal-studio/core';
import { monoBitmapToRgba } from '@thermal-studio/core';

function downloadDataUrl(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
}

function drawSerratedEdge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  teethCount: number,
  top: boolean,
  fill: string,
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  const step = width / teethCount;
  if (top) {
    ctx.moveTo(x, y + height);
    for (let i = 0; i < teethCount; i += 1) {
      ctx.lineTo(x + i * step + step / 2, y);
      ctx.lineTo(x + (i + 1) * step, y + height);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(x, y);
    for (let i = 0; i < teethCount; i += 1) {
      ctx.lineTo(x + i * step + step / 2, y + height);
      ctx.lineTo(x + (i + 1) * step, y);
    }
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

function renderBarcodeCanvas(
  value: string,
  format: 'CODE128' | 'EAN13' | 'CODE39',
  height: number,
  moduleWidth: number,
  showHri: boolean,
): HTMLCanvasElement | null {
  try {
    const c = document.createElement('canvas');
    JsBarcode(c, value, {
      format,
      height,
      width: moduleWidth,
      displayValue: showHri,
      font: 'JetBrains Mono, monospace',
      fontSize: 12,
      margin: 4,
      background: '#ffffff',
      lineColor: '#111111',
    });
    return c;
  } catch {
    return null;
  }
}

export async function exportReceiptPng(
  doc: ThermalDocument,
  options: {
    withPaperEdge: boolean;
    bitmaps: Record<string, { bitmap: MonoBitmap; previewUrl: string }>;
  },
): Promise<void> {
  const scale = 2;
  const cols = getPaperColumns(doc.paper.widthMm, doc.paper.font);
  const paperWidth = doc.paper.widthMm === 80 ? 432 : 312;
  const padX = doc.paper.widthMm === 80 ? 22 : 18;
  const contentW = paperWidth - padX * 2;
  const charW = contentW / cols;
  const baseFontPx = Math.max(9.5, charW * 1.62);
  const lineH = baseFontPx * 1.42;

  type DrawOp = {
    height: number;
    draw: (ctx: CanvasRenderingContext2D, topY: number, leftX: number) => void;
  };

  const ops: DrawOp[] = [];
  const enabledItems = doc.blocks.filter((b): b is ItemsBlock => b.type === 'items' && b.enabled);

  for (const block of doc.blocks) {
    if (!block.enabled) continue;
    switch (block.type) {
      case 'logo': {
        const entry = options.bitmaps[block.id];
        if (!entry) break;
        const bmp = entry.bitmap;
        const drawW = Math.min(contentW, Math.round((bmp.widthPx / (doc.paper.widthMm === 80 ? 576 : 384)) * contentW));
        const drawH = Math.round(bmp.heightPx * (drawW / bmp.widthPx));
        const off = document.createElement('canvas');
        off.width = bmp.widthPx;
        off.height = bmp.heightPx;
        const octx = off.getContext('2d');
        if (octx) {
          octx.putImageData(new ImageData(new Uint8ClampedArray(monoBitmapToRgba(bmp)), bmp.widthPx, bmp.heightPx), 0, 0);
        }
        ops.push({
          height: drawH + 10,
          draw: (ctx, topY, leftX) => {
            const x =
              block.align === 'center'
                ? leftX + (contentW - drawW) / 2
                : block.align === 'right'
                  ? leftX + contentW - drawW
                  : leftX;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(off, x, topY + 4, drawW, drawH);
          },
        });
        break;
      }
      case 'text': {
        const effCols = getEffectiveColumns(
          getPaperColumns(doc.paper.widthMm, block.font ?? doc.paper.font),
          block.size,
        );
        const content = interpolateTemplate(block.content, doc.variables, false);
        const wrapped = wrapText(content, effCols);
        const scaleX = block.size === '2x1' || block.size === '2x2' ? 2 : 1;
        const scaleY = block.size === '1x2' || block.size === '2x2' ? 1.85 : 1;
        const stepH = lineH * scaleY;

        for (const line of wrapped) {
          ops.push({
            height: stepH,
            draw: (ctx, topY, leftX) => {
              ctx.save();
              ctx.font = `${block.bold ? '700' : '500'} ${baseFontPx}px "JetBrains Mono", monospace`;
              ctx.fillStyle = block.invert ? '#111111' : '#16181d';
              ctx.textBaseline = 'top';
              if (block.invert) {
                ctx.fillRect(leftX, topY, contentW, stepH);
                ctx.fillStyle = '#fffdf9';
              }
              const measuredW = ctx.measureText(line).width * scaleX;
              const startX =
                block.align === 'center'
                  ? leftX + (contentW - measuredW) / 2
                  : block.align === 'right'
                    ? leftX + contentW - measuredW
                    : leftX;
              ctx.translate(startX, topY + 2);
              ctx.scale(scaleX, scaleY);
              ctx.fillText(line, 0, 0);
              ctx.restore();
            },
          });
        }
        break;
      }
      case 'kv': {
        const blockCols = getPaperColumns(doc.paper.widthMm, block.font ?? doc.paper.font);
        for (const row of block.rows) {
          const l = interpolateTemplate(row.left, doc.variables, false);
          const r = interpolateTemplate(row.right, doc.variables, false);
          for (const line of formatKeyValueRow(l, r, blockCols)) {
            ops.push({
              height: lineH,
              draw: (ctx, topY, leftX) => {
                ctx.font = `${row.bold ? '700' : '500'} ${baseFontPx}px "JetBrains Mono", monospace`;
                ctx.fillStyle = '#16181d';
                ctx.textBaseline = 'top';
                ctx.fillText(line, leftX, topY + 1);
              },
            });
          }
        }
        break;
      }
      case 'divider': {
        if (block.char === ' ') {
          ops.push({ height: lineH * Math.max(1, block.blankLines || 1), draw: () => undefined });
        } else {
          const rule = block.char.repeat(cols);
          ops.push({
            height: lineH + (block.blankLines || 0) * lineH,
            draw: (ctx, topY, leftX) => {
              ctx.font = `500 ${baseFontPx}px "JetBrains Mono", monospace`;
              ctx.fillStyle = '#16181d';
              ctx.textBaseline = 'top';
              ctx.fillText(rule, leftX, topY + 1);
            },
          });
        }
        break;
      }
      case 'items': {
        const lines = formatItemsBlock(block, cols, doc.currency, doc.variables, false);
        for (const line of lines) {
          ops.push({
            height: lineH,
            draw: (ctx, topY, leftX) => {
              ctx.font = `${line.bold ? '700' : '500'} ${baseFontPx}px "JetBrains Mono", monospace`;
              ctx.fillStyle = '#16181d';
              ctx.textBaseline = 'top';
              ctx.fillText(line.text, leftX, topY + 1);
            },
          });
        }
        break;
      }
      case 'totals': {
        const res = calculateTotals(enabledItems, block);
        const lines = formatTotalsBlock(res, block, cols, doc.currency);
        for (const line of lines) {
          ops.push({
            height: lineH,
            draw: (ctx, topY, leftX) => {
              ctx.font = `${line.bold ? '700' : '500'} ${baseFontPx}px "JetBrains Mono", monospace`;
              ctx.fillStyle = '#16181d';
              ctx.textBaseline = 'top';
              ctx.fillText(line.text, leftX, topY + 1);
            },
          });
        }
        break;
      }
      case 'qr': {
        const val = interpolateTemplate(block.value, doc.variables, false);
        if (!val.trim()) break;
        const sizePx = Math.min(contentW * 0.72, Math.max(84, block.size * 26));
        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, val, {
          width: Math.round(sizePx),
          margin: 1,
          errorCorrectionLevel: block.ecc,
          color: { dark: '#111111', light: '#fffdf9' },
        });
        ops.push({
          height: qrCanvas.height + 12 + (block.caption ? lineH : 0),
          draw: (ctx, topY, leftX) => {
            const x =
              block.align === 'center'
                ? leftX + (contentW - qrCanvas.width) / 2
                : block.align === 'right'
                  ? leftX + contentW - qrCanvas.width
                  : leftX;
            ctx.drawImage(qrCanvas, x, topY + 4);
            if (block.caption) {
              const cap = interpolateTemplate(block.caption, doc.variables, false);
              ctx.font = `500 ${baseFontPx * 0.92}px "JetBrains Mono", monospace`;
              ctx.fillStyle = '#374151';
              ctx.textBaseline = 'top';
              const w = ctx.measureText(cap).width;
              ctx.fillText(cap, leftX + (contentW - w) / 2, topY + qrCanvas.height + 8);
            }
          },
        });
        break;
      }
      case 'barcode': {
        const val = interpolateTemplate(block.value, doc.variables, false);
        const bc = renderBarcodeCanvas(val, block.format, Math.min(72, block.height), block.moduleWidth, block.showHri);
        if (!bc) break;
        const drawW = Math.min(contentW, bc.width);
        const drawH = Math.round(bc.height * (drawW / bc.width));
        ops.push({
          height: drawH + 10,
          draw: (ctx, topY, leftX) => {
            const x =
              block.align === 'center'
                ? leftX + (contentW - drawW) / 2
                : block.align === 'right'
                  ? leftX + contentW - drawW
                  : leftX;
            ctx.drawImage(bc, x, topY + 4, drawW, drawH);
          },
        });
        break;
      }
      case 'cut': {
        if (block.footerMessage) {
          const msg = interpolateTemplate(block.footerMessage, doc.variables, false);
          for (const line of wrapText(msg, cols)) {
            ops.push({
              height: lineH,
              draw: (ctx, topY, leftX) => {
                ctx.font = `500 ${baseFontPx}px "JetBrains Mono", monospace`;
                ctx.fillStyle = '#16181d';
                ctx.textBaseline = 'top';
                const w = ctx.measureText(line).width;
                const x =
                  (block.footerAlign ?? 'center') === 'center'
                    ? leftX + (contentW - w) / 2
                    : block.footerAlign === 'right'
                      ? leftX + contentW - w
                      : leftX;
                ctx.fillText(line, x, topY + 2);
              },
            });
          }
        }
        ops.push({ height: Math.max(8, block.feedLines * 6), draw: () => undefined });
        break;
      }
    }
  }

  const totalOpsH = ops.reduce((sum, op) => sum + op.height, 0);
  const margin = options.withPaperEdge ? 24 : 0;
  const edgeH = options.withPaperEdge ? 10 : 0;
  const paperH = totalOpsH + 36;
  const canvasW = paperWidth + margin * 2;
  const canvasH = paperH + margin * 2 + edgeH * 2;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW * scale;
  canvas.height = canvasH * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);
  ctx.fillStyle = options.withPaperEdge ? '#eceef2' : '#ffffff';
  ctx.fillRect(0, 0, canvasW, canvasH);

  const paperFill = options.withPaperEdge ? '#fffdf9' : '#ffffff';
  const px = margin;
  const py = margin + edgeH;

  if (options.withPaperEdge) {
    ctx.save();
    ctx.shadowColor = 'rgba(17, 24, 39, 0.14)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = paperFill;
    ctx.fillRect(px, py, paperWidth, paperH);
    ctx.restore();
    drawSerratedEdge(ctx, px, margin, paperWidth, edgeH, 28, true, paperFill);
    drawSerratedEdge(ctx, px, py + paperH, paperWidth, edgeH, 28, false, paperFill);
  } else {
    ctx.fillStyle = paperFill;
    ctx.fillRect(px, py, paperWidth, paperH);
  }

  let cursorY = py + 18;
  for (const op of ops) {
    op.draw(ctx, cursorY, px + padX);
    cursorY += op.height;
  }

  const slug = doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'receipt';
  downloadDataUrl(canvas.toDataURL('image/png'), `${slug}-${doc.paper.widthMm}mm.png`);
}

export async function exportLabelSheetPng(doc: ThermalDocument, batchMode: boolean): Promise<void> {
  const expanded = expandLabelBatch(doc.label);
  const items = batchMode ? expanded : expanded.slice(0, 1);
  const pxPerMm = 6; // crisp ~152 DPI preview scale, exported @2x
  const w = Math.round(doc.label.widthMm * pxPerMm);
  const h = Math.round(doc.label.heightMm * pxPerMm);
  const cols = batchMode && items.length > 1 ? 2 : 1;
  const rows = Math.ceil(items.length / cols);
  const gap = 24;
  const pad = 28;

  const canvas = document.createElement('canvas');
  canvas.width = pad * 2 + cols * w + (cols - 1) * gap;
  canvas.height = pad * 2 + rows * h + (rows - 1) * gap;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#eceef2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let idx = 0; idx < items.length; idx += 1) {
    const colIdx = idx % cols;
    const rowIdx = Math.floor(idx / cols);
    const sx = pad + colIdx * (w + gap);
    const sy = pad + rowIdx * (h + gap);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, w, h);

    const p = Math.round(doc.label.paddingMm * pxPerMm);
    if (doc.label.showBorder) {
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + p, sy + p, w - p * 2, h - p * 2);
    }

    const innerX = sx + p + 8;
    const innerW = w - (p + 8) * 2;
    let cursorY = sy + p + 8;
    let gCol = 0;
    let rowMaxH = 0;

    const flush = (): void => {
      if (gCol > 0) {
        cursorY += rowMaxH + 4;
        gCol = 0;
        rowMaxH = 0;
      }
    };

    for (const el of items[idx].elements) {
      if (!el.enabled) continue;
      if (el.colSpan === 2 || gCol >= 2) flush();
      const x = innerX + gCol * (innerW / 2);
      const cellW = el.colSpan === 2 ? innerW : innerW / 2 - 6;
      let eh = 0;

      if (el.type === 'divider') {
        flush();
        ctx.fillStyle = '#111111';
        ctx.fillRect(innerX, cursorY + 2, innerW, 2);
        cursorY += 8;
        continue;
      }

      if (el.type === 'header') {
        const fs = Math.round((el.fontSizeMm ?? 3.1) * pxPerMm * 0.92);
        ctx.font = `800 ${fs}px Inter, sans-serif`;
        ctx.fillStyle = '#111111';
        ctx.textBaseline = 'top';
        const tw = ctx.measureText(el.value).width;
        ctx.fillText(el.value, el.align === 'center' ? x + (cellW - tw) / 2 : x, cursorY);
        eh = fs + 5;
      } else if (el.type === 'field') {
        if (el.label) {
          ctx.font = '700 9px Inter, sans-serif';
          ctx.fillStyle = '#4b5563';
          ctx.textBaseline = 'top';
          ctx.fillText(el.label, x, cursorY);
          cursorY += 11;
          eh += 11;
        }
        const fs = Math.round((el.fontSizeMm ?? 2.6) * pxPerMm * 0.88);
        ctx.font = `${el.bold ? '700' : '500'} ${fs}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#111111';
        ctx.textBaseline = 'top';
        ctx.fillText(el.value, x, cursorY, cellW);
        if (el.label) cursorY -= 11;
        eh += fs + 6;
      } else if (el.type === 'barcode') {
        const bh = Math.round((el.heightMm ?? 9) * pxPerMm * 0.72);
        const bc = renderBarcodeCanvas(el.value, el.barcodeFormat ?? 'CODE128', bh, 2, el.showHri !== false);
        if (bc) {
          const dw = Math.min(cellW, bc.width);
          const dh = Math.min(h - (cursorY - sy) - p - 4, Math.round(bc.height * (dw / bc.width)));
          if (dh > 8) {
            ctx.drawImage(bc, x + (cellW - dw) / 2, cursorY, dw, dh);
            eh = dh + 4;
          }
        }
      } else if (el.type === 'qr') {
        const qSize = Math.round((el.heightMm ?? 12) * pxPerMm * 0.85);
        const qCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qCanvas, el.value || ' ', {
          width: qSize,
          margin: 0,
          errorCorrectionLevel: el.ecc ?? 'M',
        });
        ctx.drawImage(qCanvas, x, cursorY);
        eh = qSize + 4;
      }

      if (el.colSpan === 2) {
        cursorY += eh;
      } else {
        rowMaxH = Math.max(rowMaxH, eh);
        gCol += 1;
        if (gCol >= 2) flush();
      }
    }
  }

  const slug = doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'label';
  downloadDataUrl(
    canvas.toDataURL('image/png'),
    `${slug}-${doc.label.widthMm}x${doc.label.heightMm}mm${batchMode ? '-batch' : ''}.png`,
  );
}
