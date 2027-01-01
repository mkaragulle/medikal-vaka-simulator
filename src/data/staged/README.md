# Aşamalı vakalar

Yeni vaka buraya, branş dosyasına eklenir. `src/data/staged/index.js` bunu uygulamanın vaka biçimine çevirir.

| Alan | Anlamı |
| --- | --- |
| `id` | `st-<branş>-<sıra>`, bir kez verilir ve değişmez (ilerleme buna bağlıdır) |
| `level` | Kolay, Orta, Zor, Acil |
| `who`, `where`, `complaint` | yaş ve cinsiyet, yer, başvuru nedeni |
| `lead`, `story` | giriş cümlesi, öykü |
| `vitals` | `tansiyon \| nabız \| solunum \| SpO₂ \| ateş` |
| `exam` | muayene bulguları |
| `tests` | `[ad, tür, [[ölçüm, değer, aralık, işaret]], yorum]` |
| `steps` | karar soruları: `update` (yeni bilgi), `ask`, `o` (5 şık, **ilki doğru**), `n` (şıkların gerekçesi, aynı sırada) |
| `clues` | tanıya götüren bulgular |
| `pearl`, `trap`, `change` | sınav notu, sık hata, yaklaşımın değiştiği durum |
| `refs` | `references.js` içindeki doğrulanmış kaynak anahtarları |

Kurallar: kaynak uydurulmaz; eşik, doz ve kılavuz önerisi değiştiyse önce kaynak doğrulanır. Ekledikten sonra `npm run audit` çalıştırılır.
