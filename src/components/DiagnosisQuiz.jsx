import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reveal } from '../utils/reveal.js';
import { AnswerOption, buildOptions, useOptionKeys } from './AnswerOption.jsx';
import AnswerFeedbackPanel from './AnswerFeedbackPanel.jsx';
import GlossaryText from './GlossaryTooltip.jsx';

const ROMAN_MARKER_PATTERN = /(?:^|\s)(I{1,3}|IV|V|VI{0,3}|IX|X)[.)]\s+/g;

function parseRomanQuestionStem(text = '') {
  const source = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!source) return null;

  const matches = Array.from(source.matchAll(ROMAN_MARKER_PATTERN));
  if (matches.length < 2) return null;

  const items = matches.map((match, index) => {
    const marker = match[1];
    const start = match.index + match[0].length;
    const end = matches[index + 1]?.index ?? source.length;
    const textValue = source.slice(start, end).trim();
    return { marker, text: textValue };
  }).filter((item) => item.text);

  if (items.length < 2) return null;

  const intro = source.slice(0, matches[0].index).trim();
  return { intro, items };
}

function FormattedQuestionStem({ text = '', glossaryEnabled = true, revealMode = 'preAnswer', maxTerms = 8 }) {
  const formatted = useMemo(() => parseRomanQuestionStem(text), [text]);

  if (!formatted) {
    return <GlossaryText text={text} enabled={glossaryEnabled} revealMode={revealMode} maxTerms={maxTerms} />;
  }

  return (
    <span className="formatted-question-stem has-roman-items">
      {formatted.intro ? (
        <span className="formatted-question-intro">
          <GlossaryText text={formatted.intro} enabled={glossaryEnabled} revealMode={revealMode} maxTerms={maxTerms} />
        </span>
      ) : null}
      <span className="formatted-question-roman-list" role="list" aria-label="Numaralandırılmış önermeler">
        {formatted.items.map((item) => (
          <span className="formatted-question-roman-row" role="listitem" key={`${item.marker}-${item.text}`}>
            <span className="formatted-question-roman-marker">{item.marker}.</span>
            <span className="formatted-question-roman-text">
              <GlossaryText text={item.text} enabled={glossaryEnabled} revealMode={revealMode} maxTerms={maxTerms} />
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

function DiagnosisQuiz({
  clinicalCase,
  onRandomCase,
  onSubmitAnswer,
  onStepAnswer,
  tutorMode = false,
  examMeta = null,
  onAdvanceExam,
  onPreviousExam,
  onFinishExam,
  existingAnswer = null,
  hardMode = false,
  randomActionLabel = 'Sonraki vaka',
  questionStemOverride = '',
  questionHeadingOverride = '',
  hideQuestionScoreChip = false,
  hideQuestionHeader = false,
  hideQuestionStem = false,
}) {
  const [selected, setSelected] = useState(existingAnswer?.selected ?? null);
  const [submitted, setSubmitted] = useState(Boolean(existingAnswer));
  const rootRef = useRef(null);

  const options = useMemo(
    () => buildOptions(clinicalCase.id, clinicalCase.diagnosis.options),
    [clinicalCase.id],
  );

  useEffect(() => {
    setSelected(existingAnswer?.selected ?? null);
    setSubmitted(Boolean(existingAnswer));
  }, [clinicalCase.id, existingAnswer]);

  const isCorrect = selected === clinicalCase.diagnosis.correct;
  const isStrictExam = examMeta?.active && !tutorMode;
  const isSpotCase = clinicalCase.caseType === 'spot' || clinicalCase.branchId === 'tus-spot-olgular';
  const questionStem = hideQuestionStem ? '' : (questionStemOverride || clinicalCase.question || clinicalCase.diagnosis?.question || '');
  const normalizedQuestionType = String(clinicalCase.questionType || clinicalCase.answerTarget || '').toLocaleLowerCase('tr');
  const glossaryRevealMode = submitted && !isStrictExam ? 'postAnswer' : 'preAnswer';
  const glossaryEnabled = !hardMode && !isStrictExam;

  // Şıklar yerinde kalır, sonuç altlarında açılır; ekranda değilse yalnızca görünecek kadar kaydırılır.
  const justAnsweredRef = useRef(false);
  useEffect(() => {
    if (!submitted || !justAnsweredRef.current) return;
    justAnsweredRef.current = false;
    const verdict = rootRef.current?.querySelector('.kq-verdict, .kq-saved');
    if (verdict && matchMedia('(max-width: 760px)').matches) {
      verdict.focus({ preventScroll: true });
      const showResult = () => verdict.scrollIntoView({ block: 'start', behavior: 'instant' });
      showResult();
      const frame = requestAnimationFrame(showResult);
      return () => cancelAnimationFrame(frame);
    }
    verdict?.focus({ preventScroll: true });
    reveal(verdict, { keep: rootRef.current?.querySelector('.answer-option[data-state="correct"], .answer-option[data-state="wrong"]'), extra: 130 });
  }, [submitted]);

  const handleSubmit = useCallback(() => {
    if (!selected || submitted) return;
    onSubmitAnswer?.({ clinicalCase, selected, isCorrect });
    justAnsweredRef.current = true;
    setSubmitted(true);
  }, [clinicalCase, isCorrect, onSubmitAnswer, selected, submitted]);

  useOptionKeys({ active: !submitted, options, selected, onSelect: setSelected, onSubmit: handleSubmit });

  const examNavigation = examMeta?.active ? (
    <div className="kq-actions" data-sticky-bar data-after>
      <button type="button" className="btn" onClick={onPreviousExam} disabled={!examMeta.hasPrevious}>Önceki</button>
      {examMeta.hasNext
        ? <button type="button" className="btn primary" onClick={onAdvanceExam}>Sonraki soru</button>
        : <button type="button" className="btn primary" onClick={onFinishExam}>Sınavı tamamla</button>}
    </div>
  ) : null;

  return (
    <section ref={rootRef} className="kq-quiz" id="case-quiz" aria-label="Soru">
      {clinicalCase.steps?.length && !examMeta?.active ? <p className="kq-step">{`Karar 1 / ${clinicalCase.steps.length + 1}`}</p> : null}
      {questionStem ? <h2 className="kq-question"><FormattedQuestionStem text={questionStem} glossaryEnabled={glossaryEnabled && (clinicalCase.caseType === 'spot' || clinicalCase.branchId === 'tus-spot-olgular')} revealMode={glossaryRevealMode} /></h2> : null}

      <div className="kq-options" role="group" aria-label="Seçenekler">
        {options.map((option, index) => (
          <AnswerOption
            key={option}
            option={option}
            index={index}
            isSelected={selected === option}
            revealed={submitted && !isStrictExam}
            locked={submitted}
            isCorrectOption={option === clinicalCase.diagnosis.correct}
            onSelect={setSelected}
            glossaryEnabled={glossaryEnabled}
            revealMode={glossaryRevealMode}
          />
        ))}
      </div>

      {!submitted ? (
        <div className="kq-actions" data-sticky-bar>
          <button className="btn primary answer-evaluate-btn" type="button" disabled={!selected} onClick={handleSubmit}>{examMeta?.active ? 'Yanıtı kaydet' : 'Yanıtla'}</button>
          {!examMeta?.active ? <button className="btn" type="button" onClick={onRandomCase}>{randomActionLabel}</button> : null}
          {examMeta?.active && examMeta.hasNext ? <button className="btn" type="button" onClick={onAdvanceExam}>Boş geç</button> : null}
        </div>
      ) : null}

      {submitted && isStrictExam ? <p className="kq-saved" role="status" tabIndex={-1}>Yanıt kaydedildi. Doğrusunu sınavın sonunda göreceksin.</p> : null}
      {submitted && !isStrictExam ? <AnswerFeedbackPanel clinicalCase={clinicalCase} selected={selected} isCorrect={isCorrect} hardMode={hardMode} optionOrder={options} onStepAnswer={onStepAnswer} showSteps={!examMeta?.active} /> : null}

      {submitted ? (examNavigation ?? (
        <div className="kq-actions" data-sticky-bar data-after><button className="btn primary" type="button" onClick={onRandomCase}>{randomActionLabel}</button></div>
      )) : null}
    </section>
  );
}

export default memo(DiagnosisQuiz);
