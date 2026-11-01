/* ════════════════════════════════
   KE · Ecosystem Builder Tracking Platform
   ecotrack.js — API-powered version
   ═══════════════════════════════ */

let ECO_DATA = {
    orgs: [],
    programmes: [],
    provinces: [],
    matrix: {
        outcomeIndicators: ['Job Creation', 'Revenue Growth', 'Private Capital Mobilization', 'SDG Contribution'],
        outputIndicators: ['Name & Description of Programme', 'Total Funding Amount', 'Timeline', 'Source of Funding', 'Targeted Domains', 'Targeted Beneficiaries', 'Business Segmentation', 'Type of Programme', 'Implementing Partners', 'Geography', 'Status', 'Beneficiary Gender Disaggregation', 'Segmentation Journey Progress', 'Sector', 'History of Project'],
        outcomeStatus: {},
        outputStatus: {}
    }
};

const API = window.__ENV?.API_BASE_URL || `${window.location.origin}/api`;

// ── Fetch Ecosystem Data from API ──────────────────────────────

async function fetchEcosystemData() {
    try {
        const token = localStorage.getItem('ess_token');
        const response = await fetch(`${API}/ecosystem/all-data`, {
          credentials: 'include', 
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) throw new Error('Failed to fetch ecosystem data');
        
        const data = await response.json();
        
        ECO_DATA.orgs = data.organizations || [];
        ECO_DATA.programmes = data.programmes || [];
        ECO_DATA.provinces = data.provinces || [];
        
        // Build indicator matrix
        buildIndicatorMatrix(data.indicators || []);
        
        // Now render everything with the loaded data
        initAll();
    } catch (error) {
        console.error('Error fetching ecosystem data:', error);
        document.querySelector('.loader-text').textContent = '⚠️ Failed to load data. Please refresh.';
        // Fallback to empty data
        initAll();
    }
}

// ── Build Indicator Matrix ──────────────────────────────────────

function buildIndicatorMatrix(indicators) {
    // Get unique indicator names by type
    const outcomeIndicators = [];
    const outputIndicators = [];
    
    indicators.forEach(ind => {
        if (ind.indicator_type === 'outcome') {
            if (!outcomeIndicators.includes(ind.indicator_name)) {
                outcomeIndicators.push(ind.indicator_name);
            }
        } else if (ind.indicator_type === 'output') {
            if (!outputIndicators.includes(ind.indicator_name)) {
                outputIndicators.push(ind.indicator_name);
            }
        }
    });
    
    // If no indicators from DB, use defaults
    if (outcomeIndicators.length === 0) {
        outcomeIndicators.push('Job Creation', 'Revenue Growth', 'Private Capital Mobilization', 'SDG Contribution');
    }
    if (outputIndicators.length === 0) {
        outputIndicators.push(
            'Name & Description of Programme',
            'Total Funding Amount',
            'Timeline',
            'Source of Funding',
            'Targeted Domains',
            'Targeted Beneficiaries',
            'Business Segmentation',
            'Type of Programme',
            'Implementing Partners',
            'Geography',
            'Status',
            'Beneficiary Gender Disaggregation',
            'Segmentation Journey Progress',
            'Sector',
            'History of Project'
        );
    }
    
    ECO_DATA.matrix.outcomeIndicators = outcomeIndicators;
    ECO_DATA.matrix.outputIndicators = outputIndicators;
    
    // Build status matrix by organization
    const outcomeStatus = {};
    const outputStatus = {};
    
    ECO_DATA.orgs.forEach(org => {
        const orgIndicators = indicators.filter(ind => ind.org_id === org.id);
        
        // Outcome indicators
        outcomeStatus[org.id] = outcomeIndicators.map(indName => {
            const found = orgIndicators.find(i => i.indicator_type === 'outcome' && i.indicator_name === indName);
            return found ? found.status : 'not_tracked';
        });
        
        // Output indicators
        outputStatus[org.id] = outputIndicators.map(indName => {
            const found = orgIndicators.find(i => i.indicator_type === 'output' && i.indicator_name === indName);
            return found ? found.status : 'not_tracked';
        });
    });
    
    ECO_DATA.matrix.outcomeStatus = outcomeStatus;
    ECO_DATA.matrix.outputStatus = outputStatus;
}

// ── Initialization ──────────────────────────────────────────────

window.addEventListener('load', () => {
    if (!checkAccessLevel()) return;
    filterNavigationByAccessLevel();
    
    setTimeout(() => {
        document.getElementById('loader').style.display = 'none';
        fetchEcosystemData();
    }, 500);
});

let charts = {};
let mapInstance = null;
let mapLayers = [];
let selectedOrgId = '';
let currentIndicatorView = 'outcome';
const STATUS_COLORS = { ongoing:'#1a9b5f', planned:'#1a6bb5', completed:'#c8a800', paused:'#e05252' };
const SOURCE_COLORS = ['#1a6bb5','#1a9b7a','#c8a800','#c86432','#7b4fbf','#2ecc8a','#e05252','#3498db','#e67e22','#9b59b6'];

// Fixed brand colors for the core organizations (keyed by their "short" name) —
// used everywhere an org needs a color (Sankey, Organization Impact chart, etc.)
// so the same org is always the same color across the whole dashboard.
const ORG_COLOR_MAP = {
  'KE': '#8BC34A',            // light green
  'Swisscontact': '#1E88E5',  // blue
  'Oxfam': '#2E7D32',         // green
  'UN Women': '#4FC3F7',      // light blue
  'iDE': '#E53935',           // red
  'DFAT': '#9E9E9E'           // gray
};
let orgColorFallbackIdx = 0;
const orgColorAssigned = {};
function getOrgColor(shortName){
  if (ORG_COLOR_MAP[shortName]) return ORG_COLOR_MAP[shortName];
  if (!orgColorAssigned[shortName]) {
    orgColorAssigned[shortName] = SOURCE_COLORS[orgColorFallbackIdx % SOURCE_COLORS.length];
    orgColorFallbackIdx++;
  }
  return orgColorAssigned[shortName];
}

// Register the datalabels plugin but keep it OFF everywhere by default —
// individual charts opt in via their own options.plugins.datalabels.
if (typeof ChartDataLabels !== 'undefined') {
  Chart.register(ChartDataLabels);
  Chart.defaults.plugins = Chart.defaults.plugins || {};
  Chart.defaults.plugins.datalabels = { display: false };
}


function fmtMoney(v){
  // Handle null, undefined, empty string
  if (v === null || v === undefined || v === '') return 'Not disclosed';
  
  // Convert to number (handle both string and number)
  let num = typeof v === 'string' ? parseFloat(v.replace(/,/g, '')) : v;
  
  // If it's not a valid number
  if (isNaN(num) || !isFinite(num)) return 'Not disclosed';
  
  // Round to avoid floating point issues
  num = Math.round(num * 100) / 100;
  
  // If it's 0
  if (num === 0) return '$0';
  
  // For numbers >= 1 million
  if (num >= 1000000) {
    const millions = num / 1000000;
    // If it's a whole million, show without decimal
    if (millions % 1 === 0) {
      return '$' + millions.toFixed(0) + 'M';
    }
    return '$' + millions.toFixed(1) + 'M';
  }
  
  // For numbers >= 1 thousand
  if (num >= 1000) {
    const thousands = num / 1000;
    if (thousands % 1 === 0) {
      return '$' + thousands.toFixed(0) + 'K';
    }
    return '$' + thousands.toFixed(1) + 'K';
  }
  
  // For numbers < 1000
  return '$' + num.toFixed(0);
}

function orgById(id){ return ECO_DATA.orgs.find(o=>o.id===id); }

function getOrgLogo(id, size){
  const o = orgById(id);
  const s = size || 24;
  if (!o) return `<span class="logo-chip" style="width:${s}px;height:${s}px;font-size:${s*0.4}px">?</span>`;
  const initials = o.short.slice(0,2).toUpperCase();
  return `<span class="logo-chip" style="width:${s}px;height:${s}px">
    <img src="images/${o.img}" alt="${o.short}"
      onerror="this.parentElement.innerHTML='${initials}'; this.parentElement.classList.add('logo-chip-fallback');">
  </span>`;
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
        window.userAccessLevel = accessLevel;
        return true;
    } catch (e) {
        window.location.href = 'login.html';
        return false;
    }
}

// ─── FILTER NAVIGATION BY ACCESS LEVEL ───
function filterNavigationByAccessLevel() {
    const accessLevel = window.userAccessLevel || 'standard';
    
    // Pro-only pages that should be hidden from standard users
    const proOnlyPages = ['SNA.html', 'chatbot.html'];
    
    // Get all navigation items in sidebar
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    
    navItems.forEach(item => {
        // Check if this nav item links to a pro-only page
        const onclick = item.getAttribute('onclick') || '';
        const isProOnly = proOnlyPages.some(page => onclick.includes(page));
        
        if (isProOnly && accessLevel === 'standard') {
            item.style.display = 'none';
        } else {
            item.style.display = ''; // Reset display
        }
    });
}

/* ─── NAVIGATION ─── */
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.querySelectorAll('.top-nav-item').forEach(b => b.classList.remove('active'));
  const topNav = document.querySelector(`.top-nav-item[data-page="${name}"]`);
  if (topNav) topNav.classList.add('active');
  document.querySelectorAll('.mob-nav-item').forEach(b => b.classList.remove('active'));
  const mobNav = document.querySelector(`.mob-nav-item[data-page="${name}"]`);
  if (mobNav) mobNav.classList.add('active');
  window.scrollTo({top:0, behavior:'smooth'});
  if (name === 'fundraising') setTimeout(()=>{ if(mapInstance){ mapInstance.invalidateSize(); if(!mapUserMoved) fitCambodia(); } },150);
}

function initAll(){
  renderOverview();
  renderFundraising();
  renderOrganizations();
  renderProgrammes();
  renderIndicators();
}

