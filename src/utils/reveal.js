/*
 * Yeni açılan içerik için tek kaydırma kuralı:
 * - içerik zaten görünüyorsa hiçbir şey kaymaz,
 * - görünmüyorsa yalnızca gereken kadar, yalnızca bulunduğu alan kayar,
 * - basılan satırın başı (keep) ekrandan hiç çıkmaz.
 */
const GAP = 14;

function scrollAreaOf(element) {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

/** Alanın altını örten sabit çubukların (düğmeler, telefon menüsü) üst kenarı. */
function visibleBottom(area) {
  let bottom = area ? area.getBoundingClientRect().bottom : window.innerHeight;
  const bars = area ? area.querySelectorAll('[data-sticky-bar]') : document.querySelectorAll('.side, .kq-secnav');
  bars.forEach((bar) => {
    const style = getComputedStyle(bar);
    const box = bar.getBoundingClientRect();
    const pinned = style.position === 'fixed' || style.position === 'sticky';
    if (pinned && style.display !== 'none' && box.height > 0 && box.height < 200 && box.top > window.innerHeight / 3) bottom = Math.min(bottom, box.top);
  });
  return bottom;
}

function move(element, keep, extra) {
  const area = scrollAreaOf(element);
  const top = (area ? area.getBoundingClientRect().top : 0) + GAP;
  const needed = element.getBoundingClientRect().bottom + GAP - visibleBottom(area);
  const room = keep.getBoundingClientRect().top - top;
  // Öğenin kendisi mutlaka görünür; altındaki payı (extra) ancak "keep" ekranda kaldığı sürece açarız.
  const distance = Math.min(needed + extra, keep === element ? room : Math.max(room, needed));
  if (distance < 2) return;
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  (area || window).scrollBy({ top: distance, behavior });
}

const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

export function reveal(element, { keep = element, extra = 0 } = {}) {
  if (!element) return;
  move(element, keep || element, extra);
  // İçerik sonradan uzarsa (yazı tipi, görsel) yeniden bakılır; kullanıcı bir şey yaptıysa karışılmaz.
  const again = () => { if (element.isConnected) move(element, keep || element, extra); };
  const observer = new ResizeObserver(again);
  observer.observe(element);
  const settle = window.setTimeout(again, 480);
  const stop = () => {
    observer.disconnect();
    window.clearTimeout(settle);
    window.clearTimeout(end);
    USER_INPUT.forEach((name) => window.removeEventListener(name, stop, true));
  };
  const end = window.setTimeout(() => { again(); stop(); }, 1100);
  USER_INPUT.forEach((name) => window.addEventListener(name, stop, { capture: true, passive: true }));
}
