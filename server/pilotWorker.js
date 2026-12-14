import { createAccessVerifier, createSessionHandler } from './accessIdentity.js';

let accessConfig;
let verifyAccess;

export async function handleStorageStatus(request, handleSession, bucket) {
  const session = await handleSession(request);
  if (!session.ok) return session;

  const headers = { 'Cache-Control': 'no-store' };
  try {
    const probe = await bucket?.head('system/pilot-storage-check.txt');
    if (probe?.size > 0) return Response.json({ storage: 'ready' }, { headers });
  } catch {
    // The status route does not expose storage errors or object metadata.
  }
  return Response.json({ error: 'storage_unavailable' }, { status: 503, headers });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname !== '/api/session' && pathname !== '/api/storage') {
      if (!pathname.startsWith('/api/') && env.ASSETS) return env.ASSETS.fetch(request);
      return new Response(null, { status: 404 });
    }
    try {
      const issuer = env.ACCESS_ISSUER;
      const audience = env.ACCESS_AUDIENCE;
      if (!env.DB) throw new Error('D1 binding missing');
      if (!verifyAccess || accessConfig.issuer !== issuer || accessConfig.audience !== audience) {
        verifyAccess = createAccessVerifier({ issuer, audience });
        accessConfig = { issuer, audience };
      }
      const handleSession = createSessionHandler({ verifyAccess, database: env.DB });
      return pathname === '/api/storage'
        ? await handleStorageStatus(request, handleSession, env.PILOT_FILES)
        : await handleSession(request);
    } catch {
      return Response.json({ error: 'session_unavailable' }, {
        status: 503, headers: { 'Cache-Control': 'no-store' },
      });
    }
  },
};
