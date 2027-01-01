import { Fragment, lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepUnits } from '../utils/units.js';
import { ageInYears, vitalDeviation } from '../utils/vitalRanges.js';
import { vitalParts } from '../utils/vitalDisplay.js';
import DiagnosisQuiz from './DiagnosisQuiz.jsx';
import CaseToolsPanel from './CaseToolsPanel.jsx';
import GlossaryText from './GlossaryTooltip.jsx';
import {
  formatFindingLine,
  toDisplayPhrase,
  toSentence,
} from '../utils/displayText.js';
import { sanitizeClinicalExamFindings } from '../utils/clinicalExamSanitizer.js';
import { buildInvestigationOrders } from '../utils/investigationOrders.js';
import { formatAppearedYears, resolveExamSignal } from '../utils/examMeta.js';

import {
  calculateShockIndex,
  parseSystolicBloodPressure,
  parseVitalNumber,
  sanitizeMeasurementText,
  sanitizeVitalsObject,
} from '../utils/clinicalFormatters.js';

const InvestigationPanel = lazy(() => import('./InvestigationPanel.jsx'));
const ManagementSequencePanel = lazy(() => import('./ManagementSequencePanel.jsx'));

function DeferredPanelFallback({ label = 'Bölüm hazırlanıyor' }) {
  return <section className="kq-part" aria-label={label}><header className="kq-panel-head"><h2>{label}</h2></header></section>;
}

const SECTION_NAV_ITEMS = [
  { id: 'case-story', label: 'Öykü', icon: 'ClipboardList' },
  { id: 'case-exam', label: 'Muayene', icon: 'Activity' },
  { id: 'case-investigations', label: 'Tetkik', icon: 'Search' },
  { id: 'case-management', label: 'Yönetim', icon: 'Target' },
  { id: 'case-quiz-column', label: 'Soru', icon: 'Target' },
];

const vitalLabels = {
  TA: 'Kan basıncı',
  Nabız: 'Nabız',
  Solunum: 'Solunum sayısı',
  SpO2: 'SpO₂',
  Ateş: 'Ateş',
  'Şok indeksi': 'Şok indeksi',
  Perfüzyon: 'Perfüzyon',
};



function ExamSignalBox({ signal }) {
  if (!signal?.hasContent) return null;
  const text = [formatAppearedYears(signal), signal.appearanceCount > 1 ? `${signal.appearanceCount} kez sorulmuş` : ''].filter(Boolean).join(' · ');
  return text ? <p className="kq-signal">TUS’ta çıktı: {text}</p> : null;
}

function splitSentences(text = '') {
  // 36.7 gibi ondalıklar cümleyi bölmesin: nokta + boşluk + büyük harf aranır.
  const parts = String(text).split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9])/u);
  return parts.map((part) => part.trim()).filter(Boolean);
}

function buildDerivedVitalEntries(vitals = {}) {
  const normalizedVitals = sanitizeVitalsObject(vitals);
  const hasAnyVital = Object.values(normalizedVitals || {}).some((value) => String(value || '').trim());
  if (!hasAnyVital) return [];

  const orderedBase = ['TA', 'Nabız', 'Solunum', 'SpO2', 'Ateş']
    .filter((key) => normalizedVitals[key] !== undefined && String(normalizedVitals[key] || '').trim())
    .map((key) => [key, normalizedVitals[key]]);

  const explicitShockIndex = normalizedVitals['Şok indeksi'];
  if (explicitShockIndex && String(explicitShockIndex || '').trim()) {
    orderedBase.push(['Şok indeksi', explicitShockIndex]);
  } else {
    const shockIndex = calculateShockIndex(normalizedVitals.Nabız, normalizedVitals.TA);
    if (shockIndex) {
      orderedBase.push(['Şok indeksi', `${shockIndex.formatted} ${shockIndex.note}`]);
    }
  }

  const extraEntries = Object.entries(normalizedVitals)
    .filter(([key, value]) => !['TA', 'Nabız', 'Solunum', 'SpO2', 'Ateş', 'Şok indeksi', 'Klinik yorum'].includes(key) && String(value || '').trim())
    .map(([key, value]) => [key, sanitizeMeasurementText(value)]);
  return [...orderedBase, ...extraEntries];
}

