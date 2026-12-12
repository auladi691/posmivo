'use client';

import { useState } from 'react';

/** Keep the page outside the desktop/mobile branches; filters start a fresh result set. */
export function useListPage<T>(rows: T[], filterKey: string) {
  const size = 25;
  const [cursor, setCursor] = useState({ filterKey, page: 1 });
  if (filterKey !== cursor.filterKey) setCursor({ filterKey, page: 1 });
  const totalPages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(
    filterKey === cursor.filterKey ? cursor.page : 1,
    totalPages,
  );
  return {
    rows: rows.slice((page - 1) * size, page * size),
    pagination: {
      page,
      totalPages,
      onPageChange: (next: number) => setCursor({ filterKey, page: next }),
    },
  };
}
