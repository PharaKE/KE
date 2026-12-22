/* ════════════════════════════════
   KE · user.js — Profile Page
════════════════════════════════ */

const API_BASE = window.__ENV?.API_BASE_URL || `${window.location.origin}/api`;


/* ── Authentication Check ── */
function checkAuth() {
  const token = localStorage.getItem('ess_token');
  if (!token) {
    window.location.href = 'login.html';
    return null;
  }
  return token;
}

/* ── API Helper ── */
async function apiCall(endpoint, options = {}) {
  const token = checkAuth();
  if (!token) return null;

  const config = {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers
    }
  };

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  
  if (response.status === 401 || response.status === 403) {
    localStorage.clear();
    window.location.href = 'login.html';
    return null;
  }

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

/* ── Load User Profile ── */
async function loadProfile() {
  try {
    const data = await apiCall('/user/profile');
    if (!data) return;

    // Update profile hero
    document.getElementById('profileName').textContent = data.user.fullName;
    document.getElementById('profileRole').textContent = `${data.user.position} · ${data.user.organization}`;
    document.getElementById('profileGender').textContent = data.user.gender || 'Not specified';
    document.getElementById('profilePosition').textContent = data.user.position || 'Not specified';
    document.getElementById('profileOrg').textContent = data.user.organization || 'Not specified';

    // Update detail list
    document.getElementById('detailName').textContent = data.user.fullName;
    document.getElementById('detailGender').textContent = data.user.gender || 'Not specified';
    document.getElementById('detailPosition').textContent = data.user.position || 'Not specified';
    document.getElementById('detailOrg').textContent = data.user.organization || 'Not specified';
    document.getElementById('detailEmail').textContent = data.user.email || 'Not linked (manual account)';
    document.getElementById('detailJoined').textContent = formatJoinedDate(data.user.createdAt);
    
    // ADD THIS LINE - Update access level display
    updateAccessLevelDisplay(data.user.accessLevel);

    // Update avatar
    if (data.profile) {
      document.getElementById('avatarImg').src = data.profile.avatarSrc;
      document.getElementById('avatarLabel').textContent = data.profile.avatarLabel;
      currentAvatar = data.profile.avatarKey;
      
      // Update dropdown active state
      document.querySelectorAll('.av-drop-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.av === currentAvatar);
      });
    }
  } catch (error) {
    console.error('Failed to load profile:', error);
    showToast('Failed to load profile', false);
  }
}

// Add this function to user.js
function updateAccessLevelDisplay(accessLevel) {
    const accessLevelEl = document.querySelector('.detail-row:last-child .detail-val span');
    if (accessLevelEl) {
        let displayText = '';
        let badgeClass = '';
        
        switch(accessLevel) {
            case 'admin':
                displayText = 'Admin';
                badgeClass = 'ptag-purple';
                break;
            case 'pro':
                displayText = 'Pro';
                badgeClass = 'ptag-blue';
                break;
            case 'standard':
            default:
                displayText = 'Standard';
                badgeClass = 'ptag-green';
                break;
        }
        
        accessLevelEl.textContent = displayText;
        accessLevelEl.className = `ptag ${badgeClass}`;
    }
}

/* ── Avatar Image Map ── */
const AVATARS = {
  male:   { label: 'Male',   src: 'images/man_profile.jpg' },
  female: { label: 'Female', src: 'images/woman_profile.jpg' },
  dog:    { label: 'Dog',    src: 'images/dog_profile.jpg' },
  cat:    { label: 'Cat',    src: 'images/cat_profile.jpg' },
};

let currentAvatar = 'male';

async function setAvatar(key, btn) {
  currentAvatar = key;
  const av    = AVATARS[key];
  const img   = document.getElementById('avatarImg');
  const label = document.getElementById('avatarLabel');
  const wrap  = document.getElementById('avatarWrap');

  // Animate swap
  wrap.style.transform = 'scale(0.88)';
  wrap.style.opacity   = '0.6';
  
  setTimeout(() => {
    img.src             = av.src;
    img.alt             = av.label;
    label.textContent   = av.label;
    wrap.style.transform = '';
    wrap.style.opacity   = '';
  }, 180);

  // Update active button in dropdown
  document.querySelectorAll('.av-drop-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  // Save to backend
  try {
    await apiCall('/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ avatarKey: key })
    });
  } catch (error) {
    console.error('Failed to save avatar:', error);
  }

  closeAvatarDropdown();
}

function toggleAvatarDropdown(e) {
  e.stopPropagation();
  const dd = document.getElementById('avatarDropdown');
  const isOpen = dd.classList.contains('open');
  if (isOpen) {
    closeAvatarDropdown();
  } else {
    dd.classList.add('open');
    // Close when clicking outside
    setTimeout(() => document.addEventListener('click', outsideAvatarClick), 0);
  }
}

