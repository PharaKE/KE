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
    showPage('fundraising');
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
  'KE': '#1FA855',            // green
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


function setSheetTop(){
  const tb = document.querySelector('.topbar');
  if (tb) document.documentElement.style.setProperty('--sheet-top', Math.round(tb.getBoundingClientRect().bottom) + 'px');
}
function updateFilterBadge(){
  const badge = document.getElementById('filterBadge'); if (!badge) return;
  const sheet = document.querySelector('.page.active .filter-sheet');
  let n = 0;
  if (sheet) sheet.querySelectorAll('select, input[type="text"]').forEach(el => { if (String(el.value || '').trim()) n++; });
  badge.textContent = n;
  badge.style.display = n ? 'flex' : 'none';
}
function openFilterSheet(id){
  setSheetTop();
  document.getElementById(id)?.classList.add('open');
  document.body.classList.add('sheet-open');
  document.getElementById('mobileFilterBtn')?.setAttribute('aria-expanded', 'true');
}
function openCurrentPageFilterSheet(){
  if (document.body.classList.contains('sheet-open')) return closeFilterSheet();   // button doubles as a toggle
  const active = document.querySelector('.page.active');
  if (!active) return;
  if (active.id === 'page-fundraising') openFilterSheet('fr-sheet');
  else if (active.id === 'page-programmes') openFilterSheet('pg-sheet');
}
function closeFilterSheet(){
  document.querySelectorAll('.filter-sheet.open').forEach(s => s.classList.remove('open'));
  document.body.classList.remove('sheet-open');
  document.getElementById('mobileFilterBtn')?.setAttribute('aria-expanded', 'false');
  updateFilterBadge();
}
window.addEventListener('resize', setSheetTop);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeFilterSheet(); });
document.addEventListener('change', e => { if (e.target.closest && e.target.closest('.filter-sheet')) updateFilterBadge(); });
document.addEventListener('input',  e => { if (e.target.closest && e.target.closest('.filter-sheet')) updateFilterBadge(); });
document.addEventListener('click',  e => { if (e.target.closest && e.target.closest('[data-filter-reset]')) setTimeout(updateFilterBadge, 0); });



