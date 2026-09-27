// SNA Data Migration Script v3
//
// Usage:
//   node scripts/migrateSNAData.js --year=2024 --file=SNA_2024_cleaned.json
//   node scripts/migrateSNAData.js --year=2026 --file=SNA_2026_cleaned.json
//
// For 2026 with new cities, just update the CITIES array below and run.

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// ── CLI args ────────────────────────────────────────────────────────────────
const args = Object.fromEntries(
    process.argv.slice(2)
        .filter(a => a.startsWith('--'))
        .map(a => a.slice(2).split('='))
);

const SURVEY_YEAR = parseInt(args.year);
const JSON_FILE   = args.file;

if (!SURVEY_YEAR || isNaN(SURVEY_YEAR)) {
    console.error('❌  Please provide a survey year: --year=2024');
    process.exit(1);
}
if (!JSON_FILE) {
    console.error('❌  Please provide a JSON file: --file=SNA_2024_cleaned.json');
    process.exit(1);
}

// ── Cities in this survey round ─────────────────────────────────────────────
// When 2026 expands to new cities, just add them here.
// No schema changes needed.
const CITIES = ['Phnom Penh', 'Siem Reap', 'Battambang'];
// Example for 2026 expansion:
// const CITIES = ['Phnom Penh', 'Siem Reap', 'Battambang', 'Sihanoukville'];

// ── DB connection ────────────────────────────────────────────────────────────
const pool = new Pool({
    user:     process.env.DB_USER,
    host:     process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port:     process.env.DB_PORT,
});