/* ═══════════════════════════ OVERVIEW ═══════════════════════════ */
function renderOverview(){
  const progs = ECO_DATA.programmes;
  const orgsCount = ECO_DATA.orgs.length;
  
  // Calculate total funding properly
  let totalDisclosed = 0;
  progs.forEach(p => {
    if (p.funding_disclosed !== false) {
      let val = p.funding;
      if (typeof val === 'string') {
        val = parseFloat(val.replace(/,/g, ''));
      }
      if (typeof val === 'number' && !isNaN(val) && isFinite(val)) {
        totalDisclosed += val;
      }
    }
  });
  totalDisclosed = Math.round(totalDisclosed * 100) / 100;
  
  const provincesCovered = new Set(progs.flatMap(p => p.geography || [])).size;
  const ongoing = progs.filter(p => p.status === 'Ongoing').length;
  
  safeSetText('ov-orgs', orgsCount);
  safeSetText('ov-programmes', progs.length);
  safeSetText('ov-funding', fmtMoney(totalDisclosed));
  safeSetText('ov-provinces', provincesCovered + '/25');
  safeSetText('ov-ongoing-sub', ongoing + ' currently ongoing');
  
  // domain distribution
  const domainCount = {};
  progs.forEach(p => {
    if (p.domains) p.domains.forEach(d => { domainCount[d] = (domainCount[d]||0) + 1; });
  });
  const domLabels = Object.keys(domainCount).sort((a,b)=>domainCount[b]-domainCount[a]);
  const domData = domLabels.map(d=>domainCount[d]);
  const ctx1 = document.getElementById('domainChart');
  if (charts.domain) charts.domain.destroy();
  if (ctx1 && domLabels.length > 0) {
    const domMax = Math.max(...domData);
    charts.domain = new Chart(ctx1,{
      type:'bar',
      data:{ labels:domLabels, datasets:[{ data:domData, backgroundColor:'rgba(26,155,95,0.65)', borderColor:'rgba(26,155,95,0.9)', borderWidth:0, borderRadius:4 }]},
      options:{ indexAxis:'y',
        layout: { padding: { right: 26 } },
        plugins:{
          legend:{display:false},
          datalabels: {
            display: true,
            color: '#1a6b45',
            anchor: 'end',
            align: 'end',
            clip: false,
            font: { family: 'Poppins', size: 9.5, weight: '700' },
            formatter: (v) => v
          }
        },
        scales:{ x:{beginAtZero:true, max: domMax * 1.18, grid:{color:'rgba(26,107,181,0.07)'}, ticks:{font:{family:'Poppins',size:9}}},
                 y:{grid:{display:false}, ticks:{font:{family:'Poppins',size:9.5}}}},
        responsive:true, maintainAspectRatio:true, aspectRatio: window.innerWidth>768?1.6:1.0 }
    });
  }
  
  // status donut with center text
  const statusCount = {};
  progs.forEach(p=>{ statusCount[p.status] = (statusCount[p.status]||0) + 1; });
  const sLabels = Object.keys(statusCount);
  const sTotal = sLabels.reduce((s,l)=>s+statusCount[l],0);
  const ctx2 = document.getElementById('statusChart');
  if (charts.status) charts.status.destroy();
  if (ctx2 && sLabels.length > 0) {
    charts.status = new Chart(ctx2,{
      type:'doughnut',
      data:{ labels:sLabels, datasets:[{ data:sLabels.map(s=>statusCount[s]),
        backgroundColor:sLabels.map(s=>STATUS_COLORS[s.toLowerCase()] + 'cc'),
        borderColor:sLabels.map(s=>STATUS_COLORS[s.toLowerCase()]), borderWidth:0, hoverOffset:8 }]},
      options:{ plugins:{
          legend: donutLegendOptions(),
          tooltip:{callbacks:{label:function(ctx){return ctx.label+': '+ctx.raw+' programmes';}}},
          datalabels: {
            display: (ctx) => (ctx.dataset.data[ctx.dataIndex] / sTotal) >= 0.06,
            color: '#fff',
            font: { family: 'Poppins', size: 10.5, weight: '700' },
            formatter: (v) => `${Math.round(v / sTotal * 100)}%`
          }
        },
        responsive:true, maintainAspectRatio:true, aspectRatio: window.innerWidth>768?1.6:1.0, cutout:'62%' },
      plugins: [{
        id: 'centerText',
        afterDraw: function(chart) {
          const {ctx, chartArea: {top, bottom, left, right}} = chart;
          const centerX = (left + right) / 2;
          const centerY = (top + bottom) / 2;
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 22px Poppins';
          ctx.fillStyle = '#1a2540';
          ctx.fillText(sTotal, centerX, centerY - 6);
          ctx.font = '10px Poppins';
          ctx.fillStyle = '#6b8aaa';
          ctx.fillText('Total', centerX, centerY + 12);
          ctx.restore();
        }
      }]
    });
  }
  
  // ─── ORG LOGO STRIP — ONE-PASS FLOW (no duplicates, no mid-loop jump) ───
  initOrgLogoStrip();
  
  // recent programmes preview table with logos
  let rows = '';
  [...progs].sort((a,b)=>b.start_year - a.start_year).slice(0,8).forEach(p=>{
    const st = (p.status || '').toLowerCase();
    rows += `<tr>
      <td><strong style="font-size:11.5px">${p.name}</strong></td>
      <td><div style="display:flex;align-items:center;gap:6px">${getOrgLogo(p.org_id,22)}<span style="font-size:11px">${p.org_name || p.org_id}</span></div></td>
      <td>${(p.domains || []).join(', ')}</td>
      <td><span class="badge-status ${st}">${p.status || '—'}</span></td>
      <td>${p.funding_disclosed !== false ? fmtMoney(p.funding) : '<span class="badge-undisclosed">Not disclosed</span>'}</td>
    </tr>`;
  });
  const recentEl = document.getElementById('overview-recent-body');
  if (recentEl) recentEl.innerHTML = rows || '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-light)">No programmes loaded</td></tr>';

  renderFlowSankeyChart();
}

/* ─── Shared, consistent legend layout for every donut/pie chart ───
   Right-side vertical list on wide screens reads as a clean aligned column;
   bottom, left-aligned rows on narrow screens avoid the "scattered center" look
   that Chart.js's default centered wrapping produces with long labels. */
function donutLegendOptions(){
  const wide = window.innerWidth > 900;
  return {
    position: wide ? 'right' : 'bottom',
    align: wide ? 'center' : 'start',
    labels: { font: { family: 'Poppins', size: wide ? 10.5 : 9.5 }, padding: wide ? 10 : 8, boxWidth: 10, boxHeight: 10, usePointStyle: true }
  };
}

/* ─── Small string hash, used only to pick a stable color per Sankey node ─── */
function hashStr(s){
  let h = 0;
  for (let i = 0; i < s.length; i++){ h = (h << 5) - h + s.charCodeAt(i); h |= 0; }
  return h;
}

/* ─── Sankey: Organization → Domain → Status flow of programmes ─── */
function renderFlowSankeyChart(){
  const ctx = document.getElementById('flowSankeyChart');
  if (!ctx) return;
  if (charts.sankey) { charts.sankey.destroy(); charts.sankey = null; }
  const existingMsg = ctx.parentElement.querySelector('.sankey-fallback-msg');
  if (existingMsg) existingMsg.remove();

  // Guard: skip gracefully if the sankey plugin failed to load from CDN
  const sankeyAvailable = (() => { try { return !!Chart.registry.controllers.get('sankey'); } catch(e){ return false; } })();
  if (!sankeyAvailable) {
    ctx.parentElement.insertAdjacentHTML('beforeend', '<div class="sankey-fallback-msg" style="text-align:center;color:var(--text-light);font-size:11px;padding:20px 0">Flow chart plugin unavailable — check network access to cdn.jsdelivr.net</div>');
    return;
  }

  // 1) Total weight per domain, so we can bucket the long tail into "Other Domains"
  //    and keep the diagram to a handful of clean, legible bands per column.
  const domainTotals = {};
  ECO_DATA.programmes.forEach(p => {
    const domains = (p.domains && p.domains.length) ? p.domains : ['Unspecified'];
    domains.forEach(d => { domainTotals[d] = (domainTotals[d] || 0) + 1 / domains.length; });
  });
  const grandTotal = Object.values(domainTotals).reduce((a, b) => a + b, 0) || 1;
  const DOMAIN_THRESHOLD = 0.06; // domains contributing < 6% of all programmes get bucketed
  const MAX_DOMAINS = 6;         // hard cap on distinct domain nodes, on top of the threshold
  const rankedDomains = Object.keys(domainTotals).sort((a, b) => domainTotals[b] - domainTotals[a]);
  const keepDomains = new Set(
    rankedDomains.filter((d, i) => i < MAX_DOMAINS && domainTotals[d] / grandTotal >= DOMAIN_THRESHOLD)
  );
  const bucketDomain = d => keepDomains.has(d) ? d : 'Other Domains';

  // 1b) Same idea for organizations — only kicks in if there are many, so the
  //     handful of named orgs (KE, Oxfam, etc.) never get squeezed together.
  const orgTotals = {};
  ECO_DATA.programmes.forEach(p => {
    const org = orgById(p.org_id);
    const label = org ? org.short : (p.org_name || 'Other');
    orgTotals[label] = (orgTotals[label] || 0) + 1;
  });
  const MAX_ORGS = 9;
  const rankedOrgs = Object.keys(orgTotals).sort((a, b) => orgTotals[b] - orgTotals[a]);
  const keepOrgs = new Set(rankedOrgs.slice(0, MAX_ORGS));
  const bucketOrg = o => keepOrgs.has(o) ? o : 'Other Orgs';

  // 2) Build the two-stage flow: Organization(bucketed) → Domain(bucketed) → Status
  const flows = {};
  ECO_DATA.programmes.forEach(p => {
    const org = orgById(p.org_id);
    const orgLabel = bucketOrg(org ? org.short : (p.org_name || 'Other'));
    const domains = (p.domains && p.domains.length) ? p.domains : ['Unspecified'];
    const status = p.status || 'Unknown';
    // dedupe bucketed domains per-programme so "Other Domains" isn't double counted
    const bucketed = [...new Set(domains.map(bucketDomain))];
    bucketed.forEach(d => {
      const weight = 1 / bucketed.length;
      const k1 = orgLabel + '→' + d;
      flows[k1] = (flows[k1] || 0) + weight;
      const k2 = d + ' ⇒ ' + status; // different arrow so from/to strings never collide across stages
      flows[k2] = (flows[k2] || 0) + weight;
    });
  });

  const data = Object.entries(flows).map(([k, v]) => {
    const sep = k.includes('→') ? '→' : ' ⇒ ';
    const [from, to] = k.split(sep);
    return { from, to, flow: Math.round(v * 10) / 10 };
  }).filter(f => f.flow > 0);

  if (!data.length) return;

  // 3) Node color: named orgs get their fixed brand color; the Domain column
  //    is shaded as a gray gradient and the Status column as a blue gradient,
  //    each ranked by size so the biggest node in the column is darkest.
  const domainOrder = rankedDomains.filter(d => keepDomains.has(d));
  if (rankedDomains.some(d => !keepDomains.has(d))) domainOrder.push('Other Domains');

  const statusTotals = {};
  ECO_DATA.programmes.forEach(p => { const s = p.status || 'Unknown'; statusTotals[s] = (statusTotals[s] || 0) + 1; });
  const statusOrder = Object.keys(statusTotals).sort((a, b) => statusTotals[b] - statusTotals[a]);

  // Gradient endpoints — tweak these two functions to change how light/dark
  // the columns get. i = rank within the column (0 = biggest), n = column size.
  const shadeYellow = (i, n) => {
    const t = n <= 1 ? 0 : i / (n - 1);
    return `hsl(50, 85%, ${Math.round(50 + t * 20)}%)`;  // hue 50 = yellow
  };
  const shadeBlue = (i, n) => {
    const t = n <= 1 ? 0 : i / (n - 1);
    return `hsl(208, 70%, ${Math.round(45 + t * 25)}%)`; // light blue → lighter blue, still saturated
  };

  const nodeColor = (name) => {
    const domainIdx = domainOrder.indexOf(name);
    if (domainIdx !== -1) return shadeYellow(domainIdx, domainOrder.length);
    const statusIdx = statusOrder.indexOf(name);
    if (statusIdx !== -1) return shadeBlue(statusIdx, statusOrder.length);
    if (ORG_COLOR_MAP[name]) return ORG_COLOR_MAP[name];
    return SOURCE_COLORS[Math.abs(hashStr(name)) % SOURCE_COLORS.length];
  };

  // 4) Vertical order: biggest org first, so labels read top-to-bottom by
  //    size instead of a random layout-solver order (a common cause of the
  //    "two small labels crammed together" look).
  const priority = {};
  rankedOrgs.forEach((o, i) => { priority[keepOrgs.has(o) ? o : 'Other Orgs'] = i; });

  charts.sankey = new Chart(ctx, {
    type: 'sankey',
    data: {
      datasets: [{
        label: 'Programme Flow',
        data,
        colorFrom: (c) => nodeColor(c.dataset.data[c.dataIndex].from),
        colorTo: (c) => nodeColor(c.dataset.data[c.dataIndex].to),
        colorMode: 'gradient',
        alpha: 0.75,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.7)',
        size: 'max',
        priority,
        font: { family: 'Poppins', size: 10, weight: '600' }
      }]
    },
    options: {
      layout: { padding: { top: 10, bottom: 10, left: 4, right: 24 } },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => `${c.raw.from} → ${c.raw.to}: ${c.raw.flow} programme(s)` } }
      },
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

