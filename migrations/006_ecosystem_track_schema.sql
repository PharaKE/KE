-- ══════════════════════════════════════════════════════════
--  KE Platform · Ecosystem Track Tables
--  For: Organizations, Programmes, Indicator Matrix
-- ══════════════════════════════════════════════════════════

-- ── ORGANIZATIONS ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ecosystem_organizations (
    id                  VARCHAR(20) PRIMARY KEY,   -- 'ke', 'swisscontact', etc.
    name                VARCHAR(255) NOT NULL,
    img                 VARCHAR(255) NOT NULL,     -- logo filename
    short               VARCHAR(50) NOT NULL,
    role                VARCHAR(255) NOT NULL,
    freq                VARCHAR(100),              -- reporting frequency
    reports             VARCHAR(255),              -- focal point
    outcome_job_creation    INT,                   -- job creation count
    outcome_revenue_growth  BIGINT,               -- revenue growth in USD
    outcome_private_capital BIGINT,               -- private capital in USD
    outcome_sdg_contribution VARCHAR(100),        -- e.g. 'SDG 8, 9, 17'
    sort_order          INT DEFAULT 0,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ── PROGRAMMES ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ecosystem_programmes (
    id                  VARCHAR(20) PRIMARY KEY,   -- 'KE001', 'SC001', etc.
    name                VARCHAR(255) NOT NULL,
    org_id              VARCHAR(20) NOT NULL REFERENCES ecosystem_organizations(id) ON DELETE CASCADE,
    org_name            VARCHAR(100),
    funding             BIGINT,                   -- in USD
    funding_disclosed   BOOLEAN DEFAULT TRUE,
    start_year          INT NOT NULL,
    end_year            INT,
    source              VARCHAR(255),             -- funding source
    domains             TEXT[] DEFAULT '{}',      -- array of domains
    beneficiaries       TEXT[] DEFAULT '{}',      -- array of beneficiary types
    segment             VARCHAR(100),             -- e.g. 'Early-stage', 'Growth-stage'
    type                VARCHAR(100),             -- e.g. 'Matching Grant', 'Incubation'
    partners            TEXT[] DEFAULT '{}',      -- array of partner orgs
    geography           TEXT[] DEFAULT '{}',      -- array of provinces/cities
    status              VARCHAR(50),              -- 'Ongoing', 'Planned', 'Completed', 'Paused'
    gender_pct          INT,                      -- percentage of women beneficiaries
    sector              VARCHAR(255),             -- industry sector
    history             TEXT,                     -- programme description
    survey_year         INT,                      -- for SNA data
    sort_order          INT DEFAULT 0,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ── INDICATOR MATRIX ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS ecosystem_indicator_matrix (
    id                  SERIAL PRIMARY KEY,
    org_id              VARCHAR(20) NOT NULL REFERENCES ecosystem_organizations(id) ON DELETE CASCADE,
    indicator_type      VARCHAR(20) NOT NULL,     -- 'outcome' or 'output'
    indicator_name      VARCHAR(255) NOT NULL,
    status              VARCHAR(20) NOT NULL,     -- 'tracked', 'partial', 'not_tracked'
    sort_order          INT DEFAULT 0,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(org_id, indicator_type, indicator_name)
);

-- ── PROVINCES (reference data) ───────────────────────────
CREATE TABLE IF NOT EXISTS ecosystem_provinces (
    id                  SERIAL PRIMARY KEY,
    name                VARCHAR(100) NOT NULL UNIQUE,
    latitude            DECIMAL(10,6),
    longitude           DECIMAL(10,6),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ── SEED PROVINCES ────────────────────────────────────────
INSERT INTO ecosystem_provinces (name, latitude, longitude) VALUES
    ('Prey Veng', 11.4857, 105.3250),
    ('Mondulkiri', 12.4500, 107.1833),
    ('Kep', 10.4833, 104.3167),
    ('Siem Reap', 13.3633, 103.8564),
    ('Ratanakiri', 13.7333, 106.9833),
    ('Kampong Thom', 12.7111, 104.8887),
    ('Kampong Speu', 11.4500, 104.5167),
    ('Koh Kong', 11.6000, 103.0000),
    ('Preah Vihear', 13.8000, 104.9667),
    ('Stung Treng', 13.5259, 105.9683),
    ('Kratie', 12.4881, 106.0186),
    ('Pursat', 12.5388, 103.9199),
    ('Banteay Meanchey', 13.7500, 102.9833),
    ('Pailin', 12.8500, 102.6000),
    ('Svay Rieng', 11.0877, 105.7996),
    ('Oddar Meanchey', 14.1667, 103.5000),
    ('Battambang', 13.0957, 103.2022),
    ('Takeo', 10.9908, 104.7852),
    ('Kampong Chhnang', 12.2500, 104.6667),
    ('Tboung Khmum', 11.9833, 105.6167),
    ('Kampot', 10.6000, 104.1667),
    ('Kandal', 11.1000, 104.7500),
    ('Phnom Penh', 11.5564, 104.9282),
    ('Kampong Cham', 12.0000, 105.4500),
    ('Preah Sihanouk', 10.6104, 103.5299);

-- ── SEED ORGANIZATIONS ────────────────────────────────────
INSERT INTO ecosystem_organizations (id, name, img, short, role, freq, reports, outcome_job_creation, outcome_revenue_growth, outcome_private_capital, outcome_sdg_contribution, sort_order) VALUES
    ('ke', 'Khmer Enterprise', 'KE.png', 'KE', 'Platform Owner & Ecosystem Builder', 'Quarterly / Semester', 'KE Programme Team', 12500, 4800000, 9500000, 'SDG 8, 9, 17', 1),
    ('swisscontact', 'Swisscontact', 'swisscontact.png', 'Swisscontact', 'EBN Technical Facilitator', 'Semester / Annual', 'EBN Coordination Team', 3200, 1800000, 4200000, 'SDG 8, 12, 17', 2),
    ('ide', 'iDE Cambodia', 'iDE.png', 'iDE', 'NGO', 'Semester / Annual', 'Self-reporting focal point', 8500, 2500000, 1800000, 'SDG 1, 2, 5, 8', 3),
    ('unwomen', 'UN Women', 'UN Women.png', 'UN Women', 'UN Agency', 'Bi-annual', 'Lyta (focal point)', 3200, 1200000, 800000, 'SDG 5, 8, 10', 4),
    ('oxfam', 'Oxfam', 'Oxfam.png', 'Oxfam', 'INGO', 'Semester', 'San Sar', 4100, 980000, 650000, 'SDG 1, 5, 8, 12', 5),
    ('dfat', 'DFAT', 'DFAT.png', 'DFAT', 'Development Partner', 'Semester / Annual', 'CAPRED', 5600, 3200000, 4500000, 'SDG 8, 9, 13', 6),
    ('afd', 'AFD', 'AFD.png', 'AFD', 'Development Partner', 'Semester', 'AFD team', 2800, 2100000, 5800000, 'SDG 7, 8, 13', 7),
    ('ilo', 'International Labour Organization', 'ILO.png', 'ILO', 'UN Agency', 'Annual', 'TBC', 6700, 1500000, 900000, 'SDG 8, 10', 8),
    ('giz', 'GIZ', 'GIZ.png', 'GIZ', 'Development Partner', 'Semester', 'Daren Kong', 3900, 2600000, 3100000, 'SDG 8, 12, 13', 9),
    ('cgcc', 'Credit Guarantee Corporation of Cambodia', 'CGCC.png', 'CGCC', 'Government Institution', 'Quarterly / Semester', 'CEO delegate', 2100, 850000, 25000000, 'SDG 8, 9', 10),
    ('edf', 'Entrepreneurship Development Fund', 'EDF.png', 'EDF', 'Government Fund', 'Semi-annual / Annual', 'Sithearith', 1800, 720000, 12000000, 'SDG 8, 9', 11),
    ('snv', 'SNV Cambodia', 'SNV.png', 'SNV', 'NGO', 'Annual', 'Country Director', 3400, 1900000, 1600000, 'SDG 2, 8, 13', 12),
    ('tsc', 'Techo Startup Center', 'TSC.png', 'TSC', 'Government Institution', 'Annual', 'Phanith / TBD', 4500, 5600000, 8200000, 'SDG 8, 9', 13),
    ('sdc', 'Swiss Agency for Development and Cooperation', 'SDC.png', 'SDC', 'Development Partner', 'TBC', 'TBC', 2900, 2100000, 3800000, 'SDG 8, 10, 16', 14),
    ('spf', 'Sasakawa Peace Foundation', 'SPF.png', 'SPF', 'Foundation', 'Annual', 'Etsuko', 1600, 890000, 1100000, 'SDG 5, 8, 9', 15),
    ('koica', 'KOICA', 'KOICA.png', 'KOICA', 'Development Partner', 'Annual', 'TBC', 3800, 2400000, 2900000, 'SDG 4, 8, 9', 16),
    ('unido', 'UNIDO', 'UNIDO.png', 'UNIDO', 'UN Agency', 'Quarterly', 'Lody', 5100, 3200000, 2100000, 'SDG 8, 9, 12', 17);

-- ── SEED INDICATOR MATRIX ─────────────────────────────────
-- Outcome Indicators
INSERT INTO ecosystem_indicator_matrix (org_id, indicator_type, indicator_name, status) VALUES
    ('ke', 'outcome', 'Job Creation', 'tracked'),
    ('ke', 'outcome', 'Revenue Growth', 'tracked'),
    ('ke', 'outcome', 'Private Capital Mobilization', 'tracked'),
    ('ke', 'outcome', 'SDG Contribution', 'tracked'),
    ('swisscontact', 'outcome', 'Job Creation', 'tracked'),
    ('swisscontact', 'outcome', 'Revenue Growth', 'tracked'),
    ('swisscontact', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('swisscontact', 'outcome', 'SDG Contribution', 'tracked'),
    ('ide', 'outcome', 'Job Creation', 'tracked'),
    ('ide', 'outcome', 'Revenue Growth', 'tracked'),
    ('ide', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('ide', 'outcome', 'SDG Contribution', 'tracked'),
    ('unwomen', 'outcome', 'Job Creation', 'tracked'),
    ('unwomen', 'outcome', 'Revenue Growth', 'tracked'),
    ('unwomen', 'outcome', 'Private Capital Mobilization', 'not_tracked'),
    ('unwomen', 'outcome', 'SDG Contribution', 'tracked'),
    ('oxfam', 'outcome', 'Job Creation', 'partial'),
    ('oxfam', 'outcome', 'Revenue Growth', 'partial'),
    ('oxfam', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('oxfam', 'outcome', 'SDG Contribution', 'partial'),
    ('dfat', 'outcome', 'Job Creation', 'partial'),
    ('dfat', 'outcome', 'Revenue Growth', 'partial'),
    ('dfat', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('dfat', 'outcome', 'SDG Contribution', 'partial'),
    ('afd', 'outcome', 'Job Creation', 'partial'),
    ('afd', 'outcome', 'Revenue Growth', 'partial'),
    ('afd', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('afd', 'outcome', 'SDG Contribution', 'partial'),
    ('ilo', 'outcome', 'Job Creation', 'tracked'),
    ('ilo', 'outcome', 'Revenue Growth', 'partial'),
    ('ilo', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('ilo', 'outcome', 'SDG Contribution', 'not_tracked'),
    ('giz', 'outcome', 'Job Creation', 'partial'),
    ('giz', 'outcome', 'Revenue Growth', 'partial'),
    ('giz', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('giz', 'outcome', 'SDG Contribution', 'tracked'),
    ('cgcc', 'outcome', 'Job Creation', 'tracked'),
    ('cgcc', 'outcome', 'Revenue Growth', 'not_tracked'),
    ('cgcc', 'outcome', 'Private Capital Mobilization', 'not_tracked'),
    ('cgcc', 'outcome', 'SDG Contribution', 'not_tracked'),
    ('edf', 'outcome', 'Job Creation', 'partial'),
    ('edf', 'outcome', 'Revenue Growth', 'tracked'),
    ('edf', 'outcome', 'Private Capital Mobilization', 'not_tracked'),
    ('edf', 'outcome', 'SDG Contribution', 'partial'),
    ('snv', 'outcome', 'Job Creation', 'tracked'),
    ('snv', 'outcome', 'Revenue Growth', 'tracked'),
    ('snv', 'outcome', 'Private Capital Mobilization', 'tracked'),
    ('snv', 'outcome', 'SDG Contribution', 'tracked'),
    ('tsc', 'outcome', 'Job Creation', 'partial'),
    ('tsc', 'outcome', 'Revenue Growth', 'partial'),
    ('tsc', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('tsc', 'outcome', 'SDG Contribution', 'partial'),
    ('sdc', 'outcome', 'Job Creation', 'tracked'),
    ('sdc', 'outcome', 'Revenue Growth', 'tracked'),
    ('sdc', 'outcome', 'Private Capital Mobilization', 'tracked'),
    ('sdc', 'outcome', 'SDG Contribution', 'partial'),
    ('spf', 'outcome', 'Job Creation', 'tracked'),
    ('spf', 'outcome', 'Revenue Growth', 'tracked'),
    ('spf', 'outcome', 'Private Capital Mobilization', 'tracked'),
    ('spf', 'outcome', 'SDG Contribution', 'partial'),
    ('koica', 'outcome', 'Job Creation', 'tracked'),
    ('koica', 'outcome', 'Revenue Growth', 'tracked'),
    ('koica', 'outcome', 'Private Capital Mobilization', 'tracked'),
    ('koica', 'outcome', 'SDG Contribution', 'tracked'),
    ('unido', 'outcome', 'Job Creation', 'tracked'),
    ('unido', 'outcome', 'Revenue Growth', 'tracked'),
    ('unido', 'outcome', 'Private Capital Mobilization', 'partial'),
    ('unido', 'outcome', 'SDG Contribution', 'tracked');

-- ── SEED PROGRAMMES ────────────────────────────────────────
INSERT INTO ecosystem_programmes (id, name, org_id, org_name, funding, funding_disclosed, start_year, end_year, source, domains, beneficiaries, segment, type, partners, geography, status, gender_pct, sector, history, survey_year, sort_order) VALUES
    ('KE001', 'KE Startup Ecosystem Fund', 'ke', 'KE', 5000000, true, 2022, 2027, 'Government Budget', ARRAY['Digital Economy & Fintech', 'Agribusiness', 'Tourism & Hospitality'], ARRAY['Startups (tech-enabled)', 'MSMEs'], 'Early-stage', 'Matching Grant / Seed Funding', ARRAY['TSC', 'EDF'], ARRAY['Phnom Penh', 'Siem Reap', 'Battambang'], 'Ongoing', 45, 'ICT & Digital Services', 'Flagship programme supporting early-stage startups across priority sectors.', 2024, 1),
    ('KE002', 'KE Provincial Entrepreneurship Hub', 'ke', 'KE', 2500000, true, 2023, 2028, 'Government Budget', ARRAY['Agribusiness', 'Food Processing', 'Handicraft & Creative Industry'], ARRAY['Rural households / smallholders', 'Women-led enterprises'], 'Ideation', 'Incubation', ARRAY['iDE', 'SNV'], ARRAY['Kampong Cham', 'Takeo', 'Kampot', 'Prey Veng'], 'Ongoing', 52, 'Agriculture & Agribusiness', 'Provincial expansion of entrepreneurship support infrastructure.', 2024, 2),
    ('KE003', 'KE Green Business Accelerator', 'ke', 'KE', 1800000, true, 2024, 2029, 'Blended Finance', ARRAY['Green & Climate-Smart Business', 'Renewable Energy'], ARRAY['Youth entrepreneurs', 'Startups (tech-enabled)'], 'Prototype', 'Acceleration', ARRAY['GIZ', 'UNIDO'], ARRAY['Phnom Penh', 'Kandal', 'Siem Reap'], 'Ongoing', 43, 'Renewable Energy', 'New initiative aligned with Cambodia''s green growth strategy.', 2024, 3),
    ('KE004', 'KE Women Entrepreneurship Initiative', 'ke', 'KE', 1200000, true, 2023, 2026, 'Government Budget', ARRAY['Women Economic Empowerment', 'Digital Economy & Fintech'], ARRAY['Women-led enterprises'], 'Early-stage', 'Mentorship', ARRAY['UN Women', 'SPF'], ARRAY['Phnom Penh', 'Siem Reap', 'Battambang', 'Kampong Cham'], 'Ongoing', 100, 'ICT & Digital Services', 'Focused support for women entrepreneurs with dedicated mentorship and funding.', 2024, 4),
    ('SC001', 'Swisscontact EBN Coordination Platform', 'swisscontact', 'Swisscontact', 600000, true, 2023, 2027, 'Grant (Bilateral)', ARRAY['Digital Economy & Fintech', 'Agribusiness'], ARRAY['All ecosystem actors'], 'Not applicable / Mixed pipeline', 'Policy & Regulatory Support', ARRAY['KE', 'GIZ', 'SDC'], ARRAY['Phnom Penh'], 'Ongoing', 40, 'Financial Services', 'Technical facilitation of EBN meetings and ecosystem coordination.', 2024, 5),
    ('SC002', 'Swisscontact Skills Development Programme', 'swisscontact', 'Swisscontact', 850000, true, 2022, 2026, 'Grant (Bilateral)', ARRAY['Manufacturing & Light Industry', 'Tourism & Hospitality'], ARRAY['Youth entrepreneurs', 'MSMEs'], 'Growth-stage', 'Skills & Vocational Training', ARRAY['ILO'], ARRAY['Phnom Penh', 'Siem Reap', 'Kampong Thom'], 'Ongoing', 48, 'Manufacturing', 'Bridging skills gap for entrepreneurs in hospitality and manufacturing.', 2024, 6),
    ('P001', 'iDE Startup Market Linkage Facility', 'ide', 'iDE', NULL, false, 2023, 2026, 'Foundation Grant', ARRAY['Agribusiness', 'Tourism & Hospitality'], ARRAY['Rural households / smallholders'], 'Growth-stage', 'Market Linkage', ARRAY['Oxfam'], ARRAY['Siem Reap', 'Pursat', 'Tboung Khmum', 'Preah Vihear'], 'Planned', 42, 'Handicraft', 'Continuation of long-running country programme, refreshed cohort each cycle.', 2024, 7),
    ('P002', 'iDE Renewable Energy Growth Programme', 'ide', 'iDE', 400000, true, 2022, 2026, 'Blended Finance', ARRAY['Renewable Energy', 'Manufacturing & Light Industry'], ARRAY['Youth entrepreneurs'], 'Early-stage', 'Acceleration', ARRAY['ILO', 'SPF'], ARRAY['Preah Vihear', 'Svay Rieng', 'Kampot', 'Pursat'], 'Ongoing', 48, 'ICT & Digital Services', 'First cycle of a multi-year programme; baseline data collected in year one.', 2024, 8),
    ('P003', 'iDE Green Tourism & Hospitality Fund', 'ide', 'iDE', 80000, true, 2023, 2026, 'Government Budget', ARRAY['Tourism & Hospitality'], ARRAY['Youth entrepreneurs', 'MSMEs'], 'Prototype', 'Credit Guarantee', ARRAY[]::TEXT[], ARRAY['Kratie'], 'Completed', 55, 'Food & Beverage', 'Co-designed with government counterparts following ecosystem consultations.', 2024, 9),
    ('P004', 'iDE Women in Green & Climate-Smart Business', 'ide', 'iDE', 3500000, true, 2025, 2029, 'Blended Finance', ARRAY['Green & Climate-Smart Business'], ARRAY['MSMEs', 'Rural households / smallholders'], 'Ideation', 'Mentorship', ARRAY['DFAT', 'KOICA'], ARRAY['Ratanakiri', 'Battambang'], 'Paused', 44, 'Renewable Energy', 'Builds on a prior pilot phase; lessons learned are being fed into design of phase two.', 2024, 10),
    ('P005', 'UN Women Rural Renewable Energy Linkages', 'unwomen', 'UN Women', 2500000, true, 2025, 2027, 'Foundation Grant', ARRAY['Renewable Energy', 'Food Processing'], ARRAY['Agri-cooperatives'], 'Ideation', 'Policy & Regulatory Support', ARRAY['KOICA', 'DFAT'], ARRAY['Siem Reap', 'Stung Treng', 'Pailin'], 'Ongoing', 51, 'ICT & Digital Services', 'Extension of a regional programme adapted to the Cambodian ecosystem.', 2024, 11),
    ('P006', 'UN Women Tourism & Hospitality Accelerator', 'unwomen', 'UN Women', NULL, false, 2025, 2027, 'Grant (Multilateral/UN)', ARRAY['Tourism & Hospitality'], ARRAY['Startups (tech-enabled)'], 'Ideation', 'Skills & Vocational Training', ARRAY['EDF', 'Oxfam'], ARRAY['Stung Treng', 'Koh Kong', 'Mondulkiri'], 'Completed', 40, 'Tourism & Hospitality', 'Co-designed with government counterparts following ecosystem consultations.', 2024, 12),
    ('P007', 'UN Women Green Green & Climate-Smart Business Fund', 'unwomen', 'UN Women', 1200000, true, 2022, 2025, 'Blended Finance', ARRAY['Green & Climate-Smart Business'], ARRAY['Women-led enterprises'], 'Ideation', 'Policy & Regulatory Support', ARRAY[]::TEXT[], ARRAY['Svay Rieng', 'Battambang', 'Siem Reap'], 'Completed', 56, 'Manufacturing', 'First cycle of a multi-year programme; baseline data collected in year one.', 2024, 13),
    ('P008', 'Oxfam SME Matching Grant / Seed Funding Initiative', 'oxfam', 'Oxfam', 2500000, true, 2021, 2025, 'Private Co-financing', ARRAY['Agribusiness'], ARRAY['Women-led enterprises', 'Agri-cooperatives'], 'Growth-stage', 'Matching Grant / Seed Funding', ARRAY[]::TEXT[], ARRAY['Kampong Speu', 'Takeo', 'Ratanakiri', 'Kampong Cham'], 'Ongoing', 47, 'ICT & Digital Services', 'Co-designed with government counterparts following ecosystem consultations.', 2024, 14),
    ('P009', 'Oxfam Handicraft & Creative Industry Growth Programme', 'oxfam', 'Oxfam', 1200000, true, 2021, 2023, 'Grant (Multilateral/UN)', ARRAY['Handicraft & Creative Industry', 'Renewable Energy'], ARRAY['Women-led enterprises'], 'Not applicable / Mixed pipeline', 'Credit Guarantee', ARRAY[]::TEXT[], ARRAY['Koh Kong'], 'Completed', 63, 'Renewable Energy', 'Extension of a regional programme adapted to the Cambodian ecosystem.', 2024, 15),
    ('P010', 'DFAT SME Credit Guarantee Initiative', 'dfat', 'DFAT', 150000, true, 2021, 2023, 'Grant (Bilateral)', ARRAY['Digital Economy & Fintech'], ARRAY['Agri-cooperatives', 'Women-led enterprises'], 'Growth-stage', 'Credit Guarantee', ARRAY[]::TEXT[], ARRAY['Kampong Thom', 'Pailin'], 'Completed', 38, 'Renewable Energy', 'Co-designed with government counterparts following ecosystem consultations.', 2024, 16),
    ('P011', 'DFAT Youth Food Processing Pathways', 'dfat', 'DFAT', 400000, true, 2022, 2025, 'Grant (Bilateral)', ARRAY['Food Processing', 'Green & Climate-Smart Business'], ARRAY['MSMEs', 'Rural households / smallholders'], 'Not applicable / Mixed pipeline', 'Market Linkage', ARRAY['UNIDO', 'SNV'], ARRAY['Kampong Cham'], 'Completed', 65, 'Tourism & Hospitality', 'Continuation of long-running country programme, refreshed cohort each cycle.', 2024, 17),
    ('P012', 'DFAT SME Acceleration Initiative', 'dfat', 'DFAT', 3500000, true, 2022, 2027, 'Private Co-financing', ARRAY['Tourism & Hospitality'], ARRAY['Agri-cooperatives'], 'Not applicable / Mixed pipeline', 'Acceleration', ARRAY['ILO'], ARRAY['Tboung Khmum'], 'Ongoing', 68, 'Manufacturing', 'Extension of a regional programme adapted to the Cambodian ecosystem.', 2024, 18);
    


-- ── OUTPUT INDICATORS (Fixed version) ────────────────────
-- We'll use a simpler approach with multiple INSERT statements

-- First, insert default 'tracked' for all organizations for all output indicators
INSERT INTO ecosystem_indicator_matrix (org_id, indicator_type, indicator_name, status)
SELECT 
    o.id,
    'output',
    ind.indicator_name,
    'tracked'
FROM ecosystem_organizations o
CROSS JOIN (
    VALUES 
        ('Name & Description of Programme'),
        ('Total Funding Amount'),
        ('Timeline'),
        ('Source of Funding'),
        ('Targeted Domains'),
        ('Targeted Beneficiaries'),
        ('Business Segmentation'),
        ('Type of Programme'),
        ('Implementing Partners'),
        ('Geography'),
        ('Status'),
        ('Beneficiary Gender Disaggregation'),
        ('Segmentation Journey Progress'),
        ('Sector'),
        ('History of Project')
) AS ind(indicator_name)
WHERE o.id IN ('ke', 'swisscontact', 'ide', 'unwomen', 'oxfam', 'dfat', 'afd', 'ilo', 'giz', 'cgcc', 'edf', 'snv', 'tsc', 'sdc', 'spf', 'koica', 'unido')
ON CONFLICT (org_id, indicator_type, indicator_name) DO NOTHING;

-- Now update specific exceptions
-- ILO exceptions
UPDATE ecosystem_indicator_matrix 
SET status = 'partial' 
WHERE org_id = 'ilo' 
AND indicator_name IN ('Name & Description of Programme', 'Geography');

-- AFD exceptions
UPDATE ecosystem_indicator_matrix 
SET status = 'not_tracked' 
WHERE org_id = 'afd' 
AND indicator_name IN ('Targeted Beneficiaries', 'Segmentation Journey Progress');

-- SNV exception
UPDATE ecosystem_indicator_matrix 
SET status = 'partial' 
WHERE org_id = 'snv' 
AND indicator_name = 'History of Project';

-- UNIDO exceptions
UPDATE ecosystem_indicator_matrix 
SET status = 'partial' 
WHERE org_id = 'unido' 
AND indicator_name IN ('Business Segmentation', 'Segmentation Journey Progress');

-- ══════════════════════════════════════════════════════════
--  AUTO-UPDATE updated_at
-- ══════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION update_ecosystem_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ecosystem_organizations_updated_at
    BEFORE UPDATE ON ecosystem_organizations
    FOR EACH ROW EXECUTE FUNCTION update_ecosystem_updated_at();

CREATE TRIGGER ecosystem_programmes_updated_at
    BEFORE UPDATE ON ecosystem_programmes
    FOR EACH ROW EXECUTE FUNCTION update_ecosystem_updated_at();

CREATE TRIGGER ecosystem_indicator_matrix_updated_at
    BEFORE UPDATE ON ecosystem_indicator_matrix
    FOR EACH ROW EXECUTE FUNCTION update_ecosystem_updated_at();