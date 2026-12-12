'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { posmivoBrand } from '@pos/contracts';
import styles from './pin-login.module.css';

export function AuthFrame({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [title]);
  return (
    <main className={styles.scene}>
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
        <div className={styles.brand}>
          <img
            src="/images/brand/posmivo-symbol.svg?v=kafe1"
            alt=""
            width="36"
            height="36"
          />
          {posmivoBrand.name}
        </div>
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
