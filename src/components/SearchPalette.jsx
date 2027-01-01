import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { calculators } from '../utils/medicalCalculators.js';
import { labReferences } from '../data/labReferences.js';
import { antidotes } from '../data/antidotes.js';
import { fold, matches } from '../utils/searchText.js';

const LIMIT = 6;

/** Ctrl K: sayfa, branş, vaka, hesaplayıcı, lab değeri ve antidot tek yerden. */
function SearchPalette({ cases, branches, pages, onClose, onOpenCase, onOpenBranch, onOpenTool }) {
  const ref = useRef(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const deferred = useDeferredValue(query.trim());

  useEffect(() => { ref.current.showModal(); }, []);

  const names = useMemo(() => Object.fromEntries(branches.map((branch) => [branch.id, branch.name])), [branches]);
  const caseIndex = useMemo(() => cases.map((item) => ({ item, title: fold(item.title), text: fold([item.title, item.question, item.learningTarget, item.clinicalFocus, item.diagnosis?.correct].join(' ')) })), [cases]);
  const groups = useMemo(() => {
    const has = (text) => matches(fold(text), deferred);
    const list = [
      ['Sayfalar', pages.filter((page) => !deferred || has(page.label)).map((page) => ({ key: page.id, label: page.label, icon: page.icon, run: page.onClick }))],
      ['Branşlar', !deferred ? [] : branches.filter((branch) => has(branch.name)).map((branch) => ({ key: branch.id, label: branch.name, icon: 'Stethoscope', run: () => onOpenBranch(branch.id) }))],
      ['Hesaplayıcılar', !deferred ? [] : calculators.filter((item) => has(`${item.name} ${item.keywords}`)).map((item) => ({ key: item.id, label: item.name, icon: 'Gauge', run: () => onOpenTool('calc', item.id) }))],
      ['Lab değerleri', deferred.length < 2 ? [] : Object.values(labReferences).flat().filter((row) => has(row[0])).map(([name, range, unit]) => ({ key: name, label: name, hint: `${range} ${unit}`, icon: 'FlaskConical', run: () => onOpenTool('labs', name) }))],
      ['Antidotlar', deferred.length < 2 ? [] : antidotes.filter((row) => has(`${row[0]} ${row[1]}`)).map(([agent, remedy]) => ({ key: agent, label: agent, hint: remedy, icon: 'ShieldPlus', run: () => onOpenTool('antidotes', agent) }))],
      ['Vakalar', deferred.length < 2 ? [] : caseIndex.filter((entry) => matches(entry.text, deferred)).sort((a, b) => Number(matches(b.title, deferred)) - Number(matches(a.title, deferred))).slice(0, 12).map(({ item }) => ({ key: item.id, label: item.title, hint: names[item.branchId], icon: 'ClipboardList', run: () => onOpenCase(item.id) }))],
    ];
    return list.map(([title, rows]) => [title, title === 'Vakalar' || title === 'Sayfalar' ? rows : rows.slice(0, LIMIT)]).filter(([, rows]) => rows.length);
  }, [branches, caseIndex, deferred, names, onOpenBranch, onOpenCase, onOpenTool, pages]);
  const flat = groups.flatMap(([, rows]) => rows);
  const current = Math.min(index, Math.max(0, flat.length - 1));

  useEffect(() => { ref.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [current, groups]);

  const run = (row) => { onClose(); row.run(); };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setIndex(Math.min(current + 1, flat.length - 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setIndex(Math.max(current - 1, 0)); }
    if (event.key === 'Enter' && flat[current]) { event.preventDefault(); run(flat[current]); }
  };
  let position = -1;
  return (
    <dialog ref={ref} className="palette" aria-label="Ara" onClose={onClose} onMouseDown={(event) => { if (event.target === ref.current) onClose(); }}>
      <div className="palette-in">
        <label className="palette-box"><Icon name="Search" size={21} /><input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setIndex(0); }} onKeyDown={onKeyDown} placeholder="Vaka, branş, hesaplayıcı veya lab değeri ara" aria-label="Uygulamada ara" role="combobox" aria-expanded="true" aria-controls="palette-list" autoComplete="off" autoFocus /></label>
        <div className="palette-list" id="palette-list" role="listbox" aria-label="Sonuçlar">
          {groups.map(([title, rows]) => (
            <div key={title} role="group" aria-label={title}>
              <p>{title}</p>
              {rows.map((row) => { position += 1; const own = position; return (
                <button key={row.key} type="button" role="option" aria-selected={own === current} tabIndex={-1} onPointerMove={() => { if (own !== current) setIndex(own); }} onClick={() => run(row)}><Icon name={row.icon} size={19} /><span>{row.label}</span>{row.hint ? <small>{row.hint}</small> : null}</button>
              ); })}
            </div>
          ))}
          {!flat.length ? <p className="palette-none">“{query}” için sonuç yok.</p> : null}
        </div>
      </div>
    </dialog>
  );
}

export default SearchPalette;
