/* ════════════════════════════════
   KE · Reports & Research
   report.js — dynamic version
════════════════════════════════ */

let allItems     = [];
let currentFilter = 'all';
let currentSearch = '';

const API_BASE_URL = window.__ENV?.API_BASE_URL || `${window.location.origin}/api`;
// ─── FETCH FROM DB ───
async function loadReports() {
    try {
        // Fetch each type separately so order is guaranteed per group
        const [annualRes, researchRes, globalRes] = await Promise.all([
            fetch(`${API_BASE_URL}/content?type=annual`,   { credentials: 'include' }),
            fetch(`${API_BASE_URL}/content?type=research`, { credentials: 'include' }),
            fetch(`${API_BASE_URL}/content?type=global`,   { credentials: 'include' }),
        ]);
        const [annual, research, global] = await Promise.all([
            annualRes.json(), researchRes.json(), globalRes.json()
        ]);

        // All tab shows: featured first, then annual → research → global
        const featured    = [...annual, ...research, ...global].filter(i => i.is_featured);
        const nonFeatured = [...annual, ...research, ...global].filter(i => !i.is_featured);
        allItems = [...featured, ...nonFeatured];

        renderCards(allItems);
        updateHeroStats(allItems);
    } catch (err) {
        console.error('Failed to load reports:', err);
    }
}

function checkAccessLevel() {
    const token = localStorage.getItem('ess_token');
    if (!token) {
        window.location.href = 'login.html';
        return false;
    }
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const accessLevel = payload.accessLevel || 'standard';
        // Reports is accessible to both standard and pro users
        window.userAccessLevel = accessLevel;
        return true;
    } catch (e) {
        window.location.href = 'login.html';
        return false;
    }
}

// ─── RENDER CARDS ───
function renderCards(items) {
    const grid = document.getElementById('reportsGrid');
    if (!grid) return;

    if (items.length === 0) {
        grid.innerHTML = '';
        const emptyState = document.getElementById('emptyState');
        if (emptyState) emptyState.style.display = 'block';
        return;
    }

    grid.innerHTML = items.map((item, i) => {
        const isFeatured = item.is_featured;
        const stagger    = `stagger-${(i % 4) + 1}`;
        const yearBadge  = item.year
            ? `<div class="year-badge ${item.type} ${item.year >= 2024 ? 'new' : ''}">${item.year}</div>`
            : '';
        const featuredBadge = isFeatured
            ? `<div class="featured-badge">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                Featured
               </div>`
            : '';
        const langBadge = item.lang
            ? `<span class="report-lang ${item.lang}">${item.lang.toUpperCase()}</span>`
            : `<span class="report-format pdf">
                <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>
                PDF
               </span>`;
        const tagLabel = item.type === 'annual'   ? 'Annual Report'
                       : item.type === 'research' ? 'Research'
                       : 'Global Index';
        const publisherDotClass = item.type === 'annual' ? 'annual'
                                : item.type === 'global' ? 'global' : '';
        const readBtnClass = item.type === 'annual' ? 'annual'
                           : item.type === 'global' ? 'global' : '';
        const descClass = item.lang === 'kh' ? 'report-desc report-desc-kh' : 'report-desc';

        return `
        <div class="report-card ${isFeatured ? 'featured' : ''} fade-in ${stagger}"
             data-category="${item.type}"
             data-title="${item.title}">
          <div class="report-card-inner">
            <div class="report-cover">
              <img src="${item.cover_image}" alt="${item.title} cover" loading="lazy" />
              <div class="report-cover-overlay">
                <a class="report-cover-btn" href="${item.external_url}" target="_blank" rel="noopener">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                  Read Report
                </a>
              </div>
              ${yearBadge}
              ${featuredBadge}
            </div>
            <div class="report-body">
              <div class="report-meta-row">
                <span class="report-tag ${item.type}">${tagLabel}</span>
                ${langBadge}
              </div>
              <div class="report-title">${item.title}</div>
              <div class="report-subtitle">${item.subtitle || ''}</div>
              <div class="${descClass}">${item.description || ''}</div>
              <div class="report-footer">
                <div class="report-org">
                  <div class="report-org-dot ${publisherDotClass}"></div>
                  ${item.publisher || 'Khmer Enterprise'}
                </div>
                <a class="report-read-btn ${readBtnClass}" href="${item.external_url}" target="_blank" rel="noopener">
                  Read
                  <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                </a>
              </div>
            </div>
          </div>
        </div>`;
    }).join('');
}

