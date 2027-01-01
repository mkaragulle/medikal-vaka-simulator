// Eğitim amaçlı klinik hesaplayıcılar. compute() null dönerse girdi eksiktir.
const r = (value, digits = 1) => (Number.isFinite(value) ? Number(value.toFixed(digits)).toLocaleString('tr-TR', { maximumFractionDigits: digits }) : '—');
const num = (id, label, unit, min, max, extra = {}) => ({ id, label, unit, min, max, type: 'number', ...extra });
const SEX = { id: 'sex', label: 'Cinsiyet', type: 'select', options: [['f', 'Kadın'], ['m', 'Erkek']] };
const check = (id, label, points) => ({ id, label, points, type: 'check' });
const pick = (id, label, options) => ({ id, label, type: 'select', options });
const out = (value, unit, note, details = []) => ({ value, unit, note, details });
const sumChecks = (fields, v) => fields.reduce((total, field) => total + (field.type === 'check' && v[field.id] ? field.points : 0), 0);
const sumPicks = (fields, v) => fields.reduce((total, field) => total + Number(v[field.id] ?? field.options?.[0]?.[0] ?? 0), 0);

const CHADS = [check('chf', 'Kalp yetmezliği / LV disfonksiyonu', 1), check('ht', 'Hipertansiyon', 1), check('a75', 'Yaş ≥75', 2), check('dm', 'Diyabet', 1), check('str', 'İnme / TİA / tromboemboli', 2), check('vas', 'Damar hastalığı (MI, PAH, aort plağı)', 1), check('a65', 'Yaş 65–74', 1), check('fem', 'Kadın cinsiyet', 1)];
const WELLS_PE = [check('dvt', 'DVT klinik bulguları', 3), check('alt', 'Alternatif tanı PE’den daha az olası', 3), check('hr', 'Nabız >100/dk', 1.5), check('imm', 'Son 4 haftada cerrahi veya ≥3 gün immobilizasyon', 1.5), check('prev', 'Geçirilmiş DVT/PE', 1.5), check('hem', 'Hemoptizi', 1), check('mal', 'Aktif malignite', 1)];
const WELLS_DVT = [check('ca', 'Aktif kanser', 1), check('par', 'Paralizi, parezi veya yakın zamanda alçı', 1), check('bed', '≥3 gün yatak istirahati veya 12 hafta içinde majör cerrahi', 1), check('ten', 'Derin ven trasesinde hassasiyet', 1), check('leg', 'Tüm bacakta şişlik', 1), check('calf', 'Baldır çapı farkı >3 cm', 1), check('pit', 'Yalnız semptomatik bacakta gode bırakan ödem', 1), check('col', 'Kollateral yüzeyel venler', 1), check('prev', 'Geçirilmiş DVT', 1), check('alt', 'DVT kadar olası alternatif tanı', -2)];
const CURB = [check('c', 'Yeni konfüzyon', 1), check('u', 'BUN >19 mg/dL (üre >7 mmol/L)', 1), check('r', 'Solunum sayısı ≥30/dk', 1), check('b', 'SKB <90 veya DKB ≤60 mmHg', 1), check('a', 'Yaş ≥65', 1)];
const CENTOR = [check('ex', 'Tonsiller eksüda veya şişlik', 1), check('ln', 'Hassas ön servikal lenfadenopati', 1), check('fe', 'Ateş >38 °C', 1), check('co', 'Öksürük yok', 1), pick('age', 'Yaş', [['1', '3–14 (+1)'], ['0', '15–44 (0)'], ['-1', '≥45 (−1)']])];
const GCS = [pick('e', 'Göz açma', [['4', '4 · Spontan'], ['3', '3 · Sesle'], ['2', '2 · Ağrıyla'], ['1', '1 · Yok']]), pick('v', 'Sözel yanıt', [['5', '5 · Oryante'], ['4', '4 · Konfüze'], ['3', '3 · Uygunsuz sözcükler'], ['2', '2 · Anlamsız sesler'], ['1', '1 · Yok']]), pick('m', 'Motor yanıt', [['6', '6 · Emirlere uyar'], ['5', '5 · Ağrıyı lokalize eder'], ['4', '4 · Ağrıdan çeker'], ['3', '3 · Anormal fleksiyon'], ['2', '2 · Ekstansiyon'], ['1', '1 · Yok']])];
const APGAR = [pick('a', 'Görünüm', [['2', '2 · Tüm vücut pembe'], ['1', '1 · Ekstremiteler mor'], ['0', '0 · Soluk / mor']]), pick('p', 'Nabız', [['2', '2 · ≥100/dk'], ['1', '1 · <100/dk'], ['0', '0 · Yok']]), pick('g', 'Refleks yanıtı', [['2', '2 · Ağlar, çeker'], ['1', '1 · Yüz buruşturur'], ['0', '0 · Yok']]), pick('ac', 'Tonus', [['2', '2 · Aktif hareket'], ['1', '1 · Hafif fleksiyon'], ['0', '0 · Gevşek']]), pick('r', 'Solunum', [['2', '2 · Güçlü ağlama'], ['1', '1 · Zayıf / düzensiz'], ['0', '0 · Yok']])];
const CHILD = [pick('b', 'Bilirubin', [['1', '<2 mg/dL'], ['2', '2–3 mg/dL'], ['3', '>3 mg/dL']]), pick('al', 'Albumin', [['1', '>3,5 g/dL'], ['2', '2,8–3,5 g/dL'], ['3', '<2,8 g/dL']]), pick('i', 'INR', [['1', '<1,7'], ['2', '1,7–2,3'], ['3', '>2,3']]), pick('as', 'Asit', [['1', 'Yok'], ['2', 'Hafif / kontrollü'], ['3', 'Orta-ağır / dirençli']]), pick('en', 'Ensefalopati', [['1', 'Yok'], ['2', 'Evre 1–2'], ['3', 'Evre 3–4']])];

