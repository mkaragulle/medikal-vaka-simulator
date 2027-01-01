import { useEffect, useState } from 'react';
import TusSpotQuestionScreen from './TusSpotQuestionScreen.jsx';

const LEVELS = ['Kolay', 'Orta', 'Zor'];

function TusQuestionGeneratorView({ question, loading, error, branchFilter, branchOptions = [], difficulty, onChangeDifficulty, onChangeBranchFilter, onGenerateQuestion, onSubmitAnswer, tutorMode, hardMode }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!loading) return undefined;
    setSeconds(0);
    const timer = window.setInterval(() => setSeconds((current) => current + 1), 1000);
    return () => window.clearInterval(timer);
  }, [loading]);

  return (
    <section className="page" aria-label="Yeni soru üret">
      <header className="page-head"><h1>Yeni soru üret</h1></header>
      <section className="sheet generator-form">
        <label className="field"><span>Branş</span>
          <select value={branchFilter || 'random'} onChange={(event) => onChangeBranchFilter(event.target.value)} disabled={loading}>
            {branchOptions.some((item) => (item.value ?? item.id ?? item) === 'random') ? null : <option value="random">Rastgele</option>}
            {branchOptions.map((item) => { const value = item.value ?? item.id ?? item; return <option key={value} value={value}>{item.label ?? item.name ?? value}</option>; })}
          </select>
        </label>
        <label className="field"><span>Zorluk</span><select value={difficulty} onChange={(event) => onChangeDifficulty(event.target.value)} disabled={loading}>{LEVELS.map((item) => <option key={item}>{item}</option>)}</select></label>
        <button type="button" className="btn primary" onClick={onGenerateQuestion} disabled={loading}>{loading ? 'Hazırlanıyor…' : question ? 'Yeni soru üret' : 'Soru üret'}</button>
      </section>
      {loading ? <p className="empty" role="status">Soru yazılıyor, {seconds} saniye geçti. Genellikle bir dakikadan kısa sürer.</p> : null}
      {!loading && error ? <p className="form-error" role="alert">{error}</p> : null}
      {!loading && !error && !question ? <p className="empty">Yapay zekâ seçtiğin branşta beş şıklı yeni bir soru yazar. Bu sorular hekim kontrolünden geçmez; şüphelendiğin bilgiyi kaynağından doğrula.</p> : null}
      {!loading && !error && question ? <TusSpotQuestionScreen key={question.id} question={question} onGenerateQuestion={onGenerateQuestion} onSubmitAnswer={onSubmitAnswer} tutorMode={tutorMode} hardMode={hardMode} randomActionLabel="Yeni soru üret" /> : null}
    </section>
  );
}

export default TusQuestionGeneratorView;
