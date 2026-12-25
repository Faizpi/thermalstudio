import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { validateDocument, type ThermalDocument } from '@thermal-studio/core';

const HASH_PREFIX = '#doc=';

export function createShareUrl(doc: ThermalDocument): { url: string; logoStripped: boolean } {
  let logoStripped = false;
  const slimDoc: ThermalDocument = {
    ...doc,
    blocks: doc.blocks.map((b) => {
      if (b.type === 'logo' && b.src.length > 4096) {
        logoStripped = true;
        return { ...b, src: '' };
      }
      return b;
    }),
  };

  const compressed = compressToEncodedURIComponent(JSON.stringify(slimDoc));
  const base = `${window.location.origin}${window.location.pathname}`;
  return {
    url: `${base}${HASH_PREFIX}${compressed}`,
    logoStripped,
  };
}

export function loadDocumentFromHash(): ThermalDocument | null {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
    const raw = decompressFromEncodedURIComponent(hash.slice(HASH_PREFIX.length));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    const result = validateDocument(parsed);
    return result.ok ? result.document : null;
  } catch {
    return null;
  }
}
