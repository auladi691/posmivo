const outletDay = (value: number | string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));

export function shiftOpenedOnEarlierDay(openedAt: string, now = Date.now()) {
  if (!Number.isFinite(new Date(openedAt).getTime())) return false;
  return outletDay(openedAt) < outletDay(now);
}