function deviationOf(label, value = '', age = null) {
  const cleaned = sanitizeMeasurementText(value);
  return vitalDeviation(label, label === 'TA' ? parseSystolicBloodPressure(cleaned) : parseVitalNumber(cleaned), age);
}

function normalizePatientSummaryText(value = '') {
  let text = sanitizeMeasurementText(String(value || '')).replace(/\s+/g, ' ').trim();
  if (!text) return '';

  const letters = text.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '');
  const upperLetters = (letters.match(/[A-ZÇĞİÖŞÜ]/g) || []).length;
  const lowerLetters = (letters.match(/[a-zçğıöşü]/g) || []).length;
  const looksUppercase = letters.length >= 4 && upperLetters > 0 && lowerLetters / Math.max(letters.length, 1) < 0.18;

  if (looksUppercase) {
    text = text.toLocaleLowerCase('tr');

    const protectedTerms = [
      'TUS', 'EKG', 'BT', 'MR', 'USG', 'EEG', 'EMG', 'PCR', 'CRP', 'CK', 'CK-MB', 'LDH',
      'AST', 'ALT', 'ALP', 'GGT', 'BUN', 'TSH', 'T3', 'T4', 'INR', 'PT', 'aPTT', 'HbA1c',
      'Hb', 'SpO2', 'SpO₂', 'HIV', 'HBV', 'HCV', 'HBsAg', 'Anti-HCV', 'ANA', 'ANCA',
      'BOS', 'DKA', 'KOAH', 'ARDS', 'DNA', 'RNA', 'IgA', 'IgG', 'IgM', 'IgE', 'LDL', 'HDL',
      'VLDL', 'ACE', 'ARB', 'NSAİİ', 'SSRI', 'TCA', 'IV', 'IM', 'SC', 'PO', 'ARDS', 'ARDS',
    ];

    protectedTerms.forEach((term) => {
      const lower = term.toLocaleLowerCase('tr');
      const escaped = lower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`(^|[^A-Za-zÇĞİÖŞÜçğıöşü0-9])(${escaped})(?=$|[^A-Za-zÇĞİÖŞÜçğıöşü0-9])`, 'giu'), `$1${term}`);
    });
  }

  text = text.replace(/(^|[.!?]\s+)([a-zçğıöşü])/g, (match, prefix, letter) => `${prefix}${letter.toLocaleUpperCase('tr-TR')}`);
  return text;
}

// Öykü, hastanın anlattığı ham metindir. Özet alanları (historySummary, presentation) sık sık
// tanıyı ele verdiği için yalnızca ham öykü yoksa kullanılır.
// Hasta satırı, başvuru nedeni ve öykü veride çoğu kez aynı bilgiyi tekrar eder.
// Üçü tek girişte birleşir: kim olduğu, neden geldiği, ardından öykü.
const SETTING_CLAUSE = /,\s*[^,]*(?:,[^,]*)*(?:değerlendiriliyor|başvuruyor|getiriliyor|izleniyor)$/iu;
const KEEP_CLAUSE = /öykü|hastalığ|kullan|gebe|tanı|haftalık|kg|sendrom|diyabet|hipertansiyon|nakil|nakli|alerji|sigara|yetmezli/iu;
const PERSON_PREFIX = /^(?:hasta|çocuk|bebek|yenidoğan|gebe|adolesan|ergen)\s*,\s*/iu;

