const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { openStore, resolveStorePaths } = require('../server-api/store');
const { createLocalUser, createPasswordHash, authenticateLocalUser, upsertOAuthUser } = require('../server-api/auth');
const { createApiServer } = require('../server-api/server');

const HOUR = 60 * 60 * 1000;

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexamap-store-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function addUser(store, username = 'tester') {
  return createLocalUser(store, {
    name: 'Test Person', username, email: `${username}@example.com`, password: 'password-123',
  });
}

test('resolveStorePaths keeps the database next to a configured legacy accounts file', () => {
  const custom = path.join('persistent', 'users.json');
  assert.equal(resolveStorePaths({ AUTH_USERS_FILE: custom }).dbFile, path.join('persistent', 'nexamap.db'));
  assert.equal(resolveStorePaths({ AUTH_USERS_FILE: custom, AUTH_DB_FILE: 'other.db' }).dbFile, 'other.db');
  assert.match(resolveStorePaths({}).dbFile, /server-api[\\/]data[\\/]nexamap\.db$/);
});

test('accounts and sessions survive an API server restart', async (t) => {
  const store = { dbFile: path.join(tempDir(t), 'nexamap.db') };
  const start = async () => {
    const server = createApiServer({ store });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return { server, base: `http://127.0.0.1:${server.address().port}` };
  };
  const stop = ({ server }) => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); });
  const session = async (base, cookie) => (await fetch(`${base}/api/auth/session`, { headers: { Cookie: cookie } })).json();

  const first = await start();
  const registered = await fetch(`${first.base}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test Person', username: 'tester', email: 't@example.com', password: 'password-123' }),
  });
  const cookie = registered.headers.get('set-cookie').split(';')[0];
  await stop(first);

  const second = await start();
  const restored = await session(second.base, cookie);
  assert.equal(restored.authenticated, true);
  assert.equal(restored.user.username, 'tester');
  await fetch(`${second.base}/api/auth/logout`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: '{}',
  });
  await stop(second);

  const third = await start();
  assert.equal((await session(third.base, cookie)).authenticated, false);
  await stop(third);
});

test('two servers sharing a database see each other\'s accounts and sessions', (t) => {
  const dbFile = path.join(tempDir(t), 'nexamap.db');
  const a = openStore({ dbFile });
  const b = openStore({ dbFile });
  const user = addUser(a);
  const token = a.createSession(user.id, HOUR);
  assert.equal(b.useSession(token, HOUR), user.id);
  assert.throws(() => addUser(b), /email already exists/i);
  a.close();
  b.close();
});

test('session tokens are stored hashed, expire, and are renewed by use', (t) => {
  const dbFile = path.join(tempDir(t), 'nexamap.db');
  const store = openStore({ dbFile });
  const user = addUser(store);
  const token = store.createSession(user.id, 10 * HOUR, 0);
  assert.equal(store.useSession(token, 10 * HOUR, 9 * HOUR), user.id);
  assert.equal(store.useSession(token, 10 * HOUR, 18 * HOUR), user.id, 'renewed by the previous use');
  assert.equal(store.useSession(token, 10 * HOUR, 29 * HOUR), null, 'expired');
  store.deleteExpiredSessions(29 * HOUR);
  const live = store.createSession(user.id, HOUR);
  store.close();

  const db = new DatabaseSync(dbFile);
  const rows = db.prepare('SELECT token_hash FROM sessions').all();
  db.close();
  assert.equal(rows.length, 1);
  assert.notEqual(rows[0].token_hash, live);
});

test('accounts from the JSON file are imported once', (t) => {
  t.mock.method(console, 'log', () => {});
  const dir = tempDir(t);
  const files = { dbFile: path.join(dir, 'nexamap.db'), legacyUsersFile: path.join(dir, 'users.json') };
  const legacy = {
    users: [
      {
        id: 'usr_1', name: 'Local', username: 'local', email: 'local@example.com',
        passwordHash: createPasswordHash('password-123'), authProvider: 'local', avatarUrl: null,
        createdAt: '2026-12-01T00:00:00.000Z', lastLoginAt: '2026-12-01T00:00:00.000Z',
      },
      { id: 'usr_2', name: 'G One', username: null, email: '', authProvider: 'google', providerUserId: 'g1' },
      { id: 'usr_3', name: 'G Two', username: null, email: '', authProvider: 'google', providerUserId: 'g2' },
    ],
  };
  fs.writeFileSync(files.legacyUsersFile, JSON.stringify(legacy));

  const store = openStore(files);
  assert.equal(store.countUsers(), 3);
  assert.equal(authenticateLocalUser(store, 'local', 'password-123').id, 'usr_1');
  assert.equal(upsertOAuthUser(store, { provider: 'google', providerUserId: 'g2', name: 'G Two' }).id, 'usr_3');
  store.close();

  const reopened = openStore(files);
  assert.equal(reopened.countUsers(), 3);
  reopened.close();
  assert.deepEqual(JSON.parse(fs.readFileSync(files.legacyUsersFile, 'utf8')), legacy, 'the JSON file is left alone');
});

test('a damaged accounts file stops the import and can be retried', (t) => {
  t.mock.method(console, 'log', () => {});
  const dir = tempDir(t);
  const files = { dbFile: path.join(dir, 'nexamap.db'), legacyUsersFile: path.join(dir, 'users.json') };
  fs.writeFileSync(files.legacyUsersFile, '{"users": [');
  assert.throws(() => openStore(files), /could not import accounts/i);
  fs.writeFileSync(files.legacyUsersFile, '{"users": []}');
  const store = openStore(files);
  assert.equal(store.countUsers(), 0);
  store.close();
});