const QSOFA = [check('r', 'Solunum sayısı ≥22/dk', 1), check('m', 'Bilinç değişikliği (GKS <15)', 1), check('b', 'Sistolik basınç ≤100 mmHg', 1)];
const HASBLED = [check('h', 'Kontrolsüz hipertansiyon (SKB >160 mmHg)', 1), check('k', 'Böbrek işlev bozukluğu', 1), check('l', 'Karaciğer işlev bozukluğu', 1), check('s', 'İnme öyküsü', 1), check('b', 'Kanama öyküsü veya yatkınlığı', 1), check('i', 'Değişken INR', 1), check('e', 'Yaş >65', 1), check('d', 'Antiagregan veya NSAİİ kullanımı', 1), check('a', 'Alkol kullanımı', 1)];
const BISHOP = [pick('d', 'Açıklık', [['0', 'Kapalı'], ['1', '1–2 cm'], ['2', '3–4 cm'], ['3', '≥5 cm']]), pick('e', 'Silinme', [['0', '%0–30'], ['1', '%40–50'], ['2', '%60–70'], ['3', '≥%80']]), pick('s', 'Baş seviyesi', [['0', '−3'], ['1', '−2'], ['2', '−1 / 0'], ['3', '+1 / +2']]), pick('c', 'Kıvam', [['0', 'Sert'], ['1', 'Orta'], ['2', 'Yumuşak']]), pick('p', 'Konum', [['0', 'Posterior'], ['1', 'Orta'], ['2', 'Anterior']])];

export const calculatorGroups = ['Sıvı ve elektrolit', 'Böbrek', 'Kardiyoloji ve göğüs', 'Skorlar', 'Pediatri ve obstetrik', 'Biyoistatistik', 'Sınav'];

