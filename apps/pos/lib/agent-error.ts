export function printerAgentMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/abort|cancel|fetch failed|network request failed/i.test(message))
    return 'Layanan printer sedang menyambung ulang.';
  return message || 'Layanan printer belum dapat terhubung.';
}
