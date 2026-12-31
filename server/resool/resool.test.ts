import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  APPROVED_RESOOL_BASE_URL,
  parseEnabledFlag,
  readResoolConfigFromEnv,
  redactResoolSecrets,
  validateResoolBaseUrl,
  validateResoolRelativePath,
} from './config.ts';
import { ResoolApiClient } from './client.ts';
import {
  convertArabicDigitsToEnglish,
  matchResoolContactToCustomer,
  normalizeArabicPersonName,
  normalizePhoneUnified,
} from './matching.ts';
import { createResoolAdminRouter } from './routes.ts';

function startTestServer(app: express.Express): Promise<{ url: string; close: () => Promise<void> }> {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        throw new Error('Unexpected server address');
      }
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        close: () =>
          new Promise((resClose) => {
            server.close(() => resClose());
          }),
      });
    });
  });
}

test('Resool config enforces strict HTTPS allowlist and blocks unsafe URLs/paths', () => {
  assert.ok(validateResoolBaseUrl(APPROVED_RESOOL_BASE_URL));
  assert.ok(validateResoolBaseUrl('https://api.resool.io/v1/'));

  assert.equal(validateResoolBaseUrl('http://api.resool.io/v1'), null);
  assert.equal(validateResoolBaseUrl('https://api.resool.io.evil.com/v1'), null);
  assert.equal(validateResoolBaseUrl('https://127.0.0.1/v1'), null);
  assert.equal(validateResoolBaseUrl('https://localhost:3000/v1'), null);
  assert.equal(validateResoolBaseUrl('https://user:pass@api.resool.io/v1'), null);
  assert.equal(validateResoolBaseUrl('https://api.resool.io/v2'), null);
  assert.equal(validateResoolBaseUrl('https://api.resool.io/v1?debug=1'), null);

  assert.equal(validateResoolRelativePath('/contacts?limit=1'), '/contacts?limit=1');
  assert.equal(validateResoolRelativePath('//evil.com/contacts'), null);
  assert.equal(validateResoolRelativePath('/../etc/passwd'), null);
  assert.equal(validateResoolRelativePath('https://api.resool.io/v1/contacts'), null);
  assert.equal(validateResoolRelativePath('/contacts\r\nX-Injected: 1'), null);

  const badEnv = readResoolConfigFromEnv({
    RESOOL_API_BASE_URL: 'http://evil.local/v1',
    RESOOL_API_TOKEN: 'secret_value_should_never_leak_12345',
  });
  assert.equal(badEnv.ok, false);
  assert.ok(!JSON.stringify(badEnv).includes('secret_value_should_never_leak_12345'));
});

