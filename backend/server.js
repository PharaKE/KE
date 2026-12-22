const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs').promises;
const multer = require('multer');
const cookieParser = require('cookie-parser'); // ✅ ADDED
const { OAuth2Client } = require('google-auth-library');

// Load .env from ROOT directory
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
app.set('trust proxy', 1); 
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    console.error('FATAL ERROR: JWT_SECRET is not defined.');
    process.exit(1);
}
const SALT_ROUNDS = 10;

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
if (!GOOGLE_CLIENT_ID) {
    console.error('WARNING: GOOGLE_CLIENT_ID is not defined — Google Sign-In will not work.');
}
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

// ── RAG Python backend URL ──
// All AI/chat requests are proxied to the FastAPI RAG service (ke_rag_backend.py)
const RAG_BACKEND_URL = process.env.RAG_BACKEND_URL || 'http://127.0.0.1:8000';

// ── Multer configuration for file uploads ──
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024 } // 20MB
});

// Database connection pool
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// ── PUBLIC PAGES (no auth required) ── ✅ ADDED
const PUBLIC_PAGES = new Set([
    '/',
    '/index.html',
    '/login.html',
    '/term.html',
    '/aboutsc.html',
    '/aboutke.html'
]);

// ── ADMIN-ONLY PAGES ── ✅ ADDED
const ADMIN_PAGES = new Set([
    '/admin.html',
    '/admin'
]);

// ── PRO-ONLY PAGES (SNA, Chatbot) ── ✅ ADDED
const PRO_PAGES = new Set([
    '/SNA.html',
    '/chatbot.html'
]);

// ── COOKIE & CORS ──
app.use(cookieParser());

const isProduction = process.env.NODE_ENV === 'production';

app.use(cors({
    origin: isProduction ? true : true, // Allow all origins
    credentials: true
}));

app.use(express.json());

// ── ROUTE PROTECTION MIDDLEWARE ── ✅ ADDED
const protectRoute = async (req, res, next) => {
    // Skip API routes (they already have authentication)
    if (req.path.startsWith('/api/')) {
        return next();
    }
    
    // Skip static assets (CSS, JS, images, etc.)
    if (req.path.match(/\.(css|js|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|map|json)$/)) {
        return next();
    }
    
    // Skip public pages
    const normalizedPath = (req.path !== '/' && !path.extname(req.path))
        ? req.path + '.html'
        : req.path;

    if (PUBLIC_PAGES.has(normalizedPath) || req.path === '/' || req.path === '') {
        return next();
    }
    
    // Get token from cookie
    let token = req.cookies['ess_token'] || req.cookies['token'];
    
    // Also check Authorization header (for API-like requests to HTML)
    const authHeader = req.headers['authorization'];
    if (!token && authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
    }
    
    if (!token) {
        return res.redirect('/login.html?redirect=' + encodeURIComponent(req.path));
    }
    
    try {
        // Verify token
        const decoded = jwt.verify(token, JWT_SECRET);
        
        // Verify session is still valid
        const sessionResult = await pool.query(
            `SELECT s.is_valid, s.expires_at, u.access_level 
             FROM login_sessions s
             JOIN users u ON s.user_id = u.id
             WHERE s.session_token = $1 AND s.user_id = $2`,
            [token, decoded.userId]
        );
        
        if (sessionResult.rows.length === 0 || !sessionResult.rows[0].is_valid || 
            new Date(sessionResult.rows[0].expires_at) < new Date()) {
            return res.redirect('/login.html?redirect=' + encodeURIComponent(req.path));
        }
        
        const accessLevel = sessionResult.rows[0].access_level;
        
        // Check admin-only pages
        if (ADMIN_PAGES.has(normalizedPath) && accessLevel !== 'admin') {
            return res.redirect('/user.html');
        }
        
        // Check pro-only pages
        if (PRO_PAGES.has(normalizedPath) && accessLevel === 'standard') {
            return res.redirect('/GEI.html');
        }
        
        // Store user info in request
        req.user = decoded;
        req.accessLevel = accessLevel;
        next();
        
    } catch (error) {
        console.error('Route protection error:', error);
        return res.redirect('/login.html?redirect=' + encodeURIComponent(req.path));
    }
};

// ── APPLY PROTECTION MIDDLEWARE ── ✅ ADDED
app.use(protectRoute);

// ══════════════════════════════════════════
// Middleware
// ══════════════════════════════════════════

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        
        // Verify session is still valid
        try {
            const sessionResult = await pool.query(
                'SELECT is_valid, expires_at FROM login_sessions WHERE session_token = $1 AND user_id = $2',
                [token, decoded.userId]
            );
            
            if (sessionResult.rows.length === 0 || !sessionResult.rows[0].is_valid || 
                new Date(sessionResult.rows[0].expires_at) < new Date()) {
                return res.status(403).json({ error: 'Session expired' });
            }
            
            req.user = decoded;
            next();
        } catch (error) {
            console.error('Auth middleware error:', error);
            return res.status(500).json({ error: 'Authentication error' });
        }
    });
};

// ══════════════════════════════════════════
// DATABASE INITIALIZATION
// ══════════════════════════════════════════

/**
 * Execute SQL schema file
 */
async function executeSchemaFile(filePath) {
    try {
        const sql = await fs.readFile(filePath, 'utf-8');
        await pool.query(sql);
        console.log(`[DB] Executed schema: ${path.basename(filePath)}`);
    } catch (error) {
        if (error.code === '42P07' || error.message.includes('already exists')) {
            console.log(`[DB] Schema already applied: ${path.basename(filePath)}`);
            return;
        }
        console.error(`[DB] Error executing schema ${path.basename(filePath)}:`, error.message);
        throw error;
    }
}

// ══════════════════════════════════════════
// CHATBOT HELPER FUNCTIONS
// ══════════════════════════════════════════

/**
 * Get active Groq model from DB (for listing purposes only).
 * Actual inference is handled by the Python RAG backend.
 */
async function getActiveModel() {
    try {
        const result = await pool.query(
            'SELECT model_name, api_endpoint FROM chatbot_models WHERE is_active = true ORDER BY id LIMIT 1'
        );
        if (result.rows.length === 0) throw new Error('No active chatbot model found in DB');
        return result.rows[0];
    } catch (error) {
        console.warn('[Chatbot] DB model lookup failed, using fallback:', error.message);
        return {
            model_name:   process.env.GROQ_MODEL   || 'openai/gpt-oss-20b',
            api_endpoint: process.env.GROQ_API_URL  || 'https://api.groq.com/openai/v1/chat/completions',
        };
    }
}

// ══════════════════════════════════════════
// RAG BACKEND HEALTH CHECK
// ══════════════════════════════════════════

/**
 * Check if the Python RAG backend is reachable
 */
async function checkRagBackend() {
    try {
        const fetch = (await import('node-fetch')).default;
        const res = await fetch(`${RAG_BACKEND_URL}/health`, { timeout: 3000 });
        if (res.ok) {
            const data = await res.json();
            console.log(`[RAG Proxy] Python backend is UP — RAG ready: ${data.rag_ready}, chunks: ${data.chunks} ✅`);
            return true;
        }
    } catch {
        console.warn(`[RAG Proxy] ⚠️  Python backend not reachable at ${RAG_BACKEND_URL}`);
        console.warn('[RAG Proxy]    Start it with: uvicorn ke_rag_backend:app --host 127.0.0.1 --port 8000');
    }
    return false;
}

// ══════════════════════════════════════════
// Health check endpoint
// ══════════════════════════════════════════
app.get('/api/health', async (req, res) => {
    let ragStatus = { reachable: false };
    try {
        const fetch = (await import('node-fetch')).default;
        const ragRes = await fetch(`${RAG_BACKEND_URL}/health`, { timeout: 2000 });
        if (ragRes.ok) {
            ragStatus = { reachable: true, ...(await ragRes.json()) };
        }
    } catch {
        // RAG backend offline — non-fatal
    }

    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        rag_backend: ragStatus,
    });
});


// ══════════════════════════════════════════
// CONFIGURATION ENDPOINT
// ══════════════════════════════════════════

