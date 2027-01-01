#!/usr/bin/env node
/*
 * Vaka bankası denetimi: npm run audit
 * "HATA" düzeyindeki bir bulgu varsa çıkış kodu 1 olur; yeni içerik eklenince çalıştırılır.
 * Kurallar tıbbi doğruluğu kanıtlamaz; çelişki, biçim ve yineleme yakalar.
 */
import { cases } from '../src/data/cases.js';

const only = process.argv.includes('--rule') ? process.argv[process.argv.indexOf('--rule') + 1] : '';
const list = process.argv.includes('--list');
const found = [];
const add = (level, rule, id, text) => found.push({ level, rule, id, text });

const num = (text) => {
  const match = String(text ?? '').replace(/−/g, '-').match(/-?\d{1,3}(?:\.\d{3})+(?![\d])|-?\d+(?:[.,]\d+)?/);
  if (!match) return null;
  return /^-?\d{1,3}(?:\.\d{3})+$/.test(match[0]) && !/^-?0\./.test(match[0]) ? Number(match[0].replace(/\./g, '')) : Number(match[0].replace(',', '.'));
};
const plain = (text) => String(text ?? '').toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const words = (text) => new Set(plain(text).split(' ').filter((word) => word.length > 3));
const similarity = (a, b) => { let hit = 0; a.forEach((word) => { if (b.has(word)) hit += 1; }); return hit / (a.size + b.size - hit || 1); };
const ageOf = (text) => { const match = String(text).match(/(\d+)\s*(yaş|ay|hafta|gün|saat)/i); return match ? Number(match[1]) * ({ yaş: 1, ay: 1 / 12, hafta: 1 / 52, gün: 1 / 365, saat: 1 / 8760 })[match[2].toLocaleLowerCase('tr')] : null; };
const sexOf = (text) => (/\b(kadın|kız)\b/iu.test(text) ? 'K' : /(^|\s)(erkek|oğlan)(\s|$)/iu.test(text) ? 'E' : '');
const rowsOf = (item) => (item.rows || item.result?.rows || item.result?.values || []).filter((row) => Array.isArray(row) && row.length >= 4);

function checkRange(row) {
  const [, rawValue, rawRange, rawFlag] = row.map((cell) => String(cell ?? ''));
  const value = num(rawValue);
  // Değer, aralık ve birimler doğrudan karşılaştırılabiliyorsa bakılır.
  const unit = (text) => text.replace(/[\d.,<>≤≥–\-\s]/g, '').toLowerCase();
  if (value === null || /\d\s*[-–/]\s*\d/.test(rawValue) || /[<>≤≥]/.test(rawValue) || (unit(rawRange) && unit(rawRange) !== unit(rawValue))) return '';
  const span = rawRange.match(/^\s*([\d.,]+)\s*[-–]\s*([\d.,]+)[^\d]*$/); const cap = rawRange.match(/^\s*[<≤]\s*([\d.,]+)[^\d]*$/); const floor = rawRange.match(/^\s*[>≥]\s*([\d.,]+)[^\d]*$/);
  let position = '';
  if (span) position = value < num(span[1]) ? 'low' : value > num(span[2]) ? 'high' : 'in';
  else if (cap) position = value > num(cap[1]) ? 'high' : 'in';
  else if (floor) position = value < num(floor[1]) ? 'low' : 'in';
  if (!position) return '';
  const flag = rawFlag.toLocaleLowerCase('tr');
  if (/normal|sınır|referans|yakın|uygun|değil|yok|hedef/.test(flag)) return /^(normal|referans içinde|referans aralığında|normal aralıkta)$/.test(flag) && position !== 'in' ? `"${rawFlag}" yazıyor ama ${rawValue} aralık dışında (${rawRange})` : '';
  if (/düşük|azalmış/.test(flag) && position !== 'low') return `"${rawFlag}" yazıyor ama ${rawValue}, aralık ${rawRange}`;
  if (/yüksek|artmış|uzamış/.test(flag) && position !== 'high') return `"${rawFlag}" yazıyor ama ${rawValue}, aralık ${rawRange}`;
  return '';
}

