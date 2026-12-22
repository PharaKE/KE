/* ════════════════════════════════
   KE · Admin Dashboard — admin.js
   Real API version — all live data
════════════════════════════════ */

const API = window.__ENV?.API_BASE_URL || `${window.location.origin}/api`;

// ── Check admin access (server will also protect, but this gives better UX) ──
(function checkAdminAccess() {
    const token = localStorage.getItem('ess_token');
    if (!token) {
        window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
        return;
    }
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.accessLevel !== 'admin') {
            window.location.href = 'user.html';
            return;
        }
    } catch (e) {
        window.location.href = 'login.html';
    }
})();


// Add this helper function at the top of your admin.js
function safeSetText(id, text) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = text;
    return true;
  }
  console.warn(`Element with id "${id}" not found`);
  return false;
}

// At the top of admin.js
function checkAdminAccess() {
    const token = getToken();
    if (!token) {
        window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
        return false;
    }
    
    // Decode token to check admin status
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.accessLevel !== 'admin') {
            window.location.href = 'user.html';
            return false;
        }
        return true;
    } catch (e) {
        window.location.href = 'login.html';
        return false;
    }
}

// Call at the beginning
if (!checkAdminAccess()) {
    // The function handles redirect
}

// ── Auth token ──────────────────────────────────────────────────────
function getToken() { return localStorage.getItem('ess_token'); }

async function apiCall(endpoint, options = {}) {
  const token = getToken();
  if (!token) { window.location.href = 'login.html'; return null; }
  const res = await fetch(`${API}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  if (res.status === 401 || res.status === 403) {
    localStorage.clear();
    window.location.href = 'login.html';
    return null;
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}


// multipart/form-data upload (no Content-Type header so browser sets boundary)
async function apiUpload(endpoint, formData) {
  const token = getToken();
  const res = await fetch(`${API}${endpoint}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Upload failed');
  return data;
}

/* ── Navigation ─────────────────────────────────────────────────── */
const NAV_TITLES = {
  dashboard: 'Dashboard <span>Overview</span>',
  users:     'User <span>Management</span>',
  gei:       'GEI <span>Data</span>',
  sna:       'SNA <span>Data</span>',
  ecosystem: 'Ecosystem <span>Track</span>',
  kumu:      'Kumu &amp; EDA <span>Manager</span>',
  reports:   'Reports &amp; Research <span>Manager</span>',
  images:    'Image <span>Library</span>',
  chatbot:   'Chatbot <span>Configuration</span>',
  settings:  'Admin <span>Settings</span>',
};

const SECTION_LOADERS = {
  dashboard: loadDashboard,
  users:     loadUsers,
  gei:       loadGEIData,
  sna:       loadSNAData,
  ecosystem: loadEcosystemData,
  kumu:      loadKumuContent,
  reports:   loadReports,
  images:    loadImages,
  chatbot:   loadChatbotAnalytics,
  settings:  loadAdminProfile,
};

let _loadedSections = new Set();

function navigate(section) {
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const sec = document.getElementById('sec-' + section);
  if (sec) sec.classList.add('active');
  document.querySelectorAll(`.nav-item[data-nav="${section}"]`).forEach(n => n.classList.add('active'));
  document.getElementById('header-title').innerHTML = NAV_TITLES[section] || section;
  closeMobileSidebar();
  // load once (or always for dashboard)
  if (!_loadedSections.has(section) || section === 'dashboard') {
    _loadedSections.add(section);
    SECTION_LOADERS[section]?.();
  }
}

/* ── Sidebar ─────────────────────────────────────────────────────── */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('collapsed');
  document.getElementById('main-wrap').classList.toggle('expanded');
}
function openMobileSidebar() {
  document.getElementById('sidebar').classList.add('mobile-open');
  document.getElementById('sidebar-overlay').classList.add('open');
}
function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('mobile-open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

/* ── Toast ───────────────────────────────────────────────────────── */
let _toastTimer;
function showToast(msg, success = true) {
  const t   = document.getElementById('toast');
  const ic  = document.getElementById('toast-icon-wrap');
  const svg = ic.querySelector('svg');
  document.getElementById('toast-msg').textContent = msg;
  t.style.borderColor    = success ? 'rgba(26,155,95,0.28)' : 'rgba(220,50,50,0.28)';
  ic.style.background    = success ? 'rgba(26,155,95,0.12)' : 'rgba(220,50,50,0.10)';
  svg.style.stroke       = success ? 'var(--green-dark)' : '#dc3232';
  svg.innerHTML          = success
    ? '<polyline points="20 6 9 17 4 12"/>'
    : '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>';
  t.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

/* ── Modal ───────────────────────────────────────────────────────── */
let _modalConfirmFn = null;
function openModal(title, bodyHtml, confirmFn, confirmLabel = 'Save Changes', footHtml = null) {
  document.getElementById('modal-title').innerHTML = title;
  document.getElementById('modal-body').innerHTML  = bodyHtml;
  _modalConfirmFn = confirmFn;
  const btn = document.getElementById('modal-confirm');
  btn.textContent = confirmLabel;
  btn.onclick = confirmFn ? () => confirmFn() : null;
  btn.style.display = confirmFn ? '' : 'none';
  if (footHtml) document.getElementById('modal-foot').innerHTML = footHtml;
  document.getElementById('modal-overlay').classList.add('open');
  setTimeout(() => updateContentFormFields(), 0);
}
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.getElementById('modal-foot').innerHTML = `
    <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="modal-confirm">Save Changes</button>`;
}
document.addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
  if (e.target === document.getElementById('sidebar-overlay')) closeMobileSidebar();
});

/* ── Logout ──────────────────────────────────────────────────────── */
async function handleAdminLogout() {
  try { await apiCall('/auth/logout', { method: 'POST' }); } catch {}
  localStorage.clear();
  window.location.href = 'index.html';
}