function initOrgLogoStrip(){
  const wrapper = document.getElementById('org-logo-strip-wrapper');
  const track = document.getElementById('org-logo-strip');
  if (!wrapper || !track) return;

  // const allowedOrgNames = ['Khmer Enterprise', 'Swisscontact', 'GIZ', 'Techo Startup Center', 'Swiss Agency for Development and Cooperation', 'KOICA'];
  // const orgs = ECO_DATA.orgs.filter(o => allowedOrgNames.includes(o.name));
  const orgs = ECO_DATA.orgs;
  if (!orgs.length) return;

  track.innerHTML = orgs.map(o => `
    <div class="org-strip-item" title="${o.name}">
      <img src="images/${o.img}" alt="${o.name}" onerror="this.style.opacity=0.3">
    </div>`).join('');

  const PIXELS_PER_SECOND = 90;   // constant, comfortable reading speed
  const MIN_DURATION = 10;        // seconds
  const PAUSE_BETWEEN_CYCLES = 900; // ms, all logos are off-screen during this gap

  let cycleToken = 0; // guards against overlapping cycles (e.g. rapid resize)

  function measureAndPosition() {
    const wrapperWidth = wrapper.clientWidth || wrapper.offsetWidth || 0;
    const trackWidth = track.scrollWidth || track.offsetWidth || 0;
    // Start off the LEFT edge, end off the RIGHT edge (left → right flow)
    track.style.setProperty('--start-x', wrapperWidth + 'px');
    track.style.setProperty('--end-x', -trackWidth + 'px');
    const distance = wrapperWidth + trackWidth;
    const duration = Math.max(MIN_DURATION, distance / PIXELS_PER_SECOND);
    track.style.setProperty('--flow-duration', duration + 's');
  }

  function runCycle(token) {
    if (token !== cycleToken) return;
    track.classList.remove('flowing');
    measureAndPosition();
    // Force reflow so the browser registers the reset position before
    // the animation is re-applied — this is what prevents any visual snap.
    void track.offsetWidth;
    track.classList.add('flowing');
  }

  track.addEventListener('animationend', () => {
    const token = cycleToken;
    track.classList.remove('flowing');
    setTimeout(() => runCycle(token), PAUSE_BETWEEN_CYCLES);
  });

  // Re-measure whenever the strip's size changes — including the moment the
  // Overview page is first shown (it is hidden at load, so width starts at 0).
  let resizeTimer = null;
  let lastWidth = wrapper.clientWidth;
  const restart = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!wrapper.clientWidth) return;       // still hidden — wait
      lastWidth = wrapper.clientWidth;
      cycleToken++;                           // cancel any pending cycle
      runCycle(cycleToken);
    }, 100);
  };
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      const w = wrapper.clientWidth;
      if (w === lastWidth) return;
      // Ignore tiny width changes while running (e.g. page scrollbar appearing)
      if (lastWidth && track.classList.contains('flowing') && Math.abs(w - lastWidth) < 60) return;
      restart();
    }).observe(wrapper);
  }
  window.addEventListener('resize', restart);

  runCycle(cycleToken);
}

function safeSetText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

/* ═══════════════════════════ FUNDRAISING / MAP ═══════════════════════════ */
function getFundraisingFiltered(){
  const domain = document.getElementById('fr-filter-domain')?.value || '';
  const status = document.getElementById('fr-filter-status')?.value || '';
  const org = document.getElementById('fr-filter-org')?.value || '';
  return ECO_DATA.programmes.filter(p=>{
    if (domain && !(p.domains || []).includes(domain)) return false;
    if (status && p.status !== status) return false;
    if (org && p.org_id !== org) return false;
    return true;
  });
}

function populateFundraisingFilters(){
  const domSel = document.getElementById('fr-filter-domain');
  const orgSel = document.getElementById('fr-filter-org');
  if (domSel) {
    const allDomains = [...new Set(ECO_DATA.programmes.flatMap(p=>p.domains || []))].sort();
    domSel.innerHTML = '<option value="">All Domains</option>';
    allDomains.forEach(d => domSel.innerHTML += `<option value="${d}">${d}</option>`);
  }
  if (orgSel) {
    orgSel.innerHTML = '<option value="">All Organizations</option>';
    ECO_DATA.orgs.forEach(o => orgSel.innerHTML += `<option value="${o.id}">${o.short}</option>`);
  }
}

function resetFundraisingFilters(){
  const domainEl = document.getElementById('fr-filter-domain');
  const statusEl = document.getElementById('fr-filter-status');
  const orgEl = document.getElementById('fr-filter-org');
  if (domainEl) domainEl.value = '';
  if (statusEl) statusEl.value = '';
  if (orgEl) orgEl.value = '';
  applyFundraisingFilters();
}

function applyFundraisingFilters(){
  const data = getFundraisingFiltered();
  renderFundingMap(data);
  renderFundingKPIs(data);
  renderSourceChart(data);
  renderYearChart(data);
  renderFundingScatterChart(data);
  renderDomainFundingPolarChart(data);
  renderProvinceTable(data);
}

/* ─── Scatter: Funding size vs Programme duration, grouped by status ─── */
function renderFundingScatterChart(data){
  const ctx = document.getElementById('fundingScatterChart');
  if (!ctx) return;
  if (charts.fundScatter) charts.fundScatter.destroy();

  const byStatus = {};
  data.forEach(p => {
    if (p.funding_disclosed === false) return;
    let val = p.funding;
    if (typeof val === 'string') val = parseFloat(val.replace(/,/g, ''));
    if (typeof val !== 'number' || isNaN(val) || !isFinite(val) || val <= 0) return;
    const duration = (p.end_year || p.start_year) - p.start_year + 1;
    const status = p.status || 'Unknown';
    if (!byStatus[status]) byStatus[status] = [];
    byStatus[status].push({ x: duration, y: Math.round(val), label: p.name });
  });

  const statuses = Object.keys(byStatus);
  if (!statuses.length) { if (charts.fundScatter) charts.fundScatter.destroy(); return; }

  charts.fundScatter = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: statuses.map(s => ({
        label: s,
        data: byStatus[s],
        backgroundColor: (STATUS_COLORS[s.toLowerCase()] || '#7b4fbf') + 'aa',
        borderColor: STATUS_COLORS[s.toLowerCase()] || '#7b4fbf',
        pointRadius: 5,
        pointHoverRadius: 7
      }))
    },
    options: {
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Poppins', size: 9.5 }, usePointStyle: true } },
        tooltip: { callbacks: { label: (c) => `${c.raw.label}: ${fmtMoney(c.raw.y)}, ${c.raw.x}yr` } }
      },
      scales: {
        x: { title: { display: true, text: 'Duration (years)', font: { family: 'Poppins', size: 9.5 } }, grid: { color: 'rgba(26,107,181,0.07)' }, ticks: { font: { family: 'Poppins', size: 9 }, precision: 0 } },
        y: { title: { display: true, text: 'Funding', font: { family: 'Poppins', size: 9.5 } }, grid: { color: 'rgba(26,107,181,0.07)' }, ticks: { font: { family: 'Poppins', size: 9 }, callback: v => fmtMoney(v) } }
      },
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: window.innerWidth > 768 ? 1.7 : 1.05
    }
  });
}