const ids = new Set();
const prints = [];
for (const item of cases) {
  const { id } = item;
  const spot = item.caseType === 'spot' || item.branchId === 'tus-spot-olgular';
  if (ids.has(id)) add('HATA', 'kimlik', id, 'yinelenen kimlik'); ids.add(id);
  for (const key of ['branchId', 'difficulty', ...(spot ? [] : ['title']), ...(spot ? [] : ['stem'])]) if (!item[key]) add('HATA', 'eksik-alan', id, key);
  const { options = [], correct, question: inner } = item.diagnosis || {};
  const question = item.question || inner || '';
  if (!question) add('HATA', 'eksik-alan', id, 'soru kökü');
  if (options.length !== 5 || new Set(options.map(plain)).size !== 5) add('HATA', 'şıklar', id, `${options.length} şık, ${new Set(options.map(plain)).size} farklı`);
  if (!options.includes(correct)) add('HATA', 'cevap-anahtarı', id, 'doğru yanıt şıklarda yok');
  const others = options.filter((option) => option !== correct).map((option) => option.length);
  if (correct && correct.length > 30 && correct.length > 1.4 * Math.max(...others)) add('UYARI', 'uzun-doğru-şık', id, `${correct.length} / en uzun yanlış ${Math.max(...others)}`);
  if (options.some((option) => /hepsi$|hiçbiri$|yukarıdaki/i.test(option))) add('UYARI', 'hepsi-hiçbiri', id, '');
  if (correct && plain(correct).length > 6 && plain(question).includes(plain(correct))) add('HATA', 'cevap-kökte', id, correct);
  if (correct && plain(correct).length > 9 && plain(`${item.title} ${item.stem}`).includes(plain(correct)) && /tanı|hastalık/i.test(question)) add('UYARI', 'cevap-öyküde', id, correct);

  if (item.staged) {
    for (const key of ['examPearl', 'examTrap', 'whenItChanges', 'patientLead']) if (!item[key]) add('HATA', 'eksik-alan', id, key);
    if (item.missingReferences.length) add('HATA', 'kaynak', id, item.missingReferences.join(', '));
    if (!item.references.length) add('BİLGİ', 'kaynak-yok', id, '');
    for (const step of [{ options, correct, notes: item.optionNotes, question }, ...item.steps]) {
      if (new Set(step.options.map(plain)).size !== 5) add('HATA', 'şıklar', id, step.question);
      if (step.options.some((option) => !step.notes[option])) add('HATA', 'gerekçe-eksik', id, step.question);
      const longest = Math.max(...step.options.filter((option) => option !== step.correct).map((option) => option.length));
      if (step.correct.length > 30 && step.correct.length > 1.4 * longest) add('UYARI', 'uzun-doğru-şık', id, step.question);
    }
  }

  const who = `${item.demographics || ''} ${item.patientIntro?.profile || ''} ${item.patientLead || ''}`;
  const story = `${who} ${item.stem}`;
  const ages = [item.demographics, item.patientIntro?.profile, item.patientLead].map(ageOf).filter((age) => age !== null);
  if (ages.length && Math.max(...ages) - Math.min(...ages) > 0.99) add('HATA', 'yaş-çelişkisi', id, ages.join(' / '));
  const sexes = new Set([item.demographics, item.patientIntro?.profile, item.patientLead].map((text) => sexOf(String(text || ''))).filter(Boolean));
  if (sexes.size > 1) add('HATA', 'cinsiyet-çelişkisi', id, who.slice(0, 140));
  if (sexes.has('E') && sexes.size === 1 && /\b(gebeliğinin|son adet|hamile|menopoz|vajinal kanama)\b/iu.test(item.stem)) add('UYARI', 'cinsiyet-öykü', id, item.stem.match(/.{0,40}(gebeliğinin|son adet|hamile|menopoz|vajinal kanama).{0,40}/iu)?.[0]);

  const vitals = item.vitals || {};
  const read = (...keys) => keys.map((key) => vitals[key]).find(Boolean);
  const pressure = String(read('TA', 'bloodPressure') || '').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
  const pulse = num(read('Nabız', 'heartRate')); const temp = num(read('Ateş', 'temperature')); const breath = num(read('Solunum', 'respiratoryRate')); const sat = num(read('SpO2', 'SpO₂', 'oxygenSaturation')); const shock = num(read('Şok indeksi', 'shockIndex'));
  if (pressure && Number(pressure[1]) <= Number(pressure[2])) add('HATA', 'vital', id, `tansiyon ${pressure[0]}`);
  if (pulse !== null && (pulse < 20 || pulse > 320)) add('HATA', 'vital', id, `nabız ${pulse}`);
  if (temp !== null && (temp < 25 || temp > 43)) add('HATA', 'vital', id, `ateş ${temp}`);
  if (breath !== null && (breath < 3 || breath > 110)) add('HATA', 'vital', id, `solunum ${breath}`);
  if (sat !== null && (sat < 30 || sat > 100)) add('HATA', 'vital', id, `SpO₂ ${sat}`);
  if (pressure && pulse && shock && Math.abs(pulse / Number(pressure[1]) - shock) > 0.06) add('HATA', 'şok-indeksi', id, `${shock} yazıyor, ${(pulse / Number(pressure[1])).toFixed(2)} olmalı`);

  for (const test of item.investigations || []) for (const row of rowsOf(test)) {
    const problem = checkRange(row);
    if (problem) add('UYARI', 'lab-işareti', id, `${test.label || test.title}: ${row[0]}: ${problem}`);
    if (/µg\/dl|mcg/i.test(String(row[1])) && /mcg/i.test(String(row[2])) !== /mcg/i.test(String(row[1]))) add('UYARI', 'birim', id, `${row[0]}: ${row[1]} / ${row[2]}`);
  }
  const text = JSON.stringify([question, item.stem, options, item.optionNotes, item.whyCorrect, item.examPearl]);
  const residue = text.match(/.{0,30}(undefined|\[object|(?<!\p{L})NaN(?!\p{L})|lorem ipsum|placeholder|TODO).{0,30}/u);
  if (residue) add('HATA', 'kalıntı', id, residue[0]);
  const everything = JSON.stringify(item);
  const thousands = everything.match(/.{0,24}[^\d.,]\d{1,3},\d{3}(?![\d]).{0,16}/);
  if (thousands) add('UYARI', 'binlik-ayracı', id, thousands[0]);
  const spacedUnit = everything.match(/.{0,20}\d(mg\/dL|mmol\/L|mmHg|g\/dL|ng\/mL|°C|mEq\/L)(?!\p{L}).{0,10}/u);
  if (spacedUnit) add('UYARI', 'birim-boşluğu', id, spacedUnit[0]);
  if (/\b(\p{L}{3,}) \1\b/iu.test(`${question} ${item.stem}`)) { const repeated = `${question} ${item.stem}`.match(/\b(\p{L}{3,}) \1\b/iu)[0]; if (!/zaman|yavaş|sık|ara|tek|kat|adım|hafif|ayrı|uzun/i.test(repeated)) add('UYARI', 'yineleme-sözcük', id, repeated); }
  prints.push({ id, branch: item.branchId, correct: words(correct), spot, body: words(spot ? `${question} ${correct}` : `${item.title} ${item.stem}`), question: words(question) });
}

for (let a = 0; a < prints.length; a += 1) for (let b = a + 1; b < prints.length; b += 1) {
  const first = prints[a]; const second = prints[b];
  const body = similarity(first.body, second.body);
  const answer = similarity(first.correct, second.correct);
  if (body > 0.6) add(first.spot ? 'UYARI' : 'HATA', 'aynı-öykü', first.id, `${second.id} (${Math.round(body * 100)}%)`);
  else if (first.branch === second.branch && body > 0.34 && answer > 0.6) add('UYARI', 'yakın-vaka', first.id, `${second.id} (öykü %${Math.round(body * 100)}, yanıt %${Math.round(answer * 100)})`);
}

const summary = {};
found.forEach((row) => { const key = `${row.level} ${row.rule}`; summary[key] = (summary[key] || 0) + 1; });
console.log(`${cases.length} vaka denetlendi.`); console.table(summary);
if (list || only) found.filter((row) => !only || row.rule === only).forEach((row) => console.log(`${row.level}\t${row.rule}\t${row.id}\t${row.text}`));
const errors = found.filter((row) => row.level === 'HATA').length;
console.log(errors ? `${errors} hata düzeltilmeli.` : 'Hata yok.');
process.exitCode = errors ? 1 : 0;
