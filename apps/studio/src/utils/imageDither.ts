import {
  alignWidthToByte,
  ditherRgbaToMonoBitmap,
  monoBitmapToRgba,
  type DitherMethod,
  type MonoBitmap,
} from '@thermal-studio/core';

export interface DitheredResult {
  bitmap: MonoBitmap;
  previewUrl: string;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();
const resultCache = new Map<string, DitheredResult>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

  if (imageCache.size > 24) {
    imageCache.clear();
  }
  imageCache.set(src, promise);
  return promise;
}

export async function ditherImageSrc(
  src: string,
  options: {
    widthPx: number;
    maxWidthPx: number;
    method: DitherMethod;
    threshold: number;
    invert: boolean;
  },
): Promise<DitheredResult> {
  const alignedWidth = alignWidthToByte(options.widthPx, options.maxWidthPx);
  const cacheKey = `${src.slice(0, 80)}:${src.length}:${alignedWidth}:${options.method}:${options.threshold}:${options.invert}`;
  const cached = resultCache.get(cacheKey);
  if (cached) return cached;

  const img = await loadImage(src);
  const aspect = img.naturalHeight > 0 && img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 0.45;
  const targetHeight = Math.max(8, Math.round(alignedWidth * aspect));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = alignedWidth;
  workCanvas.height = targetHeight;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, alignedWidth, targetHeight);
  ctx.drawImage(img, 0, 0, alignedWidth, targetHeight);

  const imgData = ctx.getImageData(0, 0, alignedWidth, targetHeight);
  const bitmap = ditherRgbaToMonoBitmap(imgData.data, alignedWidth, targetHeight, {
    method: options.method,
    threshold: options.threshold,
    invert: options.invert,
  });

  const outCanvas = document.createElement('canvas');
  outCanvas.width = bitmap.widthPx;
  outCanvas.height = bitmap.heightPx;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('Could not acquire output 2D context');
  }

  const monoRgba = monoBitmapToRgba(bitmap);
  outCtx.putImageData(new ImageData(new Uint8ClampedArray(monoRgba), bitmap.widthPx, bitmap.heightPx), 0, 0);

  const result: DitheredResult = {
    bitmap,
    previewUrl: outCanvas.toDataURL('image/png'),
  };

  if (resultCache.size > 40) {
    resultCache.clear();
  }
  resultCache.set(cacheKey, result);
  return result;
}