test('Resool integration fails closed for RESOOL_ENABLED, missing token, and unset health path', async () => {
  // Exact fail-closed flag semantics
  assert.equal(parseEnabledFlag(undefined), false);
  assert.equal(parseEnabledFlag(''), false);
  assert.equal(parseEnabledFlag('   '), false);
  assert.equal(parseEnabledFlag('false'), false);
  assert.equal(parseEnabledFlag('FALSE'), false);
  assert.equal(parseEnabledFlag('0'), false);
  assert.equal(parseEnabledFlag('1'), false);
  assert.equal(parseEnabledFlag('yes'), false);
  assert.equal(parseEnabledFlag('on'), false);
  assert.equal(parseEnabledFlag('enabled'), false);
  assert.equal(parseEnabledFlag('invalid_value'), false);
  assert.equal(parseEnabledFlag('true'), true);
  assert.equal(parseEnabledFlag('TRUE'), true);
  assert.equal(parseEnabledFlag(' true '), true);

  // Default base URL remains unchanged and no unverified /contacts?limit=1 default remains
  const configSource = fs.readFileSync(path.join(process.cwd(), 'server/resool/config.ts'), 'utf-8');
  assert.ok(!configSource.includes('/contacts?limit=1'));
  const emptyConfig = readResoolConfigFromEnv({});
  assert.equal(emptyConfig.ok, true);
  assert.equal(emptyConfig.enabled, false);
  assert.equal(emptyConfig.configured, false);
  assert.equal(emptyConfig.config?.baseUrl, APPROVED_RESOOL_BASE_URL);
  assert.equal(emptyConfig.config?.healthPath, undefined);

  let called = 0;
  const mockFetch: typeof fetch = async () => {
    called += 1;
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  // Unset, empty, false, and unknown RESOOL_ENABLED values must ALL disable outbound calls
  const disabledEnvValues: Array<string | undefined> = [
    undefined,
    '',
    'false',
    '0',
    '1',
    'yes',
    'on',
    'unexpected',
  ];
  for (const val of disabledEnvValues) {
    const env: NodeJS.ProcessEnv = {
      RESOOL_API_TOKEN: 'dummy_token_123456',
      RESOOL_HEALTH_PATH: '/mock-health',
    };
    if (val !== undefined) env.RESOOL_ENABLED = val;
    const report = await new ResoolApiClient({ env, fetchImpl: mockFetch }).checkHealth();
    assert.equal(report.ok, false);
    assert.equal(report.enabled, false);
    assert.equal(report.status, 'disabled');
    assert.equal(report.errorCode, 'DISABLED');
    assert.equal(report.liveCheckAttempted, false);
    assert.equal(called, 0, `Network must not be called when RESOOL_ENABLED=${String(val)}`);
  }

  // Enabled=true but missing token -> NOT_CONFIGURED, zero network calls
  const missingToken = await new ResoolApiClient({
    env: { RESOOL_ENABLED: 'true', RESOOL_HEALTH_PATH: '/mock-health' },
    fetchImpl: mockFetch,
  }).checkHealth();
  assert.equal(missingToken.ok, false);
  assert.equal(missingToken.enabled, true);
  assert.equal(missingToken.configured, false);
  assert.equal(missingToken.status, 'not_configured');
  assert.equal(missingToken.errorCode, 'NOT_CONFIGURED');
  assert.equal(missingToken.liveCheckAttempted, false);
  assert.equal(called, 0);

  // Enabled=true + valid token + unset RESOOL_HEALTH_PATH -> HEALTH_PATH_REQUIRED, zero network calls
  const missingHealthPath = await new ResoolApiClient({
    env: { RESOOL_ENABLED: 'true', RESOOL_API_TOKEN: 'dummy_token_123456' },
    fetchImpl: mockFetch,
  }).checkHealth();
  assert.equal(missingHealthPath.ok, false);
  assert.equal(missingHealthPath.enabled, true);
  assert.equal(missingHealthPath.configured, false);
  assert.equal(missingHealthPath.status, 'not_configured');
  assert.equal(missingHealthPath.errorCode, 'HEALTH_PATH_REQUIRED');
  assert.equal(missingHealthPath.liveCheckAttempted, false);
  assert.equal(called, 0);

  // Enabled=true + valid token + empty/whitespace RESOOL_HEALTH_PATH -> HEALTH_PATH_REQUIRED
  const emptyHealthPath = await new ResoolApiClient({
    env: {
      RESOOL_ENABLED: 'true',
      RESOOL_API_TOKEN: 'dummy_token_123456',
      RESOOL_HEALTH_PATH: '   ',
    },
    fetchImpl: mockFetch,
  }).checkHealth();
  assert.equal(emptyHealthPath.errorCode, 'HEALTH_PATH_REQUIRED');
  assert.equal(emptyHealthPath.liveCheckAttempted, false);
  assert.equal(called, 0);

  // Enabled=true + valid token + unsafe RESOOL_HEALTH_PATH -> invalid_config, zero network calls
  const invalidHealthPath = await new ResoolApiClient({
    env: {
      RESOOL_ENABLED: 'true',
      RESOOL_API_TOKEN: 'dummy_token_123456',
      RESOOL_HEALTH_PATH: '//evil.example.com/steal',
    },
    fetchImpl: mockFetch,
  }).checkHealth();
  assert.equal(invalidHealthPath.ok, false);
  assert.equal(invalidHealthPath.status, 'invalid_config');
  assert.equal(invalidHealthPath.liveCheckAttempted, false);
  assert.equal(called, 0);
});

test('Resool client handles 200, 401, 403, 429, redirects, timeout, and redacts secrets', async () => {
  const SECRET = 'rsl_live_SUPER_SECRET_TOKEN_987654321';
  const logs: string[] = [];
  const captureLog = (_level: 'info' | 'warn' | 'error', msg: string) => logs.push(msg);

  // Test-only mocked health path (does not assume any unverified live Resool endpoint)
  const MOCK_ENV_BASE: NodeJS.ProcessEnv = {
    RESOOL_ENABLED: 'true',
    RESOOL_API_TOKEN: SECRET,
    RESOOL_API_BASE_URL: APPROVED_RESOOL_BASE_URL,
    RESOOL_HEALTH_PATH: '/mock-health',
  };

  // 200 OK — verify Bearer header sent, redirect:'error', never leaks token or payload
  const okClient = new ResoolApiClient({
    env: MOCK_ENV_BASE,
    logger: captureLog,
    fetchImpl: async (url, init) => {
      assert.equal(String(url), 'https://api.resool.io/v1/mock-health');
      assert.equal(init?.method, 'GET');
      assert.equal(init?.redirect, 'error');
      const auth = new Headers(init?.headers).get('authorization');
      assert.equal(auth, `Bearer ${SECRET}`);
      return new Response(JSON.stringify({ data: [{ phone: '+201000000000', name: 'PII_TEST' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  const okReport = await okClient.checkHealth();
  assert.equal(okReport.ok, true);
  assert.equal(okReport.status, 'ok');
  assert.equal(okReport.httpStatus, 200);
  assert.ok(!JSON.stringify(okReport).includes(SECRET));
  assert.ok(!JSON.stringify(okReport).includes('PII_TEST'));

  // 401 Unauthorized
  const c401 = new ResoolApiClient({
    env: MOCK_ENV_BASE,
    logger: captureLog,
    fetchImpl: async () => new Response('invalid token ' + SECRET, { status: 401 }),
  });
  const r401 = await c401.checkHealth();
  assert.equal(r401.ok, false);
  assert.equal(r401.status, 'auth_failed');
  assert.equal(r401.errorCode, 'UNAUTHORIZED');
  assert.equal(r401.httpStatus, 401);
  assert.ok(!JSON.stringify(r401).includes(SECRET));

  // 403 Forbidden
  const c403 = new ResoolApiClient({
    env: MOCK_ENV_BASE,
    logger: captureLog,
    fetchImpl: async () => new Response('forbidden', { status: 403 }),
  });
  const r403 = await c403.checkHealth();
  assert.equal(r403.ok, false);
  assert.equal(r403.status, 'auth_failed');
  assert.equal(r403.errorCode, 'FORBIDDEN');
  assert.equal(r403.httpStatus, 403);

  // 429 Rate Limited
  const c429 = new ResoolApiClient({
    env: MOCK_ENV_BASE,
    logger: captureLog,
    fetchImpl: async () =>
      new Response('too many requests', {
        status: 429,
        headers: { 'retry-after': '12' },
      }),
  });
  const r429 = await c429.checkHealth();
  assert.equal(r429.ok, false);
  assert.equal(r429.status, 'rate_limited');
  assert.equal(r429.errorCode, 'RATE_LIMITED');
  assert.equal(r429.retryAfterSeconds, 12);

  // Unauthorized Redirect Blocked (both thrown error & 302 status)
  const cRedirect = new ResoolApiClient({
    env: MOCK_ENV_BASE,
    logger: captureLog,
    fetchImpl: async () =>
      new Response('', {
        status: 302,
        headers: { location: 'https://evil.example.com/steal' },
      }),
  });
  const rRedirect = await cRedirect.checkHealth();
  assert.equal(rRedirect.ok, false);
  assert.equal(rRedirect.errorCode, 'REDIRECT_BLOCKED');
  assert.equal(rRedirect.status, 'unreachable');

  // Timeout via AbortController
  const cTimeout = new ResoolApiClient({
    env: { ...MOCK_ENV_BASE, RESOOL_TIMEOUT_MS: '1000' },
    logger: captureLog,
    fetchImpl: async (_url, init) =>
      new Promise<globalThis.Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('The operation was aborted.');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      }),
  });
  const rTimeout = await cTimeout.checkHealth();
  assert.equal(rTimeout.ok, false);
  assert.equal(rTimeout.errorCode, 'TIMEOUT');
  assert.equal(rTimeout.status, 'timeout');

  // Redaction check across all captured logs and direct helper
  const redacted = redactResoolSecrets(`Authorization: Bearer ${SECRET} leaked=${SECRET}`, SECRET);
  assert.ok(!redacted.includes(SECRET));
  for (const line of logs) {
    assert.ok(!line.includes(SECRET));
  }
});

test('Resool admin router enforces auth, permissions, no-store, and read-only lock', async () => {
  const fakeAuthGuard =
    () => (req: Request, res: Response, next: NextFunction): void => {
      const auth = String(req.headers.authorization || '');
      if (!auth) {
        res.status(401).json({ ok: false, error: 'unauthorized' });
        return;
      }
      if (auth === 'Bearer viewer') {
        res.status(403).json({ ok: false, error: 'forbidden' });
        return;
      }
      if (auth === 'Bearer admin') {
        next();
        return;
      }
      res.status(403).json({ ok: false, error: 'forbidden' });
    };

  const app = express();
  app.use(
    '/api/admin/resool',
    createResoolAdminRouter({
      requireAdminPermission: fakeAuthGuard,
      clientFactory: () =>
        new ResoolApiClient({
          env: {},
          fetchImpl: async () => new Response('{}', { status: 200 }),
        }),
    })
  );

  const srv = await startTestServer(app);
  try {
    const unauth = await fetch(`${srv.url}/api/admin/resool/health`);
    assert.equal(unauth.status, 401);
    assert.equal(unauth.headers.get('cache-control'), 'no-store');

    const forbidden = await fetch(`${srv.url}/api/admin/resool/health`, {
      headers: { Authorization: 'Bearer viewer' },
    });
    assert.equal(forbidden.status, 403);

    const allowed = await fetch(`${srv.url}/api/admin/resool/health`, {
      headers: { Authorization: 'Bearer admin' },
    });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers.get('cache-control'), 'no-store');
    assert.equal(allowed.headers.get('x-content-type-options'), 'nosniff');
    const body = (await allowed.json()) as {
      status: string;
      phase: string;
      enabled: boolean;
      errorCode: string;
      liveCheckAttempted: boolean;
    };
    assert.equal(body.phase, 'phase1_read_only');
    assert.equal(body.enabled, false);
    assert.equal(body.status, 'disabled');
    assert.equal(body.errorCode, 'DISABLED');
    assert.equal(body.liveCheckAttempted, false);

    // Phase 1 hard lock against mutations
    const postBlocked = await fetch(`${srv.url}/api/admin/resool/contacts`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin' },
    });
    assert.equal(postBlocked.status, 405);
  } finally {
    await srv.close();
  }
});

test('Phone normalization unifies Arabic/English digits and blocks shared-phone auto-merge', () => {
  assert.equal(convertArabicDigitsToEnglish('٠١٠١٢٣٤٥٦٧٨'), '01012345678');
  assert.equal(convertArabicDigitsToEnglish('۰۱۰۱۲۳۴۵۶۷۸'), '01012345678');

  const variants = [
    '01012345678',
    '+20 10-1234-5678',
    '00201012345678',
    '2001012345678',
    '٠١٠١٢٣٤٥٦٧٨',
    '+٢٠ ١٠ ١٢٣٤ ٥٦٧٨',
    '۰۱۰۱۲۳۴۵۶۷۸',
  ];
  for (const v of variants) {
    const norm = normalizePhoneUnified(v);
    assert.equal(norm.isValid, true, `Expected valid phone for ${v}`);
    assert.equal(norm.e164Digits, '201012345678');
    assert.equal(norm.e164, '+201012345678');
    assert.equal(norm.phoneLast9, '012345678');
  }

  assert.equal(normalizePhoneUnified('1234').isValid, false);
  assert.equal(normalizePhoneUnified('abc').isValid, false);

  assert.equal(normalizeArabicPersonName('أَحْمَدُ مُحَمَّد'), normalizeArabicPersonName('احمد محمد'));
  assert.equal(normalizeArabicPersonName('فاطمة'), normalizeArabicPersonName('فاطمه'));

  const existing = [
    {
      id: 'cust_1',
      fullName: 'أحمد محمود حسن',
      phoneNumber: '+201012345678',
      resoolContactId: 'rc_100',
    },
  ];

  // Exact external ID match -> auto-link safe
  assert.equal(
    matchResoolContactToCustomer({ resoolContactId: 'rc_100', fullName: 'مختلف' }, existing).decision,
    'exact_external_id'
  );

  // Exact Arabic-normalized phone + name match -> auto-link safe
  const exact = matchResoolContactToCustomer(
    { fullName: 'احمد محمود حسن', phoneNumber: '٠١٠١٢٣٤٥٦٧٨' },
    existing
  );
  assert.equal(exact.decision, 'exact_phone_and_name');
  assert.equal(exact.allowAutoMerge, true);

  // Shared phone with DIFFERENT name -> STRICTLY BLOCK auto-merge
  const conflict = matchResoolContactToCustomer(
    { fullName: 'سارة محمود حسن', phoneNumber: '01012345678' },
    existing
  );
  assert.equal(conflict.decision, 'shared_phone_conflict');
  assert.equal(conflict.allowAutoMerge, false);
  assert.equal(conflict.conflictingCustomers.length, 1);

  // Same name, different phone -> do not auto-merge
  const nameOnly = matchResoolContactToCustomer(
    { fullName: 'أحمد محمود حسن', phoneNumber: '01199887766' },
    existing
  );
  assert.equal(nameOnly.decision, 'similar_name_only');
  assert.equal(nameOnly.allowAutoMerge, false);

  // No match
  const none = matchResoolContactToCustomer(
    { fullName: 'خالد علي', phoneNumber: '01233445566' },
    existing
  );
  assert.equal(none.decision, 'no_match');
  assert.equal(none.allowAutoMerge, false);
});

test('Secrets are excluded from frontend source, .env.example stays clean, and .dockerignore blocks .env files', () => {
  const envExample = fs.readFileSync(path.join(process.cwd(), '.env.example'), 'utf-8');
  assert.match(envExample, /^RESOOL_API_TOKEN=\s*$/m);
  assert.match(envExample, /^RESOOL_API_BASE_URL=\s*$/m);
  assert.doesNotMatch(envExample, /^VITE_RESOOL_/m);

  const dockerIgnore = fs.readFileSync(path.join(process.cwd(), '.dockerignore'), 'utf-8');
  assert.match(dockerIgnore, /^\.env\s*$/m);
  assert.match(dockerIgnore, /^\.env\.\*\s*$/m);

  // Walk src/ to ensure no server Resool token or direct api.resool.io calls exist in client bundle
  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (/\.(ts|tsx|js|jsx|json|html)$/.test(entry.name)) out.push(full);
    }
    return out;
  };
  for (const file of walk(path.join(process.cwd(), 'src'))) {
    const content = fs.readFileSync(file, 'utf-8');
    assert.ok(!content.includes('RESOOL_API_TOKEN'), `Secret env name leaked in ${file}`);
    assert.ok(!content.includes('VITE_RESOOL_'), `VITE_RESOOL_ found in ${file}`);
    assert.ok(!content.includes('api.resool.io'), `Direct api.resool.io call found in ${file}`);
  }
});
