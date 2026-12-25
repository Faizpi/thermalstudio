import {
  clonePresetDocument,
  encodeEscPos,
  encodeTspl,
  type LineItem,
  type ThermalDocument,
} from '@thermal-studio/core';

/**
 * Example: React / Web POS hook using @thermal-studio/core directly.
 * Zero backend required — compile template JSON to ESC/POS or TSPL2 right in the browser.
 */
export function compilePosReceipt(
  items: LineItem[],
  variables: Record<string, string>,
  paid: number,
  template: ThermalDocument = clonePresetDocument('coffee-58'),
) {
  const filledDoc: ThermalDocument = {
    ...template,
    variables: { ...template.variables, ...variables },
    blocks: template.blocks.map((block) => {
      if (block.type === 'items') return { ...block, items };
      if (block.type === 'totals') return { ...block, paid };
      return block;
    }),
  };

  return encodeEscPos(filledDoc);
}

export function compileWarehouseLabelsCsv(csvText: string) {
  const doc = clonePresetDocument('warehouse-label-70x40');
  return encodeTspl({ ...doc.label, batchCsv: csvText });
}

export async function sendViaWebSerial(bytes: Uint8Array, baudRate = 9600) {
  const serial = (navigator as unknown as { serial?: { requestPort(): Promise<{ open(o: { baudRate: number }): Promise<void>; close(): Promise<void>; writable: WritableStream<Uint8Array> }> } }).serial;
  if (!serial) throw new Error('Web Serial API requires Chromium (Chrome/Edge).');
  const port = await serial.requestPort();
  await port.open({ baudRate });
  const writer = port.writable.getWriter();
  try {
    await writer.write(bytes);
  } finally {
    writer.releaseLock();
    await port.close();
  }
}
