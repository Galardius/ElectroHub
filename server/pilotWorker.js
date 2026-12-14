import { createAccessVerifier, createSessionHandler } from './accessIdentity.js';

let accessConfig;
let verifyAccess;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname !== '/api/session') {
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
      return await createSessionHandler({ verifyAccess, database: env.DB })(request);
    } catch {
      return Response.json({ error: 'session_unavailable' }, {
        status: 503, headers: { 'Cache-Control': 'no-store' },
      });
    }
  },
};