export const calculators = [
  { id: 'ag', group: 0, name: 'Anyon açığı', keywords: 'anion gap asidoz delta', formula: 'Na − (Cl + HCO₃); albumin için +2,5 × (4 − albumin)',
    fields: [num('na', 'Na', 'mmol/L', 90, 200), num('cl', 'Cl', 'mmol/L', 50, 160), num('hco3', 'HCO₃', 'mmol/L', 1, 60), num('alb', 'Albumin', 'g/dL', 0.5, 7, { optional: true })],
    compute: (v) => { const ag = v.na - v.cl - v.hco3; const c = v.alb == null ? ag : ag + 2.5 * (4 - v.alb); const d = [`Ölçülen anyon açığı: ${r(ag)}`]; if (v.alb != null) d.push(`Albumine göre düzeltilmiş: ${r(c)}`); if (c > 12 && v.hco3 < 24) d.push(`Delta oranı: ${r((c - 12) / (24 - v.hco3), 2)} (≈1–2 saf yüksek anyon açıklı asidoz)`); return out(r(c), 'mmol/L', c > 12 ? 'Yüksek: laktat, keton, üremi ve toksinleri düşün.' : c < 4 ? 'Düşük: hipoalbüminemi veya ölçüm hatasını düşün.' : 'Normal sınırlarda (yaklaşık 8–12).', d); } },
  { id: 'cna', group: 0, name: 'Düzeltilmiş sodyum', keywords: 'hiperglisemi dka hiponatremi', formula: 'Na + 1,6 × (glukoz − 100) / 100', fields: [num('na', 'Ölçülen Na', 'mmol/L', 90, 200), num('glu', 'Glukoz', 'mg/dL', 100, 2500)],
    compute: (v) => { const c = v.na + 1.6 * (v.glu - 100) / 100; return out(r(c), 'mmol/L', c < 135 ? 'Düzeltme sonrası da düşük: gerçek hiponatremi var.' : c > 145 ? 'Yüksek: belirgin serbest su açığı.' : 'Normal: düşüklük hiperglisemiye bağlı.', [`2,4 katsayısıyla: ${r(v.na + 2.4 * (v.glu - 100) / 100)} mmol/L`]); } },
  { id: 'cca', group: 0, name: 'Düzeltilmiş kalsiyum', keywords: 'albumin hipokalsemi hiperkalsemi', formula: 'Ca + 0,8 × (4 − albumin)', fields: [num('ca', 'Total Ca', 'mg/dL', 3, 22), num('alb', 'Albumin', 'g/dL', 0.5, 7)],
    compute: (v) => { const c = v.ca + 0.8 * (4 - v.alb); return out(r(c), 'mg/dL', c < 8.5 ? 'Düşük.' : c > 10.5 ? 'Yüksek.' : 'Normal sınırlarda (8,5–10,5).', ['Kuşkuda iyonize kalsiyum ölçümü daha güvenilirdir.']); } },
  { id: 'osm', group: 0, name: 'Serum osmolalitesi', keywords: 'osmolar gap hhs toksik alkol', formula: '2 × Na + glukoz / 18 + BUN / 2,8', fields: [num('na', 'Na', 'mmol/L', 90, 200), num('glu', 'Glukoz', 'mg/dL', 10, 2500), num('bun', 'BUN', 'mg/dL', 1, 300), num('meas', 'Ölçülen osmolalite', 'mOsm/kg', 150, 600, { optional: true })],
    compute: (v) => { const o = 2 * v.na + v.glu / 18 + v.bun / 2.8; const d = [`Efektif osmolalite: ${r(2 * v.na + v.glu / 18)} mOsm/kg`]; if (v.meas != null) d.push(`Osmolar açık: ${r(v.meas - o)} (>10 ise toksik alkol düşün)`); return out(r(o), 'mOsm/kg', o < 275 ? 'Düşük (hipotonik).' : o > 295 ? 'Yüksek.' : 'Normal sınırlarda (275–295).', d); } },
  { id: 'fwd', group: 0, name: 'Serbest su açığı', keywords: 'hipernatremi', formula: 'Toplam vücut suyu × (Na / 140 − 1)', fields: [SEX, num('wt', 'Kilo', 'kg', 1, 300), num('na', 'Na', 'mmol/L', 141, 200)],
    compute: (v) => { const k = v.sex === 'm' ? 0.6 : 0.5; return out(r(k * v.wt * (v.na / 140 - 1)), 'L', 'Kronik hipernatremide düşüş hızı genellikle 24 saatte 10–12 mmol/L’yi aşmamalıdır.', [`Toplam vücut suyu katsayısı: ${r(k)}; yaşlılarda daha düşüktür`]); } },
  { id: 'gfr', group: 1, name: 'eGFR (CKD-EPI 2021)', keywords: 'kreatinin kbh evre', formula: '142 × min(Scr/κ,1)^α × max(Scr/κ,1)^−1,2 × 0,9938^yaş (× 1,012 kadın)', fields: [SEX, num('age', 'Yaş', 'yıl', 18, 120), num('cr', 'Kreatinin', 'mg/dL', 0.1, 25)],
    compute: (v) => { const f = v.sex !== 'm'; const k = f ? 0.7 : 0.9; const a = f ? -0.241 : -0.302; const g = 142 * Math.min(v.cr / k, 1) ** a * Math.max(v.cr / k, 1) ** -1.2 * 0.9938 ** v.age * (f ? 1.012 : 1); const s = g >= 90 ? 'G1' : g >= 60 ? 'G2' : g >= 45 ? 'G3a' : g >= 30 ? 'G3b' : g >= 15 ? 'G4' : 'G5'; return out(r(g, 0), 'mL/dk/1,73 m²', `${s} aralığı.`, ['Kronik böbrek hastalığı için bulgular en az 3 ay sürmelidir.', 'Akut böbrek hasarında kullanılmaz.']); } },
  { id: 'cg', group: 1, name: 'Kreatinin klirensi (Cockcroft-Gault)', keywords: 'ilaç dozu', formula: '(140 − yaş) × kilo / (72 × Scr) (× 0,85 kadın)', fields: [SEX, num('age', 'Yaş', 'yıl', 18, 120), num('wt', 'Kilo', 'kg', 20, 300), num('cr', 'Kreatinin', 'mg/dL', 0.1, 25)],
    compute: (v) => out(r((140 - v.age) * v.wt / (72 * v.cr) * (v.sex === 'm' ? 1 : 0.85), 0), 'mL/dk', 'İlaç dozu ayarlarında sık kullanılır.') },
  { id: 'fena', group: 1, name: 'Fraksiyone Na atılımı (FENa)', keywords: 'prerenal atn abh', formula: '(İdrar Na × plazma Cr) / (plazma Na × idrar Cr) × 100', fields: [num('una', 'İdrar Na', 'mmol/L', 1, 300), num('pna', 'Plazma Na', 'mmol/L', 90, 200), num('ucr', 'İdrar Cr', 'mg/dL', 1, 500), num('pcr', 'Plazma Cr', 'mg/dL', 0.1, 25)],
    compute: (v) => { const f = v.una * v.pcr / (v.pna * v.ucr) * 100; return out(r(f, 2), '%', f < 1 ? '<%1: prerenal durumu destekler.' : f > 2 ? '>%2: akut tübüler nekrozu destekler.' : '%1–2: ara bölge.', ['Diüretik kullananda yanıltıcıdır; FEÜre tercih edilir.']); } },
  { id: 'map', group: 2, name: 'Ortalama arter basıncı ve şok indeksi', keywords: 'map oab tansiyon', formula: 'OAB = (SKB + 2 × DKB) / 3; şok indeksi = nabız / SKB', fields: [num('s', 'Sistolik', 'mmHg', 30, 300), num('d', 'Diyastolik', 'mmHg', 10, 200), num('hr', 'Nabız', '/dk', 20, 300, { optional: true })],
    validate: (v) => (v.d >= v.s ? 'Diyastolik basınç sistolikten küçük olmalı.' : ''),
    compute: (v) => { const m = (v.s + 2 * v.d) / 3; const d = []; if (v.hr != null) { const s = v.hr / v.s; d.push(`Şok indeksi: ${r(s, 2)} ${s >= 0.9 ? '(yüksek; gizli şok açısından uyarıcı)' : '(erişkinde normal ≈0,5–0,7)'}`); } return out(r(m, 0), 'mmHg', m < 65 ? '65’in altında: organ perfüzyonu riskte.' : '65 mmHg ve üzeri.', d); } },
  { id: 'qtc', group: 2, name: 'Düzeltilmiş QT (QTc)', keywords: 'ekg bazett fridericia torsades', formula: 'Bazett: QT / √RR; Fridericia: QT / ∛RR', fields: [num('qt', 'QT', 'ms', 150, 800), num('hr', 'Kalp hızı', '/dk', 20, 250)],
    compute: (v) => { const rr = 60 / v.hr; const b = v.qt / Math.sqrt(rr); return out(r(b, 0), 'ms (Bazett)', b > 500 ? '>500 ms: torsades riski belirgin.' : b > 460 ? 'Uzamış olabilir (erkek >450, kadın >460–470 ms).' : b > 450 ? 'Erkekte sınırda uzun.' : 'Uzamış değil.', [`Fridericia: ${r(v.qt / Math.cbrt(rr), 0)} ms (yüksek/düşük hızlarda daha güvenilir)`]); } },
  { id: 'aa', group: 2, name: 'Alveolo-arteriyel gradyan', keywords: 'hipoksemi pao2 a-a', formula: 'FiO₂ × (760 − 47) − PaCO₂ / 0,8 − PaO₂', fields: [num('fio2', 'FiO₂', '%', 21, 100), num('co2', 'PaCO₂', 'mmHg', 5, 150), num('o2', 'PaO₂', 'mmHg', 10, 650), num('age', 'Yaş', 'yıl', 0, 120)],
    validate: (v) => (v.fio2 / 100 * 713 - v.co2 / 0.8 < v.o2 ? 'Bu değerler birlikte mümkün değil: PaO₂, alveoler PO₂’den yüksek.' : ''),
    compute: (v) => { const p = v.fio2 / 100 * 713 - v.co2 / 0.8; const g = p - v.o2; const e = v.age / 4 + 4; return out(r(g), 'mmHg', g > e ? 'Artmış: V/Q uyumsuzluğu, şant veya difüzyon bozukluğu.' : 'Normal: hipoksemi varsa hipoventilasyon veya düşük FiO₂ düşün.', [`Alveoler PO₂: ${r(p)} mmHg`, `Yaşa göre beklenen üst sınır: ≈${r(e)} mmHg (oda havasında geçerli)`]); } },
  { id: 'chads', group: 2, name: 'CHA₂DS₂-VASc', keywords: 'atriyal fibrilasyon inme antikoagülan', formula: 'Risk faktörlerinin toplamı (0–9)', fields: CHADS, exclusive: ['a75', 'a65'],
    compute: (v) => { const s = sumChecks(CHADS, v); const n = s - (v.fem ? 1 : 0); return out(String(s), 'puan', n === 0 ? 'Düşük risk: antikoagülasyon genellikle önerilmez.' : n === 1 ? 'Antikoagülasyon düşünülebilir.' : 'Antikoagülasyon önerilir.', ['Değerlendirme cinsiyet puanı hariç tutularak yapılmıştır.']); } },
  { id: 'wpe', group: 2, name: 'Wells: pulmoner emboli', keywords: 'pte d-dimer', formula: 'Ölçütlerin puan toplamı', fields: WELLS_PE, compute: (v) => { const s = sumChecks(WELLS_PE, v); return out(r(s), 'puan', s > 4 ? 'PE olası: BT anjiyografi.' : 'PE olası değil: D-dimer.', [`Üç düzeyli yorum: ${s < 2 ? 'düşük' : s <= 6 ? 'orta' : 'yüksek'} olasılık`]); } },
  { id: 'wdvt', group: 2, name: 'Wells: derin ven trombozu', keywords: 'dvt d-dimer doppler', formula: 'Ölçütlerin puan toplamı', fields: WELLS_DVT, compute: (v) => { const s = sumChecks(WELLS_DVT, v); return out(r(s), 'puan', s >= 2 ? 'DVT olası: kompresyon ultrasonografisi.' : 'DVT olası değil: D-dimer.'); } },
  { id: 'curb', group: 3, name: 'CURB-65', keywords: 'pnömoni yatış', formula: 'Her ölçüt 1 puan', fields: CURB, compute: (v) => { const s = sumChecks(CURB, v); return out(String(s), '/ 5', s <= 1 ? 'Düşük risk: ayaktan tedavi düşünülebilir.' : s === 2 ? 'Orta risk: yatış düşün.' : 'Yüksek risk: yatış; 4–5 puanda yoğun bakım değerlendir.'); } },
  { id: 'gcs', group: 3, name: 'Glasgow Koma Skalası', keywords: 'gks bilinç kafa travması', formula: 'Göz + sözel + motor (3–15)', fields: GCS, compute: (v) => { const s = sumPicks(GCS, v); return out(String(s), '/ 15', s <= 8 ? 'Ağır: hava yolu korunmasını değerlendir.' : s <= 12 ? 'Orta.' : 'Hafif veya normal.'); } },
  { id: 'child', group: 3, name: 'Child-Pugh', keywords: 'siroz karaciğer', formula: 'Beş ölçüt, her biri 1–3 puan', fields: CHILD, compute: (v) => { const s = sumPicks(CHILD, v); return out(`${s <= 6 ? 'A' : s <= 9 ? 'B' : 'C'}`, `(${s} puan)`, s <= 6 ? 'Kompanse hastalık.' : s <= 9 ? 'Belirgin fonksiyon kaybı.' : 'Dekompanse hastalık.'); } },
  { id: 'centor', group: 3, name: 'Centor / McIsaac', keywords: 'tonsillit streptokok farenjit', formula: 'Dört ölçüt + yaş düzeltmesi', fields: CENTOR, compute: (v) => { const s = sumChecks(CENTOR, v) + Number(v.age ?? 1); return out(String(s), 'puan', s <= 1 ? 'Test ve antibiyotik genellikle gerekmez.' : 'Hızlı antijen testi veya kültür; tedavi sonuca göre.'); } },
  { id: 'bmi', group: 3, name: 'Beden kitle indeksi ve yüzey alanı', keywords: 'bki vki bsa', formula: 'Kilo / boy²; Mosteller √(boy × kilo / 3600)', fields: [num('wt', 'Kilo', 'kg', 1, 400), num('ht', 'Boy', 'cm', 40, 250)],
    compute: (v) => { const b = v.wt / (v.ht / 100) ** 2; return out(r(b), 'kg/m²', 'Erişkin sınıflaması: 18,5–24,9 normal; 25–29,9 fazla kilolu; ≥30 obezite.', [`Vücut yüzey alanı: ${r(Math.sqrt(v.ht * v.wt / 3600), 2)} m²`, 'Çocukta persentil kullanılır.']); } },
  { id: 'mf', group: 4, name: 'İdame sıvısı (Holliday-Segar)', keywords: 'çocuk 4-2-1', formula: 'İlk 10 kg 100, ikinci 10 kg 50, sonrası 20 mL/kg/gün', fields: [num('wt', 'Kilo', 'kg', 3, 120)],
    compute: (v) => { const d = Math.min(v.wt, 10) * 100 + Math.max(0, Math.min(v.wt, 20) - 10) * 50 + Math.max(0, v.wt - 20) * 20; return out(r(d, 0), 'mL/gün', `Saatlik yaklaşık ${r(d / 24, 0)} mL.`, ['Yenidoğan, kalp ve böbrek yetmezliğinde uygulanmaz.']); } },
  { id: 'park', group: 4, name: 'Parkland (yanık sıvısı)', keywords: 'yanık tbsa ringer', formula: '4 mL × kilo × yanık yüzdesi', fields: [num('wt', 'Kilo', 'kg', 3, 300), num('bsa', '2. ve 3. derece yanık', '%', 1, 100)],
    compute: (v) => { const t = 4 * v.wt * v.bsa; return out(r(t, 0), 'mL / 24 saat', `İlk 8 saatte ${r(t / 2, 0)} mL, sonraki 16 saatte ${r(t / 2, 0)} mL.`, ['İlk 8 saat, başvurudan değil yanık anından başlar.', 'Güncel protokoller 2 mL/kg/% ile başlayıp idrar çıkışına göre ayarlayabilir.']); } },
  { id: 'apgar', group: 4, name: 'APGAR', keywords: 'yenidoğan', formula: 'Beş ölçüt, her biri 0–2 puan', fields: APGAR, compute: (v) => { const s = sumPicks(APGAR, v); return out(String(s), '/ 10', s >= 7 ? 'Güven verici.' : s >= 4 ? 'Orta derecede düşük.' : 'Düşük.', ['Resüsitasyona başlamak için APGAR beklenmez.']); } },
  { id: 'edd', group: 4, name: 'Tahmini doğum tarihi (Naegele)', keywords: 'sat gebelik haftası', formula: 'Son adet tarihi + 280 gün', fields: [{ id: 'lmp', label: 'Son adetin ilk günü', type: 'date' }],
    compute: (v) => { const [y, m, d] = v.lmp.split('-').map(Number); const t = new Date(y, m - 1, d + 280); const n = new Date(); const days = Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(y, m - 1, d)) / 86400000); return out(t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), '', days >= 0 && days <= 310 ? `Bugün ${Math.floor(days / 7)} hafta ${days % 7} günlük.` : 'Bugün için gebelik haftası hesaplanamadı.', ['28 günlük düzenli siklus varsayılır.']); } },
  { id: 'ldl', group: 3, name: 'LDL kolesterol (Friedewald)', keywords: 'lipid hdl trigliserid', formula: 'Total − HDL − trigliserid / 5', fields: [num('tc', 'Total kolesterol', 'mg/dL', 50, 1000), num('hdl', 'HDL', 'mg/dL', 5, 200), num('tg', 'Trigliserid', 'mg/dL', 10, 400)],
    compute: (v) => { const l = v.tc - v.hdl - v.tg / 5; return out(r(l, 0), 'mg/dL', 'Hedef değer kardiyovasküler riske göre belirlenir.', [`HDL dışı kolesterol: ${r(v.tc - v.hdl, 0)} mg/dL`, 'Trigliserid 400 mg/dL üzerindeyse formül kullanılmaz.']); } },
  { id: 'qsofa', group: 3, name: 'qSOFA', keywords: 'sepsis enfeksiyon', formula: 'Her ölçüt 1 puan', fields: QSOFA, compute: (v) => { const s = sumChecks(QSOFA, v); return out(String(s), '/ 3', s >= 2 ? 'Kötü gidiş riski yüksek: sepsis açısından hemen değerlendir.' : 'Düşük puan sepsisi dışlamaz.'); } },
  { id: 'meld', group: 3, name: 'MELD-Na', keywords: 'karaciğer nakil siroz', formula: '3,78 ln(bilirubin) + 11,2 ln(INR) + 9,57 ln(kreatinin) + 6,43; ardından sodyum düzeltmesi', fields: [num('b', 'Bilirubin', 'mg/dL', 0.1, 80), num('i', 'INR', '', 0.5, 20), num('c', 'Kreatinin', 'mg/dL', 0.1, 20), num('na', 'Na', 'mmol/L', 100, 180)],
    compute: (v) => { const at = (x) => Math.log(Math.max(1, x)); const m = Math.min(40, Math.round(3.78 * at(v.b) + 11.2 * at(v.i) + 9.57 * at(Math.min(4, v.c)) + 6.43)); const d = 137 - Math.min(137, Math.max(125, v.na)); const n = m > 11 ? Math.min(40, Math.round(m + 1.32 * d - 0.033 * m * d)) : m; return out(String(n), 'puan', n >= 15 ? '15 ve üzeri: nakil değerlendirmesi düşünülür.' : '15’in altında.', [`MELD (sodyumsuz): ${m}`, 'Sonuç 6–40 arasında sınırlandırılır.']); } },
  { id: 'hasbled', group: 2, name: 'HAS-BLED', keywords: 'kanama riski antikoagülan atriyal fibrilasyon', formula: 'Her ölçüt 1 puan', fields: HASBLED, compute: (v) => { const s = sumChecks(HASBLED, v); return out(String(s), '/ 9', s >= 3 ? 'Kanama riski yüksek: düzeltilebilir nedenleri ara, yakın izle.' : 'Düşük veya orta risk.', ['Yüksek puan tek başına antikoagülanı kesme nedeni değildir.']); } },
  { id: 'bishop', group: 4, name: 'Bishop skoru', keywords: 'doğum indüksiyon serviks', formula: 'Beş ölçütün toplamı (0–13)', fields: BISHOP, compute: (v) => { const s = sumPicks(BISHOP, v); return out(String(s), '/ 13', s >= 8 ? 'Serviks uygun: indüksiyon başarısı yüksek.' : s <= 6 ? 'Serviks uygun değil: olgunlaştırma düşünülür.' : 'Ara değer.'); } },
  { id: 'dx', group: 5, name: 'Tanı testi (2×2 tablo)', keywords: 'duyarlılık özgüllük ppv npv sensitivite spesifite', formula: 'Duyarlılık = GP/(GP+YN); özgüllük = GN/(GN+YP)', fields: [num('tp', 'Gerçek pozitif', '', 0, 1e7), num('fp', 'Yanlış pozitif', '', 0, 1e7), num('fn', 'Yanlış negatif', '', 0, 1e7), num('tn', 'Gerçek negatif', '', 0, 1e7)],
    validate: (v) => (v.tp + v.fn === 0 || v.tn + v.fp === 0 ? 'Hem hasta hem sağlam grup gerekli.' : ''),
    compute: (v) => { const se = v.tp / (v.tp + v.fn); const sp = v.tn / (v.tn + v.fp); const p = (x) => `%${r(x * 100)}`; return out(p(se), 'duyarlılık', `Özgüllük ${p(sp)}`, [`Pozitif prediktif değer: ${p(v.tp / (v.tp + v.fp))}`, `Negatif prediktif değer: ${p(v.tn / (v.tn + v.fn))}`, `LR+: ${sp === 1 ? '∞' : r(se / (1 - sp), 2)} · LR−: ${sp === 0 ? '—' : r((1 - se) / sp, 2)}`, `Prevalans: ${p((v.tp + v.fn) / (v.tp + v.fp + v.fn + v.tn))}`]); } },
  { id: 'nnt', group: 5, name: 'NNT, rölatif risk, odds oranı', keywords: 'arr rrr mutlak risk', formula: 'NNT = 1 / mutlak risk azalması', fields: [num('a', 'Tedavi: olay', '', 0, 1e7), num('n1', 'Tedavi: toplam', '', 1, 1e7), num('b', 'Kontrol: olay', '', 0, 1e7), num('n2', 'Kontrol: toplam', '', 1, 1e7)],
    validate: (v) => (v.a > v.n1 || v.b > v.n2 ? 'Olay sayısı toplamdan büyük olamaz.' : ''),
    compute: (v) => { const t = v.a / v.n1; const c = v.b / v.n2; const d = c - t; const odds = (v.a * (v.n2 - v.b)) / (v.b * (v.n1 - v.a)); return out(d === 0 ? '—' : String(Math.ceil(Number((1 / Math.abs(d)).toFixed(6)))), d < 0 ? 'NNH' : 'NNT', d === 0 ? 'Risk farkı yok.' : d > 0 ? 'Tedavi olayı azaltıyor.' : 'Tedavi olayı artırıyor (zarar).', [`Mutlak risk farkı: %${r(Math.abs(d) * 100, 2)}`, `Rölatif risk: ${r(t / c, 2)}`, `Odds oranı: ${r(odds, 2)}`]); } },
  { id: 'net', group: 6, name: 'TUS net hesabı', keywords: 'puan doğru yanlış deneme', formula: 'Net = doğru − yanlış / 4', fields: [num('d', 'Temel bilimler: doğru', '', 0, 120), num('y', 'Temel bilimler: yanlış', '', 0, 120), num('kd', 'Klinik bilimler: doğru', '', 0, 120), num('ky', 'Klinik bilimler: yanlış', '', 0, 120)],
    compute: (v) => { const a = v.d - v.y / 4; const b = v.kd - v.ky / 4; return out(r(a + b, 2), 'net', 'Dört yanlış bir doğruyu götürür.', [`Temel bilimler: ${r(a, 2)} net`, `Klinik bilimler: ${r(b, 2)} net`]); } },
];

