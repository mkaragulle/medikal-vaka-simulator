import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { calculatorGroups, calculators, interpretBloodGas, readCalculator } from '../utils/medicalCalculators.js';
import { labReferences } from '../data/labReferences.js';
import { fold, matches } from '../utils/searchText.js';
import { keepUnits, unitConversions } from '../utils/units.js';
import { antidotes } from '../data/antidotes.js';
import { localBackend } from '../services/localBackend.js';
import { focusTimer, useFocusTimer } from '../utils/focusTimer.js';
import { upcomingReviews } from '../utils/studyProgress.js';

const TABS = [['calc', 'Hesaplayıcılar', 'Calculator'], ['gas', 'Kan gazı', 'Wind'], ['labs', 'Lab değerleri', 'FlaskConical'], ['units', 'Birim çevir', 'Swap'], ['antidotes', 'Antidotlar', 'ShieldPlus'], ['search', 'Vaka ara', 'Search'], ['focus', 'Odak sayacı', 'Timer'], ['notes', 'Notlarım', 'Notes']];


function Field({ field, value, onChange }) {
  const id = `tool-${field.id}`;
  if (field.type === 'check') {
    return (
      <label className="tool-check" htmlFor={id}>
        <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />
        <span>{field.label}</span>
        <b>{field.points > 0 ? '+' : '−'}{String(Math.abs(field.points)).replace('.', ',')}</b>
      </label>
    );
  }
  return (
    <label className="tool-field" htmlFor={id}>
      <span>{field.label}{field.optional ? <em> (isteğe bağlı)</em> : null}</span>
      {field.type === 'select' ? (
        <select id={id} value={value ?? field.options[0][0]} onChange={(event) => onChange(event.target.value)}>
          {field.options.map(([optionValue, label]) => <option key={optionValue} value={optionValue}>{label}</option>)}
        </select>
      ) : (
        <span className="tool-input" data-unit={field.unit ? true : undefined}>
          <input id={id} type={field.type === 'date' ? 'date' : 'text'} inputMode={field.type === 'date' ? undefined : 'decimal'} autoComplete="off" value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
          {field.unit ? <i>{field.unit}</i> : null}
        </span>
      )}
    </label>
  );
}

function Calculators({ initialItem }) {
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(initialItem || null);
  const [values, setValues] = useState({});
  const active = calculators.find((item) => item.id === activeId);

  if (active) {
    const { result, error } = readCalculator(active, values);
    const update = (field, value) => setValues((current) => {
      const next = { ...current, [field.id]: value };
      if (value && active.exclusive?.includes(field.id)) active.exclusive.forEach((id) => { if (id !== field.id) next[id] = false; });
      return next;
    });
    return (
      <div className="tool-calc">
        <button type="button" className="tool-back" onClick={() => { setActiveId(null); setValues({}); }}><Icon name="ArrowLeft" size={16} /> Tüm hesaplayıcılar</button>
        <h3>{active.name}</h3>
        <div className={active.fields[0].type === 'check' ? 'tool-checks' : 'tool-fields'}>
          {active.fields.map((field) => <Field key={field.id} field={field} value={values[field.id]} onChange={(value) => update(field, value)} />)}
        </div>
        <div className="tool-result" role="status">
          {error ? <p className="tool-error">{error}</p> : result ? (
            <>
              <strong>{result.value}{result.unit ? <small>{result.unit}</small> : null}</strong>
              <p>{keepUnits(result.note)}</p>
              {result.details.length ? <ul>{result.details.map((line) => <li key={line}>{keepUnits(line)}</li>)}</ul> : null}
            </>
          ) : <p>Sonuç için değerleri gir.</p>}
        </div>
        <p className="tool-formula"><b>Formül:</b> {active.formula}</p>
      </div>
    );
  }

  const visible = calculators.filter((item) => matches(fold(`${item.name} ${item.keywords}`), query));
  return (
    <>
      <SearchBox value={query} onChange={setQuery} label="Hesaplayıcı ara" placeholder="Örn. anyon açığı, GKS, Wells" />
      {calculatorGroups.map((group, index) => {
        const items = visible.filter((item) => item.group === index);
        return items.length ? (
          <section key={group} className="tool-group">
            <h3>{group}</h3>
            <div className="tool-list">{items.map((item) => <button key={item.id} type="button" onClick={() => { setActiveId(item.id); setValues({}); }}><span>{item.name}</span><Icon name="ArrowRight" size={15} /></button>)}</div>
          </section>
        ) : null;
      })}
      {!visible.length ? <p className="tool-empty">Bu adla bir hesaplayıcı yok.</p> : null}
    </>
  );
}

