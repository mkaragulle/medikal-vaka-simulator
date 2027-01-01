// Şifreler tarayıcıda düz metin tutulmaz; PBKDF2 ile türetilmiş özet saklanır.
// Not: Bu yalnızca cihaz içi hesaplar içindir, sunucu tarafı kimlik doğrulamanın yerini tutmaz.
const ITERATIONS = 210000;
const toHex = (buffer) => Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array((hex.match(/../g) || []).map((pair) => parseInt(pair, 16)));

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: toHex(salt), iterations: ITERATIONS, hash: await derive(password, salt, ITERATIONS) };
}

export async function verifyPassword(password, record) {
  if (!record?.hash || !record?.salt) return false;
  return (await derive(password, fromHex(record.salt), record.iterations || ITERATIONS)) === record.hash;
}
