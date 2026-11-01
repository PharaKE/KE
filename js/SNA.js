/* ════════════════════════════════
   KE · Social Network Analysis 2024
   SNA.js
════════════════════════════════ */

let SNA = null;
let charts = {};
let filteredEntrepreneurs = [];

// ─── COLOUR PALETTE (matches GEI) ───
const C_GREEN  = '#1a9b5f';
const C_BLUE   = '#1a6bb5';
const C_YELLOW = '#c8b800';
const C_ORANGE = '#c87000';
const C_RED    = '#e05252';
const C_GREEN_L  = '#2ecc8a';
const C_BLUE_L   = '#3b9ee8';
const C_YELLOW_L = '#f5e642';

const CITY_COLORS = {
  'Phnom Penh': C_GREEN,
  'Siem Reap':  C_BLUE,
  'Battambang': C_YELLOW,
};
const CITY_SHORT = {
  'Phnom Penh': 'PP',
  'Siem Reap':  'SR',
  'Battambang': 'BB',
};


// ─── CHART DEFAULTS ───
Chart.defaults.font.family = 'Poppins';
Chart.defaults.color = '#3a5070';

// ─── CHART PLUGINS ───
// Plugin for center text in doughnut charts only
const doughnutCenterText = {
  id: 'doughnutCenterText',
  afterDraw(chart) {
    if (chart.config.type !== 'doughnut') return;
    const { ctx, chartArea: { width, height, top, left } } = chart;
    const total = chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    
    ctx.save();
    ctx.font = 'bold 22px Poppins';
    ctx.fillStyle = '#1a2540';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(total, centerX, centerY - 5);
    
    ctx.font = '11px Poppins';
    ctx.fillStyle = '#6b8aaa';
    ctx.fillText('Total', centerX, centerY + 18);
    ctx.restore();
  }
};

Chart.register(doughnutCenterText);

// Plugin for data labels - only on specific bar charts
const dataLabelsPlugin = {
  id: 'dataLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    
    // Only apply to bar charts that have the dataLabels flag
    if (chart.config.type !== 'bar' || !chart.config.options.plugins.dataLabels?.display) return;
    
    chart.data.datasets.forEach((dataset, datasetIndex) => {
      const meta = chart.getDatasetMeta(datasetIndex);
      if (!meta.hidden) {
        meta.data.forEach((element, index) => {
          const isStacked = chart.options.scales?.x?.stacked || chart.options.scales?.y?.stacked;
          
          if (isStacked) {
            // For stacked charts, show total only on last dataset
            if (datasetIndex === chart.data.datasets.length - 1) {
              let total = 0;
              chart.data.datasets.forEach((ds, i) => {
                const m = chart.getDatasetMeta(i);
                if (!m.hidden && m.data[index]) {
                  total += (ds.data[index] || 0);
                }
              });
              drawLabel(ctx, element, total);
            }
          } else {
            // For grouped bars
            const value = dataset.data[index] || 0;
            if (value > 0) {
              drawLabel(ctx, element, value);
            }
          }
        });
      }
    });
    
    function drawLabel(ctx, element, value) {
      const isHorizontal = chart.options.indexAxis === 'y';
      ctx.save();
      ctx.font = 'bold 10px Poppins';
      ctx.fillStyle = '#1a2540';
      ctx.textAlign = isHorizontal ? 'left' : 'center';
      ctx.textBaseline = isHorizontal ? 'middle' : 'bottom';
      
      if (isHorizontal) {
        ctx.fillText(value, element.x + 6, element.y);
      } else {
        ctx.fillText(value, element.x, element.y - 4);
      }
      ctx.restore();
    }
  }
};

Chart.register(dataLabelsPlugin);

// Add at the top of SNA.js
function checkAccessLevel() {
    const token = localStorage.getItem('ess_token');
    if (!token) return false;
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const accessLevel = payload.accessLevel || 'standard';
        if (accessLevel === 'standard') {
            window.location.href = 'GEI.html';
            return false;
        }
        return true;
    } catch (e) {
        return false;
    }
}

function chartDefaults(type, labels, datasets, extraOpts = {}) {
  const isDoughnut = type === 'doughnut';
  
  return {
    type,
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { 
          labels: { 
            font: { family:'Poppins', size:11 }, 
            boxWidth:12, 
            padding:12 
          } 
        },
        tooltip: { 
          titleFont:{ family:'Poppins', weight:'700' }, 
          bodyFont:{ family:'Poppins' } 
        },
        dataLabels: { display: false } // Default off
      },
      ...extraOpts
    }
  };
}

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

// Update showPage function in SNA.js
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.querySelectorAll('.top-nav-item').forEach(b => b.classList.remove('active'));
  const topNav = document.querySelector(`.top-nav-item[data-page="${name}"]`);
  if (topNav) topNav.classList.add('active');
  document.querySelectorAll('.mob-nav-item').forEach(b => b.classList.remove('active'));
  const mobNav = document.querySelector(`.mob-nav-item[data-page="${name}"]`);
  if (mobNav) mobNav.classList.add('active');
  window.scrollTo({ top:0, behavior:'smooth' });
  
  // Load Kumu & EDA content when that page is shown
  if (name === 'kumu-eda') {
    renderKumuEdaPage();
  }
}

// ─── MOBILE SIDEBAR ───
function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const btn     = document.getElementById('mobileMenuBtn');
  sidebar.classList.toggle('mobile-open');
  overlay.classList.toggle('active');
  btn.classList.toggle('open');
}

// Replace the existing loadData function with this:

// ═══ CONFIGURATION ═══
const API_BASE_URL = window.__ENV?.API_BASE_URL || `${window.location.origin}/api`;

