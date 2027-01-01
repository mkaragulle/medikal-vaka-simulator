import {useState, useRef, useEffect} from 'react';

export function GoogleJoin({ login, blocked, onBusy }) {
  const [working,setWorking] = useState(false);
  const [error,setError] = useState('');
  const join = async () => {
    setWorking(true);
    onBusy?.(true);
    setError('');
    try {
      const result = await login();
      if (!result.ok) setError(result.message);
    } catch {
      setError('Hesap doğrulanamadı. Bağlantını kontrol edip yeniden dene.');
    } finally {
      setWorking(false);
      onBusy?.(false);
    }
  };
  return <div className="join-action">
    <button type="button" className="btn primary" onClick={join} disabled={working || blocked}>
      {working ? 'Hesabın doğrulanıyor…' : 'Google ile devam et'}
    </button>
    {error && <p role="alert">{error}</p>}
  </div>;
}

const format = number => number.toLocaleString('tr-TR');
export function PlusOffer({ totals, source, onClose, login }) {
  const ref = useRef(null);
  const [period, setPeriod] = useState('6');
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  const title = source === 'cards' ? 'Bir sonraki kart turunda ne var?' : source === 'results' ? 'Bir sonraki vakayı sen seç' : 'Tüm branşlarda çalış';
  return <dialog ref={ref} onClose={onClose} className="plus-dialog" aria-label={login ? "Ücretsiz hesap" : "KlinikIQ Plus"} onClick={event => { if (event.target === ref.current) ref.current.close(); }}>
      <div className="plus-body">
        <header><b>{login ? "Ücretsiz hesap" : "KlinikIQ Plus"}</b><button type="button" className="btn" aria-label="Kapat" onClick={()=>ref.current.close()}>×</button></header>
        {login ? <>
          <h2>20 vaka ve 50 kart daha aç</h2>
          <p>Google ile giriş yaparak toplam 40 vaka ve 100 kart çalışabilirsin.</p>
          <GoogleJoin login={login}/>
        </> : <>
        <h2>{title}</h2>
        <p>Ücretsiz hesabındaki 40 vaka ve 100 kart sende kalır. Plus ile tüm bankadan kendi çalışma turunu oluşturabilirsin.</p>
        <ul>
          <li><b>{format(totals.cases)} vaka ve spot soru</b><span>{totals.staged} aşamalı vakada yeni bulgular geldikçe kararını yeniden değerlendir.</span></li>
          <li><b>{format(totals.cards)} açıklamalı hap kart</b><span>Branşını seç, zorlandığın kartlara yeniden dön.</span></li>
          <li><b>Kişisel sınav ve tekrar</b><span>Zayıf branşlarına göre sınav oluştur. Yanlış yaptığın sorulara tekrar dön.</span></li>
        </ul>
        <div role="group" aria-label="Üyelik dönemi" className="plus-period">
          {['1','6'].map(p=><button key={p} type="button" onClick={()=>setPeriod(p)} aria-pressed={p === period}>{p === '1' ? 'Aylık' : '6 aylık'}</button>)}
        </div>
        <p role="status">{period === '6' ? '6 aylık plan · Sınava kadar düzenli tekrar için' : 'Aylık plan · Kısa bir çalışma dönemi için'}</p>
        <p className="plus-info">Yakında · Fiyatlar açıklandığında buradan görebilirsin. Şu anda ödeme alınmıyor.</p>
        <button type="button" className="btn primary" onClick={()=>ref.current.close()}>Çalışmaya dön</button>
        </>}
      </div>
    </dialog>;
}

export default function Membership({tier, totals, login, source, onCases, onCards, onPlus}) {
  if (tier === 'plus') return <p className="plus-active">KlinikIQ Plus · Tam erişim</p>;
  const guest=tier==='guest';
  return <section className="member-line">
    <div><strong>{guest ? '20 vaka ve 50 kart daha aç' : 'Ücretsiz hesabın · 40 vaka ve 100 kart'}</strong>
      <p>{guest ? 'Google ile ücretsiz devam et. İlk seti de tekrar çözebilirsin.' :
          source==='results' ? 'Çözümleri dilediğin kadar inceleyebilirsin.' : 'Plus ile '+format(totals.cases)+' vaka ve spot soru, '+format(totals.cards)+' hap kart.'}</p>
    </div>
    {guest ? <GoogleJoin login={login}/> : <>
      {onCases && <button type="button" className="btn primary" onClick={onCases}>20 yeni vakayı çöz</button>}
      {onCards && <button type="button" className="btn" onClick={onCards}>50 yeni kartı çalış</button>}
      <button type="button" className="plus-link" onClick={() => onPlus(source)}>Plus’ı incele <span aria-hidden="true">↗</span></button>
    </>}
  </section>;
}
