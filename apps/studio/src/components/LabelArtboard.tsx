import React, { useMemo } from 'react';
import { AlignLeft, Barcode, Heading, Minus, QrCode } from 'lucide-react';
import { expandLabelBatch, type LabelElement, type LabelElementType } from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';
import { BarcodeSvg, QrCanvas } from './BarcodeMedia';

const PX_PER_MM = 4.6;

const QUICK_LABEL_FIELDS: Array<{
  type: LabelElementType;
  label: string;
  icon: React.ReactNode;
}> = [
  { type: 'header', label: 'Header', icon: <Heading size={11} /> },
  { type: 'field', label: 'Field', icon: <AlignLeft size={11} /> },
  { type: 'barcode', label: 'Barcode', icon: <Barcode size={11} /> },
  { type: 'qr', label: 'QR', icon: <QrCode size={11} /> },
  { type: 'divider', label: 'Rule', icon: <Minus size={11} /> },
];

export const LabelArtboard: React.FC = () => {
  const {
    document: doc,
    labelViewMode,
    selectedLabelElementId,
    selectLabelElement,
    addLabelElement,
    setRightTab,
  } = useStudioStore();

  const label = doc.label;
  const dotsPerMm = label.dpi === 300 ? 12 : 8;
  const widthDots = Math.round(label.widthMm * dotsPerMm);
  const heightDots = Math.round(label.heightMm * dotsPerMm);
  const stickerW = Math.round(label.widthMm * PX_PER_MM);
  const stickerH = Math.round(label.heightMm * PX_PER_MM);
  const padPx = Math.round(label.paddingMm * PX_PER_MM);

  const expanded = useMemo(() => expandLabelBatch(label), [label]);
  const visibleLabels = labelViewMode === 'batch' ? expanded : expanded.slice(0, 1);
  const hasVisibleElements = label.elements.some((el) => el.enabled);

  const renderElement = (el: LabelElement, idx: number, interactive: boolean) => {
    if (!el.enabled) return null;
    const isSelected = interactive && selectedLabelElementId === el.id;

    let content: React.ReactNode = null;
    if (el.type === 'header') {
      content = (
        <div
          className="ts-lel-header"
          style={{
            fontSize: `${Math.max(9, (el.fontSizeMm ?? 3.1) * PX_PER_MM * 0.85)}px`,
            textAlign: el.align ?? 'center',
          }}
        >
          {el.value}
        </div>
      );
    } else if (el.type === 'divider') {
      content = <div className="ts-lel-divider" />;
    } else if (el.type === 'field') {
      content = (
        <div style={{ textAlign: el.align ?? 'left' }}>
          {el.label && <div className="ts-lel-field-lbl">{el.label}</div>}
          <div
            className="ts-lel-field-val"
            style={{
              fontSize: `${Math.max(8, (el.fontSizeMm ?? 2.4) * PX_PER_MM * 0.82)}px`,
              fontWeight: el.bold ? 700 : 500,
            }}
          >
            {el.value}
          </div>
        </div>
      );
    } else if (el.type === 'barcode') {
      content = (
        <div
          style={{
            display: 'flex',
            justifyContent:
              el.align === 'left' ? 'flex-start' : el.align === 'right' ? 'flex-end' : 'center',
            paddingTop: 2,
          }}
        >
          <BarcodeSvg
            value={el.value}
            format={el.barcodeFormat ?? 'CODE128'}
            height={Math.max(20, Math.round((el.heightMm ?? 9) * PX_PER_MM * 0.65))}
            moduleWidth={1.35}
            showHri={el.showHri !== false}
            fontSize={8.5}
          />
        </div>
      );
    } else if (el.type === 'qr') {
      content = (
        <div
          style={{
            display: 'flex',
            justifyContent:
              el.align === 'left' ? 'flex-start' : el.align === 'right' ? 'flex-end' : 'center',
          }}
        >
          <QrCanvas
            value={el.value}
            sizePx={Math.max(36, Math.round((el.heightMm ?? 12) * PX_PER_MM * 0.85))}
            ecc={el.ecc ?? 'M'}
            lightColor="#ffffff"
          />
        </div>
      );
    }

    return (
      <div
        key={`${el.id}-${idx}`}
        className={`ts-lel ${el.colSpan === 2 ? 'span-2' : ''} ${isSelected ? 'selected' : ''}`}
        onClick={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          selectLabelElement(el.id);
          setRightTab('design');
        }}
      >
        {content}
      </div>
    );
  };

  return (
    <div className="ts-receipt-artboard" onClick={(e) => e.stopPropagation()}>
      <div className="ts-artboard-label">
        <strong>{doc.name}</strong>
        <span>
          {label.widthMm} × {label.heightMm} mm • {widthDots} × {heightDots} dots @{label.dpi} DPI • GAP {label.gapMm}mm • {expanded.length} label(s)
        </span>
      </div>

      <div
        id="ts-label-artboard"
        className={labelViewMode === 'batch' ? 'ts-label-batch-grid' : 'ts-label-liner'}
      >
        {visibleLabels.map((item, idx) => (
          <div key={idx} className="ts-sticker-wrap">
            {labelViewMode === 'batch' && (
              <div className="ts-sticker-meta">
                <span>#{String(idx + 1).padStart(2, '0')}</span>
                <span>{Object.values(item.data)[0] || 'Label'}</span>
              </div>
            )}
            <div
              className="ts-sticker"
              style={{
                width: `${stickerW}px`,
                height: `${stickerH}px`,
                padding: `${padPx}px`,
              }}
            >
              {!hasVisibleElements ? (
                <div className="ts-blank-sticker" id="ts-blank-label-builder">
                  <p className="ts-blank-title" style={{ fontSize: 11.5 }}>
                    Blank Sticker Canvas
                  </p>
                  <p className="ts-blank-sub" style={{ fontSize: 10 }}>
                    Tambah elemen label pertamamu:
                  </p>
                  <div className="ts-blank-chip-row">
                    {QUICK_LABEL_FIELDS.map((f) => (
                      <button
                        key={f.type}
                        type="button"
                        className="ts-blank-add-btn"
                        style={{ padding: '4px 7px', fontSize: 10 }}
                        onClick={() => addLabelElement(f.type)}
                      >
                        {f.icon}
                        + {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={`ts-sticker-border ${label.showBorder ? '' : 'no-border'}`}>
                  {item.elements.map((el, eIdx) => renderElement(el, eIdx, idx === 0))}
                </div>
              )}
            </div>
            {labelViewMode === 'single' && (
              <div className="ts-gap-indicator" style={{ alignSelf: 'center', marginTop: 10 }}>
                GAP {label.gapMm} mm • sensor notch
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
