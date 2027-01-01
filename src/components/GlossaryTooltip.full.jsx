import { keepUnits } from '../utils/units.js';
import { memo, useMemo, useRef } from 'react';
import { hoverGlossary, leaveGlossary, toggleGlossary, useGlossaryOpenAnchor } from './GlossaryPopover.jsx';
import { createMatcher } from '../utils/glossaryMatcher.js';
import {
  getGlossaryAliasVariants,
  getGlossaryTerms,
  getProtectedUnitRanges,
  isBlacklistedUnitToken,
  isInsideProtectedUnitRange,
  isLowSignalGlossaryAlias,
  normalizeGlossaryText,
  isGenericStandaloneAlias,
  isAmbiguousStandaloneAlias,
} from '../utils/glossary.js';

const DEFAULT_MAX_TERMS_PER_TEXT = 8;
const TOOLTIP_BODY_MAX_NESTED_TERMS = 5;
// Nested glossary should not be artificially capped by a fixed depth.
// Safety is provided by cycle detection (visited entry path), deterministic binding,
// safeNestedTerms/relatedTerms gating, and per-card nested-term limits.
const TOOLTIP_BODY_MAX_NESTED_DEPTH = Number.POSITIVE_INFINITY;
const PREANSWER_MAX_TERMS_PER_TEXT = 6; // retained for legacy imports; no longer used to restrict glossary content
const GLOSSARY_EXPLANATION_MODE = 'fullEducational';
// Turkish medical terms are frequently used with case/possessive suffixes
// (e.g. "hiperkalemide", "tüberkülozun", "QRS genişlemesinde").
// The previous exact-boundary matcher only linked the bare lemma and silently
// missed many clinically meaningful occurrences in real Turkish UI text.
const TURKISH_SUFFIXES = [
  'larında', 'lerinde', 'larından', 'lerinden', 'larının', 'lerinin', 'larıyla', 'leriyle',
  'ındaki', 'indeki', 'undaki', 'ündeki', 'sındaki', 'sindeki', 'sundaki', 'sündeki',
  'ından', 'inden', 'undan', 'ünden', 'sından', 'sinden', 'sundan', 'sünden',
  'ında', 'inde', 'unda', 'ünde', 'sında', 'sinde', 'sunda', 'sünde',
  'larda', 'lerde', 'lardan', 'lerden', 'ların', 'lerin', 'ları', 'leri',
  'ıyla', 'iyle', 'uyla', 'üyle', 'yla', 'yle',
  'ındaki', 'indeki', 'undaki', 'ündeki', 'nda', 'nde', 'ndan', 'nden', 'nın', 'nin', 'nun', 'nün', 'ının', 'inin', 'unun', 'ünün', 'ın', 'in', 'un', 'ün',
  'dan', 'den', 'tan', 'ten', 'da', 'de', 'ta', 'te',
  'ları', 'leri', 'lar', 'ler',
  'sı', 'si', 'su', 'sü', 'nı', 'ni', 'nu', 'nü', 'yı', 'yi', 'yu', 'yü',
  'a', 'e', 'ya', 'ye', 'ı', 'i', 'u', 'ü',
  'la', 'le', 'ile',
  'lı', 'li', 'lu', 'lü', 'lık', 'lik', 'luk', 'lük',
  'sız', 'siz', 'suz', 'süz', 'sal', 'sel', 'ki',
];

const TURKISH_SUFFIX_SET = new Set(TURKISH_SUFFIXES.map((suffix) => normalizeGlossaryText(suffix)));