/* ═══════════════════════════════════════════════════════════════════
   1. DASHBOARD
═══════════════════════════════════════════════════════════════════ */
async function loadDashboard() {
  // Date
  document.getElementById('dash-date').textContent =
    "Here's what's happening in the KE Ecosystem — " +
    new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  try {
    const [users, geiData, snaData, content, health] = await Promise.all([
      apiCall('/admin/users?limit=5'),
      fetch(`${API}/all-data`, { credentials: 'include' }).then(r => r.json()),
      fetch(`${API}/sna/city-stats`, { credentials: 'include' }).then(r => r.json()),
      apiCall('/content'),
      fetch(`${API}/health`, { credentials: 'include' }).then(r => r.json()),
    ]);

    // Stats
    if (users) document.getElementById('ds-users').textContent = users.total || users.users?.length || '—';
    document.getElementById('ds-gei').textContent = geiData.countries?.length || '—';
    const totalSNA = snaData.reduce?.((s, r) => s + (r.total_entrepreneurs || 0), 0) || '—';
    document.getElementById('ds-sna').textContent = totalSNA;
    document.getElementById('ds-reports').textContent = Array.isArray(content) ? content.length : '—';

    // Chatbot conversations count
    const convs = await apiCall('/admin/conversations/stats');
    if (convs) document.getElementById('ds-convs').textContent = convs.total_conversations || '—';

    // Recent users
    if (users?.users?.length) {
      document.getElementById('dash-recent-users').innerHTML = users.users.map(u => `
        <div class="log-item">
          <div class="user-avatar" style="width:30px;height:30px;border-radius:8px;font-size:11px;flex-shrink:0">${(u.full_name||'?')[0].toUpperCase()}</div>
          <div style="flex:1">
            <div style="font-size:12.5px;font-weight:700;color:var(--text-dark)">${u.full_name}</div>
            <div style="font-size:11px;color:var(--text-light)">${u.position || '—'} · ${u.organization || '—'}</div>
          </div>
          <span class="badge ${u.is_active ? 'badge-green' : 'badge-gray'}">${u.is_active ? 'Active' : 'Inactive'}</span>
        </div>`).join('');
    }

    // System health
    const ragOk = health?.rag_backend?.reachable;
    document.getElementById('dash-health').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;background:rgba(26,155,95,0.06);border:1px solid rgba(26,155,95,0.12)">
          <span style="font-size:12.5px;font-weight:600;color:var(--text-dark)">Node.js API Server</span>
          <span class="badge badge-green">Online</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;background:${ragOk ? 'rgba(26,155,95,0.06)' : 'rgba(231,76,60,0.06)'};border:1px solid ${ragOk ? 'rgba(26,155,95,0.12)' : 'rgba(231,76,60,0.12)'}">
          <div>
            <div style="font-size:12.5px;font-weight:600;color:var(--text-dark)">Python RAG Backend</div>
            ${ragOk ? `<div style="font-size:10px;color:var(--text-light)">Chunks: ${health.rag_backend.chunks || '—'} · RAG ready: ${health.rag_backend.rag_ready}</div>` : '<div style="font-size:10px;color:var(--red)">Unreachable — start uvicorn</div>'}
          </div>
          <span class="badge ${ragOk ? 'badge-green' : 'badge-red'}">${ragOk ? 'Online' : 'Offline'}</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;background:rgba(26,155,95,0.06);border:1px solid rgba(26,155,95,0.12)">
          <span style="font-size:12.5px;font-weight:600;color:var(--text-dark)">PostgreSQL Database</span>
          <span class="badge badge-green">Connected</span>
        </div>
      </div>`;

    // Content overview
    if (Array.isArray(content)) {
      const types = {};
      content.forEach(c => { types[c.type] = (types[c.type] || 0) + 1; });
      document.getElementById('dash-content').innerHTML = Object.entries(types).map(([t, n]) => `
        <div class="log-item">
          <div class="log-dot blue"></div>
          <div class="log-text"><strong>${n}</strong> ${t} item${n !== 1 ? 's' : ''}</div>
        </div>`).join('') || '<div style="color:var(--text-light);font-size:12px">No content items yet</div>';
    }

    // Active model
    const models = await apiCall('/chat/models');
    if (models) {
      const active = models.find(m => m.is_active) || models[0];
      document.getElementById('dash-model').innerHTML = active ? `
        <div style="display:flex;align-items:center;gap:14px;padding:16px;background:rgba(26,107,181,0.04);border-radius:12px;border:1.5px solid rgba(26,107,181,0.10)">
          <div style="width:44px;height:44px;border-radius:12px;background:var(--grad-main);display:flex;align-items:center;justify-content:center;flex-shrink:0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </div>
          <div>
            <div style="font-size:13px;font-weight:800;color:var(--text-dark)">${active.model_name}</div>
            <div style="font-size:11px;color:var(--text-light);margin-top:2px">${active.description || active.api_endpoint || ''}</div>
            <span class="badge badge-green" style="margin-top:4px;display:inline-flex">Active</span>
          </div>
        </div>` : '<div class="loading-pulse">No models configured</div>';
    }

    // RAG status dot in header
    const ragBtn = document.getElementById('rag-status-btn');
    if (ragBtn) {
      ragBtn.title = ragOk ? 'All systems online' : 'RAG backend offline';
      ragBtn.querySelector('svg').style.stroke = ragOk ? 'var(--green)' : 'var(--red)';
    }

  } catch (err) {
    console.error('Dashboard load error:', err);
    showToast('Failed to load dashboard data', false);
  }
}

/* ═══════════════════════════════════════════════════════════════════
   2. USER MANAGEMENT
═══════════════════════════════════════════════════════════════════ */
let _allUsers = [];
let _userPage = 1;
const USERS_PER_PAGE = 15;

async function loadUsers() {
  try {
    const data = await apiCall('/admin/users');
    if (!data) return;
    _allUsers = data.users || [];
    document.getElementById('users-count').textContent = `${_allUsers.length} total`;
    renderUsers();
  } catch (err) {
    showToast('Failed to load users', false);
  }
}

function renderUsers() {
  const search  = (document.getElementById('user-search')?.value || '').toLowerCase();
  const status  = document.getElementById('user-status-filter')?.value || '';
  const access  = document.getElementById('user-access-filter')?.value || '';

  let filtered = _allUsers.filter(u => {
    const q = (u.full_name + ' ' + (u.organization || '') + ' ' + (u.position || '')).toLowerCase();
    const matchSearch = !search || q.includes(search);
    const matchStatus = !status || (status === 'active' ? u.is_active : !u.is_active);
    const matchAccess = !access || u.access_level === access;
    return matchSearch && matchStatus && matchAccess;
  });

  document.getElementById('users-count').textContent = `${filtered.length} of ${_allUsers.length} total`;

  const totalPages = Math.ceil(filtered.length / USERS_PER_PAGE);
  const page = Math.min(_userPage, totalPages || 1);
  const slice = filtered.slice((page - 1) * USERS_PER_PAGE, page * USERS_PER_PAGE);

  document.getElementById('users-tbody').innerHTML = slice.length ? slice.map(u => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          <div class="user-avatar" style="width:30px;height:30px;border-radius:8px;font-size:11px;flex-shrink:0">${(u.full_name||'?')[0].toUpperCase()}</div>
          <div>
            <div style="font-size:12.5px;font-weight:700;color:var(--text-dark)">${u.full_name}</div>
            <div style="font-size:11px;color:var(--text-light)">#${u.id}</div>
          </div>
        </div>
      </td>
      <td style="font-size:12px;color:var(--text-mid)">${u.position || '—'}</td>
      <td style="font-size:12px;color:var(--text-mid)">${u.organization || '—'}</td>
      <td><span class="badge ${u.access_level === 'admin' ? 'badge-purple' : 'badge-blue'}">${u.access_level || 'user'}</span></td>
      <td><span class="badge ${u.is_active ? 'badge-green' : 'badge-gray'}">${u.is_active ? 'Active' : 'Inactive'}</span></td>
      <td style="font-size:11px;color:var(--text-light)">${u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit user" onclick="openEditUser(${u.id})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </div>
          <div class="icon-btn" title="${u.is_active ? 'Disable account' : 'Enable account'}" onclick="toggleUserStatus(${u.id}, ${!u.is_active})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${u.is_active ? '<path d="M18.36 6.64A9 9 0 0 1 20.77 15"/><path d="M6.16 6.16a9 9 0 1 0 12.68 12.68"/><line x1="2" y1="2" x2="22" y2="22"/>' : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'}</svg>
          </div>
          <div class="icon-btn delete" title="Delete user" onclick="deleteUser(${u.id}, '${u.full_name.replace(/'/g, "\\'")}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </div>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-light);font-size:13px">No users found</td></tr>`;

  // Pagination
  renderPagination('users-pagination', page, totalPages, p => { _userPage = p; renderUsers(); });
}

function openEditUser(id) {
  const u = _allUsers.find(x => x.id === id);
  if (!u) return;
  
  // Check if this is the protected admin account (adminke)
  const isProtectedAdmin = u.full_name === 'adminke' && u.access_level === 'admin';
  
  // For protected admin, show read-only view instead of editable form
  if (isProtectedAdmin) {
    openModal(`View User — ${u.full_name}`, `
      <div class="form-grid">
        <div class="form-group full" style="text-align:center;padding:16px;background:rgba(231,76,60,0.08);border-radius:12px;margin-bottom:16px">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin:0 auto 10px;display:block"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <div style="font-weight:800;color:var(--red);margin-bottom:4px">Protected Super Admin Account</div>
          <div style="font-size:11px;color:var(--text-light)">This account cannot be edited, disabled, or deleted for security reasons.</div>
        </div>
        <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" value="${u.full_name || ''}" disabled style="opacity:0.6"></div>
        <div class="form-group"><label class="form-label">Gender</label><input class="form-input" value="${u.gender || '—'}" disabled style="opacity:0.6"></div>
        <div class="form-group"><label class="form-label">Position</label><input class="form-input" value="${u.position || '—'}" disabled style="opacity:0.6"></div>
        <div class="form-group"><label class="form-label">Organization</label><input class="form-input" value="${u.organization || '—'}" disabled style="opacity:0.6"></div>
        <div class="form-group"><label class="form-label">Gmail</label><input class="form-input" value="${u.email || '—'}" disabled style="opacity:0.6"></div>
        <div class="form-group"><label class="form-label">Access Level</label><input class="form-input" value="${u.access_level || 'admin'}" disabled style="opacity:0.6"></div>
        <div class="form-group"><label class="form-label">Status</label><input class="form-input" value="${u.is_active ? 'Active' : 'Inactive'}" disabled style="opacity:0.6"></div>
      </div>`, null, 'Close', '<button class="btn btn-primary" onclick="closeModal()">Close</button>');
    return;
  }
  
  // Normal editable form for non-admin users
  // Store the user object in a closure for later use
  const userData = u;
  
  openModal(`Edit User — ${u.full_name}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" id="eu-name" value="${u.full_name || ''}"></div>
      <div class="form-group"><label class="form-label">Gender</label>
        <select class="form-select" id="eu-gender">
          <option ${u.gender==='Male'?'selected':''}>Male</option>
          <option ${u.gender==='Female'?'selected':''}>Female</option>
          <option ${u.gender==='Other'?'selected':''}>Other</option>
          <option value="" ${!u.gender?'selected':''}>Not specified</option>
        </select>
      </div>
      <div class="form-group"><label class="form-label">Position</label><input class="form-input" id="eu-position" value="${u.position || ''}"></div>
      <div class="form-group"><label class="form-label">Organization</label><input class="form-input" id="eu-org" value="${u.organization || ''}"></div>
      <div class="form-group"><label class="form-label">Gmail</label><input class="form-input" value="${u.email || 'Not linked (manual account)'}" disabled style="opacity:0.6"></div>
      <div class="form-group"><label class="form-label">Access Level</label>
        <select class="form-select" id="eu-access">
          <option value="standard" ${u.access_level==='standard'?'selected':''}>Standard</option>
          <option value="pro" ${u.access_level==='pro'?'selected':''}>Pro</option>
        </select>
      </div>
      <div class="form-group"><label class="form-label">Status</label>
        <select class="form-select" id="eu-status">
          <option value="true" ${u.is_active?'selected':''}>Active</option>
          <option value="false" ${!u.is_active?'selected':''}>Inactive</option>
        </select>
      </div>
      <div class="form-group full" style="border-top:1px solid rgba(26,107,181,0.08);padding-top:14px;margin-top:4px">
        <label class="form-label">Reset Password (optional)</label>
        <input class="form-input" id="eu-pw" type="password" placeholder="Leave blank to keep current password">
      </div>
    </div>`, 
    async () => {
      // Get the values first
      const fullName = document.getElementById('eu-name').value.trim();
      const gender = document.getElementById('eu-gender').value;
      const position = document.getElementById('eu-position').value.trim();
      const organization = document.getElementById('eu-org').value.trim();
      const accessLevel = document.getElementById('eu-access').value;
      const isActive = document.getElementById('eu-status').value === 'true';
      const newPassword = document.getElementById('eu-pw').value;
      
      // Show proper modal confirmation - FIXED: use a properly scoped resolve
      const confirmSave = await new Promise((resolve) => {
        // Store resolve in a variable that can be accessed by the buttons
        const resolveFn = resolve;
        
        openModal('Confirm Changes', `
          <div style="text-align:center;padding:8px 0">
            <div style="width:56px;height:56px;border-radius:50%;background:rgba(26,155,95,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--green-dark)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Save Changes?</div>
            <div style="font-size:12.5px;color:var(--text-light);margin-bottom:12px">Are you sure you want to update this user's information?</div>
            <div style="background:rgba(26,107,181,0.05);border-radius:10px;padding:12px;text-align:left;font-size:12px;margin-top:8px">
              <div><strong>Full Name:</strong> ${escapeHtml(fullName)}</div>
              <div><strong>Gender:</strong> ${gender}</div>
              <div><strong>Position:</strong> ${escapeHtml(position)}</div>
              <div><strong>Organization:</strong> ${escapeHtml(organization)}</div>
              <div><strong>Access Level:</strong> ${accessLevel}</div>
              <div><strong>Status:</strong> ${isActive ? 'Active' : 'Inactive'}</div>
              ${newPassword ? '<div><strong>Password:</strong> Will be updated</div>' : ''}
            </div>
            <div style="font-size:11px;color:var(--text-light);margin-top:12px">This action will update the database permanently.</div>
          </div>`,
          () => { resolveFn(true); closeModal(); },
          'Save Changes'
        );
        
        // Override the modal foot buttons - FIXED: use resolveFn directly
        const modalFoot = document.getElementById('modal-foot');
        modalFoot.innerHTML = `
          <button class="btn btn-ghost" onclick="window._resolveFn(false); closeModal();">Cancel</button>
          <button class="btn btn-primary" onclick="window._resolveFn(true); closeModal();">Save Changes</button>
        `;
        // Store resolve function globally for the buttons to access
        window._resolveFn = resolveFn;
      });
      
      // Clean up
      delete window._resolveFn;
      
      if (!confirmSave) return;
      
      try {
        await apiCall(`/admin/users/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            fullName: fullName,
            gender: gender,
            position: position,
            organization: organization,
            accessLevel: accessLevel,
            isActive: isActive,
            newPassword: newPassword || undefined,
          }),
        });
        showToast('User updated successfully');
        closeModal();
        _loadedSections.delete('users');
        loadUsers();
      } catch (err) { showToast(err.message, false); }
    });
}

async function toggleUserStatus(id, newStatus) {
  // Find the user first
  const u = _allUsers.find(x => x.id === id);
  if (u && u.full_name === 'adminke' && u.access_level === 'admin') {
    showToast('Cannot change status of protected admin account', false);
    return;
  }
  try {
    await apiCall(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: newStatus }),
    });
    if (u) u.is_active = newStatus;
    renderUsers();
    showToast(`User ${newStatus ? 'activated' : 'deactivated'}`);
  } catch (err) { showToast(err.message, false); }
}

function deleteUser(id, name) {
  // Check if trying to delete protected admin
  const u = _allUsers.find(x => x.id === id);
  if (u && u.full_name === 'adminke' && u.access_level === 'admin') {
    showToast('Cannot delete the protected super admin account', false);
    return;
  }
  openModal('Delete User', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${name}"?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This action cannot be undone. All user data including sessions and conversations will be removed.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/users/${id}`, { method: 'DELETE' });
        showToast('User deleted');
        closeModal();
        _allUsers = _allUsers.filter(u => u.id !== id);
        renderUsers();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete User');
}

function exportUsersCSV() {
  const csv = 'ID,Name,Position,Organization,Access Level,Status,Joined\n' +
    _allUsers.map(u => `${u.id},"${u.full_name}","${u.position||''}","${u.organization||''}","${u.access_level}","${u.is_active?'Active':'Inactive'}","${u.created_at?new Date(u.created_at).toLocaleDateString():''}"`).join('\n');
  downloadBlob(csv, 'ke_users.csv', 'text/csv');
  showToast('Users exported');
}

/* ═══════════════════════════════════════════════════════════════════
   3. GEI & SNA DATA
═══════════════════════════════════════════════════════════════════ */
let _geiData = [];
let _snaData = [];
let _geiEditions = {};      // NEW
let _geiHistRows = [];    // ← ADD THIS
let _geiGroupRows = [];   // ← ADD THIS

async function loadGEIData() {
  try {
    const [gei, sna, snaYears, geiHist, geiGroup] = await Promise.all([
      fetch(`${API}/all-data`, { credentials: 'include' }).then(r => r.json()),
      fetch(`${API}/sna/city-stats`, { credentials: 'include' }).then(r => r.json()),
      fetch(`${API}/sna/years`, { credentials: 'include' }).then(r => r.json()),
      apiCall('/admin/gei/historical'),        // new
      apiCall('/admin/gei/group-historical'),  // new
    ]);

    _geiData = gei.countries || [];
    _geiEditions = gei.editions || {};
    const ySel = document.getElementById('gei-edition-year');
    if (ySel) {
      const years = gei.edition_years || [];
      const prev = ySel.value;
      ySel.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
      ySel.value = years.includes(prev) ? prev : (years[0] || '');
    }
    _snaData = Array.isArray(sna) ? sna : [];
    const latestYear = snaYears.years?.[0] || '—';

    document.getElementById('gei-stat-count').textContent = _geiData.length;
    const totalEnt = _snaData.reduce((s, r) => s + (r.total_entrepreneurs || 0), 0);
    document.getElementById('sna-stat-total').textContent = totalEnt;
    document.getElementById('sna-stat-year').textContent = latestYear;
    document.getElementById('sna-stat-cities').textContent = _snaData.length;
    document.getElementById('sna-year-label').textContent = `Survey Year ${latestYear}`;

    renderGEITable();
    renderSNATable();
    renderGEIHistTable(geiHist?.data || geiHist || []);
    renderGEIGroupTable(geiGroup?.data || geiGroup || []);
  } catch (err) {
    showToast('Failed to load GEI/SNA data', false);
  }
}

function getGEIRowsForYear() {
  const y = document.getElementById('gei-edition-year')?.value;
  const base = Object.fromEntries(_geiData.map(c => [c.country, c]));
  return (_geiEditions[y] || _geiData).map(r => ({ ...base[r.country], ...r }));
}


function renderGEITable(filter = '') {
  const rows = filter
    ? getGEIRowsForYear().filter(c => (c.country + c.region + c.income).toLowerCase().includes(filter))
    : getGEIRowsForYear();

  const scoreClass = s => s >= 70 ? 'score-high' : s >= 45 ? 'score-mid' : 'score-low';

  document.getElementById('gei-tbody').innerHTML = rows.length ? rows.map(c => `
    <tr>
      <td style="font-weight:700;color:var(--text-dark)">${escapeHtml(c.country)}</td>
      <td style="font-size:11.5px;color:var(--text-mid)">${escapeHtml(c.region)}</td>
      <td><span class="badge badge-gray" style="font-size:9.5px">${escapeHtml(c.income)}</span></td>
      <td class="${scoreClass(c.index_score)}">${c.index_score}</td>
      <td>${c.economic}</td>
      <td>${c.human_capital}</td>
      <td>${c.connectedness}</td>
      <td>${c.governance}</td>
      <td>${c.market_potential}</td>
      <td style="font-size:11px;color:var(--text-light)">${c.latitude ?? '—'}</td>
      <td style="font-size:11px;color:var(--text-light)">${c.longitude ?? '—'}</td>
      <td style="font-size:11px;color:var(--text-light);max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHtml(c.detail || '')}">${c.detail ? c.detail.slice(0,40)+'…' : '—'}</td>
      <td style="font-size:11px;color:var(--text-light)">${c.created_at ? new Date(c.created_at).toLocaleDateString() : '—'}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit" onclick="openEditGEICountry('${c.country.replace(/'/g, "\\'")}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </div>
          <div class="icon-btn delete" title="Delete" onclick="deleteGEICountry('${c.country.replace(/'/g, "\\'")}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
       </td>
    </tr>`).join('') : `<tr><td colspan="14" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function renderSNATable() {
  document.getElementById('sna-tbody').innerHTML = _snaData.length ? _snaData.map(r => `
    <tr>
      <td style="font-weight:700;color:var(--text-dark)">${r.city}</td>
      <td>${r.total_entrepreneurs}</td>
      <td>${r.registered}</td>
      <td>${r.not_registered}</td>
      <td>${r.mentorship_received}</td>
      <td>${r.peer_exchange}</td>
      <td>${r.external_funding_received}</td>
    </tr>`).join('') : `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}


function renderGEIHistTable(rows) {
  _geiHistRows = rows;
  const el = document.getElementById('gei-hist-tbody');
  if (!el) return;
  el.innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td style="font-weight:600">${escapeHtml(r.country || r.country_id)}</td>
      <td>${r.year}</td>
      <td class="${r.index_score >= 70 ? 'score-high' : r.index_score >= 45 ? 'score-mid' : 'score-low'}">${r.index_score}</td>
      <td style="font-size:11px;color:var(--text-light)">${r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit" onclick="openEditGEIHist(${r.id})">${PENCIL_ICON}</div>
          <div class="icon-btn delete" title="Delete" onclick="deleteGEIHist(${r.id}, '${escapeHtml(r.country)}', ${r.year})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function renderGEIGroupTable(rows) {
  _geiGroupRows = rows;
  const el = document.getElementById('gei-group-tbody');
  if (!el) return;
  el.innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td><span class="badge ${r.group_type === 'region' ? 'badge-blue' : 'badge-amber'}">${r.group_type}</span></td>
      <td style="font-weight:600">${escapeHtml(r.group_name)}</td>
      <td>${r.year}</td>
      <td>${r.avg_score}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit" onclick="openEditGEIGroup(${r.id})">${PENCIL_ICON}</div>
          <div class="icon-btn delete" title="Delete" onclick="deleteGEIGroup(${r.id}, '${escapeHtml(r.group_name)}', ${r.year})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function openEditGEICountry(country) {
  const c = getGEIRowsForYear().find(x => x.country === country);
  
  if (!c) return;
  openModal(`Edit Country — ${escapeHtml(c.country)} (${document.getElementById('gei-edition-year').value})`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Country</label><input class="form-input" id="ec-country" value="${escapeHtml(c.country || '')}" disabled style="opacity:0.6"></div>
      <div class="form-group"><label class="form-label">Region</label><input class="form-input" id="ec-region" value="${escapeHtml(c.region || '')}"></div>
      <div class="form-group"><label class="form-label">Income</label><input class="form-input" id="ec-income" value="${escapeHtml(c.income || '')}"></div>
      <div class="form-group"><label class="form-label">Index Score</label><input class="form-input" id="ec-score" type="number" min="0" max="100" value="${c.index_score ?? ''}"></div>
      <div class="form-group"><label class="form-label">Economic</label><input class="form-input" id="ec-economic" type="number" min="0" max="100" value="${c.economic ?? ''}"></div>
      <div class="form-group"><label class="form-label">Human Capital</label><input class="form-input" id="ec-hc" type="number" min="0" max="100" value="${c.human_capital ?? ''}"></div>
      <div class="form-group"><label class="form-label">Connectedness</label><input class="form-input" id="ec-conn" type="number" min="0" max="100" value="${c.connectedness ?? ''}"></div>
      <div class="form-group"><label class="form-label">Governance</label><input class="form-input" id="ec-gov" type="number" min="0" max="100" value="${c.governance ?? ''}"></div>
      <div class="form-group"><label class="form-label">Market Potential</label><input class="form-input" id="ec-market" type="number" min="0" max="100" value="${c.market_potential ?? ''}"></div>
      <div class="form-group"><label class="form-label">Latitude</label><input class="form-input" id="ec-lat" type="number" step="0.000001" value="${c.latitude ?? ''}"></div>
      <div class="form-group"><label class="form-label">Longitude</label><input class="form-input" id="ec-lng" type="number" step="0.000001" value="${c.longitude ?? ''}"></div>
      <div class="form-group full"><label class="form-label">Detail</label><textarea class="form-input form-textarea" id="ec-detail">${escapeHtml(c.detail || '')}</textarea></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/gei/countries/${encodeURIComponent(country)}`, {
        method: 'PUT',
        body: JSON.stringify({
          edition_year:     document.getElementById('gei-edition-year').value,
          region:           document.getElementById('ec-region').value.trim(),
          income:           document.getElementById('ec-income').value.trim(),
          index_score:      parseInt(document.getElementById('ec-score').value) || null,
          economic:         parseInt(document.getElementById('ec-economic').value) || null,
          human_capital:    parseInt(document.getElementById('ec-hc').value) || null,
          connectedness:    parseInt(document.getElementById('ec-conn').value) || null,
          governance:       parseInt(document.getElementById('ec-gov').value) || null,
          market_potential: parseInt(document.getElementById('ec-market').value) || null,
          latitude:         parseFloat(document.getElementById('ec-lat').value) || null,
          longitude:        parseFloat(document.getElementById('ec-lng').value) || null,
          detail:           document.getElementById('ec-detail').value.trim(),
        }),
      });
      showToast('Country updated');
      closeModal();
      _loadedSections.delete('gei');
      loadGEIData();
    } catch (err) { showToast(err.message, false); }
  });
}

function openEditGEIHist(id) {
  const r = _geiHistRows.find(x => x.id === id);
  if (!r) return;
  openModal(`Edit Historical — ${escapeHtml(r.country)} ${r.year}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Country</label><input class="form-input" value="${escapeHtml(r.country || '')}" disabled style="opacity:0.6"></div>
      <div class="form-group"><label class="form-label">Year</label><input class="form-input" id="gh-year" type="number" value="${r.year}"></div>
      <div class="form-group"><label class="form-label">Index Score</label><input class="form-input" id="gh-score" type="number" step="0.01" value="${r.index_score}"></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/gei/historical/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          year:        parseInt(document.getElementById('gh-year').value),
          index_score: parseFloat(document.getElementById('gh-score').value),
        }),
      });
      showToast('Historical row updated');
      closeModal();
      _loadedSections.delete('gei');
      loadGEIData();
    } catch (err) { showToast(err.message, false); }
  });
}


