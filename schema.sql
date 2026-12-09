-- Story Tags database schema (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS packs (
  code        TEXT PRIMARY KEY,      -- secret pack code printed on the insert card (stored without dash)
  size        INTEGER NOT NULL,      -- 10 or 20
  batch       TEXT,                  -- label for a print/production run
  created_at  INTEGER NOT NULL,
  merged_into TEXT,                  -- set when this code was added into another pack
  serial      TEXT                   -- printed pack serial, e.g. TS-000001
);

CREATE TABLE IF NOT EXISTS tags (
  id          TEXT PRIMARY KEY,      -- tag id from the URL (serial code or NFC chip UID)
  pack_code   TEXT NOT NULL REFERENCES packs(code),
  title       TEXT,
  author      TEXT,
  audio_key   TEXT,                  -- R2 object key
  mime        TEXT,
  bytes       INTEGER,
  duration    REAL,
  plays       INTEGER NOT NULL DEFAULT 0,
  arweave_tx  TEXT,                  -- reserved for the optional "make it permanent" upgrade
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS tags_pack ON tags(pack_code);
CREATE INDEX IF NOT EXISTS packs_batch ON packs(batch);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
