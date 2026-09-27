-- SNA Schema Migration v3 for ess_database
-- Changes from v2:
--   • Added `survey_year INTEGER NOT NULL` to all tables
--   • All UNIQUE constraints now include survey_year
--   • Added index on survey_year for fast year-based filtering
--   • sna_entrepreneurs also indexed on survey_year
--
-- Supports multiple survey rounds (2024, 2026, ...) and
-- expanding city coverage without any schema changes.
--
-- Run: psql -d ess_database -f migrations/002_sna_schema_v3.sql

BEGIN;

-- ============================================================
-- 1. ENTREPRENEURS
-- ============================================================
CREATE TABLE IF NOT EXISTS sna_entrepreneurs (
    id                      SERIAL PRIMARY KEY,
    survey_year             INTEGER NOT NULL,           -- e.g. 2024, 2026
    original_id             INTEGER,
    name                    VARCHAR(200) NOT NULL,
    business                VARCHAR(300),
    position                VARCHAR(150),
    gender                  VARCHAR(50),
    age                     VARCHAR(50),
    business_type           VARCHAR(100),
    stage                   VARCHAR(100),
    city                    VARCHAR(100),
    co_founders             VARCHAR(100),
    employees               VARCHAR(100),
    sector                  VARCHAR(150),
    year_established        VARCHAR(10),
    registration_status     VARCHAR(50),
    eso_support             VARCHAR(50),
    peer_exchange           VARCHAR(50),
    mentorship              VARCHAR(50),
    external_funding        VARCHAR(50),
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sna_entrepreneurs_year    ON sna_entrepreneurs(survey_year);
CREATE INDEX IF NOT EXISTS idx_sna_entrepreneurs_city    ON sna_entrepreneurs(city);
CREATE INDEX IF NOT EXISTS idx_sna_entrepreneurs_sector  ON sna_entrepreneurs(sector);
CREATE INDEX IF NOT EXISTS idx_sna_entrepreneurs_gender  ON sna_entrepreneurs(gender);
CREATE INDEX IF NOT EXISTS idx_sna_entrepreneurs_stage   ON sna_entrepreneurs(stage);

-- ============================================================
-- 2. CITY-LEVEL AGGREGATE STATISTICS
-- ============================================================
CREATE TABLE IF NOT EXISTS sna_city_stats (
    id                          SERIAL PRIMARY KEY,
    survey_year                 INTEGER NOT NULL,
    city                        VARCHAR(100) NOT NULL,
    latitude                    DECIMAL(10, 7),        
    longitude                   DECIMAL(10, 7),
    total_entrepreneurs         INTEGER DEFAULT 0,
    registered                  INTEGER DEFAULT 0,
    not_registered              INTEGER DEFAULT 0,
    no_answer                   INTEGER DEFAULT 0,
    ideation_prototype          INTEGER DEFAULT 0,
    early_operational           INTEGER DEFAULT 0,
    scaling                     INTEGER DEFAULT 0,
    innovative_venture          INTEGER DEFAULT 0,
    livelihood_sustaining       INTEGER DEFAULT 0,
    social_business             INTEGER DEFAULT 0,
    traditional_business        INTEGER DEFAULT 0,
    mentorship_received         INTEGER DEFAULT 0,
    peer_exchange               INTEGER DEFAULT 0,
    external_funding_received   INTEGER DEFAULT 0,
    UNIQUE(survey_year, city)
);

-- ============================================================
-- 3. ESO SUPPORT RECEIVED
-- ============================================================
CREATE TABLE IF NOT EXISTS sna_eso_support_received (
    id                  SERIAL PRIMARY KEY,
    survey_year         INTEGER NOT NULL,
    support_category    VARCHAR(200) NOT NULL,
    city                VARCHAR(100) NOT NULL,
    count               INTEGER DEFAULT 0,
    UNIQUE(survey_year, support_category, city)
);

-- ============================================================
-- 4. ESO SUPPORT NEEDED
-- ============================================================
CREATE TABLE IF NOT EXISTS sna_eso_support_needed (
    id                  SERIAL PRIMARY KEY,
    survey_year         INTEGER NOT NULL,
    support_category    VARCHAR(200) NOT NULL,
    city                VARCHAR(100) NOT NULL,
    count               INTEGER DEFAULT 0,
    UNIQUE(survey_year, support_category, city)
);

-- ============================================================
-- 5. ESO GAP ANALYSIS
-- ============================================================
CREATE TABLE IF NOT EXISTS sna_eso_gap_analysis (
    id                  SERIAL PRIMARY KEY,
    survey_year         INTEGER NOT NULL,
    support_category    VARCHAR(200) NOT NULL,
    city                VARCHAR(100) NOT NULL,
    delivered_count     INTEGER DEFAULT 0,
    needed_count        INTEGER DEFAULT 0,
    UNIQUE(survey_year, support_category, city)
);

-- ============================================================
-- 6. ESO PROVIDERS
-- ============================================================
CREATE TABLE IF NOT EXISTS sna_eso_providers (
    id              SERIAL PRIMARY KEY,
    survey_year     INTEGER NOT NULL,
    eso_name        VARCHAR(200) NOT NULL,
    city            VARCHAR(100) NOT NULL,
    reach_count     INTEGER DEFAULT 0,
    UNIQUE(survey_year, eso_name, city)
);

-- ============================================================
-- 7. MENTORSHIP BENEFITS
-- ============================================================
CREATE TABLE IF NOT EXISTS sna_mentorship_benefits (
    id              SERIAL PRIMARY KEY,
    survey_year     INTEGER NOT NULL,
    benefit         VARCHAR(200) NOT NULL,
    city            VARCHAR(100) NOT NULL,
    count           INTEGER DEFAULT 0,
    UNIQUE(survey_year, benefit, city)
);

-- ============================================================
-- 8. EXTERNAL FUNDING
--    Combines external_funding counts + external_funding_flow
-- ============================================================
CREATE TABLE IF NOT EXISTS sna_external_funding (
    id              SERIAL PRIMARY KEY,
    survey_year     INTEGER NOT NULL,
    funding_type    VARCHAR(200) NOT NULL,
    city            VARCHAR(100) NOT NULL,
    count           INTEGER DEFAULT 0,
    business_count  INTEGER DEFAULT 0,
    UNIQUE(survey_year, funding_type, city)
);

COMMIT;