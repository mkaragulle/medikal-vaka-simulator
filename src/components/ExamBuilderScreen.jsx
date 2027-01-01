import { useMemo, useState } from 'react';
import { Icon } from './ui.jsx';
import { buildAdaptiveExam } from '../utils/adaptiveExam.js';

const COUNTS = [5, 10, 20, 40, 100];
const PACES = [[60, '60 sn'], [90, '90 sn'], [120, '2 dk']];
const LEVELS = ['Kolay', 'Orta', 'Zor'];

function Choice({ active, onClick, disabled, children }) {
  return <button type="button" className="choice" aria-pressed={active} onClick={onClick} disabled={disabled}>{children}</button>;
}

function ExamBuilderScreen({ cases, branches, solvedIds, dueIds, wrongIds, matchesLevel, onStart, defaults = {}, progress }) {
  const [branchIds, setBranchIds] = useState([]);
  const [level, setLevel] = useState('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [source, setSource] = useState('unsolved');
  const [count, setCount] = useState(defaults.examCount ?? 10);
  const [pace, setPace] = useState(defaults.examPace ?? 90);
  const [instant, setInstant] = useState(defaults.examInstant ?? false);

  const sources = [
    ['adaptive', 'Bana göre'],
    ['unsolved', 'Çözmediklerim'],
    ['all', 'Tüm sorular'],
    ['wrong', `Yanlışlarım (${wrongIds.size})`, !wrongIds.size],
    ['due', `Tekrar zamanı gelenler (${dueIds.size})`, !dueIds.size],
  ];

  const pool = useMemo(() => cases.filter((item) => (
    (!branchIds.length || branchIds.includes(item.branchId))
    && (level === 'all' || matchesLevel(item, level))
    && (!urgentOnly || matchesLevel(item, 'Acil'))
    && (source !== 'unsolved' || !solvedIds.has(item.id))
    && (source !== 'wrong' || wrongIds.has(item.id))
    && (source !== 'due' || dueIds.has(item.id))
  )), [branchIds, cases, dueIds, level, urgentOnly, matchesLevel, solvedIds, source, wrongIds]);

  const total = Math.min(count, pool.length);
  const toggleBranch = (id) => setBranchIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const start = () => {
    const questions = source === 'adaptive' ? buildAdaptiveExam({ cases: pool, branches, progress, dueIds, wrongIds, solvedIds, count }) : pool;
    const title = source === 'adaptive' ? 'Bana göre sınav' : branchIds.length === 1 ? `${branches.find((branch) => branch.id === branchIds[0])?.name} sınavı` : 'Karma sınav';
    onStart(questions, { count, secondsPerQuestion: pace, instantFeedback: instant, title });
  };

  const fresh = () => { const unsolved = cases.filter((item) => !solvedIds.has(item.id)); return unsolved.length ? unsolved : cases; };
  const presets = [
    ['Target', solvedIds.size ? 'Bana göre' : 'Seviyeni ölç', solvedIds.size ? '10 soru, 15 dakika. Yanlışlarına öncelik ver.' : '10 karma soruyla başla · 15 dakika', () => onStart(buildAdaptiveExam({ cases, branches, progress, dueIds, wrongIds, solvedIds, count: 10 }), { count: 10, secondsPerQuestion: 90, instantFeedback: instant, title: 'Bana göre sınav' })],
    ['Zap', 'Hızlı tur', '5 yeni soru, açıklama her sorudan sonra.', () => onStart(fresh(), { count: 5, secondsPerQuestion: 90, instantFeedback: true, title: 'Hızlı tur' })],
    ['Stopwatch', 'Uzun deneme', Math.min(fresh().length, 100) + ' soru · ' + Math.round(Math.min(fresh().length, 100) * 1.5) + ' dk. Sonuç en sonda.', () => onStart(fresh(), { count: 100, secondsPerQuestion: 90, instantFeedback: false, title: 'Uzun deneme' })],
  ];

  return (
    <section className="page" aria-label="Sınav">
      <header className="page-head"><h1>Sınav</h1></header>
      <ul className="next-steps" aria-label="Hazır sınavlar">
        {presets.map(([icon, title, detail, action], index) => <li key={title}><button type="button" onClick={action} data-main={index === 0 || undefined}><Icon name={icon} size={24} /><strong>{title}</strong><span>{detail}</span></button></li>)}
      </ul>
      <section className="sheet exam-builder">
        <h2>Kendin ayarla</h2>
        <fieldset>
          <legend>Branşlar</legend>
          <div className="choices">
            <Choice active={!branchIds.length} onClick={() => setBranchIds([])}>Hepsi</Choice>
            {branches.map((branch) => <Choice key={branch.id} active={branchIds.includes(branch.id)} onClick={() => toggleBranch(branch.id)}>{branch.name}</Choice>)}
          </div>
        </fieldset>

        <fieldset>
          <legend>Sorular</legend>
          <div className="choices">
            {sources.map(([id, label, disabled]) => <Choice key={id} active={source === id} disabled={disabled} onClick={() => setSource(id)}>{label}</Choice>)}
          </div>
          {source === 'adaptive' ? <p className="choice-note">Zamanı gelen tekrarların ve yanlışların öne alınır, kalan sorular daha çok zayıf branşlarından seçilir.</p> : null}
        </fieldset>

        <div className="exam-builder-grid">
          <fieldset>
            <legend>Zorluk</legend>
            <label className="check"><input type="checkbox" checked={urgentOnly} onChange={event => setUrgentOnly(event.target.checked)} /> Yalnız acil vakalar</label>
            <div className="choices">
              <Choice active={level === 'all'} onClick={() => setLevel('all')}>Karışık</Choice>
              {LEVELS.map((item) => <Choice key={item} active={level === item} onClick={() => setLevel(item)}>{item}</Choice>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Soru sayısı</legend>
            <div className="choices">{COUNTS.map((item) => <Choice key={item} active={count === item} onClick={() => setCount(item)}>{item}</Choice>)}</div>
          </fieldset>
          <fieldset>
            <legend>Soru başına süre</legend>
            <div className="choices">{PACES.map(([value, label]) => <Choice key={value} active={pace === value} onClick={() => setPace(value)}>{label}</Choice>)}</div>
          </fieldset>
          <fieldset>
            <legend>Açıklamalar</legend>
            <div className="choices">
              <Choice active={!instant} onClick={() => setInstant(false)}>Sınav sonunda</Choice>
              <Choice active={instant} onClick={() => setInstant(true)}>Her sorudan sonra</Choice>
            </div>
          </fieldset>
        </div>

        <div className="exam-builder-foot" data-summary>
          <p role="status">{pool.length ? <><strong>{total} soru, {Math.round((total * pace) / 60)} dakika.</strong> Bu seçime uyan {pool.length} soru var.</> : 'Bu seçime uyan soru yok. Filtreleri genişlet.'}</p>
          <button type="button" className="btn primary" disabled={!pool.length} onClick={start}>
            Sınavı başlat
          </button>
        </div>
      </section>
    </section>
  );
}

export default ExamBuilderScreen;
