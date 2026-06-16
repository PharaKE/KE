-- ══════════════════════════════════════════════════════════
--  KE Platform · content_items table
--  Covers: kumu, eda, looker, annual, research, global
-- ══════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS content_items (
    id              SERIAL PRIMARY KEY,
    type            VARCHAR(20) NOT NULL,
                    -- 'kumu' | 'eda' | 'looker' | 'annual' | 'research' | 'global'
    title           VARCHAR(255) NOT NULL,
    subtitle        VARCHAR(255),
    description     TEXT,
    external_url    TEXT NOT NULL,
    cover_image     VARCHAR(500),           -- e.g. 'uploads/covers/report.png'
    badge_label     VARCHAR(100),           -- e.g. 'Overall', 'Phnom Penh'
    badge_style     VARCHAR(50),            -- e.g. 'overall' | 'pp' | 'sr' | 'bb'
    category        VARCHAR(100),           -- mirrors type, used for frontend filter
    publisher       VARCHAR(255),           -- e.g. 'Khmer Enterprise', 'Opinium Research'
    lang            VARCHAR(10),            -- 'en' | 'kh' | null
    year            SMALLINT,               -- e.g. 2024
    tags            TEXT[],                 -- e.g. ['Python','Pandas'] for EDA
    is_featured     BOOLEAN DEFAULT FALSE,
    is_active       BOOLEAN DEFAULT TRUE,
    sort_order      INT DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════
--  SEED DATA
-- ══════════════════════════════════════════════════════════

-- ── KUMU MAPS ──────────────────────────────────────────────
INSERT INTO content_items
    (type, title, description, external_url, cover_image, badge_label, badge_style, category, publisher, sort_order)
VALUES
    (
        'kumu',
        'Overall Ecosystem Connection',
        'Full ESO connection map across Cambodia · All nodes and inter-organisational relationships at national level',
        'https://kumu.io/SNA-Cambodia/sna-entrepreneurial-ecosystem-in-cambodia-2024#sna-2024-eso-ecosystem-mapping',
        'uploads/covers/Kumu_ESO.png',
        'Overall', 'overall', 'kumu', 'Khmer Enterprise', 1
    ),
    (
        'kumu',
        'Phnom Penh Ecosystem',
        'SME ecosystem connections in Phnom Penh · Capital city''s entrepreneurship support network',
        'https://kumu.io/Phara3/esos-connection',
        'uploads/covers/Kumu_PP.png',
        'Phnom Penh', 'pp', 'kumu', 'Khmer Enterprise', 2
    ),
    (
        'kumu',
        'Siem Reap Ecosystem',
        'SME ecosystem connections in Siem Reap · Tourism hub''s entrepreneur network',
        'https://kumu.io/Phara3/smes-siem-reap',
        'uploads/covers/Kumu_SR.png',
        'Siem Reap', 'sr', 'kumu', 'Khmer Enterprise', 3
    ),
    (
        'kumu',
        'Battambang Ecosystem',
        'SME ecosystem connections in Battambang · Northwest city''s growing entrepreneurship network',
        'https://kumu.io/Phara3/smes-battambang',
        'uploads/covers/Kumu_BTB.png',
        'Battambang', 'bb', 'kumu', 'Khmer Enterprise', 4
    );

-- ── EDA ────────────────────────────────────────────────────
INSERT INTO content_items
    (type, title, description, external_url, cover_image, category, publisher, tags, sort_order)
VALUES
    (
        'eda',
        'SNA 2024 — Exploratory Data Analysis',
        'Full statistical exploration of 390 entrepreneur survey responses across Phnom Penh, Siem Reap, and Battambang.',
        'https://colab.research.google.com/drive/1fPS3LYIubyfzIeCxT3D9Vhpvs__R7iCb?usp=sharing',
        'uploads/covers/EDA_collab.png',
        'eda', 'Khmer Enterprise', ARRAY['Python','Pandas','Matplotlib'], 1
    );

-- ── LOOKER STUDIO ──────────────────────────────────────────
INSERT INTO content_items
    (type, title, description, external_url, cover_image, category, publisher, sort_order)
VALUES
    (
        'looker',
        'KE Ecosystem Intelligence Dashboard',
        'Interactive BI dashboard visualising key metrics from the 2024 SME ecosystem survey.',
        'https://lookerstudio.google.com/reporting/fdb8c9fb-9b64-484d-8062-4da78ad43707',
        'uploads/covers/looker_studio.png',
        'looker', 'Khmer Enterprise', 1
    );

-- ── ANNUAL REPORTS ─────────────────────────────────────────
INSERT INTO content_items
    (type, title, subtitle, description, external_url, cover_image, category, publisher, lang, year, is_featured, sort_order)
VALUES
    (
        'annual',
        'KE Annual Report 2023',
        'Khmer Enterprise — English Edition',
        'Annual performance report highlighting KE''s programmes, impact metrics, entrepreneur support statistics, and strategic highlights for 2023.',
        'https://drive.google.com/file/d/1QgQJIh64yajnQLlDOyTkSYxhg90NpkvJ/view?usp=sharing',
        'uploads/covers/KE_Annual_report23_EN.png',
        'annual', 'Khmer Enterprise', 'en', 2023, FALSE, 1
    ),
    (
        'annual',
        'KE Annual Report 2024',
        'Khmer Enterprise — English Edition',
        'The latest annual report documenting KE''s achievements, programme outcomes, SME development initiatives, and ecosystem building efforts in 2024.',
        'https://drive.google.com/file/d/1V91mAOdN5Dn29hF80OXB2UbJq-zvp9xK/view?usp=sharing',
        'uploads/covers/KE_Annual_report24_EN.png',
        'annual', 'Khmer Enterprise', 'en', 2024, FALSE, 2
    ),
    (
        'annual',
        'KE Annual Report 2024',
        'Khmer Enterprise — Khmer Edition',
        'របាយការណ៍ប្រចាំឆ្នាំ ២០២៤ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។',
        'https://drive.google.com/file/d/17JhfKmpZHsKwpMb0-a68QYQTYjh2I5UE/view?usp=sharing',
        'uploads/covers/KE_Annual_report24_KH.png',
        'annual', 'Khmer Enterprise', 'kh', 2024, FALSE, 3
    );

-- ── RESEARCH ───────────────────────────────────────────────
INSERT INTO content_items
    (type, title, subtitle, description, external_url, cover_image, category, publisher, lang, year, is_featured, sort_order)
VALUES
    (
        'research',
        'Entrepreneurial Ecosystem Roadmap',
        'EER — Cambodia',
        'A strategic roadmap outlining key pillars and priorities for strengthening Cambodia''s entrepreneurial ecosystem. Covers policy recommendations, ESO capacity, and SME support frameworks.',
        'https://drive.google.com/file/d/1H1RzuiUfCTbEGkwBCVkzIHoFBXLEC4t1/view?usp=sharing',
        'uploads/covers/EER_report.png',
        'research', 'Khmer Enterprise', NULL, NULL, TRUE, 1
    ),
    (
        'research',
        'SNA of Cambodia Ecosystem 2021',
        'Social Network Analysis — Baseline',
        'The foundational social network analysis study of Cambodia''s SME and entrepreneurship ecosystem, establishing baseline network metrics and connectivity patterns.',
        'https://drive.google.com/file/d/1gYR9-cZ_pBzRVwo-uRdJtRkgoiqXldZa/view?usp=sharing',
        'uploads/covers/SNA_ECO_report21.png',
        'research', 'Khmer Enterprise', NULL, 2021, FALSE, 2
    ),
    (
        'research',
        'SNA of Cambodia Ecosystem 2024',
        'Social Network Analysis — Latest Edition',
        'The latest social network analysis of Cambodia''s entrepreneurial ecosystem, tracking changes since 2021 and providing updated network maps across Phnom Penh, Siem Reap, and Battambang.',
        'https://drive.google.com/file/d/1OLshS4QRFwRIjCaQGHA6-cHKYcsj57Za/view?usp=sharing',
        'uploads/covers/SNA_ECO_report24.png',
        'research', 'Khmer Enterprise', NULL, 2024, FALSE, 3
    );

-- ── GLOBAL INDEX ───────────────────────────────────────────
INSERT INTO content_items
    (type, title, subtitle, description, external_url, cover_image, category, publisher, lang, year, is_featured, sort_order)
VALUES
    (
        'global',
        'Global Entrepreneurship Index 2025',
        'Opinium — Global Benchmarking',
        'A comprehensive global index benchmarking entrepreneurship conditions, ecosystem strength, and startup activity across countries. Provides context for Cambodia''s position in the global landscape.',
        'https://drive.google.com/file/d/1pSzqsyRh2bjxQMQbYwstn0Z_0nsOPIGi/view?usp=sharing',
        'uploads/covers/Opinium_GEI_report.png',
        'global', 'Opinium Research', NULL, 2025, FALSE, 1
    );

-- ══════════════════════════════════════════════════════════
--  AUTO-UPDATE updated_at ON ROW CHANGE
-- ══════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER content_items_updated_at
    BEFORE UPDATE ON content_items
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();