import { useEffect, useSyncExternalStore } from 'react';
import { localBackend } from '../services/localBackend.js';
import { dayKey } from './studyProgress.js';

// Sayaç ekrandan bağımsız çalışır: başka sayfaya geçince durmaz, sayfa yenilenince kaldığı yerden sürer.
const KEY = 'klinikiq-focus-v1';
const listeners = new Set();
const initial = { work: 25, rest: 5, phase: 'work', running: false, endsAt: 0, left: 25 * 60, days: {} };
let state = { ...initial, ...localBackend.read(KEY, {}) };

function commit(patch) {
  state = { ...state, ...patch };
  localBackend.write(KEY, state);
  listeners.forEach((listener) => listener());
}
const length = (phase, source = state) => (phase === 'work' ? source.work : source.rest) * 60;
export const secondsLeft = (now = Date.now()) => (state.running ? Math.max(0, Math.ceil((state.endsAt - now) / 1000)) : state.left);

export const focusTimer = {
  start() { if (!state.running) commit({ running: true, endsAt: Date.now() + state.left * 1000 }); },
  pause() { if (state.running) commit({ running: false, left: secondsLeft() }); },
  reset() { commit({ running: false, phase: 'work', left: length('work') }); },
  setLength(work, rest) { commit({ work, rest, running: false, phase: 'work', left: work * 60 }); },
  tick() {
    if (!state.running || secondsLeft() > 0) return;
    const today = dayKey();
    const finishedWork = state.phase === 'work';
    const phase = finishedWork ? 'rest' : 'work';
    const days = finishedWork ? { ...Object.fromEntries(Object.entries(state.days).slice(-30)), [today]: (state.days[today] || 0) + state.work } : state.days;
    commit({ days, phase, left: length(phase), running: finishedWork, endsAt: Date.now() + length(phase) * 1000 });
  },
};

const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
let clock = 0;
const clockSubscribe = (listener) => { const id = setInterval(() => { focusTimer.tick(); clock = Date.now(); listener(); }, 500); return () => clearInterval(id); };

export function useFocusTimer() {
  const current = useSyncExternalStore(subscribe, () => state);
  useSyncExternalStore(current.running ? clockSubscribe : subscribe, () => clock);
  useEffect(() => { focusTimer.tick(); }, []);
  const left = secondsLeft();
  return { ...current, left, label: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, total: length(current.phase, current), today: current.days[dayKey()] || 0 };
}
