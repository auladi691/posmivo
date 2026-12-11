const jakartaDate = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeZone: 'Asia/Jakarta',
});

export function normalizeWaPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0062')) return `62${digits.slice(4).replace(/^0+/, '')}`;
  if (digits.startsWith('620')) return `62${digits.slice(3).replace(/^0+/, '')}`;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function buildUpgradeWhatsappUrl(params: {
  phone?: string | null;
  status: 'approved' | 'rejected';
  businessName?: string | null;
  outletLimit?: number | null;
  amount?: number | null;
  activeUntil?: string | null;
  reviewNote?: string | null;
}): string | null {
  const waPhone = normalizeWaPhone(params.phone);
  if (!waPhone) return null;
  const business = params.businessName?.trim() || 'usaha kamu';
  const outlets = params.outletLimit ?? 1;
  const formattedAmount = params.amount
    ? `Rp${Number(params.amount).toLocaleString('id-ID')}`
    : '';
  let text = '';
  if (params.status === 'approved') {
    const until = params.activeUntil
      ? ` (aktif sampai ${jakartaDate.format(new Date(params.activeUntil))} WIB)`
      : '';
    text = `Halo pemilik ${business}, upgrade Posmivo Pro (${outlets} outlet${formattedAmount ? `, ${formattedAmount}` : ''}) sudah dikonfirmasi dan aktif${until}. Silakan buka kembali aplikasi Posmivo untuk mulai memakai fitur Pro.`;
  } else {
    const reason = params.reviewNote?.trim()
      ? ` Catatan: ${params.reviewNote.trim()}.`
      : '';
    text = `Halo pemilik ${business}, bukti bayar Posmivo Pro (${outlets} outlet${formattedAmount ? `, ${formattedAmount}` : ''}) belum dapat kami konfirmasi.${reason} Silakan periksa dan kirim ulang screenshot bukti bayar di menu Pengaturan > Paket & Upgrade Pro.`;
  }
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
}
