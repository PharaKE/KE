-- GEI Schema v2 for ess_database
-- Refactored: 7 tables → 3 tables
--
--  DROPPED:
--    gei_regions        — region stored as VARCHAR on gei_countries
--    gei_income_levels  — income stored as VARCHAR on gei_countries
--    gei_coordinates    — latitude/longitude merged into gei_countries (was 1-to-1)
--    gei_region_historical  }  merged into one gei_group_historical table
--    gei_income_historical  }  with a group_type discriminator column
--
--  RESULT: 3 clean tables, no lookup FKs, no redundant joins
--
-- Run: psql -d ess_database -f migrations/001_gei_schema_v2.sql

BEGIN;

-- ============================================================
-- 1. COUNTRIES  (was 3 tables: gei_countries + gei_regions +
--                gei_income_levels + gei_coordinates)
-- ============================================================
CREATE TABLE IF NOT EXISTS gei_countries (
    id               SERIAL PRIMARY KEY,
    country          VARCHAR(100) NOT NULL UNIQUE,
    region           VARCHAR(100),           -- e.g. 'East Asia & Pacific'
    income           VARCHAR(50),            -- e.g. 'Upper middle income'
    latitude         DECIMAL(10, 6),         -- moved from gei_coordinates
    longitude        DECIMAL(10, 6),         -- moved from gei_coordinates
    index_score      INTEGER CHECK (index_score      BETWEEN 0 AND 100),
    economic         INTEGER CHECK (economic         BETWEEN 0 AND 100),
    human_capital    INTEGER CHECK (human_capital    BETWEEN 0 AND 100),
    connectedness    INTEGER CHECK (connectedness    BETWEEN 0 AND 100),
    governance       INTEGER CHECK (governance       BETWEEN 0 AND 100),
    market_potential INTEGER CHECK (market_potential BETWEEN 0 AND 100),
    detail           TEXT,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_gei_countries_region ON gei_countries(region);
CREATE INDEX IF NOT EXISTS idx_gei_countries_income ON gei_countries(income);

-- ============================================================
-- 2. COUNTRY HISTORICAL SCORES
--    (unchanged in structure — genuinely relational)
-- ============================================================
CREATE TABLE IF NOT EXISTS gei_historical (
    id           SERIAL PRIMARY KEY,
    country_id   INTEGER NOT NULL REFERENCES gei_countries(id) ON DELETE CASCADE,
    year         INTEGER NOT NULL,
    index_score  DECIMAL(5, 1),
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(country_id, year)
);

CREATE INDEX IF NOT EXISTS idx_gei_historical_country_year ON gei_historical(country_id, year);
CREATE INDEX IF NOT EXISTS idx_gei_historical_year ON gei_historical(year);

-- ============================================================
-- 3. GROUP HISTORICAL SCORES
--    (was 2 tables: gei_region_historical + gei_income_historical)
--
--    group_type: 'region' | 'income'
--    group_name: e.g. 'East Asia & Pacific' | 'High income'
-- ============================================================
CREATE TABLE IF NOT EXISTS gei_group_historical (
    id          SERIAL PRIMARY KEY,
    group_type  VARCHAR(10)  NOT NULL CHECK (group_type IN ('region', 'income')),
    group_name  VARCHAR(100) NOT NULL,
    year        INTEGER      NOT NULL,
    avg_score   DECIMAL(5, 2),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(group_type, group_name, year)
);

CREATE INDEX IF NOT EXISTS idx_gei_group_historical_type_name ON gei_group_historical(group_type, group_name);
CREATE INDEX IF NOT EXISTS idx_gei_group_historical_year      ON gei_group_historical(year);

CREATE TABLE IF NOT EXISTS gei_country_editions (
    id               SERIAL PRIMARY KEY,
    country_id       INTEGER NOT NULL REFERENCES gei_countries(id) ON DELETE CASCADE,
    edition_year     INTEGER NOT NULL,
    index_score      INTEGER CHECK (index_score      BETWEEN 0 AND 100),
    economic         INTEGER CHECK (economic         BETWEEN 0 AND 100),
    human_capital    INTEGER CHECK (human_capital    BETWEEN 0 AND 100),
    connectedness    INTEGER CHECK (connectedness    BETWEEN 0 AND 100),
    governance       INTEGER CHECK (governance       BETWEEN 0 AND 100),
    market_potential INTEGER CHECK (market_potential BETWEEN 0 AND 100),
    detail           TEXT,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (country_id, edition_year)
);
CREATE INDEX IF NOT EXISTS idx_gei_editions_year ON gei_country_editions(edition_year);

COMMIT;