function isLikelyTurkishSuffix(suffix = '') {
  const cleaned = String(suffix || '').replace(/^['’]/u, '');
  if (!cleaned) return false;
  const normalized = normalizeGlossaryText(cleaned);
  if (!normalized || normalized.length > 16) return false;
  if (TURKISH_SUFFIX_SET.has(normalized)) return true;

  // Common stacked forms: plural/possessive + locative/ablative/genitive.
  return /^(?:lar|ler)?(?:i|u|a|e|ya|ye|yi|yu|ni|nu|si|su|da|de|ta|te|dan|den|tan|ten|in|un|nin|nun|nda|nde|ndan|nden|indaki|indeki|undaki|inda|inde|unda|sinda|sinde|sunda|indan|inden|undan|sindan|sinden|sundan|iyla|uyla|yla|yle)$/u.test(normalized);
}

function isStrictAcronymAlias(alias = '') {
  const value = String(alias).trim();
  return /^[A-ZÇĞİÖŞÜ0-9]{1,4}$/.test(value) && /[A-ZÇĞİÖŞÜ]/.test(value);
}

function getEntryMatchingPriority(entry = {}, alias = '') {
  const explicit = Number(entry.matchingPriority ?? entry.priorityScore ?? 0);
  let score = Number.isFinite(explicit) ? explicit : 0;
  const normalizedAlias = normalizeGlossaryText(alias);
  const normalizedTerm = normalizeGlossaryText(entry.canonicalTerm || entry.displayTerm || entry.term || '');
  if (normalizedAlias && normalizedTerm && normalizedAlias === normalizedTerm) score += 18;
  if (entry.isMultiWordTerm || /\s/.test(String(alias || entry.term || ''))) score += 10;
  score += Math.min(String(alias || '').trim().split(/\s+/).length, 6);
  if (!score) score = 50;
  return score;
}

function compareAliasSpecificity(a = {}, b = {}) {
  if (a.alias.length !== b.alias.length) return b.alias.length - a.alias.length;
  const ap = getEntryMatchingPriority(a.entry, a.alias);
  const bp = getEntryMatchingPriority(b.entry, b.alias);
  if (ap !== bp) return bp - ap;
  if (a.normalized.length !== b.normalized.length) return b.normalized.length - a.normalized.length;
  return String(a.entry?.term || '').localeCompare(String(b.entry?.term || ''), 'tr');
}

function getEntryNormalizedKeysForMatch(entry = {}) {
  return Array.from(new Set([
    entry.id,
    entry.term,
    entry.canonicalTerm,
    entry.displayTerm,
    entry.normalizedTerm,
    ...(Array.isArray(entry.aliases) ? entry.aliases : []),
  ].filter(Boolean).map((item) => normalizeGlossaryText(item))));
}

function isExcludedGlossaryEntry(entry = {}, excludedSet = null) {
  if (!excludedSet || !excludedSet.size) return false;
  return getEntryNormalizedKeysForMatch(entry).some((key) => excludedSet.has(key));
}

function isValidAliasMatch(item, matchedValue, source, matchStart, matchEnd, protectedUnitRanges) {
  if (!item?.alias || !matchedValue) return false;

  // Laboratory and vital-sign units must never become glossary links.
  if (isBlacklistedUnitToken(matchedValue) || isBlacklistedUnitToken(item.alias)) return false;

  // Do not link any token inside expressions such as "0.9 mg/dL", "120/80 mmHg", or "38.2 °C".
  if (isInsideProtectedUnitRange(matchStart, matchEnd, protectedUnitRanges)) return false;

  // Short medical acronyms are intentionally case-sensitive. This prevents "mg" from matching "MG".
  if (isStrictAcronymAlias(item.alias) && matchedValue !== item.alias) return false;

  const before = source.slice(Math.max(0, matchStart - 12), matchStart);
  const after = source.slice(matchEnd, Math.min(source.length, matchEnd + 12));
  const numericUnitContext = /(?:^|[\s:(])\d+(?:[.,]\d+)?\s*$/.test(before) || /^\s*(?:\/|mg\/|g\/|ng\/|pg\/|mmol\/|mEq\/|IU\/|U\/|dL|mL|L|mmHg|bpm|°C|%)/.test(after);

  return !numericUnitContext;
}


function getLocalContextWindow(source = '', matchStart = 0, matchEnd = 0, radius = 90) {
  const start = Math.max(0, Number(matchStart || 0) - radius);
  const end = Math.min(String(source).length, Number(matchEnd || 0) + radius);
  return normalizeGlossaryText(String(source).slice(start, end));
}

function localContextHasAny(context = '', terms = []) {
  if (!context || !Array.isArray(terms) || !terms.length) return false;
  return terms.some((term) => {
    const key = normalizeGlossaryText(term);
    return key && context.includes(key);
  });
}

function isContextAllowedForCandidate(entry = {}, alias = '', source = '', matchStart = 0, matchEnd = 0) {
  const wordCount = String(alias || '').trim().split(/\s+/u).filter(Boolean).length;
  const context = getLocalContextWindow(source, matchStart, matchEnd);
  const allowed = Array.isArray(entry.allowedContextKeywords) ? entry.allowedContextKeywords : [];
  const blocked = Array.isArray(entry.blockedContextKeywords) ? entry.blockedContextKeywords : [];
  const required = Array.isArray(entry.requiredCoTerms) ? entry.requiredCoTerms : [];

  if (blocked.length && localContextHasAny(context, blocked)) return false;
  if (wordCount === 1 && (entry.contextRequired || entry.phraseOnly || entry.disabledAsStandaloneAlias)) {
    if (entry.standaloneSafe === true && !required.length && !allowed.length) return true;
    return localContextHasAny(context, [...required, ...allowed]);
  }
  if (wordCount === 1 && isAmbiguousStandaloneAlias(alias) && !entry.isGenericConcept && entry.standaloneSafe !== true) {
    return localContextHasAny(context, [...required, ...allowed]);
  }
  return true;
}

function resolveGlossaryEntryForMatch(matcher, matchedValue, source, matchStart, matchEnd, protectedUnitRanges, excludedSet = null) {
  const normalized = normalizeGlossaryText(matchedValue);
  const candidates = matcher.aliasMap.get(normalized) || [];
  const selected = candidates.find((item) => (
    !isExcludedGlossaryEntry(item.entry, excludedSet)
    && isValidAliasMatch(item, matchedValue, source, matchStart, matchEnd, protectedUnitRanges)
    && isContextAllowedForCandidate(item.entry, item.alias || matchedValue, source, matchStart, matchEnd)
  ));
  return selected?.entry || null;
}

const MATCHER_CACHE = new WeakMap();
const SPLIT_CACHE = new Map();
const MAX_SPLIT_CACHE_SIZE = 600;

function rememberSplitCache(key, value) {
  SPLIT_CACHE.set(key, value);
  if (SPLIT_CACHE.size > MAX_SPLIT_CACHE_SIZE) {
    const oldestKey = SPLIT_CACHE.keys().next().value;
    SPLIT_CACHE.delete(oldestKey);
  }
  return value;
}

function getTermsSignature(terms = []) {
  if (!Array.isArray(terms)) return 'no-terms';
  if (terms.__glossarySignature) return terms.__glossarySignature;
  const signature = `${terms.length}:${terms.slice(0, 24).map((term) => term?.id || term?.term || '').join('|')}`;
  try {
    Object.defineProperty(terms, '__glossarySignature', { value: signature, enumerable: false });
  } catch (_) {
    // Frozen arrays still work; the computed signature is returned without mutation.
  }
  return signature;
}

function isLikelyGlossaryCandidateText(source = '') {
  const text = String(source || '').trim();
  if (text.length < 3) return false;
  if (!/[\p{L}]/u.test(text)) return false;

  // Numeric lab/vital cells are very common in investigation tables. They should
  // not pay the cost of the full medical-term matcher.
  if (/^[\d\s.,:+/<>=%°µμ\-–()]+$/u.test(text)) return false;

  return true;
}

function makeMatcher(terms = []) {
  if (!Array.isArray(terms) || !terms.length) return null;
  if (MATCHER_CACHE.has(terms)) return MATCHER_CACHE.get(terms);

  const aliasEntries = [];
  terms.forEach((entry) => {
    const aliases = entry.aliases?.length ? entry.aliases : [entry.term];
    aliases.forEach((alias) => {
      if (!alias || isBlacklistedUnitToken(alias) || isLowSignalGlossaryAlias(alias)) return;
      getGlossaryAliasVariants(alias).forEach((variant) => {
        if (!variant || isBlacklistedUnitToken(variant) || isLowSignalGlossaryAlias(variant)) return;
        aliasEntries.push({ alias: String(variant), normalized: normalizeGlossaryText(variant), entry });
      });
    });
  });

  const deduped = Array.from(
    new Map(aliasEntries.map((item) => [`${item.normalized}::${item.alias}::${item.entry.id || item.entry.term}`, item])).values(),
  ).sort(compareAliasSpecificity);

  if (!deduped.length) {
    MATCHER_CACHE.set(terms, null);
    return null;
  }

  const aliasMap = deduped.reduce((map, item) => {
    const current = map.get(item.normalized) || [];
    current.push(item);
    map.set(item.normalized, current);
    return map;
  }, new Map());

  aliasMap.forEach((items, key) => {
    items.sort(compareAliasSpecificity);
    aliasMap.set(key, items);
  });

  const matcher = {
    prepare: createMatcher(deduped.map((item) => item.alias)),
    aliasMap,
  };
  MATCHER_CACHE.set(terms, matcher);
  return matcher;
}

function splitByGlossary(text = '', terms = [], maxTerms = DEFAULT_MAX_TERMS_PER_TEXT, excludedTermKeys = null, contextMode = 'default') {
  const source = String(text);
  const limit = Number.isFinite(maxTerms) ? Math.max(0, maxTerms) : DEFAULT_MAX_TERMS_PER_TEXT;
  if (!source || !Array.isArray(terms) || !terms.length || limit <= 0 || !isLikelyGlossaryCandidateText(source)) return [{ type: 'text', value: source }];

  const excludedKey = Array.isArray(excludedTermKeys) && excludedTermKeys.length
    ? excludedTermKeys.map((item) => normalizeGlossaryText(item)).filter(Boolean).sort().join('|')
    : '';
  const excludedSet = excludedKey ? new Set(excludedKey.split('|').filter(Boolean)) : null;
  const cacheKey = `${getTermsSignature(terms)}::${contextMode}::${limit}::${excludedKey}::${source}`;
  if (SPLIT_CACHE.has(cacheKey)) return SPLIT_CACHE.get(cacheKey);

  const matcher = makeMatcher(terms);
  if (!matcher) return rememberSplitCache(cacheKey, [{ type: 'text', value: source }]);

  const parts = [];
  const usedTerms = new Set();
  const protectedUnitRanges = getProtectedUnitRanges(source);
  let lastIndex = 0;
  const next = matcher.prepare(source);
  let match;

  while ((match = next(lastIndex)) !== null) {
    const baseValue = match.base;
    const suffixValue = match.suffix;
    const suffixIsValid = suffixValue ? isLikelyTurkishSuffix(suffixValue) : true;
    const visibleValue = `${baseValue}${suffixValue || ''}`;
    const matchStart = match.start;
    const baseEnd = matchStart + baseValue.length;
    const fullTermEnd = matchStart + visibleValue.length;

    if (matchStart > lastIndex) parts.push({ type: 'text', value: source.slice(lastIndex, matchStart) });

    const entry = suffixIsValid
      ? resolveGlossaryEntryForMatch(matcher, baseValue, source, matchStart, baseEnd, protectedUnitRanges, excludedSet)
      : null;
    const canonical = normalizeGlossaryText(entry?.term || baseValue);

    if (entry && usedTerms.size < limit && !usedTerms.has(canonical)) {
      parts.push({ type: 'term', value: visibleValue, entry });
      usedTerms.add(canonical);
    } else {
      // If a short alias/prefix was rejected, keep the entire consumed word as
      // one plain segment. Otherwise Turkish profile words can be visually split
      // into artificial spans such as "ac" + "il" or "erk" + "ek".
      parts.push({ type: 'text', value: visibleValue });
    }
    lastIndex = fullTermEnd;
  }

  if (lastIndex < source.length) parts.push({ type: 'text', value: source.slice(lastIndex) });
  return rememberSplitCache(cacheKey, parts.length ? parts : [{ type: 'text', value: source }]);
}

function asList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || '').trim()).filter(Boolean);
}

