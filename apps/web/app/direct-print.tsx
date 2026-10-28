'use client';

import { useCallback, useRef, useState } from 'react';
import { printTargetLabels, type PrintTarget } from '@pos/contracts';
import { api } from './lib';
import { useFeedback } from './feedback';

export function useDirectPrint() {
  const { notify, confirm } = useFeedback();
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const requests = useRef(new Map<string, string>());
  const send = useCallback(
    async (orderId: string, target: PrintTarget, itemIds: string[] = []) => {
      if (sending.current) return;
      sending.current = true;
      setBusy(true);
      try {
        const items = target === 'customer' ? [] : [...new Set(itemIds)].sort();
        const scope = JSON.stringify([orderId, target, items]);
        const key = requests.current.get(scope) ?? crypto.randomUUID();
        requests.current.set(scope, key);
        const result = await api(
          `/sales/${encodeURIComponent(orderId)}/print`,
          'POST',
          { target, itemIds: items },
          key,
        );
        requests.current.delete(scope);
        notify(
          result.status === 'processing'
            ? `${printTargetLabels[target]} sedang dicetak.`
            : result.reused
              ? `${printTargetLabels[target]} sudah ada di antrean cetak.`
              : `${printTargetLabels[target]} masuk antrean cetak.`,
          'info',
        );
      } catch (cause) {
        if ((cause as { code?: string }).code === 'PRINT_RESULT_UNCERTAIN') {
          const items =
            target === 'customer' ? [] : [...new Set(itemIds)].sort();
          requests.current.delete(JSON.stringify([orderId, target, items]));
          const retryKey = crypto.randomUUID();
          confirm({
            title: 'Periksa hasil cetak sebelumnya',
            description:
              'Sebagian atau seluruh struk mungkin sudah keluar. Cetak ulang hanya jika kertas belum lengkap; ini dapat menghasilkan salinan tambahan.',
            actionLabel: 'Sudah diperiksa, cetak ulang',
            successMessage: 'Permintaan cetak ulang masuk antrean.',
            action: () =>
              api(
                `/sales/${encodeURIComponent(orderId)}/print`,
                'POST',
                { target, itemIds: items, confirmDuplicate: true },
                retryKey,
              ),
          });
          return;
        }
        notify(
          cause instanceof Error
            ? cause.message
            : 'Permintaan cetak belum dapat dikirim. Coba lagi.',
          'error',
        );
      } finally {
        sending.current = false;
        setBusy(false);
      }
    },
    [notify, confirm],
  );
  return { send, busy };
}

export function DirectPrintControl({
  orderId,
  targets,
  label,
}: {
  orderId: string;
  targets: readonly PrintTarget[];
  label: string;
}) {
  const { send, busy } = useDirectPrint();
  return (
    <span className="directPrintControl">
      <select
        className="printSelect"
        aria-label={label}
        value=""
        disabled={busy}
        onChange={(event) =>
          void send(orderId, event.target.value as PrintTarget)
        }
      >
        <option value="" disabled>
          {busy ? 'Mengirim…' : 'Cetak'}
        </option>
        {targets.map((target) => (
          <option value={target} key={target}>
            {target === 'customer'
              ? 'Struk / tagihan pelanggan'
              : printTargetLabels[target]}
          </option>
        ))}
      </select>
    </span>
  );
}