function buildPatientSummary(clinicalCase) {
  const intro = clinicalCase.patientIntro || {};
  const profile = normalizePatientSummaryText(intro.profile || toDisplayPhrase(clinicalCase.demographics)).replace(/[.,;\s]+$/u, '');
  const complaint = normalizePatientSummaryText(toDisplayPhrase(clinicalCase.chiefComplaint) || intro.presentation || '').replace(/[.,;\s]+$/u, '');
  const history = splitSentences(clinicalCase.stem || intro.historySummary || '').map((part) => normalizePatientSummaryText(part)).filter(Boolean);
  if (clinicalCase.patientLead) return { lead: clinicalCase.patientLead, history };
  const clause = profile.match(SETTING_CLAUSE)?.[0] || '';
  const keeps = KEEP_CLAUSE.test(clause);
  // "… öyküsüyle acil serviste değerlendiriliyor" → öykü kalır, yer bilgisi gider.
  const withHistory = keeps ? profile.match(/^(.*öyküsüyle)\s[^,]*$/iu)?.[1] : '';
  const who = clause && !keeps ? profile.slice(0, -clause.length) : profile;
  const names = PERSON_PREFIX.test(complaint);
  const rest = complaint.replace(PERSON_PREFIX, '');
  let lead = who;
  if (complaint && withHistory) lead = names ? `${withHistory} ${rest}` : `${withHistory.replace(/öyküsüyle$/iu, 'öyküsü var')}. ${complaint}`;
  else if (complaint && !keeps && names) lead = `${who}, ${rest}`;
  else if (complaint && !keeps) lead = `${who}. ${complaint}`;
  else if (complaint) lead = `${profile
    .replace(/(\d\S*\s+gebelik haftasında)\s.*$/iu, '$1')
    .replace(/\s+(?:acil serviste|acil servis\S*|(?:\p{L}+\s+){0,5}(?:polikliniğinde|polikliniği|servisinde|ünitesinde|biriminde|alanında|ortamında)(?:\s+ortamında)?)?\s*değerlendiriliyor$/iu, '')
    .replace(/[,\s]+$/u, '')}. ${complaint}`;
  return { lead: `${lead}.`, history };
}

function expandExamFinding(finding = '') {
  const text = formatFindingLine(finding).replace(/[.]+$/, '');
  return `${text}.`;
}

function VitalCard({ label, value, age }) {
  const { number, unit, text, note } = vitalParts(label, value);
  const deviation = number ? deviationOf(label, value, age) : '';
  return (
    <div className="kq-vital" data-flag={deviation ? true : undefined} data-text={text ? true : undefined}>
      <dt>{vitalLabels[label] ?? label}</dt>
      <dd className="kq-vital-value">{number ? <b>{number}</b> : <span className="kq-vital-text">{keepUnits(text)}</span>}{unit ? <span>{unit}</span> : null}</dd>
      {deviation ? <dd className="kq-vital-flag">{deviation === 'high' ? 'Yüksek' : 'Düşük'}</dd> : null}
      {note ? <dd className="kq-vital-note">{keepUnits(note)}</dd> : null}
    </div>
  );
}

function CaseSectionNav({ activeSection, onJump, items = SECTION_NAV_ITEMS }) {
  return (
    <nav className="kq-secnav" aria-label="Vaka bölümleri">
      {items.map((item) => (
        <button key={item.id} type="button" onClick={() => onJump(item.id)} aria-current={activeSection === item.id ? 'true' : undefined}>{item.label}</button>
      ))}
    </nav>
  );
}

function getStickyOffset() {
  const nav = document.querySelector('.side-top');
  return (nav && window.innerWidth <= 940 && ['sticky', 'fixed'].includes(getComputedStyle(nav).position) ? nav.offsetHeight : 0) + 16;
}

