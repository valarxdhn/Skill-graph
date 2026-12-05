-- SkillGraph Future Server-Side Persistence Schema (PostgreSQL / Supabase)
-- Status: Draft v1 — Not yet provisioned. Requires separate database & auth decision.

CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_subject TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  student_id UUID PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  education TEXT,
  target_career_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_skills (
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('claimed', 'verified', 'needs-work', 'missing')),
  self_rating INTEGER NOT NULL CHECK (self_rating BETWEEN 1 AND 5),
  verified_score INTEGER CHECK (verified_score BETWEEN 0 AND 100),
  last_assessed_at TIMESTAMPTZ,
  PRIMARY KEY (student_id, skill_id)
);

CREATE TABLE IF NOT EXISTS retrieved_resources (
  content_hash CHAR(64) PRIMARY KEY,
  source_name TEXT NOT NULL,
  source_category TEXT NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  attribution TEXT NOT NULL,
  license TEXT NOT NULL,
  retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learning_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  language TEXT NOT NULL,
  effective_level TEXT NOT NULL,
  strategy TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES learning_sessions(id) ON DELETE CASCADE,
  payload JSONB NOT NULL,
  source_hashes CHAR(64)[] NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learning_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  session_id UUID REFERENCES learning_sessions(id) ON DELETE SET NULL,
  topic TEXT NOT NULL,
  understanding TEXT NOT NULL CHECK (understanding IN ('none', 'partial', 'solid', 'mastered')),
  mastery_score INTEGER NOT NULL CHECK (mastery_score BETWEEN 0 AND 100),
  recommended_action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  percent INTEGER NOT NULL,
  confidence TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS concept_mastery (
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  skill_id TEXT,
  mastery_state TEXT NOT NULL CHECK (
    mastery_state IN ('Not Started', 'Introduced', 'Learning', 'Practicing', 'Improving', 'Mastered')
  ),
  exposure_count INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  revision_count INTEGER NOT NULL DEFAULT 0,
  last_activity_at TIMESTAMPTZ,
  PRIMARY KEY (student_id, topic)
);

CREATE TABLE IF NOT EXISTS misconceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  normalized_key TEXT NOT NULL,
  label TEXT NOT NULL,
  occurrences INTEGER NOT NULL DEFAULT 1,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
