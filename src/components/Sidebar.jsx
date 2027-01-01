import { useEffect, useRef, useState } from 'react';
import { BrandMark, Icon } from './ui.jsx';
import { useFocusTimer } from '../utils/focusTimer.js';

export const initials = (name = '') => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toLocaleUpperCase('tr')).join('') || 'K';

export function Avatar({ user, size = 40 }) {
  return <span className="avatar" data-tint={user.profile?.avatar || undefined} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">{initials(user.name)}</span>;
}

/** Sayaç çalışırken her sayfada görünen küçük gösterge. */
function FocusChip({ onOpen }) {
  const timer = useFocusTimer();
  if (!timer.running) return null;
  return <button type="button" className="focus-chip" data-phase={timer.phase} onClick={onOpen}><Icon name="Timer" size={18} /><span>{timer.phase === 'work' ? 'Odak' : 'Mola'}</span><b>{timer.label}</b></button>;
}

function Sidebar({ items, active, user, onProfile, onSearch, onHome, onFocus, theme, onToggleTheme, caption }) {
  const [more, setMore] = useState(false);
  const moreRef = useRef(null);
  useEffect(() => {
    if (!more) return undefined;
    const close = (event) => { if (event.type === 'keydown' ? event.key === 'Escape' : !moreRef.current?.contains(event.target)) setMore(false); };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => { window.removeEventListener('pointerdown', close); window.removeEventListener('keydown', close); };
  }, [more]);
  const go = (action) => () => { setMore(false); action(); };
  const link = ({ id, label, icon, badge, onClick }) => (
    <button key={id} type="button" data-tab={id} onClick={go(onClick)} aria-current={active === id ? 'page' : undefined}>
      <Icon name={icon} size={21} /><span>{label}</span>{badge ? <b>{badge > 99 ? '99+' : badge}</b> : null}
    </button>
  );
  const extra = items.filter((item) => item.extra);
  return (
    <aside className="side">
      <div className="side-top">
        <button className="brand" type="button" onClick={go(onHome)} aria-label="KlinikIQ ana sayfa"><BrandMark title="" size={32} /><strong>KlinikIQ</strong></button>
        <button type="button" className="side-search" aria-label="Ara" onClick={onSearch}><Icon name="Search" size={19} /><span>Ara</span><kbd>Ctrl K</kbd></button>
        <button type="button" className="side-me-small" onClick={go(onProfile)} aria-label="Profil"><Avatar user={user} size={36} /></button>
      </div>
      <nav className="side-nav" aria-label="Ana gezinme" ref={moreRef}>
        {items.filter((item) => !item.extra).map(link)}
        <button type="button" className="side-more" aria-expanded={more} aria-current={extra.some((item) => item.id === active) ? 'page' : undefined} onClick={() => setMore((open) => !open)}><Icon name="MinorGrid" size={21} /><span>Diğer</span></button>
        <div className="side-extra" data-open={more || undefined}>{extra.map(link)}</div>
      </nav>
      <div className="side-end">
        <FocusChip onOpen={onFocus} />
        <div className="side-me">
          <button type="button" data-tab="profile" aria-current={active === 'profile' ? 'page' : undefined} onClick={go(onProfile)}><Avatar user={user} /><span><strong>{user.name.split(' ')[0]}</strong><small>{caption}</small></span></button>
          <button type="button" className="nav-theme-toggle" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}><Icon name={theme === 'dark' ? 'Sun' : 'Moon'} size={20} /></button>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