/* ─── Polar Area: Funding weight by domain (money-weighted, unlike the count-based bar chart) ─── */
function renderDomainFundingPolarChart(data){
  const ctx = document.getElementById('domainFundingPolarChart');
  if (!ctx) return;
  if (charts.domainPolar) charts.domainPolar.destroy();

  const byDomain = {};
  data.forEach(p => {
    if (p.funding_disclosed === false) return;
    let val = p.funding;
    if (typeof val === 'string') val = parseFloat(val.replace(/,/g, ''));
    if (typeof val !== 'number' || isNaN(val) || !isFinite(val)) return;
    (p.domains || []).forEach(d => {
      byDomain[d] = (byDomain[d] || 0) + val / (p.domains.length || 1);
    });
  });

  const labels = Object.keys(byDomain).sort((a, b) => byDomain[b] - byDomain[a]);
  if (!labels.length) { return; }
  const values = labels.map(l => Math.round(byDomain[l]));

  charts.domainPolar = new Chart(ctx, {
    type: 'polarArea',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: labels.map((_, i) => SOURCE_COLORS[i % SOURCE_COLORS.length] + '99'),
        borderColor: labels.map((_, i) => SOURCE_COLORS[i % SOURCE_COLORS.length]),
        borderWidth: 1
      }]
    },
    options: {
      plugins: {
        legend: donutLegendOptions(),
        tooltip: { callbacks: { label: (c) => `${c.label}: ${fmtMoney(c.raw)}` } }
      },
      scales: { r: { ticks: { display: false }, grid: { color: 'rgba(26,107,181,0.08)' } } },
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: window.innerWidth > 768 ? 1.5 : 1.0
    }
  });
}

function renderFundraising(){
  populateFundraisingFilters();
  applyFundraisingFilters();
}

function renderFundingKPIs(data){
  const disclosed = data.filter(p => p.funding_disclosed !== false);
  
  // Sum funding - ensure we're working with clean numbers
  let total = 0;
  disclosed.forEach(p => {
    let val = p.funding;
    if (typeof val === 'string') {
      val = parseFloat(val.replace(/,/g, ''));
    }
    if (typeof val === 'number' && !isNaN(val) && isFinite(val)) {
      total += val;
    }
  });
  
  // Round to avoid floating point issues
  total = Math.round(total * 100) / 100;
  
  safeSetText('fr-kpi-total', fmtMoney(total));
  safeSetText('fr-kpi-programmes', data.length);
  
  const avg = disclosed.length > 0 ? Math.round((total / disclosed.length) * 100) / 100 : 0;
  safeSetText('fr-kpi-avg', fmtMoney(avg));
  
  const undisclosedPct = data.length > 0 ? Math.round((data.length - disclosed.length) / data.length * 100) : 0;
  safeSetText('fr-kpi-undisclosed', undisclosedPct + '%');
}


function provinceAgg(data){
  const agg = {};
  ECO_DATA.provinces.forEach(p => { 
    agg[p.name] = { funding: 0, count: 0, lat: p.latitude || p.lat, lng: p.longitude || p.lng }; 
  });
  
  data.forEach(p => {
    (p.geography || []).forEach(g => {
      if (!agg[g]) return;
      agg[g].count += 1;
      if (p.funding_disclosed !== false) {
        const val = typeof p.funding === 'string' ? parseFloat(p.funding) : (p.funding || 0);
        agg[g].funding += val / (p.geography.length || 1);
      }
    });
  });
  return agg;
}

/* ═════════ Funding map v2 — province choropleth + detail panel ═════════ */
const MAP_GRADIENT = ['#e9f6f0', '#a6e0c6', '#4fbf95', '#1f9a78', '#17728a', '#0d4a82'];
let provinceGeo = null, provinceLayer = null, labelLayer = null;
let mapSelected = null, mapMetric = 'funding', mapUserMoved = false, mapFitting = false, mapRO = null;
let mapState = { byKey:{}, max:1, totalFunding:0, data:[] };

const PROVINCE_ALIAS = {
  siemriep:'siemreap', sihanoukville:'preahsihanouk', krongpreahsihanouk:'preahsihanouk', kampongsom:'preahsihanouk',
  mondolkiri:'mondulkiri', ratanakiri:'ratanakkiri', otdarmeanchey:'oddarmeanchey', tbongkhmum:'tboungkhmum',
  kracheh:'kratie', krongkep:'kep', krongpailin:'pailin'
};
const normProv = n => { const k = String(n||'').toLowerCase().replace(/[^a-z]/g,''); return PROVINCE_ALIAS[k] || k; };
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function numFund(p){
  if (p.funding_disclosed === false) return 0;
  let v = p.funding;
  if (typeof v === 'string') v = parseFloat(v.replace(/,/g,''));
  return (typeof v === 'number' && isFinite(v)) ? v : 0;
}
function lerpColor(a, b, t){
  const p = h => [1,3,5].map(i => parseInt(h.substr(i,2),16));
  const [r1,g1,b1] = p(a), [r2,g2,b2] = p(b);
  return `rgb(${Math.round(r1+(r2-r1)*t)},${Math.round(g1+(g2-g1)*t)},${Math.round(b1+(b2-b1)*t)})`;
}
function gradientColor(t){
  t = Math.max(0, Math.min(1, t));
  const seg = t * (MAP_GRADIENT.length - 1), i = Math.min(Math.floor(seg), MAP_GRADIENT.length - 2);
  return lerpColor(MAP_GRADIENT[i], MAP_GRADIENT[i+1], seg - i);
}
async function loadProvinceGeo(){
  if (provinceGeo) return provinceGeo;
  try { provinceGeo = await (await fetch('cambodia-provinces.json')).json(); }
  catch(err){ console.error('Could not load province boundaries', err); }
  return provinceGeo;
}

/* Aggregate programmes → province → organization */
function provinceDetailAgg(data){
  const out = {};
  ECO_DATA.provinces.forEach(p => { out[normProv(p.name)] = { key:normProv(p.name), name:p.name, funding:0, count:0, orgs:{}, progs:[] }; });
  data.forEach(p => {
    const geos = p.geography || [];
    const share = geos.length ? numFund(p) / geos.length : 0;
    const org = orgById(p.org_id);
    const orgName = org ? org.short : (p.org_name || 'Other');
    geos.forEach(g => {
      const r = out[normProv(g)]; if (!r) return;
      r.count++; r.funding += share;
      const o = r.orgs[orgName] || (r.orgs[orgName] = { name:orgName, id:p.org_id, funding:0, count:0 });
      o.funding += share; o.count++;
      r.progs.push({ p, share, total:numFund(p), disclosed:p.funding_disclosed !== false });
    });
  });
  return out;
}
const metricVal = r => mapMetric === 'funding' ? r.funding : r.count;
const fmtMetric = v => mapMetric === 'funding' ? fmtMoney(v) : `${v} programme${v===1?'':'s'}`;

function fitCambodia(){
  if (!mapInstance || !provinceLayer) return;
  const el = mapInstance.getContainer();
  if (!el.clientWidth || !el.clientHeight) return;      // page hidden — try again when shown
  mapFitting = true;
  mapInstance.invalidateSize({ animate:false });
  mapInstance.fitBounds(provinceLayer.getBounds(), { padding:[22,22], animate:false });
  mapInstance.setMinZoom(mapInstance.getZoom() - 1);
  mapFitting = false;
  updateLabelZoom();
}
function updateLabelZoom(){
  if (!mapInstance || !provinceLayer) return;
  const base = mapInstance.getBoundsZoom(provinceLayer.getBounds(), false, L.point(44,44));
  mapInstance.getContainer().classList.toggle('khm-zoomed', mapInstance.getZoom() >= base + 0.9);
}

function initMapOnce(){
  mapInstance = L.map('funding-map', { zoomControl:false, attributionControl:false, maxZoom:10, zoomSnap:0.25, scrollWheelZoom:false });
  L.control.zoom({ position:'bottomright' }).addTo(mapInstance);
  mapInstance.createPane('cambodia').style.zIndex = 450;
  mapInstance.createPane('khmLabels').style.zIndex = 470;
  mapInstance.getPane('khmLabels').style.pointerEvents = 'none';
  mapInstance.on('zoomstart dragstart', () => { if (!mapFitting) mapUserMoved = true; });
  mapInstance.on('zoomend', updateLabelZoom);
  mapInstance.on('click', () => selectProvince(null));
  // refit when the (initially hidden) page becomes visible / container resizes
  if (window.ResizeObserver){
    mapRO = new ResizeObserver(() => { if (!mapUserMoved) fitCambodia(); else mapInstance.invalidateSize(); });
    mapRO.observe(mapInstance.getContainer());
  }
  document.getElementById('map-reset')?.addEventListener('click', () => { mapUserMoved = false; fitCambodia(); });
  document.querySelectorAll('.map-seg button').forEach(b => b.addEventListener('click', () => {
    mapMetric = b.dataset.metric;
    document.querySelectorAll('.map-seg button').forEach(x => x.classList.toggle('active', x === b));
    drawProvinces();
  }));
  document.getElementById('map-panel')?.addEventListener('click', e => {
    if (e.target.closest('[data-back]')) return selectProvince(null);
    const t = e.target.closest('[data-prov]'); if (t) selectProvince(t.dataset.prov);
  });
}

async function renderFundingMap(data){
  const geo = await loadProvinceGeo(); if (!geo) return;
  if (!mapInstance) initMapOnce();
  const byKey = provinceDetailAgg(data);
  mapState = { byKey, data, totalFunding:Object.values(byKey).reduce((s,r)=>s+r.funding,0), max:1 };
  drawProvinces();
  if (!mapUserMoved) fitCambodia();
}