/* ─── NAVIGATION ─── */
function showPage(name) {
  closeFilterSheet();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.querySelectorAll('.top-nav-item').forEach(b => b.classList.remove('active'));
  const topNav = document.querySelector(`.top-nav-item[data-page="${name}"]`);
  if (topNav) topNav.classList.add('active');
  document.querySelectorAll('.mob-nav-item').forEach(b => b.classList.remove('active'));
  const mobNav = document.querySelector(`.mob-nav-item[data-page="${name}"]`);
  if (mobNav) mobNav.classList.add('active');

  // ── SHOW/HIDE the filter button using has-filters (same as GEI) ──
  const FILTER_PAGES = ['fundraising', 'programmes'];
  document.body.classList.toggle('has-filters', FILTER_PAGES.includes(name));
  updateFilterBadge();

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
  flTreemap('domainChart', domLabels, domData);
  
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
            display: true,
            color: '#fff',
            font: { family: 'Poppins', size: 10.5, weight: '700' },
            formatter: (v) => `${Math.round(v / sTotal * 100)}%`
          }
        },
        responsive:true, maintainAspectRatio:false, cutout:'62%' },
      plugins: [htmlLegendPlugin('sourceChart'), {
        id: 'centerText',
        beforeDatasetsDraw: function(chart) {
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

/* ─── Aligned HTML legend (dot · name · %) shared by the source donut + domain polar charts ───
   Items are listed largest → smallest, in the same order as the slices. Click an item to show/hide a slice. */
function ensureLegendWrap(canvas){
  let wrap = canvas.closest('.cl-wrap');
  if (wrap) return wrap;
  wrap = document.createElement('div'); wrap.className = 'cl-wrap';
  const box = document.createElement('div'); box.className = 'cl-canvas';
  const list = document.createElement('ul'); list.className = 'cl-legend';
  canvas.parentNode.insertBefore(wrap, canvas);
  box.appendChild(canvas); wrap.appendChild(box); wrap.appendChild(list);
  return wrap;
}
function htmlLegendPlugin(canvasId){
  return {
    id: 'htmlLegend',
    afterUpdate(chart){
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      const list = ensureLegendWrap(canvas).querySelector('.cl-legend');
      const ds = chart.data.datasets[0];
      const sig = chart.id + '|' + chart.data.labels.map((l, i) => l + ':' + ds.data[i] + ':' + (chart.getDataVisibility(i) ? 1 : 0)).join(',');
      if (list._sig === sig) return;            // nothing changed (e.g. a hover update) → leave the DOM alone
      list._sig = sig;
      const total = ds.data.reduce((s, v) => s + (+v || 0), 0) || 1;
      list.innerHTML = '';
      chart.data.labels.forEach((label, i) => {
        const color = Array.isArray(ds.borderColor) ? ds.borderColor[i] : ds.borderColor;
        const pct = Math.round((+ds.data[i] || 0) / total * 100);
        const li = document.createElement('li');
        li.className = 'cl-item' + (chart.getDataVisibility(i) ? '' : ' off');
        li.innerHTML = `<i style="background:${color}"></i><span class="cl-name" title="${escHtml(String(label))}">${escHtml(String(label))}</span><b class="cl-pct">${pct < 1 ? '<1' : pct}%</b>`;
        li.addEventListener('click', () => { chart.toggleDataVisibility(i); chart.update(); });
        list.appendChild(li);
      });
    }
  };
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

/* ─── Sankey: Organization → Domain → Status (custom SVG, Flourish-style) ─── */
const SANKEY_DOMAIN_SHORT = {
  'Digital Economy & Fintech':'Digital & Fintech', 'Tourism & Hospitality':'Tourism', 'Manufacturing & Light Industry':'Manufacturing',
  'Green & Climate-Smart Business':'Green Business', 'Women Economic Empowerment':"Women's Empowerment", 'Handicraft & Creative Industry':'Handicraft',
  'Financial Services & Access to Finance':'Finance Access'
};
const SANKEY_DOMAIN_PALETTE = ['#4e79e7','#16b8a6','#f2a33a','#e8634f','#a66bd6','#e0569a','#4cb5e8','#8fbf4a'];
const SANKEY_STATUS_COLOR = { Ongoing:'#1a9b5f', Planned:'#3b82f6', Completed:'#8b6fd6', Paused:'#f0a020', Unknown:'#9aa8b8' };
const SANKEY_GREY = '#aab6c4';
let sankeyRO = null, sankeyLastW = 0;

function renderFlowSankeyChart(){
  const host = document.getElementById('flowSankey');
  if (!host) return;
  host.innerHTML = '';
  if (typeof d3 === 'undefined' || typeof d3.sankey !== 'function') {
    host.innerHTML = '<div style="text-align:center;color:var(--text-light);font-size:11px;padding:20px 0">Flow chart library unavailable — check network access to cdn.jsdelivr.net</div>';
    return;
  }

  // 1) bucket the long tail of domains / orgs so every band stays readable
  const domainTotals = {};
  ECO_DATA.programmes.forEach(p => {
    const domains = (p.domains && p.domains.length) ? p.domains : ['Unspecified'];
    domains.forEach(d => { domainTotals[d] = (domainTotals[d] || 0) + 1 / domains.length; });
  });
  const grandTotal = Object.values(domainTotals).reduce((a, b) => a + b, 0) || 1;
  const rankedDomains = Object.keys(domainTotals).sort((a, b) => domainTotals[b] - domainTotals[a]);
  const keepDomains = new Set(rankedDomains.filter((d, i) => i < 6 && domainTotals[d] / grandTotal >= 0.06));
  const bucketDomain = d => keepDomains.has(d) ? d : 'Other Domains';

  const orgTotals = {};
  ECO_DATA.programmes.forEach(p => {
    const org = orgById(p.org_id);
    const label = org ? org.short : (p.org_name || 'Other');
    orgTotals[label] = (orgTotals[label] || 0) + 1;
  });
  const rankedOrgs = Object.keys(orgTotals).sort((a, b) => orgTotals[b] - orgTotals[a]);
  const keepOrgs = new Set(rankedOrgs.slice(0, 9));
  const bucketOrg = o => keepOrgs.has(o) ? o : 'Other Orgs';

  // 2) nodes + links
  const nodes = [], nodeIdx = new Map();
  const domainOrder = rankedDomains.filter(d => keepDomains.has(d));
  if (rankedDomains.some(d => !keepDomains.has(d))) domainOrder.push('Other Domains');
  const colorOf = (col, name) => {
    if (col === 0) return name === 'Other Orgs' ? SANKEY_GREY : getOrgColor(name);
    if (col === 1) return name === 'Other Domains' ? SANKEY_GREY : SANKEY_DOMAIN_PALETTE[domainOrder.indexOf(name) % SANKEY_DOMAIN_PALETTE.length];
    return SANKEY_STATUS_COLOR[name] || SANKEY_GREY;
  };
  const nodeOf = (col, name) => {
    const k = col + '|' + name;
    if (!nodeIdx.has(k)) { nodeIdx.set(k, nodes.length); nodes.push({ name, col, color: colorOf(col, name) }); }
    return nodeIdx.get(k);
  };
  const flows = {};
  ECO_DATA.programmes.forEach(p => {
    const org = orgById(p.org_id);
    const orgLabel = bucketOrg(org ? org.short : (p.org_name || 'Other'));
    const domains = (p.domains && p.domains.length) ? p.domains : ['Unspecified'];
    const status = p.status || 'Unknown';
    const bucketed = [...new Set(domains.map(bucketDomain))];
    bucketed.forEach(d => {
      const w = 1 / bucketed.length;
      const k1 = nodeOf(0, orgLabel) + '>' + nodeOf(1, d);
      const k2 = nodeOf(1, d) + '>' + nodeOf(2, status);
      flows[k1] = (flows[k1] || 0) + w;
      flows[k2] = (flows[k2] || 0) + w;
    });
  });
  const links = Object.entries(flows).map(([k, v]) => {
    const [source, target] = k.split('>').map(Number);
    return { source, target, value: Math.round(v * 100) / 100 };
  }).filter(l => l.value > 0);
  if (!links.length) return;

  // 3) layout
  const W = Math.max(host.clientWidth || 0, 640);
  const colCount = [0, 0, 0]; nodes.forEach(n => colCount[n.col]++);
  const H = Math.max(380, Math.min(680, Math.max(...colCount) * 36 + 70));
  const M = { top: 30, right: 128, bottom: 8, left: 88 };
  const graph = d3.sankey()
    .nodeWidth(14).nodePadding(18).nodeSort((a, b) => b.value - a.value)
    .extent([[M.left, M.top], [W - M.right, H - M.bottom]])({ nodes: nodes.map(n => ({ ...n })), links: links.map(l => ({ ...l })) });

  // 4) draw
  const svg = d3.select(host).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'Programme flow from organization to domain to status')
    .style('font-family', "'Poppins', sans-serif");
  const defs = svg.append('defs');
  graph.links.forEach((l, i) => {
    const g = defs.append('linearGradient').attr('id', 'fsk-g' + i).attr('gradientUnits', 'userSpaceOnUse').attr('x1', l.source.x1).attr('x2', l.target.x0);
    g.append('stop').attr('offset', '0%').attr('stop-color', l.source.color);
    g.append('stop').attr('offset', '100%').attr('stop-color', l.target.color);
  });

  // column headers
  ['Organization', 'Domain', 'Status'].forEach((t, col) => {
    const n = graph.nodes.find(x => x.col === col); if (!n) return;
    svg.append('text').text(t.toUpperCase()).attr('x', (n.x0 + n.x1) / 2).attr('y', 12)
      .attr('text-anchor', 'middle').attr('font-size', 9.5).attr('font-weight', 700).attr('letter-spacing', '0.09em').attr('fill', '#8aa0b8');
  });

  const BASE_OP = 0.42;
  const link = svg.append('g').attr('fill', 'none').selectAll('path').data(graph.links).join('path')
    .attr('class', 'fsk-link').attr('d', d3.sankeyLinkHorizontal())
    .attr('stroke', (d, i) => `url(#fsk-g${i})`).attr('stroke-width', d => Math.max(1.5, d.width)).attr('stroke-opacity', BASE_OP);

  const node = svg.append('g').selectAll('g').data(graph.nodes).join('g').attr('class', 'fsk-node');
  node.append('rect').attr('x', d => d.x0).attr('y', d => d.y0).attr('width', d => d.x1 - d.x0)
    .attr('height', d => Math.max(3, d.y1 - d.y0)).attr('rx', 3).attr('fill', d => d.color);
  const fmtV = v => (Math.round(v * 10) / 10).toString();
  const labelOf = d => d.col === 1 ? (SANKEY_DOMAIN_SHORT[d.name] || d.name) : d.name;
  node.append('text').attr('y', d => (d.y0 + d.y1) / 2).attr('dy', '0.35em')
    .attr('x', d => d.col === 0 ? d.x0 - 9 : d.x1 + 9).attr('text-anchor', d => d.col === 0 ? 'end' : 'start')
    .attr('font-size', 11).attr('fill', '#1a2540').style('pointer-events', 'none')
    .each(function(d){
      const t = d3.select(this);
      t.append('tspan').text(labelOf(d)).attr('font-weight', 700);
      t.append('tspan').text('  ' + fmtV(d.value)).attr('font-weight', 500).attr('fill', '#7b92ab');
    });

  // 5) hover: trace a node or ribbon, fade the rest
  const tip = d3.select(host).append('div').attr('class', 'fsk-tip');
  const place = ev => {
    const r = host.getBoundingClientRect();
    const x = Math.min(ev.clientX - r.left + 14, r.width - 190), y = ev.clientY - r.top + 14;
    tip.style('left', Math.max(0, x) + 'px').style('top', y + 'px');
  };
  const reset = () => { link.attr('stroke-opacity', BASE_OP); tip.style('opacity', 0); };
  link.on('mouseenter', function(ev, d){
      link.attr('stroke-opacity', l => l === d ? 0.8 : 0.1);
      tip.html(`<b>${escHtml(labelOf(d.source))}</b> → <b>${escHtml(labelOf(d.target))}</b><br><span>${fmtV(d.value)} programme${d.value === 1 ? '' : 's'}</span>`).style('opacity', 1);
      place(ev);
    }).on('mousemove', place).on('mouseleave', reset);
  node.on('mouseenter', function(ev, d){
      link.attr('stroke-opacity', l => (l.source === d || l.target === d) ? 0.8 : 0.1);
      tip.html(`<b>${escHtml(labelOf(d))}</b><br><span>${fmtV(d.value)} programme${d.value === 1 ? '' : 's'}</span>`).style('opacity', 1);
      place(ev);
    }).on('mousemove', place).on('mouseleave', reset);

  // redraw when the card width changes (sidebar toggle, rotate, resize)
  sankeyLastW = host.clientWidth;
  if (window.ResizeObserver && !sankeyRO) {
    let t = null;
    sankeyRO = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => { const el = document.getElementById('flowSankey'); if (el && el.clientWidth && Math.abs(el.clientWidth - sankeyLastW) > 24) renderFlowSankeyChart(); }, 160);
    });
    sankeyRO.observe(host);
  }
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

  ensureLegendWrap(ctx);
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
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => `${c.label}: ${fmtMoney(c.raw)}` } }
      },
      scales: { r: { ticks: { display: false }, grid: { color: 'rgba(26,107,181,0.08)' } } },
      responsive: true,
      maintainAspectRatio: false
    },
    plugins: [htmlLegendPlugin('domainFundingPolarChart')]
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
    if (e.target.closest('[data-tomap]')) return document.querySelector('.map-shell')?.scrollIntoView({ behavior:'smooth', block:'center' });
    const t = e.target.closest('[data-prov]'); if (t) selectProvince(t.dataset.prov);
  });
  document.getElementById('map-chip-go')?.addEventListener('click', () =>
    document.getElementById('province-insights')?.scrollIntoView({ behavior:'smooth', block:'start' }));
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
  if (mapSelected && !byKey[mapSelected]) mapSelected = null;
  updateMapChip();
  renderMapPanel();
}

