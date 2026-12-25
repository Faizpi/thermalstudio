import React, { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import { isValidBarcodeValue, type BarcodeFormat, type QrEcc } from '@thermal-studio/core';

interface QrCanvasProps {
  value: string;
  sizePx: number;
  ecc: QrEcc;
  lightColor?: string;
}

export const QrCanvas: React.FC<QrCanvasProps> = ({
  value,
  sizePx,
  ecc,
  lightColor = '#fffdf9',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const safeVal = value.trim() || ' ';
    QRCode.toCanvas(canvas, safeVal, {
      width: Math.max(40, Math.round(sizePx)),
      margin: 1,
      errorCorrectionLevel: ecc,
      color: { dark: '#111111', light: lightColor },
    }).catch(() => undefined);
  }, [value, sizePx, ecc, lightColor]);

  return (
    <canvas
      ref={ref}
      style={{
        display: 'block',
        width: `${Math.round(sizePx)}px`,
        height: `${Math.round(sizePx)}px`,
        imageRendering: 'pixelated',
      }}
    />
  );
};

interface BarcodeSvgProps {
  value: string;
  format: BarcodeFormat;
  height: number;
  moduleWidth?: number;
  showHri?: boolean;
  fontSize?: number;
  background?: string;
}

export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({
  value,
  format,
  height,
  moduleWidth = 2,
  showHri = true,
  fontSize = 11,
  background = 'transparent',
}) => {
  const ref = useRef<SVGSVGElement | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const trimmed = value.trim();
    if (!isValidBarcodeValue(trimmed, format)) {
      setError(true);
      svg.innerHTML = '';
      return;
    }
    try {
      setError(false);
      JsBarcode(svg, trimmed, {
        format,
        height: Math.max(16, Math.round(height)),
        width: Math.max(1, moduleWidth),
        displayValue: showHri,
        font: 'JetBrains Mono, monospace',
        fontSize,
        margin: 2,
        background,
        lineColor: '#111111',
      });
    } catch {
      setError(true);
      svg.innerHTML = '';
    }
  }, [value, format, height, moduleWidth, showHri, fontSize, background]);

  if (error) {
    return (
      <div
        style={{
          fontSize: '9.5px',
          color: '#b45309',
          background: '#fffbeb',
          border: '1px dashed #fcd34d',
          borderRadius: '4px',
          padding: '4px 8px',
          fontFamily: 'var(--ts-font-ui)',
        }}
      >
        Invalid {format} value
      </div>
    );
  }

  return <svg ref={ref} className="ts-barcode-svg" />;
};