function drawProvinces(){
  const { byKey, data } = mapState;
  mapState.max = Math.max(1, ...Object.values(byKey).map(metricVal));
  if (provinceLayer) mapInstance.removeLayer(provinceLayer);
  if (labelLayer) mapInstance.removeLayer(labelLayer);

  const tOf = r => r && r.count > 0 ? Math.sqrt(metricVal(r) / mapState.max) : 0;
  const styleFor = (f, hover) => {
    const r = byKey[normProv(f.properties.name)], has = r && r.count > 0;
    const sel = mapSelected === normProv(f.properties.name);
    return {
      pane:'cambodia', bubblingMouseEvents:false, className:'khm-province',
      color: sel ? '#0b2545' : '#ffffff', weight: sel ? 3 : (hover ? 2.6 : 1.1),
      fillColor: has ? gradientColor(tOf(r)) : '#eef2f1', fillOpacity: has ? 0.97 : 0.92
    };
  };
  provinceLayer = L.geoJSON(provinceGeo, {
    style: f => styleFor(f, false),
    onEachFeature: (f, layer) => {
      const k = normProv(f.properties.name), r = byKey[k];
      layer.bindTooltip(`<b>${escHtml(f.properties.name)}</b><br>${r && r.count ? fmtMetric(metricVal(r)) : 'No programmes'}<br><span class="khm-tip-hint">Click for details</span>`, { sticky:true, className:'khm-tip', direction:'top', offset:[0,-6] });
      layer.on({
        mouseover: () => { layer.setStyle(styleFor(f, true)); layer.bringToFront(); },
        mouseout:  () => provinceLayer.resetStyle(layer),
        click: e => { L.DomEvent.stopPropagation(e); selectProvince(k); }
      });
    }
  }).addTo(mapInstance);

  // labels
  labelLayer = L.layerGroup().addTo(mapInstance);
  const SMALL = ['Kep','Phnom Penh','Pailin','Kandal','Svay Rieng','Takeo','Kampot','Preah Sihanouk'];
  provinceGeo.features.forEach(f => {
    const r = byKey[normProv(f.properties.name)], has = r && r.count > 0, t = tOf(r);
    const light = !has || t < 0.5;
    const html = `<div class="khm-label ${light?'dark-text':'light-text'} ${SMALL.includes(f.properties.name)?'small':''}">
        <span class="n">${escHtml(f.properties.name)}</span>${has ? `<span class="v">${mapMetric==='funding' ? fmtMoney(r.funding) : r.count}</span>` : ''}</div>`;
    L.marker(f.properties.c, { pane:'khmLabels', interactive:false, icon:L.divIcon({ className:'khm-label-wrap', html, iconSize:[0,0] }) }).addTo(labelLayer);
  });

  safeSetText('map-legend-min', mapMetric === 'funding' ? '$0' : '0');
  safeSetText('map-legend-max', mapMetric === 'funding' ? fmtMoney(mapState.max) : String(mapState.max));
  safeSetText('map-chip-total', fmtMoney(mapState.totalFunding));
  safeSetText('map-chip-meta', `${data.length} programme${data.length===1?'':'s'} · ${Object.values(byKey).filter(r=>r.count>0).length}/25 provinces`);
  if (mapSelected && !byKey[mapSelected]) mapSelected = null;
  renderMapPanel();
}

function selectProvince(key){
  mapSelected = (key && key === mapSelected) ? null : key;
  if (provinceLayer) provinceLayer.eachLayer(l => provinceLayer.resetStyle(l));
  if (mapSelected && provinceLayer){
    provinceLayer.eachLayer(l => { if (normProv(l.feature.properties.name) === mapSelected) l.bringToFront(); });
  }
  renderMapPanel();
}

