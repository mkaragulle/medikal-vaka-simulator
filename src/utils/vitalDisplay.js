import { formatVitalMeasurement } from './clinicalFormatters.js';

const MEASURE = /^([<>≤≥~%]*\s*\d+(?:[.,]\d+)*(?:\s*[/–-]\s*\d+(?:[.,]\d+)*)?)\s*(\/\s*dk|mmHg|mg\/dL|mmol\/L|°C|sn|saniye|%)?(?:\s*[,;:-]\s*|\s+|$)(.*)$/iu;

const decimals = (text) => text.replace(/(\d)\.(\d{1,2})(?!\d)/g, '$1,$2');

/** Vital bulguyu sayı, birim ve not olarak ayırır; sayı içermeyen değer metin olarak döner. */
export function vitalParts(label, value = '') {
  const source = String(value || '').trim();
  const owner = /^anne\s*:\s*/iu.test(source) ? 'anne' : '';
  const raw = source.replace(/^anne\s*:\s*/iu, '');
  const match = raw.match(MEASURE);
  if (!match) return { number: '', unit: '', text: decimals(raw).replace(/\.$/, '').replace(/saniye/g, 'sn') || '—', note: owner };
  const known = formatVitalMeasurement(label, raw.replace(/,(\s)/g, '$1'));
  let number = match[1].replace(/\s/g, '').replace(/(\d)\.(\d)/g, '$1,$2');
  let unit = (match[2] || known.unit || '').replace(/\s/g, '').replace('saniye', 'sn');
  if (unit === '%') { number = `%${number.replace('%', '')}`; unit = ''; }
  return { number, unit, text: '', note: [owner, decimals(match[3].trim())].filter(Boolean).join(', ') };
}
