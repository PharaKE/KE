# 1. Create the database
createdb ess_database

# 2. Run migration
# GEI tables (existing system)
psql -d ess_database -f migrations/001_gei_schema.sql
# SNA tables (new system)
psql -d ess_database -f migrations/002_sna_schema.sql
# login and users tables (new system)
psql -d ess_database -f migrations/003_login_schema.sql
# chatbot history and models (new system)
psql -d ess_database -f migrations/004_chatbot_schema.sql
# kumu, eda, looker, annual, research, global
psql -d ess_database -f migrations/005_content_schema.sql
# ecosystem tracker data
psql -d ess_database -f migrations/006_ecosystem_track_schema.sql

# 3. Install dependencies
# creates a new package.json (optional)
npm init -y
# Install node.js backend dependdencies
npm install express cors pg bcrypt jsonwebtoken dotenv multer node-fetch faiss-node @xenova/transformers form-data cookie-parser
npm install --save-dev nodemon
npm install google-auth-library
# Install RAG — Python Dependencies
pip install -r requirements.txt


# 4. Create .env file
echo "DB_USER=your_user
DB_HOST=localhost
DB_NAME=ess_database
DB_PASSWORD=your_password
DB_PORT=5432
PORT=3000" > .env

# 5. Run data migration
node scripts/migrateGEIData.js
node scripts/migrateSNAData.js --year=2024 --file=SNA_2024_cleaned.json
# 6.seed admin credential to user table and set acceess levl to 'admin'
node scripts/seed_admin.js  # run once to create admin

# 7. Start the server
# Terminal 1
cd backend   node server.js or npm run dev

# Terminal 2
cd backend   uvicorn ke_rag_backend:app --port 8000
