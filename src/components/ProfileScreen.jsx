import { useMemo, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { Avatar } from './Sidebar.jsx';
import { COLOR_THEMES, daysUntil, TEXT_SIZES } from '../utils/preferences.js';
import { branchSummary, dayKey, recentDays, studyStreak } from '../utils/studyProgress.js';

const YEARS = ['1. sınıf', '2. sınıf', '3. sınıf', '4. sınıf', '5. sınıf', '6. sınıf (intörn)', 'Mezun'];
const TINTS = [['', 'Tema rengi'], ['rose', 'Gül'], ['amber', 'Kehribar'], ['teal', 'Deniz'], ['blue', 'Mavi'], ['slate', 'Duman']];
const SHORTCUTS = [['Ctrl K', 'Arama'], ['A – E', 'Şık seç'], ['Enter', 'Yanıtla'], ['Boşluk', 'Kartı çevir'], ['1 2 3', 'Karta karar ver']];
const dateText = (time) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(time));

function Choice({ name, options, value, onChange }) {
  return <div className="segmented" role="group" aria-label={name}>{options.map(([id, label]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button>)}</div>;
}
function Setting({ title, note, children }) {
  return <div className="setting"><div><strong>{title}</strong>{note ? <p>{note}</p> : null}</div>{children}</div>;
}
function Toggle({ label, checked, onChange }) {
  return <button type="button" className="toggle" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><i /></button>;
}

/** Son 17 hafta: her sütun bir hafta, Pazartesi üstte. */
function Activity({ progress, goal }) {
  const weekday = (new Date().getDay() + 6) % 7;
  const days = recentDays(progress, 16 * 7 + weekday + 1);
  const level = (value) => (!value ? 0 : value >= goal ? 4 : value >= goal * 0.6 ? 3 : value >= goal * 0.3 ? 2 : 1);
  const total = days.reduce((sum, day) => sum + day.value, 0);
  return (
    <section className="sheet">
      <header className="sheet-head"><h2>Çalışma takvimi</h2><small>{total ? `Son 17 haftada ${total} soru` : 'Soru çözdükçe dolar'}</small></header>
      <div className="heat" role="img" aria-label={`Son 17 haftada ${total} soru çözüldü`}>{days.map((day) => <i key={day.key} data-level={level(day.value)} title={`${dateText(day.time)}: ${day.value} soru`} />)}</div>
    </section>
  );
}

function ProfileTab({ user, prefs, progress, branches, cases, examHistory, onSave, onPrefs, onOpenExam, isDemo }) {
  const [form, setForm] = useState({ name: user.name, ...user.profile, dailyGoal: String(prefs.dailyGoal) });
  const [saved, setSaved] = useState(false);
  const bind = (key) => ({ value: form[key], onChange: (event) => { setForm((current) => ({ ...current, [key]: event.target.value })); setSaved(false); } });
  const rows = useMemo(() => branchSummary(progress, branches, cases).filter((row) => row.n), [branches, cases, progress]);
  const answered = rows.reduce((sum, row) => sum + row.n, 0);
  const correct = rows.reduce((sum, row) => sum + row.ok, 0);
  const ranked = rows.filter((row) => row.n >= 5).sort((a, b) => b.accuracy - a.accuracy);
  const days = daysUntil(user.profile.examDate);
  const facts = [user.profile.school, user.profile.year, user.profile.target ? `hedefi ${user.profile.target}` : ''].filter(Boolean);
  const submit = (event) => {
    event.preventDefault();
    const { name, dailyGoal, ...profile } = form;
    if (!name.trim()) return;
    onSave({ name: name.trim(), profile });
    onPrefs({ dailyGoal: Number(dailyGoal) || prefs.dailyGoal });
    setSaved(true);
  };
  return (
    <>
      <header className="profile-head">
        <Avatar user={user} size={92} />
        <div>
          <h1>{user.name}</h1>
          <p>{facts.length ? facts.join(', ') : isDemo ? 'Demo hesabı' : user.email}</p>
          <small>{user.createdAt ? `${dateText(user.createdAt)} tarihinden beri` : ''}</small>
        </div>
        {days !== null ? <p className="countdown"><b>{days}</b><span>gün kaldı</span></p> : null}
      </header>
      <dl className="figures">
        <div><dt>Yanıtlanan soru</dt><dd>{answered.toLocaleString('tr-TR')}</dd></div>
        <div><dt>Doğruluk</dt><dd>{answered ? `%${Math.round((correct / answered) * 100)}` : '—'}</dd></div>
        <div><dt>Gün serisi</dt><dd>{studyStreak(progress)}</dd></div>
        <div><dt>Bugün</dt><dd>{progress.days[dayKey()] || 0}<small> / {prefs.dailyGoal}</small></dd></div>
      </dl>
      <div className="profile-grid">
        <div className="stack">
          <Activity progress={progress} goal={prefs.dailyGoal} />
          <section className="sheet">
            <h2>Güçlü ve zayıf branşların</h2>
            {ranked.length ? <ul className="bars">{ranked.map((row) => <li key={row.id}><span>{row.name}</span><b>%{row.accuracy}</b><i><u style={{ width: `${row.accuracy}%` }} /></i></li>)}</ul> : <p className="empty">Bir branşta en az 5 soru çözünce burada karşılaştırma görürsün.</p>}
          </section>
        </div>
        <div className="stack">
        <form className="sheet profile-form" onSubmit={submit}>
          <h2>Bilgilerin</h2>
          <label className="field"><span>Ad soyad</span><input required maxLength={80} autoComplete="name" {...bind('name')} /></label>
          <label className="field"><span>Üniversite</span><input maxLength={120} autoComplete="organization" {...bind('school')} /></label>
          <label className="field"><span>Sınıf</span><select {...bind('year')}><option value="">Seç</option>{YEARS.map((year) => <option key={year}>{year}</option>)}</select></label>
          <label className="field"><span>Hedef branş</span><input maxLength={80} placeholder="Örn. Kardiyoloji" {...bind('target')} /></label>
          <label className="field"><span>Sınav tarihi</span><input type="date" {...bind('examDate')} /></label>
          <label className="field"><span>Günlük soru hedefi</span><input type="number" inputMode="numeric" min={5} max={200} required {...bind('dailyGoal')} /></label>
          <fieldset><legend>Profil rengi</legend><div className="tints">{TINTS.map(([id, label]) => <button key={id} type="button" className="avatar" data-tint={id || undefined} aria-pressed={form.avatar === id} aria-label={label} title={label} onClick={() => { setForm((current) => ({ ...current, avatar: id })); setSaved(false); }}>{form.avatar === id ? <Icon name="CheckCircle" size={20} /> : null}</button>)}</div></fieldset>
          <button type="submit" className="btn primary">Kaydet</button>
          {saved ? <p role="status" className="form-ok">Kaydedildi.</p> : null}
        </form>
          <section className="sheet">
            <h2>Geçmiş sınavların</h2>
            {examHistory.length ? <ul className="rows">{examHistory.map((exam) => { const blank = exam.review.filter((item) => !item.selected).length; const net = Math.max(0, exam.correct - (exam.total - exam.correct - blank) / 4); return (
              <li key={exam.id}><button type="button" className="row-main exam-row" onClick={() => onOpenExam(exam)}><strong>{exam.title}</strong><span>{dateText(exam.id)}</span><b>{net.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} net</b></button></li>
            ); })}</ul> : <p className="empty">Bitirdiğin sınavlar yanıt kâğıdıyla birlikte burada durur.</p>}
          </section>
        </div>
      </div>
    </>
  );
}

function PasswordForm({ onChangePassword }) {
  const [form, setForm] = useState({ current: '', next: '', again: '' });
  const [message, setMessage] = useState(null);
  const bind = (key) => ({ value: form[key], onChange: (event) => { setForm((value) => ({ ...value, [key]: event.target.value })); setMessage(null); } });
  const submit = async (event) => {
    event.preventDefault();
    const result = form.next !== form.again ? { ok: false, message: 'Yeni şifreler eşleşmiyor.' } : await onChangePassword(form);
    setMessage(result);
    if (result.ok) setForm({ current: '', next: '', again: '' });
  };
  return (
    <details className="setting-fold"><summary>Şifreyi değiştir</summary>
      <form onSubmit={submit}>
        <label className="field"><span>Şimdiki şifre</span><input type="password" autoComplete="current-password" required {...bind('current')} /></label>
        <label className="field"><span>Yeni şifre</span><input type="password" autoComplete="new-password" required minLength={8} {...bind('next')} /></label>
        <label className="field"><span>Yeni şifre (tekrar)</span><input type="password" autoComplete="new-password" required {...bind('again')} /></label>
        <button type="submit" className="btn">Şifreyi değiştir</button>
        {message ? <p role="status" className={message.ok ? 'form-ok' : 'form-error'}>{message.message}</p> : null}
      </form>
    </details>
  );
}

function Confirm({ label, question, yes, onConfirm }) {
  const [asking, setAsking] = useState(false);
  return asking
    ? <span className="confirm">{question} <button type="button" className="link danger" onClick={() => { setAsking(false); onConfirm(); }}>{yes}</button> <button type="button" className="link" onClick={() => setAsking(false)}>Vazgeç</button></span>
    : <button type="button" className="btn danger" onClick={() => setAsking(true)}>{label}</button>;
}

function Backup({ onExport, onImport }) {
  const [message, setMessage] = useState(null);
  const [text, setText] = useState('');
  const fileRef = useRef(null);
  const restore = (raw) => { const result = onImport(raw); setMessage(result); if (result.ok) setText(''); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(onExport()); setMessage({ ok: true, message: 'Yedek kopyalandı. Bir not dosyasına yapıştırıp sakla.' }); }
    catch { setMessage({ ok: false, message: 'Tarayıcı kopyalamaya izin vermedi.' }); }
  };
  return (
    <div className="backup">
      <div className="head-actions">
        <button type="button" className="btn" onClick={copy}>Yedeği kopyala</button>
        <button type="button" className="btn" onClick={() => fileRef.current.click()}>Dosyadan geri yükle</button>
        <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" hidden onChange={async (event) => { const file = event.target.files[0]; event.target.value = ''; if (file) restore(await file.text()); }} />
      </div>
      <label className="field"><span>ya da yedek metnini yapıştır</span><textarea rows={2} value={text} onChange={(event) => { setText(event.target.value); setMessage(null); }} /></label>
      {text.trim() ? <button type="button" className="btn primary" onClick={() => restore(text)}>Geri yükle</button> : null}
      {message ? <p role="status" className={message.ok ? 'form-ok' : 'form-error'}>{message.message}</p> : null}
    </div>
  );
}

