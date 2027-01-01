import { buildAdaptiveExam } from './utils/adaptiveExam.js';
import './styles/app.css';
import { lazy, Suspense, startTransition, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import CaseList from './components/CaseList.jsx';
import HomeCommandCenter from './components/HomeCommandCenter.jsx';
import Sidebar from './components/Sidebar.jsx';
import { daysUntil, loadDevicePrefs, normalizePrefs, normalizeProfile, saveDevicePrefs } from './utils/preferences.js';
import { loadPearlState, normalizePearlState, savePearlState } from './utils/pearlCardStorage.js';
import AuthPanel from './components/AuthPanel.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
const GlossaryPopover = lazy(() => import('./components/GlossaryPopover.jsx'));
import { BranchIcon, Icon, BrandMark } from './components/ui.jsx';
import { branches } from './data/branches.js';
import { DEMO_CASE_IDS } from './data/demo.js';
import useStudyNavigation from './utils/useStudyNavigation.js';

let cases = [];
let getCaseById = () => null;
async function prepareCases() {
  if (cases.length) return;
  const bank = await import('./data/cases.js');
  cases = bank.cases;
  getCaseById = bank.getCaseById;
}

import { scoreAttempt, calculateAccuracy } from './utils/scoring.js';
import { pickRandom, shuffleArray } from './utils/randomize.js';
import { hashPassword, verifyPassword } from './utils/passwordHash.js';
import { dueCaseIds, emptyProgress, normalizeProgress, recordAnswer } from './utils/studyProgress.js';
import { localBackend } from './services/localBackend.js';
import { isGoogleAuthConfigured, signInWithGoogle } from './services/googleAuth.js';
import { generateTusQuestion, TUS_GENERATION_ERROR_MESSAGE } from './services/tusQuestionApi.js';

const loadCasePlayer = () => import('./components/CasePlayer.jsx');
const loadInvestigationPanel = () => import('./components/InvestigationPanel.jsx');
const loadManagementSequencePanel = () => import('./components/ManagementSequencePanel.jsx');
const loadKomiteModeWorkspace = () => import('./components/KomiteModeWorkspace.jsx');
const loadStudyReviewHub = () => import('./components/StudyReviewHub.jsx');
const loadTusPearlStudyScreen = () => import('./components/TusPearlStudyScreen.jsx');
const loadExamResults = () => import('./components/ExamResults.jsx');
const loadTusQuestionGeneratorView = () => import('./components/TusQuestionGeneratorView.jsx');

const StudyTools = lazy(() => import('./components/StudyTools.jsx'));
const ToolsPage = lazy(() => import('./components/StudyTools.jsx').then((module) => ({ default: module.ToolsPage })));
const ProfileScreen = lazy(() => import('./components/ProfileScreen.jsx'));
const SearchPalette = lazy(() => import('./components/SearchPalette.jsx'));
const ExamBuilderScreen = lazy(() => import('./components/ExamBuilderScreen.jsx'));
const CasePlayer = lazy(loadCasePlayer);
const KomiteModeWorkspace = lazy(loadKomiteModeWorkspace);
const StudyReviewHub = lazy(loadStudyReviewHub);
const TusPearlStudyScreen = lazy(loadTusPearlStudyScreen);
const ExamResults = lazy(loadExamResults);
const TusQuestionGeneratorView = lazy(loadTusQuestionGeneratorView);

const STATS_STORAGE_KEY = 'klinikiq-session-stats-v2';
const EXAM_HISTORY_STORAGE_KEY = 'klinikiq-exam-history-v2';
const TUS_PRACTICE_STATS_STORAGE_KEY = 'klinikiq-tus-generator-practice-stats-v1';
const TUS_BRANCH_FILTER_STORAGE_KEY = 'klinikiq-tus-generator-branch-filter-v1';
const TUS_DIFFICULTY_STORAGE_KEY = 'klinikiq-tus-generator-difficulty-v1';
const USERS_STORAGE_KEY = 'klinikiq-auth-users-v1';
const CURRENT_USER_STORAGE_KEY = 'klinikiq-auth-current-user-v1';
const PRODUCT_MODE_STORAGE_KEY = 'klinikiq-product-mode-v1';
const SOLVED_CASES_STORAGE_KEY = 'klinikiq-solved-cases-v1';
const ACTIVE_EXAM_STORAGE_KEY = 'klinikiq-active-exam-v1';
const BRANCH_DIFFICULTY_OPTIONS = ['Kolay', 'Orta', 'Zor', 'Acil'];
const STATIC_TUS_BRANCH_OPTIONS = [
  'Rastgele',
  'Çocuk Sağlığı ve Hastalıkları',
  'Kadın Hastalıkları ve Doğum',
  'İç Hastalıkları',
  'Genel Cerrahi',
  'Tıbbi Mikrobiyoloji',
  'Tıbbi Farmakoloji',
  'Tıbbi Biyokimya',
  'Tıbbi Patoloji',
  'Fizyoloji',
  'Anatomi',
  'Histoloji ve Embriyoloji',
  'Küçük Stajlar',
];


function scheduleIdleWork(callback, timeout = 1200) {
  if (typeof window === 'undefined') return () => {};
  if ('requestIdleCallback' in window) {
    const idleId = window.requestIdleCallback(callback, { timeout });
    return () => window.cancelIdleCallback?.(idleId);
  }
  const timerId = window.setTimeout(callback, Math.min(timeout, 900));
  return () => window.clearTimeout(timerId);
}

const DEMO_EXAM_TITLE = `${DEMO_CASE_IDS.length} vakalık demo`;

const defaultStats = {
  attempts: 0,
  correct: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  accuracy: 0,
  trend: [],
};

const defaultTusPracticeStats = {
  attempts: 0,
  correct: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
};

const defaultTusPracticeState = {
  active: false,
  question: null,
  loading: false,
  error: null,
  inactiveMessage: '',
};

function loadStoredValue(key, fallback) {
  return localBackend.read(key, fallback);
}

function normalizeEmail(email = '') {
  return String(email).trim().toLocaleLowerCase('tr');
}

function buildUserId(email = '') {
  return normalizeEmail(email).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || `user-${Date.now()}`;
}

function loadUsers() {
  return localBackend.read(USERS_STORAGE_KEY, []);
}

function saveUsers(users) {
  localBackend.write(USERS_STORAGE_KEY, users);
}

function loadCurrentUser() {
  const currentUserId = localBackend.read(CURRENT_USER_STORAGE_KEY, null);
  if (!currentUserId) return null;
  return loadUsers().find((user) => user.id === currentUserId) ?? null;
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    ...user,
    stats: user.stats ?? defaultStats,
    examHistory: Array.isArray(user.examHistory) ? user.examHistory : [],
    wrongAnswers: Array.isArray(user.wrongAnswers) ? user.wrongAnswers : [],
    solvedCaseIds: Array.isArray(user.solvedCaseIds) ? user.solvedCaseIds : [],
    progress: normalizeProgress(user.progress),
    profile: normalizeProfile(user.profile),
    savedCaseIds: Array.isArray(user.savedCaseIds) ? user.savedCaseIds.filter((id) => typeof id === 'string') : [],
  };
}

function isDemoAccount(user) {
  return Boolean(user?.isDemo || user?.provider === 'demo');
}

function resolveDemoCases() {
  return DEMO_CASE_IDS.map((caseId) => getCaseById(caseId)).filter(Boolean);
}

function getSolvedEntryCaseId(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') return entry;
  return entry.caseId || entry.id || null;
}

function normalizeTimestamp(value) {
  if (!value) return null;
  const time = typeof value === 'number' ? value : new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

function buildSolvedCaseMap(solvedEntries = [], examHistory = []) {
  const solvedMap = {};

  (Array.isArray(solvedEntries) ? solvedEntries : []).forEach((entry) => {
    const caseId = getSolvedEntryCaseId(entry);
    if (!caseId) return;
    const solvedAt = typeof entry === 'object'
      ? normalizeTimestamp(entry.solvedAt || entry.completedAt || entry.answeredAt || entry.updatedAt)
      : null;

    solvedMap[caseId] = {
      ...(solvedMap[caseId] || {}),
      ...(typeof entry === 'object' ? entry : {}),
      solved: true,
      solvedAt: solvedAt || solvedMap[caseId]?.solvedAt || null,
    };
  });

  (Array.isArray(examHistory) ? examHistory : []).forEach((exam) => {
    const examTime = normalizeTimestamp(exam.completedAt || exam.finishedAt || exam.createdAt || exam.id);
    (Array.isArray(exam.review) ? exam.review : []).forEach((reviewItem) => {
      const caseId = reviewItem?.caseId || reviewItem?.id;
      if (!caseId) return;
      const previousTime = normalizeTimestamp(solvedMap[caseId]?.solvedAt);
      solvedMap[caseId] = {
        ...(solvedMap[caseId] || {}),
        solved: true,
        completed: true,
        solvedAt: Math.max(previousTime || 0, examTime || 0) || previousTime || examTime || null,
      };
    });
  });

  return solvedMap;
}

function getSolvedTimestamp(caseItem, solvedMap = {}) {
  const solvedRecord = solvedMap[caseItem?.id] || {};
  return (
    normalizeTimestamp(solvedRecord.solvedAt)
    || normalizeTimestamp(solvedRecord.completedAt)
    || normalizeTimestamp(solvedRecord.answeredAt)
    || normalizeTimestamp(caseItem?.solvedAt)
    || normalizeTimestamp(caseItem?.completedAt)
    || normalizeTimestamp(caseItem?.answeredAt)
    || null
  );
}

function isCaseSolved(caseItem, solvedMap = {}) {
  const solvedRecord = solvedMap[caseItem?.id];
  return Boolean(
    solvedRecord?.solved
    || solvedRecord?.completed
    || solvedRecord?.answered
    || caseItem?.solved
    || caseItem?.completed
    || caseItem?.answered
    || caseItem?.tags?.includes?.('çözüldü')
    || caseItem?.tags?.includes?.('solved')
  );
}

function uniqueById(items = []) {
  const usedIds = new Set();
  return items.filter((item) => {
    if (!item?.id || usedIds.has(item.id)) return false;
    usedIds.add(item.id);
    return true;
  });
}

// Aynı yanıtı soran benzer vakalar bir sınavda yan yana gelmesin; havuz yetmezse sona eklenir.
function spreadSimilarCases(items = []) {
  const seen = new Set();
  const repeats = [];
  const distinct = items.filter((item) => {
    const key = normalizeSearchText(item.diagnosis?.correct);
    if (!seen.has(key)) { seen.add(key); return true; }
    repeats.push(item);
    return false;
  });
  return [...distinct, ...repeats];
}

function buildTimedExamPool(caseBank = [], solvedMap = {}, count = 10) {
  const eligibleCases = uniqueById((Array.isArray(caseBank) ? caseBank : []).filter(Boolean));
  const targetCount = Math.min(count, eligibleCases.length);
  if (!targetCount) return [];

  const unsolved = eligibleCases.filter((item) => !isCaseSolved(item, solvedMap));

  if (unsolved.length >= targetCount) {
    return spreadSimilarCases(shuffleArray(unsolved)).slice(0, targetCount);
  }

  const solvedOldestFirst = eligibleCases
    .filter((item) => isCaseSolved(item, solvedMap))
    .sort((a, b) => {
      const aTime = getSolvedTimestamp(a, solvedMap) || 0;
      const bTime = getSolvedTimestamp(b, solvedMap) || 0;
      return aTime - bTime;
    });

  return uniqueById([...shuffleArray(unsolved), ...solvedOldestFirst]).slice(0, targetCount);
}

function resolveBranchById(branchId) {
  return branches.find((branch) => branch.id === branchId) ?? null;
}

function getUserMotionPreference() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Uzun sınavda soru numaraları tek satırda kayar; etkin numara görünür kalır. */
function keepInRow(button) {
  const row = button?.parentElement;
  if (row && row.scrollWidth > row.clientWidth) row.scrollLeft = button.offsetLeft - row.offsetLeft - row.clientWidth / 2;
}

function scrollToTopSmart({ smooth = false } = {}) {
  if (typeof window === 'undefined') return;
  const behavior = smooth && !getUserMotionPreference() ? 'smooth' : 'auto';
  window.scrollTo({ top: 0, behavior });
}

function buildAccessibleCaseIndex(accessibleCases = []) {
  const byId = new Map();
  const byBranchId = new Map();

  accessibleCases.forEach((clinicalCase) => {
    byId.set(clinicalCase.id, clinicalCase);
    if (!byBranchId.has(clinicalCase.branchId)) byBranchId.set(clinicalCase.branchId, []);
    byBranchId.get(clinicalCase.branchId).push(clinicalCase);
  });

  return { byId, byBranchId, ids: new Set(byId.keys()) };
}

const LEGACY_TUS_GENERATOR_WRONG_SOURCE = 'legacy-generated-question';

function isLegacyGeneratedWrongAnswerEntry(entry) {
  return Boolean(
    entry?.sourceType === LEGACY_TUS_GENERATOR_WRONG_SOURCE
      || entry?.questionSnapshot
      || entry?.branchId === 'tus-spot-olgular',
  );
}

function toPlainStoredQuestion(clinicalCase) {
  try {
    return JSON.parse(JSON.stringify(clinicalCase));
  } catch {
    return null;
  }
}

function compactText(value = '', limit = 150) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  if (text.length <= limit) return text;
  return `${text.slice(0, limit).replace(/\s+\S*$/u, '').trim()}…`;
}


