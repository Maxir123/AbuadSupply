jest.mock('../config/arcjet', () => ({
  initArcjet: jest.fn().mockResolvedValue({}),
  getArcjet: jest.fn(() => ({ withRule: () => ({ protect: jest.fn() }) })),
  getArcjetModule: jest.fn(() => ({
    slidingWindow: jest.fn(() => ({})),
    detectBot: jest.fn(() => ({})),
  })),
  arcjetMiddleware: jest.fn(() => (_req, _res, next) => next()),
}));

const request = require('supertest');
const { MODULES } = require('../modules');
const { createApp, ARCJET_EXCLUDED_PATHS } = require('../app');

describe('Domain boundaries and removed legacy endpoints', () => {
  const { app } = createApp({ skipArcjet: true });

  test('registers all 9 Phase 1 target domain modules cleanly', () => {
    const domainNames = MODULES.map((m) => m.DOMAIN);
    expect(domainNames).toEqual(
      expect.arrayContaining([
        'messaging',
        'accounts',
        'marketplace',
        'advertising',
        'social',
        'direct-selling',
        'affiliates',
        'manufacturers',
        'admin',
      ])
    );
    expect(domainNames.length).toBe(9);
  });

  test('health and webhook bypass configuration work as expected', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body).toEqual({ ok: true });

    const root = await request(app).get('/');
    expect(root.status).toBe(200);

    expect(ARCJET_EXCLUDED_PATHS.has('/api/paystack/webhook')).toBe(true);
    expect(ARCJET_EXCLUDED_PATHS.has('/api/subscriptions/webhook')).toBe(true);
    expect(ARCJET_EXCLUDED_PATHS.has('/api/webhooks/clerk')).toBe(true);
  });

  test('CORS allows configured origin and blocks disallowed origin', async () => {
    const allowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:3000');
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    const deniedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted-site.example.com');
    expect(deniedRes.headers['access-control-allow-origin']).toBeUndefined();
    expect(deniedRes.status).toBe(500);
  });

  test('removed obsolete routes (jobs, services, loyalty, referrals, debug endpoints) return 404', async () => {
    const deadPaths = [
      '/api/jobs',
      '/api/services',
      '/api/loyalty',
      '/api/referrals',
      '/api/debug-wallet',
      '/api/debug-gross-sales',
      '/api/vendor-banks',
    ];

    for (const urlPath of deadPaths) {
      const res = await request(app).get(urlPath);
      expect(res.status).toBe(404);
    }
  });
});
