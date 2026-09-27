# First-Time Run (Setup)
docker compose up --build -d

# Run the GEI data migration
docker compose exec express-app node scripts/migrateGEIData.js
# Run the SNA data migration
docker compose exec express-app node scripts/migrateSNAData.js --year=2024 --file=SNA_2024_cleaned.json
# Seed the admin user
docker compose exec express-app node scripts/seed_admin.js

# Subsequent Runs (Daily Use)
docker compose up -d
docker compose down



