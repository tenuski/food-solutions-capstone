CREATE TABLE IF NOT EXISTS deals (
  request_id TEXT PRIMARY KEY NOT NULL REFERENCES requests(id),
  stage TEXT NOT NULL,
  product TEXT NOT NULL DEFAULT '',
  quantity_kg REAL NOT NULL DEFAULT 0,
  unit_price_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL DEFAULT 0,
  lost_reason TEXT NOT NULL DEFAULT '',
  quoted_at TEXT,
  closed_at TEXT,
  revision TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
