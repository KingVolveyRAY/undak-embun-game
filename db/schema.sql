-- Undak Embun schema for Neon Lakebase Postgres
-- Applied directly against Neon project patient-math-40234400 (aws-ap-southeast-1)

CREATE TABLE IF NOT EXISTS farmers (
  id TEXT PRIMARY KEY,
  farmer_name TEXT NOT NULL,
  name_normalized TEXT NOT NULL UNIQUE,
  pin_hash TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  village_name TEXT NOT NULL DEFAULT 'Desa Embun',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farm_saves (
  farmer_id TEXT PRIMARY KEY REFERENCES farmers(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL DEFAULT 1,
  season TEXT NOT NULL DEFAULT 'rendeng',
  rupiah INTEGER NOT NULL DEFAULT 1500,
  total_earned INTEGER NOT NULL DEFAULT 0,
  crops_harvested INTEGER NOT NULL DEFAULT 0,
  fish_caught INTEGER NOT NULL DEFAULT 0,
  quests_completed INTEGER NOT NULL DEFAULT 0,
  state_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farm_saves_leaderboard
  ON farm_saves (total_earned DESC, day_number DESC);
