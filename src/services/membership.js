import { getFirebaseAuth, isFirebaseConfigured } from './firebaseClient.js';
import { signOut, onAuthStateChanged } from 'firebase/auth';

let bank = null;
export const getBank = () => bank;
export async function clearMembership() {
  bank = null;
  if (isFirebaseConfigured()) await signOut(getFirebaseAuth());
}

export async function fetchBank(guest = false) {
  let token;
  if (!guest) {
    if (!isFirebaseConfigured()) throw Error('Google girişi şu an kullanılamıyor.');
    const auth = getFirebaseAuth();
    await auth.authStateReady();
    if (!auth.currentUser) throw Error('Google ile tekrar giriş yap.');
    token = await auth.currentUser.getIdToken(true);
  }
  const page = async index => {
    const response = await fetch('/api/study-access?page=' + index, {
      cache:'no-store', signal:AbortSignal.timeout(30000),
      headers:token ? { Authorization: 'Bearer ' + token } : {},
    });
    if (!response.ok) throw Error('Çalışma seti doğrulanamadı. Tekrar giriş yap.');
    return response.json();
  };
  const first = await page(0);
  const next = { ...first, cases: [...first.cases] };
  for (let i = 1; i < first.pages; i += 3) {
    const count = Math.min(3, first.pages - i);
    const batch = await Promise.all(Array.from({length:count}, (_, offset) => page(i+offset)));
    for (const data of batch) {
      if (data.uid !== first.uid || data.tier !== first.tier) throw Error('Oturum değişti.');
      next.cases.push(...data.cases);
    }
  }
  const expected = guest ? [20,50] : first.tier === 'member' ? [40,100] : [first.totals.cases,first.totals.cards];
  if ((guest && first.tier !== 'guest') || (!guest && first.uid !== getFirebaseAuth().currentUser?.uid) ||
      next.cases.length !== expected[0] || next.cards.length !== expected[1]) throw Error('Çalışma seti eksik.');
  bank = next;
  return bank;
}


export function watchMembership(uid, end) {
  if (!uid || !isFirebaseConfigured()) return;
  return onAuthStateChanged(getFirebaseAuth(), user => {
    if (user?.uid !== uid) end();
  });
}
