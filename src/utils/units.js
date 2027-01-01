// Sayı ile birimi aynı satırda tutar: "3,2 mg/dL" ortadan bölünmez.
const UNIT = '(?:mmHg|cmH₂O|cmH2O|mOsm|mEq|mmol|µmol|umol|nmol|pmol|mol|mIU|µIU|IU|MET|kcal|mcg|µg|ug|ng|pg|mg|kg|g|mL|ml|dL|L|fL|µL|uL|U|mm³|mm3|mm|cm²|cm|nm|µm|m²|ms|msn|sn|saniye|dk|dakika|saat|gün|hafta|ay|yıl|yaş|°C|Hz|mV|%|ünite|puan)';
const NUMBER_UNIT = new RegExp(`(\\d)[ \\t]+(?=${UNIT}(?![\\p{L}\\p{N}]))`, 'gu');
const SLASH_UNIT = /((?:mmol|µmol|nmol|mEq|mOsm|mIU|µIU|IU|mcg|µg|ng|pg|mg|kg|g|mL|dL|L|U|mm|atım|kcal|\d))\/(?=(?:dL|mL|µL|L|kg|dk|saat|sa|gün|mm|m²|HPF|dakika|\d))/gu;
const WORD_JOINER = '\u2060';

export function keepUnits(value) {
  if (typeof value !== 'string' || !/\d/.test(value)) return value;
  return value.replace(NUMBER_UNIT, '$1\u00a0').replace(SLASH_UNIT, `$1/${WORD_JOINER}`).replace(/(\d)([–-])(?=\d)/gu, `$1${WORD_JOINER}$2${WORD_JOINER}`).replace(/([<>≤≥≈~])\s+(?=\d)/gu, '$1\u00a0');
}

// Birim dönüştürücü: [ad, geleneksel birim, SI birimi, çarpan, ondalık]
export const unitConversions = [
  ['Glukoz', 'mg/dL', 'mmol/L', 1 / 18.016, 1], ['Kreatinin', 'mg/dL', 'µmol/L', 88.42, 0], ['Üre', 'mg/dL', 'mmol/L', 1 / 6.006, 1], ['BUN', 'mg/dL', 'mmol/L', 0.357, 1],
  ['Bilirubin', 'mg/dL', 'µmol/L', 17.1, 1], ['Kalsiyum', 'mg/dL', 'mmol/L', 0.2495, 2], ['Magnezyum', 'mg/dL', 'mmol/L', 0.4114, 2], ['Fosfor', 'mg/dL', 'mmol/L', 0.3229, 2],
  ['Kolesterol (total, LDL, HDL)', 'mg/dL', 'mmol/L', 1 / 38.67, 2], ['Trigliserid', 'mg/dL', 'mmol/L', 1 / 88.57, 2], ['Ürik asit', 'mg/dL', 'µmol/L', 59.48, 0], ['Laktat', 'mg/dL', 'mmol/L', 1 / 9.008, 1],
  ['Hemoglobin', 'g/dL', 'g/L', 10, 0], ['Albumin', 'g/dL', 'g/L', 10, 0], ['Demir', 'µg/dL', 'µmol/L', 0.179, 1], ['Kortizol', 'µg/dL', 'nmol/L', 27.59, 0],
  ['PaCO₂ / PaO₂', 'mmHg', 'kPa', 0.13332, 1], ['Ağırlık', 'lb', 'kg', 0.45359, 1], ['Sıcaklık', '°F', '°C', null, 1],
].map(([name, from, to, factor, digits]) => ({ name, from, to, digits, forward: factor ? (x) => x * factor : (x) => (x - 32) / 1.8, back: factor ? (x) => x / factor : (x) => x * 1.8 + 32 }));
