import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './ui.jsx';

/*
 * Bütün sayfa için tek terim kutusu. Kutu içindeki terimler yeni kutu açmaz;
 * aynı kutuda ilerler, "geri" ile önceki açıklamaya dönülür.
 * Fareyle açılan kutu, tıklanınca veya içine dokunulunca sabitlenir.
 */
const OPEN_DELAY = 220;
const CLOSE_DELAY = 360;
const GAP = 8;
const EDGE = 12;
const WIDTH = 420;
const MAX_HEIGHT = 440;
const SHEET_QUERY = '(max-width: 720px)';

let state = null; // { anchor, path, pinned, revealMode, renderCard, focus }
let openTimer = 0;
let closeTimer = 0;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
const stopTimers = () => { clearTimeout(openTimer); clearTimeout(closeTimer); };
const setState = (next) => { state = next; emit(); };

const open = ({ entry, ...rest }, pinned) => { stopTimers(); setState({ ...rest, path: [entry], pinned }); };

export function closeGlossary() { stopTimers(); if (state) setState(null); }

export function hoverGlossary(request) {
  clearTimeout(openTimer);
  if (state?.anchor === request.anchor) { clearTimeout(closeTimer); return; }
  if (state?.pinned) return; // sabitlenen kutu, yanından geçen fareyle değişmez
  openTimer = window.setTimeout(() => open(request, false), OPEN_DELAY);
}

export function leaveGlossary() {
  clearTimeout(openTimer);
  if (!state || state.pinned) return;
  clearTimeout(closeTimer);
  closeTimer = window.setTimeout(closeGlossary, CLOSE_DELAY);
}

export function toggleGlossary(request) {
  if (state?.anchor === request.anchor && state.pinned) closeGlossary();
  else open(request, true);
}

export function useGlossaryOpenAnchor(ref) {
  return useSyncExternalStore(subscribe, () => Boolean(state && ref.current && state.anchor === ref.current), () => false);
}

const pin = () => { clearTimeout(closeTimer); if (state && !state.pinned) setState({ ...state, pinned: true }); };
const labelOf = (entry) => entry?.displayTerm || entry?.canonicalTerm || entry?.term || '';

/** Kutunun yönü açılırken bir kez seçilir; içerik değişse de yer değiştirmez. */
function place(anchor, side) {
  const rects = [...anchor.getClientRects()].filter((rect) => rect.width > 0);
  const rect = rects[0] || anchor.getBoundingClientRect();
  const { innerWidth, innerHeight } = window;
  const below = innerHeight - rect.bottom - GAP - EDGE;
  const above = rect.top - GAP - EDGE;
  const chosen = side || (below >= Math.min(MAX_HEIGHT, 320) || below >= above ? 'bottom' : 'top');
  const width = Math.min(WIDTH, innerWidth - EDGE * 2);
  const left = Math.min(Math.max(rect.left + rect.width / 2 - width / 2, EDGE), innerWidth - width - EDGE);
  const room = chosen === 'bottom' ? below : above;
  return {
    side: chosen,
    visible: rect.bottom > 0 && rect.top < innerHeight,
    style: {
      left, width, maxHeight: Math.max(160, Math.min(MAX_HEIGHT, room)),
      ...(chosen === 'bottom' ? { top: rect.bottom + GAP } : { bottom: innerHeight - rect.top + GAP }),
    },
  };
}

export default function GlossaryPopover() {
  const current = useSyncExternalStore(subscribe, () => state, () => null);
  const boxRef = useRef(null);
  const bodyRef = useRef(null);
  const sideRef = useRef('');
  const [spot, setSpot] = useState(null);
  const anchor = current?.anchor;
  const depth = current?.path.length || 0;

  useLayoutEffect(() => {
    if (!anchor) { setSpot(null); sideRef.current = ''; return undefined; }
    sideRef.current = '';
    const update = () => {
      if (!anchor.isConnected) { closeGlossary(); return; }
      if (window.matchMedia(SHEET_QUERY).matches) { setSpot({ sheet: true, style: undefined }); return; }
      const next = place(anchor, sideRef.current);
      if (!next.visible) { closeGlossary(); return; }
      sideRef.current = next.side;
      setSpot(next);
    };
    update();
    const onScroll = (event) => { if (!boxRef.current?.contains(event.target)) update(); };
    const onResize = () => { sideRef.current = ''; update(); };
    const onDown = (event) => { if (!boxRef.current?.contains(event.target) && !anchor.contains(event.target)) closeGlossary(); };
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault(); event.stopPropagation();
      const hadFocus = boxRef.current?.contains(document.activeElement);
      closeGlossary();
      if (hadFocus) anchor.focus({ preventScroll: true });
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    // Vaka değişince terim sayfadan kalkar; kutu boşta kalmasın.
    const watcher = new MutationObserver(() => { if (!anchor.isConnected) closeGlossary(); });
    watcher.observe(document.body, { childList: true, subtree: true });
    return () => {
      watcher.disconnect();
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [anchor]);

  // Her açıklama baştan okunur; klavyeyle ilerlerken odak kutuda kalır.
  useEffect(() => {
    if (!current) return;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    if (current.focus || depth > 1 || current.returned) boxRef.current?.focus({ preventScroll: true });
  }, [anchor, depth, current?.focus, Boolean(spot)]);

  // Kutu bir vakaya aittir; vaka ekrandan kalkarsa kutu da kalkar.
  useEffect(() => () => { stopTimers(); state = null; }, []);

  if (!current || !spot) return null;
  const { path, renderCard: Card, revealMode } = current;
  const entry = path[path.length - 1];
  const goTo = (length) => setState({ ...current, path: path.slice(0, length), pinned: true, returned: true });
  const navigate = (next) => setState({ ...current, path: [...path, next], pinned: true });
  const close = () => { closeGlossary(); anchor.focus({ preventScroll: true }); };
  const contain = (event) => event.stopPropagation();

  return createPortal(
    <div
      ref={boxRef}
      className="glossary-popover"
      role="dialog"
      aria-label={labelOf(entry)}
      tabIndex={-1}
      data-side={spot.side}
      data-sheet={spot.sheet || undefined}
      style={spot.style}
      onPointerEnter={() => clearTimeout(closeTimer)}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') leaveGlossary(); }}
      onPointerDown={(event) => { contain(event); pin(); }}
      onClick={contain}
      onKeyDown={contain}
    >
      <div className="glossary-nav">
        {path.length > 1 ? (
            <button type="button" className="glossary-back" onClick={() => goTo(path.length - 1)}><Icon name="ArrowLeft" size={18} /><span>{labelOf(path[path.length - 2])}</span></button>
        ) : null}
        <button type="button" className="icon-btn" onClick={close} aria-label="Açıklamayı kapat"><Icon name="X" size={18} /></button>
      </div>
      <div className="glossary-body" ref={bodyRef}>
        <Card key={path.length} entry={entry} revealMode={revealMode} nestingLevel={path.length - 1} visitedEntryIds={path.slice(0, -1).map((item) => item.id).filter(Boolean)} onNavigate={navigate} />
      </div>
    </div>,
    // Açık bir <dialog> varsa kutu onun içinde durur, yoksa arkasında kalırdı.
    anchor.closest('dialog, [role="dialog"]:not(.glossary-popover)') || document.body,
  );
}
