import { identity } from '../server/access.js';

export default async function handler(req,res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') return res.status(405).end();
  const access = await identity(req);
  if (!access) return res.status(401).json({error:'Oturum doğrulanamadı. Google ile tekrar giriş yap.'});
  const { getCatalog } = await import('../server/catalog.js');
  const data = getCatalog(access.tier, Number(req.query?.page ?? 0));
  if (!data) return res.status(404).end();
  return res.status(200).json({...access,...data});
}