const TURKISH_TERM_LOCALE = 'tr-TR';
const KNOWN_TOOLTIP_ACRONYMS = new Map([
  ['ekg', 'EKG'], ['eeg', 'EEG'], ['emg', 'EMG'], ['bt', 'BT'], ['mr', 'MR'], ['usg', 'USG'],
  ['aks', 'AKS'], ['stemi', 'STEMI'], ['nstemi', 'NSTEMI'], ['dka', 'DKA'], ['hhs', 'HHS'],
  ['dvt', 'DVT'], ['pe', 'PE'], ['ards', 'ARDS'], ['koah', 'KOAH'], ['sle', 'SLE'], ['siadh', 'SIADH'],
  ['gfr', 'GFR'], ['fena', 'FENa'], ['bnp', 'BNP'], ['nt-probnp', 'NT-proBNP'], ['crp', 'CRP'],
  ['aso', 'ASO'], ['ana', 'ANA'], ['anca', 'ANCA'], ['rf', 'RF'], ['hba1c', 'HbA1c'],
]);

function formatGlossaryTooltipTitle(term = '') {
  const value = String(term || '').replace(/\s+/g, ' ').trim();
  if (!value) return '';
  const normalizedKey = value.toLocaleLowerCase(TURKISH_TERM_LOCALE);
  if (KNOWN_TOOLTIP_ACRONYMS.has(normalizedKey)) return KNOWN_TOOLTIP_ACRONYMS.get(normalizedKey);
  if (/^(?:pH|eGFR|p\d+|gp\d+|v[A-Z]{2,}|cAMP|mTOR|aPTT|hCG|miRNA|siRNA|mRNA|NT-proBNP|HbA1c|PaO₂|PaCO₂|HCO₃⁻|SpO₂)\b/u.test(value)) return value;
  if (/^[A-ZÇĞİÖŞÜ0-9./+-]{2,}(?:\b|$)/u.test(value)) return value;
  if (/^anti-/u.test(value)) return `Anti-${value.slice(5)}`;
  return value.charAt(0).toLocaleUpperCase(TURKISH_TERM_LOCALE) + value.slice(1);
}

