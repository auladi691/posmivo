'use client';

import { useState } from 'react';
import { DEFAULT_PRODUCT_IMAGE } from './lib';

export function ProductImage({
  name,
  imageUrl,
  className = '',
}: {
  name?: string;
  imageUrl?: string | null;
  className?: string;
}) {
  const requested = imageUrl?.trim() || DEFAULT_PRODUCT_IMAGE;
  const [failedUrl, setFailedUrl] = useState('');
  const fallback =
    requested === DEFAULT_PRODUCT_IMAGE || failedUrl === requested;

  return (
    <img
      className={`menuImage ${className}`}
      src={fallback ? DEFAULT_PRODUCT_IMAGE : requested}
      alt={fallback ? `Foto ${name || 'menu'} belum tersedia` : ''}
      data-fallback={fallback ? 'true' : undefined}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (!fallback) setFailedUrl(requested);
      }}
    />
  );
}
