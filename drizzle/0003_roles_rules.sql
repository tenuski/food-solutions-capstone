CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS session_users (
  token_hash TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS compat_rules (
  id TEXT PRIMARY KEY NOT NULL,
  application TEXT NOT NULL,
  keyword TEXT NOT NULL,
  ph_min REAL,
  ph_max REAL,
  verdict TEXT NOT NULL,
  explanation TEXT NOT NULL,
  validated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