function getEntryKeys(entry = {}) {
  return Array.from(new Set([
    entry.id,
    entry.term,
    entry.normalizedTerm,
    ...(Array.isArray(entry.aliases) ? entry.aliases : []),
  ].filter(Boolean).map((item) => normalizeGlossaryText(item))));
}

function normalizeSectionText(value = '') {
  return normalizeGlossaryText(value).replace(/\s+/g, ' ').trim();
}

function isDuplicateSection(value = '', previousValues = []) {
  const normalized = normalizeSectionText(value);
  if (!normalized) return true;
  return previousValues.some((previous) => {
    const normalizedPrevious = normalizeSectionText(previous);
    if (!normalizedPrevious) return false;
    return normalized === normalizedPrevious || normalized.includes(normalizedPrevious) || normalizedPrevious.includes(normalized);
  });
}


function getEntryStableId(entry = {}) {
  return normalizeGlossaryText(entry.id || entry.canonicalTerm || entry.displayTerm || entry.term || '');
}

function GlossaryCard({
  entry,
  revealMode = 'postAnswer',
  excludedTermKeys = [],
  nestingLevel = 0,
  visitedEntryIds = [],
  onNavigate,
}) {
  const currentEntry = entry || {};
  const currentDepth = Math.max(0, Number(nestingLevel || 0));
  const previewDefinition = currentEntry.previewDefinition || currentEntry.shortDefinition || currentEntry.definition || '';
  const shortDefinition = currentEntry.shortDefinition || previewDefinition || currentEntry.preAnswerSafeDefinition || '';
  const rawDetailed = currentEntry.postAnswerExpandedExplanation || currentEntry.postAnswerExplanation || currentEntry.detailedExplanation || currentEntry.longDefinition || '';
  const rawTusPearl = currentEntry.tusPearl || '';
  const rawDifferential = currentEntry.differentialPoint || '';
  const rawRelevance = currentEntry.clinicalRelevance || currentEntry.clinicalContext || '';
  const rawMechanism = currentEntry.mechanism || '';
  const relatedTerms = asList(currentEntry.relatedTerms).slice(0, 3);
  const rawCardTitle = currentEntry.displayTerm || currentEntry.canonicalTerm || currentEntry.term || '';
  const cardTitle = formatGlossaryTooltipTitle(rawCardTitle);
  const secondaryName = currentEntry.abbreviation || currentEntry.EnglishName || currentEntry.LatinName || '';

  const pathEntryIds = useMemo(() => {
    const existing = Array.isArray(visitedEntryIds) ? visitedEntryIds : [];
    return Array.from(new Set([...existing, getEntryStableId(currentEntry)].filter(Boolean)));
  }, [visitedEntryIds, currentEntry]);

  const blockedKeys = useMemo(() => {
    const next = new Set((Array.isArray(excludedTermKeys) ? excludedTermKeys : []).map((item) => normalizeGlossaryText(item)));
    pathEntryIds.forEach((key) => next.add(normalizeGlossaryText(key)));
    getEntryKeys(currentEntry).forEach((key) => next.add(key));
    return Array.from(next).filter(Boolean);
  }, [currentEntry, pathEntryIds, excludedTermKeys]);

  const baseShownValues = [shortDefinition];
  const tusPearl = !isDuplicateSection(rawTusPearl, baseShownValues) ? rawTusPearl : '';
  const differential = !isDuplicateSection(rawDifferential, [...baseShownValues, tusPearl]) ? rawDifferential : '';
  const detailed = !isDuplicateSection(rawDetailed, [...baseShownValues, tusPearl, differential]) ? rawDetailed : '';
  const relevance = !isDuplicateSection(rawRelevance, [...baseShownValues, tusPearl, differential, detailed]) ? rawRelevance : '';
  const mechanism = !isDuplicateSection(rawMechanism, [...baseShownValues, tusPearl, differential, detailed, relevance]) ? rawMechanism : '';

  const showFullEducationalDetail = Boolean(detailed || relevance || mechanism || relatedTerms.length);
  const renderGlossaryInline = (value, maxTerms = TOOLTIP_BODY_MAX_NESTED_TERMS) => {
    if (!value) return null;
    return (
      <GlossaryText
        text={String(value)}
        enabled
        revealMode={revealMode}
        maxTerms={maxTerms}
        excludedTermKeys={blockedKeys}
        nestingLevel={currentDepth + 1}
        contextMode={currentDepth === 0 ? 'tooltip-body' : 'nested-tooltip-body'}
        currentDepth={currentDepth + 1}
        visitedEntryIds={pathEntryIds}
        enableNestedGlossary
        onTermNavigate={onNavigate}
      />
    );
  };

  return (
    <span
      className="smart-glossary-card smart-glossary-card--stacked-popover"
      data-preanswer="false"
      data-explanation-mode={GLOSSARY_EXPLANATION_MODE}
      data-nesting-level={nestingLevel}
      data-current-depth={currentDepth}
    >
      <span className="smart-glossary-header">
        <span className="smart-glossary-title-wrap">
          <strong className="smart-glossary-title">{cardTitle}</strong>
          {secondaryName && secondaryName !== rawCardTitle && secondaryName !== cardTitle ? <small className="smart-glossary-secondary-name">{secondaryName}</small> : null}
        </span>
      </span>

      {shortDefinition ? <span className="smart-glossary-definition">{renderGlossaryInline(shortDefinition, 3)}</span> : null}

      {tusPearl ? (
        <span className="smart-glossary-row pearl"><b>TUS ipucu</b><span>{renderGlossaryInline(tusPearl)}</span></span>
      ) : null}

      {differential ? (
        <span className="smart-glossary-row differential"><b>Ayırıcı not</b><span>{renderGlossaryInline(differential)}</span></span>
      ) : null}

      {showFullEducationalDetail ? (
        <span className="smart-glossary-detail-block">
          {detailed ? <span>{renderGlossaryInline(detailed)}</span> : null}
          {mechanism ? <span><b>Mekanizma:</b> {renderGlossaryInline(mechanism)}</span> : null}
          {relevance ? <span><b>Klinik değer:</b> {renderGlossaryInline(relevance)}</span> : null}
          {relatedTerms.length ? <span className="smart-glossary-related"><b>İlgili:</b> {renderGlossaryInline(relatedTerms.join(' · '), 3)}</span> : null}
        </span>
      ) : null}
    </span>
  );
}

