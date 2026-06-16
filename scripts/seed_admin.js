require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { Pool } = require('pg');
const bcrypt = require('bcrypt');

const pool = new Pool({
    user:     process.env.DB_USER,
    host:     process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port:     process.env.DB_PORT,
});

async function seedAdmin() {
    const name     = process.env.ADMIN_NAME;
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !password) {
        console.error('❌  ADMIN_NAME and ADMIN_PASSWORD must be set in .env');
        process.exit(1);
    }

    console.log(`Seeding admin: "${name}"...`);

    const hash = await bcrypt.hash(password, 10);

    const existing = await pool.query(
        'SELECT id FROM users WHERE full_name = $1',
        [name]
    );

    if (existing.rows.length > 0) {
        await pool.query(`
            UPDATE users SET
                password_hash = $1,
                access_level  = 'admin',
                is_active     = true,
                updated_at    = NOW()
            WHERE full_name = $2
        `, [hash, name]);
        console.log(`✅  Admin "${name}" updated (id: ${existing.rows[0].id})`);
    } else {
        const result = await pool.query(`
            INSERT INTO users (full_name, password_hash, gender, position, organization, access_level, is_active)
            VALUES ($1, $2, 'Male', 'Administrator', 'Khmer Enterprise', 'admin', true)
            RETURNING id
        `, [name, hash]);
        console.log(`✅  Admin "${name}" created (id: ${result.rows[0].id})`);
    }

    await pool.end();
}

seedAdmin().catch(err => { console.error(err); process.exit(1); });