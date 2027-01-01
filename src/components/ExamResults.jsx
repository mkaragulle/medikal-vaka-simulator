import { useState } from 'react';
import { keepUnits } from '../utils/units.js';

const VIEWS = [['all', 'Hepsi'], ['wrong', 'Yanlışlar'], ['blank', 'Boşlar']];
const stateOf = (item) => (item.isCorrect ? 'correct' : item.selected ? 'wrong' : 'blank');
const duration = (total = 0) => `${Math.floor(total / 60)} dk ${Math.floor(total % 60)} sn`;

function ExamResults({ demo = false, membership, member, result, onRestart, onHome, onOpenCase }) {
  const [view, setView] = useState('all');
  const blank = result.review.filter((item) => stateOf(item) === 'blank').length;
  const wrong = result.total - result.correct - blank;
  // TUS'ta dört yanlış bir doğruyu götürür.
  const net = Math.max(0, result.correct - wrong / 4);
  const rows = result.review.map((item, index) => ({ ...item, number: index + 1, state: stateOf(item) })).filter((item) => view === 'all' || item.state === view);

  return (
    <section className="page exam-results" aria-label="Sınav sonucu">
      <header className="page-head">
        <h1>{result.title}: {net.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} net</h1>
        <div className="head-actions"><button type="button" className="btn primary" onClick={onRestart}>{demo ? '20 vakayı tekrar çöz' : member ? 'Bu turu tekrar çöz' : 'Yeni sınav kur'}</button></div>
      </header>
      <p className="result-line"><span data-state="correct">{result.correct} doğru</span><span data-state="wrong">{wrong} yanlış</span><span data-state="blank">{blank} boş</span><span>{duration(result.timeUsedSeconds)}</span></p>
      {wrong > 0 && <button type="button" className="btn" onClick={event => {
        setView('wrong');
        event.currentTarget.parentElement.querySelector('h2')?.scrollIntoView({ block: 'start' });
      }}>Yanlışlarımı incele ({wrong})</button>}
      {membership}
      <div className="results-grid">
        <section className="sheet">
          <header className="sheet-head"><h2>Yanıt kâğıdın</h2>
            <div className="switch" role="group" aria-label="Yanıtları süz">{VIEWS.map(([id, label]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}</div>
          </header>
          <ol className="answers">
            {rows.map((item) => (
              <li key={item.caseId} data-state={item.state}>
                <span className="bubble">{item.number}</span>
                <div>
                  <strong>{item.title}</strong>
                  {item.state === 'wrong' ? <p>Yanıtın: {keepUnits(item.selected)}</p> : null}
                  <p>{item.state === 'correct' ? 'Doğru yanıtladın: ' : 'Doğrusu: '}{keepUnits(item.correctAnswer)}</p>
                  {onOpenCase ? <button type="button" className="link exam-review-open" onClick={() => onOpenCase(item.caseId)}>Açıklamasını gör</button> : null}
                </div>
              </li>
            ))}
          </ol>
          {!rows.length ? <p className="empty">Bu grupta soru yok.</p> : null}
        </section>
        <section className="sheet">
          <h2>Branşlara göre</h2>
          <ul className="branch-scores">{result.branchBreakdown.map((item) => <li key={item.branchId}><span>{item.branchName}</span><b>{item.correct} / {item.total}</b></li>)}</ul>
        </section>
      </div>
    </section>
  );
}

export default ExamResults;
