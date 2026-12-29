// Accounts and sessions, stored in SQLite (Node's built-in node:sqlite, so the
// server has no npm dependencies).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (_err) {
  throw new Error(`The NexaMap API server needs Node.js 22.13 or later (this is ${process.version}).`);
}

const DATA_DIR = path.join(__dirname, 'data');
const SCHEMA_VERSION = 1;

const USER_COLUMNS = {
  id: 'id',
  name: 'name',
  username: 'username',
  email: 'email',
  passwordHash: 'password_hash',
  authProvider: 'auth_provider',
  providerUserId: 'provider_user_id',
  avatarUrl: 'avatar_url',
  createdAt: 'created_at',
  lastLoginAt: 'last_login_at',
};
const USER_FIELDS = Object.keys(USER_COLUMNS);
const SELECT_USER = `SELECT ${USER_FIELDS.map((field) => `users.${USER_COLUMNS[field]} AS "${field}"`).join(', ')} FROM users`;

const SCHEMA = `
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    username TEXT,
    email TEXT NOT NULL DEFAULT '',
    password_hash TEXT,
    auth_provider TEXT NOT NULL DEFAULT 'local',
    provider_user_id TEXT,
    avatar_url TEXT,
    created_at TEXT,
    last_login_at TEXT
  );
  CREATE UNIQUE INDEX users_email ON users (email) WHERE email <> '';
  CREATE UNIQUE INDEX users_username ON users (username) WHERE username IS NOT NULL;
  CREATE UNIQUE INDEX users_provider ON users (auth_provider, provider_user_id) WHERE provider_user_id IS NOT NULL;
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX sessions_expires_at ON sessions (expires_at);
`;

// AUTH_USERS_FILE is the JSON account file used up to 0.9.0-beta.1. When only
// that is set, the database goes next to it, so it stays on the same
// persistent disk.
function resolveStorePaths(env = process.env) {
  const legacyUsersFile = env.AUTH_USERS_FILE || path.join(DATA_DIR, 'users.json');
  const dbFile = env.AUTH_DB_FILE
    || path.join(env.AUTH_USERS_FILE ? path.dirname(env.AUTH_USERS_FILE) : DATA_DIR, 'nexamap.db');
  return { dbFile, legacyUsersFile };
}

function readLegacyUsers(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return [];
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    // Starting with no accounts would look like data loss, so stop instead.
    throw new Error(`Could not import accounts from ${filePath}: ${err.message}`);
  }
  if (!parsed || !Array.isArray(parsed.users)) {
    throw new Error(`Could not import accounts from ${filePath}: it has no "users" list.`);
  }
  return parsed.users;
}

// Only the hash is stored, so a copy of the database cannot be used to sign in.
function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function openStore({ dbFile = ':memory:', legacyUsersFile = null } = {}) {
  if (dbFile !== ':memory:') fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  const db = new DatabaseSync(dbFile);

  function toRow(user) {
    return USER_FIELDS.map((field) => (user[field] === undefined ? null : user[field]));
  }

  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  function insertUser(user) {
    db.prepare(`INSERT INTO users (${USER_FIELDS.map((field) => USER_COLUMNS[field]).join(', ')})
      VALUES (${USER_FIELDS.map(() => '?').join(', ')})`).run(...toRow(user));
    return user;
  }

  function migrate() {
    const version = () => db.prepare('PRAGMA user_version').get().user_version;
    if (version() > SCHEMA_VERSION) {
      throw new Error(`${dbFile} was created by a newer version of NexaMap.`);
    }
    if (version() === SCHEMA_VERSION) return;
    const imported = transaction(() => {
      // Another process may have created the schema while this one waited.
      if (version() === SCHEMA_VERSION) return 0;
      db.exec(SCHEMA);
      const legacyUsers = readLegacyUsers(legacyUsersFile);
      legacyUsers.forEach((user) => {
        try {
          insertUser({
            ...user,
            name: user.name || user.username || user.email || user.id,
            username: user.username ? String(user.username).trim().toLowerCase() : null,
            email: String(user.email || '').trim().toLowerCase(),
            authProvider: user.authProvider || 'local',
          });
        } catch (err) {
          throw new Error(`Could not import account ${user.id} from ${legacyUsersFile}: ${err.message}`);
        }
      });
      db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
      return legacyUsers.length;
    });
    if (imported) {
      console.log(`Imported ${imported} account(s) from ${legacyUsersFile} into ${dbFile}. The JSON file is no longer used.`);
    }
  }

  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
    if (dbFile !== ':memory:') {
      db.exec('PRAGMA journal_mode = WAL');
      // Password hashes and email addresses: owner access only (no-op on Windows).
      fs.chmodSync(dbFile, 0o600);
    }
    migrate();
  } catch (err) {
    db.close();
    throw err;
  }

  const findOne = (where) => {
    const statement = db.prepare(`${SELECT_USER} WHERE ${where}`);
    return (...params) => statement.get(...params) || null;
  };
  const updateStatement = db.prepare(`UPDATE users SET ${USER_FIELDS.slice(1).map((field) => `${USER_COLUMNS[field]} = ?`).join(', ')} WHERE id = ?`);
  const insertSession = db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)');
  const selectSession = db.prepare('SELECT user_id AS userId, expires_at AS expiresAt FROM sessions WHERE token_hash = ? AND expires_at > ?');
  const extendSession = db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?');
  const removeSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const removeExpired = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

  return {
    findUserById: findOne('id = ?'),
    findUserByEmail: findOne("email = ? AND email <> ''"),
    findUserByUsername: findOne('username = ?'),
    findUserByProvider: findOne('auth_provider = ? AND provider_user_id = ?'),
    countUsers: () => db.prepare('SELECT count(*) AS total FROM users').get().total,
    insertUser,
    updateUser(user) {
      updateStatement.run(...toRow(user).slice(1), user.id);
      return user;
    },
    createSession(userId, ttlMs, now = Date.now()) {
      const token = crypto.randomBytes(24).toString('hex');
      insertSession.run(hashToken(token), userId, now, now + ttlMs);
      return token;
    },
    // Returns the user id of a live session. Sessions slide: each use renews
    // them, written at most hourly to avoid a disk write per request.
    useSession(token, ttlMs, now = Date.now()) {
      const tokenHash = hashToken(token);
      const session = selectSession.get(tokenHash, now);
      if (!session) return null;
      if (now + ttlMs - session.expiresAt > 60 * 60 * 1000) extendSession.run(now + ttlMs, tokenHash);
      return session.userId;
    },
    deleteSession: (token) => { removeSession.run(hashToken(token)); },
    deleteExpiredSessions: (now = Date.now()) => { removeExpired.run(now); },
    close: () => db.close(),
  };
}

module.exports = { openStore, resolveStorePaths };