function closeAvatarDropdown() {
  const dd = document.getElementById('avatarDropdown');
  if (dd) dd.classList.remove('open');
  document.removeEventListener('click', outsideAvatarClick);
}

function outsideAvatarClick(e) {
  const dd  = document.getElementById('avatarDropdown');
  const btn = document.getElementById('avatarEditBtn');
  if (dd && !dd.contains(e.target) && e.target !== btn) {
    closeAvatarDropdown();
  }
}

function formatJoinedDate(dateStr) {
  if (!dateStr) return 'Unknown';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

/* ── Edit Modal ── */
function openEditModal() {
  document.getElementById('edit-name').value     = document.getElementById('profileName').textContent;
  document.getElementById('edit-gender').value   = document.getElementById('detailGender').textContent;
  document.getElementById('edit-position').value = document.getElementById('detailPosition').textContent;
  document.getElementById('edit-org').value      = document.getElementById('detailOrg').textContent;

  // Clear password fields on open
  document.getElementById('edit-current-pw').value  = '';
  document.getElementById('edit-new-pw').value       = '';
  document.getElementById('edit-confirm-pw').value   = '';

  document.getElementById('editModal').classList.add('open');
}


function closeEditModal() {
  document.getElementById('editModal').classList.remove('open');
}

function closeEditModalOutside(e) {
  if (e.target === document.getElementById('editModal')) closeEditModal();
}

async function saveProfile() {
  const name       = document.getElementById('edit-name').value.trim();
  const gender     = document.getElementById('edit-gender').value;
  const position   = document.getElementById('edit-position').value.trim();
  const org        = document.getElementById('edit-org').value.trim();
  const currentPw  = document.getElementById('edit-current-pw').value;
  const newPw      = document.getElementById('edit-new-pw').value;
  const confirmPw  = document.getElementById('edit-confirm-pw').value;

  // Validate name
  if (!name) { showToast('Name cannot be empty.', false); return; }

  try {
    // Update profile info
    const result = await apiCall('/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ fullName: name, gender, position, organization: org })
    });

    if (result) {
      // Update hero
      document.getElementById('profileName').textContent = name;
      document.getElementById('profileRole').textContent = `${position} · ${org}`;
      document.getElementById('profileGender').textContent = gender;
      document.getElementById('profilePosition').textContent = position;
      document.getElementById('profileOrg').textContent = org;

      // Update detail list
      document.getElementById('detailName').textContent     = name;
      document.getElementById('detailGender').textContent   = gender;
      document.getElementById('detailPosition').textContent = position;
      document.getElementById('detailOrg').textContent      = org;
    }

    // Change password if fields are filled
    if (currentPw || newPw || confirmPw) {
      if (!currentPw) { showToast('Please enter current password', false); return; }
      if (!newPw) { showToast('Please enter new password', false); return; }
      if (newPw.length < 4) { showToast('New password must be at least 4 characters', false); return; }
      if (newPw !== confirmPw) { showToast('New passwords do not match', false); return; }

      await apiCall('/user/change-password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw })
      });

      showToast('Profile & password updated!');
    } else {
      showToast('Profile updated successfully!');
    }

    closeEditModal();
  } catch (error) {
    showToast(error.message || 'Failed to update profile', false);
  }
}

/* ── Logout ── */
async function handleLogout() {
  try {
    await apiCall('/auth/logout', { method: 'POST' });
  } catch (error) {
    console.error('Logout error:', error);
  }
  
  localStorage.clear();
  window.location.href = 'login.html';
}

/* ── Toast ── */
function showToast(msg, success = true) {
  const t = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  t.style.borderColor = success ? 'rgba(26,155,95,0.28)' : 'rgba(220,50,50,0.28)';
  t.querySelector('.toast-icon-wrap').style.background = success ? 'rgba(26,155,95,0.12)' : 'rgba(220,50,50,0.10)';
  t.querySelector('svg').style.stroke = success ? 'var(--green-dark)' : '#dc3232';
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}


/* ── Mobile Sidebar — uses .open class (mirrors SNA.css) ── */
function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const isOpen  = sidebar.classList.contains('open');

  sidebar.classList.toggle('open', !isOpen);
  overlay.classList.toggle('active', !isOpen);
  document.body.style.overflow = isOpen ? '' : 'hidden';
}

