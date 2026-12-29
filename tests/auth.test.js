const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createPasswordHash,
  verifyPassword,
  createLocalUser,
  authenticateLocalUser,
  upsertOAuthUser,
  sanitizeUser,
} = require('../server-api/auth');
const { openStore } = require('../server-api/store');

test('password hashing verifies valid password and rejects invalid password', () => {
  const hash = createPasswordHash('secret-pass-123');
  assert.equal(verifyPassword('secret-pass-123', hash), true);
  assert.equal(verifyPassword('wrong-pass', hash), false);
});

test('createLocalUser stores normalized local user and authenticateLocalUser resolves it', () => {
  const store = openStore();
  const user = createLocalUser(store, {
    name: '  Test User  ',
    username: 'Test.User',
    email: 'USER@Example.com ',
    password: 'password-123',
  });
  assert.equal(user.email, 'user@example.com');
  assert.equal(user.username, 'test.user');
  const authenticated = authenticateLocalUser(store, 'test.user', 'password-123');
  assert.equal(authenticated.id, user.id);
  const publicUser = sanitizeUser(authenticated);
  assert.equal(publicUser.passwordHash, undefined);
});

test('createLocalUser rejects duplicate email and duplicate username', () => {
  const store = openStore();
  createLocalUser(store, {
    name: 'First User',
    username: 'first-user',
    email: 'first@example.com',
    password: 'password-123',
  });

  assert.throws(() => {
    createLocalUser(store, {
      name: 'Second User',
      username: 'second-user',
      email: 'FIRST@example.com',
      password: 'password-123',
    });
  }, /email already exists/i);

  assert.throws(() => {
    createLocalUser(store, {
      name: 'Third User',
      username: 'FIRST-USER',
      email: 'third@example.com',
      password: 'password-123',
    });
  }, /username is already taken/i);
});

test('authenticateLocalUser accepts email and rejects invalid passwords', () => {
  const store = openStore();
  const user = createLocalUser(store, {
    name: 'Email Login User',
    username: 'email-login',
    email: 'login@example.com',
    password: 'password-123',
  });

  const authenticated = authenticateLocalUser(store, 'LOGIN@example.com', 'password-123');
  assert.equal(authenticated.id, user.id);

  assert.throws(() => {
    authenticateLocalUser(store, 'login@example.com', 'wrong-password');
  }, /invalid email or password/i);
});

test('upsertOAuthUser creates and later updates OAuth-backed users', () => {
  const store = openStore();
  const created = upsertOAuthUser(store, {
    provider: 'google',
    providerUserId: 'abc123',
    email: 'person@example.com',
    emailVerified: true,
    name: 'Person One',
    avatarUrl: 'https://example.com/avatar.png',
  });
  assert.equal(created.authProvider, 'google');
  assert.equal(created.email, 'person@example.com');
  assert.equal(store.countUsers(), 1);

  const updated = upsertOAuthUser(store, {
    provider: 'google',
    providerUserId: 'abc123',
    email: 'person@example.com',
    name: 'Person Updated',
  });
  assert.equal(updated.id, created.id);
  assert.equal(updated.name, 'Person Updated');
});

test('upsertOAuthUser refuses to take over an existing account with the same email', () => {
  const store = openStore();
  createLocalUser(store, {
    name: 'Existing User',
    username: 'existing-user',
    email: 'existing@example.com',
    password: 'password-123',
  });

  assert.throws(() => {
    upsertOAuthUser(store, {
      provider: 'google',
      providerUserId: 'google-123',
      email: 'existing@example.com',
      emailVerified: true,
      name: 'Existing User From Google',
    });
  }, (err) => err.code === 'account_exists');

  assert.equal(store.countUsers(), 1);
  assert.equal(store.findUserByEmail('existing@example.com').authProvider, 'local');
  assert.equal(authenticateLocalUser(store, 'existing-user', 'password-123').email, 'existing@example.com');
});

test('upsertOAuthUser ignores unverified emails', () => {
  const store = openStore();
  const user = upsertOAuthUser(store, {
    provider: 'linkedin',
    providerUserId: 'li-1',
    email: 'someone@example.com',
    emailVerified: false,
    name: 'Someone',
  });
  assert.equal(user.email, '');
  assert.equal(user.username, null);
});

test('upsertOAuthUser generates unique usernames', () => {
  const store = openStore();
  createLocalUser(store, {
    name: 'Local Person',
    username: 'person',
    email: 'person@local.example',
    password: 'password-123',
  });
  const oauthUser = upsertOAuthUser(store, {
    provider: 'google',
    providerUserId: 'g-2',
    email: 'person@gmail.example',
    emailVerified: true,
    name: 'Google Person',
  });
  assert.equal(oauthUser.username, 'person-2');
  assert.equal(authenticateLocalUser(store, 'person', 'password-123').email, 'person@local.example');
});

test('authenticateLocalUser rejects unknown users with the generic message', () => {
  assert.throws(() => authenticateLocalUser(openStore(), 'nobody', 'password-123'), /invalid email or password/i);
});