function normalizeSearchText(value = '') {
  return String(value || '')
    .toLocaleLowerCase('tr')
    .replace(/[ıİ]/g, 'i')
    .replace(/[şŞ]/g, 's')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[üÜ]/g, 'u')
    .replace(/[öÖ]/g, 'o')
    .replace(/[çÇ]/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9β₂αğüşöçıİŞĞÜÖÇ\s-]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const CASE_SEARCH_TEXT_CACHE = new WeakMap();

function collectCaseSearchText(value, bucket = []) {
  if (value == null) return bucket;
  if (typeof value === 'string' || typeof value === 'number') {
    const text = String(value).trim();
    if (text) bucket.push(text);
    return bucket;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectCaseSearchText(item, bucket));
    return bucket;
  }
  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, item]) => {
      if (['id', 'branchId', 'caseType'].includes(key)) return;
      collectCaseSearchText(item, bucket);
    });
  }
  return bucket;
}

function getCaseSearchTitle(clinicalCase = {}) {
  return compactText(
    clinicalCase.cardTitle
      || clinicalCase.listTitle
      || clinicalCase.menuTitle
      || clinicalCase.displayTitle
      || clinicalCase.title
      || clinicalCase.learningTarget
      || clinicalCase.clinicalFocus
      || clinicalCase.question
      || clinicalCase.diagnosis?.question
      || '',
    120,
  );
}

function getCaseSearchIndex(clinicalCase = {}) {
  if (!clinicalCase || typeof clinicalCase !== 'object') {
    return { titleText: '', keywordText: '', questionText: '', fullText: '' };
  }

  const cached = CASE_SEARCH_TEXT_CACHE.get(clinicalCase);
  if (cached) return cached;

  const titleText = normalizeSearchText(getCaseSearchTitle(clinicalCase));
  const keywordText = normalizeSearchText([
    clinicalCase.keywords,
    clinicalCase.searchKeywords,
    clinicalCase.tags,
    clinicalCase.learningTarget,
    clinicalCase.clinicalFocus,
    clinicalCase.relatedBranch,
    clinicalCase.branchName,
  ].flat(Infinity).filter(Boolean).join(' '));
  const questionText = normalizeSearchText([
    clinicalCase.question,
    clinicalCase.stem,
    clinicalCase.narrativeStem,
    clinicalCase.diagnosis?.question,
  ].filter(Boolean).join(' '));
  const fullText = normalizeSearchText(collectCaseSearchText(clinicalCase).join(' '));
  const index = { titleText, keywordText, questionText, fullText };
  CASE_SEARCH_TEXT_CACHE.set(clinicalCase, index);
  return index;
}

function getCaseSearchScore(clinicalCase = {}, rawQuery = '') {
  const query = normalizeSearchText(rawQuery);
  if (!query) return 1;

  const tokens = query.split(' ').filter((token) => token.length > 1);
  if (!tokens.length) return 1;

  const { titleText, keywordText, questionText, fullText } = getCaseSearchIndex(clinicalCase);

  if (!fullText) return 0;
  if (!tokens.every((token) => fullText.includes(token))) return 0;

  let score = 10;
  if (titleText.includes(query)) score += 90;
  if (questionText.includes(query)) score += 70;
  if (keywordText.includes(query)) score += 60;
  tokens.forEach((token) => {
    if (titleText.includes(token)) score += 18;
    if (keywordText.includes(token)) score += 14;
    if (questionText.includes(token)) score += 12;
  });
  return score;
}

