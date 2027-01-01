import { localBackend } from '../services/localBackend.js';

const DEVICE_KEY = 'klinikiq-prefs-v1';
const LEGACY_THEME_KEY = 'klinikiq-theme-v1';

export const COLOR_THEMES = [['murdum', 'Mürdüm'], ['petrol', 'Petrol'], ['lacivert', 'Lacivert'], ['grafit', 'Grafit']];
export const TEXT_SIZES = [['s', 'Küçük'], ['m', 'Orta'], ['l', 'Büyük'], ['xl', 'Çok büyük']];
const CHOICES = {
  mode: ['light', 'dark', 'system'], color: COLOR_THEMES.map(([id]) => id), size: TEXT_SIZES.map(([id]) => id), reading: ['serif', 'sans'],
  examCount: [5, 10, 20, 40, 100], examPace: [60, 90, 120],
};
export const defaultPrefs = { mode: 'light', color: 'murdum', size: 'm', reading: 'serif', terms: true, autoTests: false, examCount: 10, examPace: 90, examInstant: false, dailyGoal: 20 };

export function normalizePrefs(value) {
  const next = { ...defaultPrefs };
  Object.keys(defaultPrefs).forEach((key) => {
    const candidate = value?.[key];
    if (CHOICES[key]) { if (CHOICES[key].includes(candidate)) next[key] = candidate; } else if (typeof candidate === typeof defaultPrefs[key]) next[key] = candidate;
  });
  next.dailyGoal = Math.min(200, Math.max(5, Math.round(next.dailyGoal) || defaultPrefs.dailyGoal));
  return next;
}

export function loadDevicePrefs() {
  const stored = localBackend.read(DEVICE_KEY, null);
  if (stored) return normalizePrefs(stored);
  return normalizePrefs({ mode: localBackend.read(LEGACY_THEME_KEY, 'light') });
}

export function saveDevicePrefs(prefs) { localBackend.write(DEVICE_KEY, prefs); }

export const PROFILE_FIELDS = ['school', 'year', 'target', 'examDate', 'avatar'];
export function normalizeProfile(value) {
  return Object.fromEntries(PROFILE_FIELDS.map((key) => [key, typeof value?.[key] === 'string' ? value[key].slice(0, 120) : '']));
}

/** Sınava kalan gün; tarih yoksa ya da geçmişse null. */
export function daysUntil(dateText, now = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText || '');
  if (!match) return null;
  const days = Math.round((Date.UTC(match[1], match[2] - 1, match[3]) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  return days >= 0 ? days : null;
}
