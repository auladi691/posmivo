import { api } from './lib';

export async function submitShiftAttempt(
  scope: string,
  path: string,
  body: Record<string, unknown>,
) {
  const storageKey = `pos-pending-shift:${scope}:${path}`;
  const payload = JSON.stringify(body);
  function prepare() {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const attempt = JSON.parse(saved) as { key: string; payload: string };
      if (attempt.payload !== payload)
        throw new Error(
          'Hasil pencatatan sebelumnya belum pasti. Kirim ulang isian yang sama untuk memeriksanya.',
        );
      return attempt.key;
    }
    const key = crypto.randomUUID();
    localStorage.setItem(storageKey, JSON.stringify({ key, payload }));
    return key;
  }

  const key = navigator.locks
    ? await navigator.locks.request(storageKey, prepare)
    : prepare();
  function clear() {
    const saved = localStorage.getItem(storageKey);
    if (saved && (JSON.parse(saved) as { key: string }).key === key)
      localStorage.removeItem(storageKey);
  }

  try {
    await api(path, 'POST', body, key);
  } catch (error) {
    if (
      [400, 403, 404, 409, 422].includes(
        Number((error as { status?: number }).status),
      )
    )
      clear();
    throw error;
  }
  clear();
}
