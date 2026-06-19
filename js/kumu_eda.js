/* ════════════════════════════════
   KE · Kumu & EDA — kumu_eda.js
════════════════════════════════ */

const API_BASE_URL = window.__ENV?.API_BASE_URL || 'http://localhost:3000/api';
async function loadContent() {
    try {
        const [kumuRes, edaRes, lookerRes] = await Promise.all([
            fetch(`${API_BASE_URL}/content?type=kumu`),
            fetch(`${API_BASE_URL}/content?type=eda`),
            fetch(`${API_BASE_URL}/content?type=looker`),
        ]);
        const [kumuItems, edaItems, lookerItems] = await Promise.all([
            kumuRes.json(), edaRes.json(), lookerRes.json()
        ]);

        renderKumuGrid(kumuItems);
        if (edaItems[0])    renderEda(edaItems[0]);
        if (lookerItems[0]) renderLooker(lookerItems[0]);

    } catch (err) {
        console.error('Failed to load content:', err);
    }
}

function renderKumuGrid(items) {
    const grid = document.querySelector('.kumu-grid');
    if (!grid) return;
    grid.innerHTML = items.map(item => `
        <div class="kumu-card">
            <div class="kumu-card-preview">
                <img src="${item.cover_image}" alt="${item.title}" loading="lazy" />
                <div class="kumu-card-preview-overlay">
                    <a class="kumu-preview-open" href="${item.external_url}" target="_blank" rel="noopener">Open in Kumu</a>
                </div>
            </div>
            <div class="kumu-card-body">
                <div class="kumu-card-meta">
                    <div class="kumu-card-badge ${item.badge_style}">${item.badge_label}</div>
                </div>
                <div class="kumu-card-title">${item.title}</div>
                <div class="kumu-card-desc">${item.description}</div>
                <a class="kumu-open-btn ${item.badge_style}" href="${item.external_url}" target="_blank" rel="noopener">Open in Kumu</a>
            </div>
        </div>
    `).join('');
}

function renderEda(item) {
    const titleEl = document.querySelector('.eda-nb-title');
    const descEl  = document.querySelector('.eda-nb-desc');
    const imgEl   = document.querySelector('.eda-notebook-preview img');
    const ctaEl   = document.querySelector('.eda-cta-btn');
    if (titleEl) titleEl.textContent = item.title;
    if (descEl)  descEl.textContent  = item.description;
    if (imgEl)   imgEl.src           = item.cover_image;
    if (ctaEl)   ctaEl.href          = item.external_url;
}

function renderLooker(item) {
    const titleEl = document.querySelector('#section-looker .eda-nb-title');
    const descEl  = document.querySelector('#section-looker .eda-nb-desc');
    const imgEl   = document.querySelector('#section-looker .eda-notebook-preview img');
    const ctaEl   = document.querySelector('.looker-cta-btn');
    const linkEl  = document.querySelector('.looker-img-link');
    if (titleEl) titleEl.textContent = item.title;
    if (descEl)  descEl.textContent  = item.description;
    if (imgEl)   imgEl.src           = item.cover_image;
    if (ctaEl)   ctaEl.href          = item.external_url;
    if (linkEl)  linkEl.href         = item.external_url;
}

// ─── MOBILE SIDEBAR ───
function toggleMobileSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('show');
}

function scrollToSection(id, btn) {
    document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.querySelectorAll('.mob-nav-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}

// SINGLE FUNCTION to check access level and apply restrictions
function checkAndHideSections() {
    const token = localStorage.getItem('ess_token');
    if (!token) return;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const accessLevel = payload.accessLevel || 'standard';
        
        // Add class to body for CSS targeting
        if (accessLevel === 'standard') {
            document.body.classList.add('access-standard');
            
            // Hide EDA and Looker sections (content)
            const edaSection = document.getElementById('section-eda');
            const lookerSection = document.getElementById('section-looker');
            if (edaSection) edaSection.style.display = 'none';
            if (lookerSection) lookerSection.style.display = 'none';
            
            // Hide pro-only bottom nav items using CSS
            // The .pro-only class will be hidden by CSS
        } else {
            document.body.classList.add('access-pro');
        }
        
        // Also hide sidebar nav items for Standard users
        if (accessLevel === 'standard') {
            const proOnlyNavItems = [
                '.nav-item[onclick*="SNA.html"]',
                '.nav-item[onclick*="chatbot.html"]'
            ];
            proOnlyNavItems.forEach(selector => {
                document.querySelectorAll(selector).forEach(el => {
                    el.style.display = 'none';
                });
            });
        }
        
        window.userAccessLevel = accessLevel;
        
    } catch (e) {
        console.error('Failed to decode token:', e);
    }
}

// Call on page load - ONLY ONCE
window.addEventListener('DOMContentLoaded', () => {
    checkAndHideSections();
    loadContent();
    setTimeout(() => {
        const loader = document.getElementById('loader');
        if (loader) loader.classList.add('hidden');
    }, 900);
});