const GAS_FIELDS = [
  { id: 'ph', label: 'pH', unit: '', min: 6.5, max: 8 }, { id: 'co2', label: 'PaCO₂', unit: 'mmHg', min: 5, max: 150 }, { id: 'hco3', label: 'HCO₃', unit: 'mmol/L', min: 1, max: 60 },
  { id: 'na', label: 'Na', unit: 'mmol/L', min: 90, max: 200, optional: true }, { id: 'cl', label: 'Cl', unit: 'mmol/L', min: 50, max: 160, optional: true }, { id: 'alb', label: 'Albumin', unit: 'g/dL', min: 0.5, max: 7, optional: true },
].map((field) => ({ ...field, type: 'number' }));
const GAS_CALCULATOR = { fields: GAS_FIELDS, compute: interpretBloodGas };

function BloodGas() {
  const [values, setValues] = useState({});
  const { result, error } = readCalculator(GAS_CALCULATOR, values);
  return (
    <div className="tool-calc">
      <h3>Kan gazını adım adım yorumla</h3>
      <div className="tool-fields">{GAS_FIELDS.map((field) => <Field key={field.id} field={field} value={values[field.id]} onChange={(value) => setValues((current) => ({ ...current, [field.id]: value }))} />)}</div>
      <button type="button" className="tool-link" onClick={() => setValues({ ph: '7,20', co2: '23', hco3: '9', na: '138', cl: '100' })}>Örnek vakayla dene</button>
      <div className="tool-result" role="status">
        {error ? <p className="tool-error">{error}</p> : result ? (
          <>
            <strong className="is-text">{result.title}</strong>
            <dl>{result.steps.map((step) => <div key={step.title} className={step.tone === 'warn' ? 'is-warn' : ''}><dt>{step.title}</dt><dd>{keepUnits(step.text)}</dd></div>)}</dl>
          </>
        ) : <p>pH, PaCO₂ ve HCO₃ gir. Na ve Cl eklersen anyon açığı da hesaplanır.</p>}
      </div>
    </div>
  );
}

function SearchBox({ value, onChange, label, placeholder, autoFocus = false }) {
  return (
    <div className="tool-search">
      <Icon name="Search" size={17} />
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} aria-label={label} placeholder={placeholder} autoComplete="off" autoFocus={autoFocus} />
    </div>
  );
}

function Labs({ initialItem }) {
  const [query, setQuery] = useState(initialItem || '');
  const groups = Object.entries(labReferences)
    .map(([group, rows]) => [group, rows.filter((row) => matches(fold(`${group} ${row.join(' ')}`), query))])
    .filter(([, rows]) => rows.length);
  return (
    <>
      <SearchBox value={query} onChange={setQuery} label="Lab testi ara" placeholder="Örn. ferritin, PaCO₂, TSH" />
      <p className="tool-note">Erişkin için yaklaşık aralıklar. Laboratuvara göre değişir.</p>
      {groups.map(([group, rows]) => (
        <section key={group} className="tool-group">
          <h3>{group}</h3>
          <table className="tool-table"><tbody>{rows.map(([name, range, unit, note]) => <tr key={name}><th scope="row">{name}{note ? <small>{note}</small> : null}</th><td>{range}</td><td className="tool-unit">{unit}</td></tr>)}</tbody></table>
        </section>
      ))}
      {!groups.length ? <p className="tool-empty">Bu test listede yok.</p> : null}
    </>
  );
}