function selectProvince(key){
  mapSelected = (key && key === mapSelected) ? null : key;
  if (provinceLayer) provinceLayer.eachLayer(l => provinceLayer.resetStyle(l));
  if (mapSelected && provinceLayer){
    provinceLayer.eachLayer(l => { if (normProv(l.feature.properties.name) === mapSelected) l.bringToFront(); });
  }
  updateMapChip();
  renderMapPanel();
}

/* ─── map chip: follows the selected province ─── */
function updateMapChip(){
  const { byKey, totalFunding, data } = mapState;
  const r = mapSelected && byKey[mapSelected];
  const go = document.getElementById('map-chip-go');
  if (r){
    const share = totalFunding ? Math.round(r.funding / totalFunding * 100) : 0;
    safeSetText('map-chip-label', r.name);
    safeSetText('map-chip-total', r.count ? fmtMoney(r.funding) : '—');
    safeSetText('map-chip-meta', r.count ? `${r.count} programme${r.count===1?'':'s'} · ${share}% of mapped` : 'No programmes recorded');
    if (go) go.hidden = false;
  } else {
    safeSetText('map-chip-label', 'Total mapped funding');
    safeSetText('map-chip-total', fmtMoney(totalFunding));
    safeSetText('map-chip-meta', `${data.length} programme${data.length===1?'':'s'} · ${Object.values(byKey).filter(x=>x.count>0).length}/25 provinces`);
    if (go) go.hidden = true;
  }
}

