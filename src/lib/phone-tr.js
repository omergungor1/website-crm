/** Sadece rakamlar */
export function digitsOnly(s) {
  return String(s || '').replace(/\D/g, '');
}

/**
 * Cep: 05XX XXX XX XX (11 rakam, 05 ile başlar)
 */
export function formatTurkishMobileInput(raw) {
  const d = digitsOnly(raw).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 4) return d;
  if (d.length <= 7) return `${d.slice(0, 4)} ${d.slice(4)}`;
  if (d.length <= 9) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9, 11)}`;
}

export function isValidTurkishMobile(raw) {
  const d = digitsOnly(raw);
  return /^05\d{9}$/.test(d);
}

/**
 * Sabit hat: 0XXX XXX XX XX (11 rakam, 0 ile başlar — alan kodu dahil)
 */
export function formatTurkishLandlineInput(raw) {
  const d = digitsOnly(raw).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 4) return d;
  if (d.length <= 7) return `${d.slice(0, 4)} ${d.slice(4)}`;
  if (d.length <= 9) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9, 11)}`;
}

/** Boş veya geçerli 11 haneli sabit */
export function isValidTurkishLandlineOptional(raw) {
  const t = String(raw || '').trim();
  if (!t) return true;
  const d = digitsOnly(raw);
  return /^0\d{10}$/.test(d);
}

/** DB’de tutarlı saklama: gösterim formatı (boşluklu) */
export function normalizeMobileForStore(raw) {
  if (!isValidTurkishMobile(raw)) return null;
  return formatTurkishMobileInput(raw).trim();
}

export function normalizeLandlineForStore(raw) {
  const t = String(raw || '').trim();
  if (!t) return null;
  if (!isValidTurkishLandlineOptional(raw)) return null;
  return formatTurkishLandlineInput(raw).trim();
}
