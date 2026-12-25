import type { ThermalDocument } from '@thermal-studio/core';

export function triggerDirectPrint(doc: ThermalDocument): void {
  const styleId = 'ts-dynamic-page-style';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }

  if (doc.mode === 'label') {
    styleEl.textContent = `@media print { @page { size: ${doc.label.widthMm}mm ${doc.label.heightMm}mm; margin: 0; } }`;
  } else {
    styleEl.textContent = `@media print { @page { size: ${doc.paper.widthMm}mm auto; margin: 0; } }`;
  }

  window.setTimeout(() => {
    window.print();
  }, 40);
}