/* ─── Province Insights (separate section — filters itself to the clicked province) ─── */
function renderMapPanel(){
  const el = document.getElementById('map-panel'); if (!el) return;
  const { byKey, totalFunding, data } = mapState;
  const ranked = Object.values(byKey).filter(r => r.count > 0).sort((a,b) => b.funding - a.funding || b.count - a.count);
  const maxF = Math.max(1, ...ranked.map(r => r.funding));
  const bar = (pct, color) => `<div class="pv-bar"><span style="width:${Math.max(3, Math.min(100, pct))}%;background:${color}"></span></div>`;
  const stat = (k, v) => `<div class="pv-stat"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const orgRow = (o, sub, pct) => `
    <div class="pv-org">
      <div class="pv-org-top"><span class="pv-org-name">${getOrgLogo(o.id, 22)}<span>${escHtml(o.name)}</span></span><b>${o.funding ? fmtMoney(o.funding) : 'Not disclosed'}</b></div>
      ${bar(pct, getOrgColor(o.name))}<div class="pv-org-sub">${sub}</div>
    </div>`;

  const natRow = ({ tag, attr = '', lead, name, sub, amount, share, pct, color }) => `
    <${tag} class="pv-row${tag === 'button' ? ' is-link' : ''}"${attr}>
      <span class="pv-row-lead">${lead}</span>
      <span class="pv-row-main"><b>${name}</b><small>${sub}</small></span>
      <span class="pv-row-val"><b>${amount}</b><small>${share}</small></span>
      <span class="pv-row-bar"><span style="width:${Math.max(3, Math.min(100, pct))}%;background:${color}"></span></span>
    </${tag}>`;

  /* —— national view —— */
  if (!mapSelected || !byKey[mapSelected]){
    const orgTot = {};
    data.forEach(p => { const o = orgById(p.org_id), n = o ? o.short : (p.org_name || 'Other'); const x = orgTot[n] || (orgTot[n] = { name:n, id:p.org_id, funding:0, count:0 }); x.funding += numFund(p); x.count++; });
    const orgs = Object.values(orgTot).sort((a,b) => b.funding - a.funding || b.count - a.count), maxO = Math.max(1, ...orgs.map(o => o.funding)), orgSum = orgs.reduce((s, o) => s + o.funding, 0);
    el.innerHTML = `
      <div class="pv-head"><div>
        <div class="pv-eyebrow">National overview</div>
        <div class="pv-title">All of Cambodia</div>
        <div class="pv-sub">Click a province on the map, or pick one below, to filter this section to it.</div>
      </div></div>
      <div class="pv-stats">
        ${stat('Mapped funding', fmtMoney(totalFunding))}${stat('Programmes', data.length)}
        ${stat('Provinces covered', `${ranked.length}<small> / 25</small>`)}${stat('Organizations', orgs.length)}
      </div>
      <div class="pv-cols even">
        <div>
          <div class="pv-section">Provinces <em>${ranked.length} · by funding</em></div>
          <div class="pv-list">
          ${ranked.map((r, i) => natRow({ tag:'button', attr:` type="button" data-prov="${r.key}"`, lead:`<span class="pv-rank-n">${String(i + 1).padStart(2, '0')}</span>`,
            name:escHtml(r.name), sub:plural(r.count, 'programme'), amount:fmtMoney(r.funding), share:(totalFunding ? Math.round(r.funding / totalFunding * 100) : 0) + '% of total',
            pct:r.funding / maxF * 100, color:gradientColor(Math.sqrt(r.funding / maxF)) })).join('') || '<div class="pv-empty">No programmes match the current filters.</div>'}
          </div>
        </div>
        <div>
          <div class="pv-section">Funders <em>${orgs.length} · nationwide</em></div>
          <div class="pv-list">
          ${orgs.map(o => natRow({ tag:'div', lead:getOrgLogo(o.id, 28),
            name:escHtml(o.name), sub:plural(o.count, 'programme'), amount:o.funding ? fmtMoney(o.funding) : 'Not disclosed', share:(orgSum ? Math.round(o.funding / orgSum * 100) : 0) + '% of total',
            pct:o.funding / maxO * 100, color:getOrgColor(o.name) })).join('') || '<div class="pv-empty">No data.</div>'}
          </div>
        </div>
      </div>
      <div class="pv-foot">Programme funding is split evenly across the provinces it covers.</div>`;
    return;
  }

  /* —— selected province —— */
  const r = byKey[mapSelected];
  const rank = ranked.findIndex(x => x.key === r.key) + 1;
  const share = totalFunding ? Math.round(r.funding / totalFunding * 100) : 0;
  const orgs = Object.values(r.orgs).sort((a,b) => b.funding - a.funding || b.count - a.count), maxO = Math.max(1, ...orgs.map(o => o.funding));
  const progs = [...r.progs].sort((a,b) => b.share - a.share);
  el.innerHTML = `
    <div class="pv-head">
      <div>
        <div class="pv-eyebrow">Province</div>
        <div class="pv-title">${escHtml(r.name)} ${r.count ? `<span class="pv-rank">#${rank} of ${ranked.length} by funding</span>` : ''}</div>
        <div class="pv-sub">${r.count ? `${share}% of mapped national funding` : 'No programmes recorded in this province'}</div>
      </div>
      <div class="pv-actions">
        <button type="button" class="pv-btn" data-tomap>↑ Back to map</button>
        <button type="button" class="pv-btn" data-back>✕ Clear selection</button>
      </div>
    </div>
    <div class="pv-stats">
      ${stat('Funding', fmtMoney(r.funding))}${stat('Share of national', share + '%')}${stat('Programmes', r.count)}${stat('Organizations', orgs.length)}
    </div>
    ${r.count ? `
    <div class="pv-cols">
      <div>
        <div class="pv-section">Funding by organization</div>
        ${orgs.map(o => orgRow(o, `${plural(o.count, 'programme')}${r.funding ? ` · ${Math.round(o.funding / r.funding * 100)}% of province` : ''}`, o.funding / maxO * 100)).join('')}
      </div>
      <div>
        <div class="pv-section">Programmes in ${escHtml(r.name)} <em>${progs.length}</em></div>
        <div class="pv-scroll">
        ${progs.map(({p, share, total, disclosed}) => {
          const st = (p.status || '').toLowerCase(), o = orgById(p.org_id);
          return `<div class="pv-prog">
            <div>
              <div class="pv-prog-name">${escHtml(p.name)}</div>
              <div class="pv-prog-meta">
                <span class="pv-org-name">${getOrgLogo(p.org_id, 18)}<span>${escHtml(o ? o.short : (p.org_name || 'Other'))}</span></span>
              </div>
            </div>
            <div class="pv-prog-nums">
              <div><small>Status</small><b class="pv-st ${st}">${escHtml(p.status || '—')}</b></div>
              <div><small>Allocated here</small><b>${disclosed ? fmtMoney(share) : 'Not disclosed'}</b></div>
              <div><small>Programme total</small><b>${disclosed ? fmtMoney(total) : '—'}</b></div>
              <div><small>Timeline</small><b>${p.start_year || '—'}–${p.end_year || '—'}</b></div>
            </div>
          </div>`; }).join('')}
        </div>
      </div>
    </div>
    <div class="pv-foot">Programme funding is split evenly across the provinces it covers.</div>` : ''}`;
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
  
  const labels = Object.keys(bySource).sort((a, b) => bySource[b] - bySource[a]);
  const dataValues = labels.map(l => bySource[l]);
  const sTotal = dataValues.reduce((s, v) => s + v, 0);
  
  // Round total
  const roundedTotal = Math.round(sTotal * 100) / 100;
  
  const ctx = document.getElementById('sourceChart');
  if (charts.source) charts.source.destroy();
  
  if (ctx && labels.length > 0) {
    ensureLegendWrap(ctx);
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
          legend: { display: false },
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
        maintainAspectRatio: false, 
        cutout: '62%' 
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
  const list = ECO_DATA.orgs.map(o => {
    const progs = ECO_DATA.programmes.filter(p => p.org_id === o.id);
    const funding = progs.reduce((s, p) => s + (p.funding_disclosed !== false ? flNum(p.funding) : 0), 0);
    return { o, count:progs.length, funding };
  });
  const open = x => `type="button" onclick="openOrgModal('${x.o.id}')"`;
  const logo = o => `<img src="images/${escHtml(o.img)}" alt="" onerror="this.style.visibility='hidden'">`;
    // one list: orgs with tracked programmes first (by funding), then the rest A–Z
  const tracked = list.filter(x => x.count).sort((a, b) => b.funding - a.funding);
  const others  = list.filter(x => !x.count).sort((a, b) => a.o.short.localeCompare(b.o.short));
  const all = [...tracked, ...others];
  let html = all.length ? `
    <div class="od-head"><span>Organization</span><span>Programmes</span><span>Disclosed funding</span></div>
    ${all.map(x => `<button class="od-row" ${open(x)}>
      <span class="od-org">${logo(x.o)}<span><b>${escHtml(x.o.short)}</b><small>${escHtml(x.o.role)}</small></span></span>
      <span class="od-num">${x.count ? `${x.count}<small> prog</small>` : '—'}</span>
      <span class="od-num">${x.funding ? fmtMoney(x.funding) : '—'}</span>
    </button>`).join('')}` : '';
  const el = document.getElementById('org-grid');
  if (el) el.innerHTML = html || '<p>No organizations loaded</p>';

  renderOrgImpactChart();
}

/* ─── Organization Impact: ranked horizontal bar — bar length = disclosed
   funding, color = organization's brand color, label = programmes + reach.
   Replaces the earlier bubble chart, which got crowded/overlapping once
   several organizations had similar-sized values. ─── */
function renderOrgImpactChart(){
  const items = ECO_DATA.orgs.map(o => {
    const progs = ECO_DATA.programmes.filter(p => p.org_id === o.id);
    const funding = progs.reduce((s, p) => s + (p.funding_disclosed !== false ? flNum(p.funding) : 0), 0);
    const prov = new Set(progs.flatMap(p => p.geography || [])).size;
    return { name:o.short, size:funding, count:progs.length, color:getOrgColor(o.short),
      legend:`${fmtMoney(funding)} | ${progs.length} prog`,
      tip:[o.short, `Funding: ${fmtMoney(funding)}`, `Programmes: ${progs.length}`, `Provinces: ${prov}`] };
  }).filter(x => x.count > 0);
  flBubbles('orgImpactChart', items, window.innerWidth > 768 ? [600, 440] : [360, 380]);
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
  const flows = {};
  data.forEach(p => {
    const v = p.funding_disclosed !== false ? flNum(p.funding) : 0;
    if (v <= 0) return;
    const org = orgById(p.org_id)?.short || p.org_name || 'Other';
    const doms = p.domains?.length ? p.domains : ['Unspecified'];
    doms.forEach(d => { const k = org + '|' + d; flows[k] = (flows[k] || 0) + v / doms.length; });
  });
  flChord('domainFundingRankChart', Object.entries(flows).map(([k, v]) => [...k.split('|'), v]));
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
      data:{ labels:[['Tracked &','Disclosable'],['Partial /','Conditional'],['Not','Tracked']],
        datasets:[{ data:[feasCount.tracked, feasCount.partial, feasCount.not_tracked],
          backgroundColor:['rgba(26,155,95,0.75)','rgba(200,168,0,0.75)','rgba(224,82,82,0.65)'],
          borderWidth:0, borderRadius:6 }]},
      options:{ layout:{ padding:{ top:22 } },
        plugins:{ legend:{display:false},
          datalabels:{ display:true, anchor:'end', align:'top', color:'#1a2540', font:{family:'Poppins',size:12,weight:'700'}, formatter:v=>v } },
        scales:{ y:{beginAtZero:true, grid:{color:'rgba(26,107,181,0.07)'}, ticks:{precision:0, font:{family:'Poppins',size:9}}},
                 x:{grid:{display:false}, ticks:{font:{family:'Poppins',size:10}}}},
        responsive:true, maintainAspectRatio:true, aspectRatio: window.innerWidth>768?1.8:1.2 }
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
  const indicators = ECO_DATA.matrix.outcomeIndicators || [];
  const statusMap = ECO_DATA.matrix.outcomeStatus;
  const score = s => s === 'tracked' ? 100 : s === 'partial' ? 50 : 0;
  const items = ECO_DATA.orgs.map(o => {
    const st = statusMap[o.id] || [];
    const avg = indicators.length ? Math.round(indicators.reduce((s, _, i) => s + score(st[i]), 0) / indicators.length) : 0;
    return { name:o.short, size:avg, color:getOrgColor(o.short), value:`${avg}%`, show:true, tip:[o.short, `${avg}% outcome readiness`] };
  }).filter(x => x.size > 0).sort((a, b) => b.size - a.size).slice(0, 8);
  flBubbles('outcomeReadinessChart', items, [400, 360]);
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
/* ─── Flourish-style D3 charts ─── */
function flNum(v){ const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; }
function flSvg(id, w, h){
  const host = d3.select('#' + id); host.html('');
  return host.append('svg').attr('viewBox', `0 0 ${w} ${h}`);
}
function flText(g, lines, size, anchor){
  lines.forEach((t, i) => g.append('text').attr('text-anchor', anchor || 'start').attr('y', i * size * 1.25)
    .attr('font-size', size).attr('font-weight', i ? 500 : 700).text(t));
}
function flTreemap(id, labels, values){
  const svg = flSvg(id, 440, 300);
  if (!labels.length) return;
  const root = d3.hierarchy({ children: labels.map((name, i) => ({ name, v: values[i], c: SANKEY_DOMAIN_PALETTE[i % SANKEY_DOMAIN_PALETTE.length] })) })
    .sum(d => d.v).sort((a, b) => b.value - a.value);
  d3.treemap().size([440, 300]).paddingInner(3).round(true)(root);
  const total = root.value || 1;
  root.leaves().forEach(n => {
    const w = n.x1 - n.x0, h = n.y1 - n.y0, d = n.data;
    const g = svg.append('g').attr('transform', `translate(${n.x0},${n.y0})`);
    g.append('rect').attr('width', w).attr('height', h).attr('rx', 4).attr('fill', d.c);
    g.attr('class', 'fl-hit');
    flHover(g, [d.name, `${d.v} programme${d.v === 1 ? '' : 's'} · ${Math.round(d.v / total * 100)}%`]);
    if (w < 52 || h < 34) return;
    const max = Math.floor((w - 12) / 6.2), lines = [''];
    (SANKEY_DOMAIN_SHORT[d.name] || d.name).split(' ').forEach(word => {
      const i = lines.length - 1, next = (lines[i] + ' ' + word).trim();
      if (next.length <= max || !lines[i]) lines[i] = next; else lines.push(word);
    });
    const shown = lines.slice(0, Math.max(1, Math.floor((h - 26) / 14))).map(t => t.length > max ? t.slice(0, max - 1) + '…' : t);
    const txt = g.append('g').attr('class', 'fl-white').attr('transform', 'translate(7,16)');
    flText(txt, shown, 11);
    txt.append('text').attr('y', shown.length * 14).attr('font-size', 11).text(`${d.v} · ${Math.round(d.v / total * 100)}%`);
  });
}
function flBubbles(id, items, [w, h]){
  const host = d3.select('#' + id); host.html('');
  if (!items.length) return;
  const wrap = host.append('div').attr('class', 'fl-bubbles');
  const svg = wrap.append('svg').attr('viewBox', `0 0 ${w} ${h}`);
  const legend = wrap.append('div').attr('class', 'fl-side');
  const max = d3.max(items, d => d.size) || 1;
  const ramp = d3.interpolateRgbBasis(['#8ad9bd', '#2fab85', '#17728a', '#0d4a82']);
  const root = d3.hierarchy({ children: items })
    .sum(d => d.children ? 0 : Math.max(d.size, max * 0.07)).sort((a, b) => b.value - a.value);
  d3.pack().size([w, h]).padding(5)(root);
  const defs = svg.append('defs'), nodes = [], rows = [];
  const focus = i => {
    nodes.forEach((s, k) => s.classed('fl-dim', i !== null && k !== i));
    rows.forEach((s, k) => s.classed('fl-dim', i !== null && k !== i).classed('active', k === i));
  };
  root.leaves().forEach((n, i) => {
    const d = n.data, color = d.color;
    const grad = defs.append('radialGradient').attr('id', `${id}-g${i}`).attr('cx', '35%').attr('cy', '30%').attr('r', '75%');
    grad.append('stop').attr('offset', '0%').attr('stop-color', d3.interpolateRgb(color, '#fff')(0.45));
    grad.append('stop').attr('offset', '100%').attr('stop-color', d3.color(color).darker(0.5));
    const g = svg.append('g').attr('class', 'fl-hit').attr('transform', `translate(${n.x},${n.y})`);
    g.append('circle').attr('r', n.r).attr('fill', `url(#${id}-g${i})`);
    const size = Math.max(9, Math.min(17, n.r / 4));
    const lines = (d.show ? [d.value, d.name] : [d.name]).filter(t => t.length * size * 0.6 < n.r * 1.85);
    if (n.r >= 16) flText(g.append('g').attr('class', 'fl-white').attr('transform', `translate(0,${size * (0.35 - (lines.length - 1) * 0.62)})`), lines, size, 'middle');
    const row = legend.append('div').attr('class', 'fl-item');
    row.append('i').style('background', color);
    row.append('span').text(d.name);
    if (d.legend || d.show) row.append('b').text(d.legend || d.value);
    nodes.push(g); rows.push(row);
    [g, row].forEach(el => flHover(el, d.tip, on => focus(on ? i : null)));
  });
}
/* Shared tooltip: hover with a mouse, tap on touch screens */
function flTip(){
  let tip = d3.select('body > .fl-tip');
  if (tip.empty()){
    tip = d3.select('body').append('div').attr('class', 'fl-tip');
    const hide = e => { if (!e.target.closest?.('.fl-hit, .fl-item')) { tip.classed('show', false); d3.selectAll('.fl-chart .fl-dim').classed('fl-dim', false); } };
    document.addEventListener('pointerdown', hide);
    document.addEventListener('scroll', () => tip.classed('show', false), true);
  }
  return tip;
}
function flHover(el, lines, onToggle){
  const move = e => {
    const tip = flTip().classed('show', true);
    tip.selectAll('div').data(lines).join('div').text(t => t);
    const r = tip.node().getBoundingClientRect();
    tip.style('left', Math.max(8, Math.min(e.clientX + 12, window.innerWidth - r.width - 8)) + 'px')
       .style('top', Math.max(8, e.clientY - r.height - 12) + 'px');
    onToggle?.(true);
  };
  el.on('pointerenter pointermove pointerdown', move)
    .on('pointerleave', e => { if (e.pointerType === 'mouse') { flTip().classed('show', false); onToggle?.(false); } });
}
function flChord(id, flows){
  const svg = flSvg(id, 440, 400);
  if (!flows.length) return;
  const orgs = [...new Set(flows.map(f => f[0]))], doms = [...new Set(flows.map(f => f[1]))];
  const names = [...orgs, ...doms], m = names.map(() => names.map(() => 0));
  flows.forEach(([o, d, v]) => { const i = orgs.indexOf(o), k = orgs.length + doms.indexOf(d); m[i][k] = m[k][i] = v; });
  const color = i => i < orgs.length ? getOrgColor(names[i]) : SANKEY_DOMAIN_PALETTE[(i - orgs.length) % SANKEY_DOMAIN_PALETTE.length];
  const chords = d3.chord().padAngle(0.035).sortSubgroups(d3.descending)(m);
  const g = svg.append('g').attr('transform', 'translate(220,200)'), R = 125;
  const ribbons = g.append('g').selectAll('path').data(chords).join('path').attr('class', 'fl-ribbon')
    .attr('d', d3.ribbon().radius(R - 2))
    .attr('fill', c => color(Math.max(c.source.index, c.target.index)));
  ribbons.each(function(c){ flHover(d3.select(this).classed('fl-hit', true), [`${names[c.source.index]} ↔ ${names[c.target.index]}`, fmtMoney(c.source.value)]); });
  const focus = i => ribbons.classed('fl-dim', c => i !== null && c.source.index !== i && c.target.index !== i);
  chords.groups.forEach(a => {
    const i = a.index, name = names[i], mid = (a.startAngle + a.endAngle) / 2, flip = mid > Math.PI;
    const part = g.append('g').attr('class', 'fl-hit');
    flHover(part, [name, fmtMoney(a.value)], on => focus(on ? i : null));
    part.append('path').attr('d', d3.arc()({ innerRadius:R, outerRadius:R + 10, startAngle:a.startAngle, endAngle:a.endAngle })).attr('fill', color(i));
    const short = SANKEY_DOMAIN_SHORT[name] || name;
    part.append('text').attr('class', 'fl-label').attr('dy', '.35em')
      .attr('transform', `rotate(${mid * 180 / Math.PI - 90}) translate(${R + 15})${flip ? ' rotate(180)' : ''}`)
      .attr('text-anchor', flip ? 'end' : 'start').text(short.length > 14 ? short.slice(0, 13) + '…' : short);
  });
}