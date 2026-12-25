const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { createApiServer, parseCookies, resolvePublicBaseUrl } = require('../server-api/server');

const ENV_KEYS = ['AUTH_PUBLIC_BASE_URL', 'CORS_ALLOWED_ORIGINS', 'TRUST_PROXY'];

async function startServer(options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexamap-server-test-'));
  const server = createApiServer({ usersFile: path.join(dir, 'users.json'), ...options });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    port,
    base: `http://127.0.0.1:${port}`,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

function rawRequest(port, { method = 'GET', path: reqPath = '/', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: reqPath, headers, setHost: false }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function postJson(base, route, payload, headers = {}) {
  return fetch(`${base}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  });
}

async function registerUser(base, suffix = 'one') {
  const res = await postJson(base, '/api/auth/register', {
    name: 'Test Person',
    username: `tester-${suffix}`,
    email: `tester-${suffix}@example.com`,
    password: 'password-123',
  });
  assert.equal(res.status, 200);
  return res.headers.get('set-cookie').split(';')[0];
}

test.beforeEach(() => {
  ENV_KEYS.forEach((key) => { delete process.env[key]; });
});

test('parseCookies tolerates malformed percent-encoding', () => {
  const cookies = parseCookies({ headers: { cookie: 'a=%E0%A4%A; b=ok%20value' } });
  assert.equal(cookies.a, '%E0%A4%A');
  assert.equal(cookies.b, 'ok value');
});

test('malformed cookie and Host headers do not crash the server', async () => {
  const srv = await startServer();
  try {
    const badCookie = await rawRequest(srv.port, {
      path: '/api/auth/session',
      headers: { Host: 'localhost', Cookie: 'nexamap_session=%E0%A4%A' },
    });
    assert.equal(badCookie.status, 200);
    const badHost = await rawRequest(srv.port, { path: '/health', headers: { Host: 'a b' } });
    assert.ok(badHost.status === 200 || badHost.status === 400);
    const health = await fetch(`${srv.base}/health`);
    assert.equal(health.status, 200);
  } finally {
    await srv.close();
  }
});

test('POST bodies must be JSON and are size limited', async () => {
  const srv = await startServer();
  try {
    const formPost = await fetch(`${srv.base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{"identifier":"x","password":"y"}',
    });
    assert.equal(formPost.status, 415);
    const huge = await postJson(srv.base, '/api/auth/login', { padding: 'x'.repeat(2 * 1024 * 1024) });
    assert.equal(huge.status, 413);
    const invalid = await fetch(`${srv.base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not json',
    });
    assert.equal(invalid.status, 400);
  } finally {
    await srv.close();
  }
});

test('CORS headers are only sent to allowed origins', async () => {
  process.env.CORS_ALLOWED_ORIGINS = 'https://maps.example.org';
  const srv = await startServer();
  try {
    const evil = await fetch(`${srv.base}/health`, { headers: { Origin: 'https://evil.example' } });
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
    const allowed = await fetch(`${srv.base}/health`, { headers: { Origin: 'https://maps.example.org' } });
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://maps.example.org');
    assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');
  } finally {
    await srv.close();
  }
});

test('map assistant requires a session and is rate limited per user', async () => {
  const calls = [];
  const srv = await startServer({
    assistantRateLimit: { limit: 2, windowMs: 60 * 1000 },
    callMapAssistant: async (question) => {
      calls.push(question);
      return { ok: true, answer: `echo: ${question}` };
    },
  });
  try {
    const anonymous = await postJson(srv.base, '/api/map-assistant', { question: 'hello' });
    assert.equal(anonymous.status, 401);
    assert.equal(calls.length, 0);

    const cookie = await registerUser(srv.base);
    const first = await postJson(srv.base, '/api/map-assistant', { question: 'hello' }, { Cookie: cookie });
    assert.equal(first.status, 200);
    assert.equal((await first.json()).answer, 'echo: hello');
    await postJson(srv.base, '/api/map-assistant', { question: 'again' }, { Cookie: cookie });
    const limited = await postJson(srv.base, '/api/map-assistant', { question: 'third' }, { Cookie: cookie });
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get('retry-after')) > 0);
    assert.equal(calls.length, 2);
  } finally {
    await srv.close();
  }
});

test('map assistant errors are not passed through verbatim', async () => {
  const srv = await startServer({
    callMapAssistant: async () => ({ ok: false, status: 502, error: 'The map assistant is temporarily unavailable.' }),
  });
  try {
    const cookie = await registerUser(srv.base);
    const res = await postJson(srv.base, '/api/map-assistant', { question: 'hello' }, { Cookie: cookie });
    assert.equal(res.status, 502);
    assert.equal((await res.json()).error, 'The map assistant is temporarily unavailable.');
  } finally {
    await srv.close();
  }
});

test('login attempts are rate limited per client', async () => {
  const srv = await startServer({ authRateLimit: { limit: 3, windowMs: 60 * 1000 } });
  try {
    const statuses = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await postJson(srv.base, '/api/auth/login', { identifier: 'nobody', password: 'wrong-password' });
      statuses.push(res.status);
    }
    assert.deepEqual(statuses, [401, 401, 401, 429]);
  } finally {
    await srv.close();
  }
});

test('session cookie is Secure behind an HTTPS proxy', async () => {
  process.env.TRUST_PROXY = '1';
  const srv = await startServer();
  try {
    const res = await postJson(srv.base, '/api/auth/register', {
      name: 'Secure Person',
      username: 'secure-person',
      email: 'secure@example.com',
      password: 'password-123',
    }, { 'X-Forwarded-Proto': 'https' });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('set-cookie'), /; Secure/);
  } finally {
    await srv.close();
  }
});

test('session cookie is not Secure over plain HTTP in development', async () => {
  const srv = await startServer();
  try {
    const cookie = await postJson(srv.base, '/api/auth/register', {
      name: 'Dev Person',
      username: 'dev-person',
      email: 'dev@example.com',
      password: 'password-123',
    });
    assert.doesNotMatch(cookie.headers.get('set-cookie'), /Secure/);
  } finally {
    await srv.close();
  }
});

test('resolvePublicBaseUrl ignores untrusted Origin and Referer headers', () => {
  const req = {
    headers: { host: 'api.internal:8787', origin: 'https://evil.example', referer: 'https://evil.example/page' },
    socket: {},
  };
  assert.equal(resolvePublicBaseUrl(req), 'http://api.internal:8787');

  const devReq = { headers: { host: 'localhost:5173', origin: 'http://localhost:5173' }, socket: {} };
  assert.equal(resolvePublicBaseUrl(devReq), 'http://localhost:5173');

  process.env.AUTH_PUBLIC_BASE_URL = 'https://maps.example.org/';
  assert.equal(resolvePublicBaseUrl(req), 'https://maps.example.org');
});