function CaseSearch({ cases, branches, solvedIds, onOpenCase }) {
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const names = useMemo(() => Object.fromEntries(branches.map((branch) => [branch.id, branch.name])), [branches]);
  const index = useMemo(() => cases.map((item) => ({
    item,
    title: fold(item.title),
    text: fold([item.title, item.question, item.chiefComplaint, item.learningTarget, item.clinicalFocus, item.relatedBranch, item.diagnosis?.correct].join(' ')),
  })), [cases]);
  const hits = useMemo(() => (deferred.trim().length < 2 ? [] : index
    .filter((entry) => matches(entry.text, deferred))
    .sort((a, b) => Number(matches(b.title, deferred)) - Number(matches(a.title, deferred)))), [deferred, index]);
  return (
    <>
      <SearchBox value={query} onChange={setQuery} label="Tüm vakalarda ara" placeholder="Örn. hiperkalemi, menenjit, lityum" autoFocus />
      <p className="tool-note" role="status">{deferred.trim().length < 2 ? `${cases.length.toLocaleString('tr-TR')} soruda başlık, konu ve yanıta göre arar.` : `${hits.length} sonuç${hits.length > 40 ? ', ilk 40’ı gösteriliyor' : ''}`}</p>
      <div className="tool-hits">{hits.slice(0, 40).map(({ item }) => (
        <button key={item.id} type="button" onClick={() => onOpenCase(item.id)}>
          <small>{names[item.branchId]}{solvedIds.has(item.id) ? ', çözüldü' : ''}</small>
          <span>{item.title || item.question}</span>
        </button>
      ))}</div>
    </>
  );
}

function Units() {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState({ from: '100', to: '' });
  const row = unitConversions[index];
  const parse = (text) => Number(String(text).trim().replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.'));
  const show = (value, digits) => (Number.isFinite(value) ? value.toLocaleString('tr-TR', { maximumFractionDigits: digits, useGrouping: false }) : '');
  const from = values.to === '' ? values.from : show(row.back(parse(values.to)), 1);
  const to = values.to !== '' ? values.to : values.from === '' ? '' : show(row.forward(parse(values.from)), row.digits);
  const input = (label, unit, value, onChange) => <label className="tool-field"><span>{label}</span><span className="tool-input" data-unit><input type="text" inputMode="decimal" autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} /><i>{unit}</i></span></label>;
  return (
    <div className="tool-calc">
      <h3>Birim çevir</h3>
      <label className="tool-field"><span>Ölçüm</span><select value={index} onChange={(event) => { setIndex(Number(event.target.value)); setValues({ from: '100', to: '' }); }}>{unitConversions.map((item, position) => <option key={item.name} value={position}>{item.name}</option>)}</select></label>
      <div className="unit-pair">{input('Geleneksel', row.from, from, (value) => setValues({ from: value, to: '' }))}<b aria-hidden="true">=</b>{input(row.to === 'kg' || row.to === '°C' ? 'Metrik' : 'SI birimi', row.to, to, (value) => setValues(value === '' ? { from: '', to: '' } : { from: '', to: value }))}</div>
      <p className="tool-note">İki kutudan birini değiştir, diğeri kendiliğinden hesaplanır.</p>
    </div>
  );
}

function Antidotes({ initialItem }) {
  const [query, setQuery] = useState(initialItem || '');
  const rows = antidotes.filter((row) => matches(fold(row.join(' ')), query));
  return (
    <>
      <SearchBox value={query} onChange={setQuery} label="Etken veya antidot ara" placeholder="Örn. parasetamol, fomepizol" />
      <ul className="antidotes">{rows.map(([agent, remedy, note]) => <li key={agent}><span>{agent}</span><div><strong>{remedy}</strong>{note ? <small>{keepUnits(note)}</small> : null}</div></li>)}</ul>
      {!rows.length ? <p className="tool-empty">Listede yok.</p> : null}
    </>
  );
}