/* ─── detail panel ─── */
function renderMapPanel(){
  const el = document.getElementById('map-panel'); if (!el) return;
  const { byKey, totalFunding, data } = mapState;
  const ranked = Object.values(byKey).filter(r => r.count > 0).sort((a,b) => b.funding - a.funding || b.count - a.count);
  const maxF = Math.max(1, ...ranked.map(r => r.funding));
  const tinyBar = (pct, color) => `<div class="mp-bar"><span style="width:${Math.max(3, pct)}%;background:${color}"></span></div>`;
  const orgChip = (id, name, s) => `${getOrgLogo(id, s||20)}<span>${escHtml(name)}</span>`;

  if (!mapSelected || !byKey[mapSelected]){
    // national overview
    const orgTot = {};
    data.forEach(p => { const o = orgById(p.org_id), n = o ? o.short : (p.org_name||'Other'); const x = orgTot[n] || (orgTot[n] = { name:n, id:p.org_id, funding:0, count:0 }); x.funding += numFund(p); x.count++; });
    const orgs = Object.values(orgTot).sort((a,b)=>b.funding-a.funding).slice(0,6), maxO = Math.max(1, ...orgs.map(o=>o.funding));
    el.innerHTML = `
      <div class="mp-head"><div class="mp-eyebrow">National overview</div><div class="mp-title">Cambodia</div>
        <div class="mp-sub">Click any province on the map to see who is funding it.</div></div>
      <div class="mp-stats">
        <div class="mp-stat"><div class="k">Funding</div><div class="v">${fmtMoney(totalFunding)}</div></div>
        <div class="mp-stat"><div class="k">Programmes</div><div class="v">${data.length}</div></div>
        <div class="mp-stat"><div class="k">Provinces</div><div class="v">${ranked.length}<small>/25</small></div></div>
      </div>
      <div class="mp-section">Top provinces by funding</div>
      ${ranked.slice(0,6).map((r,i) => `
        <button class="mp-row" data-prov="${r.key}">
          <span class="mp-rank">${i+1}</span>
          <span class="mp-row-main"><span class="mp-row-top"><b>${escHtml(r.name)}</b><em>${fmtMoney(r.funding)}</em></span>
          ${tinyBar(r.funding/maxF*100, gradientColor(Math.sqrt(r.funding/maxF)))}</span>
        </button>`).join('') || '<div class="mp-empty">No programmes match the current filters.</div>'}
      <div class="mp-section">Top funders nationwide</div>
      ${orgs.map(o => `
        <div class="mp-org"><div class="mp-org-top"><span class="mp-org-name">${orgChip(o.id,o.name)}</span><em>${o.funding ? fmtMoney(o.funding) : 'Not disclosed'}</em></div>
          ${tinyBar(o.funding/maxO*100, getOrgColor(o.name))}<div class="mp-org-sub">${o.count} programme${o.count===1?'':'s'}</div></div>`).join('')}
      <div class="mp-foot">Programme funding is split evenly across the provinces it covers.</div>`;
    return;
  }

  // selected province
  const r = byKey[mapSelected];
  const rank = ranked.findIndex(x => x.key === r.key) + 1;
  const share = totalFunding ? Math.round(r.funding / totalFunding * 100) : 0;
  const orgs = Object.values(r.orgs).sort((a,b)=>b.funding-a.funding || b.count-a.count), maxO = Math.max(1, ...orgs.map(o=>o.funding));
  const progs = [...r.progs].sort((a,b)=>b.share-a.share);
  el.innerHTML = `
    <div class="mp-head">
      <button class="mp-back" data-back>← All Cambodia</button>
      <div class="mp-title">${escHtml(r.name)} ${r.count ? `<span class="mp-rankpill">#${rank} of ${ranked.length}</span>` : ''}</div>
      <div class="mp-sub">${r.count ? `${share}% of mapped national funding` : 'No programmes recorded in this province'}</div>
    </div>
    <div class="mp-stats">
      <div class="mp-stat"><div class="k">Funding</div><div class="v">${fmtMoney(r.funding)}</div></div>
      <div class="mp-stat"><div class="k">Programmes</div><div class="v">${r.count}</div></div>
      <div class="mp-stat"><div class="k">Organizations</div><div class="v">${orgs.length}</div></div>
    </div>
    ${r.count ? `
    <div class="mp-section">Funding by organization</div>
    ${orgs.map(o => `
      <div class="mp-org"><div class="mp-org-top"><span class="mp-org-name">${orgChip(o.id,o.name)}</span><em>${o.funding ? fmtMoney(o.funding) : 'Not disclosed'}</em></div>
        ${tinyBar(o.funding/maxO*100, getOrgColor(o.name))}
        <div class="mp-org-sub">${o.count} programme${o.count===1?'':'s'}${r.funding ? ` · ${Math.round(o.funding/r.funding*100)}% of province` : ''}</div></div>`).join('')}
    <div class="mp-section">Programmes in ${escHtml(r.name)}</div>
    ${progs.map(({p,share,total,disclosed}) => {
      const st = (p.status||'').toLowerCase(), o = orgById(p.org_id);
      return `<div class="mp-prog">
        <div class="mp-prog-name">${escHtml(p.name)}</div>
        <div class="mp-prog-meta"><span class="mp-org-name">${orgChip(p.org_id, o ? o.short : (p.org_name||'Other'), 18)}</span><span class="badge-status ${st}">${escHtml(p.status||'—')}</span></div>
        <div class="mp-prog-nums">
          <div><small>Allocated here</small><b>${disclosed ? fmtMoney(share) : 'Not disclosed'}</b></div>
          <div><small>Programme total</small><b>${disclosed ? fmtMoney(total) : '—'}</b></div>
          <div><small>Timeline</small><b>${p.start_year||'—'}–${p.end_year||'—'}</b></div>
        </div>
        ${(p.domains||[]).length ? `<div class="mp-tags">${p.domains.slice(0,3).map(d=>`<span>${escHtml(d)}</span>`).join('')}</div>` : ''}
      </div>`; }).join('')}
    <div class="mp-foot">Programme funding is split evenly across the provinces it covers.</div>` : ''}`;
  el.scrollTop = 0;
}

function renderSourceChart(data){
  const disclosed = data.filter(p => p.funding_disclosed !== false);
  const bySource = {};
  
  disclosed.forEach(p => {
    if (p.source) {
      // Clean the funding value
      let val = p.funding;
      if (typeof val === 'string') {
        val = parseFloat(val.replace(/,/g, ''));
      }
      if (typeof val === 'number' && !isNaN(val) && isFinite(val)) {
        // Round to avoid floating point issues
        val = Math.round(val * 100) / 100;
        bySource[p.source] = (bySource[p.source] || 0) + val;
      }
    }
  });
  
  const labels = Object.keys(bySource);
  const dataValues = labels.map(l => bySource[l]);
  const sTotal = dataValues.reduce((s, v) => s + v, 0);
  
  // Round total
  const roundedTotal = Math.round(sTotal * 100) / 100;
  
  const ctx = document.getElementById('sourceChart');
  if (charts.source) charts.source.destroy();
  
  if (ctx && labels.length > 0) {
    charts.source = new Chart(ctx, {
      type: 'doughnut',
      data: { 
        labels: labels, 
        datasets: [{ 
          data: dataValues,
          backgroundColor: labels.map((_, i) => SOURCE_COLORS[i % SOURCE_COLORS.length] + 'cc'),
          borderColor: labels.map((_, i) => SOURCE_COLORS[i % SOURCE_COLORS.length]), 
          borderWidth: 0, 
          hoverOffset: 8 
        }]
      },
      options: { 
        plugins: {
          legend: donutLegendOptions(),
          tooltip: { 
            callbacks: { 
              label: function(ctx) { 
                return ctx.label + ': ' + fmtMoney(ctx.raw); 
              } 
            } 
          },
          datalabels: {
            display: (c) => (c.dataset.data[c.dataIndex] / roundedTotal) >= 0.06,
            color: '#fff',
            font: { family: 'Poppins', size: 10, weight: '700' },
            formatter: (v) => `${Math.round(v / roundedTotal * 100)}%`
          }
        },
        responsive: true, 
        maintainAspectRatio: true, 
        aspectRatio: window.innerWidth > 768 ? 1.5 : 1.0, 
        cutout: '60%' 
      },
      plugins: [{
        id: 'centerText',
        afterDraw: function(chart) {
          const { ctx, chartArea: { top, bottom, left, right } } = chart;
          const centerX = (left + right) / 2;
          const centerY = (top + bottom) / 2;
          
          // Format the total properly
          let displayText = fmtMoney(roundedTotal);
          
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 20px Poppins';
          ctx.fillStyle = '#1a2540';
          ctx.fillText(displayText, centerX, centerY - 6);
          ctx.font = '9px Poppins';
          ctx.fillStyle = '#6b8aaa';
          ctx.fillText('Total Funding', centerX, centerY + 14);
          ctx.restore();
        }
      }]
    });
  } else if (ctx) {
    // Show empty state if no data
    charts.source = new Chart(ctx, {
      type: 'doughnut',
      data: { 
        labels: ['No Data'], 
        datasets: [{ 
          data: [1],
          backgroundColor: ['rgba(200,200,200,0.3)'],
          borderColor: ['rgba(200,200,200,0.5)'],
          borderWidth: 0
        }]
      },
      options: { 
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false }
        },
        responsive: true, 
        maintainAspectRatio: true, 
        aspectRatio: window.innerWidth > 768 ? 1.5 : 1.0, 
        cutout: '60%' 
      },
      plugins: [{
        id: 'centerText',
        afterDraw: function(chart) {
          const { ctx, chartArea: { top, bottom, left, right } } = chart;
          const centerX = (left + right) / 2;
          const centerY = (top + bottom) / 2;
          
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 14px Poppins';
          ctx.fillStyle = '#6b8aaa';
          ctx.fillText('No funding data', centerX, centerY);
          ctx.restore();
        }
      }]
    });
  }
}

function renderYearChart(data){
  const years = ['2021','2022','2023','2024','2025','2026','2027','2028','2029','2030'];
  
  const counts = years.map(y => {
    return data.filter(p => p.start_year <= parseInt(y) && (p.end_year || 2030) >= parseInt(y)).length;
  });
  
  const funding = years.map(y => {
    let total = 0;
    const filtered = data.filter(p => p.start_year <= parseInt(y) && (p.end_year || 2030) >= parseInt(y) && p.funding_disclosed !== false);
    filtered.forEach(p => {
      let val = p.funding;
      if (typeof val === 'string') {
        val = parseFloat(val.replace(/,/g, ''));
      }
      if (typeof val === 'number' && !isNaN(val) && isFinite(val)) {
        val = Math.round(val * 100) / 100;
        const yearsSpan = (p.end_year || 2030) - p.start_year + 1;
        total += val / yearsSpan;
      }
    });
    return Math.round(total * 100) / 100;
  });
  
  const ctx = document.getElementById('yearChart');
  if (charts.year) charts.year.destroy();
  
  if (ctx) {
    charts.year = new Chart(ctx, {
      data: { 
        labels: years, 
        datasets: [
          { 
            type: 'bar', 
            label: 'Active Programmes', 
            data: counts, 
            backgroundColor: 'rgba(26,107,181,0.45)', 
            borderColor: 'rgba(26,107,181,0.8)', 
            borderWidth: 0, 
            yAxisID: 'y', 
            order: 2 
          },
          { 
            type: 'line', 
            label: 'Est. Annual Disbursement', 
            data: funding, 
            borderColor: 'rgba(26,155,95,0.95)', 
            backgroundColor: 'rgba(26,155,95,0.12)', 
            fill: true, 
            tension: 0.4, 
            borderWidth: 2, 
            pointRadius: 3, 
            yAxisID: 'y1', 
            order: 1 
          }
        ]
      },
      options: { 
        plugins: { legend: { position: 'bottom', labels: { font: { family: 'Poppins', size: 10 } } } },
        scales: {
          y: { position: 'left', beginAtZero: true, grid: { color: 'rgba(26,107,181,0.07)' }, ticks: { font: { family: 'Poppins', size: 9 } } },
          y1: { position: 'right', beginAtZero: true, grid: { display: false }, ticks: { font: { family: 'Poppins', size: 9 }, callback: v => fmtMoney(v) } },
          x: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: 9 } } }
        }, 
        responsive: true, 
        maintainAspectRatio: true, 
        aspectRatio: window.innerWidth > 768 ? 2.6 : 1.3 
      }
    });
  }
}

function renderProvinceTable(data){
  const agg = provinceAgg(data);
  const rows = Object.entries(agg).filter(([_, a]) => a.count > 0).sort((a, b) => b[1].funding - a[1].funding);
  
  if (rows.length === 0) {
    const tableEl = document.getElementById('province-table-body');
    if (tableEl) tableEl.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>';
    return;
  }
  
  const maxFund = Math.max(1, ...rows.map(r => r[1].funding));
  let html = '';
  rows.forEach(([name, a], i) => {
    const pct = Math.round(a.funding / maxFund * 100);
    html += `<tr>
      <td><div class="rank-badge${i < 3 ? ' top3' : ''}">${i + 1}</div></td>
      <td><strong>${name}</strong></td>
      <td>${a.count}</td>
      <td style="min-width:120px"><div class="score-bar"><div class="score-bar-bg"><div class="score-bar-fill" style="width:${pct}%;background:#1a9b5f"></div></div><span style="font-size:11px;font-weight:700;color:var(--green-dark)">${fmtMoney(a.funding)}</span></div></td>
    </tr>`;
  });
  const tableEl = document.getElementById('province-table-body');
  if (tableEl) tableEl.innerHTML = html;
}

/* ═══════════════════════════ ORGANIZATIONS ═══════════════════════════ */
function renderOrganizations(){
  let html = '';
  ECO_DATA.orgs.forEach((o, i) => {
    const count = ECO_DATA.programmes.filter(p => p.org_id === o.id).length;
    
    // Calculate total funding properly
    let totalFund = 0;
    ECO_DATA.programmes.forEach(p => {
      if (p.org_id === o.id && p.funding_disclosed !== false) {
        let val = p.funding;
        if (typeof val === 'string') {
          val = parseFloat(val.replace(/,/g, ''));
        }
        if (typeof val === 'number' && !isNaN(val) && isFinite(val)) {
          totalFund += val;
        }
      }
    });
    totalFund = Math.round(totalFund * 100) / 100;
    
    html += `<div class="org-card floating-card" onclick="openOrgModal('${o.id}')" style="animation:floatInUp 0.5s ${i*0.06}s ease both;">
      <img class="org-card-logo" src="images/${o.img}" alt="${o.name}" onerror="this.style.opacity=0.3">
      <div class="org-card-name">${o.short}</div>
      <div class="org-card-role">${o.role}</div>
      ${count > 0 ? `<div class="org-card-meta">
        <span>${count} programme${count > 1 ? 's' : ''}</span>
        ${totalFund > 0 ? `<span class="org-card-sep">|</span><span>${fmtMoney(totalFund)}</span>` : ''}
      </div>` : ''}
    </div>`;
  });
  const gridEl = document.getElementById('org-grid');
  if (gridEl) gridEl.innerHTML = html || '<div style="text-align:center;padding:24px;color:var(--text-light)">No organizations loaded</div>';

  renderOrgImpactChart();
}

/* ─── Organization Impact: ranked horizontal bar — bar length = disclosed
   funding, color = organization's brand color, label = programmes + reach.
   Replaces the earlier bubble chart, which got crowded/overlapping once
   several organizations had similar-sized values. ─── */
function renderOrgImpactChart(){
  const ctx = document.getElementById('orgImpactChart');
  if (!ctx) return;
  if (charts.orgImpact) charts.orgImpact.destroy();

  const raw = ECO_DATA.orgs.map(o => {
    const progs = ECO_DATA.programmes.filter(p => p.org_id === o.id);
    let total = 0;
    progs.forEach(p => {
      if (p.funding_disclosed !== false) {
        let val = p.funding;
        if (typeof val === 'string') val = parseFloat(val.replace(/,/g, ''));
        if (typeof val === 'number' && !isNaN(val) && isFinite(val)) total += val;
      }
    });
    const provinces = new Set(progs.flatMap(p => p.geography || [])).size;
    return { label: o.short, count: progs.length, funding: Math.round(total), provinces, color: getOrgColor(o.short) };
  }).filter(p => p.count > 0);

  if (!raw.length) return;

  const points = raw.sort((a, b) => b.funding - a.funding);
  const maxFunding = Math.max(1, ...points.map(p => p.funding));

  charts.orgImpact = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: points.map(p => p.label),
      datasets: [{
        data: points.map(p => p.funding),
        backgroundColor: points.map(p => p.color + 'cc'),
        borderColor: points.map(p => p.color),
        borderWidth: 1,
        borderRadius: 6,
        barPercentage: 0.68
      }]
    },
    options: {
      indexAxis: 'y',
      layout: { padding: { right: 130 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => {
              const p = points[c.dataIndex];
              return `${fmtMoney(p.funding)} disclosed · ${p.count} programme(s) · ${p.provinces} province(s)`;
            }
          }
        },
        datalabels: {
          display: true,
          color: '#1a2540',
          anchor: 'end',
          align: 'end',
          clip: false,
          font: { family: 'Poppins', size: 9.5, weight: '600' },
          formatter: (v, c) => {
            const p = points[c.dataIndex];
            return `${fmtMoney(v)} · ${p.count} prog · ${p.provinces} prov`;
          }
        }
      },
      scales: {
        x: { beginAtZero: true, max: maxFunding * 1.05, grid: { color: 'rgba(26,107,181,0.07)' }, ticks: { font: { family: 'Poppins', size: 9 }, callback: v => fmtMoney(v) } },
        y: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: 10.5, weight: '600' } } }
      },
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: window.innerWidth > 768 ? 2.2 : 1.05
    }
  });
}

function openOrgModal(id){
  const o = orgById(id);
  if (!o) return;
  
  const progs = ECO_DATA.programmes.filter(p => p.org_id === id);
  
  // Calculate total funding properly
  let totalFund = 0;
  progs.forEach(p => {
    if (p.funding_disclosed !== false) {
      let val = p.funding;
      if (typeof val === 'string') {
        val = parseFloat(val.replace(/,/g, ''));
      }
      if (typeof val === 'number' && !isNaN(val) && isFinite(val)) {
        totalFund += val;
      }
    }
  });
  totalFund = Math.round(totalFund * 100) / 100;
  
  const provinces = new Set(progs.flatMap(p => p.geography || []));
  
  const logoEl = document.getElementById('modal-org-logo');
  if (logoEl) logoEl.src = 'images/' + o.img;
  const nameEl = document.getElementById('modal-org-name');
  if (nameEl) nameEl.textContent = o.name;
  const roleEl = document.getElementById('modal-org-role');
  if (roleEl) roleEl.textContent = o.role;
  
  let metaHtml = `
    <div class="eco-meta-chip"><strong>${o.freq || '—'}</strong>Reporting frequency</div>
    <div class="eco-meta-chip"><strong>${o.reports || '—'}</strong>Reporting focal point</div>
    <div class="eco-meta-chip"><strong>${progs.length}</strong>Programmes tracked</div>
    <div class="eco-meta-chip"><strong>${provinces.size}</strong>Provinces reached</div>
    <div class="eco-meta-chip"><strong>${totalFund > 0 ? fmtMoney(totalFund) : 'Partially disclosed'}</strong>Disclosed funding</div>`;
  const metaEl = document.getElementById('modal-org-meta');
  if (metaEl) metaEl.innerHTML = metaHtml;
  
  // Outcome indicators section
  let outcomeHtml = `
    <div class="eco-meta-chip"><strong>${o.outcome_job_creation ? Number(o.outcome_job_creation).toLocaleString() : '—'}</strong>Job Creation</div>
    <div class="eco-meta-chip"><strong>${o.outcome_revenue_growth ? fmtMoney(o.outcome_revenue_growth) : '—'}</strong>Revenue Growth</div>
    <div class="eco-meta-chip"><strong>${o.outcome_private_capital ? fmtMoney(o.outcome_private_capital) : '—'}</strong>Private Capital</div>
    <div class="eco-meta-chip"><strong>${o.outcome_sdg_contribution || '—'}</strong>SDG Contribution</div>`;
  const outcomeEl = document.getElementById('modal-outcome-indicators');
  if (outcomeEl) outcomeEl.innerHTML = outcomeHtml;
  
  let progHtml = '';
  if (progs.length){
    progs.forEach(p => {
      const st = (p.status || '').toLowerCase();
      // Format funding for display
      let displayFunding = 'Not disclosed';
      if (p.funding_disclosed !== false) {
        let val = p.funding;
        if (typeof val === 'string') {
          val = parseFloat(val.replace(/,/g, ''));
        }
        if (typeof val === 'number' && !isNaN(val) && isFinite(val) && val > 0) {
          displayFunding = fmtMoney(val);
        }
      }
      progHtml += `<tr><td><strong style="font-size:11.5px">${p.name}</strong></td><td>${(p.domains || []).join(', ')}</td>
        <td>${p.start_year}${p.end_year ? '–' + p.end_year : ''}</td>
        <td><span class="badge-status ${st}">${p.status || '—'}</span></td>
        <td>${displayFunding}</td></tr>`;
    });
  } else {
    progHtml = `<tr><td colspan="5" style="text-align:center;color:var(--text-light);padding:14px">No individual programmes tracked — coordinating / facilitating role.</td></tr>`;
  }
  const progEl = document.getElementById('modal-org-programmes');
  if (progEl) progEl.innerHTML = progHtml;
  
  const modal = document.getElementById('eco-org-modal');
  if (modal) modal.classList.add('active');
}

function closeOrgModal(){
  const modal = document.getElementById('eco-org-modal');
  if (modal) modal.classList.remove('active');
}

/* ═══════════════════════════ PROGRAMMES ═══════════════════════════ */
let progDomainFilter = '';

function populateProgrammeFilters(){
  const orgSel = document.getElementById('pg-filter-org');
  if (orgSel) {
    orgSel.innerHTML = '<option value="">All Organizations</option>';
    ECO_DATA.orgs.forEach(o => orgSel.innerHTML += `<option value="${o.id}">${o.short}</option>`);
  }
  const domSel = document.getElementById('pg-filter-geo');
  if (domSel) {
    domSel.innerHTML = '<option value="">All Provinces</option>';
    ECO_DATA.provinces.map(p=>p.name).sort().forEach(p => domSel.innerHTML += `<option value="${p}">${p}</option>`);
  }
}

function slugify(s){ return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''); }

function setDomainTab(domain){
  progDomainFilter = domain;
  const dropdown = document.getElementById('pg-filter-domain');
  if (dropdown) dropdown.value = domain;
  applyProgrammeFilters();
}

function getProgrammeFiltered(){
  const org = document.getElementById('pg-filter-org')?.value || '';
  const status = document.getElementById('pg-filter-status')?.value || '';
  const geo = document.getElementById('pg-filter-geo')?.value || '';
  const search = document.getElementById('pg-filter-search')?.value?.toLowerCase().trim() || '';
  return ECO_DATA.programmes.filter(p=>{
    if (progDomainFilter && !(p.domains || []).includes(progDomainFilter)) return false;
    if (org && p.org_id !== org) return false;
    if (status && p.status !== status) return false;
    if (geo && !(p.geography || []).includes(geo)) return false;
    if (search && !p.name.toLowerCase().includes(search)) return false;
    return true;
  });
}

function resetProgrammeFilters(){
  const orgEl = document.getElementById('pg-filter-org');
  const statusEl = document.getElementById('pg-filter-status');
  const geoEl = document.getElementById('pg-filter-geo');
  const domainEl = document.getElementById('pg-filter-domain');
  const searchEl = document.getElementById('pg-filter-search');
  if (orgEl) orgEl.value = '';
  if (statusEl) statusEl.value = '';
  if (geoEl) geoEl.value = '';
  if (domainEl) domainEl.value = '';
  if (searchEl) searchEl.value = '';
  progDomainFilter = '';
  applyProgrammeFilters();
}

function applyProgrammeFilters(){
  const data = getProgrammeFiltered();
  const countEl = document.getElementById('pg-count');
  if (countEl) countEl.textContent = data.length + ' programme' + (data.length !== 1 ? 's' : '') + ' match your filters';
  
  let html = '';
  data.forEach(p => {
    const st = (p.status || '').toLowerCase();
    
    // Format funding for display
    let displayFunding = 'Not disclosed';
    if (p.funding_disclosed !== false) {
      let val = p.funding;
      if (typeof val === 'string') {
        val = parseFloat(val.replace(/,/g, ''));
      }
      if (typeof val === 'number' && !isNaN(val) && isFinite(val) && val > 0) {
        displayFunding = fmtMoney(val);
      }
    }
    
    html += `<tr>
      <td><strong style="font-size:11.5px">${p.name}</strong><div style="font-size:9.5px;color:var(--text-light);margin-top:2px">${p.history || ''}</div></td>
      <td><div style="display:flex;align-items:center;gap:5px">${getOrgLogo(p.org_id,20)}<span style="font-size:10.5px">${p.org_name || p.org_id}</span></div></td>
      <td>${p.type || '—'}</td>
      <td>${(p.domains || []).join(', ')}</td>
      <td>${p.sector || '—'}</td>
      <td>${(p.geography || []).join(', ')}</td>
      <td>${p.start_year}${p.end_year ? '–' + p.end_year : ''}</td>
      <td><span class="badge-status ${st}">${p.status || '—'}</span></td>
      <td>${displayFunding}</td>
      <td>${p.gender_pct !== null && p.gender_pct !== undefined ? p.gender_pct + '% women' : '—'}</td>
    </tr>`;
  });
  const bodyEl = document.getElementById('programmes-table-body');
  if (bodyEl) bodyEl.innerHTML = html || '<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--text-light)">No programmes found</td></tr>';

  renderDomainStatusHeatmap(data);
  renderDomainFundingRankChart(data);
}

/* ─── Heatmap: Programmes by Domain × Status ───
   Pure HTML/CSS grid (no chart library) — one row per domain, one column per
   status, cell shade = how many programmes fall in that combination. This
   reads a cross-tab far more clearly than a stacked bar and never depends on
   an external chart plugin, so it always renders. ─── */
function renderDomainStatusHeatmap(data){
  const wrap = document.getElementById('domainStatusHeatmap');
  if (!wrap) return;

  const statuses = ['Ongoing', 'Planned', 'Completed', 'Paused'];
  const byDomain = {};
  data.forEach(p => {
    (p.domains && p.domains.length ? p.domains : ['Unspecified']).forEach(d => {
      if (!byDomain[d]) byDomain[d] = { Ongoing: 0, Planned: 0, Completed: 0, Paused: 0 };
      const st = statuses.includes(p.status) ? p.status : 'Ongoing';
      byDomain[d][st] += 1;
    });
  });

  const domains = Object.keys(byDomain).sort((a, b) => {
    const totalA = statuses.reduce((s, st) => s + byDomain[a][st], 0);
    const totalB = statuses.reduce((s, st) => s + byDomain[b][st], 0);
    return totalB - totalA;
  });

  if (!domains.length) {
    wrap.innerHTML = '<div style="text-align:center;padding:24px;color:var(--text-light)">No programmes match your filters</div>';
    return;
  }

  const maxCell = Math.max(1, ...domains.flatMap(d => statuses.map(st => byDomain[d][st])));
  const cellColor = (st, count) => {
    if (!count) return null; // renders as the muted "empty" style
    const base = STATUS_COLORS[st.toLowerCase()] || '#888';
    const intensity = 0.35 + 0.65 * (count / maxCell); // stronger color = more programmes
    // blend base color toward full opacity using an rgba overlay approach
    return `${base}${Math.round(intensity * 255).toString(16).padStart(2, '0')}`;
  };

  let html = '<table class="heatmap-table"><thead><tr><th class="heatmap-row-label">Domain</th>';
  statuses.forEach(st => { html += `<th>${st}</th>`; });
  html += '</tr></thead><tbody>';
  domains.forEach(d => {
    html += `<tr><td class="heatmap-row-label">${d}</td>`;
    statuses.forEach(st => {
      const count = byDomain[d][st];
      const bg = cellColor(st, count);
      html += bg
        ? `<td><div class="heatmap-cell" style="background:${bg}" title="${d} · ${st}: ${count}">${count}</div></td>`
        : `<td><div class="heatmap-cell empty">–</div></td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  wrap.innerHTML = html;
}

