// Vaka bazlı ilerleme ve aralıklı tekrar (Leitner kutuları).
export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30];
const DAY_MS = 86400000;
export const emptyProgress = { cases: {}, days: {} };

export function normalizeProgress(value) {
  return {
    cases: value?.cases && typeof value.cases === 'object' ? value.cases : {},
    days: value?.days && typeof value.days === 'object' ? value.days : {},
  };
}

export function dayKey(time = Date.now()) {
  const date = new Date(time);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function startOfDay(time) {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function addDays(time, days) {
  const date = new Date(startOfDay(time));
  date.setDate(date.getDate() + days);
  return date.getTime();
}

/** Yanlış yanıt tekrar planı açar; zamanı gelmiş tekrarda doğru yanıt aralığı uzatır. */
export function recordAnswer(progress, { caseId, branchId, isCorrect, now = Date.now() }) {
  const current = normalizeProgress(progress);
  const previous = current.cases[caseId] || { n: 0, ok: 0 };
  const next = { ...previous, b: branchId, n: previous.n + 1, ok: previous.ok + (isCorrect ? 1 : 0), t: now, last: isCorrect ? 1 : 0 };

  if (!isCorrect) {
    next.box = 0;
    next.due = addDays(now, REVIEW_INTERVAL_DAYS[0]);
  } else if (previous.due && previous.due <= now) {
    const box = (previous.box || 0) + 1;
    if (box >= REVIEW_INTERVAL_DAYS.length) {
      delete next.box;
      delete next.due;
      next.learned = 1;
    } else {
      next.box = box;
      next.due = addDays(now, REVIEW_INTERVAL_DAYS[box]);
    }
  }

  const today = dayKey(now);
  const days = { ...current.days, [today]: (current.days[today] || 0) + 1 };
  const oldest = dayKey(now - 120 * DAY_MS);
  Object.keys(days).forEach((key) => { if (key < oldest) delete days[key]; });
  return { cases: { ...current.cases, [caseId]: next }, days };
}

export function dueCaseIds(progress, now = Date.now()) {
  return Object.entries(normalizeProgress(progress).cases)
    .filter(([, entry]) => entry.due && entry.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([caseId]) => caseId);
}

/** Yarından başlayarak tekrarı olan ilk günler. */
export function upcomingReviews(progress, now = Date.now(), limit = 6) {
  const counts = {};
  Object.values(normalizeProgress(progress).cases).forEach((entry) => { if (entry.due > now) { const day = startOfDay(entry.due); counts[day] = (counts[day] || 0) + 1; } });
  return Object.entries(counts).map(([time, count]) => ({ time: Number(time), count, offset: Math.round((Number(time) - startOfDay(now)) / DAY_MS) })).sort((a, b) => a.time - b.time).slice(0, limit);
}

export function branchSummary(progress, branches, cases) {
  const totals = {};
  cases.forEach((item) => { totals[item.branchId] = (totals[item.branchId] || 0) + 1; });
  const rows = Object.fromEntries(branches.map((branch) => [branch.id, { id: branch.id, name: branch.name, total: totals[branch.id] || 0, seen: 0, n: 0, ok: 0 }]));
  Object.values(normalizeProgress(progress).cases).forEach((entry) => {
    const row = rows[entry.b];
    if (!row) return;
    row.seen += 1;
    row.n += entry.n;
    row.ok += entry.ok;
  });
  return Object.values(rows)
    .filter((row) => row.total)
    .map((row) => ({ ...row, accuracy: row.n ? Math.round((row.ok / row.n) * 100) : null }));
}

export function studyStreak(progress, now = Date.now()) {
  const { days } = normalizeProgress(progress);
  let offset = days[dayKey(now)] ? 0 : -1;
  let streak = 0;
  while (days[dayKey(addDays(now, offset))]) { streak += 1; offset -= 1; }
  return streak;
}

export function recentDays(progress, count = 14, now = Date.now()) {
  const { days } = normalizeProgress(progress);
  return Array.from({ length: count }, (_, index) => {
    const time = addDays(now, index - count + 1);
    return { time, key: dayKey(time), value: days[dayKey(time)] || 0 };
  });
}
