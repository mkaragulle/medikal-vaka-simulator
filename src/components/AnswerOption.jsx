import { memo, useEffect, useMemo } from 'react';
import { shuffleArray } from '../utils/randomize.js';
import { keepUnits } from '../utils/units.js';

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// Oturum boyunca aynı vakada şık sırası sabit kalır (sınavda geri dönünce değişmez).
const SESSION_OPTION_ORDER = new Map();
// "I ve II", "hepsi" gibi sıraya bağlı şıklar karıştırılmaz.
const ORDER_DEPENDENT_OPTION = /^(?:yalnız(?:ca)?\s+)?(?:I|II|III|IV|V)(?=$|[\s,])|yukarıdaki|hepsi$|hiçbiri$/u;

export function buildOptions(caseId, options) {
  const unique = Array.from(new Set(options));
  if (unique.some((option) => ORDER_DEPENDENT_OPTION.test(String(option)))) return unique;
  const stored = SESSION_OPTION_ORDER.get(caseId);
  if (stored && stored.length === unique.length && stored.every((option) => unique.includes(option))) return stored;
  const shuffled = shuffleArray(unique);
  SESSION_OPTION_ORDER.set(caseId, shuffled);
  return shuffled;
}

function parseOptionFlow(text = '') {
  const source = String(text || '').replace(/\s+/g, ' ').trim();
  if (!source) return null;

  const segments = source
    .split(/\s*(?:→|->|➜|⇒)\s*/g)
    .map((part) => part.trim())
    .filter(Boolean);

  if (segments.length < 3) return null;
  return segments;
}

export const AnswerOption = memo(function AnswerOption({ option, index, isSelected, revealed, locked, isCorrectOption, onSelect }) {
  const flowSegments = useMemo(() => parseOptionFlow(option), [option]);
  const state = revealed ? (isCorrectOption ? 'correct' : isSelected ? 'wrong' : 'other') : isSelected ? 'selected' : 'idle';
  const status = { correct: 'Doğru yanıt', wrong: 'Senin yanıtın' }[state] || '';

  return (
    <button
      type="button"
      className="answer-option"
      data-state={state}
      onClick={() => onSelect(option)}
      disabled={locked}
      aria-pressed={isSelected}
      aria-label={`${OPTION_LETTERS[index] ?? index + 1}: ${option}${status ? `, ${status}` : ''}`}
    >
      <span className="bubble">{OPTION_LETTERS[index] ?? index + 1}</span>
      <span className="option-text">
        {flowSegments ? (
          <span className="kq-flow">
            {flowSegments.map((segment, segmentIndex) => <span key={`${segmentIndex}-${segment}`}>{segmentIndex ? <b aria-hidden="true">→ </b> : null}{keepUnits(segment)}</span>)}
          </span>
        ) : keepUnits(option)}
      </span>
    </button>
  );
});

/** Klavye: A–E veya 1–5 şık seçer, Enter yanıtı gönderir. */
export function useOptionKeys({ active, options, selected, onSelect, onSubmit }) {
  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      if (event.target?.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      if (document.querySelector('.study-tools-dialog, dialog[open]')) return;
      const key = event.key.toUpperCase();
      const index = /^[1-6]$/.test(key) ? Number(key) - 1 : OPTION_LETTERS.indexOf(key);
      if (index >= 0 && options[index]) {
        event.preventDefault();
        onSelect(options[index]);
      } else if (event.key === 'Enter' && selected && !event.target?.closest?.('button, a, summary, [role="button"]')) {
        event.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, onSelect, onSubmit, options, selected]);
}
