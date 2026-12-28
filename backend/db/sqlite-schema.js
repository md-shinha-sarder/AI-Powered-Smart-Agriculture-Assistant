export const SQLITE_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  user_id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name               TEXT NOT NULL CHECK (length(trim(name)) >= 2 AND length(name) <= 100),
  email              TEXT NOT NULL UNIQUE CHECK (length(email) <= 150),
  password_hash      TEXT NOT NULL CHECK (length(password_hash) >= 20 AND length(password_hash) <= 255),
  role               TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('bn', 'en')),
  is_active          INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_uidx
  ON users (lower(email));

CREATE TABLE IF NOT EXISTS crops (
  crop_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name_en    TEXT NOT NULL UNIQUE CHECK (length(trim(name_en)) > 0 AND length(name_en) <= 80),
  name_bn    TEXT NOT NULL CHECK (length(trim(name_bn)) > 0 AND length(name_bn) <= 80),
  is_active  INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS diseases (
  disease_id  INTEGER PRIMARY KEY AUTOINCREMENT,
  crop_id     INTEGER NOT NULL REFERENCES crops(crop_id) ON DELETE RESTRICT,
  name_en     TEXT NOT NULL CHECK (length(trim(name_en)) > 0 AND length(name_en) <= 120),
  name_bn     TEXT NOT NULL CHECK (length(trim(name_bn)) > 0 AND length(name_bn) <= 120),
  symptoms_en TEXT NOT NULL DEFAULT '',
  symptoms_bn TEXT NOT NULL DEFAULT '',
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  UNIQUE (crop_id, name_en)
);

CREATE INDEX IF NOT EXISTS diseases_crop_id_idx ON diseases (crop_id);

CREATE TABLE IF NOT EXISTS diagnoses (
  diagnosis_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  crop_id         INTEGER NOT NULL REFERENCES crops(crop_id) ON DELETE RESTRICT,
  disease_id      INTEGER NULL REFERENCES diseases(disease_id) ON DELETE RESTRICT,
  image_url       TEXT,
  image_key       TEXT CHECK (image_key IS NULL OR length(image_key) <= 255),
  is_healthy      INTEGER NOT NULL DEFAULT 0 CHECK (is_healthy IN (0, 1)),
  confidence      REAL NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  symptom_summary TEXT NOT NULL DEFAULT '',
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (is_healthy = 0 OR disease_id IS NULL)
);

CREATE INDEX IF NOT EXISTS diagnoses_user_created_idx ON diagnoses (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS diagnoses_crop_id_idx ON diagnoses (crop_id);
CREATE INDEX IF NOT EXISTS diagnoses_disease_id_idx ON diagnoses (disease_id);

CREATE TABLE IF NOT EXISTS care_tips (
  tip_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  crop_id    INTEGER NOT NULL REFERENCES crops(crop_id) ON DELETE CASCADE,
  disease_id INTEGER NULL REFERENCES diseases(disease_id) ON DELETE CASCADE,
  tip_type   TEXT NOT NULL CHECK (tip_type IN ('fertilizer', 'watering', 'cultivation', 'prevention', 'care')),
  content_en TEXT NOT NULL CHECK (length(trim(content_en)) > 0),
  content_bn TEXT NOT NULL CHECK (length(trim(content_bn)) > 0)
);

CREATE INDEX IF NOT EXISTS care_tips_crop_id_idx ON care_tips (crop_id);
CREATE INDEX IF NOT EXISTS care_tips_disease_id_idx ON care_tips (disease_id);

CREATE TABLE IF NOT EXISTS analysis_logs (
  log_id      INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NULL REFERENCES users(user_id) ON DELETE SET NULL,
  crop_id     INTEGER NOT NULL REFERENCES crops(crop_id) ON DELETE RESTRICT,
  status      TEXT NOT NULL CHECK (status IN ('success', 'low_confidence', 'ai_error')),
  ai_provider TEXT CHECK (ai_provider IS NULL OR length(ai_provider) <= 20),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS analysis_logs_user_id_idx ON analysis_logs (user_id);
CREATE INDEX IF NOT EXISTS analysis_logs_crop_id_idx ON analysis_logs (crop_id);
CREATE INDEX IF NOT EXISTS analysis_logs_created_at_idx ON analysis_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO site_settings (key, value) VALUES
  ('site_name', 'Smart Agri Assistant'),
  ('tagline', 'AI-powered crop care guidance'),
  ('primary_color', '#2447e5'),
  ('maintenance_mode', 'false');
`
