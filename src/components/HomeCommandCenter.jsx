import { memo, useMemo } from 'react';
import { Icon, BranchIcon } from './ui.jsx';
import { dayKey, recentDays, studyStreak } from '../utils/studyProgress.js';

const GROUPS = [
  ['Temel bilimler', ['anatomy', 'physiology', 'histology-embryology', 'medical-biochemistry', 'medical-microbiology', 'medical-pathology', 'medical-pharmacology']],
  ['Klinik bilimler', ['internal-medicine', 'pediatrics', 'general-surgery', 'obstetrics-gynecology', 'minor-rotations']],
  ['Karma', ['tus-spot-olgular']],
];
const R = 54;
const LENGTH = 2 * Math.PI * R;

export function GoalRing({ value, goal }) {
  const share = Math.min(1, value / goal);
  return (
    <div className="ring" role="img" aria-label={`Bugün ${value} soru çözdün, hedef ${goal}`}>
      <svg viewBox="0 0 124 124" aria-hidden="true"><circle cx="62" cy="62" r={R} /><circle cx="62" cy="62" r={R} className="ring-value" strokeDasharray={`${share * LENGTH} ${LENGTH}`} /></svg>
      <p><b>{value}</b><span>/ {goal} soru</span></p>
    </div>
  );
}

function HomeCommandCenter({ isPlus, demo, name, progress, goal, examDays, branches, cases, solvedIds, dueCount = 0, wrongCount = 0, lastCase, onStartReview, onOpenReview, onOpenCase, onOpenExam, onStartAdaptive, onSelectBranch, onPreloadBranch }) {
  const byBranch = useMemo(() => {
    const result = {};
    cases.forEach((item) => {
      const row = result[item.branchId] || (result[item.branchId] = { total: 0, solved: 0 });
      row.total += 1;
      if (solvedIds.has(item.id)) row.solved += 1;
    });
    return result;
  }, [cases, solvedIds]);
  const known = new Set(GROUPS.flatMap((group) => group[1]));
  const groups = [GROUPS[0], GROUPS[1], [GROUPS[2][0], [...GROUPS[2][1], ...branches.map((branch) => branch.id).filter((id) => !known.has(id))]]]
    .map(([title, ids]) => [title, ids.map((id) => branches.find((branch) => branch.id === id)).filter(Boolean)])
    .filter(([, list]) => list.length);
  const today = progress.days[dayKey()] || 0;
  const streak = studyStreak(progress);
  const week = recentDays(progress, 7);
  const peak = Math.max(goal, ...week.map((day) => day.value));
  const left = Math.max(0, goal - today);
  // En gerekli iş başta: önce zamanı gelen tekrar, yoksa kalınan vaka.
  const steps = [
    ['BookOpen', lastCase ? 'Kaldığın vakaya dön' : 'İlk vakanı çöz', lastCase?.title || 'Öyküyü oku, tetkik iste, yanıtla', () => onOpenCase((lastCase || cases[0]).id)],
    ['Target', demo ? '10 vaka çöz' : solvedIds.size ? 'Bana göre 10 soru' : 'Seviyeni ölç', demo ? '10 soru · 15 dakika' : !isPlus ? 'Plus · Kişisel deneme' : solvedIds.size ? 'Yanlışların ve zayıf branşlarından, 15 dakika' : '10 soru · 15 dakika', onStartAdaptive],
    dueCount ? ['RotateCcw', `${dueCount} soruyu tekrar et`, 'Zamanı geldi', onStartReview]
      : wrongCount ? ['RotateCcw', 'Yanlışlarına bak', `${wrongCount} soru birikti`, onOpenReview]
        : demo ? ['Stopwatch', '20 vakayı çöz', 'Süresiz çalışma', onOpenExam]
        : ['Stopwatch', 'Sınavını kendin kur', isPlus ? 'Branş, zorluk, soru sayısı ve süre' : 'Plus · Branş ve zorluk seçimi', onOpenExam],
  ];
  if (dueCount) steps.unshift(steps.pop());
  steps[0].push(true);

  return (
    <section className="page" id="dashboard" aria-label="Ana sayfa">
      <section className="today">
        <div className="today-copy">
          <h1>{name ? `Merhaba ${name.split(' ')[0]}` : 'Merhaba'}</h1>
          <p>{left ? (today ? `Bugünkü hedefine ${left} soru kaldı.` : `Bugünkü hedefin ${goal} soru.`) : 'Bugünkü hedefini tamamladın.'}{examDays !== null ? ` Sınavına ${examDays ? `${examDays} gün var` : 'bugün giriyorsun'}.` : ''}</p>
        </div>
        {week.some((day) => day.value) ? <div className="today-week" role="img" aria-label={`Son yedi günde ${week.reduce((sum, day) => sum + day.value, 0)} soru`}>
          <p>{streak ? <><Icon name="Zap" size={18} /><b>{streak} gün</b> üst üste çalıştın</> : 'Son yedi gün'}</p>
          <div>{week.map((day) => <span key={day.key} data-today={day.key === dayKey() || undefined} title={`${day.value} soru`}><i style={{ height: `${day.value ? Math.max(8, (day.value / peak) * 100) : 0}%` }} data-done={day.value >= goal || undefined} /><small>{new Date(day.time).toLocaleDateString('tr-TR', { weekday: 'short' })}</small></span>)}</div>
        </div> : null}
        <GoalRing value={today} goal={goal} />
      </section>

      <ul className="next-steps" aria-label="Çalışmaya başla">
        {steps.map(([icon, title, detail, action, main]) => (
          <li key={title}><button type="button" onClick={action} data-main={main || undefined}><Icon name={icon} size={24} /><strong>{title}</strong><span>{detail}</span></button></li>
        ))}
      </ul>

      <div className="branch-groups" id="branches">
        {groups.map(([title, list]) => (
          <section key={title}>
            <h2>{title}</h2>
            <ul>
              {list.map((branch) => {
                const { total = 0, solved = 0 } = byBranch[branch.id] || {};
                return (
                  <li key={branch.id}>
                    <button type="button" className="branch-row" data-branch={branch.id} onPointerEnter={() => onPreloadBranch?.(branch.id)} onFocus={() => onPreloadBranch?.(branch.id)} onClick={() => onSelectBranch(branch.id)}>
                      <BranchIcon branchId={branch.id} size={46} />
                      <strong>{branch.name}</strong>
                      <small>{solved ? `${solved} / ${total}` : `${total} soru`}</small>
                      {solved ? <i aria-hidden="true"><u style={{ width: `${(solved / total) * 100}%` }} /></i> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

export default memo(HomeCommandCenter);