export function readCalculator(calculator, raw) {
  const values = {};
  for (const field of calculator.fields) {
    const input = raw[field.id];
    if (field.type === 'check') { values[field.id] = Boolean(input); continue; }
    if (field.type === 'select') { values[field.id] = input ?? field.options[0][0]; continue; }
    if (input === undefined || input === '') { if (field.optional) continue; return { missing: true }; }
    if (field.type === 'date') { values[field.id] = input; continue; }
    const parsed = Number(String(input).trim().replace(',', '.'));
    if (!Number.isFinite(parsed)) return { error: `${field.label}: sayı gir.` };
    if (parsed < field.min || parsed > field.max) return { error: `${field.label}: ${field.min.toLocaleString('tr-TR')}–${field.max.toLocaleString('tr-TR')} aralığında olmalı. Birimi kontrol et.` };
    values[field.id] = parsed;
  }
  const error = calculator.validate?.(values);
  return error ? { error } : { result: calculator.compute(values) };
}

/** Basamaklı kan gazı yorumu. */
export function interpretBloodGas({ ph, co2, hco3, na, cl, alb }) {
  const steps = [];
  const expectedPh = 6.1 + Math.log10(hco3 / (0.0307 * co2));
  if (Math.abs(expectedPh - ph) > 0.05) steps.push({ tone: 'warn', title: 'Değerler birbiriyle uyumsuz', text: `Bu PaCO₂ ve HCO₃ ile beklenen pH ≈${r(expectedPh, 2)}. Ölçümü veya girişi kontrol et.` });
  const state = ph < 7.35 ? 'Asidemi' : ph > 7.45 ? 'Alkalemi' : 'pH normal';
  steps.push({ title: '1. pH', text: state });
  let title = 'Normal kan gazı';
  let compensation = '';
  const metabolicAcidosis = () => { const e = 1.5 * hco3 + 8; return `Winter: beklenen PaCO₂ ${r(e - 2)}–${r(e + 2)} mmHg. ${co2 > e + 2 ? 'Ölçülen daha yüksek: ek respiratuvar asidoz.' : co2 < e - 2 ? 'Ölçülen daha düşük: ek respiratuvar alkaloz.' : 'Kompanzasyon uygun.'}`; };
  const metabolicAlkalosis = () => { const e = 40 + 0.7 * (hco3 - 24); return `Beklenen PaCO₂ ${r(e - 5)}–${r(e + 5)} mmHg. ${co2 > e + 5 ? 'Ölçülen daha yüksek: ek respiratuvar asidoz.' : co2 < e - 5 ? 'Ölçülen daha düşük: ek respiratuvar alkaloz.' : 'Kompanzasyon uygun.'}`; };
  const respiratory = (acid) => {
    const delta = Math.abs(co2 - 40) / 10;
    const acute = acid ? 24 + delta : 24 - 2 * delta;
    const chronic = acid ? 24 + 4 * delta : 24 - 5 * delta;
    const lo = Math.min(acute, chronic) - 2;
    const hi = Math.max(acute, chronic) + 2;
    const verdict = hco3 < lo ? 'Ölçülen daha düşük: ek metabolik asidoz.' : hco3 > hi ? 'Ölçülen daha yüksek: ek metabolik alkaloz.' : Math.abs(hco3 - acute) <= 2 ? 'Akut tabloyla uyumlu.' : Math.abs(hco3 - chronic) <= 2 ? 'Kronik tabloyla uyumlu.' : 'Akut ile kronik arasında: kısmi kompanzasyon veya kronik zeminde akut.';
    return `Beklenen HCO₃: akut ${r(acute)}, kronik ${r(chronic)} mmol/L. ${verdict}`;
  };
  if (ph < 7.35) {
    if (hco3 < 22 && co2 > 45) title = 'Kombine metabolik ve respiratuvar asidoz';
    else if (hco3 < 22) { title = 'Metabolik asidoz'; compensation = metabolicAcidosis(); }
    else if (co2 > 45) { title = 'Respiratuvar asidoz'; compensation = respiratory(true); }
    else title = 'Belirsiz: değerleri kontrol et';
  } else if (ph > 7.45) {
    if (hco3 > 26 && co2 < 35) title = 'Kombine metabolik ve respiratuvar alkaloz';
    else if (hco3 > 26) { title = 'Metabolik alkaloz'; compensation = metabolicAlkalosis(); }
    else if (co2 < 35) { title = 'Respiratuvar alkaloz'; compensation = respiratory(false); }
    else title = 'Belirsiz: değerleri kontrol et';
  } else if (co2 > 45 && hco3 > 26) {
    title = 'Karma bozukluk olası'; compensation = 'PaCO₂ ve HCO₃ birlikte yüksek, pH normal: respiratuvar asidoz + metabolik alkaloz veya tam kompanse kronik respiratuvar asidoz.';
  } else if (co2 < 35 && hco3 < 22) {
    title = 'Karma bozukluk olası'; compensation = 'PaCO₂ ve HCO₃ birlikte düşük, pH normal: metabolik asidoz + respiratuvar alkaloz (ör. salisilat) veya kompanse kronik respiratuvar alkaloz.';
  } else if (co2 > 45 || co2 < 35 || hco3 < 22 || hco3 > 26) title = 'Sınırda sapma';
  steps.push({ title: '2. Primer bozukluk', text: title });
  if (compensation) steps.push({ title: '3. Kompanzasyon', text: compensation });
  if (na != null && cl != null) {
    const gap = na - cl - hco3 + (alb == null ? 0 : 2.5 * (4 - alb));
    const ratio = gap > 12 && hco3 < 24 ? (gap - 12) / (24 - hco3) : null;
    const meaning = ratio == null ? '' : ratio < 0.4 ? 'normal anyon açıklı asidoz baskın' : ratio < 0.8 ? 'yüksek ve normal anyon açıklı asidoz birlikte' : ratio <= 2 ? 'saf yüksek anyon açıklı asidozla uyumlu' : 'ek metabolik alkaloz veya önceden yüksek HCO₃';
    steps.push({ title: '4. Anyon açığı', text: `${r(gap)} mmol/L${alb == null ? '' : ' (albumine göre düzeltilmiş)'}: ${gap > 12 ? 'yüksek; yüksek anyon açıklı metabolik asidoz var.' : 'yüksek değil.'}${ratio == null ? '' : ` Delta oranı ${r(ratio, 2)}: ${meaning}.`}` });
    if (gap > 12 && !title.includes('etabolik asidoz')) title += ' + gizli yüksek anyon açıklı metabolik asidoz';
  }
  return { title, steps };
}