function ClinicalExamVisuals({ images = [], revealCaption = true }) {
  const [failed, setFailed] = useState([]);
  const clinicalImages = (images || []).filter((image) => image?.modality === 'clinical' && (image.thumbnailUrl || image.imageUrl));
  if (!clinicalImages.length) return null;
  return (
    <div className="kq-images">
      {clinicalImages.map((image) => {
        const source = image.thumbnailUrl || image.imageUrl;
        const caption = revealCaption ? (image.title || image.parameter || 'Muayene görseli') : 'Muayene görseli';
        if (failed.includes(source)) return <p className="kq-image-missing" key={source}>Görsel yüklenemedi. Bulguları açarak okuyabilirsin.</p>;
        return (
          <figure key={source}>
            <a href={image.imageUrl || image.thumbnailUrl} target="_blank" rel="noreferrer" aria-label="Görseli büyük aç"><img src={source} alt={revealCaption ? (image.alt || caption) : caption} loading="lazy" decoding="async" onError={() => setFailed((current) => [...current, source])} /></a>
            <figcaption>{caption}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

function ClinicalVisualHelpGate({ open, onToggle }) {
  return (
    <div className="kq-gate">
      <p>{open ? 'Görselle ilgili muayene bulguları açık.' : 'Önce görseli kendin yorumla.'}</p>
      <button type="button" className="btn" onClick={onToggle} aria-expanded={open}>{open ? 'Bulguları gizle' : 'Bulguları göster'}</button>
    </div>
  );
}


const CLINICAL_VISUAL_FINDING_KEYWORDS = [
  'dökünt', 'purpur', 'peteşi', 'peteşiy', 'ekimoz', 'hematom', 'morarma',
  'eritem', 'kızarıklık', 'makül', 'papül', 'vezikül', 'bül', 'püstül',
  'ülser', 'erozyon', 'skuam', 'deskuam', 'plak', 'nodül', 'krust', 'kabuk',
  'nekroz', 'gangren', 'lezyon', 'ürtiker', 'eksantem', 'enantem',
  'telenjiektazi', 'hiperpigment', 'hipopigment', 'pigment', 'siyanoz',
  'ikter', 'sarılık', 'solukluk', 'ödem', 'şişlik', 'deformite', 'asimetri',
  'basmakla solmayan', 'blanching', 'non-blanching', 'palpabl purpura',
  'deride', 'ciltte', 'mukozada'
];

const CLINICAL_VISUAL_FALSE_POSITIVE_KEYWORDS = [
  'letarjik', 'bilinç', 'oryantasyon', 'koopere', 'ajite', 'konfüze',
  'ense sertliği', 'kernig', 'brudzinski', 'meningeal', 'fokal nörolojik',
  'motor', 'duyu', 'refleks', 'oskültasyon', 'ral', 'ronküs', 'wheezing',
  'üfürüm', 's1', 's2', 'batın', 'defans', 'rebound', 'hassasiyet',
  'hepatomegali', 'splenomegali', 'kostovertebral', 'nabız', 'tansiyon',
  'takipne', 'dispne', 'stridor', 'tonsil', 'farenks', 'lenfadenopati'
];

function normalizeClinicalExamFindingText(value) {
  return String(value || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

function findingIncludesAny(text, keywords) {
  const normalized = normalizeClinicalExamFindingText(text);
  return keywords.some((keyword) => normalized.includes(normalizeClinicalExamFindingText(keyword)));
}

function isClinicalVisualExamFinding(finding) {
  const text = String(finding || '').trim();
  if (!text) return false;

  const hasVisualSignal = findingIncludesAny(text, CLINICAL_VISUAL_FINDING_KEYWORDS);
  if (!hasVisualSignal) return false;

  const hasFalsePositiveOnly = findingIncludesAny(text, CLINICAL_VISUAL_FALSE_POSITIVE_KEYWORDS)
    && !findingIncludesAny(text, [
      'dökünt', 'purpur', 'peteşi', 'ekimoz', 'eritem', 'makül', 'papül', 'vezikül',
      'bül', 'püstül', 'ülser', 'skuam', 'plak', 'lezyon', 'basmakla solmayan',
      'siyanoz', 'ikter', 'sarılık', 'ödem', 'şişlik', 'deformite', 'morarma'
    ]);

  return !hasFalsePositiveOnly;
}

function splitClinicalExamFindingsForVisualGate(examFindings = [], hasClinicalVisuals = false) {
  const cleaned = Array.isArray(examFindings)
    ? examFindings.map((finding) => String(finding || '').trim()).filter(Boolean)
    : [];

  if (!hasClinicalVisuals) {
    return { visible: cleaned, visualGated: [] };
  }

  return cleaned.reduce((acc, finding) => {
    if (isClinicalVisualExamFinding(finding)) {
      acc.visualGated.push(finding);
    } else {
      acc.visible.push(finding);
    }
    return acc;
  }, { visible: [], visualGated: [] });
}

function CasePlayer({
  clinicalCase,
  branch,
  mode = 'study',
  onRandomCase,
  onSubmitAnswer,
  onStepAnswer,
  tutorMode,
  hardMode = false,
  isSolved = false,
  examMeta = null,
  onAdvanceExam,
  onPreviousExam,
  onFinishExam,
  randomActionLabel = 'Sonraki vaka',
  autoOpenTests = false,
}) {
  const sanitizedExamFindings = useMemo(() => sanitizeClinicalExamFindings(clinicalCase.exam, clinicalCase.vitals), [clinicalCase.exam, clinicalCase.vitals]);
  const patientSummary = useMemo(() => buildPatientSummary(clinicalCase), [clinicalCase]);
  const caseExamSignal = useMemo(() => resolveExamSignal(clinicalCase), [clinicalCase]);
  const patientAge = useMemo(() => ageInYears(clinicalCase.demographics) ?? ageInYears(clinicalCase.patientIntro?.profile), [clinicalCase]);
  // Şok indeksi hesaplanmış bir değerdir; erişkinde ve yalnız yol gösterdiğinde (0,9 ve üstü) gösterilir.
  const vitalEntries = useMemo(() => buildDerivedVitalEntries(clinicalCase.vitals).filter(([label, value]) => !/^(?:shockIndex|şok indeksi)$/iu.test(label) || ((patientAge === null || patientAge >= 16) && Number.parseFloat(String(value).replace(',', '.')) >= 0.9)), [clinicalCase.vitals, patientAge]);
  const investigationOrders = useMemo(() => buildInvestigationOrders(clinicalCase), [clinicalCase]);
  const isSpotCase = clinicalCase.caseType === 'spot' || clinicalCase.branchId === 'tus-spot-olgular';
  const caseGlossaryEnabled = !hardMode;
  const hasExamData = sanitizedExamFindings.some((finding) => String(finding || '').trim());
  const hasClinicalExamVisuals = (clinicalCase.images || []).some((image) => image?.modality === 'clinical' && (image.thumbnailUrl || image.imageUrl));
  const clinicalExamVisualGate = useMemo(
    () => splitClinicalExamFindingsForVisualGate(sanitizedExamFindings, hasClinicalExamVisuals),
    [sanitizedExamFindings, hasClinicalExamVisuals]
  );
  const hasVisualGatedClinicalExamFindings = clinicalExamVisualGate.visualGated.length > 0;
  const hasVitalData = vitalEntries.length > 0;
  const showExamPanel = !isSpotCase || hasExamData || hasVitalData || hasClinicalExamVisuals;
  const hasInvestigationOrders = investigationOrders.length > 0;
  const showInvestigationPanel = hasInvestigationOrders;
  const hasExplicitManagementSteps = Array.isArray(clinicalCase.managementSequence?.steps)
    ? clinicalCase.managementSequence.steps.length > 0
    : true;
  const showManagementPanel = clinicalCase.managementSequence?.enabled !== false
    && hasExplicitManagementSteps
    && (!isSpotCase || clinicalCase.managementSequence?.showInSpot === true);
  const visibleSectionItems = useMemo(() => SECTION_NAV_ITEMS.filter((item) => {
    if (item.id === 'case-exam') return showExamPanel;
    if (item.id === 'case-investigations') return showInvestigationPanel;
    if (item.id === 'case-management') return showManagementPanel;
    return true;
  }), [showExamPanel, showInvestigationPanel, showManagementPanel]);
  const [orderedInvestigationIds, setOrderedInvestigationIds] = useState([]);
  const [locallyAnsweredCaseId, setLocallyAnsweredCaseId] = useState(null);
  const [showClinicalExamHelp, setShowClinicalExamHelp] = useState(false);
  const [heavyPanelsReady, setHeavyPanelsReady] = useState(false);

  useEffect(() => {
    setShowClinicalExamHelp(false);
  }, [clinicalCase.id]);

  useEffect(() => {
    setHeavyPanelsReady(false);
    let firstFrame = 0;
    let secondFrame = 0;
    let timeoutId = 0;

    const reveal = () => setHeavyPanelsReady(true);

    if (typeof window !== 'undefined' && window.requestAnimationFrame) {
      firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(reveal);
      });
      timeoutId = window.setTimeout(reveal, 360);
    } else {
      reveal();
    }

    return () => {
      if (firstFrame) window.cancelAnimationFrame(firstFrame);
      if (secondFrame) window.cancelAnimationFrame(secondFrame);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [clinicalCase.id]);

  const isStrictExamMode = Boolean(examMeta?.active && !tutorMode);
  const caseHasAnsweredState = isSolved || locallyAnsweredCaseId === clinicalCase.id || Boolean(examMeta?.answers?.[clinicalCase.id]);
  const caseGlossaryRevealMode = caseHasAnsweredState && !isStrictExamMode ? 'postAnswer' : 'preAnswer';

  const [highlighted, setHighlighted] = useState({});
  const [activeSection, setActiveSection] = useState('case-story');
  const activeSectionRef = useRef('case-story');

  const storyRef = useRef(null);
  const examRef = useRef(null);
  const ordersRef = useRef(null);
  const managementRef = useRef(null);
  const quizRef = useRef(null);

  const sectionRefs = useMemo(() => ({
    'case-story': storyRef,
    'case-exam': examRef,
    'case-investigations': ordersRef,
    'case-management': managementRef,
    'case-quiz-column': quizRef,
  }), []);

  useEffect(() => {
    setHighlighted({});
    setOrderedInvestigationIds(autoOpenTests ? investigationOrders.map((item) => item.id) : []);
    setLocallyAnsweredCaseId(null);
    activeSectionRef.current = 'case-story';
    setActiveSection('case-story');
  }, [clinicalCase.id]);

  useEffect(() => {
    let frame = 0;
    let lastUpdateAt = 0;
    const SCROLL_SPY_THROTTLE_MS = 96;

    const setActiveSectionIfChanged = (id) => {
      if (!id || activeSectionRef.current === id) return;
      activeSectionRef.current = id;
      setActiveSection(id);
    };

    const updateActiveSection = () => {
      frame = 0;
      const offset = getStickyOffset();
      const probeLine = offset + 18;

      const candidates = visibleSectionItems
        .map((item) => {
          const element = sectionRefs[item.id]?.current;
          if (!element) return null;
          const rect = element.getBoundingClientRect();
          return { id: item.id, top: rect.top, bottom: rect.bottom, distance: Math.abs(rect.top - probeLine) };
        })
        .filter(Boolean);

      if (!candidates.length) return;

      const containing = candidates.find((item) => item.top <= probeLine && item.bottom > probeLine);
      if (containing) {
        setActiveSectionIfChanged(containing.id);
        return;
      }

      const passed = candidates.filter((item) => item.top <= probeLine).pop();
      if (passed) {
        setActiveSectionIfChanged(passed.id);
        return;
      }

      const nearest = candidates.sort((a, b) => a.distance - b.distance)[0];
      if (nearest?.id) setActiveSectionIfChanged(nearest.id);
    };

    const requestUpdate = () => {
      if (frame) return;
      const now = window.performance?.now?.() || Date.now();
      if (now - lastUpdateAt < SCROLL_SPY_THROTTLE_MS) {
        frame = window.setTimeout(() => {
          frame = 0;
          lastUpdateAt = window.performance?.now?.() || Date.now();
          updateActiveSection();
        }, SCROLL_SPY_THROTTLE_MS);
        return;
      }
      frame = window.requestAnimationFrame(() => {
        lastUpdateAt = window.performance?.now?.() || Date.now();
        updateActiveSection();
      });
    };

    requestUpdate();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);

    return () => {
      if (frame) {
        window.cancelAnimationFrame?.(frame);
        window.clearTimeout?.(frame);
      }
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
    };
  }, [clinicalCase.id, sectionRefs, visibleSectionItems]);

  const toggleHighlight = useCallback((index) => {
    setHighlighted((current) => {
      if (current[index]) {
        const next = { ...current };
        delete next[index];
        return next;
      }
      return { ...current, [index]: true };
    });
  }, []);

  const scrollToSection = useCallback((id) => {
    const target = sectionRefs[id]?.current;
    if (!target) return;

    activeSectionRef.current = id;
    setActiveSection(id);

    const absoluteTop = target.getBoundingClientRect().top + window.scrollY;
    const offset = getStickyOffset();
    window.scrollTo({ top: Math.max(absoluteTop - offset, 0), behavior: 'auto' });
  }, [sectionRefs]);

  const handleOrderInvestigation = useCallback((id) => {
    setOrderedInvestigationIds((current) => current.includes(id) ? current : [...current, id]);
  }, []);

  const handleSubmitAnswerWithGlossaryReveal = useCallback((payload) => {
    setLocallyAnsweredCaseId(clinicalCase.id);
    onSubmitAnswer?.(payload);
  }, [clinicalCase.id, onSubmitAnswer]);


  const examPanelMeta = useMemo(() => (examMeta?.active
    ? { ...examMeta, hasPrevious: examMeta.currentIndex > 0, hasNext: examMeta.currentIndex < examMeta.total - 1 }
    : null), [examMeta]);

  const existingAnswer = useMemo(() => examMeta?.answers?.[clinicalCase.id] ?? null, [clinicalCase.id, examMeta]);

  if (isSpotCase) {
    return (
      <article className="kq-case kq-case-spot" data-case-type="spot">
        <div className="sheet">
          <DiagnosisQuiz
            clinicalCase={clinicalCase}
            onRandomCase={onRandomCase}
            onSubmitAnswer={handleSubmitAnswerWithGlossaryReveal}
            onStepAnswer={onStepAnswer}
            tutorMode={tutorMode}
            examMeta={examPanelMeta}
            onAdvanceExam={onAdvanceExam}
            onPreviousExam={onPreviousExam}
            onFinishExam={onFinishExam}
            existingAnswer={existingAnswer}
            hardMode={hardMode}
            randomActionLabel={randomActionLabel}
          />
        </div>
      </article>
    );
  }

  const answeredHere = locallyAnsweredCaseId === clinicalCase.id || Boolean(examMeta?.answers?.[clinicalCase.id]);
  const visibleFindings = hasClinicalExamVisuals ? clinicalExamVisualGate.visible : sanitizedExamFindings;
  const glossary = (text, maxTerms = 9) => <GlossaryText text={text} enabled={caseGlossaryEnabled} revealMode={caseGlossaryRevealMode} maxTerms={maxTerms} />;

  return (
    <article className="kq-case sheet" data-answered={(answeredHere && !isStrictExamMode) || undefined}>
      <CaseSectionNav activeSection={activeSection} onJump={scrollToSection} items={visibleSectionItems} />

      <div className="kq-case-main" role="region" aria-label="Hasta" tabIndex={-1}>
        <section className="kq-part kq-story" id="case-story" ref={storyRef}>
          <h1>{clinicalCase.title}</h1>
          <ExamSignalBox signal={caseExamSignal} />
          <p className="kq-profile">{keepUnits(patientSummary.lead)}</p>
          <p className="kq-history">
            {patientSummary.history.map((part, index) => (
              <Fragment key={`${clinicalCase.id}-story-${index}`}>
                <span
                  role="group"
                  tabIndex={0}
                  className="kq-sentence"
                  data-mark={highlighted[index] ? 'true' : undefined}
                  aria-description={highlighted[index] ? 'İşaretli. Enter ile işareti kaldır.' : 'Enter ile işaretle.'}
                  onClick={() => toggleHighlight(index)}
                  onKeyDown={(event) => {
                    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); toggleHighlight(index); }
                  }}
                >{glossary(toSentence(part))}</span>{' '}
              </Fragment>
            ))}
          </p>
          {!examMeta?.active && !hardMode ? <CaseToolsPanel clinicalCase={clinicalCase} highlightCount={Object.keys(highlighted).length} onClearHighlights={() => setHighlighted({})} /> : null}
        </section>

        {showExamPanel ? (
          <section className="kq-part" id="case-exam" ref={examRef}>
            <header className="kq-panel-head"><h2>Muayene</h2></header>
            {hasVitalData ? <dl className="kq-vitals">{vitalEntries.map(([label, value]) => <VitalCard key={label} label={label} value={value} age={patientAge} />)}</dl> : null}
            {hasClinicalExamVisuals ? <ClinicalExamVisuals images={clinicalCase.images || []} revealCaption={showClinicalExamHelp || !hasVisualGatedClinicalExamFindings} /> : null}
            {hasClinicalExamVisuals && hasVisualGatedClinicalExamFindings ? <ClinicalVisualHelpGate open={showClinicalExamHelp} onToggle={() => setShowClinicalExamHelp((current) => !current)} /> : null}
            {hasClinicalExamVisuals && showClinicalExamHelp && hasVisualGatedClinicalExamFindings ? <ul className="kq-findings">{clinicalExamVisualGate.visualGated.map((finding) => <li key={finding}>{glossary(expandExamFinding(finding))}</li>)}</ul> : null}
            {visibleFindings.length ? <ul className="kq-findings">{visibleFindings.map((finding) => <li key={finding}>{glossary(expandExamFinding(finding))}</li>)}</ul> : null}
          </section>
        ) : null}

        {showInvestigationPanel ? (
          <div id="case-investigations" ref={ordersRef}>
            {heavyPanelsReady ? (
              <Suspense fallback={<DeferredPanelFallback label="Tetkikler" />}>
                <InvestigationPanel
                  clinicalCase={clinicalCase}
                  mode={examMeta?.active ? 'exam' : mode}
                  hardMode={hardMode}
                  orderedInvestigationIds={orderedInvestigationIds}
                  onOrderInvestigation={handleOrderInvestigation}
                  orders={investigationOrders}
                  glossaryRevealMode={caseGlossaryRevealMode}
                />
              </Suspense>
            ) : <DeferredPanelFallback label="Tetkikler" />}
          </div>
        ) : null}

        {showManagementPanel ? (
          <div id="case-management" ref={managementRef}>
            {heavyPanelsReady ? (
              <Suspense fallback={<DeferredPanelFallback label="Yönetim" />}>
                <ManagementSequencePanel clinicalCase={clinicalCase} mode={examMeta?.active ? 'exam' : mode} hardMode={hardMode} glossaryRevealMode={caseGlossaryRevealMode} />
              </Suspense>
            ) : <DeferredPanelFallback label="Yönetim" />}
          </div>
        ) : null}
      </div>

      <aside className="kq-case-side" ref={quizRef}>
        <div className="kq-part">
          <DiagnosisQuiz
            clinicalCase={clinicalCase}
            onRandomCase={onRandomCase}
            onSubmitAnswer={handleSubmitAnswerWithGlossaryReveal}
            onStepAnswer={onStepAnswer}
            tutorMode={tutorMode}
            examMeta={examPanelMeta}
            onAdvanceExam={onAdvanceExam}
            onPreviousExam={onPreviousExam}
            onFinishExam={onFinishExam}
            existingAnswer={existingAnswer}
            hardMode={hardMode}
            randomActionLabel={randomActionLabel}
          />
        </div>
      </aside>
    </article>
  );
}

export default memo(CasePlayer);