export function GlossaryTerm({ children, entry = null, revealMode = 'postAnswer', nestingLevel = 0, contextMode = 'default', onTermNavigate = null }) {
  const ref = useRef(null);
  const openId = useGlossaryOpenAnchor(ref);
  const resolvedEntry = entry || { term: String(children || '') };
  const nested = Boolean(onTermNavigate);
  const activate = (event) => {
    // Cümle işaretleme gibi üstteki etkileşimler tetiklenmesin.
    event.stopPropagation();
    if (nested) onTermNavigate(resolvedEntry);
    else toggleGlossary({ entry: resolvedEntry, anchor: ref.current, revealMode, renderCard: GlossaryCard, focus: event.type === 'keydown' });
  };
  return (
    <span
      ref={ref}
      className="glossary-term"
      tabIndex={0}
      role="button"
      data-nesting-level={nestingLevel}
      data-glossary-context-mode={contextMode}
      aria-haspopup={nested ? undefined : 'dialog'}
      aria-expanded={nested ? undefined : openId}
      onPointerEnter={nested ? undefined : (event) => { if (event.pointerType === 'mouse') hoverGlossary({ entry: resolvedEntry, anchor: ref.current, revealMode, renderCard: GlossaryCard }); }}
      onPointerLeave={nested ? undefined : (event) => { if (event.pointerType === 'mouse') leaveGlossary(); }}
      onClick={activate}
      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(event); } }}
    >{children}</span>
  );
}

