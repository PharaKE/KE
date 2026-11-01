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
    -- 2021
    (
        'annual',
        'KE Annual Report 2021',
        'Khmer Enterprise — English Edition',
        'Annual performance report highlighting KE''s programmes, impact metrics, entrepreneur support statistics, and strategic highlights for 2021.',
        'https://drive.google.com/file/d/1uE3naRuxqDc-ZRkigCxdBc9shoV3Ieaq/view?usp=sharing',
        'uploads/covers/KE-Anual-Report-Cover 2021 EN.png',
        'annual', 'Khmer Enterprise', 'en', 2021, FALSE, 9
    ),
    (
        'annual',
        'KE Annual Report 2021',
        'Khmer Enterprise — Khmer Edition',
        'របាយការណ៍ប្រចាំឆ្នាំ ២០២១ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។',
        'https://drive.google.com/file/d/1SFkh1sM9EtEYEPjcUnePTUu4T8RDCGuE/view?usp=sharing',
        'uploads/covers/KE-Anual-Report-Cover 2021 KH.png',
        'annual', 'Khmer Enterprise', 'kh', 2021, FALSE, 10
    ),
    -- 2022
    (
        'annual',
        'KE Annual Report 2022',
        'Khmer Enterprise — English Edition',
        'Annual performance report highlighting KE''s programmes, impact metrics, entrepreneur support statistics, and strategic highlights for 2022.',
        'https://drive.google.com/file/d/1orVsYDaewkMCU_vFyczAELJ-db85_74a/view?usp=sharing',
        'uploads/covers/KE-Anual-Report-Cover 2022 EN.png',
        'annual', 'Khmer Enterprise', 'en', 2022, FALSE, 7
    ),
    (
        'annual',
        'KE Annual Report 2022',
        'Khmer Enterprise — Khmer Edition',
        'របាយការណ៍ប្រចាំឆ្នាំ ២០២២ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។',
        'https://drive.google.com/file/d/1v_oYPUCucfIFH6QoNTunOX_6j7C88HMz/view?usp=sharing',
        'uploads/covers/KE-Anual-Report-Cover 2022 KH.png',
        'annual', 'Khmer Enterprise', 'kh', 2022, FALSE, 8
    ),
    -- 2023
    (
        'annual',
        'KE Annual Report 2023',
        'Khmer Enterprise — English Edition',
        'Annual performance report highlighting KE''s programmes, impact metrics, entrepreneur support statistics, and strategic highlights for 2023.',
        'https://drive.google.com/file/d/1QgQJIh64yajnQLlDOyTkSYxhg90NpkvJ/view?usp=sharing',
        'uploads/covers/KE_Annual_report23_EN.png',
        'annual', 'Khmer Enterprise', 'en', 2023, FALSE, 5
    ),
    (
        'annual',
        'KE Annual Report 2023',
        'Khmer Enterprise — Khmer Edition',
        'របាយការណ៍ប្រចាំឆ្នាំ ២០២៣ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។',
        'https://drive.google.com/file/d/10Fk1oDga6f3v-fgQ8X-Jlyj7bk_c6la9/view?usp=sharing',
        'uploads/covers/KE_Annual_report23_KH.png',
        'annual', 'Khmer Enterprise', 'kh', 2023, FALSE, 6
    ),
    -- 2024
    (
        'annual',
        'KE Annual Report 2024',
        'Khmer Enterprise — English Edition',
        'The latest annual report documenting KE''s achievements, programme outcomes, SME development initiatives, and ecosystem building efforts in 2024.',
        'https://drive.google.com/file/d/1V91mAOdN5Dn29hF80OXB2UbJq-zvp9xK/view?usp=sharing',
        'uploads/covers/KE_Annual_report24_EN.png',
        'annual', 'Khmer Enterprise', 'en', 2024, FALSE, 3
    ),
    (
        'annual',
        'KE Annual Report 2024',
        'Khmer Enterprise — Khmer Edition',
        'របាយការណ៍ប្រចាំឆ្នាំ ២០២៤ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។',
        'https://drive.google.com/file/d/17JhfKmpZHsKwpMb0-a68QYQTYjh2I5UE/view?usp=sharing',
        'uploads/covers/KE_Annual_report24_KH.png',
        'annual', 'Khmer Enterprise', 'kh', 2024, FALSE, 4
    ),
    -- 2025
    (
        'annual',
        'KE Annual Report 2025',
        'Khmer Enterprise — English Edition',
        'The latest annual report documenting KE''s achievements, programme outcomes, SME development initiatives, and ecosystem building efforts in 2025.',
        'https://drive.google.com/file/d/18nDbXhe4aS1SJKGtUYRfSb54eLRam3G-/view?usp=sharing',
        'uploads/covers/KE-Anual-Report-Cover 2025 EN.png',
        'annual', 'Khmer Enterprise', 'en', 2025, FALSE, 1
    ),
    (
        'annual',
        'KE Annual Report 2025',
        'Khmer Enterprise — Khmer Edition',
        'របាយការណ៍ប្រចាំឆ្នាំ ២០២៥ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។',
        'https://drive.google.com/file/d/1HZs8V45b3Q3S0cSYT62K9Ewjm5Sc7dnA/view?usp=sharing',
        'uploads/covers/KE-Anual-Report-Cover 2025 KH.png',
        'annual', 'Khmer Enterprise', 'kh', 2025, FALSE, 2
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
    ),
    (
        'research',
        '3EI-Annual Report 2025',
        'Enhancing Entrepreneurial Ecosystem and Investment',
        'The 3Ei project connected Cambodia''s entrepreneurs and support organizations, forming many new partnerships. Supported small businesses grew their revenue by 37% on average, but raising investment was still hard. Moving forward, the focus is on helping more businesses become ready for funding.',
        'https://drive.google.com/file/d/1ygWG_uKdMdpvUV_tLGDJm3zIauWYR11Y/view?usp=sharing',
        'uploads/covers/3EI 2025 Cover.png',
        'research', 'KE & Partners', NULL, 2025, FALSE, 4
    ),
    (
        'research',
        'ADB Report - CAMBODIA''S ECOSYSTEM',
        'CAMBODIA''S ECOSYSTEM FOR TECHNOLOGY STARTUPS',
        'This report examines Cambodia''s tech startup ecosystem, focusing on agritech, edtech, healthtech, and greentech.',
        'https://drive.google.com/file/d/1R7HQmjN2QUOpQIHhsEi5e6p8qQyLEOUQ/view?usp=sharing',
        'uploads/covers/ADB Cambodia Ecosystem Cover 2022.png',
        'research', 'ASIAN DEVELOPMENT BANK', NULL, 2022, FALSE, 5
    ),
    (
        'research',
        'Coping with Shocks',
        'Special Focus: Insights into the Informal Economy',
        'Cambodia''s economy faces three major shocks: a property downturn, border conflict with Thailand, and new U.S. tariffs. Growth is projected to slow, with rising poverty and strained jobs. The report also highlights the need to support informal businesses and encourage formal registration to boost productivity.',
        'https://drive.google.com/file/d/1B56RJGMeLlXO1cTCevxYQzRu85VZTLSW/view?usp=sharing',
        'uploads/covers/Coping with Shock Cover.png',
        'research', 'The World Bank', NULL, 2025, FALSE, 6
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
    ),
    (
        'global',
        'The Global Entrepreneurship Index (GEINDEX)',
        'Measuring entrepreneurship across countries through attitudes, activity, and aspirations',
        'A composite index capturing the multidimensional nature of entrepreneurship by combining individual-level data with institutional factors across 64 countries.',
        'https://drive.google.com/file/d/1bH9ttWboEmIXiM-M__gLi6J31jhW6EgB/view?usp=sharing',
        'uploads/covers/JENA-Germany Cover.png',
        'global', 'Jena Economic Research Papers', NULL, 2024, FALSE, 2
    ),
    (
        'global',
        'The Global Startup Ecosystem Report 2025',
        'Navigating the AI Era — Rankings, Trends, and Policy Insights for Startup Ecosystems Worldwide',
        'A data-driven report ranking the world''s top startup ecosystems and analyzing global trends, with a focus on AI''s transformative impact, funding shifts, and policy strategies for growth.',
        'https://drive.google.com/file/d/1uyPVIX3ZzyOfzZhE0dP6Rq-KuJZ-X4bU/view?usp=sharing',
        'uploads/covers/Startup Genome - Global Startup 2025.png',
        'global', 'Startup Genome', NULL, 2025, FALSE, 3
    ),
    (
        'global',
        'The Global Startup Ecosystem Report 2026',
        'Comprehensive Rankings, Regional Insights, and Data-Driven Analysis of the World''s Leading Startup Hubs',
        'A global benchmark report analyzing over 5.5 million startups across 350+ ecosystems, offering rankings, regional deep-dives, and policy intelligence for building competitive innovation economies.',
        'https://drive.google.com/file/d/1IFt-hRyXUSIYublnIBQ8hzzrDs8oDHqp/view?usp=sharing',
        'uploads/covers/Startup Genome - Global Startup 2026.png',
        'global', 'Startup Genome', NULL, 2026, FALSE, 4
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