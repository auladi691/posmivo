export type ImageUploadKind = 'product' | 'logo' | 'qris';

export interface ImagePresetConfig {
  maxDimension: number;
  targetMaxBytes: number;
  hardMaxBytes: number;
  maxInputBytes: number;
  qualities: readonly number[];
  preserveAlpha: boolean;
}

export const IMAGE_UPLOAD_PRESETS: Record<ImageUploadKind, ImagePresetConfig> =
  {
    product: {
      maxDimension: 960,
      targetMaxBytes: 150 * 1024,
      hardMaxBytes: 450 * 1024,
      maxInputBytes: 10 * 1024 * 1024,
      qualities: [0.88, 0.82, 0.76],
      preserveAlpha: false,
    },
    logo: {
      maxDimension: 512,
      targetMaxBytes: 100 * 1024,
      hardMaxBytes: 350 * 1024,
      maxInputBytes: 10 * 1024 * 1024,
      qualities: [0.92, 0.86, 0.8],
      preserveAlpha: true,
    },
    qris: {
      maxDimension: 1200,
      targetMaxBytes: 180 * 1024,
      hardMaxBytes: 350 * 1024,
      maxInputBytes: 10 * 1024 * 1024,
      qualities: [0.92, 0.86, 0.8],
      preserveAlpha: false,
    },
  };

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIndex + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  const mb = (kb / 1024).toFixed(1).replace('.', ',');
  return `${mb} MB`;
}

export function calculateTargetDimensions(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: maxDimension, height: maxDimension };
  }
  const largest = Math.max(width, height);
  if (largest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxDimension / largest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function validateImageFile(
  file: Pick<File, 'type' | 'size'>,
  kind: ImageUploadKind,
): string | null {
  const preset = IMAGE_UPLOAD_PRESETS[kind];
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Pilih berkas gambar dengan format PNG, JPG, atau WebP.';
  }
  if (file.size <= 0) {
    return 'Berkas gambar kosong atau tidak dapat dibaca.';
  }
  if (file.size > preset.maxInputBytes) {
    return `Ukuran berkas gambar maksimal ${formatFileSize(preset.maxInputBytes)}.`;
  }
  return null;
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas gambar.'));
      }
    };
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () =>
      reject(new Error('Berkas gambar rusak atau tidak didukung.'));
    img.onload = () => resolve(img);
    img.src = src;
  });
}

function setHighQualitySmoothing(ctx: CanvasRenderingContext2D) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
}

function renderSteppedCanvas(
  source: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  fillWhiteBackground: boolean,
): HTMLCanvasElement | null {
  let currentWidth = source.naturalWidth || source.width;
  let currentHeight = source.naturalHeight || source.height;

  const createCanvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

  let workCanvas: HTMLCanvasElement | null = null;

  // Step-down halving prevents aliasing/jagged edges when downscaling high-res photos
  while (
    currentWidth * 0.5 >= targetWidth &&
    currentHeight * 0.5 >= targetHeight
  ) {
    const nextWidth = Math.max(targetWidth, Math.round(currentWidth * 0.5));
    const nextHeight = Math.max(targetHeight, Math.round(currentHeight * 0.5));
    const stepCanvas = createCanvas(nextWidth, nextHeight);
    const stepCtx = stepCanvas.getContext('2d');
    if (!stepCtx) break;
    setHighQualitySmoothing(stepCtx);
    stepCtx.drawImage(
      workCanvas ?? source,
      0,
      0,
      currentWidth,
      currentHeight,
      0,
      0,
      nextWidth,
      nextHeight,
    );
    workCanvas = stepCanvas;
    currentWidth = nextWidth;
    currentHeight = nextHeight;
  }

  const finalCanvas = createCanvas(targetWidth, targetHeight);
  const finalCtx = finalCanvas.getContext('2d');
  if (!finalCtx) return null;

  if (fillWhiteBackground) {
    finalCtx.fillStyle = '#FFFFFF';
    finalCtx.fillRect(0, 0, targetWidth, targetHeight);
  }
  setHighQualitySmoothing(finalCtx);
  finalCtx.drawImage(
    workCanvas ?? source,
    0,
    0,
    currentWidth,
    currentHeight,
    0,
    0,
    targetWidth,
    targetHeight,
  );
  return finalCanvas;
}

