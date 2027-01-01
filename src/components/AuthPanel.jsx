import { useState } from 'react';
import { BrandMark, Icon } from './ui.jsx';

const SAMPLE = ['Oral potasyum bağlayıcı vermek', 'İntravenöz kalsiyum glukonat vermek', 'Acil hemodiyalize almak', 'Nebülize salbutamol vermek'];

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function AuthPanel({ onLogin, onRegister, onGoogleLogin, onDemoStart, demoCaseCount = 20, theme, onToggleTheme }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [picked, setPicked] = useState(null);
  const [timed, setTimed] = useState(false);
  const isRegister = mode === 'register';

  const bind = (field) => ({ value: form[field], onChange: (event) => { setForm((current) => ({ ...current, [field]: event.target.value })); setMessage(null); } });
  const run = async (key, action, failure) => {
    setMessage(null);
    setBusy(key);
    let result;
    try { result = await action(); }
    catch { result = { ok: false, message: 'Bağlantını kontrol edip tekrar dene.' }; }
    setBusy('');
    if (!result?.ok) setMessage(result?.message || failure);
  };
  const submit = (event) => {
    event.preventDefault();
    run('form', () => (isRegister ? onRegister : onLogin)?.({ ...form, rememberMe }), 'İşlem tamamlanamadı. Bilgileri kontrol edip yeniden dene.');
  };

  return (
    <div className="auth">
      <header className="auth-bar">
        <span className="brand"><BrandMark title="" size={30} /><strong>KlinikIQ</strong></span>
        <button type="button" className="link jump-login signin-shortcut" onClick={() => { const form = document.getElementById("giris"); form.scrollIntoView(); form.querySelector("input")?.focus({preventScroll:true}); }}>Giriş yap ↓</button>
        <button type="button" className="icon-btn nav-theme-toggle" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}><Icon name={theme === 'dark' ? 'Sun' : 'Moon'} /></button>
      </header>
      <div className="auth-body">
        <section className="auth-intro trial-first">
          <h1>TUS’a vaka çözerek hazırlan</h1>
          <p>Hastanın öyküsünü oku, tetkikini iste, yanıtını işaretle. Neden doğru ya da yanlış olduğunu hemen gör.</p>
          <div className="try-study">
            <button type="button" className="btn primary" disabled={Boolean(busy)} onClick={() => run('demo', () => onDemoStart(timed), 'Demo açılamadı.')}>{demoCaseCount} vakayı çöz</button>
            <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => run('cards', () => onDemoStart('cards'), 'Kartlar açılamadı.')}>50 hap kartı çalış</button>
          </div>
          <label className="check try-clock"><input type="checkbox" checked={timed} onChange={e=>setTimed(e.target.checked)} /> Süre tut · 30 dakika</label>
          <p className="try-state" role="status">{busy ? 'Hazırlanıyor…' : 'Ücretsiz · Hesap açmadan dene'}</p>
          <div className="auth-sample">
            <p><b>Potasyum 7,1 mmol/L, EKG’de sivri T dalgaları ve geniş QRS.</b> İlk tedavi hangisidir?</p>
            <div role="group" aria-label="Örnek soru">
              {SAMPLE.map((text, index) => (
                <button key={text} type="button" className="answer-option" data-state={picked === null ? 'idle' : index === 1 ? 'correct' : index === picked ? 'wrong' : 'other'} onClick={() => setPicked(index)} disabled={picked !== null}>
                  <span className="bubble">{'ABCD'[index]}</span><span className="option-text">{text}</span>
                </button>
              ))}
            </div>
            {picked !== null ? <p className="auth-sample-note" role="status">{picked === 1 ? 'Doğru. ' : 'Doğrusu B. '}Kalsiyum potasyumu düşürmez, kalp kası zarını dakikalar içinde korur. Potasyumu düşüren tedaviler hemen ardından gelir.</p> : null}
          </div>
        </section>


        <form id="giris" className="auth-form sheet login-second" onSubmit={submit}>
          <div className="switch" role="group" aria-label="Giriş türü">
            <button type="button" aria-pressed={!isRegister} onClick={() => { setMode('login'); setMessage(null); }}>Giriş yap</button>
            <button type="button" aria-pressed={isRegister} onClick={() => { setMode('register'); setMessage(null); }}>Kayıt ol</button>
          </div>
          {isRegister ? <Field label="Ad soyad"><input type="text" autoComplete="name" required {...bind('name')} /></Field> : null}
          <Field label="E-posta"><input type="email" autoComplete="email" required {...bind('email')} /></Field>
          <Field label="Şifre">
            <span className="field-with-btn">
              <input type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} required {...bind('password')} />
              <button type="button" className="icon-btn" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}><Icon name={showPassword ? 'EyeOff' : 'Eye'} /></button>
            </span>
          </Field>
          {isRegister ? <Field label="Şifre (tekrar)"><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" required {...bind('confirmPassword')} /></Field> : (
            <div className="auth-options">
              <label className="check"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /> Beni hatırla</label>
              <button type="button" className="link" onClick={() => setMessage('Hesabın yalnızca bu tarayıcıda durduğu için şifre sıfırlanamıyor. Yeni bir hesap açabilirsin.')}>Şifremi unuttum</button>
            </div>
          )}
          {message ? <p className="form-error" role="alert">{message}</p> : null}
          {isRegister && <p className="storage-note">Bu e-posta hesabı ve ilerlemen yalnızca bu tarayıcıda saklanır. Cihaz değiştirirken ayarlardan yedek al.</p>}
          <button className="btn primary wide" type="submit" disabled={Boolean(busy)}>{busy === 'form' ? 'Bekle…' : isRegister ? 'Hesap aç' : 'Giriş yap'}</button>
          <button className="btn wide" type="button" onClick={() => run('google', () => onGoogleLogin?.(), 'Google ile giriş tamamlanamadı.')} disabled={Boolean(busy)}>Google ile devam et</button>

          <p className="auth-note">KlinikIQ eğitim içindir. Gerçek hastada tanı ve tedavi kararı için kullanılmaz.</p>
        </form>
      </div>
    </div>
  );
}

export default AuthPanel;
