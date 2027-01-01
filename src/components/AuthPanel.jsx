import { useState } from 'react';
import { GoogleJoin } from './Membership.jsx';
import { BrandMark, Icon } from './ui.jsx';

const SAMPLE = ['Oral potasyum bağlayıcı vermek', 'İntravenöz kalsiyum glukonat vermek', 'Acil hemodiyalize almak', 'Nebülize salbutamol vermek'];

function AuthPanel({ onGoogleLogin, onDemoStart, demoCaseCount, theme, onToggleTheme }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [picked, setPicked] = useState(null);
  const [timed, setTimed] = useState(false);
  const run = async (key, action, fallback) => {
    setBusy(key);
    setMessage('');
    try {
      const result = await action();
      if (!result?.ok) setMessage(result?.message || fallback);
    } catch {
      setMessage('Bağlantını kontrol edip tekrar dene.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="auth">
      <header className="auth-bar">
        <span className="brand"><BrandMark title="" size={30} /><strong>KlinikIQ</strong></span>
        <button type="button" className="link jump-login signin-shortcut" onClick={()=>document.getElementById("google").scrollIntoView({block:"center"})}>Giriş yap ↓</button>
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
          <p className="free-intro" role="status">{busy ? "Hazırlanıyor…" : <>Hesapsız 20 vaka ve 50 kart<br/><button className="link" onClick={() => document.getElementById("google").scrollIntoView({block:"center"})}>Google ile 20 vaka ve 50 kart daha aç ↓</button></>}</p>
          {message && <p className="trial-alert" role="alert">{message}</p>}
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


        <section id="google" className="auth-form sheet login-second google-sheet">
          <div><b>ÜCRETSİZ HESAP</b><h2>İkinci turu ücretsiz aç</h2></div>
          <p>İlk 20 vaka ve 50 kart sende kalır. Google ile giriş yaptığında toplam <strong>40 vaka ve 100 hap karta</strong> erişirsin.</p>
          <GoogleJoin login={onGoogleLogin} onBusy={active => setBusy(active ? 'google' : '')} blocked={Boolean(busy)} />
          <small>Kredi kartı gerekmez. İlerlemen bu tarayıcıda saklanır.</small>
          <p className="auth-note">KlinikIQ yalnızca eğitim içindir.</p>
        </section>
      </div>
    </div>
  );
}

export default AuthPanel;