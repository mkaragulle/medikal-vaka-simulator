import { createRemoteJWKSet, jwtVerify } from 'jose';

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));

export function membershipFor(payload, now = Date.now()) {
  if (!payload?.sub || payload.sub.length > 128 || payload.email_verified !== true ||
      !payload.email || payload.firebase?.sign_in_provider !== 'google.com') return null;
  const plus = Number.isSafeInteger(payload.plusUntil) && payload.plusUntil > now;
  return { uid: payload.sub, tier: plus ? 'plus' : 'member', until: plus ? payload.plusUntil : null };
}

// Only a Firebase ID token from this project can grant account privileges.
export async function identity(req) {
  const header = req.headers.authorization;
  if (!header) return { tier: 'guest' };
  const token = /^Bearer (\S+)$/i.exec(header)?.[1];
  const project = process.env.VITE_FIREBASE_PROJECT_ID;
  if (!project || !token) return null;
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ['RS256'], audience: project, issuer: 'https://securetoken.google.com/' + project,
      requiredClaims: ['sub','exp','iat','auth_time'], clockTolerance: 5,
    });
    return membershipFor(payload);
  } catch {
    return null;
  }
}

export async function requirePlus(req, res) {
  const access = await identity(req);
  if (access?.tier === 'plus') return true;
  res.status(403).json({ error: 'Bu araç için aktif KlinikIQ Plus üyeliği gerekiyor.' });
  return false;
}
