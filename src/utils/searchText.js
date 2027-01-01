// Türkçe harfe ve alt simgeye duyarsız arama.
export const fold = (value) => String(value || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[₀-₉]/g, (digit) => String(digit.charCodeAt(0) - 0x2080));
export const matches = (text, query) => fold(query).split(/\s+/).filter(Boolean).every((word) => text.includes(word));