// ─── HERO STATS ───
function updateHeroStats(items) {
    const countEl      = document.getElementById('statCount');
    const yearsEl      = document.getElementById('statYears');
    const categoriesEl = document.getElementById('statCategories');

    if (countEl) countEl.textContent = items.length;

    if (yearsEl) {
        const years = items.map(i => i.year).filter(Boolean);
        const span  = years.length ? Math.max(...years) - Math.min(...years) + 1 : 0;
        yearsEl.textContent = span || '—';
    }

    if (categoriesEl) {
        const cats = new Set(items.map(i => i.type));
        categoriesEl.textContent = cats.size;
    }
}

// ─── FILTER BY CATEGORY ───
function filterReports(filter) {
    currentFilter = filter;

    document.querySelectorAll('.top-nav-item').forEach(b => b.classList.remove('active'));
    const btn = document.querySelector(`.top-nav-item[data-filter="${filter}"]`);
    if (btn) btn.classList.add('active');

    document.querySelectorAll('.mob-nav-item').forEach(b => b.classList.remove('active'));
    const mob = document.querySelector(`.mob-nav-item[data-filter="${filter}"]`);
    if (mob) mob.classList.add('active');

    applyFilters();
}

// ─── SEARCH ───
function searchReports(query) {
    currentSearch = query.toLowerCase().trim();
    applyFilters();
}

// ─── APPLY BOTH FILTER + SEARCH ───
function applyFilters() {
    const cards = document.querySelectorAll('.report-card');
    let visibleCount = 0;

    cards.forEach(card => {
        const category = card.dataset.category || '';
        const title    = (card.dataset.title || '').toLowerCase();
        const desc     = (card.querySelector('.report-desc')?.textContent || '').toLowerCase();
        const allText  = title + ' ' + desc;

        const categoryMatch = currentFilter === 'all' || category === currentFilter;
        const searchMatch   = currentSearch === '' || allText.includes(currentSearch);

        if (categoryMatch && searchMatch) {
            card.classList.remove('hidden');
            visibleCount++;
        } else {
            card.classList.add('hidden');
        }
    });

    const badge = document.getElementById('reportCountBadge');
    if (badge) badge.textContent = `${visibleCount} Report${visibleCount !== 1 ? 's' : ''}`;

    const emptyState = document.getElementById('emptyState');
    if (emptyState) emptyState.style.display = visibleCount === 0 ? 'block' : 'none';

    let staggerIdx = 0;
    cards.forEach(card => {
        if (!card.classList.contains('hidden')) {
            staggerIdx++;
            card.style.animationDelay = `${staggerIdx * 0.06}s`;
            card.style.animation = 'none';
            card.offsetHeight;
            card.style.animation = '';
            card.classList.add('fade-in');
        }
    });
}

// ─── MOBILE SIDEBAR ───
function toggleMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar.classList.toggle('open');
    overlay.classList.toggle('show');
}

// ─── INIT ───
window.addEventListener('DOMContentLoaded', () => {
    // Add access check here
    if (!checkAccessLevel()) return;
    
    loadReports();
    setTimeout(() => {
        const loader = document.getElementById('loader');
        if (loader) loader.classList.add('hidden');
    }, 900);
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

// Call on page load
document.addEventListener('DOMContentLoaded', applyAccessLevelRestrictions);