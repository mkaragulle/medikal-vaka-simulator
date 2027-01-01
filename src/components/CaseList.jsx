import { memo, useEffect, useState } from 'react';
import { Icon } from './ui.jsx';

const PAGE_SIZE = 30;

function getCaseListTitle(item) {
  const title = [item.cardTitle, item.listTitle, item.title, item.learningTarget, item.clinicalFocus, item.question].map((value) => String(value || '').trim()).find(Boolean) || 'Spot soru';
  return title.length > 96 ? `${title.slice(0, 93).trim()}…` : title;
}

function CaseList({ cases, selectedCaseId, onSelectCase, solvedCaseIds = new Set() }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [openOnly, setOpenOnly] = useState(false);
  const shown = openOnly ? cases.filter((item) => !solvedCaseIds.has(item.id)) : cases;
  const firstId = cases[0]?.id;
  useEffect(() => { setVisible(PAGE_SIZE); }, [firstId, cases.length]);

  return (
    <>
      {cases.some((item) => solvedCaseIds.has(item.id)) ? <label className="check"><input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} /> Yalnız çözmediklerim</label> : null}
      {shown.length ? null : <p className="empty">Bu branştaki bütün soruları çözdün.</p>}
      <ul className="kq-caselist">
        {shown.slice(0, visible).map((item) => {
          return (
            <li key={item.id}>
              <button type="button" onClick={() => onSelectCase(item.id)} aria-current={item.id === selectedCaseId ? 'true' : undefined}>
                <i data-done={solvedCaseIds.has(item.id) || undefined}>{solvedCaseIds.has(item.id) ? <Icon name="Check" size={15} strokeWidth={2.6} /> : null}</i>
                <strong>{getCaseListTitle(item)}{solvedCaseIds.has(item.id) ? <span className="kq-visually-hidden">, çözüldü</span> : null}</strong>
                <span>{item.difficultyTag || item.difficulty}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {shown.length > visible ? <button type="button" className="btn" onClick={() => setVisible((current) => current + PAGE_SIZE * 2)}>Daha fazla göster ({shown.length - visible})</button> : null}
    </>
  );
}

export default memo(CaseList);
