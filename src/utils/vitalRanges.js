const UNIT_YEARS = { yaş: 1, ay: 1 / 12, hafta: 1 / 52, gün: 1 / 365, saat: 1 / 8760 };

/** "18 aylık", "3 günlük", "42 yaşında" gibi metinden yıl olarak yaş; bulunamazsa null. */
export function ageInYears(text = '') {
  const match = String(text).match(/(\d+(?:[.,]\d+)?)\s*(yaş|ay|hafta|gün|saat)/iu);
  if (!match) return /yenidoğan/iu.test(text) ? 0 : null;
  return Number(match[1].replace(',', '.')) * UNIT_YEARS[match[2].toLocaleLowerCase('tr')];
}

// Çocukta uyanıkken beklenen nabız ve solunum aralıkları (PALS tabloları), sistolik alt sınır: 70 + 2 × yaş.
const BANDS = [
  { to: 0.25, pulse: [100, 205], breath: [30, 60], low: 60, high: 100 },
  { to: 1, pulse: [100, 180], breath: [30, 53], low: 70, high: 110 },
  { to: 3, pulse: [98, 140], breath: [22, 37], low: 72, high: 113 },
  { to: 6, pulse: [80, 120], breath: [20, 28], low: 76, high: 117 },
  { to: 12, pulse: [75, 118], breath: [18, 25], low: 82, high: 122 },
  { to: 16, pulse: [60, 100], breath: [12, 20], low: 90, high: 130 },
];

export function rangesForAge(age) {
  const band = age === null ? null : BANDS.find((item) => age < item.to);
  return band || { pulse: [51, 99], breath: [12, 20], low: 90, high: 139 };
}

/** Yaşa göre 'high', 'low' ya da ''. */
export function vitalDeviation(label, number, age) {
  if (number === null || !Number.isFinite(number)) return '';
  const range = rangesForAge(age);
  const limits = {
    TA: [range.low, range.high], Nabız: range.pulse, Solunum: range.breath,
    SpO2: [95, 100], Ateş: [35.5, 37.9], 'Şok indeksi': [0, 0.89],
  }[label];
  if (!limits) return '';
  return number < limits[0] ? 'low' : number > limits[1] ? 'high' : '';
}