function GlossaryText({
  text = '',
  enabled = true,
  terms: extraTerms = null,
  branchId = '',
  revealMode = 'postAnswer',
  maxTerms = undefined,
  excludedTermKeys = null,
  nestingLevel = 0,
  contextMode = '',
  currentDepth = 0,
  visitedEntryIds = [],
  enableNestedGlossary = false,
  termsMode = 'augment',
  allowedNestedEntryIds = null,
  blockedNestedEntryIds = null,
  strictEntryBinding = true,
  onTermNavigate = null,
}) {
  const excludedKey = Array.isArray(excludedTermKeys)
    ? excludedTermKeys.map((item) => normalizeGlossaryText(item)).filter(Boolean).sort().join('|')
    : '';
  const extraTermsKey = Array.isArray(extraTerms) && extraTerms.length
    ? extraTerms.map((term) => `${term?.id || ''}:${term?.term || ''}:${term?.aliases?.length || 0}`).join('|')
    : '';
  const effectiveMaxTerms = maxTerms ?? DEFAULT_MAX_TERMS_PER_TEXT;
  const sourceText = String(text || '');
  const effectiveContextMode = contextMode || (nestingLevel > 0 ? 'tooltip-body' : (revealMode === 'preAnswer' ? 'case-pre-answer' : 'case-post-answer'));
  const isTooltipBodyMode = effectiveContextMode === 'tooltip-body' || effectiveContextMode === 'nested-tooltip-body';
  const nestedAllowed = !isTooltipBodyMode || (enableNestedGlossary);
  const shouldParseGlossary = enabled && nestedAllowed && effectiveMaxTerms > 0 && isLikelyGlossaryCandidateText(sourceText);
  const terms = useMemo(() => {
    if (!shouldParseGlossary) return [];
    if (termsMode === 'only' && Array.isArray(extraTerms)) return extraTerms;
    return getGlossaryTerms(extraTerms, { branchId });
  }, [shouldParseGlossary, extraTermsKey, branchId, termsMode, extraTerms]);
  const effectiveExcludedTermKeys = useMemo(() => {
    const base = Array.isArray(excludedTermKeys) ? excludedTermKeys : [];
    const blocked = Array.isArray(blockedNestedEntryIds) ? blockedNestedEntryIds : [];
    const visited = Array.isArray(visitedEntryIds) ? visitedEntryIds : [];
    return [...base, ...blocked, ...visited];
  }, [excludedKey, blockedNestedEntryIds, visitedEntryIds]);
  const parts = useMemo(
    () => splitByGlossary(sourceText, shouldParseGlossary ? terms : [], effectiveMaxTerms, effectiveExcludedTermKeys, effectiveContextMode),
    [sourceText, shouldParseGlossary, terms, effectiveMaxTerms, effectiveExcludedTermKeys, effectiveContextMode],
  );

  if (!enabled) return <span className="glossary-text-flow">{sourceText}</span>;

  return (
    <span className="glossary-text-flow" data-nesting-level={nestingLevel} data-glossary-context-mode={effectiveContextMode}>
      {parts.map((part, index) => part.type === 'term' ? (
        <GlossaryTerm
          key={`${part.entry?.id || part.entry?.term || 'term'}-${part.value}-${index}`}
          entry={part.entry}
          revealMode={revealMode}
          nestingLevel={nestingLevel}
          contextMode={effectiveContextMode}
          onTermNavigate={onTermNavigate}
        >
          {keepUnits(part.value)}
        </GlossaryTerm>
      ) : (
        <span className="glossary-plain-segment" key={`${part.value}-${index}`}>{keepUnits(part.value)}</span>
      ))}
    </span>
  );
}

const MemoizedGlossaryText = memo(GlossaryText);
export default MemoizedGlossaryText;