export async function compressImageFile(
  file: File,
  kind: ImageUploadKind,
): Promise<CompressedImageResult> {
  const validationError = validateImageFile(file, kind);
  if (validationError) {
    throw new Error(validationError);
  }

  const preset = IMAGE_UPLOAD_PRESETS[kind];
  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const sourceWidth = img.naturalWidth || img.width || preset.maxDimension;
  const sourceHeight = img.naturalHeight || img.height || preset.maxDimension;
  const { width, height } = calculateTargetDimensions(
    sourceWidth,
    sourceHeight,
    preset.maxDimension,
  );

  const canvas = renderSteppedCanvas(img, width, height, !preset.preserveAlpha);
  if (!canvas) {
    const fallbackBytes = estimateDataUrlBytes(rawDataUrl);
    if (fallbackBytes > preset.hardMaxBytes) {
      throw new Error(
        'Gambar tidak dapat dikompresi pada perangkat ini. Gunakan berkas yang lebih kecil.',
      );
    }
    return {
      dataUrl: rawDataUrl,
      width,
      height,
      originalBytes: file.size,
      compressedBytes: fallbackBytes,
    };
  }

  const candidates: { dataUrl: string; bytes: number }[] = [];

  const tryEncode = (mime: string, quality?: number) => {
    try {
      const url =
        quality !== undefined
          ? canvas.toDataURL(mime, quality)
          : canvas.toDataURL(mime);
      if (url.startsWith(`data:${mime};base64,`)) {
        const bytes = estimateDataUrlBytes(url);
        candidates.push({ dataUrl: url, bytes });
        return { url, bytes };
      }
    } catch {
      // Ignore unsupported mime encoding
    }
    return null;
  };

  // 1. Try WebP first (supports both transparency and sharp lossy compression)
  for (const quality of preset.qualities) {
    const encoded = tryEncode('image/webp', quality);
    if (!encoded) break; // Browser canvas doesn't support WebP export
    if (encoded.bytes <= preset.targetMaxBytes) {
      break;
    }
  }

  // 2. Fallback / alternative formats if WebP wasn't small enough or unsupported
  const hasFitTarget = candidates.some((c) => c.bytes <= preset.targetMaxBytes);
  if (!hasFitTarget) {
    if (!preset.preserveAlpha) {
      for (const quality of preset.qualities) {
        const encoded = tryEncode('image/jpeg', quality);
        if (encoded && encoded.bytes <= preset.targetMaxBytes) {
          break;
        }
      }
    } else {
      tryEncode('image/png');
    }
  }

  // 3. Ensure at least PNG is attempted if no candidates succeeded
  if (candidates.length === 0) {
    tryEncode('image/png');
  }

  // 4. Pick the highest-quality encoded candidate that meets targetMaxBytes, or the smallest overall
  const rawBytes = estimateDataUrlBytes(rawDataUrl);
  const withinTarget = candidates.find((c) => c.bytes <= preset.targetMaxBytes);
  let best =
    withinTarget ??
    candidates.reduce((prev, curr) => (curr.bytes < prev.bytes ? curr : prev), {
      dataUrl: rawDataUrl,
      bytes: rawBytes,
    });

  // Never bloat an image that was already within dimensions and smaller than re-encoding
  if (
    sourceWidth <= preset.maxDimension &&
    sourceHeight <= preset.maxDimension &&
    rawBytes < best.bytes
  ) {
    best = { dataUrl: rawDataUrl, bytes: rawBytes };
  }

  if (best.bytes > preset.hardMaxBytes) {
    throw new Error(
      'Gambar masih terlalu besar setelah dikompresi. Gunakan gambar dengan area yang lebih fokus.',
    );
  }

  return {
    dataUrl: best.dataUrl,
    width,
    height,
    originalBytes: file.size,
    compressedBytes: best.bytes,
  };
}
