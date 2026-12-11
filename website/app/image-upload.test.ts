import { describe, expect, it } from 'vitest';
import {
  calculateTargetDimensions,
  estimateDataUrlBytes,
  formatFileSize,
  IMAGE_UPLOAD_PRESETS,
  validateImageFile,
} from './image-upload';

describe('image upload & auto-compression utilities', () => {
  it('calculates proportional target dimensions without upscaling smaller images', () => {
    expect(calculateTargetDimensions(600, 400, 960)).toEqual({
      width: 600,
      height: 400,
    });
    expect(calculateTargetDimensions(4000, 3000, 960)).toEqual({
      width: 960,
      height: 720,
    });
    expect(calculateTargetDimensions(1500, 3000, 1200)).toEqual({
      width: 600,
      height: 1200,
    });
    expect(calculateTargetDimensions(1024, 1024, 512)).toEqual({
      width: 512,
      height: 512,
    });
  });

  it('estimates byte size accurately from Base64 Data URLs', () => {
    const sample =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    expect(estimateDataUrlBytes(sample)).toBe(68);
  });

  it('formats file sizes cleanly for UI feedback', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(48 * 1024)).toBe('48 KB');
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1,5 MB');
  });

  it('validates allowed image MIME types and maximum input file size', () => {
    expect(
      validateImageFile(
        { type: 'image/png', size: 2 * 1024 * 1024 },
        'product',
      ),
    ).toBeNull();
    expect(
      validateImageFile({ type: 'image/jpeg', size: 5 * 1024 * 1024 }, 'qris'),
    ).toBeNull();
    expect(
      validateImageFile({ type: 'image/webp', size: 1024 * 1024 }, 'logo'),
    ).toBeNull();

    expect(
      validateImageFile({ type: 'image/svg+xml', size: 1024 }, 'logo'),
    ).toContain('PNG, JPG, atau WebP');
    expect(
      validateImageFile({ type: 'application/pdf', size: 1024 }, 'qris'),
    ).toContain('PNG, JPG, atau WebP');
    expect(
      validateImageFile({ type: 'image/png', size: 0 }, 'product'),
    ).toContain('kosong');
    expect(
      validateImageFile(
        {
          type: 'image/jpeg',
          size: IMAGE_UPLOAD_PRESETS.product.maxInputBytes + 1,
        },
        'product',
      ),
    ).toContain('maksimal');
  });
});