// Serve frontend configuration
app.get('/api/config', (req, res) => {
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}`;
    
    res.json({
        apiBaseUrl: baseUrl,
        ragBackendUrl: process.env.RAG_BACKEND_URL || 'http://127.0.0.1:8000',
    });
});

// Redirect /foo.html -> /foo
app.get(/^\/(.+)\.html$/, (req, res) => {
    const queryStr = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    return res.redirect(301, '/' + req.params[0] + queryStr);
});

// Serve /foo.html when someone requests /foo
app.get(/^\/([^./]+)$/, async (req, res, next) => {
    const candidate = path.join(__dirname, '..', req.params[0] + '.html');
    try {
        await fs.access(candidate);
        return res.sendFile(candidate);
    } catch {
        return next();
    }
});

// Then serve static files
app.use(express.static(path.join(__dirname, '..')));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));


// ══════════════════════════════════════════
// AUTHENTICATION ENDPOINTS
// ══════════════════════════════════════════

// Register new user
app.post('/api/auth/register', async (req, res) => {
    try {
        const { fullName, gender, position, organization, password } = req.body;
        
        // Validation
        if (!fullName || !password) {
            return res.status(400).json({ error: 'Full name and password are required' });
        }
        
        if (password.length < 4) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }
        
        // Check if user already exists
        const existingUser = await pool.query(
            'SELECT id FROM users WHERE LOWER(full_name) = LOWER($1)',
            [fullName]
        );
        
        if (existingUser.rows.length > 0) {
            return res.status(409).json({ error: 'User with this name already exists' });
        }
        
        // Hash password
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
        
        // Create user
        const userResult = await pool.query(
            `INSERT INTO users (full_name, password_hash, gender, position, organization) 
             VALUES ($1, $2, $3, $4, $5) 
             RETURNING id, full_name, gender, position, organization, access_level, created_at`,
            [fullName, passwordHash, gender, position, organization]
        );
        
        const user = userResult.rows[0];
        
        res.status(201).json({
            message: 'Account created successfully',
            user: {
                id: user.id,
                fullName: user.full_name,
                gender: user.gender,
                position: user.position,
                organization: user.organization,
                accessLevel: user.access_level
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { fullName, password } = req.body;
        
        if (!fullName || !password) {
            return res.status(400).json({ error: 'Name and password are required' });
        }
        
        // Find user
        const userResult = await pool.query(
            'SELECT id, full_name, password_hash, gender, position, organization, access_level, is_active FROM users WHERE LOWER(full_name) = LOWER($1)',
            [fullName]
        );
        
        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const user = userResult.rows[0];
        
        if (!user.is_active) {
            return res.status(403).json({ error: 'Account is deactivated' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, fullName: user.full_name, accessLevel: user.access_level },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        // Store session
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        
        await pool.query(
            'INSERT INTO login_sessions (user_id, session_token, expires_at) VALUES ($1, $2, $3)',
            [user.id, token, expiresAt]
        );
        
        // ── SET COOKIE for HTML page access ── ✅ ADDED
        res.cookie('ess_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000 // 24 hours
        });
        
        res.json({
            message: 'Sign in successful',
            token,
            user: {
                id: user.id,
                fullName: user.full_name,
                gender: user.gender,
                position: user.position,
                organization: user.organization,
                accessLevel: user.access_level
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Logout
app.post('/api/auth/logout', authenticateToken, async (req, res) => {
    try {
        const token = req.headers['authorization'].split(' ')[1];
        
        await pool.query(
            'UPDATE login_sessions SET is_valid = false WHERE session_token = $1',
            [token]
        );
        
        // Clear cookie ✅ ADDED
        res.clearCookie('ess_token');
        
        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});




// Google Sign-In
app.post('/api/auth/google', async (req, res) => {
    try {
        const { credential } = req.body; // ID token from Google Identity Services
        if (!credential) {
            return res.status(400).json({ error: 'Missing Google credential' });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();

        if (!payload.email_verified) {
            return res.status(401).json({ error: 'Google email not verified' });
        }

        const googleId = payload.sub;
        const email = payload.email;
        const fullName = payload.name || email.split('@')[0];

        let userResult = await pool.query(
            'SELECT id, full_name, access_level, is_active FROM users WHERE google_id = $1',
            [googleId]
        );

        if (userResult.rows.length === 0) {
            userResult = await pool.query(
                'SELECT id, full_name, access_level, is_active FROM users WHERE LOWER(email) = LOWER($1)',
                [email]
            );

            if (userResult.rows.length > 0) {
                await pool.query(
                    `UPDATE users SET google_id = $1, auth_provider = 'google', updated_at = NOW() WHERE id = $2`,
                    [googleId, userResult.rows[0].id]
                );
            } else {
                const insertResult = await pool.query(
                    `INSERT INTO users (full_name, email, google_id, auth_provider)
                     VALUES ($1, $2, $3, 'google')
                     RETURNING id, full_name, access_level, is_active`,
                    [fullName, email, googleId]
                );
                userResult = insertResult;
            }
        }

        const user = userResult.rows[0];

        if (!user.is_active) {
            return res.status(403).json({ error: 'Account is deactivated' });
        }

        const token = jwt.sign(
            { userId: user.id, fullName: user.full_name, accessLevel: user.access_level },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);

        await pool.query(
            'INSERT INTO login_sessions (user_id, session_token, expires_at) VALUES ($1, $2, $3)',
            [user.id, token, expiresAt]
        );

        res.cookie('ess_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000
        });

        res.json({
            message: 'Sign in successful',
            token,
            user: { id: user.id, fullName: user.full_name, accessLevel: user.access_level }
        });
    } catch (error) {
        console.error('Google login error:', error);
        res.status(401).json({ error: 'Google sign-in failed' });
    }
});

// ══════════════════════════════════════════
// USER PROFILE ENDPOINTS
// ══════════════════════════════════════════

const AVATAR_MAP = {
    male:   { key: 'male',   label: 'Male',   src: 'images/man_profile.jpg' },
    female: { key: 'female', label: 'Female', src: 'images/woman_profile.jpg' },
    dog:    { key: 'dog',    label: 'Dog',    src: 'images/dog_profile.jpg' },
    cat:    { key: 'cat',    label: 'Cat',    src: 'images/cat_profile.jpg' },
};
function resolveAvatar(avatarKey) {
    return AVATAR_MAP[avatarKey] || AVATAR_MAP['male'];
}

// Get current user profile
app.get('/api/user/profile', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.user;
        
        const result = await pool.query(
            `SELECT id, full_name, email, gender, position, organization,
                    access_level, created_at AS account_created,
                    city, member_since, avatar_key, created_at
             FROM users WHERE id = $1`,
            [userId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        const u = result.rows[0];
        const avatar = resolveAvatar(u.avatar_key);
        
        res.json({
            user: {
                id:           u.id,
                fullName:     u.full_name,
                gender:       u.gender,
                position:     u.position,
                organization: u.organization,
                email:        u.email,
                accessLevel:  u.access_level,
                createdAt:    result.rows[0].created_at,
            },
            profile: {
                city:        u.city,
                memberSince: u.member_since,
                avatarKey:   avatar.key,
                avatarLabel: avatar.label,
                avatarSrc:   avatar.src,
            }
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update user profile
app.put('/api/user/profile', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.user;
        const { fullName, gender, position, organization, city, avatarKey } = req.body;
        
        const updates = [];
        const params = [];
        let p = 1;
        
        if (fullName !== undefined) {
            const nameCheck = await pool.query(
                'SELECT id FROM users WHERE LOWER(full_name) = LOWER($1) AND id != $2',
                [fullName, userId]
            );
            if (nameCheck.rows.length > 0) {
                return res.status(409).json({ error: 'Name already taken' });
            }
            updates.push(`full_name = $${p++}`); params.push(fullName);
        }
        if (gender      !== undefined) { updates.push(`gender = $${p++}`);       params.push(gender); }
        if (position    !== undefined) { updates.push(`position = $${p++}`);     params.push(position); }
        if (organization!== undefined) { updates.push(`organization = $${p++}`); params.push(organization); }
        if (city        !== undefined) { updates.push(`city = $${p++}`);         params.push(city); }
        if (avatarKey   !== undefined) {
            if (!AVATAR_MAP[avatarKey]) {
                return res.status(400).json({ error: 'Invalid avatar key' });
            }
            updates.push(`avatar_key = $${p++}`); params.push(avatarKey);
        }
        
        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }
        
        params.push(userId);
        await pool.query(
            `UPDATE users SET ${updates.join(', ')} WHERE id = $${p}`,
            params
        );
        
        const result = await pool.query(
            `SELECT full_name, gender, position, organization, city, member_since, avatar_key
             FROM users WHERE id = $1`,
            [userId]
        );
        
        const u = result.rows[0];
        const avatar = resolveAvatar(u.avatar_key);
        
        res.json({
            message: 'Profile updated successfully',
            user: {
                fullName:     u.full_name,
                gender:       u.gender,
                position:     u.position,
                organization: u.organization,
                city:         u.city,
                memberSince:  u.member_since,
                avatarKey:    avatar.key,
                avatarLabel:  avatar.label,
                avatarSrc:    avatar.src,
            }
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Change password
app.put('/api/user/change-password', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.user;
        const { currentPassword, newPassword } = req.body;
        
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Current and new password are required' });
        }
        
        if (newPassword.length < 4) {
            return res.status(400).json({ error: 'New password must be at least 6 characters' });
        }
        
        const userResult = await pool.query(
            'SELECT password_hash FROM users WHERE id = $1',
            [userId]
        );
        
        if (userResult.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        const validPassword = await bcrypt.compare(currentPassword, userResult.rows[0].password_hash);
        
        if (!validPassword) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }
        
        const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
        
        await pool.query(
            'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [newHash, userId]
        );
        
        res.json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get available avatars
app.get('/api/user/avatars', authenticateToken, (req, res) => {
    res.json(Object.values(AVATAR_MAP).map(a => ({
        avatar_key:   a.key,
        avatar_label: a.label,
        image_path:   a.src,
    })));
});

// ══════════════════════════════════════════
// CHATBOT ENDPOINTS  (proxied to Python RAG backend)
// ══════════════════════════════════════════

// POST /api/chat — proxy to Python RAG backend
app.post('/api/chat', authenticateToken, async (req, res) => {
    const { message, history = [], conversation_id = null } = req.body;

    if (!message || !message.trim()) {
        return res.status(400).json({ error: 'Message is required' });
    }

    try {
        const fetch = (await import('node-fetch')).default;

        const ragRes = await fetch(`${RAG_BACKEND_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message,
                history,
                conversation_id,
                user_id: req.user.userId,
            }),
        });

        if (!ragRes.ok) {
            const errText = await ragRes.text();
            throw new Error(`RAG backend error ${ragRes.status}: ${errText.substring(0, 200)}`);
        }

        // Stream SSE response straight through to the client
        res.writeHead(200, {
            'Content-Type':      'text/event-stream',
            'Cache-Control':     'no-cache',
            'Connection':        'keep-alive',
            'X-Accel-Buffering': 'no',
        });

        ragRes.body.pipe(res);

        req.on('close', () => ragRes.body.destroy());

    } catch (error) {
        console.error('[Chat Proxy] Error:', error.message);
        if (!res.headersSent) {
            res.status(502).json({ error: `RAG backend unavailable` });
        } else {
            res.write(`data: ${JSON.stringify({ error: error.message, done: true })}\n\n`);
            res.end();
        }
    }
});

// POST /api/chat/multimodal — proxy file upload to Python RAG backend
app.post('/api/chat/multimodal', authenticateToken, upload.single('file'), async (req, res) => {
    const { message = '', history_json = '[]', conversation_id = null } = req.body;
    const file = req.file;

    if (!message && !file) {
        return res.status(400).json({ error: 'Message or file is required' });
    }

    try {
        const fetch    = (await import('node-fetch')).default;
        const FormData = (await import('form-data')).default;

        const form = new FormData();
        form.append('message',         message || '');
        form.append('history_json',    history_json);
        form.append('conversation_id', conversation_id !== null ? String(conversation_id) : '');
        form.append('user_id',         String(req.user.userId));

        if (file) {
            form.append('file', file.buffer, {
                filename:    file.originalname,
                contentType: file.mimetype,
            });
        }

        const ragRes = await fetch(`${RAG_BACKEND_URL}/chat/multimodal`, {
            method:  'POST',
            headers: form.getHeaders(),
            body:    form,
        });

        if (!ragRes.ok) {
            const errText = await ragRes.text();
            throw new Error(`RAG backend error ${ragRes.status}: ${errText.substring(0, 200)}`);
        }

        // Stream SSE response straight through to the client
        res.writeHead(200, {
            'Content-Type':      'text/event-stream',
            'Cache-Control':     'no-cache',
            'Connection':        'keep-alive',
            'X-Accel-Buffering': 'no',
        });

        ragRes.body.pipe(res);

        req.on('close', () => ragRes.body.destroy());

    } catch (error) {
        console.error('[Chat Multimodal Proxy] Error:', error.message);
        if (!res.headersSent) {
            res.status(502).json({ error: `RAG backend unavailable` });
        } else {
            res.write(`data: ${JSON.stringify({ error: error.message, done: true })}\n\n`);
            res.end();
        }
    }
});

