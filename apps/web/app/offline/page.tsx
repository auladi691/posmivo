'use client';
import { useEffect, useState } from 'react';
import Receipt from '../receipt/[id]/page';
export default function OfflineReceipt() {
  const [params, setParams] = useState<Promise<{ id: string }> | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('receipt');
    if (id && /^[0-9a-f-]{36}$/i.test(id)) setParams(Promise.resolve({ id }));
  }, []);
  return params ? (
    <Receipt params={params} />
  ) : (
    <p role="status">Menyiapkan struk…</p>
  );
}
