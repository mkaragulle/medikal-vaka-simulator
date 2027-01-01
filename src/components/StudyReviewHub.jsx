import { useMemo, useState } from 'react';
import { Icon } from './ui.jsx';
import { NotesList, ReviewPlan } from './StudyTools.jsx';

const PAGE = 20;
const dateText = (time) => (time ? new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(new Date(time)) : '');

function StudyReviewHub({ wrongAnswers = [], progress, cases, branches, dueCount, onStartReview, onStartWrongExam, onOpenCase, onRemoveCase, onClearAll, onOpenPearlStudy, savedCases = [], onToggleSaved }) {
  const [tab, setTab] = useState('wrong');
  const [query, setQuery] = useState('');
  const [branchId, setBranchId] = useState('all');
  const [visible, setVisible] = useState(PAGE);
  const [confirming, setConfirming] = useState(false);
  const present = useMemo(() => [...new Map(wrongAnswers.map((item) => [item.branchId || item.branchName, item.branchName || 'Diğer'])).entries()], [wrongAnswers]);
  const rows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('tr');
    return wrongAnswers.filter((item) => (branchId === 'all' || (item.branchId || item.branchName) === branchId)
      && (!needle || [item.title, item.questionPreview, item.branchName].filter(Boolean).join(' ').toLocaleLowerCase('tr').includes(needle)));
  }, [branchId, query, wrongAnswers]);

  return (
    <section className="page" aria-label="Tekrar">
      <header className="page-head"><h1>Tekrar</h1></header>
      <div className="review-grid">
        <section className="sheet review-plan">
          <ReviewPlan progress={progress} dueCount={dueCount} onStartReview={onStartReview} />
        </section>
        <section className="sheet" id="wrong-answers-section">
          <div className="switch" role="group" aria-label="Liste">{[['wrong', 'Yanlışlarım', wrongAnswers.length], ['saved', 'Kaydedilenler', savedCases.length], ['notes', 'Notlarım']].map(([id, label, count]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}{count ? <small>{count}</small> : null}</button>)}</div>
          {tab === 'notes' ? <NotesList cases={cases} onOpenCase={onOpenCase} /> : tab === 'saved' ? (savedCases.length ? <ul className="rows">{savedCases.map((item) => <li key={item.id}><button type="button" className="row-main" onClick={() => onOpenCase(item.id)}><strong>{item.title}</strong><span>{branches.find((branch) => branch.id === item.branchId)?.name}</span></button><button type="button" className="icon-btn" onClick={() => onToggleSaved(item.id)} aria-label={`${item.title}: kayıttan çıkar`} title="Kayıttan çıkar"><Icon name="X" /></button></li>)}</ul> : <p className="empty">Vaka çözerken “Kaydet” dediğin sorular burada durur.</p>) : <>
          <header className="sheet-head">
            {wrongAnswers.length > 1 ? <button type="button" className="btn primary" onClick={() => onStartWrongExam(rows)} disabled={!rows.length}>{rows.length > 20 ? 'İlk 20’sini çöz' : `${rows.length} soruyu çöz`}</button> : null}
          </header>
          {wrongAnswers.length ? (
            <>
              <div className="filter-bar">
                <label className="search"><Icon name="Search" size={18} /><input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setVisible(PAGE); }} placeholder="Yanlışlarında ara" aria-label="Yanlışlarında ara" /></label>
                <select value={branchId} onChange={(event) => { setBranchId(event.target.value); setVisible(PAGE); }} aria-label="Branş">
                  <option value="all">Bütün branşlar</option>
                  {present.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </div>
              <ul className="rows">
                {rows.slice(0, visible).map((item) => (
                  <li key={item.caseId}>
                    <button type="button" className="row-main" onClick={() => onOpenCase(item)}>
                      <strong>{item.title || item.questionPreview || 'Kayıtlı soru'}</strong>
                      <span>{[item.branchName, dateText(item.lastWrongAt || item.createdAt), item.attempts > 1 ? `${item.attempts} kez yanlış` : ''].filter(Boolean).join(', ')}</span>
                    </button>
                    <button type="button" className="icon-btn" onClick={() => onRemoveCase(item)} aria-label={`${item.title || 'Soru'}: listeden çıkar`} title="Listeden çıkar"><Icon name="X" /></button>
                  </li>
                ))}
              </ul>
              {!rows.length ? <p className="empty">Bu aramaya uyan yanlış yok.</p> : null}
              <div className="sheet-foot">
                {rows.length > visible ? <button type="button" className="btn" onClick={() => setVisible((current) => current + PAGE)}>{rows.length - visible} soru daha</button> : null}
                {confirming
                  ? <span className="confirm">Bütün liste silinsin mi? <button type="button" className="link danger" onClick={() => { onClearAll(); setConfirming(false); }}>Evet, sil</button> <button type="button" className="link" onClick={() => setConfirming(false)}>Vazgeç</button></span>
                  : <button type="button" className="link" onClick={() => setConfirming(true)}>Listeyi temizle</button>}
              </div>
            </>
          ) : <p className="empty">Yanlış yaptığın sorular burada birikir. Şimdilik boş; beklerken <button type="button" className="link" onClick={() => onOpenPearlStudy({ filter: 'all', branchFilter: 'all' })}>hap kartlara</button> bakabilirsin.</p>}</>}
        </section>
      </div>
    </section>
  );
}

export default StudyReviewHub;
