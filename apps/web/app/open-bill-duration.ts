export function openBillDuration(createdAt: string, now: number): string {
  const opened = new Date(createdAt).getTime();
  if (!Number.isFinite(opened) || !Number.isFinite(now))
    return 'Durasi belum tersedia';
  const minutes = Math.max(0, Math.floor((now - opened) / 60_000));
  if (!minutes) return 'Baru dibuka';
  if (minutes < 60) return `${minutes} menit`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)
    return `${hours} jam${minutes % 60 ? ` ${minutes % 60} mnt` : ''}`;
  const days = Math.floor(hours / 24);
  return `${days} hari${hours % 24 ? ` ${hours % 24} jam` : ''}`;
}