// ─── DATA LOAD ───
async function loadData() {
    try {
        const res = await fetch(`${API_BASE_URL}/sna/all-data`, { credentials: 'include' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        SNA = await res.json();
        document.getElementById('loader').style.display = 'none';
        initAll();
    } catch(e) {
        console.error(e);
        document.getElementById('loader').innerHTML = 
            '<div style="color:red;font-size:16px;text-align:center;padding:20px">' +
            '⚠️ Could not load data.<br>' +
            '<small>Make sure the backend server is running</small></div>';
    }
}

// In initAll function, remove renderEntrepreneursPage() and add:
// Replace the initAll function
function initAll() {
  filteredEntrepreneurs = SNA.entrepreneurs;
  renderOverviewPage();
  initCambodiaMap(SNA.sna_overall);
  renderEcosystemPage();
  renderFundingPage();
  renderMentorshipPage();
  renderKumuEdaPage();
}

// ══════════════════════════════════════
// PAGE: OVERVIEW
// ══════════════════════════════════════
function renderOverviewPage() {
  const overall = SNA.sna_overall; // [{City, Total Entrepreneurs, ...}]
  const pp = overall.find(r => r.City === 'Phnom Penh');
  const sr = overall.find(r => r.City === 'Siem Reap');
  const bb = overall.find(r => r.City === 'Battambang');
  const total = overall.reduce((s,r) => s + r['Total Entrepreneurs'], 0);

  // KPIs from entrepreneurs list
  const ents = SNA.entrepreneurs;
  const esoCount = ents.filter(e => (e.eso_support||'').toLowerCase() === 'yes').length;
  const peerCount = ents.filter(e => (e.peer_exchange||'').toLowerCase() === 'yes').length;
  const fundCount = ents.filter(e => (e.external_funding||'').toLowerCase() === 'yes').length;

  document.getElementById('kpi-eso-rate').textContent  = Math.round(esoCount/total*100) + '%';
  document.getElementById('kpi-peer-rate').textContent = Math.round(peerCount/total*100) + '%';
  document.getElementById('kpi-fund-rate').textContent = Math.round(fundCount/total*100) + '%';

  // City summary list
  const summaryEl = document.getElementById('city-summary-list');
  const cityData = [
    { city:'Phnom Penh', cls:'pp', row:pp },
    { city:'Siem Reap',  cls:'sr', row:sr },
    { city:'Battambang', cls:'bb', row:bb },
  ];
  if (summaryEl) summaryEl.innerHTML = cityData.map(({ city, cls, row }) => {
    if (!row) return '';
    const reg = row['Rigistered'] || 0;
    const regPct = Math.round(reg / row['Total Entrepreneurs'] * 100);
    return `
      <div class="city-summary-item">
        <div class="city-badge ${cls}">${CITY_SHORT[city]}</div>
        <div class="city-info">
          <div class="city-name">${city}</div>
          <div class="city-stat">Registered: ${regPct}% · Mentored: ${row['Mentorship received']||0} · Funded: ${row['External Funding Received']||0}</div>
        </div>
        <div class="city-num">${row['Total Entrepreneurs']}</div>
      </div>`;
  }).join('');

  // City Overview Bar Chart
  // City Overview Bar Chart - WITH labels

  // Business Type Donut
  // Business Type Donut - Updated with better centering
  const typeMap = {};
  ents.forEach(e => { const t = e.business_type || 'Unknown'; typeMap[t] = (typeMap[t]||0)+1; });
  destroyChart('businessType');
  const ctx2 = document.getElementById('businessTypeChart').getContext('2d');
  charts['businessType'] = new Chart(ctx2, chartDefaults('doughnut',
    Object.keys(typeMap),
    [{ 
      data: Object.values(typeMap), 
      backgroundColor: [C_BLUE, C_GREEN, C_YELLOW, C_ORANGE, C_RED, '#9b59b6'], 
      hoverOffset:6,
      borderWidth: 2,
      borderColor: '#ffffff'
    }],
    { 
      plugins:{ 
        legend:{ 
          position:'right', 
          labels:{ 
            font:{family:'Poppins',size:10}, 
            boxWidth:11 
          } 
        } 
      },
      cutout: '65%'
    }
  ));

  // Stage Chart
  const stageMap = {};
  ents.forEach(e => { const s = e.stage || 'Not specified'; stageMap[s] = (stageMap[s]||0)+1; });
  // Use SNA overall for combined stage data
  const stageLabels = ['Ideation & Prototype','Early & Operational','Scaling'];
  const stageData   = [
    overall.reduce((s,r) => s+(r['Ideation & Prototype state']||0),0),
    overall.reduce((s,r) => s+(r['Early &Operational Stage']||0),0),
    overall.reduce((s,r) => s+(r['Scaling Stage']||0),0),
  ];
  // Stage Chart
  destroyChart('stage');
  const ctx3 = document.getElementById('stageChart').getContext('2d');
  charts['stage'] = new Chart(ctx3, chartDefaults('bar',
    stageLabels,
    [{ label:'Entrepreneurs', data:stageData, backgroundColor:[C_GREEN+'cc',C_BLUE+'cc',C_YELLOW+'cc'], borderRadius:0 }],
    {
      indexAxis: 'x', // Sets bars to vertical orientation
      plugins:{ 
        legend:{display:false},
        dataLabels: { display: true }
      },
      scales:{ 
        x: { grid: { display: false } }, 
        y: { 
          min: 0,
          max: 100,
          beginAtZero: true, 
          grid: { color: 'rgba(26,107,181,0.07)' } 
        } 
      }
    }
  ));

  // Registration Chart
  // Registration Chart - WITH labels (stacked - shows total)
  destroyChart('registration');
  const ctx4 = document.getElementById('registrationChart').getContext('2d');
  charts['registration'] = new Chart(ctx4, chartDefaults('bar',
    ['Phnom Penh','Siem Reap','Battambang'],
    [
      { label:'Registered',     data: overall.map(r => r['Rigistered']||0), backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Not Registered', data: overall.map(r => r['Not Registered']||0), backgroundColor:C_RED+'88', borderRadius:0 },
      { label:'No Answer',      data: overall.map(r => r['No Answer']||0), backgroundColor:C_YELLOW+'88', borderRadius:0 },
    ],
    { 
      plugins: { dataLabels: { display: true } },
      scales:{ x:{stacked:true,grid:{display:false}}, y:{stacked:true,beginAtZero:true,grid:{color:'rgba(26,107,181,0.07)'}} } 
    }
  ));

  // Network Engagement Chart
  // Network Engagement Chart - WITH labels
  destroyChart('networkEngagement');
  const ctx5 = document.getElementById('networkEngagementChart').getContext('2d');
  charts['networkEngagement'] = new Chart(ctx5, chartDefaults('bar',
    ['Phnom Penh','Siem Reap','Battambang'],
    [
      { label:'Mentorship Received', data: overall.map(r => r['Mentorship received']||0), backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Peer Exchange',       data: overall.map(r => r['Peer Exchange']||0),       backgroundColor:C_BLUE+'cc',  borderRadius:0 },
      { label:'External Funding',    data: overall.map(r => r['External Funding Received']||0), backgroundColor:C_YELLOW+'cc', borderRadius:0 },
    ],
    { 
      plugins: { dataLabels: { display: true } },
      scales: { 
        x: { grouped: true, grid: { display: false } }, 
        y: { 
          min: 0,
          max: 120, 
          beginAtZero: true, 
          grid: { color: 'rgba(26,107,181,0.07)' } 
        } 
      } 
    }
  ));

  // Gender Chart - Updated with better centering
  const genderMap = {};
  ents.forEach(e => { const g = e.gender||'Unknown'; genderMap[g]=(genderMap[g]||0)+1; });
  destroyChart('gender');
  const ctx6 = document.getElementById('genderChart').getContext('2d');
  charts['gender'] = new Chart(ctx6, chartDefaults('doughnut',
    Object.keys(genderMap),
    [{ 
      data:Object.values(genderMap), 
      backgroundColor:[C_BLUE+'cc',C_GREEN+'cc',C_YELLOW+'cc','#9b59b6cc'], 
      hoverOffset:6,
      borderWidth: 2,
      borderColor: '#ffffff'
    }],
    { 
      plugins:{ 
        legend:{ 
          position:'right'
        } 
      },
      cutout: '65%'
    }
  ));

  // Sector Chart
  const sectorMap = {};
  ents.forEach(e => { const s = e.sector||'Other'; sectorMap[s]=(sectorMap[s]||0)+1; });
  const topSectors = Object.entries(sectorMap).sort((a,b)=>b[1]-a[1]).slice(0,8);
  destroyChart('sector');
  const ctx7 = document.getElementById('sectorChart').getContext('2d');
  charts['sector'] = new Chart(ctx7, chartDefaults('bar',
    topSectors.map(s => truncate(s[0],22)),
    [{ label:'Entrepreneurs', data:topSectors.map(s=>s[1]), backgroundColor: topSectors.map((_,i)=>[C_GREEN,C_BLUE,C_YELLOW,C_ORANGE,C_GREEN_L,C_BLUE_L,C_RED,'#9b59b6'][i%8]+'cc'), borderRadius:0 }],
    {
      indexAxis: 'x', // Sets bars to vertical orientation
      plugins: { 
        legend: { display: false },
        dataLabels: { display: true }
      },
      scales: { 
        x: { 
          grid: { display: false }, 
          ticks: { font: { size: 10 } } 
        }, 
        y: { 
          min: 0,
          max: 100,
          beginAtZero: true, 
          grid: { color: 'rgba(26,107,181,0.07)' } 
        } 
      }
    }
  ));
}



// ─── CAMBODIA MAP · province choropleth + city detail panel ───
const SNM_GRADIENT = ['#e3f4ec', '#8fd8b8', '#3cb98a', '#1a9b8a', '#1a6bb5', '#0d4a82'];
let snmGeo = null, snmMap = null, snmLayer = null, snmLabels = null, snmRO = null;
let snmSelected = null, snmMetric = 'total', snmUserMoved = false, snmFitting = false;
let snmState = { cities:{}, min:0, max:1, total:0 };

const SNM_ALIAS = {
  siemriep:'siemreap', sihanoukville:'preahsihanouk', krongpreahsihanouk:'preahsihanouk',
  mondolkiri:'mondulkiri', ratanakiri:'ratanakkiri', otdarmeanchey:'oddarmeanchey',
  tbongkhmum:'tboungkhmum', kracheh:'kratie', krongkep:'kep', krongpailin:'pailin'
};
const snmNorm = n => { const k = String(n||'').toLowerCase().replace(/[^a-z]/g,''); return SNM_ALIAS[k] || k; };
const snmEsc  = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const snmPct  = (a,b) => b ? Math.round(a / b * 100) : 0;

const SNM_METRICS = {
  total:  { label:'Entrepreneurs',      get:c => c.total  },
  mentor: { label:'Mentored',           get:c => c.mentor },
  funded: { label:'Externally funded',  get:c => c.funded }
};

function snmLerp(a, b, t){
  const p = h => [1,3,5].map(i => parseInt(h.substr(i,2),16));
  const [r1,g1,b1] = p(a), [r2,g2,b2] = p(b);
  return `rgb(${Math.round(r1+(r2-r1)*t)},${Math.round(g1+(g2-g1)*t)},${Math.round(b1+(b2-b1)*t)})`;
}
function snmColor(t){
  t = Math.max(0, Math.min(1, t));
  const seg = t * (SNM_GRADIENT.length - 1), i = Math.min(Math.floor(seg), SNM_GRADIENT.length - 2);
  return snmLerp(SNM_GRADIENT[i], SNM_GRADIENT[i+1], seg - i);
}
async function snmLoadGeo(){
  if (snmGeo) return snmGeo;
  try { snmGeo = await (await fetch('cambodia-provinces.json')).json(); }
  catch(err){ console.error('Could not load province boundaries', err); }
  return snmGeo;
}

/* Build one record per surveyed city from every SNA table */
function snmBuild(overall){
  const out = {};
  const ents = SNA.entrepreneurs || [];
  const col = (rows, labelKey, city) => (rows||[]).map(r => ({ label:r[labelKey], v:+r[city]||0 })).filter(x => x.label);
  overall.forEach(r => {
    const name = r.City, key = snmNorm(name);
    const mine = ents.filter(e => snmNorm(e.city) === key);
    const yes = f => mine.filter(e => (e[f]||'').toLowerCase() === 'yes').length;
    const tally = (f, n) => { const m = {}; mine.forEach(e => { const v = String(e[f]||'').trim() || 'Not specified'; m[v] = (m[v]||0)+1; });
      return Object.entries(m).sort((a,b) => b[1]-a[1]).slice(0,n); };
    out[key] = {
      key, name, total:r['Total Entrepreneurs']||0,
      registered:r['Rigistered']||0, notReg:r['Not Registered']||0, noAns:r['No Answer']||0,
      mentor:r['Mentorship received']||0, peer:r['Peer Exchange']||0, funded:r['External Funding Received']||0, eso:yes('eso_support'),
      stages:[['Ideation & Prototype', r['Ideation & Prototype state']||0], ['Early & Operational', r['Early &Operational Stage']||0], ['Scaling', r['Scaling Stage']||0]],
      sectors:tally('sector',5), types:tally('business_type',4), genders:tally('gender',3),
      providers: col(SNA.eso_providers,'ESOs',name).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0,6),
      support: (SNA.support_from_esos||[]).map(s => {
        const n = (SNA.actual_support_need||[]).find(x => x['Support'] === s['Support']);
        return { label:s['Support'], got:+s[name]||0, need:n ? (+n[name]||0) : 0 };
      }).filter(x => x.need || x.got).sort((a,b) => b.need-a.need).slice(0,5),
      funding: col(SNA.external_funding,'Type of External Funding',name).filter(x=>x.v>0).sort((a,b)=>b.v-a.v),
      benefits: col(SNA.mentor_benefits,'Benefit',name).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0,4)
    };
  });
  return out;
}

function snmFit(){
  if (!snmMap || !snmLayer) return;
  const el = snmMap.getContainer();
  if (!el.clientWidth || !el.clientHeight) return;     // page hidden — retry when shown
  snmFitting = true;
  snmMap.invalidateSize({ animate:false });
  snmMap.fitBounds(snmLayer.getBounds(), { padding:[22,22], animate:false });
  snmMap.setMinZoom(snmMap.getZoom() - 1);
  snmFitting = false;
  snmZoomClass();
}
function snmZoomClass(){
  if (!snmMap || !snmLayer) return;
  const base = snmMap.getBoundsZoom(snmLayer.getBounds(), false, L.point(44,44));
  snmMap.getContainer().classList.toggle('snm-zoomed', snmMap.getZoom() >= base + 0.9);
}

function snmInit(){
  snmMap = L.map('cambodia-map', { zoomControl:false, attributionControl:false, maxZoom:10, zoomSnap:0.25, scrollWheelZoom:false });
  L.control.zoom({ position:'bottomright' }).addTo(snmMap);
  snmMap.createPane('snmCountry').style.zIndex = 450;
  snmMap.createPane('snmLabels').style.zIndex = 470;
  snmMap.getPane('snmLabels').style.pointerEvents = 'none';
  snmMap.on('zoomstart dragstart', () => { if (!snmFitting) snmUserMoved = true; });
  snmMap.on('zoomend', snmZoomClass);
  snmMap.on('click', () => snmSelect(null));
  if (window.ResizeObserver){
    snmRO = new ResizeObserver(() => { if (!snmUserMoved) snmFit(); else snmMap.invalidateSize(); });
    snmRO.observe(snmMap.getContainer());
  }
  document.getElementById('snm-reset')?.addEventListener('click', () => { snmUserMoved = false; snmFit(); });
  document.querySelectorAll('.snm-seg button').forEach(b => b.addEventListener('click', () => {
    snmMetric = b.dataset.metric;
    document.querySelectorAll('.snm-seg button').forEach(x => x.classList.toggle('active', x === b));
    snmDraw();
  }));
  document.getElementById('snm-panel')?.addEventListener('click', e => {
    if (e.target.closest('[data-back]')) return snmSelect(null);
    const t = e.target.closest('[data-city]'); if (t) snmSelect(t.dataset.city);
  });
}

async function initCambodiaMap(overallData){
  const overall = overallData || SNA.sna_overall;
  const geo = await snmLoadGeo(); if (!geo) return;
  if (!snmMap) snmInit();
  const cities = snmBuild(overall);
  snmState = { cities, total:Object.values(cities).reduce((s,c) => s + c.total, 0), min:0, max:1 };
  snmDraw();
  if (!snmUserMoved) snmFit();
}

function snmDraw(){
  const { cities } = snmState, M = SNM_METRICS[snmMetric];
  const vals = Object.values(cities).map(M.get);
  snmState.max = Math.max(1, ...vals); snmState.min = vals.length ? Math.min(...vals) : 0;
  if (snmLayer)  snmMap.removeLayer(snmLayer);
  if (snmLabels) snmMap.removeLayer(snmLabels);

  // covered cities sit in the 0.25–1 range so they never look like "no data"
  const tOf = c => 0.25 + 0.75 * (M.get(c) / snmState.max);
  const styleFor = (f, hover) => {
    const k = snmNorm(f.properties.name), c = cities[k], sel = snmSelected === k;
    return {
      pane:'snmCountry', bubblingMouseEvents:false, className:'snm-province',
      color: sel ? '#0b2545' : '#ffffff', weight: sel ? 3 : (hover ? 2.6 : 1.1),
      fillColor: c ? snmColor(tOf(c)) : '#eef2f1', fillOpacity: c ? 0.97 : 0.92
    };
  };
  snmLayer = L.geoJSON(snmGeo, {
    style: f => styleFor(f, false),
    onEachFeature: (f, layer) => {
      const k = snmNorm(f.properties.name), c = cities[k];
      layer.bindTooltip(c
        ? `<b>${snmEsc(c.name)}</b><br>${M.get(c)} ${M.label.toLowerCase()}<br><span class="snm-tip-hint">Click for details</span>`
        : `<b>${snmEsc(f.properties.name)}</b><br>No survey data yet`,
        { sticky:true, className:'snm-tip', direction:'top', offset:[0,-6] });
      layer.on({
        mouseover: () => { layer.setStyle(styleFor(f, true)); layer.bringToFront(); },
        mouseout:  () => snmLayer.resetStyle(layer),
        click: e => { L.DomEvent.stopPropagation(e); if (c) snmSelect(k); }
      });
    }
  }).addTo(snmMap);

  snmLabels = L.layerGroup().addTo(snmMap);
  snmGeo.features.forEach(f => {
    const c = cities[snmNorm(f.properties.name)], light = !c || tOf(c) < 0.62;
    const html = `<div class="snm-label ${light ? 'dark-text' : 'light-text'} ${c ? 'covered' : 'minor'}">
      <span class="n">${snmEsc(f.properties.name)}</span>${c ? `<span class="v">${M.get(c)}</span>` : ''}</div>`;
    L.marker(f.properties.c, { pane:'snmLabels', interactive:false, icon:L.divIcon({ className:'snm-label-wrap', html, iconSize:[0,0] }) }).addTo(snmLabels);
  });

  const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  set('snm-legend-min', String(snmState.min)); set('snm-legend-max', String(snmState.max));
  set('snm-legend-title', M.label);
  set('snm-chip-total', String(snmState.total));
  set('snm-chip-meta', `${Object.keys(cities).length} cities surveyed`);
  if (snmSelected && !cities[snmSelected]) snmSelected = null;
  snmPanel();
}

function snmSelect(key){
  snmSelected = (key && key === snmSelected) ? null : key;
  if (snmLayer) snmLayer.eachLayer(l => snmLayer.resetStyle(l));
  if (snmSelected && snmLayer) snmLayer.eachLayer(l => { if (snmNorm(l.feature.properties.name) === snmSelected) l.bringToFront(); });
  snmPanel();
}

/* ─── detail panel ─── */
function snmPanel(){
  const el = document.getElementById('snm-panel'); if (!el) return;
  const { cities, total } = snmState, list = Object.values(cities).sort((a,b) => b.total - a.total);
  const M = SNM_METRICS[snmMetric];
  const bar = (pct, color) => `<div class="snm-bar"><span style="width:${Math.max(3, Math.min(100, pct))}%;background:${color}"></span></div>`;
  const row = (label, val, pct, color, sub) => `<div class="snm-item"><div class="snm-item-top"><span class="snm-item-name">${snmEsc(label)}</span><em>${val}</em></div>${bar(pct, color)}${sub ? `<div class="snm-item-sub">${sub}</div>` : ''}</div>`;

  if (!snmSelected || !cities[snmSelected]){
    const sum = f => list.reduce((s,c) => s + f(c), 0);
    el.innerHTML = `
      <div class="snm-head"><div class="snm-eyebrow">Survey coverage</div><div class="snm-title">Cambodia</div>
        <div class="snm-sub">Click a highlighted province to see its entrepreneurs, ESOs and funding. Grey provinces have no survey data yet.</div></div>
      <div class="snm-stats">
        <div class="snm-stat"><div class="k">Entrepreneurs</div><div class="v">${total}</div></div>
        <div class="snm-stat"><div class="k">Cities</div><div class="v">${list.length}<small>/25</small></div></div>
        <div class="snm-stat"><div class="k">Registered</div><div class="v">${snmPct(sum(c=>c.registered), total)}%</div></div>
      </div>
      <div class="snm-section">Cities by ${M.label.toLowerCase()}</div>
      ${[...list].sort((a,b) => M.get(b) - M.get(a)).map((c,i) => `
        <button class="snm-city" data-city="${c.key}">
          <span class="snm-rank">${i+1}</span>
          <span class="snm-city-main"><span class="snm-item-top"><b>${snmEsc(c.name)}</b><em>${M.get(c)}</em></span>
            ${bar(M.get(c) / snmState.max * 100, snmColor(0.25 + 0.75 * M.get(c) / snmState.max))}
            <span class="snm-item-sub">Registered ${snmPct(c.registered,c.total)}% · Mentored ${c.mentor} · Funded ${c.funded}</span></span>
        </button>`).join('')}
      <div class="snm-section">Network engagement · all cities</div>
      ${row('ESO support', `${snmPct(sum(c=>c.eso), total)}%`, snmPct(sum(c=>c.eso), total), C_GREEN)}
      ${row('Mentorship received', `${snmPct(sum(c=>c.mentor), total)}%`, snmPct(sum(c=>c.mentor), total), C_BLUE)}
      ${row('Peer exchange', `${snmPct(sum(c=>c.peer), total)}%`, snmPct(sum(c=>c.peer), total), C_ORANGE)}
      ${row('External funding', `${snmPct(sum(c=>c.funded), total)}%`, snmPct(sum(c=>c.funded), total), C_YELLOW)}`;
    return;
  }

  const c = cities[snmSelected];
  const maxStage = Math.max(1, ...c.stages.map(s => s[1]));
  const maxNeed  = Math.max(1, ...c.support.map(s => Math.max(s.need, s.got)));
  const maxProv  = Math.max(1, ...c.providers.map(p => p.v));
  const maxFund  = Math.max(1, ...c.funding.map(p => p.v));
  const maxBen   = Math.max(1, ...c.benefits.map(p => p.v));
  el.innerHTML = `
    <div class="snm-head">
      <button class="snm-back" data-back>← All Cambodia</button>
      <div class="snm-title">${snmEsc(c.name)}</div>
      <div class="snm-sub">${snmPct(c.total, total)}% of all surveyed entrepreneurs</div>
    </div>
    <div class="snm-stats">
      <div class="snm-stat"><div class="k">Entrepreneurs</div><div class="v">${c.total}</div></div>
      <div class="snm-stat"><div class="k">Registered</div><div class="v">${snmPct(c.registered, c.total)}%</div></div>
      <div class="snm-stat"><div class="k">ESO support</div><div class="v">${snmPct(c.eso, c.total)}%</div></div>
    </div>

    <div class="snm-section">Network engagement</div>
    ${row('Mentorship received', `${c.mentor} · ${snmPct(c.mentor,c.total)}%`, snmPct(c.mentor,c.total), C_GREEN)}
    ${row('Peer exchange', `${c.peer} · ${snmPct(c.peer,c.total)}%`, snmPct(c.peer,c.total), C_BLUE)}
    ${row('External funding', `${c.funded} · ${snmPct(c.funded,c.total)}%`, snmPct(c.funded,c.total), C_YELLOW)}

    <div class="snm-section">Business stage</div>
    ${c.stages.map(([l,v]) => row(l, v, v / maxStage * 100, C_BLUE, `${snmPct(v,c.total)}% of city`)).join('')}

    ${c.providers.length ? `<div class="snm-section">Top ESOs reaching ${snmEsc(c.name)}</div>
    ${c.providers.map(p => row(p.label, `${p.v} reached`, p.v / maxProv * 100, C_GREEN)).join('')}` : ''}

    ${c.support.length ? `<div class="snm-section">ESO support · received vs needed</div>
    ${c.support.map(s => `<div class="snm-item"><div class="snm-item-top"><span class="snm-item-name">${snmEsc(s.label)}</span><em>${s.got} / ${s.need}</em></div>
      <div class="snm-bar need"><span class="n" style="width:${Math.max(3,s.need/maxNeed*100)}%"></span><span class="g" style="width:${s.got/maxNeed*100}%"></span></div>
      <div class="snm-item-sub">${s.need > s.got ? `Gap of ${s.need - s.got}` : 'Need met'}</div></div>`).join('')}
    <div class="snm-key"><i class="g"></i>Received<i class="n"></i>Needed</div>` : ''}

    ${c.funding.length ? `<div class="snm-section">External funding sources</div>
    ${c.funding.map(p => row(p.label, p.v, p.v / maxFund * 100, C_YELLOW)).join('')}` : ''}

    ${c.benefits.length ? `<div class="snm-section">Mentorship benefits</div>
    ${c.benefits.map(p => row(p.label, p.v, p.v / maxBen * 100, C_ORANGE)).join('')}` : ''}

    <div class="snm-section">Entrepreneur profile</div>
    <div class="snm-profile">
      ${c.sectors.length ? `<div><small>Top sectors</small><p>${c.sectors.map(([l,v]) => `${snmEsc(l)} <b>${v}</b>`).join(' · ')}</p></div>` : ''}
      ${c.types.length ? `<div><small>Business types</small><p>${c.types.map(([l,v]) => `${snmEsc(l)} <b>${v}</b>`).join(' · ')}</p></div>` : ''}
      ${c.genders.length ? `<div><small>Gender</small><p>${c.genders.map(([l,v]) => `${snmEsc(l)} <b>${v}</b>`).join(' · ')}</p></div>` : ''}
    </div>`;
  el.scrollTop = 0;
}

function esoFromCity(city) {
  return SNA.entrepreneurs.filter(e => e.city === city && (e.eso_support||'').toLowerCase() === 'yes').length;
}

// ══════════════════════════════════════
// PAGE: ESO ECOSYSTEM
// ══════════════════════════════════════
function renderEcosystemPage() {
  const delivered = SNA.support_from_esos;
  const needed    = SNA.actual_support_need;
  const providers = SNA.eso_providers;

  const categories = delivered.map(r => r['Support']);

  // ESO Support by City (Grouped Bar)
  destroyChart('esoSupport');
  const ctx1 = document.getElementById('esoSupportChart').getContext('2d');
  charts['esoSupport'] = new Chart(ctx1, chartDefaults('bar',
    categories.map(c => truncate(c, 20)),
    [
      { label:'Phnom Penh', data: delivered.map(r => r['Phnom Penh']||0), backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Siem Reap',  data: delivered.map(r => r['Siem Reap']||0),  backgroundColor:C_BLUE+'cc',  borderRadius:0 },
      { label:'Battambang', data: delivered.map(r => r['Battambang']||0), backgroundColor:C_YELLOW+'cc', borderRadius:0 },
    ],
    { scales:{ x:{grid:{display:false},ticks:{font:{size:9}}}, y:{beginAtZero:true,grid:{color:'rgba(26,107,181,0.07)'}} } }
  ));

  // Actual Need by City
  destroyChart('actualNeed');
  const ctx2 = document.getElementById('actualNeedChart').getContext('2d');
  charts['actualNeed'] = new Chart(ctx2, chartDefaults('bar',
    categories.map(c => truncate(c, 20)),
    [
      { label:'Phnom Penh', data: needed.map(r => r['Phnom Penh']||0), backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Siem Reap',  data: needed.map(r => r['Siem Reap']||0),  backgroundColor:C_BLUE+'cc',  borderRadius:0 },
      { label:'Battambang', data: needed.map(r => r['Battambang']||0), backgroundColor:C_YELLOW+'cc', borderRadius:0 },
    ],
    { scales:{ x:{grid:{display:false},ticks:{font:{size:9}}}, y:{beginAtZero:true,grid:{color:'rgba(26,107,181,0.07)'}} } }
  ));

  // Gap Analysis
  const gapData = SNA.eso_gap_analysis;
  const deliveredOverall = gapData.map(r => r['Overall_E']||0);
  const neededOverall    = gapData.map(r => r['Overall_A']||0);
  destroyChart('gap');
  const ctx3 = document.getElementById('gapChart').getContext('2d');
  charts['gap'] = new Chart(ctx3, chartDefaults('bar',
    gapData.map(r => truncate(r['Support'],24)),
    [
      { label:'Delivered', data: deliveredOverall, backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Needed',    data: neededOverall,    backgroundColor:C_RED+'88',   borderRadius:0 },
    ],
    { scales:{ x:{grid:{display:false},ticks:{font:{size:9}}}, y:{beginAtZero:true,grid:{color:'rgba(26,107,181,0.07)'}} } }
  ));

  // ESO Providers Chart
  destroyChart('esoProviders');
  const ctx4 = document.getElementById('esoProvidersChart').getContext('2d');
  charts['esoProviders'] = new Chart(ctx4, chartDefaults('bar',
    providers.map(r => r['ESOs']),
    [
      { label:'Phnom Penh', data: providers.map(r => r['Phnom Penh']||0), backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Siem Reap',  data: providers.map(r => r['Siem Reap']||0),  backgroundColor:C_BLUE+'cc',  borderRadius:0 },
      { label:'Battambang', data: providers.map(r => r['Battambang']||0), backgroundColor:C_YELLOW+'cc', borderRadius:0 },
    ],
    { 
      scales: { 
        x: { grid: { display: false } }, 
        y: { 
          min: 0,
          max: 60,
          grid: { color: 'rgba(26,107,181,0.07)' }
        } 
      } 
    }
  ));

  // Table
  const tbody = document.getElementById('eso-table-body');
  tbody.innerHTML = gapData.map(r => {
    const gap = (r['Overall_A']||0) - (r['Overall_E']||0);
    return `<tr>
      <td>${r['Support']}</td>
      <td>${r['Phnom Penh_E']||0}</td>
      <td>${r['Siem Reap_E']||0}</td>
      <td>${r['Battambang_E']||0}</td>
      <td><strong>${r['Overall_E']||0}</strong></td>
      <td><strong>${r['Overall_A']||0}</strong></td>
      <td class="${gap > 0 ? 'gap-neg':'gap-pos'}">${gap > 0 ? '+'+gap : gap}</td>
    </tr>`;
  }).join('');
}

// ══════════════════════════════════════
// PAGE: FUNDING
// ══════════════════════════════════════
function renderFundingPage() {
  const funding = SNA.external_funding;
  const types   = funding.map(r => r['Type of External Funding']);

  // Overall Donut
  // Overall Donut - Updated with better centering
  destroyChart('fundingOverall');
  const ctx1 = document.getElementById('fundingOverallChart').getContext('2d');
  charts['fundingOverall'] = new Chart(ctx1, chartDefaults('doughnut',
    types,
    [{ 
      data: funding.map(r => r['Overall']||0), 
      backgroundColor:[C_BLUE+'cc',C_GREEN+'cc',C_YELLOW+'cc',C_ORANGE+'cc',C_RED+'cc'], 
      hoverOffset:8,
      borderWidth: 2,
      borderColor: '#ffffff'
    }],
    { 
      responsive: true,
      maintainAspectRatio: false, // Prevents canvas distortion and allows clean centering
      plugins:{ 
        legend:{ 
          position:'right',
          labels:{
            font:{family:'Poppins',size:10},
            boxWidth:11,
            padding:15
          } 
        } 
      },
      cutout: '65%'
    }
  ));

  // By City Bar
  destroyChart('fundingCity');
  const ctx2 = document.getElementById('fundingCityChart').getContext('2d');
  charts['fundingCity'] = new Chart(ctx2, chartDefaults('bar',
    types.map(t => truncate(t,22)),
    [
      { label:'Phnom Penh', data: funding.map(r => r['Phnom Penh']||0), backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Siem Reap',  data: funding.map(r => r['Siem Reap']||0),  backgroundColor:C_BLUE+'cc',  borderRadius:0 },
      { label:'Battambang', data: funding.map(r => r['Battambang']||0), backgroundColor:C_YELLOW+'cc', borderRadius:0 },
    ],
    { 
      indexAxis: 'x', // Sets bars to vertical orientation
      plugins: { dataLabels: { display: true } },
      scales: { 
        x: { 
          grid: { display: false },
          ticks: { font: { size: 10 } }
        }, 
        y: { 
          min: 0,
          max: 80,
          beginAtZero: true,
          grid: { color: 'rgba(26,107,181,0.07)' } 
        } 
      } 
    }
  ));

  // Stacked - WITH labels (shows total)
  destroyChart('fundingStacked');
  const ctx3 = document.getElementById('fundingStackedChart').getContext('2d');
  const cities = ['Phnom Penh','Siem Reap','Battambang'];
  charts['fundingStacked'] = new Chart(ctx3, chartDefaults('bar',
    cities,
    types.map((t,i) => ({
      label: truncate(t,20),
      data: cities.map(city => {
        const row = funding.find(r => r['Type of External Funding'] === t);
        return row ? (row[city]||0) : 0;
      }),
      backgroundColor: [C_BLUE,C_GREEN,C_YELLOW,C_ORANGE,C_RED][i]+'cc',
      borderRadius:0,
      stack:'stack0'
    })),
    { 
      plugins: { dataLabels: { display: true } },
      scales: { 
        x: { 
          stacked: true, 
          grid: { display: false } 
        }, 
        y: { 
          stacked: true, 
          min: 0,
          max: 120,
          beginAtZero: true, 
          grid: { color: 'rgba(26,107,181,0.07)' } 
        } 
      } 
    }
  ));
  

  // Funding by Business Type (from entrepreneur records)
  const ents = SNA.entrepreneurs;
  const btypes = ['Traditional business','Social business','Innovative venture','Livelihood sustaining'];
  const fundByType = btypes.map(t => ents.filter(e => e.business_type===t && (e.external_funding||'').toLowerCase()==='yes').length);
  const totalByType = btypes.map(t => ents.filter(e => e.business_type===t).length);
  destroyChart('fundingByType');
  const ctx4 = document.getElementById('fundingByTypeChart').getContext('2d');
  charts['fundingByType'] = new Chart(ctx4, chartDefaults('bar',
    ['Traditional','Social','Innovative','Livelihood'],
    [
      { label:'Funded',    data: fundByType,   backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Not Funded',data: totalByType.map((t,i) => t - fundByType[i]), backgroundColor:C_RED+'44', borderRadius:0 },
    ],
    { 
      plugins: { dataLabels: { display: true } },
      scales:{ x:{stacked:true,grid:{display:false}}, y:{stacked:true,beginAtZero:true,grid:{color:'rgba(26,107,181,0.07)'}} } 
    }
  ));

  // Insights
  document.getElementById('funding-insights').innerHTML = `
    <div class="insight-item">
      <div class="insight-item-title">🏦 Loans Dominate — But Equity is Emerging</div>
      <div class="insight-item-text">75 entrepreneurs received loans from BFIs, making it the primary funding channel. Equity investment (12) remains nascent but signals growing investor interest in the SME space.</div>
    </div>
    <div class="insight-item blue-accent">
      <div class="insight-item-title">📍 Phnom Penh Leads All Funding Categories</div>
      <div class="insight-item-text">Phnom Penh entrepreneurs access more of every funding type, reflecting the capital's denser financial ecosystem. Battambang shows relatively strong grant uptake (21) vs its size.</div>
    </div>
    <div class="insight-item warn-accent">
      <div class="insight-item-title">⚠️ Siem Reap Gap in Equity & Debt Finance</div>
      <div class="insight-item-text">Siem Reap has 0 equity investments and 0 debt financing from investors, pointing to a critical gap in non-bank capital access for tourism-driven entrepreneurs.</div>
    </div>`;
}

// ══════════════════════════════════════
// PAGE: MENTORSHIP
// ══════════════════════════════════════
function renderMentorshipPage() {
  const benefits = SNA.mentor_benefits;
  const overall  = SNA.sna_overall;

  // Mentorship Benefits Overall (horizontal bar)
  destroyChart('mentorBenefit');
  const ctx1 = document.getElementById('mentorBenefitChart').getContext('2d');
  charts['mentorBenefit'] = new Chart(ctx1, chartDefaults('bar',
    benefits.map(r => truncate(r['Benefit'],28)),
    [{ label:'Overall', data: benefits.map(r => r['Overall']||0), backgroundColor:[C_GREEN,C_BLUE,C_YELLOW,C_ORANGE,C_RED,C_GREEN_L,C_BLUE_L,'#9b59b6'].map(c=>c+'cc'), borderRadius:0 }],
    {
      indexAxis: 'x', // Sets bars to vertical orientation
      plugins:{ 
        legend:{display:false},
        dataLabels: { display: true }
      },
      scales: { 
        x: { 
          grid: { display: false },
          ticks: { font: { size: 10 } }
        }, 
        y: { 
          min: 0,
          max: 150,
          beginAtZero: true,
          grid: { color: 'rgba(26,107,181,0.07)' } 
        } 
      }
    }
  ));

  // Mentorship Benefits by City
  destroyChart('mentorCity');
  const ctx2 = document.getElementById('mentorCityChart').getContext('2d');
  charts['mentorCity'] = new Chart(ctx2, chartDefaults('bar',
    benefits.map(r => truncate(r['Benefit'],20)),
    [
      { label:'Phnom Penh', data: benefits.map(r => r['Phnom Penh']||0), backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Siem Reap',  data: benefits.map(r => r['Siem Reap']||0),  backgroundColor:C_BLUE+'cc',  borderRadius:0 },
      { label:'Battambang', data: benefits.map(r => r['Battambang']||0), backgroundColor:C_YELLOW+'cc', borderRadius:0 },
    ],
    { scales:{ x:{grid:{display:false},ticks:{font:{size:9}}}, y:{beginAtZero:true,grid:{color:'rgba(26,107,181,0.07)'}} } }
  ));

  // Network Compare (Mentorship vs Peer vs Funding by city)
  // Network Compare - WITH labels
  destroyChart('networkCompare');
  const ctx3 = document.getElementById('networkCompareChart').getContext('2d');
  charts['networkCompare'] = new Chart(ctx3, chartDefaults('bar',
    ['Phnom Penh','Siem Reap','Battambang'],
    [
      { label:'Mentorship', data: overall.map(r => r['Mentorship received']||0), backgroundColor:C_GREEN+'cc', borderRadius:0 },
      { label:'Peer Exchange', data: overall.map(r => r['Peer Exchange']||0), backgroundColor:C_BLUE+'cc', borderRadius:0 },
      { label:'External Funding', data: overall.map(r => r['External Funding Received']||0), backgroundColor:C_YELLOW+'cc', borderRadius:0 },
    ],
    { 
      plugins: { dataLabels: { display: true } },
      scales: { 
        x: { grid: { display: false } }, 
        y: { 
          min: 0,
          max: 120,
          grid: { color: 'rgba(26,107,181,0.07)' }
        } 
      } 
    }
  ));

  // Mentorship Rate by City (%) - Updated with better centering
  const mentorPcts = overall.map(r => Math.round((r['Mentorship received']||0) / r['Total Entrepreneurs'] * 100));
  destroyChart('mentorRate');
  const ctx4 = document.getElementById('mentorRateChart').getContext('2d');
  charts['mentorRate'] = new Chart(ctx4, chartDefaults('doughnut',
    ['Phnom Penh ('+mentorPcts[0]+'%)', 'Siem Reap ('+mentorPcts[1]+'%)', 'Battambang ('+mentorPcts[2]+'%)'],
    [{ 
      data: mentorPcts.map(p => Number(p)), // Ensure numbers
      backgroundColor:[C_GREEN+'cc',C_BLUE+'cc',C_YELLOW+'cc'], 
      hoverOffset:6,
      borderWidth: 2,
      borderColor: '#ffffff'
    }],
    { 
      plugins:{ 
        legend:{ 
          position:'right', 
          labels:{
            font:{family:'Poppins',size:10}
          } 
        } 
      },
      cutout: '65%'
    }
  ));

  // Mentor insights
  document.getElementById('mentor-insights').innerHTML = `
    <div class="insight-item">
      <div class="insight-item-title">🎯 Guidance & Expertise is the #1 Benefit</div>
      <div class="insight-item-text">118 entrepreneurs cited guidance & expertise as the primary value of mentorship, followed by personal development (106) and problem solving (97).</div>
    </div>
    <div class="insight-item blue-accent">
      <div class="insight-item-title">📊 Battambang Has Highest Mentorship Rate</div>
      <div class="insight-item-text">Despite having only 60 entrepreneurs, Battambang records a 68% mentorship uptake — the highest of the 3 cities — suggesting strong local mentor networks.</div>
    </div>
    <div class="insight-item blue-accent">
      <div class="insight-item-title">🤝 Peer Exchange Nearly Matches Mentorship</div>
      <div class="insight-item-text">158 entrepreneurs engaged in peer exchange across all 3 cities, approaching the 160 who received formal mentorship — indicating robust informal knowledge networks.</div>
    </div>
    <div class="insight-item warn-accent">
      <div class="insight-item-title">⚠️ Siem Reap Lags in Networking Benefits</div>
      <div class="insight-item-text">Siem Reap reports low networking opportunity benefits from mentorship (7), signalling a need for more ESO-facilitated connection events in the region.</div>
    </div>`;
}

// ─── KUMU & EDA RENDERING ───
async function renderKumuEdaPage() {
  try {
    const API_BASE_URL = window.__ENV?.API_BASE_URL || `${window.location.origin}/api`;
    const [kumuRes, edaRes, lookerRes] = await Promise.all([
      fetch(`${API_BASE_URL}/content?type=kumu`,   { credentials: 'include' }),
      fetch(`${API_BASE_URL}/content?type=eda`, { credentials: 'include' }),
      fetch(`${API_BASE_URL}/content?type=looker`, { credentials: 'include' }),
    ]);
    const [kumuItems, edaItems, lookerItems] = await Promise.all([
      kumuRes.json(), edaRes.json(), lookerRes.json()
    ]);

    renderKumuGrid(kumuItems);
    if (edaItems[0]) renderEdaCard(edaItems[0]);
    if (lookerItems[0]) renderLookerCard(lookerItems[0]);

  } catch (err) {
    console.error('Failed to load Kumu & EDA content:', err);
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
          <a class="kumu-preview-open" href="${item.external_url}" target="_blank" rel="noopener">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            Open in Kumu
          </a>
        </div>
      </div>
      <div class="kumu-card-body">
        <div class="kumu-card-meta">
          <div class="kumu-card-badge ${item.badge_style}">${item.badge_label}</div>
        </div>
        <div class="kumu-card-title">${item.title}</div>
        <div class="kumu-card-desc">${item.description}</div>
        <a class="kumu-open-btn ${item.badge_style}" href="${item.external_url}" target="_blank" rel="noopener">
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          Open in Kumu
        </a>
      </div>
    </div>
  `).join('');
}

function renderEdaCard(item) {
  const container = document.getElementById('edaNotebookCard');
  if (!container) return;
  
  container.innerHTML = `
    <div class="eda-notebook-content">
      <div class="eda-eyebrow">
        <span class="eda-eyebrow-dot"></span>
        Jupyter Notebook &nbsp;·&nbsp; Google Colab
      </div>
      <div class="eda-nb-title">${item.title}</div>
      <div class="eda-nb-desc">${item.description}</div>
      <div class="eda-stack-row">
        <span class="eda-stack-chip colab">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/></svg>
          Google Colab
        </span>
        <span class="eda-stack-chip">Python</span>
        <span class="eda-stack-chip">Pandas</span>
        <span class="eda-stack-chip">Matplotlib</span>
        <span class="eda-stack-chip">Seaborn</span>
        <span class="eda-stack-chip muted">390 Records</span>
      </div>
      <div class="eda-divider"></div>
      <div class="eda-stats-row">
        <div class="eda-stat-item">
          <div class="eda-stat-num" style="color:##3a5070">390</div>
          <div class="eda-stat-lbl">Data Points</div>
        </div>
        <div class="eda-stat-sep"></div>
        <div class="eda-stat-item">
          <div class="eda-stat-num" style="color:#3a5070">3</div>
          <div class="eda-stat-lbl">Cities</div>
        </div>
        <div class="eda-stat-sep"></div>
        <div class="eda-stat-item">
          <div class="eda-stat-num" style="color:#3a5070">15+</div>
          <div class="eda-stat-lbl">Variables</div>
        </div>
        <div class="eda-stat-sep"></div>
        <div class="eda-stat-item">
          <div class="eda-stat-num" style="color:#3a5070">8+</div>
          <div class="eda-stat-lbl">Sections</div>
        </div>
      </div>
      <!-- UPDATED BUTTON - NOW MATCHES LOOKER BUTTON -->
      <a class="looker-cta-btn" href="${item.external_url}" target="_blank" rel="noopener">
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        Open Notebook
      </a>
    </div>
    <div class="eda-notebook-preview">
      <div class="eda-img-frame">
        <div class="eda-img-topbar">
          <span class="eda-dot r"></span><span class="eda-dot y"></span><span class="eda-dot g"></span>
          <span class="eda-img-topbar-label">SNA_KE.ipynb</span>
        </div>
        <img src="${item.cover_image}" alt="EDA Notebook preview" loading="lazy" />
      </div>
    </div>
  `;
}

function renderLookerCard(item) {
  const container = document.getElementById('lookerNotebookCard');
  if (!container) return;
  
  container.innerHTML = `
    <div class="eda-notebook-content">
      <div class="eda-eyebrow">
        <span class="eda-eyebrow-dot looker-dot"></span>
        Google Looker Studio &nbsp;·&nbsp; Live Dashboard
      </div>
      <div class="eda-nb-title">${item.title}</div>
      <div class="eda-nb-desc">${item.description}</div>
      <div class="looker-features">
        <div class="looker-feat-item">
          <div class="looker-feat-icon blue">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#3a5070" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
          </div>
          <div>
            <div class="looker-feat-title">Multi-page Report</div>
            <div class="looker-feat-sub">Comprehensive dashboard across multiple views</div>
          </div>
        </div>
        <div class="looker-feat-item">
          <div class="looker-feat-icon yellow">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-radio-icon lucide-radio"><path d="M16.247 7.761a6 6 0 0 1 0 8.478"/><path d="M19.075 4.933a10 10 0 0 1 0 14.134"/><path d="M4.925 19.067a10 10 0 0 1 0-14.134"/><path d="M7.753 16.239a6 6 0 0 1 0-8.478"/><circle cx="12" cy="12" r="2"/></svg>
          </div>
          <div>
            <div class="looker-feat-title">Live Data Filters</div>
            <div class="looker-feat-sub">Filter by city, sector, gender, and more</div>
          </div>
        </div>
        <div class="looker-feat-item">
          <div class="looker-feat-icon purple">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <div>
            <div class="looker-feat-title">Interactive Exploration</div>
            <div class="looker-feat-sub">Click-through charts and drill-down capability</div>
          </div>
        </div>
      </div>
      <div class="eda-divider"></div>
      <a class="looker-cta-btn" href="${item.external_url}" target="_blank" rel="noopener">
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        Open Dashboard
      </a>
    </div>
    <div class="eda-notebook-preview">
      <div class="eda-img-frame">
        <div class="eda-img-topbar looker-topbar">
          <span class="eda-dot r"></span><span class="eda-dot y"></span><span class="eda-dot g"></span>
          <span class="looker-url-chip">
            <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>
            lookerstudio.google.com
          </span>
        </div>
        <a href="${item.external_url}" target="_blank" rel="noopener" class="looker-img-link">
          <img src="${item.cover_image}" alt="Looker Studio Dashboard preview" loading="lazy" />
          <div class="looker-img-overlay">
            <div class="looker-overlay-btn">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              Open Dashboard
            </div>
          </div>
        </a>
      </div>
    </div>
  `;
}

// ─── UTILS ───
function truncate(str, maxLen) {
  if (!str) return '';
  return str.length > maxLen ? str.slice(0, maxLen) + '…' : str;
}

// ─── INIT ───
// At the very bottom, wrap the existing init:
const originalLoadData = window.loadData || function() {};
window.addEventListener('DOMContentLoaded', () => {
    if (!checkAccessLevel()) return;
    loadData(); // Your existing loadData function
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