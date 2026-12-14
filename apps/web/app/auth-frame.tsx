'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { posmivoBrand } from '@pos/contracts';
import styles from './pin-login.module.css';

export function AuthFrame({
  title,
  description,
  brandOnBackdrop = false,
  children,
}: {
  title: string;
  description?: string;
  brandOnBackdrop?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [title]);
  return (
    <main className={styles.scene} data-brand-on-backdrop={brandOnBackdrop || undefined}>
      {brandOnBackdrop && (
        <img
          className={styles.backdropBrand}
          src="/images/brand/kafe/logo-white.svg"
          alt={posmivoBrand.name}
          width={146}
          height={32}
        />
      )}
      <picture className={styles.backdrop} aria-hidden="true">
        <source
          media="(min-width: 741px) and (orientation: portrait)"
          srcSet="/images/brand/kafe/ilustrasi-ponsel.webp"
        />
        <img
          src="/images/brand/kafe/ilustrasi-tablet.webp"
          alt=""
          width="1280"
          height="800"
          fetchPriority="high"
        />
      </picture>
      <div className={styles.caption}>
        <h2>Kasir siap sebelum antrean datang.</h2>
        <p>Pesanan, pembayaran, dan penjualan hari ini tetap tercatat.</p>
      </div>
      <section className={styles.content} aria-labelledby={id}>
        {!brandOnBackdrop && (
          <img
            className={styles.brand}
            src="/images/brand/kafe/logo.svg"
            alt={posmivoBrand.name}
            width={146}
            height={32}
          />
        )}
        <div className={styles.panel}>
          <header className={styles.heading}>
            <h1 id={id} ref={heading} tabIndex={-1}>
              {title}
            </h1>
            {description && <p>{description}</p>}
          </header>
          {children}
        </div>
      </section>
    </main>
  );
}