/* ─── Ranked bar: Disclosed funding footprint by domain ───
   A reliable native Chart.js chart (no extra plugin dependency) replacing
   the earlier treemap, which failed to render in some network environments. ─── */
function renderDomainFundingRankChart(data){
  const ctx = document.getElementById('domainFundingRankChart');
  if (!ctx) return;
  if (charts.domainFundingRank) charts.domainFundingRank.destroy();

  const byDomain = {};
  data.forEach(p => {
    if (p.funding_disclosed === false) return;
    let val = p.funding;
    if (typeof val === 'string') val = parseFloat(val.replace(/,/g, ''));
    if (typeof val !== 'number' || isNaN(val) || !isFinite(val) || val <= 0) return;
    (p.domains && p.domains.length ? p.domains : ['Unspecified']).forEach(d => {
      byDomain[d] = (byDomain[d] || 0) + val / (p.domains ? p.domains.length : 1);
    });
  });

  const labels = Object.keys(byDomain).sort((a, b) => byDomain[b] - byDomain[a]);
  if (!labels.length) {
    if (charts.domainFundingRank) charts.domainFundingRank.destroy();
    return;
  }
  const values = labels.map(d => Math.round(byDomain[d]));
  const maxVal = Math.max(...values);

  charts.domainFundingRank = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: labels.map((_, i) => SOURCE_COLORS[i % SOURCE_COLORS.length] + 'cc'),
        borderColor: labels.map((_, i) => SOURCE_COLORS[i % SOURCE_COLORS.length]),
        borderWidth: 1,
        borderRadius: 6,
        barPercentage: 0.7
      }]
    },
    options: {
      indexAxis: 'y',
      layout: { padding: { right: 60 } },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => fmtMoney(c.raw) } },
        datalabels: {
          display: true,
          color: '#1a2540',
          anchor: 'end',
          align: 'end',
          clip: false,
          font: { family: 'Poppins', size: 9.5, weight: '700' },
          formatter: (v) => fmtMoney(v)
        }
      },
      scales: {
        x: { beginAtZero: true, max: maxVal * 1.12, grid: { color: 'rgba(26,107,181,0.07)' }, ticks: { font: { family: 'Poppins', size: 9 }, callback: v => fmtMoney(v) } },
        y: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: 9.5 } } }
      },
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: window.innerWidth > 768 ? 1.5 : 1.05
    }
  });
}