function openEditGEIGroup(id) {
  const r = _geiGroupRows.find(x => x.id === id);
  if (!r) return;
  openModal(`Edit Group Historical — ${escapeHtml(r.group_name)} ${r.year}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Group Type</label>
        <select class="form-select" id="gg-type">
          <option value="region" ${r.group_type === 'region' ? 'selected' : ''}>region</option>
          <option value="income" ${r.group_type === 'income' ? 'selected' : ''}>income</option>
        </select>
      </div>
      <div class="form-group"><label class="form-label">Group Name</label><input class="form-input" id="gg-name" value="${escapeHtml(r.group_name || '')}"></div>
      <div class="form-group"><label class="form-label">Year</label><input class="form-input" id="gg-year" type="number" value="${r.year}"></div>
      <div class="form-group"><label class="form-label">Avg Score</label><input class="form-input" id="gg-score" type="number" step="0.01" value="${r.avg_score}"></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/gei/group-historical/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          group_type: document.getElementById('gg-type').value,
          group_name: document.getElementById('gg-name').value.trim(),
          year:       parseInt(document.getElementById('gg-year').value),
          avg_score:  parseFloat(document.getElementById('gg-score').value),
        }),
      });
      showToast('Group historical row updated');
      closeModal();
      _loadedSections.delete('gei');
      loadGEIData();
    } catch (err) { showToast(err.message, false); }
  });
}

function switchDataTab(tabId, btn) {
  ['gei-tab','gei-hist-tab','gei-group-tab','gei-upload-tab'].forEach(t => {
    const el = document.getElementById(t);
    if (el) el.style.display = t === tabId ? '' : 'none';
  });
  document.querySelectorAll('#sec-gei .inner-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function switchSNATab(tabId, btn) {
  ['sna-entrepreneurs-tab','sna-city-tab','sna-eso-received-tab','sna-eso-needed-tab',
   'sna-gap-tab','sna-providers-tab','sna-mentorship-tab','sna-funding-tab','sna-upload-tab'].forEach(t => {
    const el = document.getElementById(t);
    if (el) el.style.display = t === tabId ? '' : 'none';
  });
  document.querySelectorAll('#sec-sna .inner-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function openSNAUpload() {
  switchSNATab('sna-upload-tab', document.querySelectorAll('#sec-sna .inner-tab')[8]);
}

let _snaAllData = {};
let _snaEntPage = 1;
const SNA_ENT_PER_PAGE = 20;

async function loadSNAData() {
  try {
    const [entrepreneurs, cityStats, esoReceived, esoNeeded, gapAnalysis, providers, mentorship, funding] = await Promise.all([
      apiCall('/admin/sna/entrepreneurs'),
      apiCall('/admin/sna/city-stats'),
      apiCall('/admin/sna/eso-received'),
      apiCall('/admin/sna/eso-needed'),
      apiCall('/admin/sna/gap-analysis'),
      apiCall('/admin/sna/providers'),
      apiCall('/admin/sna/mentorship'),
      apiCall('/admin/sna/funding'),
    ]);

    _snaAllData.entrepreneurs = entrepreneurs?.data || entrepreneurs || [];
    _snaAllData.cityStats     = cityStats?.data    || cityStats    || [];
    _snaAllData.esoReceived   = esoReceived?.data  || esoReceived  || [];
    _snaAllData.esoNeeded     = esoNeeded?.data    || esoNeeded    || [];
    _snaAllData.gapAnalysis   = gapAnalysis?.data  || gapAnalysis  || [];
    _snaAllData.providers     = providers?.data    || providers    || [];
    _snaAllData.mentorship    = mentorship?.data   || mentorship   || [];
    _snaAllData.funding       = funding?.data      || funding      || [];

    renderSNAEntrepreneurs();
    renderSNACityStats();
    renderSNAEsoReceived();
    renderSNAEsoNeeded();
    renderSNAGapAnalysis();
    renderSNAProviders();
    renderSNAMentorship();
    renderSNAFunding();
  } catch (err) {
    showToast('Failed to load SNA data', false);
  }
}

function renderSNASimpleTable(tbodyId, rows, rowFn) {
  const el = document.getElementById(tbodyId);
  if (!el) return;
  el.innerHTML = rows.length ? rows.map(rowFn).join('') : `<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function renderSNAEntrepreneurs(filter = '') {
  let rows = _snaAllData.entrepreneurs || [];
  if (filter) rows = rows.filter(r => (r.name + r.city + r.sector + r.business).toLowerCase().includes(filter));
  const totalPages = Math.ceil(rows.length / SNA_ENT_PER_PAGE);
  const page = Math.min(_snaEntPage, totalPages || 1);
  const slice = rows.slice((page - 1) * SNA_ENT_PER_PAGE, page * SNA_ENT_PER_PAGE);
  document.getElementById('sna-ent-tbody').innerHTML = slice.length ? slice.map(r => `
    <tr>
      <td style="font-weight:600;font-size:12px;white-space:nowrap">${escapeHtml(r.name)}</td>
      <td style="font-size:11.5px">${escapeHtml(r.business || '—')}</td>
      <td style="font-size:11.5px">${escapeHtml(r.position || '—')}</td>
      <td>${escapeHtml(r.gender || '—')}</td>
      <td style="font-size:11.5px">${r.age || '—'}</td>
      <td style="font-size:11.5px">${escapeHtml(r.business_type || '—')}</td>
      <td><span class="badge badge-blue" style="font-size:9.5px">${escapeHtml(r.stage || '—')}</span></td>
      <td>${escapeHtml(r.city || '—')}</td>
      <td style="font-size:11.5px">${escapeHtml(r.sector || '—')}</td>
      <td style="font-size:11.5px">${r.co_founders || '—'}</td>
      <td style="font-size:11.5px">${r.employees || '—'}</td>
      <td style="font-size:11.5px">${r.year_established || '—'}</td>
      <td style="font-size:11.5px">${escapeHtml(r.registration_status || '—')}</td>
      <td style="font-size:11.5px">${escapeHtml(r.eso_support || '—')}</td>
      <td style="font-size:11.5px">${escapeHtml(r.peer_exchange || '—')}</td>
      <td style="font-size:11.5px">${escapeHtml(r.mentorship || '—')}</td>
      <td style="font-size:11.5px">${escapeHtml(r.external_funding || '—')}</td>
      <td style="font-size:11.5px">${r.survey_year || '—'}</td>
      <td style="font-size:11px;color:var(--text-light)">${r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit" onclick="openEditSNAEntrepreneur(${r.id})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </div>
          <div class="icon-btn delete" title="Delete" onclick="deleteSNAEntrepreneur(${r.id}, '${escapeHtml(r.name).replace(/'/g, "\\'")}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="20" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
  renderPagination('sna-ent-pagination', page, totalPages, p => { _snaEntPage = p; renderSNAEntrepreneurs(); });
}

/* ── GEI DELETE FUNCTIONS ── */

// Delete GEI Country
async function deleteGEICountry(country) {
  openModal('Delete Country', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${escapeHtml(country)}"?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete the country record from GEI data. This action cannot be undone.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/gei/countries/${encodeURIComponent(country)}`, { method: 'DELETE' });
        showToast(`Deleted: ${country}`);
        _loadedSections.delete('gei');
        loadGEIData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete GEI Historical Record
async function deleteGEIHist(id, country, year) {
  openModal('Delete Historical Record', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete ${escapeHtml(country)} (${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete the historical GEI score for ${escapeHtml(country)} from year ${year}. This action cannot be undone.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/gei/historical/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${country} ${year}`);
        _loadedSections.delete('gei');
        loadGEIData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete GEI Group Historical Record
async function deleteGEIGroup(id, groupName, year) {
  openModal('Delete Group Historical Record', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${escapeHtml(groupName)}" (${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this group historical record. This action cannot be undone.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/gei/group-historical/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${groupName} ${year}`);
        _loadedSections.delete('gei');
        loadGEIData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}


/* ── SNA DELETE FUNCTIONS ── */

// Delete Entrepreneur
async function deleteSNAEntrepreneur(id, name) {
  openModal('Delete Entrepreneur', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${name}"?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This action cannot be undone. The entrepreneur record will be permanently removed from the database.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/sna/entrepreneurs/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${name}`);
        _loadedSections.delete('sna');
        loadSNAData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete City Stat
async function deleteSNACityStat(id, city, year) {
  openModal('Delete City Stat', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete ${city} (${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete the city statistics for ${city} from year ${year}.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/sna/city-stats/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${city} ${year}`);
        _loadedSections.delete('sna');
        loadSNAData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete ESO Received
async function deleteSNAESOReceived(id, category, city, year) {
  openModal('Delete ESO Record', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${category}" (${city}, ${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this ESO support received record.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/sna/eso-received/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${category}`);
        _loadedSections.delete('sna');
        loadSNAData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete ESO Needed
async function deleteSNAESONeeded(id, category, city, year) {
  openModal('Delete ESO Record', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${category}" (${city}, ${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this ESO support needed record.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/sna/eso-needed/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${category}`);
        _loadedSections.delete('sna');
        loadSNAData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete Gap Analysis
async function deleteSNAGap(id, category, city, year) {
  openModal('Delete Gap Analysis', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete Gap Analysis for "${category}" (${city}, ${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this gap analysis record.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/sna/gap-analysis/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${category}`);
        _loadedSections.delete('sna');
        loadSNAData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete ESO Provider
async function deleteSNAProvider(id, esoName, city, year) {
  openModal('Delete ESO Provider', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${esoName}" (${city}, ${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this ESO provider record.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/sna/providers/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${esoName}`);
        _loadedSections.delete('sna');
        loadSNAData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete Mentorship Benefit
async function deleteSNAMentorship(id, benefit, city, year) {
  openModal('Delete Mentorship Record', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${benefit}" (${city}, ${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this mentorship benefit record.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/sna/mentorship/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${benefit}`);
        _loadedSections.delete('sna');
        loadSNAData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Delete External Funding
async function deleteSNAFunding(id, fundingType, city, year) {
  openModal('Delete Funding Record', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${fundingType}" (${city}, ${year})?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this external funding record.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/sna/funding/${id}`, { method: 'DELETE' });
        showToast(`Deleted: ${fundingType}`);
        _loadedSections.delete('sna');
        loadSNAData();
        closeModal();
      } catch (err) { showToast(err.message, false); }
    }, 'Delete');
}

// Helper function to escape HTML to prevent XSS
function escapeHtml(str) {
  if (!str) return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── Shared pencil icon ──────────────────────────────────────────────
const PENCIL_ICON = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;

// ── 1. City Stats ───────────────────────────────────────────────────
function renderSNACityStats() {
  const rows = _snaAllData.cityStats || [];
  document.getElementById('sna-city-tbody').innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td>${r.survey_year}</td>
      <td style="font-weight:600">${r.city}</td>
      <td>${r.latitude || '—'}</td>
      <td>${r.longitude || '—'}</td>
      <td>${r.total_entrepreneurs}</td>
      <td>${r.registered}</td>
      <td>${r.not_registered}</td>
      <td>${r.mentorship_received}</td>
      <td>${r.peer_exchange}</td>
      <td>${r.external_funding_received}</td>
      <td><div class="action-btns">
        <div class="icon-btn edit" title="Edit" onclick="openEditSNACityStat(${r.id})">${PENCIL_ICON}</div>
        <div class="icon-btn delete" title="Delete" onclick="deleteSNACityStat(${r.id}, '${r.city}', ${r.survey_year})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </div>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function openEditSNACityStat(id) {
  const r = (_snaAllData.cityStats || []).find(x => x.id === id);
  if (!r) return;
  
  // Open modal with the form
  openModal(`Edit City Stat — ${r.city} ${r.survey_year}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="cs-year" type="number" value="${r.survey_year}"></div>
      <div class="form-group"><label class="form-label">City</label><input class="form-input" id="cs-city" value="${r.city || ''}"></div>
      <div class="form-group"><label class="form-label">Latitude</label><input class="form-input" id="cs-lat" type="number" step="0.000001" value="${r.latitude || ''}"></div>
      <div class="form-group"><label class="form-label">Longitude</label><input class="form-input" id="cs-lng" type="number" step="0.000001" value="${r.longitude || ''}"></div>
      <div class="form-group"><label class="form-label">Total Entrepreneurs</label><input class="form-input" id="cs-total" type="number" value="${r.total_entrepreneurs || 0}"></div>
      <div class="form-group"><label class="form-label">Registered</label><input class="form-input" id="cs-reg" type="number" value="${r.registered || 0}"></div>
      <div class="form-group"><label class="form-label">Not Registered</label><input class="form-input" id="cs-noreg" type="number" value="${r.not_registered || 0}"></div>
      <div class="form-group"><label class="form-label">No Answer</label><input class="form-input" id="cs-noanswer" type="number" value="${r.no_answer || 0}"></div>
      <div class="form-group"><label class="form-label">Ideation/Prototype</label><input class="form-input" id="cs-ideation" type="number" value="${r.ideation_prototype || 0}"></div>
      <div class="form-group"><label class="form-label">Early Operational</label><input class="form-input" id="cs-early" type="number" value="${r.early_operational || 0}"></div>
      <div class="form-group"><label class="form-label">Scaling</label><input class="form-input" id="cs-scaling" type="number" value="${r.scaling || 0}"></div>
      <div class="form-group"><label class="form-label">Innovative Venture</label><input class="form-input" id="cs-innov" type="number" value="${r.innovative_venture || 0}"></div>
      <div class="form-group"><label class="form-label">Livelihood Sustaining</label><input class="form-input" id="cs-livelihood" type="number" value="${r.livelihood_sustaining || 0}"></div>
      <div class="form-group"><label class="form-label">Social Business</label><input class="form-input" id="cs-social" type="number" value="${r.social_business || 0}"></div>
      <div class="form-group"><label class="form-label">Traditional Business</label><input class="form-input" id="cs-trad" type="number" value="${r.traditional_business || 0}"></div>
      <div class="form-group"><label class="form-label">Mentorship Received</label><input class="form-input" id="cs-mentor" type="number" value="${r.mentorship_received || 0}"></div>
      <div class="form-group"><label class="form-label">Peer Exchange</label><input class="form-input" id="cs-peer" type="number" value="${r.peer_exchange || 0}"></div>
      <div class="form-group"><label class="form-label">External Funding</label><input class="form-input" id="cs-extfund" type="number" value="${r.external_funding_received || 0}"></div>
    </div>`,
    // This is the confirmation function that runs when Save is clicked
    async function() {
      try {
        const payload = {
          survey_year: parseInt(document.getElementById('cs-year').value),
          city: document.getElementById('cs-city').value.trim(),
          latitude: parseFloat(document.getElementById('cs-lat').value) || null,
          longitude: parseFloat(document.getElementById('cs-lng').value) || null,
          total_entrepreneurs: parseInt(document.getElementById('cs-total').value) || 0,
          registered: parseInt(document.getElementById('cs-reg').value) || 0,
          not_registered: parseInt(document.getElementById('cs-noreg').value) || 0,
          no_answer: parseInt(document.getElementById('cs-noanswer').value) || 0,
          ideation_prototype: parseInt(document.getElementById('cs-ideation').value) || 0,
          early_operational: parseInt(document.getElementById('cs-early').value) || 0,
          scaling: parseInt(document.getElementById('cs-scaling').value) || 0,
          innovative_venture: parseInt(document.getElementById('cs-innov').value) || 0,
          livelihood_sustaining: parseInt(document.getElementById('cs-livelihood').value) || 0,
          social_business: parseInt(document.getElementById('cs-social').value) || 0,
          traditional_business: parseInt(document.getElementById('cs-trad').value) || 0,
          mentorship_received: parseInt(document.getElementById('cs-mentor').value) || 0,
          peer_exchange: parseInt(document.getElementById('cs-peer').value) || 0,
          external_funding_received: parseInt(document.getElementById('cs-extfund').value) || 0,
        };
        
        await apiCall(`/admin/sna/city-stats/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('City stat updated successfully');
        closeModal();
        _loadedSections.delete('sna');
        loadSNAData();
      } catch (err) { 
        showToast(err.message || 'Update failed', false);
      }
    },
    'Save Changes' // Confirm button label
  );
}

// ── 2. ESO Support Received ─────────────────────────────────────────
function renderSNAEsoReceived() {
  const rows = _snaAllData.esoReceived || [];
  document.getElementById('sna-eso-received-tbody').innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td>${r.survey_year}</td>
      <td>${r.city}</td>
      <td>${r.support_category}</td>
      <td>${r.count}</td>
      <td><div class="action-btns">
        <div class="icon-btn edit" title="Edit" onclick="openEditSNAEsoReceived(${r.id})">${PENCIL_ICON}</div>
        <div class="icon-btn delete" title="Delete" onclick="deleteSNAESOReceived(${r.id}, '${r.support_category}', '${r.city}', ${r.survey_year})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </div>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function openEditSNAEsoReceived(id) {
  const r = (_snaAllData.esoReceived || []).find(x => x.id === id);
  if (!r) return;
  openModal(`Edit ESO Received — ${r.city} ${r.survey_year}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="er-year" type="number" value="${r.survey_year}"></div>
      <div class="form-group"><label class="form-label">City</label><input class="form-input" id="er-city" value="${r.city || ''}"></div>
      <div class="form-group full"><label class="form-label">Support Category</label><input class="form-input" id="er-cat" value="${r.support_category || ''}"></div>
      <div class="form-group"><label class="form-label">Count</label><input class="form-input" id="er-count" type="number" value="${r.count || 0}"></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/sna/eso-received/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          survey_year: parseInt(document.getElementById('er-year').value),
          city: document.getElementById('er-city').value.trim(),
          support_category: document.getElementById('er-cat').value.trim(),
          count: parseInt(document.getElementById('er-count').value),
        }),
      });
      showToast('ESO received updated');
      closeModal();
      _loadedSections.delete('sna');
      loadSNAData();
    } catch (err) { showToast(err.message, false); }
  });
}

// ── 3. ESO Support Needed ───────────────────────────────────────────
function renderSNAEsoNeeded() {
  const rows = _snaAllData.esoNeeded || [];
  document.getElementById('sna-eso-needed-tbody').innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td>${r.survey_year}</td>
      <td>${r.city}</td>
      <td>${r.support_category}</td>
      <td>${r.count}</td>
      <td><div class="action-btns">
        <div class="icon-btn edit" title="Edit" onclick="openEditSNAEsoNeeded(${r.id})">${PENCIL_ICON}</div>
        <div class="icon-btn delete" title="Delete" onclick="deleteSNAESONeeded(${r.id}, '${r.support_category}', '${r.city}', ${r.survey_year})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </div>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function openEditSNAEsoNeeded(id) {
  const r = (_snaAllData.esoNeeded || []).find(x => x.id === id);
  if (!r) return;
  openModal(`Edit ESO Needed — ${r.city} ${r.survey_year}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="en-year" type="number" value="${r.survey_year}"></div>
      <div class="form-group"><label class="form-label">City</label><input class="form-input" id="en-city" value="${r.city || ''}"></div>
      <div class="form-group full"><label class="form-label">Support Category</label><input class="form-input" id="en-cat" value="${r.support_category || ''}"></div>
      <div class="form-group"><label class="form-label">Count</label><input class="form-input" id="en-count" type="number" value="${r.count || 0}"></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/sna/eso-needed/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          survey_year: parseInt(document.getElementById('en-year').value),
          city: document.getElementById('en-city').value.trim(),
          support_category: document.getElementById('en-cat').value.trim(),
          count: parseInt(document.getElementById('en-count').value),
        }),
      });
      showToast('ESO needed updated');
      closeModal();
      _loadedSections.delete('sna');
      loadSNAData();
    } catch (err) { showToast(err.message, false); }
  });
}

// ── 4. Gap Analysis ─────────────────────────────────────────────────
function renderSNAGapAnalysis() {
  const rows = _snaAllData.gapAnalysis || [];
  document.getElementById('sna-gap-tbody').innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td>${r.survey_year}</td>
      <td>${r.city}</td>
      <td>${r.support_category}</td>
      <td>${r.delivered_count}</td>
      <td>${r.needed_count}</td>
      <td><div class="action-btns">
        <div class="icon-btn edit" title="Edit" onclick="openEditSNAGap(${r.id})">${PENCIL_ICON}</div>
        <div class="icon-btn delete" title="Delete" onclick="deleteSNAGap(${r.id}, '${r.support_category}', '${r.city}', ${r.survey_year})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </div>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function openEditSNAGap(id) {
  const r = (_snaAllData.gapAnalysis || []).find(x => x.id === id);
  if (!r) return;
  openModal(`Edit Gap Analysis — ${r.city} ${r.survey_year}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="ga-year" type="number" value="${r.survey_year}"></div>
      <div class="form-group"><label class="form-label">City</label><input class="form-input" id="ga-city" value="${r.city || ''}"></div>
      <div class="form-group full"><label class="form-label">Support Category</label><input class="form-input" id="ga-cat" value="${r.support_category || ''}"></div>
      <div class="form-group"><label class="form-label">Delivered Count</label><input class="form-input" id="ga-delivered" type="number" value="${r.delivered_count || 0}"></div>
      <div class="form-group"><label class="form-label">Needed Count</label><input class="form-input" id="ga-needed" type="number" value="${r.needed_count || 0}"></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/sna/gap-analysis/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          survey_year: parseInt(document.getElementById('ga-year').value),
          city: document.getElementById('ga-city').value.trim(),
          support_category: document.getElementById('ga-cat').value.trim(),
          delivered_count: parseInt(document.getElementById('ga-delivered').value),
          needed_count: parseInt(document.getElementById('ga-needed').value),
        }),
      });
      showToast('Gap analysis updated');
      closeModal();
      _loadedSections.delete('sna');
      loadSNAData();
    } catch (err) { showToast(err.message, false); }
  });
}

// ── 5. ESO Providers ────────────────────────────────────────────────
function renderSNAProviders() {
  const rows = _snaAllData.providers || [];
  document.getElementById('sna-providers-tbody').innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td>${r.survey_year}</td>
      <td>${r.city}</td>
      <td style="font-weight:600">${r.eso_name}</td>
      <td>${r.reach_count}</td>
      <td><div class="action-btns">
        <div class="icon-btn edit" title="Edit" onclick="openEditSNAProvider(${r.id})">${PENCIL_ICON}</div>
        <div class="icon-btn delete" title="Delete" onclick="deleteSNAProvider(${r.id}, '${r.eso_name}', '${r.city}', ${r.survey_year})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </div>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function openEditSNAProvider(id) {
  const r = (_snaAllData.providers || []).find(x => x.id === id);
  if (!r) return;
  openModal(`Edit ESO Provider — ${r.eso_name}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="ep-year" type="number" value="${r.survey_year}"></div>
      <div class="form-group"><label class="form-label">City</label><input class="form-input" id="ep-city" value="${r.city || ''}"></div>
      <div class="form-group full"><label class="form-label">ESO Name</label><input class="form-input" id="ep-name" value="${r.eso_name || ''}"></div>
      <div class="form-group"><label class="form-label">Reach Count</label><input class="form-input" id="ep-reach" type="number" value="${r.reach_count || 0}"></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/sna/providers/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          survey_year: parseInt(document.getElementById('ep-year').value),
          city: document.getElementById('ep-city').value.trim(),
          eso_name: document.getElementById('ep-name').value.trim(),
          reach_count: parseInt(document.getElementById('ep-reach').value),
        }),
      });
      showToast('ESO provider updated');
      closeModal();
      _loadedSections.delete('sna');
      loadSNAData();
    } catch (err) { showToast(err.message, false); }
  });
}

// ── 6. Mentorship Benefits ──────────────────────────────────────────
function renderSNAMentorship() {
  const rows = _snaAllData.mentorship || [];
  document.getElementById('sna-mentorship-tbody').innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td>${r.survey_year}</td>
      <td>${r.city}</td>
      <td>${r.benefit}</td>
      <td>${r.count}</td>
      <td><div class="action-btns">
        <div class="icon-btn edit" title="Edit" onclick="openEditSNAMentorship(${r.id})">${PENCIL_ICON}</div>
        <div class="icon-btn delete" title="Delete" onclick="deleteSNAMentorship(${r.id}, '${r.benefit}', '${r.city}', ${r.survey_year})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </div>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function openEditSNAMentorship(id) {
  const r = (_snaAllData.mentorship || []).find(x => x.id === id);
  if (!r) return;
  openModal(`Edit Mentorship — ${r.city} ${r.survey_year}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="mb-year" type="number" value="${r.survey_year}"></div>
      <div class="form-group"><label class="form-label">City</label><input class="form-input" id="mb-city" value="${r.city || ''}"></div>
      <div class="form-group full"><label class="form-label">Benefit</label><input class="form-input" id="mb-benefit" value="${r.benefit || ''}"></div>
      <div class="form-group"><label class="form-label">Count</label><input class="form-input" id="mb-count" type="number" value="${r.count || 0}"></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/sna/mentorship/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          survey_year: parseInt(document.getElementById('mb-year').value),
          city: document.getElementById('mb-city').value.trim(),
          benefit: document.getElementById('mb-benefit').value.trim(),
          count: parseInt(document.getElementById('mb-count').value),
        }),
      });
      showToast('Mentorship updated');
      closeModal();
      _loadedSections.delete('sna');
      loadSNAData();
    } catch (err) { showToast(err.message, false); }
  });
}

// ── 7. External Funding ─────────────────────────────────────────────
function renderSNAFunding() {
  const rows = _snaAllData.funding || [];
  document.getElementById('sna-funding-tbody').innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td>${r.survey_year}</td>
      <td>${r.city}</td>
      <td>${r.funding_type}</td>
      <td>${r.count}</td>
      <td>${r.business_count}</td>
      <td><div class="action-btns">
        <div class="icon-btn edit" title="Edit" onclick="openEditSNAFunding(${r.id})">${PENCIL_ICON}</div>
        <div class="icon-btn delete" title="Delete" onclick="deleteSNAFunding(${r.id}, '${r.funding_type}', '${r.city}', ${r.survey_year})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </div>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>`;
}

function openEditSNAFunding(id) {
  const r = (_snaAllData.funding || []).find(x => x.id === id);
  if (!r) return;
  openModal(`Edit External Funding — ${r.city} ${r.survey_year}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="ef-year" type="number" value="${r.survey_year}"></div>
      <div class="form-group"><label class="form-label">City</label><input class="form-input" id="ef-city" value="${r.city || ''}"></div>
      <div class="form-group full"><label class="form-label">Funding Type</label><input class="form-input" id="ef-type" value="${r.funding_type || ''}"></div>
      <div class="form-group"><label class="form-label">Count</label><input class="form-input" id="ef-count" type="number" value="${r.count || 0}"></div>
      <div class="form-group"><label class="form-label">Business Count</label><input class="form-input" id="ef-bizcount" type="number" value="${r.business_count || 0}"></div>
    </div>`, async () => {
    try {
      await apiCall(`/admin/sna/funding/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          survey_year: parseInt(document.getElementById('ef-year').value),
          city: document.getElementById('ef-city').value.trim(),
          funding_type: document.getElementById('ef-type').value.trim(),
          count: parseInt(document.getElementById('ef-count').value),
          business_count: parseInt(document.getElementById('ef-bizcount').value),
        }),
      });
      showToast('Funding updated');
      closeModal();
      _loadedSections.delete('sna');
      loadSNAData();
    } catch (err) { showToast(err.message, false); }
  });
}

function filterSNAEntrepreneurs() {
  _snaEntPage = 1;
  renderSNAEntrepreneurs(document.getElementById('sna-ent-search').value.toLowerCase());
}

function openEditSNAEntrepreneur(id) {
  const r = (_snaAllData.entrepreneurs || []).find(x => x.id === id);
  if (!r) return;
  openModal(`Edit Entrepreneur — ${escapeHtml(r.name)}`, `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Name</label><input class="form-input" id="se-name" value="${escapeHtml(r.name || '')}"></div>
      <div class="form-group"><label class="form-label">Business</label><input class="form-input" id="se-business" value="${escapeHtml(r.business || '')}"></div>
      <div class="form-group"><label class="form-label">Position</label><input class="form-input" id="se-position" value="${escapeHtml(r.position || '')}"></div>
      <div class="form-group"><label class="form-label">Gender</label><input class="form-input" id="se-gender" value="${escapeHtml(r.gender || '')}"></div>
      <div class="form-group"><label class="form-label">Age</label><input class="form-input" id="se-age" value="${escapeHtml(r.age || '')}"></div>
      <div class="form-group"><label class="form-label">Business Type</label><input class="form-input" id="se-biz-type" value="${escapeHtml(r.business_type || '')}"></div>
      <div class="form-group"><label class="form-label">Stage</label><input class="form-input" id="se-stage" value="${escapeHtml(r.stage || '')}"></div>
      <div class="form-group"><label class="form-label">City</label><input class="form-input" id="se-city" value="${escapeHtml(r.city || '')}"></div>
      <div class="form-group"><label class="form-label">Sector</label><input class="form-input" id="se-sector" value="${escapeHtml(r.sector || '')}"></div>
      <div class="form-group"><label class="form-label">Co-founders</label><input class="form-input" id="se-cofounders" value="${escapeHtml(r.co_founders || '')}"></div>
      <div class="form-group"><label class="form-label">Employees</label><input class="form-input" id="se-employees" value="${escapeHtml(r.employees || '')}"></div>
      <div class="form-group"><label class="form-label">Year Established</label><input class="form-input" id="se-yearest" value="${escapeHtml(r.year_established || '')}"></div>
      <div class="form-group"><label class="form-label">Registration</label><input class="form-input" id="se-reg" value="${escapeHtml(r.registration_status || '')}"></div>
      <div class="form-group"><label class="form-label">ESO Support</label><input class="form-input" id="se-eso" value="${escapeHtml(r.eso_support || '')}"></div>
      <div class="form-group"><label class="form-label">Peer Exchange</label><input class="form-input" id="se-peer" value="${escapeHtml(r.peer_exchange || '')}"></div>
      <div class="form-group"><label class="form-label">Mentorship</label><input class="form-input" id="se-mentorship" value="${escapeHtml(r.mentorship || '')}"></div>
      <div class="form-group"><label class="form-label">External Funding</label><input class="form-input" id="se-extfund" value="${escapeHtml(r.external_funding || '')}"></div>
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="se-year" type="number" value="${r.survey_year || ''}"></div>
    </div>
    `, async () => {
    try {
      await apiCall(`/admin/sna/entrepreneurs/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name:                document.getElementById('se-name').value.trim(),
          business:            document.getElementById('se-business').value.trim(),
          position:            document.getElementById('se-position').value.trim(),
          gender:              document.getElementById('se-gender').value.trim(),
          age:                 document.getElementById('se-age').value.trim(),
          business_type:       document.getElementById('se-biz-type').value.trim(),
          stage:               document.getElementById('se-stage').value.trim(),
          city:                document.getElementById('se-city').value.trim(),
          sector:              document.getElementById('se-sector').value.trim(),
          co_founders:         document.getElementById('se-cofounders').value.trim(),
          employees:           document.getElementById('se-employees').value.trim(),
          year_established:    document.getElementById('se-yearest').value.trim(),
          registration_status: document.getElementById('se-reg').value.trim(),
          eso_support:         document.getElementById('se-eso').value.trim(),
          peer_exchange:       document.getElementById('se-peer').value.trim(),
          mentorship:          document.getElementById('se-mentorship').value.trim(),
          external_funding:    document.getElementById('se-extfund').value.trim(),
          survey_year:         parseInt(document.getElementById('se-year').value),
        }),
      });
      showToast('Entrepreneur updated');
      closeModal();
      _loadedSections.delete('sna');
      loadSNAData();
    } catch (err) { showToast(err.message, false); }
  });
}

