import React, { useMemo } from 'react';
import {
  alignLine,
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
} from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';
import { BarcodeSvg, QrCanvas } from './BarcodeMedia';

export const PrintPortal: React.FC = () => {
  const { document: doc, ditheredBitmaps } = useStudioStore();
  const cols = getPaperColumns(doc.paper.widthMm, doc.paper.font);
  const enabledItems = useMemo(
    () => doc.blocks.filter((b): b is ItemsBlock => b.type === 'items' && b.enabled),
    [doc.blocks],
  );

  if (doc.mode === 'label') {
    const expanded = expandLabelBatch(doc.label);
    return (
      <div id="ts-print-portal">
        {expanded.map((item, idx) => (
          <div
            key={idx}
            className="ts-print-label-page"
            style={{
              width: `${doc.label.widthMm}mm`,
              height: `${doc.label.heightMm}mm`,
              padding: `${doc.label.paddingMm}mm`,
            }}
          >
            <div
              className={`ts-sticker-border ${doc.label.showBorder ? '' : 'no-border'}`}
              style={{ borderColor: '#000' }}
            >
              {item.elements
                .filter((e) => e.enabled)
                .map((el) => (
                  <div
                    key={el.id}
                    className={`ts-lel ${el.colSpan === 2 ? 'span-2' : ''}`}
                    style={{ outline: 'none' }}
                  >
                    {el.type === 'header' && (
                      <div
                        className="ts-lel-header"
                        style={{
                          fontSize: `${el.fontSizeMm ?? 3}mm`,
                          textAlign: el.align ?? 'center',
                        }}
                      >
                        {el.value}
                      </div>
                    )}
                    {el.type === 'divider' && <div className="ts-lel-divider" />}
                    {el.type === 'field' && (
                      <div>
                        {el.label && <div className="ts-lel-field-lbl">{el.label}</div>}
                        <div
                          className="ts-lel-field-val"
                          style={{
                            fontSize: `${el.fontSizeMm ?? 2.4}mm`,
                            fontWeight: el.bold ? 700 : 500,
                          }}
                        >
                          {el.value}
                        </div>
                      </div>
                    )}
                    {el.type === 'barcode' && (
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <BarcodeSvg
                          value={el.value}
                          format={el.barcodeFormat ?? 'CODE128'}
                          height={28}
                          moduleWidth={1.2}
                          showHri={el.showHri !== false}
                          fontSize={8}
                        />
                      </div>
                    )}
                    {el.type === 'qr' && (
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <QrCanvas value={el.value} sizePx={56} ecc={el.ecc ?? 'M'} lightColor="#fff" />
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div id="ts-print-portal">
      <div
        className="ts-print-receipt"
        style={{
          width: `${doc.paper.widthMm}mm`,
          fontSize: doc.paper.widthMm === 80 ? '11px' : '9.5px',
        }}
      >
        {doc.blocks
          .filter((b) => b.enabled)
          .map((block) => {
            switch (block.type) {
              case 'logo': {
                const entry = ditheredBitmaps[block.id];
                if (!entry) return null;
                return (
                  <div
                    key={block.id}
                    style={{
                      display: 'flex',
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
                      alt=""
                      style={{ maxWidth: '100%', imageRendering: 'pixelated' }}
                    />
                  </div>
                );
              }
              case 'text': {
                const effCols = getEffectiveColumns(cols, block.size);
                return wrapText(interpolateTemplate(block.content, doc.variables), effCols).map(
                  (line, i) => (
                    <div
                      key={`${block.id}-${i}`}
                      className={`ts-mono-line ${block.bold ? 'bold' : ''} ${block.size !== '1x1' ? `sz-${block.size}` : ''} al-${block.align}`}
                    >
                      {alignLine(line, effCols, block.align)}
                    </div>
                  ),
                );
              }
              case 'kv':
                return block.rows.map((row) =>
                  formatKeyValueRow(
                    interpolateTemplate(row.left, doc.variables),
                    interpolateTemplate(row.right, doc.variables),
                    cols,
                  ).map((line, i) => (
                    <div key={`${row.id}-${i}`} className={`ts-mono-line ${row.bold ? 'bold' : ''}`}>
                      {line}
                    </div>
                  )),
                );
              case 'divider':
                return (
                  <div key={block.id} className="ts-mono-line">
                    {block.char === ' ' ? ' ' : block.char.repeat(cols)}
                  </div>
                );
              case 'items':
                return formatItemsBlock(block, cols, doc.currency, doc.variables).map((line, i) => (
                  <div key={`${block.id}-${i}`} className={`ts-mono-line ${line.bold ? 'bold' : ''}`}>
                    {line.text}
                  </div>
                ));
              case 'totals': {
                const calc = calculateTotals(enabledItems, block);
                return formatTotalsBlock(calc, block, cols, doc.currency).map((line, i) => (
                  <div key={`${block.id}-${i}`} className={`ts-mono-line ${line.bold ? 'bold' : ''}`}>
                    {line.text}
                  </div>
                ));
              }
              case 'qr':
                return (
                  <div key={block.id} className={`ts-media-wrap al-${block.align}`}>
                    <QrCanvas
                      value={interpolateTemplate(block.value, doc.variables)}
                      sizePx={110}
                      ecc={block.ecc}
                      lightColor="#fff"
                    />
                  </div>
                );
              case 'barcode':
                return (
                  <div key={block.id} className={`ts-media-wrap al-${block.align}`}>
                    <BarcodeSvg
                      value={interpolateTemplate(block.value, doc.variables)}
                      format={block.format}
                      height={48}
                      moduleWidth={1.6}
                      showHri={block.showHri}
                    />
                  </div>
                );
              case 'cut':
                return block.footerMessage ? (
                  <div key={block.id} style={{ textAlign: block.footerAlign ?? 'center', marginTop: 4 }}>
                    {block.footerMessage}
                  </div>
                ) : null;
            }
          })}
      </div>
    </div>
  );
};
