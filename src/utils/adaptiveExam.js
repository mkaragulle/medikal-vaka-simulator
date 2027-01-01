import { shuffleArray } from './randomize.js';
import { branchSummary } from './studyProgress.js';

const PRIOR = 4; // az soru çözülmüş branşta oran tek yanıtla savrulmasın

/** Branşın zayıflığı, 0–1: doğruluk düştükçe artar, hiç çözülmemiş branş ortadadır. */
export function branchWeakness(row) {
  return 1 - (row.ok + PRIOR * 0.6) / (row.n + PRIOR);
}

/**
 * Kişiye göre sınav: yaklaşık üçte biri zamanı gelen tekrarlar ve yanlışlar,
 * kalanı zayıf branşlardan daha çok seçilen çözülmemiş sorular.
 */
export function buildAdaptiveExam({ cases, branches, progress, dueIds, wrongIds, solvedIds, count }) {
  const picked = new Map();
  const take = (items, limit) => shuffleArray(items).forEach((item) => { if (picked.size < limit && !picked.has(item.id)) picked.set(item.id, item); });
  const reviewLimit = Math.ceil(count / 3);
  take(cases.filter((item) => dueIds.has(item.id)), reviewLimit);
  take(cases.filter((item) => wrongIds.has(item.id)), reviewLimit);

  const weights = Object.fromEntries(branchSummary(progress, branches, cases).map((row) => [row.id, branchWeakness(row) ** 2]));
  // Ağırlıklı, yinelemesiz seçim: küçük anahtar önce gelir.
  const draw = (items) => {
    const left = items.filter((item) => !picked.has(item.id));
    const sizes = {};
    left.forEach((item) => { sizes[item.branchId] = (sizes[item.branchId] || 0) + 1; });
    left
      // Soru sayısına bölünür; kalabalık branş yalnız büyük olduğu için öne geçmez.
      .map((item) => ({ item, rank: (-Math.log(Math.random() || 1e-9) * sizes[item.branchId]) / (weights[item.branchId] || 0.01) }))
      .sort((first, second) => first.rank - second.rank)
      .slice(0, Math.max(0, count - picked.size))
      .forEach(({ item }) => picked.set(item.id, item));
  };
  draw(cases.filter((item) => !solvedIds.has(item.id)));
  draw(cases);
  return shuffleArray([...picked.values()]).slice(0, count);
}