async function migrateSNAdata() {
    const client = await pool.connect();

    try {
        console.log(`\nStarting SNA migration — survey year: ${SURVEY_YEAR}`);
        console.log(`Cities in this round: ${CITIES.join(', ')}\n`);

        await client.query('BEGIN');

        const jsonPath = path.join(__dirname, '..', 'data', JSON_FILE);
        const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

        // ── 1. Entrepreneurs ─────────────────────────────────────────────────
        console.log(`Inserting ${data.entrepreneurs.length} entrepreneurs...`);
        for (const ent of data.entrepreneurs) {
            await client.query(
                `INSERT INTO sna_entrepreneurs
                 (survey_year, original_id, name, business, position, gender, age,
                  business_type, stage, city, co_founders, employees,
                  sector, year_established, registration_status,
                  eso_support, peer_exchange, mentorship, external_funding)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
                [
                    SURVEY_YEAR,
                    ent.id,
                    ent.name,
                    ent.business                    || null,
                    ent.position                    || null,
                    ent.gender                      || null,
                    ent.age                         || null,
                    ent.business_type               || null,
                    ent.stage                       || null,
                    ent.city                        || null,
                    ent.co_founders                 || null,
                    ent.employees                   || null,
                    ent.sector                      || null,
                    ent.year_established?.toString()|| null,
                    ent.registered                  || null,
                    ent.eso_support                 || null,
                    ent.peer_exchange               || null,
                    ent.mentorship                  || null,
                    ent.external_funding            || null,
                ]
            );
        }

        // ── 2. City stats ────────────────────────────────────────────────────
        // ── 2. City stats ────────────────────────────────────────────────────
        console.log('Inserting city stats...');
        for (const stat of data.sna_overall) {
            await client.query(
                `INSERT INTO sna_city_stats
                (survey_year, city, latitude, longitude,
                total_entrepreneurs, registered, not_registered, no_answer,
                ideation_prototype, early_operational, scaling,
                innovative_venture, livelihood_sustaining, social_business, traditional_business,
                mentorship_received, peer_exchange, external_funding_received)
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
                ON CONFLICT (survey_year, city) DO UPDATE SET
                latitude                  = EXCLUDED.latitude,
                longitude                 = EXCLUDED.longitude,
                total_entrepreneurs       = EXCLUDED.total_entrepreneurs,
                registered                = EXCLUDED.registered,
                not_registered            = EXCLUDED.not_registered,
                no_answer                 = EXCLUDED.no_answer,
                ideation_prototype        = EXCLUDED.ideation_prototype,
                early_operational         = EXCLUDED.early_operational,
                scaling                   = EXCLUDED.scaling,
                innovative_venture        = EXCLUDED.innovative_venture,
                livelihood_sustaining     = EXCLUDED.livelihood_sustaining,
                social_business           = EXCLUDED.social_business,
                traditional_business      = EXCLUDED.traditional_business,
                mentorship_received       = EXCLUDED.mentorship_received,
                peer_exchange             = EXCLUDED.peer_exchange,
                external_funding_received = EXCLUDED.external_funding_received`,
                [
                    SURVEY_YEAR,
                    stat['City'],
                    stat['Latitude'],              // <-- Added
                    stat['Longitude'],             // <-- Added
                    stat['Total Entrepreneurs'],
                    stat['Rigistered'],
                    stat['Not Registered'],
                    stat['No Answer'],
                    stat['Ideation & Prototype state'],
                    stat['Early &Operational Stage'],
                    stat['Scaling Stage'],
                    stat['Innovative venture'],
                    stat['Livelihood sustaining'],
                    stat['Social business'],
                    stat['Traditional business'],
                    stat['Mentorship received'],
                    stat['Peer Exchange'],
                    stat['External Funding Received'],
                ]
            );
        }

        // ── 3. ESO support received ──────────────────────────────────────────
        console.log('Inserting ESO support received...');
        for (const entry of data.support_from_esos) {
            for (const city of CITIES) {
                await client.query(
                    `INSERT INTO sna_eso_support_received (survey_year, support_category, city, count)
                     VALUES ($1, $2, $3, $4)
                     ON CONFLICT (survey_year, support_category, city)
                     DO UPDATE SET count = EXCLUDED.count`,
                    [SURVEY_YEAR, entry['Support'], city, entry[city] || 0]
                );
            }
        }

        // ── 4. ESO support needed ────────────────────────────────────────────
        console.log('Inserting ESO support needed...');
        for (const entry of data.actual_support_need) {
            for (const city of CITIES) {
                await client.query(
                    `INSERT INTO sna_eso_support_needed (survey_year, support_category, city, count)
                     VALUES ($1, $2, $3, $4)
                     ON CONFLICT (survey_year, support_category, city)
                     DO UPDATE SET count = EXCLUDED.count`,
                    [SURVEY_YEAR, entry['Support'], city, entry[city] || 0]
                );
            }
        }

        // ── 5. ESO gap analysis ──────────────────────────────────────────────
        console.log('Inserting ESO gap analysis...');
        for (const entry of data.eso_gap_analysis) {
            for (const city of CITIES) {
                await client.query(
                    `INSERT INTO sna_eso_gap_analysis
                     (survey_year, support_category, city, delivered_count, needed_count)
                     VALUES ($1, $2, $3, $4, $5)
                     ON CONFLICT (survey_year, support_category, city)
                     DO UPDATE SET
                       delivered_count = EXCLUDED.delivered_count,
                       needed_count    = EXCLUDED.needed_count`,
                    [
                        SURVEY_YEAR,
                        entry['Support'],
                        city,
                        entry[`${city}_E`] || 0,
                        entry[`${city}_A`] || 0,
                    ]
                );
            }
        }

        // ── 6. ESO providers ─────────────────────────────────────────────────
        console.log('Inserting ESO providers...');
        for (const provider of data.eso_providers) {
            for (const city of CITIES) {
                await client.query(
                    `INSERT INTO sna_eso_providers (survey_year, eso_name, city, reach_count)
                     VALUES ($1, $2, $3, $4)
                     ON CONFLICT (survey_year, eso_name, city)
                     DO UPDATE SET reach_count = EXCLUDED.reach_count`,
                    [SURVEY_YEAR, provider['ESOs'], city, provider[city] || 0]
                );
            }
        }

        // ── 7. Mentorship benefits ───────────────────────────────────────────
        console.log('Inserting mentorship benefits...');
        for (const benefit of data.mentor_benefits) {
            for (const city of CITIES) {
                await client.query(
                    `INSERT INTO sna_mentorship_benefits (survey_year, benefit, city, count)
                     VALUES ($1, $2, $3, $4)
                     ON CONFLICT (survey_year, benefit, city)
                     DO UPDATE SET count = EXCLUDED.count`,
                    [SURVEY_YEAR, benefit['Benefit'], city, benefit[city] || 0]
                );
            }
        }

        // ── 8. External funding ──────────────────────────────────────────────
        console.log('Inserting external funding...');

        // Pass 1: entrepreneur counts per funding type per city
        for (const funding of data.external_funding) {
            for (const city of CITIES) {
                await client.query(
                    `INSERT INTO sna_external_funding
                     (survey_year, funding_type, city, count, business_count)
                     VALUES ($1, $2, $3, $4, 0)
                     ON CONFLICT (survey_year, funding_type, city)
                     DO UPDATE SET count = EXCLUDED.count`,
                    [SURVEY_YEAR, funding['Type of External Funding'], city, funding[city] || 0]
                );
            }
        }

        // Pass 2: business counts from funding flow
        for (const flow of data.external_funding_flow) {
            await client.query(
                `INSERT INTO sna_external_funding
                 (survey_year, funding_type, city, count, business_count)
                 VALUES ($1, $2, $3, 0, $4)
                 ON CONFLICT (survey_year, funding_type, city)
                 DO UPDATE SET business_count = EXCLUDED.business_count`,
                [SURVEY_YEAR, flow['Type of External Funding'], flow['City'], flow['Business'] || 0]
            );
        }

        await client.query('COMMIT');
        console.log(`\n✓ Migration complete! survey_year=${SURVEY_YEAR}, cities=[${CITIES.join(', ')}]`);

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('\n❌ Migration failed — rolled back:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

migrateSNAdata();