// GET /api/chat/conversations — list user's conversations
app.get('/api/chat/conversations', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.user;
        const { limit = 50 } = req.query;
        
        const result = await pool.query(`
            SELECT 
                cc.id, 
                cc.title, 
                cc.created_at, 
                cc.updated_at,
                cc.model_name,
                (SELECT user_message FROM chatbot_messages 
                 WHERE conversation_id = cc.id 
                 ORDER BY id DESC LIMIT 1) AS last_message,
                (SELECT COUNT(*) FROM chatbot_messages 
                 WHERE conversation_id = cc.id) AS message_count
            FROM chatbot_conversations cc
            WHERE cc.user_id = $1
            ORDER BY cc.updated_at DESC
            LIMIT $2
        `, [userId, limit]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('[Chat] Error listing conversations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/chat/conversations/:id/messages — get conversation messages
app.get('/api/chat/conversations/:id/messages', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.user;
        const { id } = req.params;
        
        // Verify ownership
        const conv = await pool.query(
            'SELECT * FROM chatbot_conversations WHERE id = $1 AND user_id = $2',
            [id, userId]
        );
        
        if (conv.rows.length === 0) {
            return res.status(404).json({ error: 'Conversation not found' });
        }
        
        const messages = await pool.query(
            `SELECT id, chat_number, user_message, bot_response, created_at
             FROM chatbot_messages 
             WHERE conversation_id = $1 
             ORDER BY chat_number ASC`,
            [id]
        );
        
        res.json({
            conversation: conv.rows[0],
            messages: messages.rows
        });
    } catch (error) {
        console.error('[Chat] Error fetching messages:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/chat/conversations/:id — delete a conversation
app.delete('/api/chat/conversations/:id', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.user;
        const { id } = req.params;
        
        const result = await pool.query(
            'DELETE FROM chatbot_conversations WHERE id = $1 AND user_id = $2',
            [id, userId]
        );
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Conversation not found' });
        }
        
        res.json({ deleted: parseInt(id) });
    } catch (error) {
        console.error('[Chat] Error deleting conversation:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/chat/conversations — create new conversation
app.post('/api/chat/conversations', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.user;
        const { title = 'New Conversation' } = req.body;
        
        const model = await getActiveModel();
        
        const result = await pool.query(
            `INSERT INTO chatbot_conversations (user_id, user_fullname, model_name, title) 
            VALUES ($1, $2, $3, $4) RETURNING *`,
            [userId, req.user.fullName, model.model_name, title]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('[Chat] Error creating conversation:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/chat/conversations/:id — update conversation (title, system prompt)
app.put('/api/chat/conversations/:id', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.user;
        const { id } = req.params;
        const { title } = req.body;
        
        const updates = [];
        const params = [];
        let paramCount = 1;
        
        if (title !== undefined) {
            updates.push(`title = $${paramCount}`);
            params.push(title);
            paramCount++;
        }
        
        
        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }
        
        params.push(id);
        params.push(userId);
        
        const result = await pool.query(
            `UPDATE chatbot_conversations 
             SET ${updates.join(', ')} 
             WHERE id = $${paramCount} AND user_id = $${paramCount + 1}
             RETURNING *`,
            params
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Conversation not found' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('[Chat] Error updating conversation:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/chat/models — list all models from DB
app.get('/api/chat/models', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, model_name, api_endpoint, description, is_active FROM chatbot_models ORDER BY id'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('[Chat] Error fetching models:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ══════════════════════════════════════════
// GEI ENDPOINTS
// ══════════════════════════════════════════

// ── GET /api/all-data ─────────────────────────────────────────────────────────
app.get('/api/all-data', async (req, res) => {
    try {
        const [countriesResult, historicalResult, groupHistoricalResult, editionsResult] = await Promise.all([
            pool.query(`
                SELECT country, region, income,
                    index_score, economic, human_capital,
                    connectedness, governance, market_potential, detail,
                    latitude, longitude, created_at
                FROM gei_countries
                ORDER BY country
            `),
            pool.query(`
                SELECT c.country, h.year, h.index_score
                FROM gei_historical h
                JOIN gei_countries c ON h.country_id = c.id
                ORDER BY c.country, h.year
            `),
            pool.query(`
                SELECT group_type, group_name, year, avg_score
                FROM gei_group_historical
                ORDER BY group_type, group_name, year
            `),
            pool.query(`
                SELECT c.country, c.region, c.income, e.edition_year,
                    e.index_score, e.economic, e.human_capital, e.connectedness,
                    e.governance, e.market_potential, e.detail
                FROM gei_country_editions e
                JOIN gei_countries c ON c.id = e.country_id
                ORDER BY e.edition_year DESC, c.country
            `),
        ]);
 
        const response = {
            countries:     [],
            historical:    {},
            region_data:   {},
            income_data:   {},
            years: ['2026','2025','2024','2023','2022','2021','2020','2019',
                    '2018','2017','2016','2015','2014','2013','2012','2011'],
            regions:       [],
            incomes:       [],
            country_names: [],
        };
 
        response.countries = countriesResult.rows.map(row => ({
            country:          row.country,
            region:           row.region,
            income:           row.income,
            index_score:      row.index_score,
            economic:         row.economic,
            human_capital:    row.human_capital,
            connectedness:    row.connectedness,
            governance:       row.governance,
            market_potential: row.market_potential,
            detail:           row.detail,
            latitude:         row.latitude,     
            longitude:        row.longitude,     
            created_at:       row.created_at,    
        }));
 
        historicalResult.rows.forEach(row => {
            if (!response.historical[row.country]) response.historical[row.country] = {};
            response.historical[row.country][row.year.toString()] = parseFloat(row.index_score);
        });
 
        groupHistoricalResult.rows.forEach(row => {
            if (row.group_type === 'region') {
                if (!response.region_data[row.group_name]) {
                    response.region_data[row.group_name] = {};
                    response.regions.push(row.group_name);
                }
                response.region_data[row.group_name][row.year.toString()] = parseFloat(row.avg_score);
            } else {
                if (!response.income_data[row.group_name]) {
                    response.income_data[row.group_name] = {};
                    response.incomes.push(row.group_name);
                }
                response.income_data[row.group_name][row.year.toString()] = parseFloat(row.avg_score);
            }
        });
        response.editions = {};
        editionsResult.rows.forEach(r => {
        (response.editions[r.edition_year] ||= []).push({
            country: r.country, region: r.region, income: r.income,
            index_score: r.index_score, economic: r.economic,
            human_capital: r.human_capital, connectedness: r.connectedness,
            governance: r.governance, market_potential: r.market_potential, detail: r.detail,
        });
        });
        response.edition_years = Object.keys(response.editions).sort().reverse(); // ['2026','2025']
 
        response.country_names = response.countries.map(c => c.country);
        res.json(response);
 
    } catch (error) {
        console.error('Error fetching all GEI data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// ── GET /api/countries/filter ─────────────────────────────────────────────────
app.get('/api/countries/filter', async (req, res) => {
    try {
        const { region, income, country } = req.query;
 
        let query = `
            SELECT country, region, income,
                   index_score, economic, human_capital,
                   connectedness, governance, market_potential, detail
            FROM gei_countries
            WHERE 1=1
        `;
        const params = [];
        let i = 1;
 
        if (region)  { query += ` AND region = $${i++}`;  params.push(region); }
        if (income)  { query += ` AND income = $${i++}`;  params.push(income); }
        if (country) { query += ` AND country = $${i++}`; params.push(country); }
 
        query += ' ORDER BY index_score DESC';
 
        const result = await pool.query(query, params);
        res.json({
            countries: result.rows.map(row => ({
                country:          row.country,
                region:           row.region,
                income:           row.income,
                index_score:      row.index_score,
                economic:         row.economic,
                human_capital:    row.human_capital,
                connectedness:    row.connectedness,
                governance:       row.governance,
                market_potential: row.market_potential,
                detail:           row.detail,
            })),
        });
    } catch (error) {
        console.error('Error filtering GEI countries:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// ── GET /api/countries/:name ──────────────────────────────────────────────────
app.get('/api/countries/:name', async (req, res) => {
    try {
        const { name } = req.params;
 
        const [countryResult, historicalResult] = await Promise.all([
            pool.query(`
                SELECT country, region, income,
                       index_score, economic, human_capital,
                       connectedness, governance, market_potential, detail
                FROM gei_countries
                WHERE country = $1
            `, [name]),
            pool.query(`
                SELECT h.year, h.index_score
                FROM gei_historical h
                JOIN gei_countries c ON h.country_id = c.id
                WHERE c.country = $1
                ORDER BY h.year DESC
            `, [name]),
        ]);
 
        if (countryResult.rows.length === 0) {
            return res.status(404).json({ error: 'Country not found' });
        }
 
        const historical = {};
        historicalResult.rows.forEach(row => {
            historical[row.year.toString()] = parseFloat(row.index_score);
        });
 
        res.json({ ...countryResult.rows[0], historical });
 
    } catch (error) {
        console.error('Error fetching GEI country detail:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// ── GET /api/coordinates ──────────────────────────────────────────────────────
app.get('/api/coordinates', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT country, latitude, longitude
            FROM gei_countries
            WHERE latitude IS NOT NULL AND longitude IS NOT NULL
        `);
 
        const coordinates = {};
        result.rows.forEach(row => {
            coordinates[row.country] = [parseFloat(row.latitude), parseFloat(row.longitude)];
        });
 
        res.json(coordinates);
 
    } catch (error) {
        console.error('Error fetching GEI coordinates:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ══════════════════════════════════════════
// SNA ENDPOINTS  (schema v3 — flat, multi-year)
// ══════════════════════════════════════════

// ── Shared helper: resolve which year to query ────────────────────────────────
async function resolveYear(pool, requestedYear) {
    if (requestedYear) return parseInt(requestedYear);
    const result = await pool.query(
        'SELECT MAX(survey_year) AS latest FROM sna_city_stats'
    );
    return result.rows[0]?.latest || null;
}

// ── GET /api/sna/years ────────────────────────────────────────────────────────
app.get('/api/sna/years', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT DISTINCT survey_year FROM sna_city_stats ORDER BY survey_year DESC'
        );
        res.json({ years: result.rows.map(r => r.survey_year) });
    } catch (error) {
        console.error('Error fetching SNA years:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/sna/all-data ─────────────────────────────────────────────────────
app.get('/api/sna/all-data', async (req, res) => {
    try {
        const year = await resolveYear(pool, req.query.year);
        if (!year) return res.status(404).json({ error: 'No SNA data found' });

        const [
            cityStatsResult,
            supportReceivedResult,
            supportNeededResult,
            gapResult,
            providersResult,
            mentorBenefitsResult,
            fundingResult,
            fundingFlowResult,
            entrepreneursResult,
        ] = await Promise.all([
            pool.query(`SELECT * FROM sna_city_stats WHERE survey_year = $1
                ORDER BY CASE city
                    WHEN 'Phnom Penh'  THEN 1
                    WHEN 'Siem Reap'   THEN 2
                    WHEN 'Battambang'  THEN 3
                    ELSE 4
                END`, [year]),
            pool.query(`
                SELECT support_category, city, count
                FROM sna_eso_support_received
                WHERE survey_year = $1
                ORDER BY support_category ASC, city ASC`, [year]),
            pool.query(`
                SELECT support_category, city, count
                FROM sna_eso_support_needed
                WHERE survey_year = $1
                ORDER BY support_category ASC, city ASC`, [year]),
            pool.query(`
                SELECT support_category, city, delivered_count, needed_count
                FROM sna_eso_gap_analysis
                WHERE survey_year = $1
                ORDER BY support_category ASC, city ASC`, [year]),
            pool.query(`
                SELECT eso_name, city, reach_count
                FROM sna_eso_providers
                WHERE survey_year = $1
                ORDER BY eso_name ASC, city ASC`, [year]),
            pool.query(`
                SELECT benefit, city, count
                FROM sna_mentorship_benefits
                WHERE survey_year = $1
                ORDER BY benefit ASC, city ASC`, [year]),
            pool.query(`
                SELECT funding_type, city, count
                FROM sna_external_funding
                WHERE survey_year = $1
                ORDER BY funding_type ASC, city ASC`, [year]),
            pool.query(`
                SELECT funding_type, city, business_count
                FROM sna_external_funding
                WHERE survey_year = $1
                ORDER BY funding_type ASC, city ASC`, [year]),
                        pool.query('SELECT * FROM sna_entrepreneurs WHERE survey_year = $1 ORDER BY id', [year]),
                    ]);

        const cities = [...new Set(cityStatsResult.rows.map(r => r.city))];

        const sna_overall = cityStatsResult.rows.map(stat => ({
            'City':                        stat.city,
            'Latitude':                    stat.latitude,        
            'Longitude':                   stat.longitude,
            'Total Entrepreneurs':         stat.total_entrepreneurs,
            'Rigistered':                  stat.registered,
            'Not Registered':              stat.not_registered,
            'No Answer':                   stat.no_answer,
            'Ideation & Prototype state':  stat.ideation_prototype,
            'Early &Operational Stage':    stat.early_operational,
            'Scaling Stage':               stat.scaling,
            'Innovative venture':          stat.innovative_venture,
            'Livelihood sustaining':       stat.livelihood_sustaining,
            'Social business':             stat.social_business,
            'Traditional business':        stat.traditional_business,
            'Mentorship received':         stat.mentorship_received,
            'Peer Exchange':               stat.peer_exchange,
            'External Funding Received':   stat.external_funding_received,
        }));

        function pivot(rows, labelKey, valueKey) {
            const labels = [...new Set(rows.map(r => r[labelKey]))];
            return labels.map(label => {
                const entry = { [labelKey === 'support_category' ? 'Support'
                              : labelKey === 'eso_name'          ? 'ESOs'
                              : labelKey === 'benefit'           ? 'Benefit'
                              : 'Type of External Funding']: label, Overall: 0 };
                cities.forEach(city => {
                    const row = rows.find(r => r[labelKey] === label && r.city === city);
                    entry[city] = row?.[valueKey] || 0;
                    entry['Overall'] += row?.[valueKey] || 0;
                });
                return entry;
            });
        }

        const support_from_esos   = pivot(supportReceivedResult.rows, 'support_category', 'count');
        const actual_support_need = pivot(supportNeededResult.rows,   'support_category', 'count');
        const eso_providers       = pivot(providersResult.rows,       'eso_name',         'reach_count');
        const mentor_benefits     = pivot(mentorBenefitsResult.rows,  'benefit',          'count');
        const external_funding    = pivot(fundingResult.rows,         'funding_type',     'count');

        const gapLabels = [...new Set(gapResult.rows.map(r => r.support_category))];
        const eso_gap_analysis = gapLabels.map(support => {
            const entry = { Support: support, Overall_E: 0, Overall_A: 0 };
            cities.forEach(city => {
                const row = gapResult.rows.find(r => r.support_category === support && r.city === city);
                entry[`${city}_E`] = row?.delivered_count || 0;
                entry[`${city}_A`] = row?.needed_count    || 0;
                entry['Overall_E'] += row?.delivered_count || 0;
                entry['Overall_A'] += row?.needed_count    || 0;
            });
            return entry;
        });

        const external_funding_flow = fundingFlowResult.rows.map(row => ({
            'Type of External Funding': row.funding_type,
            'City':                     row.city,
            'Business':                 row.business_count,
        }));

        const entrepreneurs = entrepreneursResult.rows.map(e => ({
            id:               e.original_id,
            name:             e.name,
            business:         e.business,
            position:         e.position,
            gender:           e.gender,
            age:              e.age,
            business_type:    e.business_type,
            stage:            e.stage,
            city:             e.city,
            co_founders:      e.co_founders,
            employees:        e.employees,
            sector:           e.sector,
            year_established: e.year_established ? parseFloat(e.year_established) : null,
            registered:       e.registration_status,
            eso_support:      e.eso_support,
            peer_exchange:    e.peer_exchange,
            mentorship:       e.mentorship,
            external_funding: e.external_funding,
        }));

        res.json({
            meta: {
                title:               `Social Network Analysis ${year} — SME Ecosystem Cambodia`,
                source:              `Khmer Enterprise / SNA Database ${year}`,
                survey_year:         year,
                cities,
                total_entrepreneurs: sna_overall.reduce((sum, r) => sum + r['Total Entrepreneurs'], 0),
            },
            sna_overall,
            support_from_esos,
            actual_support_need,
            eso_gap_analysis,
            eso_providers,
            mentor_benefits,
            external_funding,
            external_funding_flow,
            entrepreneurs,
        });

    } catch (error) {
        console.error('Error fetching SNA data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/sna/city-stats ───────────────────────────────────────────────────
app.get('/api/sna/city-stats', async (req, res) => {
    try {
        const year = await resolveYear(pool, req.query.year);
        const result = await pool.query(
            `SELECT * FROM sna_city_stats WHERE survey_year = $1
             ORDER BY CASE city
                 WHEN 'Phnom Penh'  THEN 1
                 WHEN 'Siem Reap'   THEN 2
                 WHEN 'Battambang'  THEN 3
                 ELSE 4
             END`,
            [year]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching city stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/sna/entrepreneurs ────────────────────────────────────────────────
app.get('/api/sna/entrepreneurs', async (req, res) => {
    try {
        const { year: reqYear, city, business_type, sector, gender } = req.query;
        const year = await resolveYear(pool, reqYear);

        let query  = 'SELECT * FROM sna_entrepreneurs WHERE survey_year = $1';
        const params = [year];
        let i = 2;

        if (city)          { query += ` AND city = $${i++}`;          params.push(city); }
        if (business_type) { query += ` AND business_type = $${i++}`; params.push(business_type); }
        if (sector)        { query += ` AND sector = $${i++}`;        params.push(sector); }
        if (gender)        { query += ` AND gender = $${i++}`;        params.push(gender); }

        query += ' ORDER BY id';

        const result = await pool.query(query, params);
        res.json({ survey_year: year, entrepreneurs: result.rows, total: result.rows.length });
    } catch (error) {
        console.error('Error fetching entrepreneurs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/sna/entrepreneurs/:id ───────────────────────────────────────────
app.get('/api/sna/entrepreneurs/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM sna_entrepreneurs WHERE id = $1',
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Entrepreneur not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching entrepreneur:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/sna/eso-providers ────────────────────────────────────────────────
app.get('/api/sna/eso-providers', async (req, res) => {
    try {
        const year = await resolveYear(pool, req.query.year);
        const result = await pool.query(`
            SELECT eso_name, SUM(reach_count) AS total_reach
            FROM sna_eso_providers
            WHERE survey_year = $1
            GROUP BY eso_name
            ORDER BY total_reach DESC
        `, [year]);
        res.json({ survey_year: year, providers: result.rows });
    } catch (error) {
        console.error('Error fetching ESO providers:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/sna/mentorship-benefits ─────────────────────────────────────────
app.get('/api/sna/mentorship-benefits', async (req, res) => {
    try {
        const year = await resolveYear(pool, req.query.year);
        const result = await pool.query(`
            SELECT benefit, SUM(count) AS total_count
            FROM sna_mentorship_benefits
            WHERE survey_year = $1
            GROUP BY benefit
            ORDER BY total_count DESC
        `, [year]);
        res.json({ survey_year: year, benefits: result.rows });
    } catch (error) {
        console.error('Error fetching mentorship benefits:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/sna/support-categories ──────────────────────────────────────────
app.get('/api/sna/support-categories', async (req, res) => {
    try {
        const year = await resolveYear(pool, req.query.year);
        const result = await pool.query(`
            SELECT DISTINCT support_category
            FROM sna_eso_support_received
            WHERE survey_year = $1
            ORDER BY support_category
        `, [year]);
        res.json({ survey_year: year, categories: result.rows.map(r => r.support_category) });
    } catch (error) {
        console.error('Error fetching support categories:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});



// ══════════════════════════════════════════
// CONTENT ITEMS ENDPOINTS
// ══════════════════════════════════════════

// ── GET /api/content ─────────────────────────────────────
app.get('/api/content', async (req, res) => {
    try {
        const { type, category } = req.query;
        let query = 'SELECT * FROM content_items WHERE is_active = true';
        const params = [];
        let i = 1;
        if (type)     { query += ` AND type = $${i++}`;     params.push(type); }
        if (category) { query += ` AND category = $${i++}`; params.push(category); }
        query += ' ORDER BY sort_order ASC, id ASC';
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching content items:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── POST /api/content (admin: create) ────────────────────
app.post('/api/content', authenticateToken, async (req, res) => {
    try {
        const { type, title, subtitle, description, external_url, cover_image,
                badge_label, badge_style, category, publisher, lang, year,
                tags, is_featured, sort_order } = req.body;
        if (!type || !title || !external_url)
            return res.status(400).json({ error: 'type, title, and external_url are required' });
        const result = await pool.query(
            `INSERT INTO content_items
             (type, title, subtitle, description, external_url, cover_image,
              badge_label, badge_style, category, publisher, lang, year,
              tags, is_featured, sort_order)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
             RETURNING *`,
            [type, title, subtitle, description, external_url, cover_image,
             badge_label, badge_style, category, publisher, lang, year,
             tags, is_featured ?? false, sort_order ?? 0]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating content item:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── PUT /api/content/:id (admin: update) ─────────────────
app.put('/api/content/:id', authenticateToken, async (req, res) => {
    try {
        const { title, subtitle, description, external_url, cover_image,
                badge_label, badge_style, category, publisher, lang, year,
                tags, is_featured, sort_order, is_active } = req.body;
        const result = await pool.query(
            `UPDATE content_items SET
             title=$1, subtitle=$2, description=$3, external_url=$4, cover_image=$5,
             badge_label=$6, badge_style=$7, category=$8, publisher=$9, lang=$10,
             year=$11, tags=$12, is_featured=$13, sort_order=$14, is_active=$15,
             updated_at=NOW()
             WHERE id=$16 RETURNING *`,
            [title, subtitle, description, external_url, cover_image,
             badge_label, badge_style, category, publisher, lang, year,
             tags, is_featured, sort_order, is_active, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating content item:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── DELETE /api/content/:id (admin: soft delete) ─────────
app.delete('/api/content/:id', authenticateToken, async (req, res) => {
    try {
        await pool.query(
            'UPDATE content_items SET is_active=false, updated_at=NOW() WHERE id=$1',
            [req.params.id]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting content item:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── POST /api/admin/upload (admin: cover image upload) ───
app.post('/api/admin/upload', authenticateToken, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
        const ext     = path.extname(req.file.originalname).toLowerCase();
        const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
        if (!allowed.includes(ext)) return res.status(400).json({ error: 'Images only (jpg, png, webp)' });
        const filename  = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
        const uploadDir = path.join(__dirname, '..', 'uploads', 'covers');
        await fs.mkdir(uploadDir, { recursive: true });
        await fs.writeFile(path.join(uploadDir, filename), req.file.buffer);
        res.json({ path: `uploads/covers/${filename}` });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Upload failed' });
    }
});



// ══════════════════════════════════════════
// ADMIN MIDDLEWARE — require access_level = 'admin'
// ══════════════════════════════════════════
 
const requireAdmin = async (req, res, next) => {
    // Must already have passed authenticateToken
    try {
        const result = await pool.query(
            'SELECT access_level FROM users WHERE id = $1',
            [req.user.userId]
        );
        if (result.rows.length === 0 || result.rows[0].access_level !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }
        next();
    } catch (error) {
        console.error('Admin middleware error:', error);
        return res.status(500).json({ error: 'Authorization error' });
    }
};
 
// ══════════════════════════════════════════
// ADMIN — USER MANAGEMENT
// ══════════════════════════════════════════
 
// GET /api/admin/users — list all users (admin only)
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 1000;
        const result = await pool.query(
            `SELECT id, full_name, email, gender, position, organization,
                    access_level, is_active, created_at, avatar_key
             FROM users
             ORDER BY created_at DESC
             LIMIT $1`,
            [limit]
        );
        res.json({
            users: result.rows,
            total: result.rows.length,
        });
    } catch (error) {
        console.error('Admin get users error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// PUT /api/admin/users/:id — update any user (admin)
app.put('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { fullName, gender, position, organization, accessLevel, isActive, newPassword } = req.body;
 
        const updates = [];
        const params  = [];
        let p = 1;
 
        if (fullName     !== undefined) { updates.push(`full_name = $${p++}`);     params.push(fullName); }
        if (gender       !== undefined) { updates.push(`gender = $${p++}`);        params.push(gender); }
        if (position     !== undefined) { updates.push(`position = $${p++}`);      params.push(position); }
        if (organization !== undefined) { updates.push(`organization = $${p++}`);  params.push(organization); }
        if (accessLevel  !== undefined) { updates.push(`access_level = $${p++}`);  params.push(accessLevel); }
        if (isActive     !== undefined) { updates.push(`is_active = $${p++}`);     params.push(isActive); }
 
        if (newPassword) {
            const hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
            updates.push(`password_hash = $${p++}`);
            params.push(hash);
        }
 
        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }
 
        updates.push(`updated_at = NOW()`);
        params.push(id);
 
        const result = await pool.query(
            `UPDATE users SET ${updates.join(', ')} WHERE id = $${p} RETURNING id, full_name, access_level, is_active`,
            params
        );
 
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
 
        res.json({ message: 'User updated', user: result.rows[0] });
    } catch (error) {
        console.error('Admin update user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// DELETE /api/admin/users/:id — permanently delete a user (admin)
app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        // Prevent self-deletion
        if (parseInt(id) === req.user.userId) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }
        // Cascade: delete sessions, conversations, messages, then user
        await pool.query('DELETE FROM login_sessions WHERE user_id = $1', [id]);
        await pool.query(
            `DELETE FROM chatbot_messages WHERE conversation_id IN
             (SELECT id FROM chatbot_conversations WHERE user_id = $1)`, [id]
        );
        await pool.query('DELETE FROM chatbot_conversations WHERE user_id = $1', [id]);
        await pool.query('DELETE FROM users WHERE id = $1', [id]);
        res.json({ message: 'User deleted', deletedId: parseInt(id) });
    } catch (error) {
        console.error('Admin delete user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// POST /api/admin/users/deactivate-all — bulk disable non-admin users
app.post('/api/admin/users/deactivate-all', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE users SET is_active = false, updated_at = NOW()
             WHERE access_level != 'admin' AND is_active = true
             RETURNING id`
        );
        res.json({ message: 'Users deactivated', count: result.rowCount });
    } catch (error) {
        console.error('Admin deactivate-all error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// ══════════════════════════════════════════
// ADMIN — CHATBOT MANAGEMENT
// ══════════════════════════════════════════
 
// GET /api/admin/conversations — all conversations across all users (admin)
app.get('/api/admin/conversations', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { limit = 200 } = req.query;
        const [convsResult, statsResult] = await Promise.all([
            pool.query(`
                SELECT
                    cc.id,
                    cc.title,
                    cc.model_name,
                    cc.created_at,
                    cc.updated_at,
                    u.full_name AS user_fullname,
                    u.id        AS user_id,
                    (SELECT COUNT(*) FROM chatbot_messages WHERE conversation_id = cc.id) AS message_count
                FROM chatbot_conversations cc
                LEFT JOIN users u ON cc.user_id = u.id
                ORDER BY cc.updated_at DESC
                LIMIT $1
            `, [limit]),
            pool.query(`
                SELECT
                    (SELECT COUNT(*) FROM chatbot_conversations)::int          AS total_conversations,
                    (SELECT COUNT(*) FROM chatbot_messages)::int               AS total_messages,
                    (SELECT COUNT(DISTINCT user_id) FROM chatbot_conversations)::int AS unique_users
            `),
        ]);
        res.json({
            conversations: convsResult.rows,
            ...statsResult.rows[0],
        });
    } catch (error) {
        console.error('Admin conversations error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// GET /api/admin/conversations/stats — quick stats only
app.get('/api/admin/conversations/stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM chatbot_conversations)::int               AS total_conversations,
                (SELECT COUNT(*) FROM chatbot_messages)::int                    AS total_messages,
                (SELECT COUNT(DISTINCT user_id) FROM chatbot_conversations)::int AS unique_users
        `);
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Admin conversation stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// GET /api/admin/conversations/:id/messages — view any conversation (admin)
app.get('/api/admin/conversations/:id/messages', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const [conv, messages] = await Promise.all([
            pool.query(
                `SELECT cc.*, u.full_name AS user_fullname
                 FROM chatbot_conversations cc
                 LEFT JOIN users u ON cc.user_id = u.id
                 WHERE cc.id = $1`, [id]
            ),
            pool.query(
                `SELECT id, chat_number, user_message, bot_response, created_at
                 FROM chatbot_messages WHERE conversation_id = $1
                 ORDER BY chat_number ASC`, [id]
            ),
        ]);
        if (conv.rows.length === 0) return res.status(404).json({ error: 'Conversation not found' });
        res.json({ conversation: conv.rows[0], messages: messages.rows });
    } catch (error) {
        console.error('Admin get conversation messages error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// DELETE /api/admin/conversations/:id — admin delete any conversation
app.delete('/api/admin/conversations/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM chatbot_messages WHERE conversation_id = $1', [id]);
        const result = await pool.query('DELETE FROM chatbot_conversations WHERE id = $1', [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'Conversation not found' });
        res.json({ deleted: parseInt(id) });
    } catch (error) {
        console.error('Admin delete conversation error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// PUT /api/admin/chatbot/model — switch active chatbot model
app.put('/api/admin/chatbot/model', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { modelId } = req.body;
        if (!modelId) return res.status(400).json({ error: 'modelId is required' });
        // Deactivate all, then activate the target
        await pool.query('UPDATE chatbot_models SET is_active = false');
        const result = await pool.query(
            'UPDATE chatbot_models SET is_active = true WHERE id = $1 RETURNING *',
            [modelId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Model not found' });
        res.json({ message: 'Active model updated', model: result.rows[0] });
    } catch (error) {
        console.error('Admin set model error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
 
// ══════════════════════════════════════════
// ADMIN — IMAGE LIBRARY
// ══════════════════════════════════════════
 
// GET /api/admin/images — list all uploaded cover images
app.get('/api/admin/images', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const uploadsDir = path.join(__dirname, '..', 'uploads', 'covers');
        let files = [];
        try {
            const entries = await fs.readdir(uploadsDir);
            files = entries
                .filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f))
                .map(f => `uploads/covers/${f}`);
        } catch {
            // directory doesn't exist yet — return empty
        }
        res.json(files);
    } catch (error) {
        console.error('Admin list images error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});


// DELETE /api/admin/images/:filename - delete an uploaded image
app.delete('/api/admin/images/:filename', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { filename } = req.params;
    
    // Security: prevent directory traversal
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    
    const uploadDir = path.join(__dirname, '..', 'uploads', 'covers');
    const filePath = path.join(uploadDir, filename);
    
    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Delete the file
    await fs.unlink(filePath);
    
    res.json({ message: 'Image deleted', filename });
  } catch (error) {
    console.error('Delete image error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

async function getLatestEditionYear(db = pool) {
    const r = await db.query('SELECT MAX(edition_year) AS y FROM gei_country_editions');
    return r.rows[0].y;
}

async function upsertEdition(db, countryId, year, r) {
    await db.query(`
        INSERT INTO gei_country_editions
          (country_id, edition_year, index_score, economic, human_capital,
           connectedness, governance, market_potential, detail)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
        ON CONFLICT (country_id, edition_year) DO UPDATE SET
          index_score=EXCLUDED.index_score, economic=EXCLUDED.economic,
          human_capital=EXCLUDED.human_capital, connectedness=EXCLUDED.connectedness,
          governance=EXCLUDED.governance, market_potential=EXCLUDED.market_potential,
          detail=COALESCE(EXCLUDED.detail, gei_country_editions.detail)`,
        [countryId, year, r.index_score, r.economic, r.human_capital,
         r.connectedness, r.governance, r.market_potential, r.detail]);
}

function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i+1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

// ══════════════════════════════════════════
// ADMIN — GEI DATA MANAGEMENT
// ══════════════════════════════════════════

// GET /api/admin/gei/historical — all rows from gei_historical (with country name joined)
app.get('/api/admin/gei/historical', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT h.id, c.country, h.year, h.index_score, h.created_at
            FROM gei_historical h
            JOIN gei_countries c ON h.country_id = c.id
            ORDER BY h.year DESC, c.country ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin GEI historical error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/gei/group-historical — all rows from gei_group_historical
app.get('/api/admin/gei/group-historical', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, group_type, group_name, year, avg_score, created_at
            FROM gei_group_historical
            ORDER BY year DESC, group_type ASC, group_name ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin GEI group historical error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/gei/countries/:country — edit a GEI country row
app.put('/api/admin/gei/countries/:country', authenticateToken, requireAdmin, async (req, res) => {
    const client = await pool.connect();
    try {
        const { country } = req.params;
        const { edition_year, region, income, index_score, economic, human_capital,
                connectedness, governance, market_potential, latitude, longitude, detail } = req.body;

        await client.query('BEGIN');
        const latest = await getLatestEditionYear(client);
        const year = parseInt(edition_year) || latest;

        // Latest (or newer) edition → update gei_countries fully.
        // Older edition → only touch static info, never overwrite current scores.
        const result = year >= latest
            ? await client.query(`
                UPDATE gei_countries SET
                    region=$1, income=$2, index_score=$3, economic=$4, human_capital=$5,
                    connectedness=$6, governance=$7, market_potential=$8,
                    latitude=$9, longitude=$10, detail=$11, updated_at=NOW()
                WHERE country=$12 RETURNING id, country, index_score`,
                [region, income, index_score, economic, human_capital,
                 connectedness, governance, market_potential, latitude, longitude, detail, country])
            : await client.query(`
                UPDATE gei_countries SET region=$1, income=$2, latitude=$3, longitude=$4, updated_at=NOW()
                WHERE country=$5 RETURNING id, country, index_score`,
                [region, income, latitude, longitude, country]);

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Country not found' });
        }

        await upsertEdition(client, result.rows[0].id, year,
            { index_score, economic, human_capital, connectedness, governance, market_potential, detail });

        await client.query('COMMIT');
        res.json({ message: 'Updated', edition_year: year, row: result.rows[0] });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Admin GEI country update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        client.release();
    }
});

// ══════════════════════════════════════════
// ADMIN — SNA DATA MANAGEMENT
// ══════════════════════════════════════════

// GET /api/admin/sna/entrepreneurs — all entrepreneurs across all years
app.get('/api/admin/sna/entrepreneurs', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, survey_year, name, business, position, gender, age,
                business_type, stage, city, sector, registration_status,
                co_founders, employees, year_established,
                eso_support, peer_exchange, mentorship, external_funding,
                created_at, updated_at
            FROM sna_entrepreneurs
            ORDER BY survey_year DESC, id ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin SNA entrepreneurs error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/sna/entrepreneurs/:id — edit a single entrepreneur row
app.put('/api/admin/sna/entrepreneurs/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, business, position, gender, city, sector,
                stage, survey_year, registration_status } = req.body;

        const result = await pool.query(`
            UPDATE sna_entrepreneurs SET
                name                = $1,
                business            = $2,
                position            = $3,
                gender              = $4,
                age                 = $5,
                business_type       = $6,
                stage               = $7,
                city                = $8,
                sector              = $9,
                co_founders         = $10,
                employees           = $11,
                year_established    = $12,
                registration_status = $13,
                eso_support         = $14,
                peer_exchange       = $15,
                mentorship          = $16,
                external_funding    = $17,
                survey_year         = $18,
                updated_at          = NOW()
            WHERE id = $19
            RETURNING id, name, city, survey_year
        `, [
            req.body.name, req.body.business, req.body.position, req.body.gender,
            req.body.age, req.body.business_type, req.body.stage, req.body.city,
            req.body.sector, req.body.co_founders, req.body.employees,
            req.body.year_established, req.body.registration_status,
            req.body.eso_support, req.body.peer_exchange, req.body.mentorship,
            req.body.external_funding, req.body.survey_year, id
        ]);

        if (result.rows.length === 0) return res.status(404).json({ error: 'Entrepreneur not found' });
        res.json({ message: 'Updated', row: result.rows[0] });
    } catch (error) {
        console.error('Admin SNA entrepreneur update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/sna/city-stats/:id
app.put('/api/admin/sna/city-stats/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const b = req.body;
        const result = await pool.query(`
            UPDATE sna_city_stats SET
                survey_year = $1, 
                city = $2, 
                latitude = $3,
                longitude = $4,
                total_entrepreneurs = $5,
                registered = $6, 
                not_registered = $7, 
                no_answer = $8,
                ideation_prototype = $9, 
                early_operational = $10, 
                scaling = $11,
                innovative_venture = $12, 
                livelihood_sustaining = $13,
                social_business = $14, 
                traditional_business = $15,
                mentorship_received = $16, 
                peer_exchange = $17,
                external_funding_received = $18
            WHERE id = $19 RETURNING id, city, survey_year
        `, [
            b.survey_year, 
            b.city, 
            b.latitude || null,
            b.longitude || null,
            b.total_entrepreneurs, 
            b.registered,
            b.not_registered, 
            b.no_answer, 
            b.ideation_prototype, 
            b.early_operational,
            b.scaling, 
            b.innovative_venture, 
            b.livelihood_sustaining, 
            b.social_business,
            b.traditional_business, 
            b.mentorship_received, 
            b.peer_exchange,
            b.external_funding_received, 
            req.params.id
        ]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated', row: result.rows[0] });
    } catch (error) {
        console.error('Admin SNA city stats update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/sna/eso-received/:id
app.put('/api/admin/sna/eso-received/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { survey_year, city, support_category, count } = req.body;
        const result = await pool.query(`
            UPDATE sna_eso_support_received SET
                survey_year = $1, city = $2, support_category = $3, count = $4
            WHERE id = $5 RETURNING id
        `, [survey_year, city, support_category, count, req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated' });
    } catch (error) {
        console.error('Admin SNA eso-received update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/sna/eso-needed/:id
app.put('/api/admin/sna/eso-needed/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { survey_year, city, support_category, count } = req.body;
        const result = await pool.query(`
            UPDATE sna_eso_support_needed SET
                survey_year = $1, city = $2, support_category = $3, count = $4
            WHERE id = $5 RETURNING id
        `, [survey_year, city, support_category, count, req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated' });
    } catch (error) {
        console.error('Admin SNA eso-needed update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/sna/gap-analysis/:id
app.put('/api/admin/sna/gap-analysis/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { survey_year, city, support_category, delivered_count, needed_count } = req.body;
        const result = await pool.query(`
            UPDATE sna_eso_gap_analysis SET
                survey_year = $1, city = $2, support_category = $3,
                delivered_count = $4, needed_count = $5
            WHERE id = $6 RETURNING id
        `, [survey_year, city, support_category, delivered_count, needed_count, req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated' });
    } catch (error) {
        console.error('Admin SNA gap-analysis update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/sna/providers/:id
app.put('/api/admin/sna/providers/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { survey_year, city, eso_name, reach_count } = req.body;
        const result = await pool.query(`
            UPDATE sna_eso_providers SET
                survey_year = $1, city = $2, eso_name = $3, reach_count = $4
            WHERE id = $5 RETURNING id
        `, [survey_year, city, eso_name, reach_count, req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated' });
    } catch (error) {
        console.error('Admin SNA providers update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/sna/mentorship/:id
app.put('/api/admin/sna/mentorship/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { survey_year, city, benefit, count } = req.body;
        const result = await pool.query(`
            UPDATE sna_mentorship_benefits SET
                survey_year = $1, city = $2, benefit = $3, count = $4
            WHERE id = $5 RETURNING id
        `, [survey_year, city, benefit, count, req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated' });
    } catch (error) {
        console.error('Admin SNA mentorship update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/sna/funding/:id
app.put('/api/admin/sna/funding/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { survey_year, city, funding_type, count, business_count } = req.body;
        const result = await pool.query(`
            UPDATE sna_external_funding SET
                survey_year = $1, city = $2, funding_type = $3,
                count = $4, business_count = $5
            WHERE id = $6 RETURNING id
        `, [survey_year, city, funding_type, count, business_count, req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated' });
    } catch (error) {
        console.error('Admin SNA funding update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});


// PUT /api/admin/gei/historical/:id
app.put('/api/admin/gei/historical/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { year, index_score } = req.body;
        const result = await pool.query(
            `UPDATE gei_historical SET year = $1, index_score = $2 WHERE id = $3 RETURNING id`,
            [year, index_score, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated' });
    } catch (error) {
        console.error('Admin GEI historical update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/gei/group-historical/:id
app.put('/api/admin/gei/group-historical/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { group_type, group_name, year, avg_score } = req.body;
        const result = await pool.query(
            `UPDATE gei_group_historical SET group_type = $1, group_name = $2, year = $3, avg_score = $4 WHERE id = $5 RETURNING id`,
            [group_type, group_name, year, avg_score, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Row not found' });
        res.json({ message: 'Updated' });
    } catch (error) {
        console.error('Admin GEI group historical update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/sna/city-stats — all city stats across all years
app.get('/api/admin/sna/city-stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM sna_city_stats
            ORDER BY survey_year DESC,
                CASE city
                    WHEN 'Phnom Penh'  THEN 1
                    WHEN 'Siem Reap'   THEN 2
                    WHEN 'Battambang'  THEN 3
                    ELSE 4
                END
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin SNA city stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/sna/eso-received
app.get('/api/admin/sna/eso-received', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM sna_eso_support_received
            ORDER BY survey_year DESC, city ASC, support_category ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin SNA ESO received error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/sna/eso-needed
app.get('/api/admin/sna/eso-needed', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM sna_eso_support_needed
            ORDER BY survey_year DESC, city ASC, support_category ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin SNA ESO needed error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/sna/gap-analysis
app.get('/api/admin/sna/gap-analysis', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM sna_eso_gap_analysis
            ORDER BY survey_year DESC, city ASC, support_category ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin SNA gap analysis error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/sna/providers
app.get('/api/admin/sna/providers', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM sna_eso_providers
            ORDER BY survey_year DESC, city ASC, eso_name ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin SNA providers error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/sna/mentorship
app.get('/api/admin/sna/mentorship', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM sna_mentorship_benefits
            ORDER BY survey_year DESC, city ASC, benefit ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin SNA mentorship error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/sna/funding
app.get('/api/admin/sna/funding', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM sna_external_funding
            ORDER BY survey_year DESC, city ASC, funding_type ASC
        `);
        res.json({ data: result.rows });
    } catch (error) {
        console.error('Admin SNA funding error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

 
// ══════════════════════════════════════════
// ADMIN — CSV DATA UPLOAD
// ══════════════════════════════════════════
 
// POST /api/admin/upload-csv — upload GEI or SNA data as CSV
// NOTE: Full CSV parsing/import logic requires csv-parse or papaparse on the server.
// This endpoint saves the file and returns instructions; you can extend it to parse.
app.post('/api/admin/upload-csv', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
 
        const type = req.body.type; // 'gei' or 'sna'
        const year = req.body.year;
        const ext  = path.extname(req.file.originalname).toLowerCase();
 
        if (ext !== '.csv') return res.status(400).json({ error: 'Only CSV files accepted' });
 
        // Save file to uploads/csv/
        const csvDir = path.join(__dirname, '..', 'uploads', 'csv');
        await fs.mkdir(csvDir, { recursive: true });
        const filename = `${type}_${year || Date.now()}_${Date.now()}.csv`;
        const filePath = path.join(csvDir, filename);
        await fs.writeFile(filePath, req.file.buffer);
 
        // Parse CSV rows (simple split — install csv-parse for production)
        const text  = req.file.buffer.toString('utf-8');
        const lines = text.trim().split('\n').filter(Boolean);
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const rows = lines.slice(1).map(line => {
            const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
            const obj = {};
            headers.forEach((h, i) => obj[h] = cols[i]);
            return obj;
        });
 
        let inserted = 0;
 
        if (type === 'gei') {
            for (const row of rows) {
                try {
                    await pool.query(
                        `INSERT INTO gei_countries
                         (country, region, income, index_score, economic, human_capital,
                          connectedness, governance, market_potential)
                         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
                         ON CONFLICT (country) DO UPDATE SET
                           region=EXCLUDED.region, income=EXCLUDED.income,
                           index_score=EXCLUDED.index_score, economic=EXCLUDED.economic,
                           human_capital=EXCLUDED.human_capital,
                           connectedness=EXCLUDED.connectedness,
                           governance=EXCLUDED.governance,
                           market_potential=EXCLUDED.market_potential`,
                        [
                            row.country, row.region, row.income,
                            parseFloat(row.index_score || row.index || 0),
                            parseFloat(row.economic || 0),
                            parseFloat(row.human_capital || 0),
                            parseFloat(row.connectedness || 0),
                            parseFloat(row.governance || 0),
                            parseFloat(row.market_potential || 0),
                        ]
                    );
                    inserted++;
                } catch (rowErr) {
                    console.warn(`[CSV] Skip GEI row (${row.country}):`, rowErr.message);
                }
            }
        } else if (type === 'sna') {
            const surveyYear = parseInt(year) || new Date().getFullYear();
            for (const row of rows) {
                try {
                    await pool.query(
                        `INSERT INTO sna_entrepreneurs
                         (name, business, position, gender, age, business_type, stage,
                          city, sector, survey_year, registration_status,
                          eso_support, peer_exchange, mentorship, external_funding)
                         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
                        [
                            row.name, row.business, row.position, row.gender,
                            row.age ? parseInt(row.age) : null,
                            row.business_type, row.stage, row.city, row.sector,
                            surveyYear, row.registration_status || row.registered,
                            row.eso_support, row.peer_exchange,
                            row.mentorship, row.external_funding,
                        ]
                    );
                    inserted++;
                } catch (rowErr) {
                    console.warn(`[CSV] Skip SNA row (${row.name}):`, rowErr.message);
                }
            }
        }
 
        res.json({
            message:  `CSV processed — ${inserted} of ${rows.length} rows inserted/updated`,
            type,
            filename,
            total:    rows.length,
            inserted,
        });
    } catch (error) {
        console.error('CSV upload error:', error);
        res.status(500).json({ error: 'CSV upload failed: ' + error.message });
    }
});




// POST /api/admin/upload-csv-table — flexible CSV upload for any table
app.post('/api/admin/upload-csv-table', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    
    const tableType = req.body.type;
    const parsed  = parseCSV(req.file.buffer.toString('utf-8'));
    const headers = parsed[0].map(h => h.trim());
    const rows = parsed.slice(1).map(cols => {
      const obj = {};
      headers.forEach((h, i) => obj[h] = (cols[i] ?? '').trim());
      return obj;
    });

    let inserted = 0;
    let query = '';
    let values = [];

    // GEI Tables
    if (tableType === 'gei_countries') {
    const latest = await getLatestEditionYear();
    const year = parseInt(req.body.year) || latest;
    const n = v => Math.round(parseFloat(v)) || 0;   // columns are INTEGER

    for (const row of rows) {
        const s = { index_score: n(row.index_score), economic: n(row.economic),
                    human_capital: n(row.human_capital), connectedness: n(row.connectedness),
                    governance: n(row.governance), market_potential: n(row.market_potential),
                    detail: row.detail || null };
        let countryId;

        if (year >= latest) {
        const r = await pool.query(`
            INSERT INTO gei_countries (country, region, income, index_score, economic,
            human_capital, connectedness, governance, market_potential, detail)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
            ON CONFLICT (country) DO UPDATE SET
            region=EXCLUDED.region, income=EXCLUDED.income, index_score=EXCLUDED.index_score,
            economic=EXCLUDED.economic, human_capital=EXCLUDED.human_capital,
            connectedness=EXCLUDED.connectedness, governance=EXCLUDED.governance,
            market_potential=EXCLUDED.market_potential, detail=COALESCE(EXCLUDED.detail, gei_countries.detail),
            updated_at=NOW()
            RETURNING id`,
            [row.country, row.region, row.income, s.index_score, s.economic, s.human_capital,
            s.connectedness, s.governance, s.market_potential, s.detail]);
        countryId = r.rows[0].id;
        } else {
        const r = await pool.query('SELECT id FROM gei_countries WHERE country = $1', [row.country]);
        if (!r.rows.length) continue;        // older edition can't create new countries
        countryId = r.rows[0].id;
        }

        await upsertEdition(pool, countryId, year, s);
        inserted++;
    }
    }
    else if (tableType === 'gei_historical') {
      for (const row of rows) {
        const countryResult = await pool.query('SELECT id FROM gei_countries WHERE country = $1', [row.country]);
        if (countryResult.rows.length === 0) continue;
        await pool.query(`
          INSERT INTO gei_historical (country_id, year, index_score)
          VALUES ($1,$2,$3)
          ON CONFLICT (country_id, year) DO UPDATE SET index_score = EXCLUDED.index_score
        `, [countryResult.rows[0].id, parseInt(row.year), parseFloat(row.index_score) || 0]);
        inserted++;
      }
    }
    else if (tableType === 'gei_group_historical') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO gei_group_historical (group_type, group_name, year, avg_score)
          VALUES ($1,$2,$3,$4)
          ON CONFLICT (group_type, group_name, year) DO UPDATE SET avg_score = EXCLUDED.avg_score
        `, [row.group_type, row.group_name, parseInt(row.year), parseFloat(row.avg_score) || 0]);
        inserted++;
      }
    }
    // SNA Tables
    else if (tableType === 'sna_entrepreneurs') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO sna_entrepreneurs (name, business, position, gender, age, business_type, stage, city, sector, registration_status, eso_support, peer_exchange, mentorship, external_funding, survey_year)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        `, [row.name, row.business, row.position, row.gender, row.age ? parseInt(row.age) : null,
            row.business_type, row.stage, row.city, row.sector, row.registration_status,
            row.eso_support, row.peer_exchange, row.mentorship, row.external_funding,
            parseInt(row.survey_year) || 2024]);
        inserted++;
      }
    }
    else if (tableType === 'sna_city_stats') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO sna_city_stats (survey_year, city, total_entrepreneurs, registered, not_registered, no_answer, ideation_prototype, early_operational, scaling, innovative_venture, livelihood_sustaining, social_business, traditional_business, mentorship_received, peer_exchange, external_funding_received)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
          ON CONFLICT (survey_year, city) DO UPDATE SET
            total_entrepreneurs=EXCLUDED.total_entrepreneurs, registered=EXCLUDED.registered,
            not_registered=EXCLUDED.not_registered, mentorship_received=EXCLUDED.mentorship_received,
            peer_exchange=EXCLUDED.peer_exchange, external_funding_received=EXCLUDED.external_funding_received
        `, [parseInt(row.survey_year), row.city, parseInt(row.total_entrepreneurs) || 0,
            parseInt(row.registered) || 0, parseInt(row.not_registered) || 0,
            parseInt(row.no_answer) || 0, parseInt(row.ideation_prototype) || 0,
            parseInt(row.early_operational) || 0, parseInt(row.scaling) || 0,
            parseInt(row.innovative_venture) || 0, parseInt(row.livelihood_sustaining) || 0,
            parseInt(row.social_business) || 0, parseInt(row.traditional_business) || 0,
            parseInt(row.mentorship_received) || 0, parseInt(row.peer_exchange) || 0,
            parseInt(row.external_funding_received) || 0]);
        inserted++;
      }
    }
    else if (tableType === 'sna_eso_support_received') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO sna_eso_support_received (survey_year, city, support_category, count)
          VALUES ($1,$2,$3,$4)
          ON CONFLICT (survey_year, city, support_category) DO UPDATE SET count = EXCLUDED.count
        `, [parseInt(row.survey_year), row.city, row.support_category, parseInt(row.count) || 0]);
        inserted++;
      }
    }
    else if (tableType === 'sna_eso_support_needed') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO sna_eso_support_needed (survey_year, city, support_category, count)
          VALUES ($1,$2,$3,$4)
          ON CONFLICT (survey_year, city, support_category) DO UPDATE SET count = EXCLUDED.count
        `, [parseInt(row.survey_year), row.city, row.support_category, parseInt(row.count) || 0]);
        inserted++;
      }
    }
    else if (tableType === 'sna_eso_gap_analysis') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO sna_eso_gap_analysis (survey_year, city, support_category, delivered_count, needed_count)
          VALUES ($1,$2,$3,$4,$5)
          ON CONFLICT (survey_year, city, support_category) DO UPDATE SET
            delivered_count = EXCLUDED.delivered_count, needed_count = EXCLUDED.needed_count
        `, [parseInt(row.survey_year), row.city, row.support_category,
            parseInt(row.delivered_count) || 0, parseInt(row.needed_count) || 0]);
        inserted++;
      }
    }
    else if (tableType === 'sna_eso_providers') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO sna_eso_providers (survey_year, city, eso_name, reach_count)
          VALUES ($1,$2,$3,$4)
          ON CONFLICT (survey_year, city, eso_name) DO UPDATE SET reach_count = EXCLUDED.reach_count
        `, [parseInt(row.survey_year), row.city, row.eso_name, parseInt(row.reach_count) || 0]);
        inserted++;
      }
    }
    else if (tableType === 'sna_mentorship_benefits') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO sna_mentorship_benefits (survey_year, city, benefit, count)
          VALUES ($1,$2,$3,$4)
          ON CONFLICT (survey_year, city, benefit) DO UPDATE SET count = EXCLUDED.count
        `, [parseInt(row.survey_year), row.city, row.benefit, parseInt(row.count) || 0]);
        inserted++;
      }
    }
    else if (tableType === 'sna_external_funding') {
      for (const row of rows) {
        await pool.query(`
          INSERT INTO sna_external_funding (survey_year, city, funding_type, count, business_count)
          VALUES ($1,$2,$3,$4,$5)
          ON CONFLICT (survey_year, city, funding_type) DO UPDATE SET
            count = EXCLUDED.count, business_count = EXCLUDED.business_count
        `, [parseInt(row.survey_year), row.city, row.funding_type,
            parseInt(row.count) || 0, parseInt(row.business_count) || 0]);
        inserted++;
      }
    }

    res.json({ message: `Uploaded ${inserted} rows`, inserted, table: tableType });
  } catch (error) {
    console.error('CSV upload error:', error);
    res.status(500).json({ error: 'CSV upload failed: ' + error.message });
  }
});

// DELETE endpoints for SNA tables
app.delete('/api/admin/sna/entrepreneurs/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM sna_entrepreneurs WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete entrepreneur error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/sna/city-stats/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM sna_city_stats WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete city stat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/sna/eso-received/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM sna_eso_support_received WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete ESO received error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/sna/eso-needed/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM sna_eso_support_needed WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete ESO needed error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/sna/gap-analysis/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM sna_eso_gap_analysis WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete gap analysis error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/sna/providers/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM sna_eso_providers WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete provider error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/sna/mentorship/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM sna_mentorship_benefits WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete mentorship error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/sna/funding/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM sna_external_funding WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete funding error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});




// DELETE endpoints for GEI tables
app.delete('/api/admin/gei/countries/:country', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { country } = req.params;
    
    // First check if country exists
    const checkResult = await pool.query('SELECT id FROM gei_countries WHERE country = $1', [country]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Country not found' });
    }
    
    const countryId = checkResult.rows[0].id;
    
    // Delete related historical records first (foreign key constraint)
    await pool.query('DELETE FROM gei_historical WHERE country_id = $1', [countryId]);
    
    // Then delete the country
    await pool.query('DELETE FROM gei_countries WHERE id = $1', [countryId]);
    
    res.json({ message: 'Country deleted', country });
  } catch (error) {
    console.error('Delete GEI country error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/gei/historical/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM gei_historical WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Historical record not found' });
    }
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete GEI historical error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/admin/gei/group-historical/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM gei_group_historical WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Group historical record not found' });
    }
    res.json({ deleted: parseInt(req.params.id) });
  } catch (error) {
    console.error('Delete GEI group historical error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});





// ══════════════════════════════════════════
// ECOSYSTEM TRACK ENDPOINTS
// ══════════════════════════════════════════

// ── GET /api/ecosystem/organizations ──────────────────────
app.get('/api/ecosystem/organizations', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                id, name, img, short, role, freq, reports,
                outcome_job_creation, outcome_revenue_growth, 
                outcome_private_capital, outcome_sdg_contribution,
                sort_order, created_at, updated_at
            FROM ecosystem_organizations
            ORDER BY sort_order, name
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching ecosystem organizations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/ecosystem/programmes ─────────────────────────
app.get('/api/ecosystem/programmes', async (req, res) => {
    try {
        const { year, org_id, status, city } = req.query;
        let query = `SELECT * FROM ecosystem_programmes WHERE 1=1`;
        const params = [];
        let i = 1;
        
        if (year) { query += ` AND survey_year = $${i++}`; params.push(parseInt(year)); }
        if (org_id) { query += ` AND org_id = $${i++}`; params.push(org_id); }
        if (status) { query += ` AND status = $${i++}`; params.push(status); }
        if (city) { query += ` AND $${i++} = ANY(geography)`; params.push(city); }
        
        query += ' ORDER BY sort_order, name';
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching ecosystem programmes:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/ecosystem/programmes/:id ─────────────────────
app.get('/api/ecosystem/programmes/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM ecosystem_programmes WHERE id = $1',
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Programme not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching programme:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/ecosystem/indicators ─────────────────────────
app.get('/api/ecosystem/indicators', async (req, res) => {
    try {
        const { org_id, type } = req.query;
        let query = `SELECT * FROM ecosystem_indicator_matrix WHERE 1=1`;
        const params = [];
        let i = 1;
        
        if (org_id) { query += ` AND org_id = $${i++}`; params.push(org_id); }
        if (type) { query += ` AND indicator_type = $${i++}`; params.push(type); }
        
        query += ' ORDER BY sort_order, org_id, indicator_name';
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching indicators:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/ecosystem/provinces ──────────────────────────
app.get('/api/ecosystem/provinces', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM ecosystem_provinces ORDER BY name'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching provinces:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── GET /api/ecosystem/all-data ───────────────────────────
app.get('/api/ecosystem/all-data', async (req, res) => {
    try {
        const [orgs, programmes, indicators, provinces] = await Promise.all([
            pool.query('SELECT * FROM ecosystem_organizations ORDER BY sort_order, name'),
            pool.query('SELECT *, funding::numeric as funding FROM ecosystem_programmes ORDER BY sort_order, name'),
            pool.query('SELECT * FROM ecosystem_indicator_matrix ORDER BY org_id, indicator_type, indicator_name'),
            pool.query('SELECT * FROM ecosystem_provinces ORDER BY name')  // ← This is correct
        ]);
        
        res.json({
            organizations: orgs.rows,
            programmes: programmes.rows,
            indicators: indicators.rows,
            provinces: provinces.rows  // ← This is correct
        });
    } catch (error) {
        console.error('Error fetching all ecosystem data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── ADMIN: CRUD for Organizations ──────────────────────────

// POST /api/admin/ecosystem/organizations
app.post('/api/admin/ecosystem/organizations', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id, name, img, short, role, freq, reports, outcome_job_creation, outcome_revenue_growth, outcome_private_capital, outcome_sdg_contribution, sort_order } = req.body;
        
        if (!id || !name || !img || !short || !role) {
            return res.status(400).json({ error: 'id, name, img, short, and role are required' });
        }
        
        const result = await pool.query(`
            INSERT INTO ecosystem_organizations 
            (id, name, img, short, role, freq, reports, outcome_job_creation, outcome_revenue_growth, outcome_private_capital, outcome_sdg_contribution, sort_order)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING *
        `, [id, name, img, short, role, freq, reports, outcome_job_creation, outcome_revenue_growth, outcome_private_capital, outcome_sdg_contribution, sort_order || 0]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating organization:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/ecosystem/organizations/:id
app.put('/api/admin/ecosystem/organizations/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, img, short, role, freq, reports, outcome_job_creation, outcome_revenue_growth, outcome_private_capital, outcome_sdg_contribution, sort_order } = req.body;
        
        const result = await pool.query(`
            UPDATE ecosystem_organizations SET
                name = $1, img = $2, short = $3, role = $4, freq = $5, reports = $6,
                outcome_job_creation = $7, outcome_revenue_growth = $8, 
                outcome_private_capital = $9, outcome_sdg_contribution = $10,
                sort_order = $11, updated_at = NOW()
            WHERE id = $12
            RETURNING *
        `, [name, img, short, role, freq, reports, outcome_job_creation, outcome_revenue_growth, outcome_private_capital, outcome_sdg_contribution, sort_order || 0, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Organization not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating organization:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/admin/ecosystem/organizations/:id
app.delete('/api/admin/ecosystem/organizations/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM ecosystem_organizations WHERE id = $1 RETURNING id',
            [req.params.id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Organization not found' });
        }
        res.json({ deleted: req.params.id });
    } catch (error) {
        console.error('Error deleting organization:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── ADMIN: CRUD for Programmes ─────────────────────────────

// POST /api/admin/ecosystem/programmes
app.post('/api/admin/ecosystem/programmes', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id, name, org_id, org_name, funding, funding_disclosed, start_year, end_year, 
                source, domains, beneficiaries, segment, type, partners, geography, 
                status, gender_pct, sector, history, survey_year, sort_order } = req.body;
        
        if (!id || !name || !org_id || !start_year) {
            return res.status(400).json({ error: 'id, name, org_id, and start_year are required' });
        }
        
        const result = await pool.query(`
            INSERT INTO ecosystem_programmes 
            (id, name, org_id, org_name, funding, funding_disclosed, start_year, end_year,
             source, domains, beneficiaries, segment, type, partners, geography,
             status, gender_pct, sector, history, survey_year, sort_order)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
            RETURNING *
        `, [id, name, org_id, org_name, funding, funding_disclosed !== false, start_year, end_year,
            source, domains || [], beneficiaries || [], segment, type, partners || [], geography || [],
            status, gender_pct, sector, history, survey_year, sort_order || 0]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating programme:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/ecosystem/programmes/:id
app.put('/api/admin/ecosystem/programmes/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, org_id, org_name, funding, funding_disclosed, start_year, end_year,
                source, domains, beneficiaries, segment, type, partners, geography,
                status, gender_pct, sector, history, survey_year, sort_order } = req.body;
        
        const result = await pool.query(`
            UPDATE ecosystem_programmes SET
                name = $1, org_id = $2, org_name = $3, funding = $4, funding_disclosed = $5,
                start_year = $6, end_year = $7, source = $8, domains = $9, beneficiaries = $10,
                segment = $11, type = $12, partners = $13, geography = $14, status = $15,
                gender_pct = $16, sector = $17, history = $18, survey_year = $19,
                sort_order = $20, updated_at = NOW()
            WHERE id = $21
            RETURNING *
        `, [name, org_id, org_name, funding, funding_disclosed !== false, start_year, end_year,
            source, domains || [], beneficiaries || [], segment, type, partners || [], geography || [],
            status, gender_pct, sector, history, survey_year, sort_order || 0, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Programme not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating programme:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/admin/ecosystem/programmes/:id
app.delete('/api/admin/ecosystem/programmes/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM ecosystem_programmes WHERE id = $1 RETURNING id',
            [req.params.id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Programme not found' });
        }
        res.json({ deleted: req.params.id });
    } catch (error) {
        console.error('Error deleting programme:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ── ADMIN: CRUD for Indicators ─────────────────────────────

// POST /api/admin/ecosystem/indicators
app.post('/api/admin/ecosystem/indicators', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { org_id, indicator_type, indicator_name, status, sort_order } = req.body;
        
        if (!org_id || !indicator_type || !indicator_name || !status) {
            return res.status(400).json({ error: 'org_id, indicator_type, indicator_name, and status are required' });
        }
        
        const result = await pool.query(`
            INSERT INTO ecosystem_indicator_matrix 
            (org_id, indicator_type, indicator_name, status, sort_order)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (org_id, indicator_type, indicator_name) 
            DO UPDATE SET status = $4, sort_order = $5, updated_at = NOW()
            RETURNING *
        `, [org_id, indicator_type, indicator_name, status, sort_order || 0]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating indicator:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/ecosystem/indicators/:id
app.put('/api/admin/ecosystem/indicators/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status, sort_order } = req.body;
        
        const result = await pool.query(`
            UPDATE ecosystem_indicator_matrix SET
                status = $1, sort_order = $2, updated_at = NOW()
            WHERE id = $3
            RETURNING *
        `, [status, sort_order || 0, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Indicator not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating indicator:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/admin/ecosystem/indicators/:id
app.delete('/api/admin/ecosystem/indicators/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM ecosystem_indicator_matrix WHERE id = $1 RETURNING id',
            [req.params.id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Indicator not found' });
        }
        res.json({ deleted: parseInt(req.params.id) });
    } catch (error) {
        console.error('Error deleting indicator:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});



// GET /api/ecosystem/provinces (already exists, but ensure it returns data)
app.get('/api/ecosystem/provinces', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM ecosystem_provinces ORDER BY name'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching provinces:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/admin/ecosystem/provinces
app.post('/api/admin/ecosystem/provinces', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { name, latitude, longitude } = req.body;
        
        if (!name) {
            return res.status(400).json({ error: 'Province name is required' });
        }
        
        const result = await pool.query(`
            INSERT INTO ecosystem_provinces (name, latitude, longitude)
            VALUES ($1, $2, $3)
            RETURNING *
        `, [name, latitude, longitude]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating province:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/admin/ecosystem/provinces/:id
app.put('/api/admin/ecosystem/provinces/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, latitude, longitude } = req.body;
        
        const result = await pool.query(`
            UPDATE ecosystem_provinces SET
                name = $1, latitude = $2, longitude = $3
            WHERE id = $4
            RETURNING *
        `, [name, latitude, longitude, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Province not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating province:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/admin/ecosystem/provinces/:id
app.delete('/api/admin/ecosystem/provinces/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM ecosystem_provinces WHERE id = $1 RETURNING id',
            [req.params.id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Province not found' });
        }
        res.json({ deleted: parseInt(req.params.id) });
    } catch (error) {
        console.error('Error deleting province:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});




// ══════════════════════════════════════════
// SERVER STARTUP
// ══════════════════════════════════════════

const startServer = async () => {
    try {
        // 1. Check Python RAG backend connectivity (non-blocking — server starts regardless)
        await checkRagBackend();

        // 2. Start the server
        app.listen(PORT, () => {
            console.log(`\n${'='.repeat(55)}`);
            console.log(`  ESS Backend Server running on http://localhost:${PORT}`);
            console.log(`  API Base URL: http://localhost:${PORT}/api`);
            console.log(`  RAG Backend:  ${RAG_BACKEND_URL}`);
            console.log(`${'='.repeat(55)}`);
            console.log(`\n  🔒 PROTECTED PAGES (Server-side):`);
            console.log(`    ✅ /admin.html - Admin only`);
            console.log(`    ✅ /SNA.html - Pro/Admin only`);
            console.log(`    ✅ /chatbot.html - Pro/Admin only`);
            console.log(`    🌐 /index.html, /login.html - Public`);
            console.log(`${'='.repeat(55)}`);
            console.log(`\n  Authentication Endpoints:`);
            console.log(`    POST /api/auth/register`);
            console.log(`    POST /api/auth/login`);
            console.log(`    POST /api/auth/logout`);
            console.log(`\n  User Profile Endpoints:`);
            console.log(`    GET  /api/user/profile`);
            console.log(`    PUT  /api/user/profile`);
            console.log(`    PUT  /api/user/change-password`);
            console.log(`    GET  /api/user/avatars`);
            console.log(`\n  Chatbot Endpoints (proxied → Python RAG backend):`);
            console.log(`    POST   /api/chat`);
            console.log(`    POST   /api/chat/multimodal`);
            console.log(`    GET    /api/chat/conversations`);
            console.log(`    GET    /api/chat/conversations/:id/messages`);
            console.log(`    POST   /api/chat/conversations`);
            console.log(`    PUT    /api/chat/conversations/:id`);
            console.log(`    DELETE /api/chat/conversations/:id`);
            console.log(`    GET    /api/chat/models`);
            console.log(`\n  GEI Endpoints:`);
            console.log(`    GET  /api/all-data`);
            console.log(`    GET  /api/countries/filter`);
            console.log(`    GET  /api/countries/:name`);
            console.log(`    GET  /api/coordinates`);
            console.log(`\n  SNA Endpoints:`);
            console.log(`    GET  /api/sna/years`);
            console.log(`    GET  /api/sna/all-data`);
            console.log(`    GET  /api/sna/city-stats`);
            console.log(`    GET  /api/sna/entrepreneurs`);
            console.log(`    GET  /api/sna/entrepreneurs/:id`);
            console.log(`    GET  /api/sna/eso-providers`);
            console.log(`    GET  /api/sna/mentorship-benefits`);
            console.log(`    GET  /api/sna/support-categories`);
            console.log(`\n  Content Endpoints:`);
            console.log(`    GET    /api/content`);
            console.log(`    POST   /api/content`);
            console.log(`    PUT    /api/content/:id`);
            console.log(`    DELETE /api/content/:id`);
            console.log(`    POST   /api/admin/upload`);
            console.log(`\n  Admin Endpoints (require admin role):`);
            console.log(`    GET    /api/admin/users`);
            console.log(`    PUT    /api/admin/users/:id`);
            console.log(`    DELETE /api/admin/users/:id`);
            console.log(`    POST   /api/admin/users/deactivate-all`);
            console.log(`    GET    /api/admin/conversations`);
            console.log(`    GET    /api/admin/conversations/stats`);
            console.log(`    GET    /api/admin/conversations/:id/messages`);
            console.log(`    DELETE /api/admin/conversations/:id`);
            console.log(`    PUT    /api/admin/chatbot/model`);
            console.log(`    GET    /api/admin/images`);
            console.log(`    POST   /api/admin/upload-csv`);
            console.log(`${'='.repeat(55)}\n`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();