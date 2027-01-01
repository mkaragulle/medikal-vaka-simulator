import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAdaptiveExam } from '../src/utils/adaptiveExam.js';
import { createMatcher } from '../src/utils/glossaryMatcher.js';
import { recordAnswer, upcomingReviews } from '../src/utils/studyProgress.js';
import { keepUnits } from '../src/utils/units.js';
import { vitalParts } from '../src/utils/vitalDisplay.js';
import { ageInYears, vitalDeviation } from '../src/utils/vitalRanges.js';

test('sayı ve birim ayrı satıra düşmez', () => {
  assert.match(keepUnits('Potasyum 7,1 mmol/L bulundu'), /7,1\u00a0mmol\/\u2060?L/);
});

test('vital değeri sayı, birim ve nota ayrılır', () => {
  assert.deepEqual(vitalParts('Nabız', '96/dk, düzensiz'), { number: '96', unit: '/dk', text: '', note: 'düzensiz' });
  assert.deepEqual(vitalParts('Ateş', '36.8 °C'), { number: '36,8', unit: '°C', text: '', note: '' });
  assert.equal(vitalParts('SpO2', '%97, oda havasında').number, '%97');
  assert.equal(vitalParts('TA', 'Sağ kol 92/58 mmHg, bacak 58/34 mmHg').number, '');
});

test('vital işareti yaşa göredir', () => {
  assert.equal(ageInYears('18 aylık erkek çocuk'), 1.5);
  assert.equal(vitalDeviation('Nabız', 138, ageInYears('6 haftalık kız bebek')), '');
  assert.equal(vitalDeviation('Nabız', 138, 40), 'high');
  assert.equal(vitalDeviation('TA', 78, 0.1), '');
  assert.equal(vitalDeviation('TA', 78, 40), 'low');
  assert.equal(vitalDeviation('Solunum', 38, 0.1), '');
});

test('terim arama: uzun terim önce, Türkçe ek kabul, sözcük ortası yok', () => {
  const next = createMatcher(['diyabetik ketoasidoz', 'ketoasidoz', 'MI']);
  assert.equal(next('Hastada diyabetik ketoasidozda')(0).base, 'diyabetik ketoasidoz');
  assert.equal(next('Hastada diyabetik ketoasidozda')(0).suffix, 'da');
  assert.equal(next('laktoketoasidoz')(0), null);
  assert.equal(next('Akut MI geçirdi')(0).start, 5);
});

test('yanlış yanıt tekrar planına girer', () => {
  const now = new Date('2027-01-01T10:00:00').getTime();
  const progress = recordAnswer(undefined, { caseId: 'a', branchId: 'x', isCorrect: false, now });
  assert.equal(upcomingReviews(progress, now)[0].offset, 1);
  assert.equal(progress.cases.a.last, 0);
});

test('kişiye göre sınav zayıf branşı öne alır, yineleme yapmaz', () => {
  const cases = ['zayif', 'guclu'].flatMap((branchId) => Array.from({ length: branchId === 'guclu' ? 200 : 50 }, (_, index) => ({ id: `${branchId}-${index}`, branchId })));
  const branches = [{ id: 'zayif', name: 'Z' }, { id: 'guclu', name: 'G' }];
  let progress;
  for (let index = 0; index < 20; index += 1) {
    progress = recordAnswer(progress, { caseId: `guclu-${index}`, branchId: 'guclu', isCorrect: true });
    progress = recordAnswer(progress, { caseId: `zayif-${index}`, branchId: 'zayif', isCorrect: false });
  }
  const solvedIds = new Set(Object.keys(progress.cases));
  let weak = 0;
  for (let round = 0; round < 50; round += 1) {
    const exam = buildAdaptiveExam({ cases, branches, progress, dueIds: new Set(['zayif-0']), wrongIds: new Set(), solvedIds, count: 20 });
    assert.equal(new Set(exam.map((item) => item.id)).size, 20);
    assert.ok(exam.some((item) => item.id === 'zayif-0'));
    weak += exam.filter((item) => item.branchId === 'zayif').length;
  }
  assert.ok(weak / 1000 > 0.7, `zayıf branş payı ${weak / 1000}`);
});

test('birimi olan sonuca ikinci birim eklenmez', async () => {
  const { normalizeLabResultRow } = await import('../src/utils/clinicalValueFormatters.js');
  assert.equal(normalizeLabResultRow(['TSH', '1,8 mIU/L', '0,4–4,0 mIU/L']).value.replace('.', ','), '1,8 mIU/L');
  assert.equal(normalizeLabResultRow(['Lökosit', '0–2/HPF', '4.000–10.000/mm³']).reference, '0–5/HPF');
  assert.match(normalizeLabResultRow(['Hemoglobin', '9.2', '12–16']).value, /g\/dL$/);
});
