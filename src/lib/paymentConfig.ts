export const DANA_NUMBER = '081572987102';
export const WA_NUMBER = '6281572987102';
export const PREMIUM_PRICE_IDR = 5000;
export const PREMIUM_DURATION_DAYS = 7;
export const PREMIUM_DURATION_MS = PREMIUM_DURATION_DAYS * 24 * 60 * 60 * 1000;
export const ADMIN_EMAIL = 'aria.sukmawardana@gmail.com';

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatShortDate(epochMs: number): string {
  return new Date(epochMs).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildDanaWhatsAppMessage(params: {
  orderId: string;
  memberId: string;
  userName: string;
  senderName: string;
  referenceCode?: string;
}): string {
  const lines = [
    'Halo Admin KuraStream, saya sudah transfer *Premium Mingguan (Rp 5.000 / 7 hari)* ke DANA *081572987102*.',
    '',
    `ID Member: #${params.memberId}`,
    `Nama Profil: ${params.userName}`,
    `Nama Pengirim DANA: ${params.senderName}`,
    `Order ID: ${params.orderId}`,
  ];
  if (params.referenceCode?.trim()) {
    lines.push(`Catatan/Ref: ${params.referenceCode.trim()}`);
  }
  lines.push('', 'Saya lampirkan bukti transfernya. Mohon diaktifkan ya, terima kasih!');
  return lines.join('\n');
}

export function buildDanaWhatsAppUrl(params: {
  orderId: string;
  memberId: string;
  userName: string;
  senderName: string;
  referenceCode?: string;
}): string {
  const text = buildDanaWhatsAppMessage(params);
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}
