// Display uses Indonesian separators; stored values use a decimal point.
export function normalizeRupiahInput(value: string) {
  const text = value.trim().replace(/^Rp\s*/i, '');
  if (!/^[\d.]*?(?:,\d*)?$/.test(text)) return null;
  return text
    .replace(/\./g, '')
    .replace(',', '.')
    .replace(/^0+(?=\d)/, '');
}

export function formatRupiahInput(value: string | number | undefined) {
  const text = String(value ?? '');
  if (!text) return '';
  const [integer = '', decimal] = text.split('.');
  const grouped = integer
    .replace(/^0+(?=\d)/, '')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grouped || '0'}${decimal === undefined ? '' : `,${decimal}`}`;
}

export function currencyError(
  raw: string | null,
  min: number,
  fractionDigits: number,
) {
  if (raw === null || (raw !== '' && !/^\d+(?:\.\d*)?$/.test(raw)))
    return 'Masukkan nominal dengan angka. Gunakan koma untuk desimal.';
  if (!raw) return '';
  const [integer, decimal = ''] = raw.split('.');
  if (decimal.replace(/0+$/, '').length > fractionDigits)
    return fractionDigits === 0
      ? 'Masukkan nominal rupiah tanpa desimal.'
      : `Gunakan maksimal ${fractionDigits} angka di belakang koma.`;
  if (integer!.length > 14 - fractionDigits || Number(raw) > 100_000_000)
    return 'Nominal terlalu besar. Periksa kembali angkanya.';
  if (Number(raw) < min)
    return `Masukkan nominal minimal Rp ${formatRupiahInput(min)}.`;
  return '';
}
