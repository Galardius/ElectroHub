const ASSERTION_HEADER = 'Cf-Access-Jwt-Assertion';
const ACCESS_TEAM = /^https:\/\/[a-z0-9][a-z0-9-]*\.cloudflareaccess\.com$/;
const BASE64_URL = /^[A-Za-z0-9_-]+$/;
const decoder = new TextDecoder('utf-8', { fatal: true });

function decodeBase64Url(value) {
  if (!BASE64_URL.test(value)) throw new Error('Invalid base64url');
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (byte) => byte.charCodeAt(0));
}

function decodePart(value) {
  const decoded = JSON.parse(decoder.decode(decodeBase64Url(value)));
  if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) throw new Error('Invalid JWT part');
  return decoded;
}

export function createAccessVerifier({
  issuer,
  audience,
  fetchKeys = fetch,
  now = () => Date.now(),
}) {
  if (typeof issuer !== 'string' || !ACCESS_TEAM.test(issuer) ||
      typeof audience !== 'string' || !audience.trim()) {
    throw new Error('Cloudflare Access issuer and application audience are required');
  }

  let cache;
  let pending;
  let refreshAfterUnknownKey = 0;
  async function signingKeys(force = false) {
    if (!force && cache && cache.expiresAt > now()) return cache.keys;
    if (!pending) {
      pending = (async () => {
        const response = await fetchKeys(`${issuer}/cdn-cgi/access/certs`, { redirect: 'error' });
        if (!response.ok) throw new Error('Access signing keys unavailable');
        const body = await response.json();
        if (!Array.isArray(body.keys)) throw new Error('Invalid Access key response');
        const keys = body.keys.filter((key) => key?.kty === 'RSA' && key.alg === 'RS256' &&
          key.use === 'sig' && typeof key.kid === 'string');
        cache = { keys, expiresAt: now() + 300_000 };
        return keys;
      })().finally(() => { pending = undefined; });
    }
    return pending;
  }

  return async function verifyAccess(request) {
    const assertion = request.headers.get(ASSERTION_HEADER);
    if (!assertion || assertion.length > 32768) return null;
    try {
      const parts = assertion.split('.');
      if (parts.length !== 3) return null;
      const [head, body, signature] = parts;
      const header = decodePart(head);
      const claims = decodePart(body);
      const seconds = Math.floor(now() / 1000);
      if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid ||
          claims.iss !== issuer || !Array.isArray(claims.aud) || !claims.aud.includes(audience) ||
          !Number.isSafeInteger(claims.exp) || claims.exp <= seconds ||
          (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > seconds)) ||
          typeof claims.sub !== 'string' || !claims.sub.trim() ||
          typeof claims.email !== 'string' || !claims.email.trim()) return null;

      const candidates = await signingKeys();
      let key = candidates.find((entry) => entry.kid === header.kid);
      // A new key after rotation should not require restarting the Worker.
      if (!key && now() >= refreshAfterUnknownKey) {
        refreshAfterUnknownKey = now() + 30_000;
        const refreshed = await signingKeys(true);
        key = refreshed.find((entry) => entry.kid === header.kid);
      }
      if (!key) return null;
      const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
      const publicKey = await crypto.subtle.importKey('jwk', key, algorithm, false, ['verify']);
      const valid = await crypto.subtle.verify(algorithm, publicKey,
        decodeBase64Url(signature), new TextEncoder().encode(`${head}.${body}`));
      if (!valid) return null;

      return { issuer: claims.iss, subject: claims.sub, email: claims.email.trim().toLowerCase() };
    } catch {
      return null;
    }
  };
}

export function createSessionHandler({ verifyAccess, database }) {
  function readMember(identity) {
    return database.prepare(`
      SELECT id, display_name AS name, role
      FROM team_members
      WHERE identity_issuer = ? AND identity_subject = ? AND active = 1
    `).bind(identity.issuer, identity.subject).first();
  }

  return async function handleSession(request) {
    const headers = { 'Cache-Control': 'no-store' };
    if (request.method !== 'GET') {
      return Response.json({ error: 'method_not_allowed' }, { status: 405, headers: { ...headers, Allow: 'GET' } });
    }
    const identity = await verifyAccess(request);
    if (!identity) {
      return Response.json({ error: 'authentication_required' }, { status: 401, headers });
    }
    let member;
    try {
      member = await readMember(identity);
      if (!member) {
        // An invitation authorizes the first verified subject for this address only.
        await database.prepare(`
          INSERT INTO team_members (id, identity_issuer, identity_subject, email, display_name, role)
          SELECT ?, identity_issuer, ?, email, display_name, role
          FROM pilot_invites
          WHERE identity_issuer = ? AND email = ? AND active = 1
          ON CONFLICT DO NOTHING
        `).bind(crypto.randomUUID(), identity.subject, identity.issuer, identity.email).run();
        member = await readMember(identity);
      }
    } catch {
      return Response.json({ error: 'session_unavailable' }, { status: 503, headers });
    }
    if (!member) {
      return Response.json({ error: 'access_denied' }, { status: 403, headers });
    }
    return Response.json({ member }, { headers });
  };
}
