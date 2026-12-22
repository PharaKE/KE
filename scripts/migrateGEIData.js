// GEI Data Migration Script v3
// Matches refactored schema (3 tables) + new gei_country_editions table
//
// Loads MULTIPLE editions so the Overview page can compare years:
//   - 2025 edition  (data/gei_data_2025.json)
//   - 2026 edition  (data/gei_data_2026.json)   <- loaded LAST, so gei_countries = latest (2026)
//
// gei_countries          -> latest edition (2026) + static info (region, income, lat/lng)
// gei_country_editions   -> one snapshot per country per edition year (2025 AND 2026)
// gei_historical         -> yearly index score per country (2011-2026)
// gei_group_historical   -> yearly region / income averages (2011-2026)
//
// Safe to re-run: everything is an upsert.
//
// Run: node scripts/migrateGEIData.js

const { Pool } = require('pg');
const fs = require('fs').promises;
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({
    user:     process.env.DB_USER,
    host:     process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port:     process.env.DB_PORT,
});

// ORDER MATTERS: oldest first, newest last.
// The last edition upserted into gei_countries becomes the "current" one.
const EDITIONS = [
    { year: 2025, file: 'gei_data_2025.json' },
    { year: 2026, file: 'gei_data_2026.json' },
];

// Coordinates keyed by country name
const countryCoords = {
    'Albania': [41.15, 20.17], 'Algeria': [28.03, 1.66], 'Angola': [-11.20, 17.87],
    'Argentina': [-38.42, -63.62], 'Armenia': [40.07, 45.04], 'Australia': [-25.27, 133.78],
    'Austria': [47.52, 14.55], 'Azerbaijan': [40.14, 47.58],
    'Bangladesh': [23.68, 90.36], 'Barbados': [13.19, -59.54], 'Belarus': [53.71, 27.97],
    'Belgium': [50.50, 4.47], 'Belize': [17.19, -88.50], 'Benin': [9.31, 2.32],
    'Bosnia and Herzegovina': [43.92, 17.68], 'Botswana': [-22.33, 24.68],
    'Brazil': [-14.24, -51.93], 'Brunei Darussalam': [4.54, 114.73], 'Bulgaria': [42.73, 25.48],
    'Burkina Faso': [12.36, -1.53], 'Burundi': [-3.37, 29.92],
    'Cabo Verde': [14.93, -23.51], 'Cambodia': [12.57, 104.99],
    'Cameroon': [7.37, 12.35], 'Canada': [56.13, -106.35], 'Chad': [15.45, 18.73],
    'Chile': [-35.68, -71.54], 'China': [35.86, 104.19], 'Colombia': [4.57, -74.30],
    'Congo, Democratic Republic of': [-4.04, 21.76], 'Costa Rica': [9.75, -83.75],
    'Croatia': [45.10, 15.20], 'Cyprus': [35.13, 33.43], 'Czech Republic': [49.82, 15.47],
    "Côte d'Ivoire": [7.54, -5.55],
    'Denmark': [56.26, 9.50], 'Djibouti': [11.83, 42.59],
    'Dominican Republic': [18.74, -70.16], 'Ecuador': [-1.83, -78.18],
    'Egypt, Arab Republic of': [26.82, 30.80], 'El Salvador': [13.79, -88.90],
    'Estonia': [58.60, 25.01], 'Eswatini': [-26.52, 31.47], 'Ethiopia': [9.14, 40.49],
    'Fiji': [-17.71, 178.07], 'Finland': [61.92, 25.75], 'France': [46.23, 2.21],
    'Georgia': [42.32, 43.36], 'Germany': [51.17, 10.45], 'Ghana': [7.95, -1.02],
    'Greece': [39.07, 21.82], 'Guatemala': [15.78, -90.23], 'Guinea': [9.95, -11.19],
    'Guyana': [4.86, -58.93],
    'Hong Kong (SAR, China)': [22.32, 114.17], 'Hungary': [47.16, 19.50],
    'Iceland': [64.96, -19.02], 'India': [20.59, 78.96], 'Indonesia': [-0.79, 113.92],
    'Iran, Islamic Republic of': [32.43, 53.69], 'Ireland': [53.41, -8.24],
    'Israel': [31.05, 34.85], 'Italy': [41.87, 12.57], 'Jamaica': [18.11, -77.30],
    'Japan': [36.20, 138.25], 'Jordan': [30.59, 36.24],
    'Kazakhstan': [48.02, 66.92], 'Kenya': [-0.02, 37.91], 'Korea, Republic of': [35.91, 127.77],
    'Kuwait': [29.31, 47.48], 'Kyrgyz Republic': [41.20, 74.77],
    'Laos': [19.86, 102.50], 'Latvia': [56.88, 24.60], 'Lesotho': [-29.61, 28.23],
    'Lithuania': [55.17, 23.88], 'Luxembourg': [49.82, 6.13],
    'Macau (SAR, China)': [22.17, 113.55], 'Madagascar': [-18.77, 46.87],
    'Malaysia': [4.21, 101.98], 'Mali': [17.57, -3.99], 'Malta': [35.94, 14.37],
    'Mauritania': [21.01, -10.94], 'Mauritius': [-20.35, 57.55], 'Mexico': [23.63, -102.55],
    'Moldova': [47.41, 28.37], 'Mongolia': [46.86, 103.85], 'Montenegro': [42.71, 19.37],
    'Morocco': [31.79, -7.09], 'Mozambique': [-18.67, 35.53],
    'Namibia': [-22.96, 18.49], 'Nepal': [28.39, 84.12], 'Netherlands': [52.13, 5.29],
    'New Zealand': [-40.90, 174.89], 'Nicaragua': [12.87, -85.21], 'Niger': [17.61, 8.08],
    'North Macedonia': [41.61, 21.75], 'Norway': [60.47, 8.47],
    'Oman': [21.51, 55.92], 'Pakistan': [30.38, 69.35], 'Panama': [8.54, -80.78],
    'Paraguay': [-23.44, -58.44], 'Peru': [-9.19, -75.02], 'Philippines': [12.88, 121.77],
    'Poland': [51.92, 19.15], 'Portugal': [39.40, -8.22], 'Romania': [45.94, 24.97],
    'Russian Federation': [61.52, 105.32], 'Rwanda': [-1.94, 29.87],
    'Samoa': [-13.76, -172.10], 'Saudi Arabia': [23.89, 45.08], 'Senegal': [14.50, -14.45],
    'Serbia': [44.02, 21.01], 'Singapore': [1.35, 103.82], 'Slovak Republic': [48.67, 19.70],
    'Slovenia': [46.15, 14.99], 'South Africa': [-30.56, 22.94], 'Spain': [40.46, -3.75],
    'Sri Lanka': [7.87, 80.77], 'Suriname': [3.92, -56.03], 'Sweden': [60.13, 18.64],
    'Switzerland': [46.82, 8.23], 'Tajikistan': [38.86, 71.28], 'Tanzania': [-6.37, 34.89],
    'Thailand': [15.87, 100.99], 'Timor-Leste': [-8.87, 125.73], 'Togo': [8.62, 0.82],
    'Tunisia': [33.89, 9.54], 'Turkey': [38.96, 35.24], 'Uganda': [1.37, 32.29],
    'Ukraine': [48.38, 31.17], 'United Arab Emirates': [23.42, 53.85],
    'United Kingdom': [55.38, -3.44], 'United States of America': [37.09, -95.71],
    'Uruguay': [-32.52, -55.77], 'Uzbekistan': [41.38, 64.59],
    'Vanuatu': [-15.38, 166.96], 'Vietnam': [14.06, 108.28],
};