const FOCUS_LENGTHS = [[25, 5], [50, 10], [90, 20]];
function Focus() {
  const timer = useFocusTimer();
  const untouched = !timer.running && timer.phase === 'work' && timer.left === timer.total;
  return (
    <div className="focus" data-phase={timer.phase}>
      <h3>{timer.phase === 'work' ? 'Odaklan' : 'Mola ver'}</h3>
      <p className="focus-clock" role="timer">{timer.label}</p>
      <i className="focus-bar" aria-hidden="true"><u style={{ width: `${(1 - timer.left / timer.total) * 100}%` }} /></i>
      <div className="head-actions">
        <button type="button" className="btn primary" onClick={timer.running ? focusTimer.pause : focusTimer.start}>{timer.running ? 'Duraklat' : untouched ? 'Başlat' : 'Sürdür'}</button>
        <button type="button" className="btn" onClick={focusTimer.reset} disabled={untouched}>Baştan al</button>
      </div>
      <div className="segmented" role="group" aria-label="Çalışma ve mola süresi">{FOCUS_LENGTHS.map(([work, rest]) => <button key={work} type="button" aria-pressed={timer.work === work} onClick={() => focusTimer.setLength(work, rest)}>{work} dk çalış, {rest} dk dinlen</button>)}</div>
      <p className="tool-note">{timer.today ? `Bugün ${timer.today} dakika odaklandın. ` : ''}Başka bir sayfaya geçsen de sayaç sürer.</p>
    </div>
  );
}

const NOTE_PREFIX = 'klinikiq:notes:';
export function readCaseNotes() {
  localBackend.flushDeferredWrites();
  try {
    return Object.keys(window.localStorage).filter((key) => key.startsWith(NOTE_PREFIX)).map((key) => [key.slice(NOTE_PREFIX.length), localBackend.readNote(key.slice(NOTE_PREFIX.length))]).filter(([, text]) => typeof text === 'string' && text.trim());
  } catch { return []; }
}

export function NotesList({ cases, onOpenCase }) {
  const [notes, setNotes] = useState(readCaseNotes);
  const [free, setFree] = useState(() => localBackend.read('klinikiq-notebook-v1', ''));
  const byId = useMemo(() => new Map(cases.map((item) => [item.id, item])), [cases]);
  const shown = notes.filter(([id]) => byId.has(id));
  return (
    <div className="notes">
      <label className="field"><span>Defter</span><textarea rows={6} value={free} placeholder="Aklında tutmak istediklerin" onChange={(event) => { setFree(event.target.value); localBackend.writeDeferred('klinikiq-notebook-v1', event.target.value); }} /></label>
      <h3>Vaka notların</h3>
      {shown.length ? <ul className="rows">{shown.map(([id, text]) => (
        <li key={id}>
          <button type="button" className="row-main" onClick={() => onOpenCase(id)}><strong>{byId.get(id).title}</strong><span>{text}</span></button>
          <button type="button" className="icon-btn" aria-label={`${byId.get(id).title}: notu sil`} onClick={() => { localBackend.remove(`notes:${id}`); setNotes((current) => current.filter(([other]) => other !== id)); }}><Icon name="Trash2" /></button>
        </li>
      ))}</ul> : <p className="empty">Bir vakada “Not ekle” dediğinde notun burada da görünür.</p>}
    </div>
  );
}