async function uploadSNACSV2() {
  const file = _csvFiles['sna2'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const year = document.getElementById('sna-upload-year2').value;
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna');
  fd.append('year', year);
  try {
    await apiUpload('/admin/upload-csv', fd);
    showToast(`SNA CSV uploaded for year ${year}!`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}

async function refreshGEI() {
  _loadedSections.delete('gei');
  await loadGEIData();
  showToast('GEI & SNA data refreshed');
}

function openGEIUpload() {
  // Find the Upload CSV tab by text content
  const tabs = document.querySelectorAll('#sec-gei .inner-tab');
  for (let i = 0; i < tabs.length; i++) {
    if (tabs[i].textContent.trim() === 'Upload CSV') {
      switchDataTab('gei-upload-tab', tabs[i]);
      break;
    }
  }
}

// CSV preview
let _csvFiles = {};
function previewCSV(input, type) {
  const file = input.files[0];
  if (!file) return;
  _csvFiles[type] = file;
  const reader = new FileReader();
  reader.onload = e => {
    const lines = e.target.result.split('\n').slice(0, 4);
    const previewDiv = document.getElementById(`${type}-csv-preview`);
    if (previewDiv) {
      previewDiv.innerHTML = `
        <div style="background:rgba(26,107,181,0.04);border:1px solid rgba(26,107,181,0.12);border-radius:8px;padding:8px 10px;font-size:10px;font-family:monospace;overflow-x:auto;white-space:nowrap;color:var(--text-mid)">
          ${lines.map(l => `<div>${l.substring(0, 100)}${l.length > 100 ? '...' : ''}</div>`).join('')}
          <div style="color:var(--text-light);margin-top:4px">${file.name} (${(file.size/1024).toFixed(1)} KB)</div>
        </div>`;
    }
  };
  reader.readAsText(file);
}

async function uploadGEICSV() {
  const file = _csvFiles['gei'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'gei');
  try {
    await apiUpload('/admin/upload-csv', fd);
    showToast('GEI CSV uploaded and data refreshed!');
    _loadedSections.delete('gei');
    loadGEIData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadSNACSV() {
  const file = _csvFiles['sna'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const year = document.getElementById('sna-upload-year').value;
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna');
  fd.append('year', year);
  try {
    await apiUpload('/admin/upload-csv', fd);
    showToast(`SNA CSV uploaded for year ${year}!`);
    _loadedSections.delete('gei');
    loadGEIData();
  } catch (err) { showToast(err.message, false); }
}




/* ── CSV TEMPLATE DOWNLOADS ── */
function downloadTemplate(tableName) {
  const templates = {
    // GEI Templates
    gei_countries: {
      filename: 'gei_countries_template.csv',
      headers: ['country', 'region', 'income', 'index_score', 'economic', 'human_capital', 'connectedness', 'governance', 'market_potential'],
      example: ['Cambodia', 'East Asia & Pacific', 'Lower middle income', '58.5', '65.2', '48.3', '52.1', '61.4', '54.7']
    },
    gei_historical: {
      filename: 'gei_historical_template.csv',
      headers: ['country', 'year', 'index_score'],
      example: ['Cambodia', '2023', '56.2']
    },
    gei_group_historical: {
      filename: 'gei_group_historical_template.csv',
      headers: ['group_type', 'group_name', 'year', 'avg_score'],
      example: ['region', 'Southeast Asia', '2023', '62.5']
    },
    // SNA Templates
    sna_entrepreneurs: {
      filename: 'sna_entrepreneurs_template.csv',
      headers: ['name', 'business', 'position', 'gender', 'age', 'business_type', 'stage', 'city', 'sector', 'registration_status', 'eso_support', 'peer_exchange', 'mentorship', 'external_funding', 'survey_year'],
      example: ['Sophea Chan', 'Digital Solutions', 'Founder', 'Female', '35', 'Technology', 'Scaling', 'Phnom Penh', 'IT', 'Registered', 'Yes', 'Yes', 'Yes', 'Yes', '2024']
    },
    sna_city_stats: {
      filename: 'sna_city_stats_template.csv',
      headers: ['survey_year', 'city', 'total_entrepreneurs', 'registered', 'not_registered', 'no_answer', 'ideation_prototype', 'early_operational', 'scaling', 'innovative_venture', 'livelihood_sustaining', 'social_business', 'traditional_business', 'mentorship_received', 'peer_exchange', 'external_funding_received'],
      example: ['2024', 'Phnom Penh', '150', '120', '25', '5', '30', '45', '35', '20', '15', '10', '25', '80', '70', '45']
    },
    sna_eso_support_received: {
      filename: 'sna_eso_received_template.csv',
      headers: ['survey_year', 'city', 'support_category', 'count'],
      example: ['2024', 'Phnom Penh', 'Business Advisory', '45']
    },
    sna_eso_support_needed: {
      filename: 'sna_eso_needed_template.csv',
      headers: ['survey_year', 'city', 'support_category', 'count'],
      example: ['2024', 'Phnom Penh', 'Access to Finance', '60']
    },
    sna_eso_gap_analysis: {
      filename: 'sna_gap_analysis_template.csv',
      headers: ['survey_year', 'city', 'support_category', 'delivered_count', 'needed_count'],
      example: ['2024', 'Phnom Penh', 'Mentorship', '80', '95']
    },
    sna_eso_providers: {
      filename: 'sna_providers_template.csv',
      headers: ['survey_year', 'city', 'eso_name', 'reach_count'],
      example: ['2024', 'Phnom Penh', 'Khmer Enterprise', '120']
    },
    sna_mentorship_benefits: {
      filename: 'sna_mentorship_template.csv',
      headers: ['survey_year', 'city', 'benefit', 'count'],
      example: ['2024', 'Phnom Penh', 'Strategic Guidance', '65']
    },
    sna_external_funding: {
      filename: 'sna_funding_template.csv',
      headers: ['survey_year', 'city', 'funding_type', 'count', 'business_count'],
      example: ['2024', 'Phnom Penh', 'Grant', '30', '25']
    }
  };

  const template = templates[tableName];
  if (!template) {
    showToast('Template not found', false);
    return;
  }

  const csvContent = [template.headers.join(','), template.example.join(',')].join('\n');
  downloadBlob(csvContent, template.filename, 'text/csv');
  showToast(`Downloaded ${template.filename}`);
}

/* ── GEI UPLOAD FUNCTIONS ── */
async function uploadGEICSV() {
  const file = _csvFiles['gei'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'gei_countries');
  fd.append('year', document.getElementById('gei-upload-year').value);
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`GEI Countries: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('gei');
    loadGEIData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadGEIHistoricalCSV() {
  const file = _csvFiles['gei_hist'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'gei_historical');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`GEI Historical: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('gei');
    loadGEIData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadGEIGroupHistoricalCSV() {
  const file = _csvFiles['gei_group'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'gei_group_historical');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`GEI Group Historical: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('gei');
    loadGEIData();
  } catch (err) { showToast(err.message, false); }
}

/* ── SNA UPLOAD FUNCTIONS ── */
async function uploadSNAEntrepreneursCSV() {
  const file = _csvFiles['sna_ent'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna_entrepreneurs');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`Entrepreneurs: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadSNACityStatsCSV() {
  const file = _csvFiles['sna_city'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna_city_stats');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`City Stats: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadSNAESOReceivedCSV() {
  const file = _csvFiles['sna_eso_rec'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna_eso_support_received');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`ESO Received: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadSNAESONeededCSV() {
  const file = _csvFiles['sna_eso_need'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna_eso_support_needed');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`ESO Needed: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadSNAGapAnalysisCSV() {
  const file = _csvFiles['sna_gap'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna_eso_gap_analysis');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`Gap Analysis: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadSNAProvidersCSV() {
  const file = _csvFiles['sna_prov'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna_eso_providers');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`ESO Providers: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadSNAMentorshipCSV() {
  const file = _csvFiles['sna_mentor'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna_mentorship_benefits');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`Mentorship Benefits: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}

async function uploadSNAFundingCSV() {
  const file = _csvFiles['sna_fund'];
  if (!file) { showToast('Please select a CSV file first', false); return; }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', 'sna_external_funding');
  try {
    const result = await apiUpload('/admin/upload-csv-table', fd);
    showToast(`External Funding: ${result.inserted} rows inserted/updated`);
    _loadedSections.delete('sna');
    loadSNAData();
  } catch (err) { showToast(err.message, false); }
}





/* ═══════════════════════════════════════════════════════════════════
   ECOSYSTEM TRACK MANAGEMENT
═══════════════════════════════════════════════════════════════════ */

let _ecosystemOrgs = [];
let _ecosystemProgrammes = [];
let _ecosystemIndicators = [];
let _ecosystemProvinces = [];

// ── Navigation / Tab Switching ──────────────────────────────────

function switchEcosystemTab(tabId, btn) {
  const tabs = ['ecosystem-orgs', 'ecosystem-programmes', 'ecosystem-indicators', 'ecosystem-provinces'];
  tabs.forEach(t => {
    const el = document.getElementById(t);
    if (el) el.style.display = t === tabId ? '' : 'none';
  });
  document.querySelectorAll('#sec-ecosystem .inner-tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  
  // Render the appropriate content when switching tabs
  if (tabId === 'ecosystem-orgs') {
    renderEcosystemOrgs();
  } else if (tabId === 'ecosystem-programmes') {
    renderEcosystemProgrammes();
  } else if (tabId === 'ecosystem-indicators') {
    renderEcosystemIndicators();
  } else if (tabId === 'ecosystem-provinces') {
    renderEcosystemProvinces();
  }
}

// ── Load Ecosystem Data ──────────────────────────────────────────

async function loadEcosystemData() {
  try {
    const data = await apiCall('/ecosystem/all-data');
    if (!data) return;
    
    _ecosystemOrgs = data.organizations || [];
    _ecosystemProgrammes = data.programmes || [];
    _ecosystemIndicators = data.indicators || [];
    _ecosystemProvinces = data.provinces || [];
    
    renderEcosystemOrgs();
    renderEcosystemProgrammes();
    renderEcosystemIndicators();
    renderEcosystemProvinces();  // ← ADD THIS LINE
    populateEcosystemFilters();
  } catch (err) {
    showToast('Failed to load ecosystem data', false);
  }
}

// ── Populate Filters ─────────────────────────────────────────────

function populateEcosystemFilters() {
  // Organization filter for programmes
  const orgFilter = document.getElementById('ecosystem-prog-org-filter');
  if (orgFilter) {
    const currentVal = orgFilter.value;
    orgFilter.innerHTML = '<option value="">All Organizations</option>';
    _ecosystemOrgs.forEach(o => {
      orgFilter.innerHTML += `<option value="${o.id}">${o.short}</option>`;
    });
    orgFilter.value = currentVal;
  }
  
  // Organization filter for indicators
  const indOrgFilter = document.getElementById('ecosystem-ind-org-filter');
  if (indOrgFilter) {
    const currentVal = indOrgFilter.value;
    indOrgFilter.innerHTML = '<option value="">All Organizations</option>';
    _ecosystemOrgs.forEach(o => {
      indOrgFilter.innerHTML += `<option value="${o.id}">${o.short}</option>`;
    });
    indOrgFilter.value = currentVal;
  }
}

// ── Render Organizations ─────────────────────────────────────────

function renderEcosystemOrgs() {
  const tbody = document.getElementById('ecosystem-org-tbody');
  document.getElementById('ecosystem-org-count').textContent = `${_ecosystemOrgs.length} organizations`;
  
  tbody.innerHTML = _ecosystemOrgs.length ? _ecosystemOrgs.map(o => `
    <tr>
      <td style="font-weight:600;font-size:12px">${o.id}</td>
      <td>
        <img src="images/${o.img}" alt="${o.short}" style="width:32px;height:32px;object-fit:contain;border-radius:6px;background:#f5f5f5;padding:4px;" onerror="this.style.display='none'">
      </td>
      <td style="font-weight:600">${escapeHtml(o.name)}</td>
      <td><span class="badge badge-blue">${o.short}</span></td>
      <td style="font-size:12px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(o.role)}</td>
      <td>${o.outcome_job_creation ? o.outcome_job_creation.toLocaleString() : '—'}</td>
      <td>${o.outcome_revenue_growth ? '$' + o.outcome_revenue_growth.toLocaleString() : '—'}</td>
      <td>${o.outcome_private_capital ? '$' + o.outcome_private_capital.toLocaleString() : '—'}</td>
      <td style="font-size:11px">${o.outcome_sdg_contribution || '—'}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit" onclick="openEditEcosystemOrg('${o.id}')">
            ${PENCIL_ICON}
          </div>
          <div class="icon-btn delete" title="Delete" onclick="deleteEcosystemOrg('${o.id}', '${escapeHtml(o.name)}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
      </td>
    </tr>
  `).join('') : `<tr><td colspan="10" style="text-align:center;padding:32px;color:var(--text-light)">No organizations found</td></tr>`;
}

// ── Render Programmes ────────────────────────────────────────────

function renderEcosystemProgrammes(filter = '') {
  const search = (document.getElementById('ecosystem-prog-search')?.value || '').toLowerCase();
  const statusFilter = document.getElementById('ecosystem-prog-status-filter')?.value || '';
  const orgFilter = document.getElementById('ecosystem-prog-org-filter')?.value || '';
  
  let rows = _ecosystemProgrammes.filter(p => {
    const matchSearch = !search || 
      p.name.toLowerCase().includes(search) || 
      (p.org_name || '').toLowerCase().includes(search);
    const matchStatus = !statusFilter || p.status === statusFilter;
    const matchOrg = !orgFilter || p.org_id === orgFilter;
    return matchSearch && matchStatus && matchOrg;
  });
  
  document.getElementById('ecosystem-prog-count').textContent = `${rows.length} programmes`;
  
  const tbody = document.getElementById('ecosystem-prog-tbody');
  tbody.innerHTML = rows.length ? rows.map(p => `
    <tr>
      <td style="font-weight:600;font-size:12px">${p.id}</td>
      <td style="font-weight:600;font-size:12px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</td>
      <td>
        <div style="display:flex;align-items:center;gap:6px">
          ${_ecosystemOrgs.find(o => o.id === p.org_id) 
            ? `<img src="images/${_ecosystemOrgs.find(o => o.id === p.org_id).img}" style="width:20px;height:20px;object-fit:contain;">` 
            : ''}
          <span style="font-size:12px">${escapeHtml(p.org_name || p.org_id)}</span>
        </div>
      </td>
      <td>${p.funding_disclosed !== false ? (p.funding ? '$' + p.funding.toLocaleString() : '—') : '<span class="badge badge-gray" style="font-size:9px">Not disclosed</span>'}</td>
      <td style="font-size:12px">${p.start_year}${p.end_year ? '–' + p.end_year : ''}</td>
      <td><span class="badge ${p.status === 'Ongoing' ? 'badge-green' : p.status === 'Planned' ? 'badge-blue' : p.status === 'Completed' ? 'badge-amber' : 'badge-red'}">${p.status || '—'}</span></td>
      <td style="font-size:11px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${(p.domains || []).join(', ')}</td>
      <td style="font-size:11px;max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${(p.geography || []).join(', ')}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit" onclick="openEditEcosystemProgramme('${p.id}')">
            ${PENCIL_ICON}
          </div>
          <div class="icon-btn delete" title="Delete" onclick="deleteEcosystemProgramme('${p.id}', '${escapeHtml(p.name)}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
      </td>
    </tr>
  `).join('') : `<tr><td colspan="9" style="text-align:center;padding:32px;color:var(--text-light)">No programmes found</td></tr>`;
}

function filterEcosystemProgrammes() {
  renderEcosystemProgrammes();
}

// ── Render Indicators ────────────────────────────────────────────

function renderEcosystemIndicators() {
  const typeFilter = document.getElementById('ecosystem-ind-type-filter')?.value || '';
  const orgFilter = document.getElementById('ecosystem-ind-org-filter')?.value || '';
  const statusFilter = document.getElementById('ecosystem-ind-status-filter')?.value || '';
  
  let rows = _ecosystemIndicators.filter(ind => {
    const matchType = !typeFilter || ind.indicator_type === typeFilter;
    const matchOrg = !orgFilter || ind.org_id === orgFilter;
    const matchStatus = !statusFilter || ind.status === statusFilter;
    return matchType && matchOrg && matchStatus;
  });
  
  const tbody = document.getElementById('ecosystem-ind-tbody');
  tbody.innerHTML = rows.length ? rows.map(ind => {
    const org = _ecosystemOrgs.find(o => o.id === ind.org_id);
    const statusClass = ind.status === 'tracked' ? 'badge-green' : ind.status === 'partial' ? 'badge-amber' : 'badge-gray';
    const statusLabel = ind.status === 'tracked' ? '✓ Tracked' : ind.status === 'partial' ? '◐ Partial' : '✗ Not Tracked';
    
    return `
      <tr>
        <td style="font-size:12px">${ind.id}</td>
        <td>
          <div style="display:flex;align-items:center;gap:6px">
            ${org ? `<img src="images/${org.img}" style="width:20px;height:20px;object-fit:contain;">` : ''}
            <span style="font-size:12px;font-weight:600">${org ? org.short : ind.org_id}</span>
          </div>
        </td>
        <td><span class="badge ${ind.indicator_type === 'outcome' ? 'badge-purple' : 'badge-blue'}">${ind.indicator_type}</span></td>
        <td style="font-size:12px">${escapeHtml(ind.indicator_name)}</td>
        <td><span class="badge ${statusClass}">${statusLabel}</span></td>
        <td>
          <div class="action-btns">
            <div class="icon-btn edit" title="Edit" onclick="openEditEcosystemIndicator(${ind.id})">
              ${PENCIL_ICON}
            </div>
            <div class="icon-btn delete" title="Delete" onclick="deleteEcosystemIndicator(${ind.id}, '${escapeHtml(ind.indicator_name)}')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
            </div>
          </div>
        </td>
      </tr>
    `;
  }).join('') : `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--text-light)">No indicators found</td></tr>`;
}

function filterEcosystemIndicators() {
  renderEcosystemIndicators();
}

// ── CRUD: Organizations ──────────────────────────────────────────

function openAddEcosystemOrg() {
  openModal('Add Organization', ecosystemOrgForm(), async () => {
    try {
      const data = gatherEcosystemOrgForm();
      if (!data.id || !data.name || !data.img || !data.short || !data.role) {
        showToast('ID, Name, Logo, Short name, and Role are required', false);
        return;
      }
      await apiCall('/admin/ecosystem/organizations', { 
        method: 'POST', 
        body: JSON.stringify(data) 
      });
      showToast('Organization added successfully');
      closeModal();
      loadEcosystemData();
    } catch (err) {
      showToast(err.message, false);
    }
  }, 'Add Organization');
}

function openEditEcosystemOrg(id) {
  const org = _ecosystemOrgs.find(o => o.id === id);
  if (!org) return;
  
  openModal(`Edit Organization — ${org.name}`, ecosystemOrgForm(org), async () => {
    try {
      const data = gatherEcosystemOrgForm();
      await apiCall(`/admin/ecosystem/organizations/${id}`, { 
        method: 'PUT', 
        body: JSON.stringify(data) 
      });
      showToast('Organization updated successfully');
      closeModal();
      loadEcosystemData();
    } catch (err) {
      showToast(err.message, false);
    }
  }, 'Save Changes');
}

function ecosystemOrgForm(org = {}) {
  return `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">ID *</label><input class="form-input" id="eo-id" value="${org.id || ''}" ${org.id ? 'disabled style="opacity:0.6"' : ''} placeholder="e.g. ke"></div>
      <div class="form-group"><label class="form-label">Name *</label><input class="form-input" id="eo-name" value="${escapeHtml(org.name || '')}" placeholder="Full organization name"></div>
      <div class="form-group"><label class="form-label">Logo Filename *</label><input class="form-input" id="eo-img" value="${org.img || ''}" placeholder="e.g. KE.png"></div>
      <div class="form-group"><label class="form-label">Short Name *</label><input class="form-input" id="eo-short" value="${org.short || ''}" placeholder="e.g. KE"></div>
      <div class="form-group full"><label class="form-label">Role *</label><input class="form-input" id="eo-role" value="${escapeHtml(org.role || '')}" placeholder="e.g. Platform Owner"></div>
      <div class="form-group"><label class="form-label">Reporting Frequency</label><input class="form-input" id="eo-freq" value="${escapeHtml(org.freq || '')}" placeholder="e.g. Quarterly"></div>
      <div class="form-group"><label class="form-label">Reporting Focal Point</label><input class="form-input" id="eo-reports" value="${escapeHtml(org.reports || '')}" placeholder="e.g. Programme Team"></div>
      <div class="form-group"><label class="form-label">Job Creation</label><input class="form-input" id="eo-jobs" type="number" value="${org.outcome_job_creation || ''}" placeholder="Number of jobs"></div>
      <div class="form-group"><label class="form-label">Revenue Growth ($)</label><input class="form-input" id="eo-revenue" type="number" value="${org.outcome_revenue_growth || ''}" placeholder="USD amount"></div>
      <div class="form-group"><label class="form-label">Private Capital ($)</label><input class="form-input" id="eo-capital" type="number" value="${org.outcome_private_capital || ''}" placeholder="USD amount"></div>
      <div class="form-group"><label class="form-label">SDG Contribution</label><input class="form-input" id="eo-sdg" value="${escapeHtml(org.outcome_sdg_contribution || '')}" placeholder="e.g. SDG 8, 9, 17"></div>
      <div class="form-group"><label class="form-label">Sort Order</label><input class="form-input" id="eo-sort" type="number" value="${org.sort_order || 0}"></div>
    </div>
  `;
}

function gatherEcosystemOrgForm() {
  return {
    id: document.getElementById('eo-id').value.trim(),
    name: document.getElementById('eo-name').value.trim(),
    img: document.getElementById('eo-img').value.trim(),
    short: document.getElementById('eo-short').value.trim(),
    role: document.getElementById('eo-role').value.trim(),
    freq: document.getElementById('eo-freq').value.trim() || null,
    reports: document.getElementById('eo-reports').value.trim() || null,
    outcome_job_creation: parseInt(document.getElementById('eo-jobs').value) || null,
    outcome_revenue_growth: parseInt(document.getElementById('eo-revenue').value) || null,
    outcome_private_capital: parseInt(document.getElementById('eo-capital').value) || null,
    outcome_sdg_contribution: document.getElementById('eo-sdg').value.trim() || null,
    sort_order: parseInt(document.getElementById('eo-sort').value) || 0,
  };
}

async function deleteEcosystemOrg(id, name) {
  openModal('Delete Organization', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${escapeHtml(name)}"?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this organization and all its associated programmes and indicators.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/ecosystem/organizations/${id}`, { method: 'DELETE' });
        showToast('Organization deleted');
        closeModal();
        loadEcosystemData();
      } catch (err) {
        showToast(err.message, false);
      }
    }, 'Delete Organization');
}

// ── CRUD: Programmes ─────────────────────────────────────────────

function openAddEcosystemProgramme() {
  openModal('Add Programme', ecosystemProgrammeForm(), async () => {
    try {
      const data = gatherEcosystemProgrammeForm();
      if (!data.id || !data.name || !data.org_id || !data.start_year) {
        showToast('ID, Name, Organization, and Start Year are required', false);
        return;
      }
      await apiCall('/admin/ecosystem/programmes', { 
        method: 'POST', 
        body: JSON.stringify(data) 
      });
      showToast('Programme added successfully');
      closeModal();
      loadEcosystemData();
    } catch (err) {
      showToast(err.message, false);
    }
  }, 'Add Programme');
}

function openEditEcosystemProgramme(id) {
  const prog = _ecosystemProgrammes.find(p => p.id === id);
  if (!prog) return;
  
  openModal(`Edit Programme — ${prog.name}`, ecosystemProgrammeForm(prog), async () => {
    try {
      const data = gatherEcosystemProgrammeForm();
      await apiCall(`/admin/ecosystem/programmes/${id}`, { 
        method: 'PUT', 
        body: JSON.stringify(data) 
      });
      showToast('Programme updated successfully');
      closeModal();
      loadEcosystemData();
    } catch (err) {
      showToast(err.message, false);
    }
  }, 'Save Changes');
}

function ecosystemProgrammeForm(prog = {}) {
  const orgOptions = _ecosystemOrgs.map(o => 
    `<option value="${o.id}" ${prog.org_id === o.id ? 'selected' : ''}>${o.short} (${o.name})</option>`
  ).join('');
  
  const statusOptions = ['Ongoing', 'Planned', 'Completed', 'Paused'].map(s => 
    `<option value="${s}" ${prog.status === s ? 'selected' : ''}>${s}</option>`
  ).join('');
  
  return `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">ID *</label><input class="form-input" id="ep-id" value="${prog.id || ''}" ${prog.id ? 'disabled style="opacity:0.6"' : ''} placeholder="e.g. KE001"></div>
      <div class="form-group full"><label class="form-label">Name *</label><input class="form-input" id="ep-name" value="${escapeHtml(prog.name || '')}" placeholder="Programme name"></div>
      <div class="form-group"><label class="form-label">Organization *</label>
        <select class="form-select" id="ep-org">${orgOptions}</select>
      </div>
      <div class="form-group"><label class="form-label">Org Name</label><input class="form-input" id="ep-orgname" value="${escapeHtml(prog.org_name || '')}" placeholder="Display name"></div>
      <div class="form-group"><label class="form-label">Funding ($)</label><input class="form-input" id="ep-funding" type="number" value="${prog.funding || ''}" placeholder="USD amount"></div>
      <div class="form-group"><label class="form-label">Funding Disclosed</label>
        <select class="form-select" id="ep-disclosed">
          <option value="true" ${prog.funding_disclosed !== false ? 'selected' : ''}>Yes</option>
          <option value="false" ${prog.funding_disclosed === false ? 'selected' : ''}>No</option>
        </select>
      </div>
      <div class="form-group"><label class="form-label">Start Year *</label><input class="form-input" id="ep-start" type="number" value="${prog.start_year || ''}"></div>
      <div class="form-group"><label class="form-label">End Year</label><input class="form-input" id="ep-end" type="number" value="${prog.end_year || ''}"></div>
      <div class="form-group"><label class="form-label">Source</label><input class="form-input" id="ep-source" value="${escapeHtml(prog.source || '')}" placeholder="e.g. Government Budget"></div>
      <div class="form-group"><label class="form-label">Domains (comma-separated)</label><input class="form-input" id="ep-domains" value="${(prog.domains || []).join(', ')}" placeholder="e.g. Digital Economy, Agribusiness"></div>
      <div class="form-group"><label class="form-label">Beneficiaries (comma-separated)</label><input class="form-input" id="ep-beneficiaries" value="${(prog.beneficiaries || []).join(', ')}" placeholder="e.g. Startups, MSMEs"></div>
      <div class="form-group"><label class="form-label">Segment</label><input class="form-input" id="ep-segment" value="${escapeHtml(prog.segment || '')}" placeholder="e.g. Early-stage"></div>
      <div class="form-group"><label class="form-label">Type</label><input class="form-input" id="ep-type" value="${escapeHtml(prog.type || '')}" placeholder="e.g. Matching Grant"></div>
      <div class="form-group"><label class="form-label">Partners (comma-separated)</label><input class="form-input" id="ep-partners" value="${(prog.partners || []).join(', ')}" placeholder="e.g. TSC, EDF"></div>
      <div class="form-group"><label class="form-label">Geography (comma-separated)</label><input class="form-input" id="ep-geography" value="${(prog.geography || []).join(', ')}" placeholder="e.g. Phnom Penh, Siem Reap"></div>
      <div class="form-group"><label class="form-label">Status</label>
        <select class="form-select" id="ep-status">${statusOptions}</select>
      </div>
      <div class="form-group"><label class="form-label">Gender %</label><input class="form-input" id="ep-gender" type="number" min="0" max="100" value="${prog.gender_pct || ''}" placeholder="0-100"></div>
      <div class="form-group"><label class="form-label">Sector</label><input class="form-input" id="ep-sector" value="${escapeHtml(prog.sector || '')}" placeholder="e.g. ICT & Digital Services"></div>
      <div class="form-group full"><label class="form-label">History</label><textarea class="form-input form-textarea" id="ep-history" rows="3">${escapeHtml(prog.history || '')}</textarea></div>
      <div class="form-group"><label class="form-label">Survey Year</label><input class="form-input" id="ep-survey" type="number" value="${prog.survey_year || ''}"></div>
      <div class="form-group"><label class="form-label">Sort Order</label><input class="form-input" id="ep-sort" type="number" value="${prog.sort_order || 0}"></div>
    </div>
  `;
}

function gatherEcosystemProgrammeForm() {
  const fundingDisclosed = document.getElementById('ep-disclosed').value === 'true';
  return {
    id: document.getElementById('ep-id').value.trim(),
    name: document.getElementById('ep-name').value.trim(),
    org_id: document.getElementById('ep-org').value,
    org_name: document.getElementById('ep-orgname').value.trim() || null,
    funding: parseInt(document.getElementById('ep-funding').value) || null,
    funding_disclosed: fundingDisclosed,
    start_year: parseInt(document.getElementById('ep-start').value),
    end_year: parseInt(document.getElementById('ep-end').value) || null,
    source: document.getElementById('ep-source').value.trim() || null,
    domains: document.getElementById('ep-domains').value.split(',').map(s => s.trim()).filter(Boolean),
    beneficiaries: document.getElementById('ep-beneficiaries').value.split(',').map(s => s.trim()).filter(Boolean),
    segment: document.getElementById('ep-segment').value.trim() || null,
    type: document.getElementById('ep-type').value.trim() || null,
    partners: document.getElementById('ep-partners').value.split(',').map(s => s.trim()).filter(Boolean),
    geography: document.getElementById('ep-geography').value.split(',').map(s => s.trim()).filter(Boolean),
    status: document.getElementById('ep-status').value,
    gender_pct: parseInt(document.getElementById('ep-gender').value) || null,
    sector: document.getElementById('ep-sector').value.trim() || null,
    history: document.getElementById('ep-history').value.trim() || null,
    survey_year: parseInt(document.getElementById('ep-survey').value) || null,
    sort_order: parseInt(document.getElementById('ep-sort').value) || 0,
  };
}

async function deleteEcosystemProgramme(id, name) {
  openModal('Delete Programme', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${escapeHtml(name)}"?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this programme.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/ecosystem/programmes/${id}`, { method: 'DELETE' });
        showToast('Programme deleted');
        closeModal();
        loadEcosystemData();
      } catch (err) {
        showToast(err.message, false);
      }
    }, 'Delete Programme');
}

// ── CRUD: Indicators ─────────────────────────────────────────────

function openAddEcosystemIndicator() {
  openModal('Add Indicator', ecosystemIndicatorForm(), async () => {
    try {
      const data = gatherEcosystemIndicatorForm();
      if (!data.org_id || !data.indicator_type || !data.indicator_name || !data.status) {
        showToast('All fields are required', false);
        return;
      }
      await apiCall('/admin/ecosystem/indicators', { 
        method: 'POST', 
        body: JSON.stringify(data) 
      });
      showToast('Indicator added successfully');
      closeModal();
      loadEcosystemData();
    } catch (err) {
      showToast(err.message, false);
    }
  }, 'Add Indicator');
}

function openEditEcosystemIndicator(id) {
  const ind = _ecosystemIndicators.find(i => i.id === id);
  if (!ind) return;
  
  openModal(`Edit Indicator — ${ind.indicator_name}`, ecosystemIndicatorForm(ind), async () => {
    try {
      const data = gatherEcosystemIndicatorForm();
      await apiCall(`/admin/ecosystem/indicators/${id}`, { 
        method: 'PUT', 
        body: JSON.stringify({ status: data.status, sort_order: data.sort_order }) 
      });
      showToast('Indicator updated successfully');
      closeModal();
      loadEcosystemData();
    } catch (err) {
      showToast(err.message, false);
    }
  }, 'Save Changes');
}

function ecosystemIndicatorForm(ind = {}) {
  const orgOptions = _ecosystemOrgs.map(o => 
    `<option value="${o.id}" ${ind.org_id === o.id ? 'selected' : ''}>${o.short} (${o.name})</option>`
  ).join('');
  
  const typeOptions = ['outcome', 'output'].map(t => 
    `<option value="${t}" ${ind.indicator_type === t ? 'selected' : ''}>${t}</option>`
  ).join('');
  
  const statusOptions = ['tracked', 'partial', 'not_tracked'].map(s => 
    `<option value="${s}" ${ind.status === s ? 'selected' : ''}>${s}</option>`
  ).join('');
  
  return `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Organization *</label>
        <select class="form-select" id="ei-org">${orgOptions}</select>
      </div>
      <div class="form-group"><label class="form-label">Type *</label>
        <select class="form-select" id="ei-type">${typeOptions}</select>
      </div>
      <div class="form-group full"><label class="form-label">Indicator Name *</label><input class="form-input" id="ei-name" value="${escapeHtml(ind.indicator_name || '')}" placeholder="e.g. Job Creation"></div>
      <div class="form-group"><label class="form-label">Status *</label>
        <select class="form-select" id="ei-status">${statusOptions}</select>
      </div>
      <div class="form-group"><label class="form-label">Sort Order</label><input class="form-input" id="ei-sort" type="number" value="${ind.sort_order || 0}"></div>
    </div>
  `;
}

function gatherEcosystemIndicatorForm() {
  return {
    org_id: document.getElementById('ei-org').value,
    indicator_type: document.getElementById('ei-type').value,
    indicator_name: document.getElementById('ei-name').value.trim(),
    status: document.getElementById('ei-status').value,
    sort_order: parseInt(document.getElementById('ei-sort').value) || 0,
  };
}

async function deleteEcosystemIndicator(id, name) {
  openModal('Delete Indicator', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${escapeHtml(name)}"?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this indicator entry.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/ecosystem/indicators/${id}`, { method: 'DELETE' });
        showToast('Indicator deleted');
        closeModal();
        loadEcosystemData();
      } catch (err) {
        showToast(err.message, false);
      }
    }, 'Delete Indicator');
}



// ── Province Management ───────────────────────────────────────────

function renderEcosystemProvinces(filter = '') {
  const search = (document.getElementById('ecosystem-prov-search')?.value || '').toLowerCase();
  let rows = _ecosystemProvinces.filter(p => {
    return !search || p.name.toLowerCase().includes(search);
  });
  
  document.getElementById('ecosystem-prov-count').textContent = `${rows.length} provinces`;
  
  const tbody = document.getElementById('ecosystem-prov-tbody');
  tbody.innerHTML = rows.length ? rows.map(p => `
    <tr>
      <td style="font-size:12px">${p.id}</td>
      <td style="font-weight:600">${escapeHtml(p.name)}</td>
      <td style="font-size:12px">${p.latitude || '—'}</td>
      <td style="font-size:12px">${p.longitude || '—'}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit" onclick="openEditEcosystemProvince(${p.id})">
            ${PENCIL_ICON}
          </div>
          <div class="icon-btn delete" title="Delete" onclick="deleteEcosystemProvince(${p.id}, '${escapeHtml(p.name)}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
      </td>
    </tr>
  `).join('') : `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--text-light)">No provinces found</td></tr>`;
}

function filterEcosystemProvinces() {
  renderEcosystemProvinces();
}

function openAddEcosystemProvince() {
  openModal('Add Province', ecosystemProvinceForm(), async () => {
    try {
      const data = gatherEcosystemProvinceForm();
      if (!data.name) {
        showToast('Province name is required', false);
        return;
      }
      await apiCall('/admin/ecosystem/provinces', { 
        method: 'POST', 
        body: JSON.stringify(data) 
      });
      showToast('Province added successfully');
      closeModal();
      loadEcosystemData();
    } catch (err) {
      showToast(err.message, false);
    }
  }, 'Add Province');
}

function openEditEcosystemProvince(id) {
  const prov = _ecosystemProvinces.find(p => p.id === id);
  if (!prov) return;
  
  openModal(`Edit Province — ${prov.name}`, ecosystemProvinceForm(prov), async () => {
    try {
      const data = gatherEcosystemProvinceForm();
      await apiCall(`/admin/ecosystem/provinces/${id}`, { 
        method: 'PUT', 
        body: JSON.stringify(data) 
      });
      showToast('Province updated successfully');
      closeModal();
      loadEcosystemData();
    } catch (err) {
      showToast(err.message, false);
    }
  }, 'Save Changes');
}

function ecosystemProvinceForm(prov = {}) {
  return `
    <div class="form-grid">
      <div class="form-group full"><label class="form-label">Name *</label><input class="form-input" id="eprov-name" value="${escapeHtml(prov.name || '')}" placeholder="Province name"></div>
      <div class="form-group"><label class="form-label">Latitude</label><input class="form-input" id="eprov-lat" type="number" step="0.000001" value="${prov.latitude || ''}" placeholder="e.g. 11.5564"></div>
      <div class="form-group"><label class="form-label">Longitude</label><input class="form-input" id="eprov-lng" type="number" step="0.000001" value="${prov.longitude || ''}" placeholder="e.g. 104.9282"></div>
    </div>
  `;
}

function gatherEcosystemProvinceForm() {
  return {
    name: document.getElementById('eprov-name').value.trim(),
    latitude: parseFloat(document.getElementById('eprov-lat').value) || null,
    longitude: parseFloat(document.getElementById('eprov-lng').value) || null,
  };
}

async function deleteEcosystemProvince(id, name) {
  openModal('Delete Province', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Delete "${escapeHtml(name)}"?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will permanently delete this province.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/admin/ecosystem/provinces/${id}`, { method: 'DELETE' });
        showToast('Province deleted');
        closeModal();
        loadEcosystemData();
      } catch (err) {
        showToast(err.message, false);
      }
    }, 'Delete Province');
}


/* ═══════════════════════════════════════════════════════════════════
   4. KUMU & EDA CONTENT
═══════════════════════════════════════════════════════════════════ */
let _contentItems = [];

async function loadKumuContent() {
  try {
    const items = await apiCall('/content');
    _contentItems = Array.isArray(items) ? items : [];
    renderKumuAdmin();
    renderEDAAdmin();
    renderLookerAdmin();
  } catch (err) { showToast('Failed to load content', false); }
}

function contentCardHTML(item) {
  return `
    <div class="admin-content-card" data-id="${item.id}">
      <div class="acc-cover">
        ${item.cover_image
          ? `<img src="${item.cover_image}" alt="${item.title}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='<div style=\'display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-light);font-size:11px\'>No image</div>'">`
          : `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-light);font-size:11px">No cover</div>`}
      </div>
      <div class="acc-body">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
          <span class="badge ${item.is_active ? 'badge-green' : 'badge-gray'}" style="font-size:9px">${item.is_active ? 'Active' : 'Hidden'}</span>
          ${item.badge_label ? `<span class="badge badge-blue" style="font-size:9px">${item.badge_label}</span>` : ''}
          ${item.is_featured ? `<span class="badge badge-amber" style="font-size:9px">Featured</span>` : ''}
        </div>
        <div style="font-size:12.5px;font-weight:700;color:var(--text-dark);margin-bottom:4px;line-height:1.3">${item.title}</div>
        <div style="font-size:11px;color:var(--text-light);margin-bottom:8px;line-height:1.4;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${item.description || ''}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" onclick="openEditContent(${item.id})">Edit</button>
          <button class="btn btn-sm" style="background:rgba(231,76,60,0.08);color:var(--red);border:1.5px solid rgba(231,76,60,0.18);" onclick="deleteContent(${item.id}, '${item.title.replace(/'/g, "\\'")}')">Delete</button>
        </div>
      </div>
    </div>`;
}

function renderKumuAdmin() {
  const items = _contentItems.filter(c => c.type === 'kumu');
  document.getElementById('kumu-grid-admin').innerHTML = items.length
    ? items.map(contentCardHTML).join('') + addCardButton('kumu')
    : addCardButton('kumu');
}
function renderEDAAdmin() {
  const items = _contentItems.filter(c => c.type === 'eda');
  document.getElementById('eda-cards-admin').innerHTML = items.length
    ? items.map(contentCardHTML).join('') + addCardButton('eda')
    : addCardButton('eda');
}
function renderLookerAdmin() {
  const items = _contentItems.filter(c => c.type === 'looker');
  document.getElementById('looker-cards-admin').innerHTML = items.length
    ? items.map(contentCardHTML).join('') + addCardButton('looker')
    : addCardButton('looker');
}

function addCardButton(type) {
  return `<div class="admin-content-card add-card" onclick="openAddContent('${type}')">
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:10px;padding:24px;cursor:pointer">
      <div style="width:44px;height:44px;border-radius:50%;border:2px dashed rgba(26,107,181,0.25);display:flex;align-items:center;justify-content:center">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--blue-light)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--text-light)">Add New Item</div>
    </div>
  </div>`;
}

function switchContentTab(tabId, btn) {
  const tabs = { 'kumu-maps': 'kumu-grid-admin', 'eda-nb': 'eda-cards-admin', 'looker-ds': 'looker-cards-admin' };
  Object.entries(tabs).forEach(([tid, elId]) => {
    const el = document.getElementById(elId)?.parentElement;
    if (el) el.style.display = tid === tabId ? '' : 'none';
    const wrap = document.getElementById(elId)?.closest('[id]');
    if (wrap) wrap.style.display = wrap.id === elId ? '' : 'none';
  });
  // simpler: toggle parent divs
  document.getElementById('kumu-maps').style.display = tabId === 'kumu-maps' ? '' : 'none';
  document.getElementById('eda-nb').style.display    = tabId === 'eda-nb'    ? '' : 'none';
  document.getElementById('looker-ds').style.display = tabId === 'looker-ds' ? '' : 'none';
  document.querySelectorAll('#sec-kumu .inner-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function openAddContent(defaultType) {
  const types = ['kumu','eda','looker','annual','research','global'];
  openModal('Add Content Item', contentForm({ type: defaultType, is_active: true, is_featured: false }), async () => {
    try {
      const body = gatherContentForm();
      if (!body.title || !body.external_url) { showToast('Title and URL are required', false); return; }
      await apiCall('/content', { method: 'POST', body: JSON.stringify(body) });
      showToast('Content item added!');
      closeModal();
      reloadContent();
    } catch (err) { showToast(err.message, false); }
  }, 'Add Item');
}

function openEditContent(id) {
  const item = _contentItems.find(c => c.id === id);
  if (!item) return;
  openModal(`Edit — ${item.title}`, contentForm(item), async () => {
    try {
      const body = gatherContentForm();
      await apiCall(`/content/${id}`, { method: 'PUT', body: JSON.stringify(body) });
      showToast('Content updated!');
      closeModal();
      reloadContent();
    } catch (err) { showToast(err.message, false); }
  }, 'Save Changes');
}

function contentForm(item = {}) {
  const types = [
    ['kumu','Kumu Map'],['eda','EDA Notebook'],['looker','Looker Studio'],
    ['annual','Annual Report'],['research','Research'],['global','Global Index'],
  ];
  return `
    <div class="form-grid">
      <div class="form-group full"><label class="form-label">Type *</label>
        <select class="form-select" id="cf-type" onchange="updateContentFormFields()">
          ${types.map(([v,l]) => `<option value="${v}" ${item.type===v?'selected':''}>${l}</option>`).join('')}
        </select>
      </div>
      <div class="form-group full"><label class="form-label">Title *</label><input class="form-input" id="cf-title" value="${item.title||''}"></div>

      <div class="form-group full cf-field-subtitle"><label class="form-label">Subtitle</label><input class="form-input" id="cf-subtitle" value="${item.subtitle||''}"></div>
      <div class="form-group full"><label class="form-label">Description</label><textarea class="form-input form-textarea" id="cf-desc">${item.description||''}</textarea></div>
      <div class="form-group full"><label class="form-label">External URL *</label><input class="form-input" id="cf-url" type="url" value="${item.external_url||''}"></div>

      <div class="form-group full">
        <label class="form-label">Cover Image</label>
        <div style="display:flex;gap:8px;align-items:flex-end">
          <input class="form-input" id="cf-cover" placeholder="e.g. uploads/covers/image.jpg" value="${item.cover_image||''}" style="flex:1">
          <button class="btn btn-ghost btn-sm" type="button" onclick="pickImageForField('cf-cover')">Browse</button>
        </div>
        <div id="cf-cover-preview" style="margin-top:8px">
          ${item.cover_image ? `<img src="${item.cover_image}" style="height:80px;border-radius:8px;object-fit:cover;">` : ''}
        </div>
      </div>

      <div class="form-group cf-field-badge-label"><label class="form-label">Badge Label</label><input class="form-input" id="cf-badge-label" value="${item.badge_label||''}"></div>
      <div class="form-group cf-field-badge-style"><label class="form-label">Badge Style</label>
        <select class="form-select" id="cf-badge-style">
          ${['','overall','pp','sr','bb'].map(s => `<option value="${s}" ${item.badge_style===s?'selected':''}>${s||'(none)'}</option>`).join('')}
        </select>
      </div>

      <div class="form-group cf-field-tags"><label class="form-label">Tags (comma-separated)</label><input class="form-input" id="cf-tags" placeholder="e.g. Python,Pandas,Matplotlib" value="${Array.isArray(item.tags)?item.tags.join(','):(item.tags||'')}"></div>

      <div class="form-group cf-field-publisher"><label class="form-label">Publisher</label><input class="form-input" id="cf-publisher" value="${item.publisher||''}"></div>
      <div class="form-group cf-field-lang"><label class="form-label">Language</label>
        <select class="form-select" id="cf-lang">
          ${['','en','kh'].map(l => `<option value="${l}" ${item.lang===l?'selected':''}>${l||'(none)'}</option>`).join('')}
        </select>
      </div>
      <div class="form-group cf-field-year"><label class="form-label">Year</label><input class="form-input" id="cf-year" type="number" min="2000" max="2030" value="${item.year||''}"></div>
      <div class="form-group cf-field-sort"><label class="form-label">Sort Order</label><input class="form-input" id="cf-sort" type="number" value="${item.sort_order||0}"></div>

      <div class="form-group full" style="display:flex;flex-direction:column;gap:10px;margin-top:4px">
        <label class="cf-field-featured" style="display:flex;align-items:center;gap:10px;font-size:12px;color:var(--text-mid);cursor:pointer">
          <input type="checkbox" id="cf-featured" style="accent-color:var(--green)" ${item.is_featured?'checked':''}> Featured item
        </label>
        <label style="display:flex;align-items:center;gap:10px;font-size:12px;color:var(--text-mid);cursor:pointer">
          <input type="checkbox" id="cf-active" style="accent-color:var(--green)" ${item.is_active!==false?'checked':''}> Active (visible)
        </label>
      </div>
    </div>`;
}

// Field visibility rules per type
const CONTENT_TYPE_FIELDS = {
  kumu:     { subtitle:false, 'badge-label':true,  'badge-style':true,  tags:false, publisher:false, lang:false, year:false, sort:true,  featured:false },
  eda:      { subtitle:false, 'badge-label':false, 'badge-style':false, tags:true,  publisher:false, lang:false, year:false, sort:true,  featured:false },
  looker:   { subtitle:false, 'badge-label':false, 'badge-style':false, tags:false, publisher:false, lang:false, year:false, sort:true,  featured:false },
  annual:   { subtitle:true,  'badge-label':false, 'badge-style':false, tags:false, publisher:true,  lang:true,  year:true,  sort:true,  featured:true  },
  research: { subtitle:true,  'badge-label':false, 'badge-style':false, tags:false, publisher:true,  lang:true,  year:true,  sort:true,  featured:true  },
  global:   { subtitle:true,  'badge-label':false, 'badge-style':false, tags:false, publisher:true,  lang:true,  year:true,  sort:true,  featured:false },
};

function updateContentFormFields() {
  const type = document.getElementById('cf-type')?.value;
  const rules = CONTENT_TYPE_FIELDS[type] || {};
  Object.entries(rules).forEach(([field, show]) => {
    document.querySelectorAll(`.cf-field-${field}`).forEach(el => {
      el.style.display = show ? '' : 'none';
    });
  });
}

function gatherContentForm() {
  return {
    type:        document.getElementById('cf-type').value,
    lang:        document.getElementById('cf-lang').value || null,
    title:       document.getElementById('cf-title').value.trim(),
    subtitle:    document.getElementById('cf-subtitle').value.trim() || null,
    description: document.getElementById('cf-desc').value.trim() || null,
    external_url:document.getElementById('cf-url').value.trim(),
    cover_image: document.getElementById('cf-cover').value.trim() || null,
    badge_label: document.getElementById('cf-badge-label').value.trim() || null,
    badge_style: document.getElementById('cf-badge-style').value || null,
    publisher:   document.getElementById('cf-publisher').value.trim() || null,
    year:        document.getElementById('cf-year').value ? parseInt(document.getElementById('cf-year').value) : null,
    sort_order:  parseInt(document.getElementById('cf-sort').value) || 0,
    is_featured: document.getElementById('cf-featured').checked,
    is_active:   document.getElementById('cf-active').checked,
    tags: document.getElementById('cf-tags')?.value.split(',').map(t=>t.trim()).filter(Boolean) || [],
  };
}

function deleteContent(id, title) {
  openModal('Delete Content', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Remove "${title}"?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will soft-delete the item (set inactive). It can be restored via direct DB edit.</div>
    </div>`,
    async () => {
      try {
        await apiCall(`/content/${id}`, { method: 'DELETE' });
        showToast('Content removed');
        closeModal();
        reloadContent();
      } catch (err) { showToast(err.message, false); }
    }, 'Remove');
}

async function reloadContent() {
  const items = await apiCall('/content');
  _contentItems = Array.isArray(items) ? items : [];
  renderKumuAdmin();
  renderEDAAdmin();
  renderLookerAdmin();
  renderReportsTable();
}

/* ═══════════════════════════════════════════════════════════════════
   5. REPORTS & RESEARCH
═══════════════════════════════════════════════════════════════════ */
let _reportFilter = 'all';

async function loadReports() {
  if (_contentItems.length === 0) {
    const items = await apiCall('/content');
    _contentItems = Array.isArray(items) ? items : [];
  }
  renderReportsTable();
}

function filterReportType(type, btn) {
  _reportFilter = type;
  document.querySelectorAll('#sec-reports .inner-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderReportsTable();
}

function renderReportsTable() {
  const search = (document.getElementById('report-search')?.value || '').toLowerCase();
  const types = ['annual','research','global'];
  let items = _contentItems.filter(c => types.includes(c.type));
  if (_reportFilter !== 'all') items = items.filter(c => c.type === _reportFilter);
  if (search) items = items.filter(c => (c.title + ' ' + (c.publisher||'')).toLowerCase().includes(search));

  document.getElementById('reports-count').textContent = `${items.length} items`;

  const tagLabel = t => t === 'annual' ? 'Annual Report' : t === 'research' ? 'Research' : 'Global Index';
  const tagClass = t => t === 'annual' ? 'badge-green' : t === 'research' ? 'badge-blue' : 'badge-amber';

  document.getElementById('reports-tbody').innerHTML = items.length ? items.map(item => `
    <tr>
      <td>
        ${item.cover_image
          ? `<img src="${item.cover_image}" style="width:40px;height:52px;object-fit:cover;border-radius:6px;" onerror="this.style.display='none'">`
          : `<div style="width:40px;height:52px;border-radius:6px;background:rgba(26,107,181,0.07);display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-light)" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg></div>`}
      </td>
      <td>
        <div style="font-size:12.5px;font-weight:700;color:var(--text-dark);max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${item.title}</div>
        <div style="font-size:11px;color:var(--text-light);margin-top:2px">${item.subtitle||''}</div>
        <a href="${item.external_url}" target="_blank" style="font-size:10px;color:var(--blue);text-decoration:none">View ↗</a>
      </td>
      <td><span class="badge ${tagClass(item.type)}">${tagLabel(item.type)}</span></td>
      <td style="font-size:12px;color:var(--text-mid)">${item.year||'—'}</td>
      <td style="font-size:12px;color:var(--text-mid)">${item.publisher||'—'}</td>
      <td>${item.is_featured ? '<span class="badge badge-amber">⭐ Yes</span>' : '<span style="color:var(--text-light);font-size:12px">—</span>'}</td>
      <td><span class="badge ${item.is_active ? 'badge-green' : 'badge-gray'}">${item.is_active ? 'Active' : 'Hidden'}</span></td>
      <td>
        <div class="action-btns">
          <div class="icon-btn edit" title="Edit" onclick="openEditContent(${item.id})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </div>
          <div class="icon-btn delete" title="Delete" onclick="deleteContent(${item.id}, '${item.title.replace(/'/g,"\\'")}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-light)">No reports found</td></tr>`;
}

function filterReports() { renderReportsTable(); }

/* ═══════════════════════════════════════════════════════════════════
   6. IMAGE LIBRARY
═══════════════════════════════════════════════════════════════════ */
let _images = [];
let _imgPickerCallback = null;
let _savedModalState = null;

async function loadImages() {
  try {
    const data = await apiCall('/admin/images');
    _images = Array.isArray(data) ? data : (data?.images || []);
    renderImageGrid();
  } catch {
    // Fallback: list dir via custom endpoint if available
    _images = [];
    renderImageGrid();
  }
}

function renderImageGrid(filter = '') {
  const imgs = filter
    ? _images.filter(p => p.toLowerCase().includes(filter.toLowerCase()))
    : _images;

  document.getElementById('img-count-label').textContent = `${imgs.length} image${imgs.length!==1?'s':''}`;

  document.getElementById('img-grid').innerHTML = imgs.length ? imgs.map(p => `
    <div class="img-card" style="border-radius:10px;overflow:hidden;border:1.5px solid rgba(26,107,181,0.10);background:#fff;transition:all 0.18s;position:relative;">
      <div style="height:110px;overflow:hidden;background:rgba(26,107,181,0.04);cursor:pointer;" onclick="copyImagePath('${p}')" title="Click to copy path">
        <img src="${p}" alt="" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.style.background='rgba(26,107,181,0.08)'">
      </div>
      <button onclick="deleteImage('${p}')" title="Delete image" style="position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:6px;background:rgba(231,76,60,0.85);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:background 0.18s;" onmouseover="this.style.background='rgba(231,76,60,1)'" onmouseout="this.style.background='rgba(231,76,60,0.85)'">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
      </button>
      <div style="padding:8px 10px">
        <div style="font-size:10px;color:var(--text-light);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.split('/').pop()}</div>
        <div style="font-size:9.5px;color:var(--blue);margin-top:3px">Click to copy path</div>
      </div>
    </div>`).join('') : `<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--text-light);font-size:13px">No images uploaded yet. Drag &amp; drop or click "Upload Images".</div>`;
}

function filterImages() {
  renderImageGrid(document.getElementById('img-search').value);
}

async function deleteImage(path) {
  // Extract just the filename from the full path
  const filename = path.split('/').pop();
  if (!filename) {
    showToast('Invalid image path', false);
    return;
  }
  
  if (!confirm(`Delete "${filename}"? This cannot be undone.`)) return;
  
  try {
    // Use the filename only, not the full path
    await apiCall(`/admin/images/${encodeURIComponent(filename)}`, { method: 'DELETE' });
    _images = _images.filter(p => p !== path);
    renderImageGrid(document.getElementById('img-search').value);
    showToast('Image deleted');
  } catch (err) { 
    console.error('Delete error:', err);
    showToast(err.message || 'Delete failed', false); 
  }
}

function copyImagePath(path) {
  if (_imgPickerCallback) {
    _imgPickerCallback(path);
    _imgPickerCallback = null;
    return;
  }
  navigator.clipboard.writeText(path).then(() => showToast(`Path copied: ${path}`));
}

function pickImageForField(fieldId) {
  _imgPickerCallback = (path) => {
    closeImgPicker(); // restore the form FIRST

    const field = document.getElementById(fieldId);
    if (field) { field.value = path; }
    const preview = document.getElementById('cf-cover-preview');
    if (preview) preview.innerHTML = `<img src="${path}" style="height:80px;border-radius:8px;object-fit:cover;">`;
  };
  openImgPicker();
}


function openImgPicker() {
  // Save current modal contents so Cancel/select can return to it
  _savedModalState = {
    title: document.getElementById('modal-title').innerHTML,
    body: document.getElementById('modal-body').innerHTML,
    foot: document.getElementById('modal-foot').innerHTML,
    confirmFn: _modalConfirmFn,
  };
  if (_images.length === 0) loadImages().then(() => _openImgPickerModal());
  else _openImgPickerModal();
}

function _openImgPickerModal() {
  const grid = _images.map(p => `
    <div onclick="copyImagePath('${p}')" style="cursor:pointer;border-radius:8px;overflow:hidden;border:1.5px solid rgba(26,107,181,0.10);transition:all 0.15s;" title="${p}">
      <div style="height:80px;background:rgba(26,107,181,0.04)">
        <img src="${p}" alt="" style="width:100%;height:100%;object-fit:cover;">
      </div>
      <div style="font-size:9px;padding:4px 6px;color:var(--text-light);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.split('/').pop()}</div>
    </div>`).join('');
  openModal('Pick Cover Image',
    `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;max-height:400px;overflow-y:auto">
      ${grid || '<div style="color:var(--text-light);font-size:13px;padding:24px;text-align:center">No images yet — upload some first</div>'}
    </div>`,
    null, '', `<button class="btn btn-ghost" onclick="closeImgPicker()">Cancel</button>`); // ← was closeModal()
}

function closeImgPicker() {
  if (_savedModalState) {
    document.getElementById('modal-title').innerHTML = _savedModalState.title;
    document.getElementById('modal-body').innerHTML  = _savedModalState.body;
    document.getElementById('modal-foot').innerHTML  = _savedModalState.foot;
    _modalConfirmFn = _savedModalState.confirmFn;
    const btn = document.getElementById('modal-confirm');
    btn.onclick = _modalConfirmFn ? () => _modalConfirmFn() : null;
    _savedModalState = null;
    setTimeout(() => updateContentFormFields(), 0);
  } else {
    closeModal();
  }
}

async function uploadImages(files) {
  if (!files?.length) return;
  const progress = document.getElementById('img-upload-progress');
  let uploaded = 0;
  for (const file of files) {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiUpload('/admin/upload', fd);
      if (res?.path) { _images.push(res.path); uploaded++; }
    } catch (err) {
      progress.innerHTML += `<div style="font-size:11px;color:var(--red)">❌ ${file.name}: ${err.message}</div>`;
    }
  }
  if (uploaded) {
    progress.innerHTML = `<div style="font-size:12px;color:var(--green-dark);font-weight:600">✅ Uploaded ${uploaded} image${uploaded!==1?'s':''}</div>`;
    renderImageGrid();
    showToast(`${uploaded} image${uploaded!==1?'s':''} uploaded`);
  }
  setTimeout(() => { if (progress) progress.innerHTML = ''; }, 4000);
}

function handleImageDrop(e) {
  e.preventDefault();
  document.getElementById('img-upload-zone').style.background = 'rgba(26,107,181,0.02)';
  uploadImages(e.dataTransfer.files);
}

/* ═══════════════════════════════════════════════════════════════════
   7. CHATBOT
═══════════════════════════════════════════════════════════════════ */
let _chatbotPage = 1;
const CONVS_PER_PAGE = 20;
let _allConvs = [];

async function loadChatbotAnalytics() {
  // Models
  try {
    const models = await apiCall('/chat/models');
    if (models) renderModels(models);
  } catch {}

  // RAG health
  try {
    const h = await fetch(`${API}/health`).then(r => r.json());
    renderRAGDetail(h);
  } catch {}

  // Admin conversations view
  try {
    const data = await apiCall('/admin/conversations');
    if (data) {
      _allConvs = data.conversations || [];
      document.getElementById('cb-total-convs').textContent = data.total_conversations || _allConvs.length;
      document.getElementById('cb-total-msgs').textContent  = data.total_messages || '—';
      document.getElementById('cb-unique-users').textContent = data.unique_users || '—';
      renderConversations();
    }
  } catch {}
}

function renderModels(models) {
  document.getElementById('models-list').innerHTML = models.map(m => `
    <div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:10px;border:1.5px solid ${m.is_active ? 'rgba(26,155,95,0.25)' : 'rgba(26,107,181,0.10)'};background:${m.is_active ? 'rgba(26,155,95,0.05)' : 'transparent'};transition:all 0.2s">
      <div style="flex:1">
        <div style="font-size:12.5px;font-weight:700;color:var(--text-dark)">${m.model_name}</div>
        <div style="font-size:10.5px;color:var(--text-light);margin-top:2px">${m.description||m.api_endpoint||''}</div>
      </div>
      ${m.is_active
        ? '<span class="badge badge-green">Active</span>'
        : `<button class="btn btn-ghost btn-sm" onclick="setActiveModel(${m.id})">Set Active</button>`}
    </div>`).join('');
}

async function setActiveModel(modelId) {
  try {
    await apiCall('/admin/chatbot/model', { method: 'PUT', body: JSON.stringify({ modelId }) });
    showToast('Active model updated!');
    const models = await apiCall('/chat/models');
    if (models) renderModels(models);
    _loadedSections.delete('dashboard');
  } catch (err) { showToast(err.message, false); }
}

function renderRAGDetail(h) {
  const rag = h?.rag_backend;
  document.getElementById('rag-detail').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px">
      <div style="display:flex;align-items:center;gap:10px">
        <div style="width:12px;height:12px;border-radius:50%;background:${rag?.reachable ? 'var(--green)' : 'var(--red)'}"></div>
        <span style="font-size:13px;font-weight:700;color:var(--text-dark)">${rag?.reachable ? 'Online' : 'Offline'}</span>
      </div>
      ${rag?.reachable ? `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div class="pill-metric"><div class="pill-val">${rag.chunks||'—'}</div><div class="pill-unit">RAG Chunks</div></div>
          <div class="pill-metric"><div class="pill-val">${rag.rag_ready ? 'Yes' : 'No'}</div><div class="pill-unit">RAG Ready</div></div>
        </div>` : `<div style="font-size:12px;color:var(--text-light)">Start the Python backend:<br><code style="background:rgba(26,107,181,0.06);padding:4px 8px;border-radius:6px;font-size:11px">uvicorn ke_rag_backend:app --host 127.0.0.1 --port 8000</code></div>`}
      <div style="font-size:10.5px;color:var(--text-light)">Checked at ${new Date().toLocaleTimeString()}</div>
    </div>`;
}

function renderConversations() {
  const totalPages = Math.ceil(_allConvs.length / CONVS_PER_PAGE);
  const page = Math.min(_chatbotPage, totalPages || 1);
  const slice = _allConvs.slice((page - 1) * CONVS_PER_PAGE, page * CONVS_PER_PAGE);

  document.getElementById('chatbot-tbody').innerHTML = slice.length ? slice.map(c => `
    <tr>
      <td style="font-weight:600;font-size:12px">${c.user_fullname || c.user_id || '—'}</td>
      <td style="font-size:12px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${c.title || 'Untitled'}</td>
      <td style="font-size:11px;color:var(--text-light)">${c.model_name || '—'}</td>
      <td style="font-size:12px">${c.message_count || 0}</td>
      <td style="font-size:11px;color:var(--text-light)">${c.created_at ? new Date(c.created_at).toLocaleDateString() : '—'}</td>
      <td style="font-size:11px;color:var(--text-light)">${c.updated_at ? new Date(c.updated_at).toLocaleString() : '—'}</td>
      <td>
        <div class="action-btns">
          <div class="icon-btn view" title="View messages" onclick="viewConversation(${c.id}, '${(c.title||'Conversation').replace(/'/g,"\\'")}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </div>
          <div class="icon-btn delete" title="Delete conversation" onclick="deleteConversation(${c.id})">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </div>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-light)">No conversations found</td></tr>`;

  renderPagination('chatbot-pagination', page, totalPages, p => { _chatbotPage = p; renderConversations(); });
}

async function viewConversation(id, title) {
  document.getElementById('conv-modal-title').textContent = title;
  document.getElementById('conv-modal-body').innerHTML = '<div class="loading-pulse">Loading messages…</div>';
  document.getElementById('conv-modal').classList.add('open');
  try {
    const data = await apiCall(`/admin/conversations/${id}/messages`);
    const msgs = data?.messages || [];
    document.getElementById('conv-modal-body').innerHTML = msgs.length ? msgs.map((m, i) => `
    <div style="margin-bottom:24px;padding-bottom:24px;${i < msgs.length-1 ? 'border-bottom:1px solid rgba(26,107,181,0.07)' : ''}">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <div style="width:28px;height:28px;border-radius:50%;background:var(--grad-main);display:flex;align-items:center;justify-content:center;font-size:11px;color:#fff;font-weight:700;flex-shrink:0">U</div>
        <span style="font-size:12px;font-weight:700;color:var(--text-dark)">User</span>
        <span style="font-size:10.5px;color:var(--text-light);margin-left:auto">${m.created_at ? new Date(m.created_at).toLocaleString() : ''}</span>
      </div>
      <div style="padding:14px 18px;background:rgba(26,107,181,0.06);border-radius:12px;font-size:13px;color:var(--text-dark);line-height:1.65;margin-bottom:14px;margin-left:34px">${m.user_message}</div>

      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <div style="width:28px;height:28px;border-radius:50%;background:rgba(26,155,95,0.15);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:var(--green-dark);flex-shrink:0">AI</div>
        <span style="font-size:12px;font-weight:700;color:var(--text-dark)">Assistant</span>
      </div>
      <div style="padding:14px 18px;background:rgba(26,155,95,0.05);border-radius:12px;font-size:13px;color:var(--text-dark);line-height:1.65;border:1px solid rgba(26,155,95,0.12);margin-left:34px;white-space:pre-wrap">${m.bot_response}</div>
    </div>`).join('') : '<div style="text-align:center;color:var(--text-light);padding:24px">No messages</div>';
  } catch { document.getElementById('conv-modal-body').innerHTML = '<div style="color:var(--red);font-size:12px">Failed to load messages</div>'; }
}

async function deleteConversation(id) {
  if (!confirm('Delete this conversation permanently?')) return;
  try {
    await apiCall(`/admin/conversations/${id}`, { method: 'DELETE' });
    _allConvs = _allConvs.filter(c => c.id !== id);
    renderConversations();
    showToast('Conversation deleted');
  } catch (err) { showToast(err.message, false); }
}

/* ═══════════════════════════════════════════════════════════════════
   8. SETTINGS
═══════════════════════════════════════════════════════════════════ */
async function loadAdminProfile() {
  try {
    const data = await apiCall('/user/profile');
    if (!data) return;
    const u = data.user;
    document.getElementById('settings-name').value = u.fullName || '';
    document.getElementById('settings-gender').value = u.gender || '';
    document.getElementById('settings-position').value = u.position || '';
    document.getElementById('settings-org').value = u.organization || '';
    document.getElementById('settings-name-display').textContent = u.fullName;
    document.getElementById('settings-avatar-letter').textContent = (u.fullName||'A')[0].toUpperCase();
    document.getElementById('sidebar-admin-name').textContent = u.fullName;
    
    // Load avatar from profile
    if (data.profile && data.profile.avatarSrc) {
      const sidebarImg = document.getElementById('sidebarAvatarImg');
      const adminAvatarImg = document.getElementById('adminAvatarImg');
      if (sidebarImg) sidebarImg.src = data.profile.avatarSrc;
      if (adminAvatarImg) adminAvatarImg.src = data.profile.avatarSrc;
      currentAdminAvatar = data.profile.avatarKey || 'male';
    }
  } catch {}
}


// Then your saveAdminProfile function should be:
async function saveAdminProfile() {
  const currentName = document.getElementById('settings-name-display').textContent;
  const name = document.getElementById('settings-name').value.trim();
  
  // Lock full name - can't change
  if (name !== currentName) {
    showToast('Full name cannot be changed for security reasons', false);
    document.getElementById('settings-name').value = currentName;
    return;
  }
  
  const gender = document.getElementById('settings-gender').value;
  const position = document.getElementById('settings-position').value.trim();
  const organization = document.getElementById('settings-org').value.trim();
  
  // Show beautiful modal confirmation
  openModal('Confirm Profile Update', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(26,155,95,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--green-dark)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Update Admin Profile?</div>
      <div style="font-size:12.5px;color:var(--text-light);margin-bottom:12px">Are you sure you want to update your profile information?</div>
      <div style="background:rgba(26,107,181,0.05);border-radius:10px;padding:12px;text-align:left;font-size:12px;margin-top:8px">
        <div><strong>Full Name:</strong> ${escapeHtml(currentName)} <span style="color:var(--red);font-size:10px;">(locked)</span></div>
        <div><strong>Gender:</strong> ${gender || '(not set)'}</div>
        <div><strong>Position:</strong> ${escapeHtml(position) || '(not set)'}</div>
        <div><strong>Organization:</strong> ${escapeHtml(organization) || '(not set)'}</div>
      </div>
      <div style="font-size:11px;color:var(--text-light);margin-top:12px">This action will update the database permanently.</div>
    </div>`,
    async () => {
      try {
        await apiCall('/user/profile', {
          method: 'PUT',
          body: JSON.stringify({
            fullName:     currentName,
            gender:       gender,
            position:     position,
            organization: organization,
          }),
        });
        
        // Update UI elements safely using the helper
        safeSetText('settings-name-display', currentName);
        safeSetText('sidebar-admin-name', currentName);
        safeSetText('settings-avatar-letter', currentName[0].toUpperCase());
        safeSetText('sidebar-avatar-letter', currentName[0].toUpperCase());
        safeSetText('modal-avatar-letter', currentName[0].toUpperCase()); // if it exists
        
        showToast('Profile updated successfully!');
        closeModal();
      } catch (err) { 
        showToast(err.message, false);
        closeModal();
      }
    }, 'Update Profile');
}

async function changeAdminPassword() {
  const cur = document.getElementById('settings-cur-pw').value;
  const nw  = document.getElementById('settings-new-pw').value;
  const cnf = document.getElementById('settings-confirm-pw').value;
  
  if (!cur || !nw) { showToast('Please fill in all password fields', false); return; }
  if (nw !== cnf)  { showToast('New passwords do not match', false); return; }
  if (nw.length < 4) { showToast('Password must be at least 4 characters', false); return; }
  
  // Show beautiful modal confirmation
  openModal('Confirm Password Change', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Change Password?</div>
      <div style="font-size:12.5px;color:var(--text-light);margin-bottom:12px">Are you sure you want to change your password?</div>
      <div style="background:rgba(231,76,60,0.05);border-radius:10px;padding:12px;text-align:left;font-size:12px;margin-top:8px">
        <div><strong>⚠️ Warning:</strong> After changing, you will need to use the new password to log in next time.</div>
      </div>
      <div style="font-size:11px;color:var(--text-light);margin-top:12px">This action will update the database permanently.</div>
    </div>`,
    async () => {
      try {
        await apiCall('/user/change-password', { 
          method: 'PUT', 
          body: JSON.stringify({ currentPassword: cur, newPassword: nw }) 
        });
        document.getElementById('settings-cur-pw').value = '';
        document.getElementById('settings-new-pw').value = '';
        document.getElementById('settings-confirm-pw').value = '';
        showToast('Password changed successfully!');
        closeModal();
      } catch (err) { 
        showToast(err.message, false);
        closeModal();
      }
    }, 'Change Password');
}

function confirmDeactivateAll() {
  openModal('Deactivate All Users', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Deactivate All Users?</div>
      <div style="font-size:12.5px;color:var(--text-light)">This will disable all non-admin user accounts. They will not be able to log in until reactivated individually.</div>
    </div>`,
    async () => {
      try {
        await apiCall('/admin/users/deactivate-all', { method: 'POST' });
        showToast('All non-admin users deactivated');
        closeModal();
        _loadedSections.delete('users');
      } catch (err) { showToast(err.message, false); }
    }, 'Deactivate All');
}

/* ── Helpers ─────────────────────────────────────────────────────── */
function renderPagination(containerId, currentPage, totalPages, onPage) {
  const el = document.getElementById(containerId);
  if (!el || totalPages <= 1) { if (el) el.innerHTML = ''; return; }
  let html = '';
  for (let i = 1; i <= Math.min(totalPages, 7); i++) {
    html += `<button class="pg-btn ${i === currentPage ? 'active' : ''}" onclick="(${onPage.toString()})(${i})">${i}</button>`;
  }
  if (totalPages > 7) html += `<span style="padding:0 4px;color:var(--text-light);font-size:12px">…${totalPages}</span>`;
  el.innerHTML = html;
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}


/* ── Admin Avatar Management ── */
const ADMIN_AVATARS = {
  male:   { label: 'Male',   src: 'images/man_profile.jpg' },
  female: { label: 'Female', src: 'images/woman_profile.jpg' },
  dog:    { label: 'Dog',    src: 'images/dog_profile.jpg' },
  cat:    { label: 'Cat',    src: 'images/cat_profile.jpg' },
};

let currentAdminAvatar = 'male';

async function setAdminAvatar(key, btn) {
  currentAdminAvatar = key;
  const av = ADMIN_AVATARS[key];
  
  // Update avatar images
  const avatarImg = document.getElementById('adminAvatarImg');
  const sidebarImg = document.getElementById('sidebarAvatarImg');
  if (avatarImg) avatarImg.src = av.src;
  if (sidebarImg) sidebarImg.src = av.src;
  
  // Update dropdown active state
  document.querySelectorAll('#adminAvatarDropdown button').forEach(b => {
    b.style.background = b.dataset.av === key ? 'rgba(26,155,95,0.10)' : '';
  });
  
  // Save to backend
  try {
    await apiCall('/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ avatarKey: key })
    });
    showToast('Avatar updated!');
  } catch (error) {
    console.error('Failed to save avatar:', error);
  }
  
  closeAdminAvatarDropdown();
}

function toggleAdminAvatarDropdown(event) {
  event.stopPropagation();
  const dropdown = document.getElementById('adminAvatarDropdown');
  const isOpen = dropdown.style.display === 'block';
  
  if (isOpen) {
    closeAdminAvatarDropdown();
  } else {
    dropdown.style.display = 'block';
    setTimeout(() => document.addEventListener('click', closeAdminAvatarDropdown), 0);
  }
}

function closeAdminAvatarDropdown() {
  const dropdown = document.getElementById('adminAvatarDropdown');
  if (dropdown) dropdown.style.display = 'none';
  document.removeEventListener('click', closeAdminAvatarDropdown);
}

/* ── Logout Confirmation Functions ── */
function showLogoutConfirmation() {
  openModal('Sign Out', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
          <polyline points="16 17 21 12 16 7"/>
          <line x1="21" y1="12" x2="9" y2="12"/>
        </svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Sign Out?</div>
      <div style="font-size:12.5px;color:var(--text-light)">Are you sure you want to sign out of the admin console? You will need to log in again to access the dashboard.</div>
    </div>`,
    async () => {
      await handleAdminLogout();
    }, 'Sign Out');
}

function showSiteExitConfirmation() {
  openModal('Leave Admin Console', `
    <div style="text-align:center;padding:8px 0">
      <div style="width:56px;height:56px;border-radius:50%;background:rgba(231,76,60,0.10);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
      </div>
      <div style="font-size:15px;font-weight:800;color:var(--text-dark);margin-bottom:8px">Leave Admin Console?</div>
      <div style="font-size:12.5px;color:var(--text-light)">You will be redirected to the public website. Your admin session will remain active until you sign out.</div>
    </div>`,
    () => {
      window.location.href = 'index.html';
    }, 'Leave');
}

// Load admin avatar from profile when settings page loads
async function loadAdminAvatar() {
  try {
    const data = await apiCall('/user/profile');
    if (data && data.profile) {
      const avatarKey = data.profile.avatarKey || 'male';
      currentAdminAvatar = avatarKey;
      const av = ADMIN_AVATARS[avatarKey];
      if (av) {
        const avatarImg = document.getElementById('adminAvatarImg');
        const sidebarImg = document.getElementById('sidebarAvatarImg');
        if (avatarImg) avatarImg.src = av.src;
        if (sidebarImg) sidebarImg.src = av.src;
      }
    }
  } catch (error) {
    console.error('Failed to load admin avatar:', error);
  }
}

// Update loadAdminProfile function to also load avatar
const originalLoadAdminProfile = loadAdminProfile;
loadAdminProfile = async function() {
  await originalLoadAdminProfile();
  await loadAdminAvatar();
};




/* ── INIT ────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  // Auth check
  if (!getToken()) { window.location.href = 'login.html'; return; }

  // Load profile for sidebar
  loadAdminProfile();

  // GEI search wire-up
  const gs = document.getElementById('gei-search');
  if (gs) gs.addEventListener('input', e => renderGEITable(e.target.value.toLowerCase()));

  // User filters
  ['user-search','user-status-filter','user-access-filter'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => { _userPage = 1; renderUsers(); });
    if (el) el.addEventListener('change', () => { _userPage = 1; renderUsers(); });
  });

  // Navigate to dashboard
  navigate('dashboard');
});