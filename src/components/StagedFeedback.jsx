import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reveal } from '../utils/reveal.js';
import { keepUnits } from '../utils/units.js';
import { AnswerOption, OPTION_LETTERS, buildOptions, useOptionKeys } from './AnswerOption.jsx';
import GlossaryText from './GlossaryTooltip.jsx';

const Copy = ({ text, enabled, maxTerms = 6 }) => <GlossaryText text={text} enabled={enabled} revealMode="postAnswer" maxTerms={maxTerms} />;

/** Tek bir kararın sonucu: neden doğru, seçilen neden yanlış, kalan şıklar. */
function StepResult({ options, correct, selected, notes, enabled, clues = [] }) {
  const letter = (option) => OPTION_LETTERS[options.indexOf(option)];
  const isCorrect = selected === correct;
  const others = options.filter((option) => option !== correct && option !== selected);
  return (
    <>
      <p className="kq-verdict" data-good={isCorrect} tabIndex={-1}>{isCorrect ? 'Doğru' : `Yanlış, doğrusu ${letter(correct)}`}</p>
      <section><h3>Neden {letter(correct)}?</h3><p><Copy text={notes[correct]} enabled={enabled} maxTerms={7} /></p></section>
      {isCorrect ? null : <section><h3>Neden {letter(selected)} değil?</h3><p><Copy text={notes[selected]} enabled={enabled} /></p></section>}
      {clues.length ? <section><h3>Vakadaki ipuçları</h3><ol className="kq-evidence">{clues.map((clue) => <li key={clue}><Copy text={clue} enabled={enabled} /></li>)}</ol></section> : null}
      <details className="kq-more">
        <summary>Diğer seçenekler neden değil?</summary>
        <ul className="kq-review">{others.map((option) => <li key={option}><span className="bubble">{letter(option)}</span><div><strong>{keepUnits(option)}</strong><p><Copy text={notes[option]} enabled={enabled} /></p></div></li>)}</ul>
      </details>
    </>
  );
}

function NextStep({ id, step, index, total, enabled, onAnswer }) {
  const [selected, setSelected] = useState(null);
  const [done, setDone] = useState(false);
  const rootRef = useRef(null);
  const options = useMemo(() => buildOptions(`${id}#${index}`, step.options), [id, index, step]);
  const submit = useCallback(() => {
    if (!selected || done) return;
    setDone(true);
    onAnswer(selected === step.correct);
  }, [done, onAnswer, selected, step]);
  useOptionKeys({ active: !done, options, selected, onSelect: setSelected, onSubmit: submit });
  useEffect(() => {
    if (!done) return;
    const verdict = rootRef.current?.querySelector('.kq-verdict');
    verdict?.focus({ preventScroll: true });
    reveal(verdict, { keep: rootRef.current?.querySelector('.answer-option[data-state="correct"], .answer-option[data-state="wrong"]'), extra: 130 });
  }, [done]);

  return (
    <div className="kq-next-step" ref={rootRef}>
      <p className="kq-step">{`Karar ${index} / ${total}`}</p>
      {step.update ? <p className="kq-update">{keepUnits(step.update)}</p> : null}
      <h2 className="kq-question">{keepUnits(step.question)}</h2>
      <div className="kq-options" role="group" aria-label={`Karar ${index} seçenekleri`}>
        {options.map((option, position) => <AnswerOption key={option} option={option} index={position} isSelected={selected === option} revealed={done} locked={done} isCorrectOption={option === step.correct} onSelect={setSelected} />)}
      </div>
      {done ? <StepResult options={options} correct={step.correct} selected={selected} notes={step.notes} enabled={enabled} /> : <div className="kq-actions"><button type="button" className="btn primary step-submit-btn" disabled={!selected} onClick={submit}>Yanıtla</button></div>}
    </div>
  );
}

/** Aşamalı vaka: her yanıttan sonra hasta ilerler, son karardan sonra toplu öğrenme notu gelir. */
export default function StagedFeedback({ clinicalCase, selected, isCorrect, hardMode = false, optionOrder = [], onStepAnswer, showSteps = true }) {
  const [answered, setAnswered] = useState(0);
  const enabled = !hardMode;
  const steps = showSteps ? clinicalCase.steps || [] : [];
  const total = steps.length + 1;
  const finished = answered >= steps.length;
  const handleAnswer = useCallback((correct) => { setAnswered((count) => count + 1); onStepAnswer?.({ clinicalCase, isCorrect: correct }); }, [clinicalCase, onStepAnswer]);

  return (
    <div className="kq-feedback" data-pending={finished ? undefined : "true"} data-correct={isCorrect} aria-live="polite">
      <StepResult options={optionOrder} correct={clinicalCase.diagnosis.correct} selected={selected} notes={clinicalCase.optionNotes} enabled={enabled} clues={clinicalCase.evidenceChain.map((item) => item.text)} />
      {!finished && <button className="btn primary" type="button" onClick={event => event.currentTarget.parentNode.querySelectorAll(".kq-next-step").item(answered)?.scrollIntoView({ block: 'start' })}>{answered + 2}. karara geç</button>}
      {steps.slice(0, answered + 1).map((step, index) => <NextStep key={step.question} id={clinicalCase.id} step={step} index={index + 2} total={total} enabled={enabled} onAnswer={handleAnswer} />)}
      {finished ? (
        <>
          <section className="kq-note"><h3>Sınav notu</h3><p><Copy text={clinicalCase.examPearl} enabled={enabled} /></p></section>
          <section className="kq-learn">
            <p><b>Sık hata</b><Copy text={clinicalCase.examTrap} enabled={enabled} /></p>
            <p><b>Yaklaşım ne zaman değişir?</b><Copy text={clinicalCase.whenItChanges} enabled={enabled} /></p>
          </section>
          {clinicalCase.references.length ? <p className="kq-sources">Kaynak: {clinicalCase.references.map((source, index) => <span key={source.url}>{index ? ', ' : ''}<a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></span>)}</p> : <p className="kq-source-status">Bu vaka için kaynak bağlantısı henüz eklenmedi.</p>}
        </>
      ) : null}
    </div>
  );
}
