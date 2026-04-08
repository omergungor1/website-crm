/** Haftalık çalışma saati — DB’de working_hours (text) içinde JSON string */

export const WORKING_DAY_KEYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const WORKING_DAY_LABELS = {
  monday: 'Pazartesi',
  tuesday: 'Salı',
  wednesday: 'Çarşamba',
  thursday: 'Perşembe',
  friday: 'Cuma',
  saturday: 'Cumartesi',
  sunday: 'Pazar',
};

/** @returns {Record<string, { is24h: boolean, open: string, close: string }>} */
export function createEmptyWorkingSchedule() {
  const s = {};
  for (const k of WORKING_DAY_KEYS) {
    s[k] = { is24h: false, open: '', close: '' };
  }
  return s;
}

/**
 * @param {string|null|undefined} raw
 */
export function parseWorkingHoursFromDb(raw) {
  const empty = createEmptyWorkingSchedule();
  if (!raw || typeof raw !== 'string') return empty;
  const t = raw.trim();
  if (!t) return empty;
  if (t[0] !== '{') return empty;
  try {
    const parsed = JSON.parse(t);
    if (!parsed || typeof parsed !== 'object') return empty;
    const out = { ...empty };
    for (const k of WORKING_DAY_KEYS) {
      const d = parsed[k];
      if (d && typeof d === 'object') {
        out[k] = {
          is24h: Boolean(d.is24h),
          open: typeof d.open === 'string' ? d.open : '',
          close: typeof d.close === 'string' ? d.close : '',
        };
      }
    }
    return out;
  } catch {
    return empty;
  }
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidTime(s) {
  return typeof s === 'string' && TIME_RE.test(s.trim());
}

/**
 * @param {Record<string, { is24h: boolean, open: string, close: string }>} schedule
 * @returns {string|null} hata mesajı
 */
export function validateWorkingSchedule(schedule) {
  if (!schedule || typeof schedule !== 'object') {
    return 'Çalışma saatleri geçersiz.';
  }
  for (const k of WORKING_DAY_KEYS) {
    const d = schedule[k];
    if (!d) continue;
    if (d.is24h) continue;
    const open = String(d.open || '').trim();
    const close = String(d.close || '').trim();
    if (!open || !close) {
      return `${WORKING_DAY_LABELS[k]} için açılış ve kapanış saatini girin veya 24 saat seçin.`;
    }
    if (!isValidTime(open) || !isValidTime(close)) {
      return `${WORKING_DAY_LABELS[k]} için geçerli saat formatı kullanın (SS:DD).`;
    }
  }
  return null;
}