function renderProgrammes(){
  populateProgrammeFilters();
  applyProgrammeFilters();
}

/* ═══════════════════════════ INDICATORS ═══════════════════════════ */
function setIndicatorView(view){
  currentIndicatorView = view;
  const outcomeTab = document.getElementById('itab-outcome');
  const outputTab = document.getElementById('itab-output');
  if (outcomeTab) outcomeTab.classList.toggle('active', view==='outcome');
  if (outputTab) outputTab.classList.toggle('active', view==='output');
  renderIndicatorMatrix();
}

function getStatusIcon(status) {
  if (status === 'tracked') {
    // ✅ Checkmark - Green
    return `<span class="cell-icon tracked"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>`;
  } else if (status === 'partial') {
    // ➖ Dash - Yellow/Orange
    return `<span class="cell-icon partial"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg></span>`;
  } else {
    // ✕ X mark - Red
    return `<span class="cell-icon not_tracked"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></span>`;
  }
}

function renderIndicatorMatrix(){
  const m = ECO_DATA.matrix;
  const indicators = currentIndicatorView === 'outcome' ? m.outcomeIndicators : m.outputIndicators;
  const statusMap = currentIndicatorView === 'outcome' ? m.outcomeStatus : m.outputStatus;
  const orgs = ECO_DATA.orgs;
  
  let thead = '<tr><th class="org-col">Organization</th>';
  indicators.forEach(ind=>{ thead += `<th>${ind}</th>`; });
  thead += '</tr>';
  
  let rows = '';
  orgs.forEach(o=>{
    const st = statusMap[o.id] || [];
    rows += `<tr><td class="org-col"><div style="display:flex;align-items:center;gap:6px">${getOrgLogo(o.id,20)}${o.short}</div></td>`;
    indicators.forEach((_,i)=>{
      const val = st[i] || 'not_tracked';
      rows += `<td>${getStatusIcon(val)}</td>`;
    });
    rows += '</tr>';
  });
  
  const headEl = document.getElementById('indicator-matrix-head');
  if (headEl) headEl.innerHTML = thead;
  const bodyEl = document.getElementById('indicator-matrix-body');
  if (bodyEl) bodyEl.innerHTML = rows || '<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--text-light)">No data</td></tr>';
  
  // feasibility summary chart
  let feasCount = {tracked:0, partial:0, not_tracked:0};
  orgs.forEach(o=>{
    const st = statusMap[o.id] || [];
    indicators.forEach((_,i)=>{ const v = st[i] || 'not_tracked'; feasCount[v]++; });
  });
  const ctx = document.getElementById('feasibilityChart');
  if (charts.feas) charts.feas.destroy();
  if (ctx) {
    charts.feas = new Chart(ctx,{
      type:'bar',
      data:{ labels:['Tracked & Disclosable','Partial / Conditional','Not Tracked'],
        datasets:[{ data:[feasCount.tracked, feasCount.partial, feasCount.not_tracked],
          backgroundColor:['rgba(26,155,95,0.75)','rgba(200,168,0,0.75)','rgba(224,82,82,0.65)'],
          borderWidth:0, borderRadius:6 }]},
      options:{ indexAxis:'y', plugins:{legend:{display:false}},
        scales:{ x:{beginAtZero:true, grid:{color:'rgba(26,107,181,0.07)'}, ticks:{font:{family:'Poppins',size:9}}},
                 y:{grid:{display:false}, ticks:{font:{family:'Poppins',size:10}}}},
        responsive:true, maintainAspectRatio:true, aspectRatio: window.innerWidth>768?3.2:1.6 }
    });
  }
}

function renderIndicators(){
  renderIndicatorMatrix();
  renderOutcomeReadinessChart();
}

/* ─── Ranked bar: Outcome indicator readiness by organization ───
   Replaces the earlier radar chart — with several organizations at similar
   scores a radar's overlapping polygons got hard to tell apart; a sorted
   horizontal bar reads unambiguously at a glance. ─── */
function renderOutcomeReadinessChart(){
  const ctx = document.getElementById('outcomeReadinessChart');
  if (!ctx) return;
  if (charts.outcomeReadiness) charts.outcomeReadiness.destroy();

  const indicators = ECO_DATA.matrix.outcomeIndicators;
  const statusMap = ECO_DATA.matrix.outcomeStatus;
  const scoreOf = s => s === 'tracked' ? 100 : s === 'partial' ? 50 : 0;

  const orgScores = ECO_DATA.orgs.map(o => {
    const st = statusMap[o.id] || [];
    const scores = (indicators || []).map((_, i) => scoreOf(st[i] || 'not_tracked'));
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    return { label: o.short, avg, color: getOrgColor(o.short) };
  }).filter(x => x.avg > 0);

  if (!orgScores.length) return;

  const top = orgScores.sort((a, b) => b.avg - a.avg).slice(0, 8);

  charts.outcomeReadiness = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: top.map(t => t.label),
      datasets: [{
        data: top.map(t => t.avg),
        backgroundColor: top.map(t => t.color + 'cc'),
        borderColor: top.map(t => t.color),
        borderWidth: 1,
        borderRadius: 6,
        barPercentage: 0.68
      }]
    },
    options: {
      indexAxis: 'y',
      layout: { padding: { right: 40 } },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => `${c.raw}% average readiness` } },
        datalabels: {
          display: true,
          color: '#1a2540',
          anchor: 'end',
          align: 'end',
          clip: false,
          font: { family: 'Poppins', size: 9.5, weight: '700' },
          formatter: (v) => `${v}%`
        }
      },
      scales: {
        x: { beginAtZero: true, max: 100, grid: { color: 'rgba(26,107,181,0.07)' }, ticks: { font: { family: 'Poppins', size: 9 }, callback: v => v + '%' } },
        y: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: 10 } } }
      },
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: window.innerWidth > 768 ? 1.5 : 1.05
    }
  });
}

/* ─── MOBILE SIDEBAR TOGGLE ─── */
function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const btn = document.getElementById('mobileMenuBtn');
  const isOpen = sidebar.classList.toggle('mobile-open');
  if (overlay) overlay.classList.toggle('active', isOpen);
  if (btn) btn.classList.toggle('open', isOpen);
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        const btn = document.getElementById('mobileMenuBtn');
        if (sidebar) sidebar.classList.remove('mobile-open');
        if (overlay) overlay.classList.remove('active');
        if (btn) btn.classList.remove('open');
      }
    });
  });
});

/* ─── ACCESS LEVEL ─── */
function applyAccessLevelRestrictions() {
  const token = localStorage.getItem('ess_token');
  if (!token) return;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const accessLevel = payload.accessLevel || 'standard';
    window.userAccessLevel = accessLevel;
  } catch (e) { console.error('Failed to decode token:', e); }
}

document.addEventListener('DOMContentLoaded', applyAccessLevelRestrictions);