/** Aralıklı tekrar planı: bugün ve önümüzdeki günler. */
export function ReviewPlan({ progress, dueCount, onStartReview }) {
  const upcoming = upcomingReviews(progress);
  return (
    <>
      <h2>{dueCount ? `Bugün ${dueCount} tekrarın var` : 'Bugün tekrarın yok'}</h2>
      <p className="empty review-note">Yanlış yaptığın soru 1, 3, 7, 14 ve 30 gün sonra yeniden sorulur.</p>
      {dueCount ? <button type="button" className="btn primary" onClick={onStartReview}>Tekrara başla</button> : null}
      {upcoming.length ? <ul className="coming">{upcoming.map((day) => <li key={day.time}><span>{day.offset === 1 ? 'Yarın' : new Date(day.time).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</span><b>{day.count} soru</b></li>)}</ul> : null}
    </>
  );
}

function ToolPanel({ tab, item, cases, branches, solvedIds, onOpenCase }) {
  if (tab === 'gas') return <BloodGas />;
  if (tab === 'labs') return <Labs key={item} initialItem={item} />;
  if (tab === 'units') return <Units />;
  if (tab === 'antidotes') return <Antidotes key={item} initialItem={item} />;
  if (tab === 'search') return <CaseSearch cases={cases} branches={branches} solvedIds={solvedIds} onOpenCase={onOpenCase} />;
  if (tab === 'focus') return <Focus />;
  if (tab === 'notes') return <NotesList cases={cases} onOpenCase={onOpenCase} />;
  return <Calculators key={item} initialItem={item} />;
}

const DISCLAIMER = 'Eğitim amaçlıdır; hasta bakımında tek başına kullanma.';

/** Tam sayfa araçlar: solda liste, sağda seçilen araç. */
export function ToolsPage({ initialTab = 'calc', initialItem, ...rest }) {
  const [tab, setTab] = useState(initialTab);
  const [item, setItem] = useState(initialItem);
  return (
    <section className="page page-tools" aria-label="Araçlar">
      <h1>Araçlar</h1>
      <div className="tools-grid">
        <nav className="list-nav" aria-label="Araçlar">{TABS.map(([id, label, icon]) => <button key={id} type="button" aria-pressed={tab === id} onClick={event => { setTab(id); setItem(undefined); event.currentTarget.scrollIntoView({block:"nearest",inline:"center"}); }}><Icon name={icon} size={20} /><span>{label}</span></button>)}</nav>
        <div className="sheet tools-pane"><ToolPanel tab={tab} item={item} {...rest} />{['focus', 'notes', 'search'].includes(tab) ? null : <p className="tools-note">{DISCLAIMER}</p>}</div>
      </div>
    </section>
  );
}

/** Vaka çözerken yandan açılan araçlar. */
function StudyTools({ initialTab = 'calc', onClose, ...rest }) {
  const [tab, setTab] = useState(initialTab);
  const dialogRef = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    dialogRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') { onClose(); return; }
      if (event.key !== 'Tab') return;
      const items = [...dialogRef.current.querySelectorAll('button:not(:disabled), input, select')].filter((item) => item.offsetParent);
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKeyDown); document.body.style.overflow = overflow; previous?.focus?.(); };
  }, [onClose]);

  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = 0; }, [tab]);

  return (
    <div className="study-tools-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="study-tools-dialog" role="dialog" aria-modal="true" aria-label="Çalışma araçları" tabIndex={-1} ref={dialogRef}>
        <header>
          <h2>Çalışma araçları</h2>
          <button type="button" className="tool-close" onClick={onClose} aria-label="Kapat"><Icon name="X" /></button>
        </header>
        <nav aria-label="Araçlar">{TABS.map(([id, label, icon]) => <button key={id} type="button" className={tab === id ? 'active' : ''} aria-pressed={tab === id} onClick={() => setTab(id)}><Icon name={icon} size={17} />{label}</button>)}</nav>
        <div className="study-tools-body" ref={bodyRef}>
          <ToolPanel tab={tab} {...rest} />
        </div>
        <footer>{DISCLAIMER}</footer>
      </section>
    </div>
  );
}

export default StudyTools;