function filterCasesBySearch(caseItems = [], query = '') {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return caseItems;

  return caseItems
    .map((clinicalCase, index) => ({ clinicalCase, index, score: getCaseSearchScore(clinicalCase, normalizedQuery) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => (b.score - a.score) || (a.index - b.index))
    .map((item) => item.clinicalCase);
}

function normalizeBranchDifficulty(value = '') {
  const normalized = String(value || '').toLocaleLowerCase('tr');
  if (normalized.includes('zor') || normalized.includes('hard') || normalized.includes('kritik')) return 'Zor';
  if (normalized.includes('acil') || normalized.includes('urgent')) return 'Acil';
  if (normalized.includes('kolay') || normalized.includes('easy') || normalized.includes('temel')) return 'Kolay';
  if (normalized.includes('orta') || normalized.includes('medium')) return 'Orta';
  return 'Orta';
}

function matchesBranchDifficulty(item = {}, filter = 'all') {
  if (!filter || filter === 'all') return true;
  const labels = [item.difficultyTag, item.difficulty].filter(Boolean);
  if (filter === 'Acil') return labels.some(label => /acil|urgent/.test(label.toLocaleLowerCase('tr')));
  const level = labels.find(label => /kolay|orta|zor|easy|medium|hard/i.test(label));
  return Boolean(level) && normalizeBranchDifficulty(level) === filter;
}

function buildDifficultyCountsForCases(caseItems = []) {
  const counts = Object.fromEntries(BRANCH_DIFFICULTY_OPTIONS.map((option) => [option, 0]));
  for (const item of caseItems) {
    for (const level of BRANCH_DIFFICULTY_OPTIONS) if (matchesBranchDifficulty(item, level)) counts[level] += 1;
  }
  return counts;
}

function sortCasesBySolvedStatus(caseItems = [], solvedSet = new Set()) {
  return caseItems
    .map((clinicalCase, index) => ({ clinicalCase, index, isSolved: solvedSet.has(clinicalCase.id) }))
    .sort((a, b) => {
      if (a.isSolved !== b.isSolved) return a.isSolved ? 1 : -1;
      return a.index - b.index;
    })
    .map(({ clinicalCase }) => clinicalCase);
}

function buildGeneratedWrongQuestionPreview(clinicalCase = {}) {
  return compactText(
    clinicalCase.question
      || clinicalCase.clinicalFocus
      || clinicalCase.stem
      || clinicalCase.narrativeStem
      || clinicalCase.patientIntro?.historySummary
      || 'TUS spot soru kaydı.',
    160,
  );
}

function buildGeneratedWrongTitle(clinicalCase = {}) {
  const branch = clinicalCase.relatedBranch || clinicalCase.branchName || 'TUS';
  const target = compactText(clinicalCase.learningTarget || clinicalCase.clinicalFocus || clinicalCase.question || '', 86);
  return target || `${branch} · TUS spot soru kaydı`;
}



function RouteFallback() {
  return <section className="page"><p className="route-wait" role="status">Yükleniyor…</p></section>;
}


function loadActiveExam(user) {
  const saved = localBackend.read(ACTIVE_EXAM_STORAGE_KEY, null);
  if (!user?.id || saved?.userId !== user.id || !saved.exam?.active) return null;
  if (!saved.exam.caseIds?.length || !saved.exam.caseIds.every((caseId) => getCaseById(caseId))) return null;
  return saved.exam;
}

export async function prepareSession() {
  if (loadCurrentUser()) await prepareCases();
}

function App() {
  const [currentUser, setCurrentUser] = useState(() => sanitizeUser(loadCurrentUser()));
  const [selectedBranchId, setSelectedBranchId] = useState(null);
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [branchDifficultyFilter, setBranchDifficultyFilter] = useState('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [bottomCaseSearchQuery, setBottomCaseSearchQuery] = useState('');
  const [mode, setMode] = useState(() => (loadActiveExam(currentUser) ? 'exam' : 'study'));
  const [prefs, setPrefs] = useState(() => (currentUser?.prefs ? normalizePrefs(currentUser.prefs) : loadDevicePrefs()));
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  const theme = prefs.mode === 'system' ? (systemDark ? 'dark' : 'light') : prefs.mode;
  const hardMode = !prefs.terms;
  const [savedCaseIds, setSavedCaseIds] = useState(() => currentUser?.savedCaseIds ?? []);
  // Kendi verisi olan tam sayfalar: { name: 'tools' | 'profile', tab, item }
  const [sidePage, setSidePage] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [tutorMode, setTutorMode] = useState(true);
  const [sessionStats, setSessionStats] = useState(() => currentUser?.stats ?? loadStoredValue(STATS_STORAGE_KEY, defaultStats));
  const [examHistory, setExamHistory] = useState(() => currentUser?.examHistory ?? loadStoredValue(EXAM_HISTORY_STORAGE_KEY, []));
  const [wrongAnswers, setWrongAnswers] = useState(() => currentUser?.wrongAnswers ?? []);
  const [wrongAnswersPageOpen, setWrongAnswersPageOpen] = useState(false);
  const [solvedCaseIds, setSolvedCaseIds] = useState(() => currentUser?.solvedCaseIds ?? loadStoredValue(SOLVED_CASES_STORAGE_KEY, []));
  const [tusPracticeStats, setTusPracticeStats] = useState(() => loadStoredValue(TUS_PRACTICE_STATS_STORAGE_KEY, defaultTusPracticeStats));
  const [tusPracticeState, setTusPracticeState] = useState(defaultTusPracticeState);
  const [pearlStudyState, setPearlStudyState] = useState({ active: false, filter: 'all', branchFilter: 'all', catalogId: '' });
  const [tusBranchFilter, setTusBranchFilter] = useState(() => loadStoredValue(TUS_BRANCH_FILTER_STORAGE_KEY, 'random'));
  const [tusDifficulty, setTusDifficulty] = useState(() => loadStoredValue(TUS_DIFFICULTY_STORAGE_KEY, 'Orta'));
  const [examState, setExamState] = useState(() => loadActiveExam(currentUser));
  const [progress, setProgress] = useState(() => currentUser?.progress ?? emptyProgress);
  const [toolsTab, setToolsTab] = useState(null);
  const [examBuilderOpen, setExamBuilderOpen] = useState(false);
  const finishedExamId = useRef(null);
  const [productMode, setProductMode] = useState(() => loadStoredValue(PRODUCT_MODE_STORAGE_KEY, 'tus'));
  const [clockTick, setClockTick] = useState(Date.now());
  const [isCaseSidebarOpen, setIsCaseSidebarOpen] = useState(true);
  const [branchRouteTransition, setBranchRouteTransition] = useState(null);
  const branchRouteTimers = useRef([]);
  const tusQuestionTimer = useRef(null);
  const tusQuestionAbortController = useRef(null);
  const latestTusQuestionRequestId = useRef(0);
  const isDemoUser = isDemoAccount(currentUser);

  useEffect(() => {
    if (!currentUser) return undefined;

    // Kritik vaka rotası hemen ısıtılır; daha ağır alt paneller ise idle zamanda
    // çekilir. Böylece branş kartına tıklayınca ilk ekran hızlı gelir, ama tetkik
    // ve yönetim bölümleri kullanıcı kaydırmadan önce hazır olmaya çalışır.
    loadCasePlayer();

    const cancelStudyHubWarmup = scheduleIdleWork(() => {
      loadStudyReviewHub();
      loadTusQuestionGeneratorView();
    }, 420);

    const cancelCasePanelWarmup = scheduleIdleWork(() => {
      loadInvestigationPanel();
      loadManagementSequencePanel();
      loadExamResults();
    }, 900);

    const cancelKomiteWarmup = scheduleIdleWork(() => {
      loadKomiteModeWorkspace();
    }, 1700);

    return () => {
      cancelStudyHubWarmup?.();
      cancelCasePanelWarmup?.();
      cancelKomiteWarmup?.();
    };
  }, [currentUser]);

  function clearTusQuestionTimer() {
    latestTusQuestionRequestId.current += 1;
    if (tusQuestionAbortController.current) {
      tusQuestionAbortController.current.abort();
      tusQuestionAbortController.current = null;
    }
    if (tusQuestionTimer.current) {
      window.clearTimeout(tusQuestionTimer.current);
      tusQuestionTimer.current = null;
    }
  }

  const demoCases = useMemo(() => currentUser ? resolveDemoCases() : [], [currentUser?.id]);
  const accessibleCases = useMemo(() => (isDemoUser ? demoCases : cases), [isDemoUser, demoCases]);
  const accessibleCaseIndex = useMemo(() => buildAccessibleCaseIndex(accessibleCases), [accessibleCases]);
  const accessibleCaseIds = accessibleCaseIndex.ids;
  const solvedCaseMap = useMemo(() => buildSolvedCaseMap(solvedCaseIds, examHistory), [solvedCaseIds, examHistory]);
  const solvedCaseIdSet = useMemo(() => new Set(Object.keys(solvedCaseMap)), [solvedCaseMap]);
  const visibleBranches = useMemo(() => {
    if (!isDemoUser) return branches;
    const branchIds = new Set(accessibleCases.map((clinicalCase) => clinicalCase.branchId));
    return branches.filter((branch) => branchIds.has(branch.id));
  }, [accessibleCases, isDemoUser]);

  const selectedBranch = useMemo(
    () => (selectedBranchId ? resolveBranchById(selectedBranchId) : null),
    [selectedBranchId],
  );

  const rawBranchCases = useMemo(
    () => (selectedBranchId ? accessibleCaseIndex.byBranchId.get(selectedBranchId) ?? [] : []),
    [selectedBranchId, accessibleCaseIndex],
  );

  const branchCases = useMemo(
    () => sortCasesBySolvedStatus(rawBranchCases, solvedCaseIdSet),
    [rawBranchCases, solvedCaseIdSet],
  );

  const branchDifficultyCounts = useMemo(
    () => buildDifficultyCountsForCases(urgentOnly ? branchCases.filter(item => matchesBranchDifficulty(item, 'Acil')) : branchCases),
    [branchCases, urgentOnly],
  );

  const filteredBranchCases = useMemo(
    () => branchCases.filter((clinicalCase) => matchesBranchDifficulty(clinicalCase, branchDifficultyFilter) && (!urgentOnly || matchesBranchDifficulty(clinicalCase, 'Acil'))),
    [branchCases, branchDifficultyFilter, urgentOnly],
  );
  useEffect(() => {
    if (urgentOnly && !branchDifficultyCounts.Acil) setUrgentOnly(false);
    if (branchDifficultyFilter !== 'all' && !branchDifficultyCounts[branchDifficultyFilter]) setBranchDifficultyFilter('all');
  }, [urgentOnly, branchDifficultyFilter, branchDifficultyCounts]);

  const activeBranchCasePool = filteredBranchCases;

  const deferredBottomCaseSearchQuery = useDeferredValue(bottomCaseSearchQuery);

  const searchedBranchCasePool = useMemo(
    () => filterCasesBySearch(activeBranchCasePool, deferredBottomCaseSearchQuery),
    [activeBranchCasePool, deferredBottomCaseSearchQuery],
  );

  const hasBottomCaseSearch = Boolean(normalizeSearchText(deferredBottomCaseSearchQuery));

  const selectedCase = useMemo(() => {
    if (examState?.active) {
      const examCaseId = examState.caseIds[examState.currentIndex];
      if (!accessibleCaseIds.has(examCaseId)) return accessibleCases[0] ?? null;
      return accessibleCaseIndex.byId.get(examCaseId) ?? accessibleCases[0] ?? null;
    }
    if (!selectedCaseId) return activeBranchCasePool[0] ?? null;
    if (!accessibleCaseIds.has(selectedCaseId)) return activeBranchCasePool[0] ?? null;
    const candidate = accessibleCaseIndex.byId.get(selectedCaseId);
    if (candidate && activeBranchCasePool.some((clinicalCase) => clinicalCase.id === candidate.id)) return candidate;
    return activeBranchCasePool[0] ?? null;
  }, [selectedCaseId, activeBranchCasePool, examState, accessibleCaseIds, accessibleCases, accessibleCaseIndex]);

  const persistCurrentUser = (patch) => {
    setCurrentUser((current) => {
      if (!current?.id) return current;
      const users = loadUsers();
      const userIndex = users.findIndex((user) => user.id === current.id);
      if (userIndex < 0) return current;
      const nextUser = sanitizeUser({ ...users[userIndex], ...patch });
      const nextUsers = [...users];
      nextUsers[userIndex] = nextUser;
      localBackend.writeDeferred(USERS_STORAGE_KEY, nextUsers);
      return nextUser;
    });
  };

  useEffect(() => {
    if (!currentUser?.id) return;
    persistCurrentUser({ stats: sessionStats });
  }, [sessionStats, currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;
    persistCurrentUser({ examHistory });
  }, [examHistory, currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;
    persistCurrentUser({ wrongAnswers });
  }, [wrongAnswers, currentUser?.id]);

  useEffect(() => {
    localBackend.writeDeferred(SOLVED_CASES_STORAGE_KEY, solvedCaseIds);
    if (!currentUser?.id) return;
    persistCurrentUser({ solvedCaseIds });
  }, [solvedCaseIds, currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;
    persistCurrentUser({ progress });
  }, [progress, currentUser?.id]);

  // Sayfa yenilense de süren sınav kaybolmaz.
  useEffect(() => {
    if (currentUser?.id && examState?.active) localBackend.write(ACTIVE_EXAM_STORAGE_KEY, { userId: currentUser.id, exam: examState });
    else localBackend.remove(ACTIVE_EXAM_STORAGE_KEY);
  }, [examState, currentUser?.id]);

  useEffect(() => {
    localBackend.writeDeferred(TUS_PRACTICE_STATS_STORAGE_KEY, tusPracticeStats);
  }, [tusPracticeStats]);

  useEffect(() => {
    localBackend.writeDeferred(TUS_BRANCH_FILTER_STORAGE_KEY, tusBranchFilter);
  }, [tusBranchFilter]);

  useEffect(() => {
    localBackend.writeDeferred(TUS_DIFFICULTY_STORAGE_KEY, tusDifficulty);
  }, [tusDifficulty]);

  useEffect(() => {
    localBackend.writeDeferred(PRODUCT_MODE_STORAGE_KEY, productMode);
  }, [productMode]);

  const handleRegister = async ({ name, email, password, confirmPassword }) => {
    const normalizedEmail = normalizeEmail(email);
    const displayName = String(name || '').trim();
    if (!displayName) return { ok: false, message: 'Ad soyad alanı boş olamaz.' };
    if (!normalizedEmail || !normalizedEmail.includes('@')) return { ok: false, message: 'Geçerli bir e-posta yazmalısın.' };
    if (String(password || '').length < 8) return { ok: false, message: 'Şifre en az 8 karakter olmalı.' };
    if (password !== confirmPassword) return { ok: false, message: 'Şifreler eşleşmiyor.' };

    const users = loadUsers();
    if (users.some((user) => normalizeEmail(user.email) === normalizedEmail)) {
      return { ok: false, message: 'Bu e-posta ile kayıtlı bir hesap zaten var.' };
    }

    const newUser = sanitizeUser({
      id: buildUserId(normalizedEmail),
      name: displayName,
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      createdAt: Date.now(),
      stats: defaultStats,
      examHistory: [],
      wrongAnswers: [],
    });

    saveUsers([...users, newUser]);
    localBackend.write(CURRENT_USER_STORAGE_KEY, newUser.id);
    setCurrentUser(newUser);
    setSavedCaseIds([]);
    setSidePage(null);
    setSessionStats(newUser.stats);
    setExamHistory([]);
    setWrongAnswers([]);
    setSolvedCaseIds([]);
    setProgress(emptyProgress);
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setWrongAnswersPageOpen(false);
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setExamState(null);
    setMode('study');
    return { ok: true, message: 'Kayıt oluşturuldu.' };
  };

  const handleLogin = async ({ email, password, rememberMe = true }) => {
    const normalizedEmail = normalizeEmail(email);
    const users = loadUsers();
    let user = sanitizeUser(users.find((item) => normalizeEmail(item.email) === normalizedEmail));
    const failure = { ok: false, message: 'E-posta veya şifre hatalı.' };
    if (!user || isDemoAccount(user)) return failure;

    if (user.passwordHash) {
      if (!(await verifyPassword(password, user.passwordHash))) return failure;
    } else {
      // Eski hesaplarda düz metin duran şifre ilk girişte özetine çevrilir.
      if (!user.password || user.password !== password) return failure;
      const { password: _legacy, ...rest } = user;
      user = { ...rest, passwordHash: await hashPassword(password) };
      saveUsers(users.map((item) => (item.id === user.id ? user : item)));
    }

    activateUserSession(user, rememberMe);
    return { ok: true, message: 'Giriş başarılı.' };
  };

  const activateUserSession = (user, remember = true) => {
    if (remember) localBackend.write(CURRENT_USER_STORAGE_KEY, user.id);
    else localBackend.remove(CURRENT_USER_STORAGE_KEY);
    setCurrentUser(user);
    if (user.prefs) setPrefs(normalizePrefs(user.prefs));
    setSavedCaseIds(user.savedCaseIds ?? []);
    setSidePage(null);
    setProgress(normalizeProgress(user.progress));
    setSessionStats(user.stats ?? defaultStats);
    setExamHistory(user.examHistory ?? []);
    setWrongAnswers(user.wrongAnswers ?? []);
    setSolvedCaseIds(user.solvedCaseIds ?? []);
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setExamState(null);
    setMode('study');
  };

  const handleGoogleLogin = async () => {
    if (!isGoogleAuthConfigured()) {
      return {
        ok: false,
        message: 'Google girişi hazır değil. Vercel Environment Variables içine Firebase bilgilerini eklemelisin.',
      };
    }

    const result = await signInWithGoogle();
    if (!result.ok) return result;
    await prepareCases();

    const profile = result.profile;
    const normalizedEmail = normalizeEmail(profile.email);
    const users = loadUsers();
    const existingIndex = users.findIndex((item) => normalizeEmail(item.email) === normalizedEmail);
    const baseUser = existingIndex >= 0 ? sanitizeUser(users[existingIndex]) : null;

    const googleUser = sanitizeUser({
      ...(baseUser ?? {}),
      id: baseUser?.id ?? buildUserId(normalizedEmail),
      name: profile.name || baseUser?.name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      provider: 'google',
      googleUid: profile.googleUid,
      photoURL: profile.photoURL,
      createdAt: baseUser?.createdAt ?? Date.now(),
      lastLoginAt: Date.now(),
      stats: baseUser?.stats ?? defaultStats,
      examHistory: baseUser?.examHistory ?? [],
      wrongAnswers: baseUser?.wrongAnswers ?? [],
    });

    const nextUsers = existingIndex >= 0 ? [...users] : [...users, googleUser];
    if (existingIndex >= 0) nextUsers[existingIndex] = googleUser;
    saveUsers(nextUsers);
    activateUserSession(googleUser);
    return { ok: true, message: 'Google ile giriş başarılı.' };
  };

  const handleDemoStart = (timed = false) => {
    setSidePage(null);
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setExamBuilderOpen(false);
    setSearchOpen(false);
    setToolsTab(null);
    setWrongAnswersPageOpen(false);
    setProductMode('tus');
    const demoEmail = 'demo@klinikiq.pro';
    const users = loadUsers();
    const existingIndex = users.findIndex((item) => normalizeEmail(item.email) === demoEmail);
    const baseUser = existingIndex >= 0 ? sanitizeUser(users[existingIndex]) : null;

    const demoUser = sanitizeUser({
      ...(baseUser ?? {}),
      id: baseUser?.id ?? buildUserId(demoEmail),
      name: baseUser?.name ?? 'Demo Kullanıcı',
      email: demoEmail,
      provider: 'demo',
      isDemo: true,
      createdAt: baseUser?.createdAt ?? Date.now(),
      lastLoginAt: Date.now(),
      stats: baseUser?.stats ?? defaultStats,
      examHistory: baseUser?.examHistory ?? [],
      wrongAnswers: baseUser?.wrongAnswers ?? [],
      solvedCaseIds: baseUser?.solvedCaseIds ?? [],
      savedCaseIds: baseUser?.savedCaseIds ?? [],
      progress: baseUser?.progress ?? emptyProgress,
      prefs: baseUser?.prefs ?? prefs,
    });
    delete demoUser.password;

    const nextUsers = existingIndex >= 0 ? [...users] : [...users, demoUser];
    if (existingIndex >= 0) nextUsers[existingIndex] = demoUser;
    saveUsers(nextUsers);
    activateUserSession(demoUser);
    closePearlStudy();

    if (timed === 'cards') {
      setExamState(null);
      setMode('study');
      openPearlStudy({ filter: 'featured' });
      return { ok: true };
    }
    const demoPool = resolveDemoCases();
    if (!demoPool.length) return { ok: false, message: 'Demo vakaları yüklenemedi.' };
    setClockTick(Date.now());
    setMode('exam');
    setIsCaseSidebarOpen(true);
    setExamState({
      active: true,
      title: DEMO_EXAM_TITLE,
      caseIds: demoPool.map((item) => item.id),
      currentIndex: 0,
      answers: {},
      durationSeconds: timed ? demoPool.length * 90 : 0,
      untimed: !timed,
      startedAt: Date.now(),
      instantFeedback: true,
    });
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setTusPracticeState(defaultTusPracticeState);
    scrollToTopSmart({ smooth: false });

    return { ok: true, message: `${demoPool.length} vakalık demo başlatıldı.` };
  };

  const handleLogout = () => {
    setLeaveExam(false);
    localBackend.remove(CURRENT_USER_STORAGE_KEY);
    localBackend.remove(ACTIVE_EXAM_STORAGE_KEY);
    setCurrentUser(null);
    setExitHint(false);
    setSavedCaseIds([]);
    setSidePage(null);
    setProgress(emptyProgress);
    setToolsTab(null);
    setExamBuilderOpen(false);
    setSessionStats(defaultStats);
    setExamHistory([]);
    setWrongAnswers([]);
    setSolvedCaseIds([]);
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setExamState(null);
    setMode('study');
  };

  const handleSaveProfile = ({ name, profile }) => persistCurrentUser({ name, profile: normalizeProfile(profile) });

  const handleChangePassword = async ({ current, next }) => {
    if (String(next).length < 8) return { ok: false, message: 'Yeni şifre en az 8 karakter olmalı.' };
    if (!(await verifyPassword(current, currentUser.passwordHash))) return { ok: false, message: 'Şimdiki şifre hatalı.' };
    persistCurrentUser({ passwordHash: await hashPassword(next) });
    return { ok: true, message: 'Şifren değişti.' };
  };

  const applyStudyData = (data) => {
    setSessionStats({ ...defaultStats, ...(data.stats || {}) });
    setExamHistory(data.examHistory || []);
    setWrongAnswers(data.wrongAnswers || []);
    setSolvedCaseIds(data.solvedCaseIds || []);
    setSavedCaseIds(data.savedCaseIds || []);
    setProgress(normalizeProgress(data.progress));
  };

  const handleExportBackup = () => {
    localBackend.flushDeferredWrites();
    const notes = Object.fromEntries(cases.map((item) => [item.id, localBackend.readNote(item.id)]).filter(([, text]) => text));
    return JSON.stringify({
      app: 'KlinikIQ', version: 1, savedAt: new Date().toISOString(), name: currentUser.name, profile: currentUser.profile, prefs,
      stats: sessionStats, examHistory, wrongAnswers, solvedCaseIds, savedCaseIds, progress, notes, notebook: localBackend.read('klinikiq-notebook-v1', ''), cards: loadPearlState(),
    });
  };

  const handleImportBackup = (raw) => {
    let data;
    try { data = JSON.parse(raw); } catch { data = null; }
    if (data?.app !== 'KlinikIQ' || data.version !== 1) return { ok: false, message: 'Bu metin bir KlinikIQ yedeği değil. Yedeğin tamamını yapıştırdığından emin ol.' };
    const clean = sanitizeUser(data);
    applyStudyData({ ...clean, examHistory: clean.examHistory.filter((exam) => Array.isArray(exam?.review)) });
    setPrefs(normalizePrefs(data.prefs));
    persistCurrentUser({ profile: clean.profile, ...(typeof data.name === 'string' && data.name.trim() ? { name: data.name.trim().slice(0, 80) } : {}) });
    Object.entries(data.notes || {}).forEach(([caseId, text]) => { if (getCaseById(caseId) && typeof text === 'string') localBackend.writeNote(caseId, text); });
    if (typeof data.notebook === 'string') localBackend.write('klinikiq-notebook-v1', data.notebook);
    if (data.cards) savePearlState(normalizePearlState(data.cards));
    return { ok: true, message: 'Yedek geri yüklendi.' };
  };

  const handleResetProgress = () => applyStudyData({});

  const handleDeleteAccount = () => {
    const removedId = currentUser.id;
    handleLogout();
    localBackend.flushDeferredWrites();
    const others = loadUsers().filter((user) => user.id !== removedId);
    saveUsers(others);
    // Notlar ve kartlar cihaza kayıtlıdır; başka hesap kalmadıysa onlar da silinir.
    if (!others.some((user) => !isDemoAccount(user))) {
      cases.forEach((item) => localBackend.remove(`notes:${item.id}`));
      localBackend.remove('klinikiq-notebook-v1');
      savePearlState(normalizePearlState({}));
    }
  };

  const addWrongAnswer = useCallback((clinicalCase, selected) => {
    if (!clinicalCase?.id) return;
    const isGeneratedTusQuestion = clinicalCase.branchId === 'tus-spot-olgular';
    const branch = isGeneratedTusQuestion ? null : resolveBranchById(clinicalCase.branchId);
    const questionSnapshot = isGeneratedTusQuestion ? toPlainStoredQuestion(clinicalCase) : null;
    const item = {
      caseId: clinicalCase.id,
      title: isGeneratedTusQuestion ? buildGeneratedWrongTitle(clinicalCase) : (clinicalCase.title || compactText(clinicalCase.question, 90)),
      branchId: clinicalCase.branchId,
      branchName: isGeneratedTusQuestion
        ? `${clinicalCase.relatedBranch || clinicalCase.branchName || 'TUS'} · soru kaydı`
        : branch?.name ?? 'Klinik branş',
      sourceType: isGeneratedTusQuestion ? LEGACY_TUS_GENERATOR_WRONG_SOURCE : 'embedded-case',
      selected,
      correctAnswer: clinicalCase.diagnosis?.correct,
      difficulty: clinicalCase.difficulty,
      lastWrongAt: Date.now(),
      ...(isGeneratedTusQuestion ? {
        questionSnapshot,
        questionPreview: buildGeneratedWrongQuestionPreview(clinicalCase),
        optionCount: Array.isArray(clinicalCase.diagnosis?.options) ? clinicalCase.diagnosis.options.length : 0,
        feedbackPreserved: Boolean(clinicalCase.diagnosis?.answerFeedback || clinicalCase.answerFeedback || clinicalCase.diagnosis?.explanation),
      } : {}),
    };

    setWrongAnswers((current) => {
      const existing = current.find((entry) => entry.caseId === clinicalCase.id);
      if (existing) {
        return [
          { ...existing, ...item, attempts: (existing.attempts || 1) + 1 },
          ...current.filter((entry) => entry.caseId !== clinicalCase.id),
        ];
      }
      return [{ ...item, attempts: 1, createdAt: Date.now() }, ...current].slice(0, 80);
    });
  }, []);

  const removeWrongAnswer = (caseIdOrEntry) => {
    const caseId = typeof caseIdOrEntry === 'object' ? caseIdOrEntry?.caseId : caseIdOrEntry;
    setWrongAnswers((current) => current.filter((entry) => entry.caseId !== caseId));
  };

  const clearWrongAnswers = () => setWrongAnswers([]);

  const openWrongCase = (caseIdOrEntry) => {
    const wrongAnswerEntry = typeof caseIdOrEntry === 'object'
      ? caseIdOrEntry
      : wrongAnswers.find((entry) => entry.caseId === caseIdOrEntry);

    setWrongAnswersPageOpen(false);
    setSidePage(null);

    const isEmbeddedCase = Boolean(getCaseById(wrongAnswerEntry?.caseId));
    if (!isEmbeddedCase && isLegacyGeneratedWrongAnswerEntry(wrongAnswerEntry)) {
      const restoredQuestion = wrongAnswerEntry?.questionSnapshot;
      if (!restoredQuestion?.diagnosis?.options?.length || !restoredQuestion?.diagnosis?.correct) return;
      clearTusQuestionTimer();
      closePearlStudy();
      setMode('study');
      setExamState(null);
      setSelectedBranchId(null);
      setSelectedCaseId(null);
      setIsCaseSidebarOpen(true);
      setTusPracticeState({
        active: true,
        question: { ...restoredQuestion, id: restoredQuestion.id || wrongAnswerEntry.caseId },
        loading: false,
        error: null,
        inactiveMessage: '',
      });
      scrollToTopSmart({ smooth: false });
      return;
    }

    const caseId = typeof caseIdOrEntry === 'object' ? caseIdOrEntry?.caseId : caseIdOrEntry;
    const clinicalCase = getCaseById(caseId);
    if (!clinicalCase || !accessibleCaseIds.has(clinicalCase.id)) return;
    clearTusQuestionTimer();
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setWrongAnswersPageOpen(false);
    setMode('study');
    setExamState(null);
    setProductMode('tus');
    setExamBuilderOpen(false);
    setToolsTab(null);
    setUrgentOnly(false);
    setBranchDifficultyFilter('all');
    setSelectedBranchId(clinicalCase.branchId);
    setSelectedCaseId(clinicalCase.id);
    setIsCaseSidebarOpen(true);
    scrollToTopSmart({ smooth: false });
  };

  useEffect(() => {
    if (currentUser?.id) return;
    localBackend.writeDeferred(STATS_STORAGE_KEY, sessionStats);
  }, [sessionStats, currentUser?.id]);

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(query.matches);
    query?.addEventListener('change', update);
    return () => query?.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    Object.assign(document.documentElement.dataset, { theme, color: prefs.color, size: prefs.size, reading: prefs.reading });
  }, [theme, prefs.color, prefs.size, prefs.reading]);

  useEffect(() => {
    saveDevicePrefs(prefs);
    if (currentUser?.id) persistCurrentUser({ prefs });
  }, [prefs, currentUser?.id]);

  useEffect(() => {
    if (currentUser?.id) persistCurrentUser({ savedCaseIds });
  }, [savedCaseIds, currentUser?.id]);

  const updatePrefs = useCallback((patch) => setPrefs((current) => normalizePrefs({ ...current, ...patch })), []);
  const toggleTheme = () => updatePrefs({ mode: theme === 'dark' ? 'light' : 'dark' });
  const toggleSaved = useCallback((caseId) => setSavedCaseIds((current) => (current.includes(caseId) ? current.filter((id) => id !== caseId) : [caseId, ...current])), []);

  useEffect(() => {
    if (!currentUser || examState?.active) return undefined;
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentUser, examState?.active]);

  useEffect(() => {
    if (currentUser?.id) return;
    localBackend.writeDeferred(EXAM_HISTORY_STORAGE_KEY, examHistory);
  }, [examHistory, currentUser?.id]);

  useEffect(() => {
    setBottomCaseSearchQuery('');
  }, [selectedBranchId]);

  useEffect(() => {
    if (!selectedBranchId) return;
    if (!visibleBranches.some((branch) => branch.id === selectedBranchId)) {
      setSelectedBranchId(null);
      setSelectedCaseId(null);
      return;
    }
    if (!activeBranchCasePool.some((clinicalCase) => clinicalCase.id === selectedCaseId)) {
      setSelectedCaseId(activeBranchCasePool[0]?.id ?? null);
    }
  }, [selectedBranchId, activeBranchCasePool, selectedCaseId, visibleBranches]);

  useEffect(() => {
    if (!examState?.active || examState.untimed) return undefined;
    const interval = window.setInterval(() => setClockTick(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [examState?.active, examState?.untimed]);

  useEffect(() => () => {
    branchRouteTimers.current.forEach((timerId) => window.clearTimeout(timerId));
    if (tusQuestionTimer.current) window.clearTimeout(tusQuestionTimer.current);
  }, []);

  const remainingSeconds = useMemo(() => {
    if (!examState?.active) return 0;
    const elapsed = Math.floor((clockTick - examState.startedAt) / 1000);
    return Math.max(0, examState.durationSeconds - elapsed);
  }, [examState, clockTick]);

  const leaderboardEntries = useMemo(() => {
    const entries = [];
    if (sessionStats.attempts) {
      entries.push({
        label: 'Toplam puan',
        subtext: `${sessionStats.attempts} olgu · %${Math.round(sessionStats.accuracy)} doğruluk`,
        value: sessionStats.score,
      });
    }

    if (sessionStats.bestStreak) {
      entries.push({
        label: 'En iyi seri',
        subtext: 'Art arda doğru yanıt',
        value: sessionStats.bestStreak,
      });
    }

    if (examHistory.length) {
      const bestExam = [...examHistory].sort((a, b) => b.score - a.score)[0];
      entries.push({
        label: 'En iyi blok sınav',
        subtext: `${bestExam.correct}/${bestExam.total} doğru · %${bestExam.accuracy}`,
        value: bestExam.score,
      });
    }

    return entries.slice(0, 3);
  }, [examHistory, sessionStats]);

  const visibleWrongAnswers = useMemo(() => (
    isDemoUser
      ? wrongAnswers.filter((entry) => isLegacyGeneratedWrongAnswerEntry(entry) || accessibleCaseIds.has(entry.caseId))
      : wrongAnswers
  ), [wrongAnswers, isDemoUser, accessibleCaseIds]);

  // clockTick yalnız sınavda ilerler; tekrar listesi ilerleme değişince yeniden hesaplanır.
  const dueIds = useMemo(() => new Set(dueCaseIds(progress).filter((caseId) => accessibleCaseIds.has(caseId))), [progress, accessibleCaseIds, toolsTab, examBuilderOpen]);
  const dueCount = dueIds.size;
  // Açıklamalar sonda gösterilecekse üst çubuktaki sayılar da yanıtı ele vermesin.
  const hideLiveScore = Boolean(examState?.active && !examState.instantFeedback);
  const wrongCaseIds = useMemo(() => new Set(visibleWrongAnswers.map((entry) => entry.caseId).filter((caseId) => accessibleCaseIds.has(caseId))), [visibleWrongAnswers, accessibleCaseIds]);

  const tusQuestionBranches = useMemo(() => STATIC_TUS_BRANCH_OPTIONS, []);

  const activeExamCaseMeta = useMemo(() => (examState?.active ? {
    active: true,
    title: examState.title,
    currentIndex: examState.currentIndex,
    total: examState.caseIds.length,
    answers: examState.answers,
  } : null), [examState?.active, examState?.title, examState?.currentIndex, examState?.caseIds, examState?.answers]);

  const noopRandomCase = useCallback(() => {}, []);
  const handleToggleTutorMode = useCallback(() => setTutorMode((current) => !current), []);

  const closePearlStudy = useCallback(() => {
    setPearlStudyState({ active: false, filter: 'all', branchFilter: 'all', catalogId: '' });
  }, []);

  const openPearlStudy = useCallback(({ filter = 'all', branchFilter = 'all', catalogId = '' } = {}) => {
    setProductMode('tus');
    setExamBuilderOpen(false);
    clearTusQuestionTimer();
    setExamState(null);
    setTusPracticeState(defaultTusPracticeState);
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setWrongAnswersPageOpen(false);
    setMode('study');
    setPearlStudyState({ active: true, filter, branchFilter, catalogId });
    scrollToTopSmart({ smooth: false });
  }, []);

  const clearBranchRouteTimers = useCallback(() => {
    branchRouteTimers.current.forEach((timerId) => window.clearTimeout(timerId));
    branchRouteTimers.current = [];
  }, []);

  const handleSelectBranch = useCallback((branchId) => {
    clearTusQuestionTimer();
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setWrongAnswersPageOpen(false);
    if (isDemoUser && !visibleBranches.some((branch) => branch.id === branchId)) return;
    const rawBranchPool = accessibleCaseIndex.byBranchId.get(branchId) ?? [];
    const branchPool = sortCasesBySolvedStatus(rawBranchPool, solvedCaseIdSet);
    if (!branchPool.length) return;

    setSidePage(null);
    setProductMode('tus');
    setExamBuilderOpen(false);
    setExamState(null);
    clearBranchRouteTimers();
    setBranchRouteTransition(null);
    setUrgentOnly(false);
    setBranchDifficultyFilter('all');
    setSelectedBranchId(branchId);
    setSelectedCaseId(branchPool[0]?.id ?? null);
    setIsCaseSidebarOpen(true);
    scrollToTopSmart({ smooth: false });
  }, [accessibleCaseIndex, clearBranchRouteTimers, closePearlStudy, isDemoUser, solvedCaseIdSet, visibleBranches]);

  const handleSelectCase = useCallback((caseId) => {
    if (!accessibleCaseIds.has(caseId)) return;
    setSelectedCaseId(caseId);
    scrollToTopSmart({ smooth: false });
  }, [accessibleCaseIds]);

  const handleRandomCase = useCallback(() => {
    if (!activeBranchCasePool.length) return;
    const unsolvedPool = activeBranchCasePool.filter((clinicalCase) => !solvedCaseIdSet.has(clinicalCase.id));
    const preferredPool = unsolvedPool.length ? unsolvedPool : activeBranchCasePool;
    const nextCase = pickRandom(preferredPool, selectedCaseId) ?? preferredPool[0];
    setSelectedCaseId(nextCase.id);
    scrollToTopSmart({ smooth: false });
  }, [activeBranchCasePool, selectedCaseId, solvedCaseIdSet]);


  const handleBranchDifficultyFilterChange = useCallback((nextFilter) => {
    if (nextFilter !== 'all') {
      const nextCount = branchDifficultyCounts[nextFilter] || 0;
      if (nextCount < 1) return;
    }
    const normalizedFilter = nextFilter === 'all' ? 'all' : nextFilter;
    setBranchDifficultyFilter((current) => current === normalizedFilter ? 'all' : normalizedFilter);
    scrollToTopSmart({ smooth: false });
  }, [branchDifficultyCounts]);

  const markCaseSolved = useCallback((caseId) => {
    if (!caseId) return;
    setSolvedCaseIds((current) => {
      const alreadySolved = current.some((entry) => getSolvedEntryCaseId(entry) === caseId);
      return alreadySolved ? current : [...current, { id: caseId, solved: true, solvedAt: Date.now() }];
    });
  }, []);

  // Aşamalı vakanın sonraki soruları: günlük hedefe sayılır, yanlış yanıt vakayı tekrar planına alır.
  const caseDrawerRef = useRef(null);
  const startAdaptiveExam = () => startBlockExam(buildAdaptiveExam({ cases: accessibleCases, branches: visibleBranches, progress, dueIds, wrongIds: wrongCaseIds, solvedIds: solvedCaseIdSet, count: 10 }), 'Bana göre sınav', { count: 10, secondsPerQuestion: 90, instantFeedback: prefs.examInstant ?? false });
  const handleStepAnswer = useCallback(({ clinicalCase, isCorrect }) => {
    setProgress((current) => recordAnswer(current, { caseId: clinicalCase.id, branchId: clinicalCase.branchId, isCorrect }));
  }, []);

  const handleSubmitAnswer = useCallback(({ clinicalCase, selected, isCorrect }) => {
    const existingExamAnswer = examState?.active ? examState.answers?.[clinicalCase.id] : null;
    if (existingExamAnswer) return existingExamAnswer.attemptResult;

    const scored = scoreAttempt(clinicalCase.difficulty, isCorrect, sessionStats.streak);

    startTransition(() => {
      markCaseSolved(clinicalCase.id);
      setProgress((current) => recordAnswer(current, { caseId: clinicalCase.id, branchId: clinicalCase.branchId, isCorrect }));

      if (!isCorrect) {
        addWrongAnswer(clinicalCase, selected);
      }

      setSessionStats((current) => {
        const attempts = current.attempts + 1;
        const correct = current.correct + (isCorrect ? 1 : 0);
        const score = current.score + scored.earnedPoints;
        const streak = scored.nextStreak;
        const bestStreak = Math.max(current.bestStreak, streak);
        const accuracy = calculateAccuracy(correct, attempts);
        const trend = [
          ...(Array.isArray(current.trend) ? current.trend : []),
          {
            attempts,
            correct,
            score,
            streak,
            bestStreak,
            accuracy,
            earnedPoints: scored.earnedPoints,
            isCorrect,
            timestamp: Date.now(),
          },
        ].slice(-12);

        return {
          attempts,
          correct,
          score,
          streak,
          bestStreak,
          accuracy,
          trend,
        };
      });

      if (examState?.active) {
        setExamState((current) => ({
          ...current,
          answers: {
            ...current.answers,
            [clinicalCase.id]: {
              caseId: clinicalCase.id,
              selected,
              isCorrect,
              attemptResult: scored,
            },
          },
        }));
      }
    });

    return scored;
  }, [addWrongAnswer, examState, markCaseSolved, sessionStats.streak]);


  const handleStartTusGeneratorModule = useCallback(() => {
    setProductMode('tus');
    setExamBuilderOpen(false);
    clearTusQuestionTimer();
    latestTusQuestionRequestId.current += 1;
    setMode('study');
    setExamState(null);
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setIsCaseSidebarOpen(true);
    closePearlStudy();
    setWrongAnswersPageOpen(false);
    setTusPracticeState({
      ...defaultTusPracticeState,
      active: true,
    });
    scrollToTopSmart({ smooth: false });
  }, [closePearlStudy]);

  const handleGenerateTusQuestion = useCallback(async () => {
    if (tusPracticeState.loading) return;

    clearTusQuestionTimer();
    const requestId = latestTusQuestionRequestId.current + 1;
    latestTusQuestionRequestId.current = requestId;
    const controller = new AbortController();
    tusQuestionAbortController.current = controller;

    setTusPracticeState({
      active: true,
      question: null,
      loading: true,
      error: null,
      inactiveMessage: '',
    });

    try {
      const question = await generateTusQuestion({
        branch: tusBranchFilter,
        difficulty: tusDifficulty,
        signal: controller.signal,
      });
      if (latestTusQuestionRequestId.current !== requestId) return;
      setTusPracticeState({
        active: true,
        question,
        loading: false,
        error: null,
        inactiveMessage: '',
      });
    } catch (error) {
      if (controller.signal.aborted || latestTusQuestionRequestId.current !== requestId) return;
      console.error('[tus-generator]', error);
      setTusPracticeState({
        active: true,
        question: null,
        loading: false,
        error: TUS_GENERATION_ERROR_MESSAGE,
        inactiveMessage: '',
      });
    } finally {
      if (latestTusQuestionRequestId.current === requestId) {
        tusQuestionAbortController.current = null;
      }
    }
  }, [tusBranchFilter, tusDifficulty, tusPracticeState.loading]);

  const handleTusBranchFilterChange = useCallback((nextFilter) => {
    setTusBranchFilter(nextFilter);
    localBackend.write(TUS_BRANCH_FILTER_STORAGE_KEY, nextFilter);
    clearTusQuestionTimer();
    latestTusQuestionRequestId.current += 1;
    setTusPracticeState((current) => ({
      ...current,
      active: true,
      question: null,
      loading: false,
      error: null,
      inactiveMessage: '',
    }));
  }, []);


  const handleTusDifficultyChange = useCallback((nextDifficulty) => {
    const normalizedDifficulty = ['Kolay', 'Orta', 'Zor'].includes(nextDifficulty) ? nextDifficulty : 'Orta';
    setTusDifficulty(normalizedDifficulty);
    localBackend.write(TUS_DIFFICULTY_STORAGE_KEY, normalizedDifficulty);
    clearTusQuestionTimer();
    latestTusQuestionRequestId.current += 1;
    setTusPracticeState((current) => ({
      ...current,
      active: true,
      question: null,
      loading: false,
      error: null,
      inactiveMessage: '',
    }));
  }, []);

  const handleSubmitTusGeneratorAnswer = useCallback(({ clinicalCase, selected, isCorrect }) => {
    const scored = scoreAttempt(clinicalCase.difficulty, isCorrect, tusPracticeStats.streak);
    const earnedPoints = isCorrect ? 5 : 0;

    if (!isCorrect) {
      addWrongAnswer(clinicalCase, selected);
    }

    setTusPracticeStats((current) => {
      const attempts = current.attempts + 1;
      const correct = current.correct + (isCorrect ? 1 : 0);
      const streak = isCorrect ? current.streak + 1 : 0;
      const bestStreak = Math.max(current.bestStreak || 0, streak);
      return {
        attempts,
        correct,
        streak,
        bestStreak,
        score: current.score + earnedPoints,
      };
    });

    return { ...scored, earnedPoints, nextStreak: isCorrect ? tusPracticeStats.streak + 1 : 0 };
  }, [addWrongAnswer, tusPracticeStats.streak]);

  function startBlockExam(sourceCases = accessibleCases, title = isDemoUser ? DEMO_EXAM_TITLE : 'Genel klinik blok sınavı', { count = 10, secondsPerQuestion = 90, instantFeedback = false } = {}) {
    const safeSourceCases = (Array.isArray(sourceCases) ? sourceCases : accessibleCases)
      .filter((clinicalCase) => accessibleCaseIds.has(clinicalCase.id));
    const examSourceCases = safeSourceCases.length ? safeSourceCases : accessibleCases;
    const pool = buildTimedExamPool(examSourceCases, solvedCaseMap, count);
    if (!pool.length) return;
    clearTusQuestionTimer();
    setSidePage(null);
    setMode('exam');
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setIsCaseSidebarOpen(true);
    setExamState({
      active: true,
      title,
      caseIds: pool.map((item) => item.id),
      currentIndex: 0,
      answers: {},
      durationSeconds: pool.length * secondsPerQuestion,
      startedAt: Date.now(),
      instantFeedback,
    });
    setClockTick(Date.now());
    setExamBuilderOpen(false);
    setWrongAnswersPageOpen(false);
    setToolsTab(null);
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    scrollToTopSmart({ smooth: false });
  }

  const openExamBuilder = () => {
    if (isDemoUser) { handleDemoStart(false); return; }
    if (examState?.active) return;
    clearTusQuestionTimer();
    setProductMode('tus');
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setExamState(null);
    setWrongAnswersPageOpen(false);
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setMode('exam');
    setExamBuilderOpen(true);
    scrollToTopSmart({ smooth: false });
  };

  const closeTools = useCallback(() => setToolsTab(null), []);
  const goToExamCase = (index) => {
    setExamState((current) => (current?.active ? { ...current, currentIndex: Math.max(0, Math.min(index, current.caseIds.length - 1)) } : current));
    scrollToTopSmart({ smooth: false });
  };

  const goToNextExamCase = useCallback(() => {
    setExamState((current) => {
      if (!current) return current;
      const nextIndex = Math.min(current.currentIndex + 1, current.caseIds.length - 1);
      return { ...current, currentIndex: nextIndex };
    });
  }, []);

  const goToPreviousExamCase = useCallback(() => {
    setExamState((current) => {
      if (!current) return current;
      const nextIndex = Math.max(current.currentIndex - 1, 0);
      return { ...current, currentIndex: nextIndex };
    });
  }, []);

  const finalizeExam = useCallback(() => {
    const current = examState;
    if (!current?.active || finishedExamId.current === current.startedAt) return;
    finishedExamId.current = current.startedAt;

    const elapsed = Math.floor((Date.now() - current.startedAt) / 1000);
    const timeUsedSeconds = current.untimed ? elapsed : Math.min(current.durationSeconds, elapsed);
    const review = current.caseIds
      .filter((caseId) => accessibleCaseIds.has(caseId))
      .map((caseId) => {
        const item = accessibleCaseIndex.byId.get(caseId);
        if (!item) return null;
        const branch = resolveBranchById(item.branchId);
        const answer = current.answers[caseId];
        return {
          caseId,
          title: item.title || compactText(item.question, 110),
          branchId: item.branchId,
          branchName: branch?.name ?? 'Klinik branş',
          selected: answer?.selected ?? null,
          isCorrect: answer?.isCorrect ?? false,
          correctAnswer: item.diagnosis.correct,
          earnedPoints: answer?.attemptResult?.earnedPoints ?? 0,
        };
      })
      .filter(Boolean);

    const total = review.length;
    const correct = review.filter((item) => item.isCorrect).length;
    const score = review.reduce((sum, item) => sum + item.earnedPoints, 0);
    const accuracy = total ? Math.round((correct / total) * 100) : 0;

    const branchBreakdown = Object.values(review.reduce((accumulator, item) => {
      if (!accumulator[item.branchId]) {
        accumulator[item.branchId] = {
          branchId: item.branchId,
          branchName: item.branchName,
          total: 0,
          correct: 0,
        };
      }
      accumulator[item.branchId].total += 1;
      accumulator[item.branchId].correct += item.isCorrect ? 1 : 0;
      return accumulator;
    }, {})).map((item) => ({
      ...item,
      accuracy: item.total ? Math.round((item.correct / item.total) * 100) : 0,
    }));

    const result = {
      id: Date.now(),
      title: current.title,
      total,
      correct,
      score,
      accuracy,
      timeUsedSeconds,
      durationSeconds: current.durationSeconds,
      branchBreakdown,
      review,
    };

    setExamHistory((history) => [result, ...history].slice(0, 12));
    setExamState({ active: false, result });
  }, [accessibleCaseIds, accessibleCaseIndex, examState]);

  useEffect(() => {
    if (examState?.active && !examState.untimed && remainingSeconds === 0) {
      finalizeExam();
    }
  }, [examState?.active, remainingSeconds, finalizeExam]);

  const resetExamToHome = () => {
    setSidePage(null);
    setSearchOpen(false);
    setProductMode('tus');
    setExamBuilderOpen(false);
    clearTusQuestionTimer();
    setExamState(null);
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setWrongAnswersPageOpen(false);
    setMode('study');
    setSidePage(null);
    setSearchOpen(false);
    setToolsTab(null);
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setIsCaseSidebarOpen(true);
    scrollToTopSmart({ smooth: false });
  };

  const switchProductMode = (nextMode) => {
    if (nextMode === productMode) return;
    clearTusQuestionTimer();
    setExamBuilderOpen(false);
    setProductMode(nextMode);
    setTusPracticeState(defaultTusPracticeState);
    setExamState(null);
    closePearlStudy();
    setWrongAnswersPageOpen(false);
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setMode('study');
    scrollToTopSmart({ smooth: false });
  };

  const openReview = () => {
    if (examState?.active) return;
    clearTusQuestionTimer();
    setProductMode('tus');
    setExamBuilderOpen(false);
    setExamState(null);
    setTusPracticeState(defaultTusPracticeState);
    closePearlStudy();
    setMode('study');
    setSelectedBranchId(null);
    setSelectedCaseId(null);
    setWrongAnswersPageOpen(true);
    scrollToTopSmart({ smooth: false });
  };
  const openSidePage = (name, tab, item) => {
    if (examState?.active) return;
    openReview();
    setWrongAnswersPageOpen(false);
    setSidePage({ name, tab, item });
  };
  const leaveTo = (action) => () => { setSidePage(null); action(); };
  const startReview = () => startBlockExam(accessibleCases.filter((item) => dueIds.has(item.id)), 'Bugünün tekrarı', { count: 20, secondsPerQuestion: 120, instantFeedback: true });
  const navItems = [
    { id: 'home', label: 'Ana sayfa', icon: 'Home', onClick: leaveTo(resetExamToHome) },
    { id: 'exam', label: 'Sınav', icon: 'Stopwatch', onClick: leaveTo(openExamBuilder) },
    { id: 'review', label: 'Tekrar', icon: 'RotateCcw', badge: dueCount, onClick: leaveTo(openReview) },
    { id: 'cards', label: 'Kartlar', icon: 'LayeredCards', onClick: leaveTo(() => openPearlStudy({ filter: 'all', branchFilter: 'all' })) },
    { id: 'tools', label: 'Araçlar', icon: 'Calculator', extra: true, onClick: () => openSidePage('tools') },
    { id: 'generate', label: 'Soru üret', icon: 'Lightbulb', extra: true, onClick: leaveTo(handleStartTusGeneratorModule) },
    { id: 'komite', label: 'Komite', icon: 'BookOpen', extra: true, onClick: leaveTo(() => switchProductMode('komite')) },
  ];
  const openProfile = (tab = 'profile') => openSidePage('profile', tab);
  const examDays = daysUntil(currentUser?.profile?.examDate);
  const lastEntry = Object.entries(progress.cases).sort((a, b) => b[1].t - a[1].t)[0];
  const lastCase = lastEntry ? accessibleCaseIndex.byId.get(lastEntry[0]) : null;
  const activeTab = sidePage ? sidePage.name : productMode === 'komite' ? 'komite' : wrongAnswersPageOpen ? 'review' : pearlStudyState.active ? 'cards' : tusPracticeState.active ? 'generate' : examBuilderOpen || examState ? 'exam' : 'home';

  const resumeKey = 'klinikiq:resume:' + currentUser?.id;
  const readingCase = currentUser && activeTab === 'home' && selectedBranchId && selectedCase;
  useEffect(() => {
    if (readingCase) localBackend.write(resumeKey, selectedCase.id);
  }, [resumeKey, readingCase, selectedCase?.id]);
  const resumeCase = useMemo(() => accessibleCaseIndex.byId.get(localBackend.read(resumeKey, null)), [resumeKey, accessibleCaseIndex, selectedCaseId, activeTab]);
  const [exitHint, setExitHint] = useState(false);
  const storyOffsets = useRef(new Map());
  const examStart = examState?.active ? examState.startedAt : null;
  const shownIndex = examState?.currentIndex;
  useEffect(() => {
    storyOffsets.current.clear();
  }, [examStart]);
  useEffect(() => {
    if (!examStart) return;
    const locations = storyOffsets.current;
    const saved = locations.get(shownIndex);
    const record = () => locations.set(shownIndex, window.scrollY);
    const frame = requestAnimationFrame(() => {
      if (saved) window.scrollTo({ top: saved, behavior: 'instant' });
      window.addEventListener('scroll', record, { passive: true });
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', record);
    };
  }, [examStart, shownIndex]);
  useEffect(() => {
    if (!exitHint) return;
    const timer = setTimeout(() => setExitHint(false), 2100);
    return () => clearTimeout(timer);
  }, [exitHint]);
  const backExam = useRef(null);
  const [leaveExam, setLeaveExam] = useState(false);
  useEffect(() => {
    if (!examState?.active) setLeaveExam(false);
  }, [examState?.active]);
  useEffect(() => {
    if (leaveExam && examState?.active) { if (!backExam.current?.open) backExam.current?.showModal(); }
    else backExam.current?.close();
  }, [leaveExam, examState?.active]);
  useStudyNavigation({
    user: currentUser?.id, tab: activeTab, selectedBranchId, selectedCaseId, sidePage, productMode,
    wrongAnswersPageOpen, pearlStudyState, tusPracticeState, examBuilderOpen, examState,
    searchOpen, toolsTab, branchDifficultyFilter, urgentOnly, caseDrawerRef, onHome: resetExamToHome,
    leaveExam,
    onExitHint: () => setExitHint(true),
    onCancelLeave: () => setLeaveExam(false),
    onLeaveExam: () => setLeaveExam(true),
    restore: (route) => {
      setSearchOpen(route.searchOpen);
      setToolsTab(route.toolsTab);
      setSidePage(route.sidePage);
      setProductMode(route.productMode);
      setWrongAnswersPageOpen(route.wrongAnswersPageOpen);
      setPearlStudyState(route.pearlStudyState);
      setTusPracticeState(route.tusPracticeState);
      setExamBuilderOpen(route.examBuilderOpen);
      setExamState(route.examState);
      setMode(route.examState ? 'exam' : 'study');
      setBranchDifficultyFilter(route.branchDifficultyFilter);
      setUrgentOnly(route.urgentOnly);
      setSelectedBranchId(route.selectedBranchId);
      setSelectedCaseId(route.selectedCaseId);
    },
  });

  if (!currentUser) {
    return (
      <main className="app-shell" data-theme={theme}>
        <AuthPanel
          onLogin={async (...args) => { await prepareCases(); return handleLogin(...args); }}
          onRegister={async (...args) => { await prepareCases(); return handleRegister(...args); }}
          onGoogleLogin={handleGoogleLogin}
          onDemoStart={async (choice) => { await prepareCases(); return handleDemoStart(choice); }}
          demoCaseCount={DEMO_CASE_IDS.length}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </main>
    );
  }

  return (
    <main className="app-shell" data-theme={theme}>
      <Suspense fallback={null}><GlossaryPopover /></Suspense>
      {examState?.active ? null : (
        <Sidebar
          items={navItems}
          active={activeTab}
          user={currentUser}
          caption={examDays === null ? (isDemoUser ? 'Demo hesabı' : 'Profil ve ayarlar') : examDays ? `Sınava ${examDays} gün` : 'Sınav bugün'}
          theme={theme}
          onToggleTheme={toggleTheme}
          onHome={leaveTo(resetExamToHome)}
          onProfile={() => openProfile()}
          onSearch={() => setSearchOpen(true)}
          onFocus={() => openSidePage('tools', 'focus')}
        />
      )}
      <div className="stage">
      {exitHint && <div className="exit-hint" role="status">Çıkmak için tekrar geri bas.</div>}
      <ErrorBoundary resetKey={`${activeTab}-${sidePage?.name}-${selectedCaseId}-${examState?.currentIndex}`}>

      {sidePage?.name === 'tools' ? (
        <Suspense fallback={null}>
          <ToolsPage key={`${sidePage.tab}-${sidePage.item}`} initialTab={sidePage.tab} initialItem={sidePage.item} cases={accessibleCases} branches={visibleBranches} solvedIds={solvedCaseIdSet} onOpenCase={openWrongCase} />
        </Suspense>
      ) : sidePage?.name === 'profile' ? (
        <Suspense fallback={null}>
          <ProfileScreen
            key={sidePage.tab}
            initialTab={sidePage.tab}
            user={currentUser}
            isDemo={isDemoUser}
            prefs={prefs}
            progress={progress}
            cases={accessibleCases}
            branches={visibleBranches}
            examHistory={examHistory}
            onSave={handleSaveProfile}
            onPrefs={updatePrefs}
            onOpenExam={(exam) => { setSidePage(null); setExamState({ active: false, result: exam }); scrollToTopSmart(); }}
            onChangePassword={handleChangePassword}
            onExport={handleExportBackup}
            onImport={handleImportBackup}
            onReset={handleResetProgress}
            onDelete={handleDeleteAccount}
            onLogout={handleLogout}
          />
        </Suspense>
      ) : productMode === 'komite' ? (
        <Suspense fallback={null}>
          <KomiteModeWorkspace currentUser={currentUser} />
        </Suspense>
      ) : wrongAnswersPageOpen ? (
        <Suspense fallback={null}>
          <StudyReviewHub
            wrongAnswers={visibleWrongAnswers}
            progress={progress}
            cases={accessibleCases}
            branches={visibleBranches}
            dueCount={dueCount}
            onStartReview={startReview}
            savedCases={savedCaseIds.map((id) => accessibleCaseIndex.byId.get(id)).filter(Boolean)}
            onToggleSaved={toggleSaved}
            onStartWrongExam={(rows) => { const ids = new Set(rows.map((item) => item.caseId)); startBlockExam(accessibleCases.filter((item) => ids.has(item.id)), 'Yanlışlarım', { count: 20, secondsPerQuestion: 120, instantFeedback: true }); }}
            onOpenCase={openWrongCase}
            onRemoveCase={removeWrongAnswer}
            onClearAll={clearWrongAnswers}
            onOpenPearlStudy={openPearlStudy}
          />
        </Suspense>
      ) : pearlStudyState.active ? (
        <Suspense fallback={<RouteFallback />}>
          <TusPearlStudyScreen onDemoHome={resetExamToHome} demo={isDemoUser}
            initialFilter={isDemoUser && pearlStudyState.filter === 'all' ? 'featured' : pearlStudyState.filter}
            initialBranchFilter={pearlStudyState.branchFilter}
          />
        </Suspense>
      ) : tusPracticeState.active ? (
        <Suspense fallback={null}>
          <TusQuestionGeneratorView
          question={tusPracticeState.question}
          loading={tusPracticeState.loading}
          error={tusPracticeState.error}
          practiceStats={tusPracticeStats}
          inactiveMessage={tusPracticeState.inactiveMessage}
          branchFilter={tusBranchFilter}
          branchOptions={tusQuestionBranches}
          difficulty={tusDifficulty}
          onChangeDifficulty={handleTusDifficultyChange}
          onChangeBranchFilter={handleTusBranchFilterChange}
          onGenerateQuestion={handleGenerateTusQuestion}
          onSubmitAnswer={handleSubmitTusGeneratorAnswer}
          onBackHome={resetExamToHome}
          tutorMode={tutorMode}
          onToggleTutorMode={handleToggleTutorMode}
          hardMode={hardMode}
          />
        </Suspense>
      ) : examState?.result ? (
        <Suspense fallback={null}>
          {isDemoUser && <div className="demo-strip"><button type="button" className="btn primary" onClick={() => openPearlStudy({ filter: 'featured' })}>50 hap kartı çalış</button><button className="btn" onClick={handleLogout}>Girişe dön</button></div>}
          <ExamResults
            result={examState.result}
            demo={isDemoUser}
            onRestart={isDemoUser ? () => handleDemoStart(false) : openExamBuilder}
          onOpenCase={openWrongCase}
            onHome={resetExamToHome}
          />
        </Suspense>
      ) : examState?.active && selectedCase ? (
        <section className="page page-case">
          <dialog className="sheet leave-exam" ref={backExam} onClose={() => setLeaveExam(false)} aria-labelledby="leave-title">
            <h2 id="leave-title">Sınavı bitirmek istiyor musun?</h2>
            <p>{Object.keys(examState.answers).length} / {examState.caseIds.length} yanıt kaydedildi. {examState.untimed ? '' : 'Süre işlemeye devam ediyor.'}</p>
            <button className="btn primary" onClick={() => setLeaveExam(false)}>Çözmeye devam et</button>
            <button className="btn" onClick={() => { setLeaveExam(false); finalizeExam(); }}>Sonuçları gör ve bitir</button>
          </dialog>
          <header className="exam-head">
            <h1>{examState.title}</h1>
            {examState.untimed ? <p className="clock">Süresiz · {examState.currentIndex + 1} / {examState.caseIds.length}</p> : <p className="clock" data-low={remainingSeconds < 60 || undefined}>Kalan süre <b>{Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, '0')}</b></p>}
            <button type="button" className="btn" onClick={() => setLeaveExam(true)}>Sınavı bitir</button>
          </header>
          <progress className="exam-progress" value={Object.keys(examState.answers).length} max={examState.caseIds.length} aria-label="Kaydedilen yanıtlar" />
          <nav className="exam-navigator study-row" aria-label="Sorular arasında gezin">
            {examState.caseIds.map((caseId, index) => (
              <button key={caseId} type="button" className={`bubble ${examState.answers[caseId] ? 'answered' : ''}`} aria-current={index === examState.currentIndex ? "true" : undefined} aria-label={`Soru ${index + 1}${examState.answers[caseId] ? ', yanıtlandı' : ''}`} ref={index === examState.currentIndex ? keepInRow : undefined} onClick={() => goToExamCase(index)}>{index + 1}</button>
            ))}
          </nav>

          <div key={selectedCase.id}>
            <Suspense fallback={null}>
              <CasePlayer
                clinicalCase={selectedCase}
                branch={resolveBranchById(selectedCase.branchId)}
                mode="exam"
                onRandomCase={noopRandomCase}
                onSubmitAnswer={handleSubmitAnswer}
                tutorMode={Boolean(examState.instantFeedback)}
                hardMode={hardMode}
                autoOpenTests={prefs.autoTests}
                isSolved={false}
                examMeta={activeExamCaseMeta}
                onAdvanceExam={goToNextExamCase}
                onPreviousExam={goToPreviousExamCase}
                onFinishExam={finalizeExam}
              />
            </Suspense>
          </div>
        </section>
      ) : examBuilderOpen ? (
        <Suspense fallback={null}>
          <ExamBuilderScreen
            cases={accessibleCases}
            branches={visibleBranches}
            solvedIds={solvedCaseIdSet}
            dueIds={dueIds}
            wrongIds={wrongCaseIds}
            matchesLevel={matchesBranchDifficulty}
            defaults={prefs}
            progress={progress}
            onStart={(pool, options) => startBlockExam(pool, options.title, options)}
          />
        </Suspense>
      ) : selectedBranch && selectedCase ? (
        <section className="page page-case">
          <header className="case-bar">
            <h2><BranchIcon branchId={selectedBranch.id} size={36} />{selectedBranch.name}</h2>
            <label className="inline-select">Düzey
              <select value={branchDifficultyFilter} onChange={(event) => handleBranchDifficultyFilterChange(event.target.value)}>
                <option value="all">Hepsi ({branchCases.length})</option>
                {BRANCH_DIFFICULTY_OPTIONS.filter((option) => option !== "Acil" && branchDifficultyCounts[option]).map((option) => <option key={option} value={option}>{option} ({branchDifficultyCounts[option]})</option>)}
              </select>
            </label>
            {(urgentOnly || branchDifficultyCounts.Acil > 0) && <button type="button" className="btn urgency" aria-pressed={urgentOnly} onClick={() => { setBranchDifficultyFilter('all'); setUrgentOnly(value => !value); }}>Acil</button>}
            <button type="button" className="btn quiet case-list-btn" onClick={() => caseDrawerRef.current?.showModal()}><Icon name="ClipboardList" size={19} /><span>Sorular</span></button>
            <button type="button" className="btn quiet" aria-pressed={savedCaseIds.includes(selectedCase.id)} onClick={() => toggleSaved(selectedCase.id)}><Icon name="Bookmark" size={19} /><span>{savedCaseIds.includes(selectedCase.id) ? 'Kaydedildi' : 'Kaydet'}</span></button>
            <button type="button" className="btn quiet case-tools-btn" onClick={() => setToolsTab('calc')}><Icon name="Calculator" size={19} /><span>Araçlar</span></button>
            <button type="button" className="btn" onClick={() => startBlockExam(activeBranchCasePool, isDemoUser ? DEMO_EXAM_TITLE : `${selectedBranch.name} sınavı`)} disabled={!activeBranchCasePool.length}>{Math.min(10, activeBranchCasePool.length)} soruluk sınav</button>
          </header>

          <Suspense fallback={null}>
            <CasePlayer
              key={selectedCase.id}
              clinicalCase={selectedCase}
              branch={selectedBranch}
              mode={mode}
              onRandomCase={handleRandomCase}
              onSubmitAnswer={handleSubmitAnswer}
              onStepAnswer={handleStepAnswer}
              tutorMode={tutorMode}
              hardMode={hardMode}
              autoOpenTests={prefs.autoTests}
              isSolved={solvedCaseIdSet.has(selectedCase.id)}
            />
          </Suspense>

          <dialog ref={caseDrawerRef} className="case-drawer" aria-label={`${selectedBranch.name} soruları`} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
            <header className="case-drawer-head">
              <h2>{selectedBranch.name} <small>{branchCases.filter((item) => solvedCaseIdSet.has(item.id)).length} / {branchCases.length} çözüldü</small></h2>
              <button type="button" className="icon-btn" aria-label="Soru listesini kapat" onClick={() => caseDrawerRef.current?.close()}><Icon name="X" size={20} /></button>
              <label className="search">
                <Icon name="Search" size={17} />
                <input type="search" value={bottomCaseSearchQuery} onChange={(event) => setBottomCaseSearchQuery(event.target.value)} placeholder="Vaka, tanı veya terim ara" autoComplete="off" aria-label="Bu branşta ara" />
              </label>
            </header>
            <div className="case-drawer-body">
            {hasBottomCaseSearch && searchedBranchCasePool.length === 0
              ? <p role="status">Eşleşen soru yok. Daha kısa bir kelime dene.</p>
              : <CaseList cases={searchedBranchCasePool} selectedCaseId={selectedCase.id} onSelectCase={(...args) => { caseDrawerRef.current?.close(); handleSelectCase(...args); }} solvedCaseIds={solvedCaseIdSet} />}
            </div>
          </dialog>
        </section>
      ) : (
        <>
          {isDemoUser ? (
            <section className="demo-strip">
              <p><strong>Ücretsiz çalışma turu</strong><br />20 vaka · 50 hap kart</p>
              <button className="btn primary" onClick={() => handleDemoStart(false)}>20 vakayı çöz</button>
              <button className="btn" onClick={() => openPearlStudy({ filter: 'featured' })}>50 hap kartı çalış</button>
              <button className="link" onClick={handleLogout}>Girişe dön</button>
            </section>
          ) : null}
          <HomeCommandCenter
            name={isDemoUser ? '' : currentUser.name}
            progress={progress}
            goal={prefs.dailyGoal}
            examDays={examDays}
            branches={visibleBranches}
            cases={accessibleCases}
            solvedIds={solvedCaseIdSet}
            dueCount={dueCount}
            wrongCount={visibleWrongAnswers.length}
            lastCase={resumeCase || lastCase}
            onStartReview={startReview}
            onOpenReview={openReview}
            onOpenCase={openWrongCase}
            onOpenExam={openExamBuilder}
            onStartAdaptive={startAdaptiveExam}
            onSelectBranch={handleSelectBranch}
            onPreloadBranch={loadCasePlayer}
          />
        </>
      )}
      </ErrorBoundary>
      </div>
      {searchOpen ? (
        <Suspense fallback={null}>
          <SearchPalette
            cases={accessibleCases}
            branches={visibleBranches}
            pages={[...navItems, { id: 'profile', label: 'Profil', icon: 'User', onClick: () => openProfile() }, { id: 'settings', label: 'Ayarlar', icon: 'Settings', onClick: () => openProfile('settings') }, { id: 'focus', label: 'Odak sayacı', icon: 'Timer', onClick: () => openSidePage('tools', 'focus') }]}
            onClose={() => setSearchOpen(false)}
            onOpenCase={openWrongCase}
            onOpenBranch={handleSelectBranch}
            onOpenTool={(tab, item) => openSidePage('tools', tab, item)}
          />
        </Suspense>
      ) : null}
      {toolsTab ? (
        <Suspense fallback={null}>
          <StudyTools
            initialTab={toolsTab}
            onClose={closeTools}
            cases={accessibleCases}
            branches={visibleBranches}
            solvedIds={solvedCaseIdSet}
            onOpenCase={openWrongCase}
          />
        </Suspense>
      ) : null}
    </main>
  );
}

export default App;