function SettingsTab({ user, prefs, onPrefs, onChangePassword, onExport, onImport, onReset, onDelete, onLogout, isDemo }) {
  const set = (key) => (value) => onPrefs({ [key]: value });
  return (
    <>
      <h1 className="kq-visually-hidden">Ayarlar</h1>
      <section className="sheet settings">
        <h2>Görünüm</h2>
        <Setting title="Tema"><Choice name="Tema" options={[['light', 'Açık'], ['dark', 'Koyu'], ['system', 'Cihaza uy']]} value={prefs.mode} onChange={set('mode')} /></Setting>
        <Setting title="Renk"><div className="swatches" role="group" aria-label="Renk">{COLOR_THEMES.map(([id, label]) => <button key={id} type="button" data-color={id} aria-pressed={prefs.color === id} onClick={() => onPrefs({ color: id })}><i /><span>{label}</span></button>)}</div></Setting>
        <Setting title="Yazı boyutu" note="Vaka, soru, açıklama ve kartlarda geçerli."><Choice name="Yazı boyutu" options={TEXT_SIZES} value={prefs.size} onChange={set('size')} /></Setting>
        <Setting title="Okuma yazısı"><Choice name="Okuma yazısı" options={[['serif', 'Kitap'], ['sans', 'Düz']]} value={prefs.reading} onChange={set('reading')} /></Setting>
        <p className="type-sample">Potasyum 7,1&nbsp;mmol/L ve EKG’de sivri T dalgaları olan hastada ilk tedavi kalsiyum glukonattır.</p>
      </section>
      <section className="sheet settings">
        <h2>Çalışma</h2>
        <Setting title="Terim açıklamaları" note="Altı noktalı terimlere dokununca kısa açıklama çıkar."><Toggle label="Terim açıklamaları" checked={prefs.terms} onChange={set('terms')} /></Setting>
        <Setting title="Tetkik sonuçları açık gelsin" note="Kapalıyken her tetkiki kendin istersin."><Toggle label="Tetkik sonuçları açık gelsin" checked={prefs.autoTests} onChange={set('autoTests')} /></Setting>
        <Setting title="Sınavda soru sayısı"><Choice name="Sınavda soru sayısı" options={[[5, '5'], [10, '10'], [20, '20'], [40, '40'], [100, '100']]} value={prefs.examCount} onChange={set('examCount')} /></Setting>
        <Setting title="Soru başına süre"><Choice name="Soru başına süre" options={[[60, '60 sn'], [90, '90 sn'], [120, '2 dk']]} value={prefs.examPace} onChange={set('examPace')} /></Setting>
        <Setting title="Sınavda açıklamalar"><Choice name="Sınavda açıklamalar" options={[[false, 'Sonda'], [true, 'Her sorudan sonra']]} value={prefs.examInstant} onChange={set('examInstant')} /></Setting>
      </section>
      <section className="sheet settings">
        <h2>Klavye kısayolları</h2>
        <dl className="keys">{SHORTCUTS.map(([keys, label]) => <div key={keys}><dt>{label}</dt><dd><kbd>{keys}</kbd></dd></div>)}</dl>
      </section>
      <section className="sheet settings">
        <h2>Hesap ve veriler</h2>
        <p className="empty">{isDemo ? 'Demo hesabındasın. İlerlemeni saklamak için çıkış yapıp kendi hesabını aç.' : 'Hesabın ve ilerlemen yalnız bu tarayıcıda durur. Cihaz değiştirmeden önce yedek al.'}</p>
        <Setting title={user.name} note={isDemo ? '' : user.email}><button type="button" className="btn nav-logout-btn" onClick={onLogout}>Çıkış yap</button></Setting>
        {user.passwordHash ? <PasswordForm onChangePassword={onChangePassword} /> : null}
        {isDemo ? null : <>
          <Setting title="Yedek" note="İlerleme, yanlışlar, kartlar, notlar ve ayarlar. Şifre yedeğe girmez." ><Backup onExport={onExport} onImport={onImport} /></Setting>
          <Setting title="İlerlemeyi sıfırla" note="Çözdüğün sorular, yanlışlar, tekrar planı ve sınavlar silinir. Hesabın ve kartların kalır."><Confirm label="Sıfırla" question="Geri alınamaz. Sıfırlansın mı?" yes="Evet, sıfırla" onConfirm={onReset} /></Setting>
          <Setting title="Hesabı sil" note="Hesabın ve ilerlemen silinir. Bu tarayıcıda başka hesap yoksa notların ve kartların da silinir."><Confirm label="Hesabı sil" question="Geri alınamaz. Hesap silinsin mi?" yes="Evet, sil" onConfirm={onDelete} /></Setting>
        </>}
      </section>
    </>
  );
}

function ProfileScreen(props) {
  const [tab, setTab] = useState(props.initialTab || 'profile');
  return (
    <section className="page page-profile" aria-label={tab === 'profile' ? 'Profil' : 'Ayarlar'}>
      <div className="switch" role="group" aria-label="Profil ve ayarlar">{[['profile', 'Profil'], ['settings', 'Ayarlar']].map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
      {tab === 'profile' ? <ProfileTab {...props} /> : <SettingsTab {...props} />}
    </section>
  );
}

export default ProfileScreen;
