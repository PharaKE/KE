-- ════════════════════════════════════════════════════════════
-- 003_login_schema.sql  (REVISED)
-- Login Module Database Schema
-- Database: ess_database
-- Tables: users, login_sessions
--
-- CHANGES FROM PREVIOUS VERSION:
--   - Merged login_users + login_user_profiles → users
--   - Dropped login_user_avatars (4 static rows → resolved in server code)
--   - Renamed login_sessions → login_sessions (kept as-is, still references users.id)
-- ════════════════════════════════════════════════════════════

-- 1. Users table (merged from login_users + login_user_profiles)
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    full_name       VARCHAR(255) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    email           VARCHAR(255) UNIQUE,                  -- used for Google Sign-In + account linking
    google_id       VARCHAR(255) UNIQUE,                  -- Google's stable 'sub' claim
    auth_provider   VARCHAR(20)  DEFAULT 'local',          -- 'local' | 'google'
    gender          VARCHAR(50),
    position        VARCHAR(255),
    organization    VARCHAR(255),
    avatar_key      VARCHAR(50)  DEFAULT 'male',        -- 'male' | 'female' | 'dog' | 'cat'
    city            VARCHAR(255) DEFAULT 'Phnom Penh, Cambodia',
    member_since    DATE         DEFAULT CURRENT_DATE,
    access_level    VARCHAR(50)  DEFAULT 'standard',
    is_active       BOOLEAN      DEFAULT true,
    created_at      TIMESTAMPTZ  DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- 2. Sessions table
CREATE TABLE IF NOT EXISTS login_sessions (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token   VARCHAR(500) UNIQUE NOT NULL,
    created_at      TIMESTAMPTZ  DEFAULT NOW(),
    expires_at      TIMESTAMPTZ  NOT NULL,
    is_valid        BOOLEAN      DEFAULT true
);

-- ── Indexes ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_name    ON users(full_name);
CREATE INDEX IF NOT EXISTS idx_users_active  ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_users_email     ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON login_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_sessions_valid ON login_sessions(is_valid, expires_at);

-- ── Auto-update updated_at ────────────────────────────────
CREATE OR REPLACE FUNCTION update_users_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated ON users;
CREATE TRIGGER trg_users_updated
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_users_timestamp();