/* ── Mobile Nav Scroll ── */
function scrollToSection(sectionId, btn) {
  const target = document.getElementById(sectionId);
  if (target) {
    const offset = 70; // topbar height
    const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  // Update active state
  document.querySelectorAll('.mob-nav-item').forEach(item => item.classList.remove('active'));
  if (btn) btn.classList.add('active');
}


/* ── Hero artwork: staggered rows that adapt to card size ── */
function buildHeroArt() {
  const art = document.querySelector('.hero-art');
  if (!art) return;
  const w = art.offsetWidth, h = art.offsetHeight;
  if (!w || !h) return;

  const cols    = w < 520 ? 4 : 6;                       // fewer icons on phones
  const step    = w / cols;
  const size    = Math.max(46, Math.min(96, step * .62));
  const target  = step * (w < 520 ? .95 : .8);           // wanted row spacing
  const n       = 2 * Math.max(1, Math.round(h / target / 2)); // even → top & bottom rows match
  const rowH    = h / n;
  const frag    = document.createDocumentFragment();

  for (let r = 0; r <= n; r++) {
    const odd   = r % 2 === 1;                           // middle rows sit in the gaps
    const count = odd ? cols - 1 : cols;
    for (let c = 0; c < count; c++) {
      const cx  = odd ? (c + 1) * step : (c + .5) * step;
      const img = document.createElement('img');
      img.src = 'images/artwork_1.png'; img.alt = '';
      img.style.width = img.style.height = size + 'px';
      img.style.left  = (cx - size / 2) + 'px';
      img.style.top   = (r * rowH - size / 2) + 'px';    // r=0 and r=n are half cut by the edges
      frag.appendChild(img);
    }
  }
  art.textContent = '';
  art.appendChild(frag);
}

function initHeroArt() {
  const art = document.querySelector('.hero-art');
  if (!art) return;
  let last = '';
  const run = () => {
    const key = art.offsetWidth + 'x' + art.offsetHeight;
    if (key !== last) { last = key; buildHeroArt(); }
  };
  if ('ResizeObserver' in window) new ResizeObserver(run).observe(art);
  else window.addEventListener('resize', run);
  run();
}

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  if (!localStorage.getItem('ess_token')) {
        window.location.href = 'login.html';
        return;
  }
  setAccessLevelClass(); // Add this line
  initHeroArt();

  // Load profile from backend
  loadProfile();

  // Set default avatar button state
  const defaultBtn = document.querySelector('.av-drop-btn[data-av="male"]');
  if (defaultBtn) defaultBtn.classList.add('active');

  // Add transition style to avatar wrap
  const wrap = document.getElementById('avatarWrap');
  if (wrap) wrap.style.transition = 'transform 0.18s ease, opacity 0.18s ease';

  // Hide loader
  setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) {
      loader.style.opacity    = '0';
      loader.style.transition = 'opacity 0.4s';
      setTimeout(() => loader.style.display = 'none', 400);
    }
  }, 700);

  // Update logout button in sidebar
  const logoutBtn = document.querySelector('.nav-item[onclick*="index.html"]');
  if (logoutBtn) {
    logoutBtn.setAttribute('onclick', 'handleLogout()');
  }
});


// Add this function to check access level and hide/show nav items
function applyAccessLevelRestrictions() {
    const token = localStorage.getItem('ess_token');
    if (!token) return;
    
    // Decode JWT to get access_level
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const accessLevel = payload.accessLevel || 'standard';
        
        // Elements to hide for Standard users
        const proOnlyNavItems = [
            { selector: '.nav-item[onclick*="SNA.html"], .ns-item[href*="SNA.html"]', name: 'SNA' },
            { selector: '.nav-item[onclick*="chatbot.html"], .ns-item[href*="chatbot.html"]', name: 'Chatbot' },
        ];
        
        // For kumu_eda.html - hide EDA and Looker sections for Standard users
        if (window.location.pathname.includes('kumu_eda.html')) {
            const edaSection = document.getElementById('section-eda');
            const lookerSection = document.getElementById('section-looker');
            if (accessLevel === 'standard') {
                if (edaSection) edaSection.style.display = 'none';
                if (lookerSection) lookerSection.style.display = 'none';
            }
        }
        
        // Hide nav items for Standard users
        if (accessLevel === 'standard') {
            proOnlyNavItems.forEach(item => {
                document.querySelectorAll(item.selector).forEach(el => {
                    el.style.display = 'none';
                });
            });
        }
        
        // Store access level for other checks
        window.userAccessLevel = accessLevel;
        
    } catch (e) {
        console.error('Failed to decode token:', e);
    }
}

// Add this function to user.js, call it after loading profile
function setAccessLevelClass() {
    const token = localStorage.getItem('ess_token');
    if (!token) return;
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const accessLevel = payload.accessLevel || 'standard';
        if (accessLevel === 'standard') {
            document.body.classList.add('access-standard');
        } else {
            document.body.classList.add('access-pro');
        }
    } catch (e) {}
}

// Call on page load
document.addEventListener('DOMContentLoaded', applyAccessLevelRestrictions);