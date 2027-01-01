/*
 * Metinde sözlük terimi arar. Binlerce terimi tek bir dev düzenli ifadeye koymak ilk kullanımda
 * sayfayı saniyelerce kilitliyordu; burada terimler ilk harflerine göre dizinlenir, metin sözcük
 * başlarından taranır. Öncelik sırası verilen dizinin sırasıdır (uzun terim önce).
 */
const KEY_LENGTH = 3;
const WORD = /[\p{L}\p{N}_]/u;
const TAIL = /^(['’]?\p{L}{1,16})?(?=$|[^\p{L}\p{N}_])/u;

const foldCase = (text) => {
  let folded = '';
  for (const char of text) { const lower = char.toLowerCase(); folded += lower.length === char.length ? lower : char; }
  return folded;
};

export function createMatcher(aliases) {
  const index = new Map();
  const seen = new Set();
  aliases.forEach((alias) => {
    const folded = foldCase(alias);
    if (!folded || seen.has(folded)) return;
    seen.add(folded);
    const key = folded.slice(0, KEY_LENGTH);
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(folded);
  });

  /** start konumundan sonraki ilk eşleşme: { start, base, suffix } ya da null. */
  return function prepare(source) {
    const folded = foldCase(source);
    return function next(from = 0) {
      for (let start = from; start < source.length; start += 1) {
        if (start > 0 && WORD.test(source[start - 1])) continue;
        // Kısa terimler (ör. "MI") için daha kısa anahtarlar da denenir; uzun olan önce gelir.
        for (let length = Math.min(KEY_LENGTH, source.length - start); length > 0; length -= 1) {
          const bucket = index.get(folded.slice(start, start + length));
          if (!bucket) continue;
          for (const alias of bucket) {
            if (length < KEY_LENGTH && alias.length !== length) continue;
            if (!folded.startsWith(alias, start)) continue;
            const end = start + alias.length;
            const tail = TAIL.exec(source.slice(end, end + 19));
            if (tail) return { start, base: source.slice(start, end), suffix: tail[1] || '' };
          }
        }
      }
      return null;
    };
  };
}
