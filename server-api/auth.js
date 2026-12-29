const crypto = require('node:crypto');

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase();
}

function createPasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password || ''), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, storedHash) {
  const value = String(storedHash || '');
  const parts = value.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHash] = parts;
  const actualHash = crypto.scryptSync(String(password || ''), salt, 64).toString('hex');
  const actualBuffer = Buffer.from(actualHash, 'hex');
  const expectedBuffer = Buffer.from(expectedHash, 'hex');
  if (actualBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

const DUMMY_PASSWORD_HASH = createPasswordHash(crypto.randomBytes(16).toString('hex'));

function generateId(prefix) {
  return `${prefix}_${crypto.randomBytes(12).toString('hex')}`;
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    username: user.username || null,
    email: user.email,
    authProvider: user.authProvider || 'local',
    avatarUrl: user.avatarUrl || null,
    createdAt: user.createdAt || null,
    lastLoginAt: user.lastLoginAt || null,
  };
}

function validateLocalCredentials({ name, username, email, password }) {
  const normalizedName = normalizeName(name);
  const normalizedUsername = normalizeUsername(username);
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = String(password || '');
  if (!normalizedName || normalizedName.length < 2) {
    throw new Error('Name must be at least 2 characters.');
  }
  if (!/^[a-z0-9._-]{3,30}$/.test(normalizedUsername)) {
    throw new Error('Username must be 3-30 characters and use letters, numbers, dot, underscore, or hyphen.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('A valid email address is required.');
  }
  if (normalizedPassword.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }
  return {
    name: normalizedName,
    username: normalizedUsername,
    email: normalizedEmail,
    password: normalizedPassword,
  };
}

function createLocalUser(store, payload) {
  const { name, username, email, password } = validateLocalCredentials(payload || {});
  if (store.findUserByEmail(email)) {
    throw new Error('An account with that email already exists.');
  }
  if (store.findUserByUsername(username)) {
    throw new Error('That username is already taken.');
  }
  const createdAt = new Date().toISOString();
  const user = {
    id: generateId('usr'),
    name,
    username,
    email,
    passwordHash: createPasswordHash(password),
    authProvider: 'local',
    avatarUrl: null,
    createdAt,
    lastLoginAt: createdAt,
  };
  return store.insertUser(user);
}

function authenticateLocalUser(store, identifier, password) {
  const user = store.findUserByEmail(normalizeEmail(identifier))
    || store.findUserByUsername(normalizeUsername(identifier));
  if (!user || user.authProvider !== 'local') {
    // Hash anyway so response time does not reveal whether the account exists.
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    throw new Error('Invalid email or password.');
  }
  if (!verifyPassword(password, user.passwordHash)) {
    throw new Error('Invalid email or password.');
  }
  user.lastLoginAt = new Date().toISOString();
  return store.updateUser(user);
}

function generateUniqueUsername(store, base) {
  const stem = normalizeUsername(base).replace(/[^a-z0-9._-]/g, '').slice(0, 24) || 'user';
  let candidate = stem.length >= 3 ? stem : `${stem}-user`;
  let suffix = 2;
  while (store.findUserByUsername(candidate)) {
    candidate = `${stem}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function upsertOAuthUser(store, payload) {
  const provider = String(payload && payload.provider || '').trim().toLowerCase();
  const providerUserId = String(payload && payload.providerUserId || '').trim();
  // Only trust an email address the provider says it has verified.
  const email = payload && payload.emailVerified === true ? normalizeEmail(payload.email) : '';
  const name = normalizeName(payload && payload.name) || email || providerUserId;
  if (!provider || !providerUserId) {
    throw new Error('OAuth user identity is incomplete.');
  }

  let user = store.findUserByProvider(provider, providerUserId);
  const emailOwner = email ? store.findUserByEmail(email) : null;

  // Never attach an OAuth identity to an existing account by email: that would
  // let anyone who controls a matching provider account take it over.
  if (!user && emailOwner) {
    const err = new Error('An account with this email already exists. Sign in with the method you used to create it.');
    err.code = 'account_exists';
    throw err;
  }

  const now = new Date().toISOString();
  if (!user) {
    user = {
      id: generateId('usr'),
      name,
      username: email ? generateUniqueUsername(store, email.split('@')[0]) : null,
      email,
      passwordHash: null,
      authProvider: provider,
      providerUserId,
      avatarUrl: payload && payload.avatarUrl ? String(payload.avatarUrl) : null,
      createdAt: now,
      lastLoginAt: now,
    };
    return store.insertUser(user);
  }

  user.name = name || user.name;
  if (email && !emailOwner) {
    user.email = email;
  }
  user.avatarUrl = payload && payload.avatarUrl ? String(payload.avatarUrl) : user.avatarUrl || null;
  user.lastLoginAt = now;
  return store.updateUser(user);
}

module.exports = {
  createPasswordHash,
  verifyPassword,
  sanitizeUser,
  createLocalUser,
  authenticateLocalUser,
  upsertOAuthUser,
};