// Creates the edition table if you haven't run migrations/002_gei_editions.sql yet
async function ensureEditionsTable(client) {
    await client.query(`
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
        )
    `);
    await client.query(
        `CREATE INDEX IF NOT EXISTS idx_gei_editions_year ON gei_country_editions(edition_year)`
    );
}

async function migrateEdition(client, { year, file }) {
    const filePath = path.join(__dirname, '../data', file);
    const data = JSON.parse(await fs.readFile(filePath, 'utf8'));

    console.log(`\n=== Edition ${year}  (${file}) ===`);

    // ── 1. Countries (static info + latest scores) AND edition snapshot ───────
    console.log(`Inserting ${data.countries.length} countries + ${year} edition snapshot...`);
    const countryIds = {};

    for (const country of data.countries) {
        const coords = countryCoords[country.country] || [null, null];

        // gei_countries always ends up holding the LAST edition processed (2026)
        const result = await client.query(
            `INSERT INTO gei_countries
             (country, region, income, latitude, longitude,
              index_score, economic, human_capital, connectedness,
              governance, market_potential, detail)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
             ON CONFLICT (country) DO UPDATE SET
               region           = EXCLUDED.region,
               income           = EXCLUDED.income,
               latitude         = EXCLUDED.latitude,
               longitude        = EXCLUDED.longitude,
               index_score      = EXCLUDED.index_score,
               economic         = EXCLUDED.economic,
               human_capital    = EXCLUDED.human_capital,
               connectedness    = EXCLUDED.connectedness,
               governance       = EXCLUDED.governance,
               market_potential = EXCLUDED.market_potential,
               detail           = EXCLUDED.detail,
               updated_at       = CURRENT_TIMESTAMP
             RETURNING id`,
            [
                country.country,
                country.region,
                country.income,
                coords[0],
                coords[1],
                country.index_score,
                country.economic,
                country.human_capital,
                country.connectedness,
                country.governance,
                country.market_potential,
                country.detail,
            ]
        );
        const countryId = result.rows[0].id;
        countryIds[country.country] = countryId;

        // Per-edition snapshot (this is what the Overview year filter reads)
        await client.query(
            `INSERT INTO gei_country_editions
             (country_id, edition_year, index_score, economic, human_capital,
              connectedness, governance, market_potential, detail)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
             ON CONFLICT (country_id, edition_year) DO UPDATE SET
               index_score      = EXCLUDED.index_score,
               economic         = EXCLUDED.economic,
               human_capital    = EXCLUDED.human_capital,
               connectedness    = EXCLUDED.connectedness,
               governance       = EXCLUDED.governance,
               market_potential = EXCLUDED.market_potential,
               detail           = EXCLUDED.detail`,
            [
                countryId,
                year,
                country.index_score,
                country.economic,
                country.human_capital,
                country.connectedness,
                country.governance,
                country.market_potential,
                country.detail,
            ]
        );
    }

    // ── 2. Country historical scores ──────────────────────────────────────────
    console.log('Inserting country historical scores...');
    for (const [countryName, yearlyData] of Object.entries(data.historical)) {
        const countryId = countryIds[countryName];
        if (!countryId) continue;

        for (const [yr, score] of Object.entries(yearlyData)) {
            await client.query(
                `INSERT INTO gei_historical (country_id, year, index_score)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (country_id, year) DO UPDATE SET index_score = EXCLUDED.index_score`,
                [countryId, parseInt(yr), score]
            );
        }
    }

    // ── 3. Group historical scores (regions + incomes → one table) ────────────
    console.log('Inserting region historical scores...');
    for (const [regionName, yearlyData] of Object.entries(data.region_data)) {
        for (const [yr, score] of Object.entries(yearlyData)) {
            await client.query(
                `INSERT INTO gei_group_historical (group_type, group_name, year, avg_score)
                 VALUES ('region', $1, $2, $3)
                 ON CONFLICT (group_type, group_name, year) DO UPDATE SET avg_score = EXCLUDED.avg_score`,
                [regionName, parseInt(yr), score]
            );
        }
    }

    console.log('Inserting income historical scores...');
    for (const [incomeName, yearlyData] of Object.entries(data.income_data)) {
        for (const [yr, score] of Object.entries(yearlyData)) {
            await client.query(
                `INSERT INTO gei_group_historical (group_type, group_name, year, avg_score)
                 VALUES ('income', $1, $2, $3)
                 ON CONFLICT (group_type, group_name, year) DO UPDATE SET avg_score = EXCLUDED.avg_score`,
                [incomeName, parseInt(yr), score]
            );
        }
    }
}

async function migrateData() {
    const client = await pool.connect();

    try {
        console.log('Starting GEI migration (v3 — multi-edition)...');
        await client.query('BEGIN');

        await ensureEditionsTable(client);

        // Oldest → newest. Last one (2026) becomes the "current" data in gei_countries.
        for (const edition of EDITIONS) {
            await migrateEdition(client, edition);
        }

        await client.query('COMMIT');

        // Quick sanity report
        const check = await client.query(
            `SELECT edition_year, COUNT(*) AS countries
             FROM gei_country_editions
             GROUP BY edition_year
             ORDER BY edition_year DESC`
        );
        console.log('\n✓ GEI migration complete!');
        check.rows.forEach(r =>
            console.log(`   Edition ${r.edition_year}: ${r.countries} countries`)
        );

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('\n❌ Migration failed — rolled back:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

migrateData().catch(console.error);