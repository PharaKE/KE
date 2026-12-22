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
    if (!['bar','line'].includes(chart.config.type) || !chart.config.options.plugins.dataLabels?.display) return;
    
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

// ─── MOBILE LEGEND — tidy grid under the chart (replaces Chart.js's uneven wrapping legend on phones) ───
const MOBILE_MQ = window.matchMedia('(max-width: 768px)');
Chart.defaults.plugins.legend.display = !MOBILE_MQ.matches;   // canvas legend off on mobile; the HTML one takes over

const mobileLegendPlugin = {
  id: 'mobileLegend',
  beforeInit(chart) {
    // remember whether the chart itself never wants a legend, then set the canvas legend for the current screen size
    const o = chart.config.options || (chart.config.options = {});
    o.plugins = o.plugins || {};
    o.plugins.legend = o.plugins.legend || {};
    chart.$noLegend = o.plugins.legend.display === false;
    if (!chart.$noLegend) o.plugins.legend.display = !MOBILE_MQ.matches;
  },
  afterUpdate(chart) {
    const wrap = chart.canvas.parentElement;
    let el = chart.$mLegend;
    if (!MOBILE_MQ.matches || chart.$noLegend || !wrap) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      el = chart.$mLegend = document.createElement('div');
      el.className = 'm-legend';
      wrap.insertAdjacentElement('afterend', el);
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-i]'); if (!b) return;
        const i = +b.dataset.i;
        if (['doughnut','pie'].includes(chart.config.type)) chart.toggleDataVisibility(i);
        else chart.setDatasetVisibility(i, !chart.isDatasetVisible(i));
        chart.update();
      });
    }
    const type = chart.config.type;
    const first = v => Array.isArray(v) ? v[0] : v;
    const solid = v => { const x = first(v); return typeof x === 'string' ? x : '#6b8aaa'; };
    let items;
    if (['doughnut','pie','polarArea'].includes(type)) {
      const ds = chart.data.datasets[0] || {};
      items = (chart.data.labels || []).map((t, i) => ({ i, text: t, color: solid(Array.isArray(ds.backgroundColor) ? ds.backgroundColor[i % ds.backgroundColor.length] : ds.backgroundColor), off: !chart.getDataVisibility(i) }));
    } else {
      const strokeType = ['line','radar'].includes(type);
      items = chart.data.datasets.map((ds, i) => ({ i, text: ds.label, color: solid(strokeType ? ds.borderColor : ds.backgroundColor), off: !chart.isDatasetVisible(i) }))
        .filter(it => it.text !== undefined && it.text !== '');
    }
    if (!items.length) { el.style.display = 'none'; return; }
    const esc = s => String(s).replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
    const longest = Math.max(...items.map(it => String(it.text).length));
    el.style.display = 'grid';
    el.style.gridTemplateColumns = `repeat(${items.length <= 3 && longest <= 18 ? items.length : 2}, minmax(0,1fr))`;
    el.innerHTML = items.map(it =>
      `<button type="button" data-i="${it.i}" class="${it.off ? 'off' : ''}"><i style="background:${it.color}"></i><span>${esc(it.text)}</span></button>`).join('');
  },
  afterDestroy(chart) { chart.$mLegend?.remove(); chart.$mLegend = null; }
};
Chart.register(mobileLegendPlugin);
MOBILE_MQ.addEventListener?.('change', () => {
  Object.values(charts).forEach(ch => {
    if (ch.$noLegend) return;
    ch.config.options.plugins.legend.display = !MOBILE_MQ.matches;
    ch.update();
  });
});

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


// ─── FLOURISH-STYLE CHART HELPERS ───
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; };
const cityColor = (name, i) => CITY_COLORS[name] || [C_GREEN, C_BLUE, C_YELLOW][i % 3];
const flourishLegend = { position:'bottom', labels:{ usePointStyle:true, pointStyle:'circle', boxWidth:8, boxHeight:8, padding:16, font:{ family:'Poppins', size:11, weight:'500' }, color:'#3a5070' } };
const flourishTooltip = { backgroundColor:'#1a2540', titleFont:{ family:'Poppins', weight:'600', size:12 }, bodyFont:{ family:'Poppins', size:11 },
  padding:10, cornerRadius:10, boxPadding:4, usePointStyle:true };
function radarDataset(label, data, color, extra = {}) {
  return { label, data, fill:true, backgroundColor:hexA(color, 0.2), borderColor:color, borderWidth:2.5, borderJoinStyle:'round',
    pointBackgroundColor:'#fff', pointBorderColor:color, pointBorderWidth:2, pointRadius:4, pointHoverRadius:6, pointHoverBackgroundColor:color, ...extra };
}
function radarScale(max, fmt = v => v) {
  return { r:{ beginAtZero:true, min:0, max,
    grid:{ color:'rgba(26,37,64,0.09)', circular:false }, angleLines:{ color:'rgba(26,37,64,0.09)' },
    ticks:{ display:true, backdropColor:'transparent', color:'#9aaabb', font:{ family:'Poppins', size:9 }, maxTicksLimit:5, callback:fmt },
    pointLabels:{ color:'#1a2540', font:{ family:'Poppins', size:11.5, weight:'600' }, padding:8 } } };
}
function areaGradient(color, top = 0.42) {
  return ctx => {
    const { chart } = ctx, area = chart.chartArea;
    if (!area) return hexA(color, 0.2);
    const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    g.addColorStop(0, hexA(color, top)); g.addColorStop(1, hexA(color, 0.02));
    return g;
  };
}

// Single-series smooth area line (Flourish style)
function areaLineOptions(color, { rotate = false, max } = {}) {
  return {
    layout:{ padding:{ top:22, right:12 } },
    interaction:{ mode:'index', intersect:false },
    plugins:{ legend:{ display:false }, tooltip:flourishTooltip, dataLabels:{ display:true } },
    scales:{
      x:{ grid:{ display:false }, border:{ display:false },
          ticks:{ autoSkip:false, maxRotation: rotate ? 90 : 45, minRotation: rotate ? 90 : 0, font:{ family:'Poppins', size:10, weight:'500' } } },
      y:{ beginAtZero:true, ...(max ? { max } : {}), border:{ display:false }, grid:{ color:'rgba(26,37,64,0.06)' }, ticks:{ maxTicksLimit:5, font:{ size:10 }, color:'#9aaabb' } }
    }
  };
}
function areaLineDataset(label, data, color) {
  return { label, data, borderColor:color, borderWidth:2.5, tension:0.42, fill:true, backgroundColor:areaGradient(color, 0.38),
    pointBackgroundColor:'#fff', pointBorderColor:color, pointBorderWidth:2, pointRadius:4, pointHoverRadius:6 };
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
      plugins: { legend: flourishLegend, tooltip: flourishTooltip, dataLabels: { display: true } },
      scales:{ x:{stacked:true,grid:{display:false}}, y:{stacked:true,beginAtZero:true,grid:{color:'rgba(26,107,181,0.07)'}} } 
    }
  ));

  // Network Engagement by City — spider chart (share of each city's entrepreneurs, so cities compare fairly)
  destroyChart('networkEngagement');
  const ctx5 = document.getElementById('networkEngagementChart').getContext('2d');
  const engAxes = ['Mentorship','Peer Exchange','External Funding','ESO Support'];
  const engRaw = overall.map(r => [
    r['Mentorship received']||0, r['Peer Exchange']||0, r['External Funding Received']||0, esoFromCity(r.City)
  ]);
  const engPct = overall.map((r, i) => engRaw[i].map(v => r['Total Entrepreneurs'] ? Math.round(v / r['Total Entrepreneurs'] * 100) : 0));
  const engMax = Math.min(100, Math.max(20, Math.ceil(Math.max(...engPct.flat()) / 20) * 20));
  charts['networkEngagement'] = new Chart(ctx5, chartDefaults('radar',
    engAxes,
    overall.map((r, i) => radarDataset(r.City, engPct[i], cityColor(r.City, i))),
    {
      scales: radarScale(engMax, v => v + '%'),
      plugins:{ legend:flourishLegend, dataLabels:{ display:false },
        tooltip:{ ...flourishTooltip, callbacks:{ label: c => ` ${c.dataset.label}: ${c.parsed.r}%  (${engRaw[c.datasetIndex][c.dataIndex]} entrepreneurs)` } } }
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
  charts['sector'] = new Chart(ctx7, chartDefaults('line',
    topSectors.map(s => truncate(s[0],22)),
    [areaLineDataset('Entrepreneurs', topSectors.map(s=>s[1]), C_BLUE)],
    areaLineOptions(C_BLUE)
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
  document.getElementById('snm-chip-meta')?.addEventListener('click', e => {
    if (e.target.closest('[data-jump]')) document.getElementById('snm-panel')?.scrollIntoView({ behavior:'smooth', block:'start' });
  });
  document.getElementById('snm-reset')?.addEventListener('click', () => { snmUserMoved = false; snmFit(); });
  document.querySelectorAll('.snm-seg button').forEach(b => b.addEventListener('click', () => {
    snmMetric = b.dataset.metric;
    document.querySelectorAll('.snm-seg button').forEach(x => x.classList.toggle('active', x === b));
    snmDraw();
  }));
  document.getElementById('snm-panel')?.addEventListener('click', e => {
    if (e.target.closest('[data-back]')) return snmSelect(null);
    const t = e.target.closest('[data-city]'); if (t && t.dataset.city !== snmSelected) snmSelect(t.dataset.city);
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

/* ─── detail section (below the map, filtered by the selected province) ─── */
function snmPanel(){
  const el = document.getElementById('snm-panel'); if (!el) return;
  const { cities, total } = snmState;
  const list = Object.values(cities).sort((a,b) => b.total - a.total);
  const M = SNM_METRICS[snmMetric];
  const c = snmSelected ? cities[snmSelected] : null;
  const sum = f => list.reduce((s,x) => s + f(x), 0);
  const clamp = p => Math.max(2, Math.min(100, p));

  const row  = (label, val, pct, sub, color) => `<div class="snd-row"><div class="snd-row-top"><span>${snmEsc(label)}</span><b>${val}</b></div>
    <div class="snd-track"><i style="width:${clamp(pct)}%${color ? `;background:${color}` : ''}"></i></div>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const block = (title, body, cls = '') => `<div class="snd-block ${cls}"><h4>${title}</h4>${body}</div>`;
  const kpi  = (k, v) => `<div class="snd-kpi"><span>${k}</span><b>${v}</b></div>`;
  const chips = arr => `<div class="snd-chips">${arr.map(([l,v]) => `<span>${snmEsc(l)}<b>${v}</b></span>`).join('')}</div>`;

  const pills = `<div class="snd-pills">
    <button class="${!c ? 'on' : ''}" data-back>All Cambodia</button>
    ${list.map(x => `<button class="${c && c.key === x.key ? 'on' : ''}" data-city="${x.key}">${snmEsc(x.name)}</button>`).join('')}</div>`;

  let html;
  if (!c){
    const stages = [0,1,2].map(i => [list[0]?.stages[i][0] || '', sum(x => x.stages[i][1])]);
    const maxStage = Math.max(1, ...stages.map(s => s[1]));
    const sorted = [...list].sort((a,b) => M.get(b) - M.get(a));
    html = `
      <div class="snd-head"><div><div class="snd-eyebrow">Survey coverage</div><h3>All Cambodia</h3>
        <p>Select a province on the map or below to filter this section.</p></div></div>
      ${pills}
      <div class="snd-kpis">
        ${kpi('Entrepreneurs', total)}
        ${kpi('Cities surveyed', `${list.length}<small> / 25</small>`)}
        ${kpi('Registered', `${snmPct(sum(x => x.registered), total)}%`)}
        ${kpi('ESO support', `${snmPct(sum(x => x.eso), total)}%`)}
      </div>
      <div class="snd-grid">
        ${block(`Cities by ${M.label.toLowerCase()}`, `<div class="snd-ranks">${sorted.map((x,i) => `
          <button class="snd-city" data-city="${x.key}"><em>${i+1}</em><span>
            <span class="snd-row-top"><span>${snmEsc(x.name)}</span><b>${M.get(x)}</b></span>
            <span class="snd-track" style="display:block"><i style="width:${clamp(M.get(x) / snmState.max * 100)}%;background:${snmColor(0.25 + 0.75 * M.get(x) / snmState.max)}"></i></span>
          </span></button>`).join('')}</div>`, 'wide')}
        ${block('Network engagement', [
          row('Mentorship received', `${snmPct(sum(x=>x.mentor), total)}%`, snmPct(sum(x=>x.mentor), total)),
          row('Peer exchange',       `${snmPct(sum(x=>x.peer), total)}%`,   snmPct(sum(x=>x.peer), total)),
          row('External funding',    `${snmPct(sum(x=>x.funded), total)}%`, snmPct(sum(x=>x.funded), total)),
          row('ESO support',         `${snmPct(sum(x=>x.eso), total)}%`,    snmPct(sum(x=>x.eso), total))].join(''))}
        ${block('Business stage', stages.map(([l,v]) => row(l, v, v / maxStage * 100, `${snmPct(v,total)}% of all`)).join(''))}
      </div>`;
  } else {
    const maxStage = Math.max(1, ...c.stages.map(s => s[1]));
    const maxNeed  = Math.max(1, ...c.support.map(s => Math.max(s.need, s.got)));
    const maxProv  = Math.max(1, ...c.providers.map(p => p.v));
    const maxFund  = Math.max(1, ...c.funding.map(p => p.v));
    const maxBen   = Math.max(1, ...c.benefits.map(p => p.v));
    html = `
      <div class="snd-head"><div><div class="snd-eyebrow">Province detail</div><h3>${snmEsc(c.name)}</h3>
        <p>${snmPct(c.total, total)}% of all surveyed entrepreneurs</p></div>
        <button class="snd-back" data-back>← All Cambodia</button></div>
      ${pills}
      <div class="snd-kpis">
        ${kpi('Entrepreneurs', c.total)}
        ${kpi('Registered', `${snmPct(c.registered, c.total)}%`)}
        ${kpi('ESO support', `${snmPct(c.eso, c.total)}%`)}
        ${kpi('Externally funded', `${snmPct(c.funded, c.total)}%`)}
      </div>
      <div class="snd-grid">
        ${block('Network engagement', [
          row('Mentorship received', `${c.mentor} · ${snmPct(c.mentor,c.total)}%`, snmPct(c.mentor,c.total)),
          row('Peer exchange',       `${c.peer} · ${snmPct(c.peer,c.total)}%`,     snmPct(c.peer,c.total)),
          row('External funding',    `${c.funded} · ${snmPct(c.funded,c.total)}%`, snmPct(c.funded,c.total))].join(''))}
        ${block('Business stage', c.stages.map(([l,v]) => row(l, v, v / maxStage * 100, `${snmPct(v,c.total)}% of city`)).join(''))}
        ${c.providers.length ? block(`Top ESOs reaching ${snmEsc(c.name)}`, c.providers.map(p => row(p.label, `${p.v} reached`, p.v / maxProv * 100)).join('')) : ''}
        ${c.support.length ? block('ESO support · received vs needed',
          `<div class="snd-key"><span><i style="background:var(--green)"></i>Received</span><span><i style="background:rgba(26,37,64,.18)"></i>Needed</span></div>` +
          c.support.map(s => `<div class="snd-row"><div class="snd-row-top"><span>${snmEsc(s.label)}</span><b>${s.got} / ${s.need}</b></div>
            <div class="snd-track"><i class="need" style="width:${clamp(s.need/maxNeed*100)}%"></i><i class="got" style="width:${s.got/maxNeed*100}%"></i></div>
            <small>${s.need > s.got ? `Gap of ${s.need - s.got}` : 'Need met'}</small></div>`).join('')) : ''}
        ${c.funding.length ? block('External funding sources', c.funding.map(p => row(p.label, p.v, p.v / maxFund * 100)).join('')) : ''}
        ${c.benefits.length ? block('Mentorship benefits', c.benefits.map(p => row(p.label, p.v, p.v / maxBen * 100)).join('')) : ''}
      </div>`;
  }
  el.innerHTML = html;
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';

  const meta = document.getElementById('snm-chip-meta');
  if (meta) meta.innerHTML = c
    ? `${snmEsc(c.name)} · <button class="snm-chip-link" data-jump>details ↓</button>`
    : `${Object.keys(cities).length} cities surveyed`;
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
      plugins: { legend: flourishLegend, tooltip: flourishTooltip, dataLabels: { display: true } },
      scales:{ x:{stacked:true,grid:{display:false}}, y:{stacked:true,beginAtZero:true,grid:{color:'rgba(26,107,181,0.07)'}} } 
    }
  ));

  // Insights
  document.getElementById('funding-insights').innerHTML = `
    <div class="insight-item">
      <div class="insight-item-title">Loans Dominate — But Equity is Emerging</div>
      <div class="insight-item-text">75 entrepreneurs received loans from BFIs, making it the primary funding channel. Equity investment (12) remains nascent but signals growing investor interest in the SME space.</div>
    </div>
    <div class="insight-item blue-accent">
      <div class="insight-item-title">Phnom Penh Leads All Funding Categories</div>
      <div class="insight-item-text">Phnom Penh entrepreneurs access more of every funding type, reflecting the capital's denser financial ecosystem. Battambang shows relatively strong grant uptake (21) vs its size.</div>
    </div>
    <div class="insight-item warn-accent">
      <div class="insight-item-title">Siem Reap Gap in Equity & Debt Finance</div>
      <div class="insight-item-text">Siem Reap has 0 equity investments and 0 debt financing from investors, pointing to a critical gap in non-bank capital access for tourism-driven entrepreneurs.</div>
    </div>`;
}

// ══════════════════════════════════════
// PAGE: MENTORSHIP
// ══════════════════════════════════════
function renderMentorshipPage() {
  const benefits = SNA.mentor_benefits;
  const overall  = SNA.sna_overall;

  // Mentorship Benefits Overall — Flourish "Hierarchy" bubble chart (circle packing)
  renderBenefitBubbles('mentorBenefitChart', benefits);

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

  // Mentorship vs Peer Exchange vs Funding — chord chart (cities ↔ support types)
  renderSupportChord('networkCompareChart', overall);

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
      <div class="insight-item-title">Guidance & Expertise is the #1 Benefit</div>
      <div class="insight-item-text">118 entrepreneurs cited guidance & expertise as the primary value of mentorship, followed by personal development (106) and problem solving (97).</div>
    </div>
    <div class="insight-item blue-accent">
      <div class="insight-item-title">Battambang Has Highest Mentorship Rate</div>
      <div class="insight-item-text">Despite having only 60 entrepreneurs, Battambang records a 68% mentorship uptake — the highest of the 3 cities — suggesting strong local mentor networks.</div>
    </div>
    <div class="insight-item blue-accent">
      <div class="insight-item-title">Peer Exchange Nearly Matches Mentorship</div>
      <div class="insight-item-text">158 entrepreneurs engaged in peer exchange across all 3 cities, approaching the 160 who received formal mentorship — indicating robust informal knowledge networks.</div>
    </div>
    <div class="insight-item warn-accent">
      <div class="insight-item-title">Siem Reap Lags in Networking Benefits</div>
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


// ══════════════════════════════════════
// CHORD CHART (Flourish style, built with D3)
// cities ↔ support types; ribbon width = number of entrepreneurs
// ══════════════════════════════════════
function renderSupportChord(containerId, overall) {
  const host = document.getElementById(containerId);
  if (!host || typeof d3 === 'undefined') return;

  const cities = overall.map(r => r.City);
  const types = [
    { key:'Mentorship received',        name:'Mentorship',       color:C_GREEN  },
    { key:'Peer Exchange',              name:'Peer Exchange',    color:C_BLUE   },
    { key:'External Funding Received',  name:'External Funding', color:C_ORANGE },
  ];
  const cityShades = ['#1a2540', '#3a5070', '#7b93ad'];
  const nC = cities.length, nT = types.length, N = nC + nT;
  const nodes = [
    ...cities.map((c, i) => ({ name:c, color:cityShades[i % cityShades.length], kind:'city' })),
    ...types.map(t => ({ name:t.name, color:t.color, kind:'type' })),
  ];
  const matrix = Array.from({ length:N }, () => Array(N).fill(0));
  overall.forEach((r, i) => types.forEach((t, j) => {
    const v = +r[t.key] || 0; matrix[i][nC + j] = v; matrix[nC + j][i] = v;
  }));

  const tip = document.createElement('div'); tip.className = 'chord-tip';
  const legend = document.getElementById('networkCompareLegend');
  if (legend) legend.innerHTML = types.map(t => `<span><i style="background:${t.color}"></i>${t.name}</span>`).join('');

  function draw() {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;                              // page hidden — ResizeObserver redraws when shown
    host.innerHTML = ''; host.appendChild(tip);
    const small = W < 520;
    const fs = small ? 10 : 12;
    const margin = small ? 78 : 130;
    const R = Math.max(60, Math.min(W / 2 - margin, H / 2 - 34));
    const inner = R - (small ? 12 : 16), arcW = small ? 12 : 16;

    const svg = d3.select(host).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
      .attr('aria-label', 'Chord chart of mentorship, peer exchange and funding by city');
    const defs = svg.append('defs');
    const g = svg.append('g').attr('transform', `translate(${W/2},${H/2})`);

    const chords = d3.chord().padAngle(small ? 0.07 : 0.05).sortSubgroups(d3.descending).sortChords(d3.descending)(matrix);
    const arc = d3.arc().innerRadius(inner).outerRadius(inner + arcW).cornerRadius(3);
    const ribbon = d3.ribbon().radius(inner - 3);
    const mid = d => (d.startAngle + d.endAngle) / 2;
    const pt = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];

    // gradients: city shade → support colour
    chords.forEach((c, i) => {
      const cityIdx = c.source.index < nC ? c.source : c.target;
      const typeIdx = c.source.index < nC ? c.target : c.source;
      const p1 = pt(mid(cityIdx), inner), p2 = pt(mid(typeIdx), inner);
      const gr = defs.append('linearGradient').attr('id', `${containerId}-g${i}`).attr('gradientUnits', 'userSpaceOnUse')
        .attr('x1', p1[0]).attr('y1', p1[1]).attr('x2', p2[0]).attr('y2', p2[1]);
      gr.append('stop').attr('offset', '0%').attr('stop-color', nodes[cityIdx.index].color).attr('stop-opacity', 0.55);
      gr.append('stop').attr('offset', '100%').attr('stop-color', nodes[typeIdx.index].color).attr('stop-opacity', 0.9);
      c._city = cityIdx.index; c._type = typeIdx.index; c._i = i;
    });

    const rib = g.append('g').selectAll('path').data(chords).join('path')
      .attr('class', 'chord-ribbon').attr('d', ribbon).attr('fill', d => `url(#${containerId}-g${d._i})`)
      .attr('stroke', d => nodes[d._type].color).attr('stroke-opacity', 0.25).attr('stroke-width', 0.8).attr('opacity', 0);

    const arcs = g.append('g').selectAll('path').data(chords.groups).join('path')
      .attr('class', 'chord-arc').attr('d', arc).attr('fill', d => nodes[d.index].color).attr('opacity', 0);

    // labels
    const lab = g.append('g').selectAll('text').data(chords.groups).join('text')
      .attr('class', 'chord-label').attr('opacity', 0).attr('font-size', fs)
      .attr('transform', d => { const [x, y] = pt(mid(d), inner + arcW + 12); return `translate(${x},${y})`; })
      .attr('text-anchor', d => { const s = Math.sin(mid(d)); return Math.abs(s) < 0.2 ? 'middle' : (s > 0 ? 'start' : 'end'); })
      .attr('dominant-baseline', d => { const c = Math.cos(mid(d)); return c > 0.85 ? 'auto' : (c < -0.85 ? 'hanging' : 'middle'); });
    lab.append('tspan').attr('class', 'cl-name').attr('x', 0).text(d => nodes[d.index].name);
    lab.append('tspan').attr('class', 'cl-val').attr('x', 0).attr('dy', '1.25em').text(d => d.value + (small ? '' : ' entrepreneurs'));

    // centre text
    const c1 = g.append('text').attr('class', 'chord-center-1').attr('y', -2).attr('font-size', small ? 15 : 20).text('Support Flow');
    const c2 = g.append('text').attr('class', 'chord-center-2').attr('y', small ? 14 : 18).attr('font-size', small ? 9 : 11).text('hover to explore');

    // entrance animation
    rib.transition().duration(900).delay((d, i) => 150 + i * 60).attr('opacity', 0.85);
    arcs.transition().duration(700).attr('opacity', 1);
    lab.transition().duration(700).delay(300).attr('opacity', 1);

    // interaction
    const hostBox = () => host.getBoundingClientRect();
    function showTip(html, ev) {
      const b = hostBox(); tip.innerHTML = html; tip.style.opacity = 1;
      tip.style.left = Math.max(70, Math.min(W - 70, ev.clientX - b.left)) + 'px';
      tip.style.top  = (ev.clientY - b.top - 14) + 'px';
    }
    const reset = () => {
      rib.attr('opacity', 0.85); arcs.attr('opacity', 1); lab.attr('opacity', 1);
      c1.text('Support Flow'); c2.text('hover to explore'); tip.style.opacity = 0;
    };
    const dot = col => `<i style="background:${col}"></i>`;

    rib.on('mousemove', (ev, d) => {
      rib.attr('opacity', x => x === d ? 1 : 0.1);
      arcs.attr('opacity', a => (a.index === d._city || a.index === d._type) ? 1 : 0.25);
      lab.attr('opacity', a => (a.index === d._city || a.index === d._type) ? 1 : 0.25);
      const v = matrix[d._city][d._type];
      c1.text(v); c2.text(`${nodes[d._city].name} · ${nodes[d._type].name}`);
      showTip(`${dot(nodes[d._type].color)}<b>${nodes[d._city].name}</b> → ${nodes[d._type].name}<br>${v} entrepreneurs`, ev);
    }).on('mouseleave', reset);

    arcs.on('mousemove', (ev, d) => {
      const rel = x => x._city === d.index || x._type === d.index;
      rib.attr('opacity', x => rel(x) ? 1 : 0.06);
      arcs.attr('opacity', a => a.index === d.index || chords.some(x => rel(x) && (x._city === a.index || x._type === a.index)) ? 1 : 0.25);
      lab.attr('opacity', a => a.index === d.index || chords.some(x => rel(x) && (x._city === a.index || x._type === a.index)) ? 1 : 0.25);
      c1.text(d.value); c2.text(nodes[d.index].name);
      const rows = (nodes[d.index].kind === 'city' ? types.map((t, j) => [t.name, t.color, matrix[d.index][nC + j]])
                                                    : cities.map((c, i) => [c, cityShades[i % 3], matrix[i][d.index]]))
        .map(r => `${dot(r[1])}${r[0]}: <b>${r[2]}</b>`).join('<br>');
      showTip(`<b>${nodes[d.index].name}</b> — ${d.value} total<br>${rows}`, ev);
    }).on('mouseleave', reset);
  }

  if (host._chordRO) host._chordRO.disconnect();
  let last = 0;
  host._chordRO = new ResizeObserver(() => {
    const w = host.clientWidth; if (w === last) return; last = w;
    requestAnimationFrame(draw);
  });
  host._chordRO.observe(host);
  draw();
}


// ══════════════════════════════════════
// BUBBLE (CIRCLE-PACKING) CHART — Flourish "Hierarchy" style, built with D3
// bubble size = number of entrepreneurs; name is shortened inside the bubble, full name on hover
// ══════════════════════════════════════
function renderBenefitBubbles(containerId, benefits) {
  const host = document.getElementById(containerId);
  if (!host || typeof d3 === 'undefined') return;
  const legendEl = document.getElementById('mentorBenefitLegend');

  const NAME_CHARS = 13;                                   // ← max characters of the name shown inside a bubble
  const palette = [C_GREEN, C_BLUE, C_ORANGE, C_GREEN_L, C_BLUE_L, C_YELLOW, '#7b5fc7', C_RED];
  const items = benefits.map((r, i) => ({ name: r['Benefit'] || '', value: +r['Overall'] || 0, color: palette[i % palette.length] }))
                        .filter(d => d.value > 0);
  const total = d3.sum(items, d => d.value);
  const esc = s => String(s).replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));

  // ── Legend (ordered biggest → smallest, aligned in columns: dot | name | count | %) ──
  const sorted = [...items].sort((a, b) => b.value - a.value);
  if (legendEl) {
    legendEl.innerHTML = sorted.map((d, i) =>
      `<div class="bl-item" data-i="${i}" title="${esc(d.name)}">
         <i style="background:${d.color}"></i>
         <span class="bl-text">${esc(d.name)}</span>
         <b class="bl-num">${d.value}</b>
         <em class="bl-pct">${Math.round(d.value / total * 100)}%</em>
       </div>`).join('');
    legendEl.querySelectorAll('.bl-item').forEach(el => {
      const item = sorted[+el.dataset.i];
      el.addEventListener('mouseenter', () => host._hl && host._hl(item));
      el.addEventListener('mouseleave', () => host._hl && host._hl(null));
    });
  }

  const tip = document.createElement('div'); tip.className = 'chord-tip';

  function draw() {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;                                  // page hidden — ResizeObserver redraws when shown
    host.innerHTML = ''; host.appendChild(tip);

    const root = d3.hierarchy({ children: items }).sum(d => d.value).sort((a, b) => b.value - a.value);
    d3.pack().size([W - 8, H - 8]).padding(W < 420 ? 3 : 6)(root);
    const leaves = root.leaves();

    const svg = d3.select(host).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
      .attr('aria-label', 'Bubble chart of mentorship benefits');
    const defs = svg.append('defs');
    const sh = defs.append('filter').attr('id', containerId + '-shadow').attr('x', '-30%').attr('y', '-30%').attr('width', '160%').attr('height', '160%');
    sh.append('feDropShadow').attr('dx', 0).attr('dy', 5).attr('stdDeviation', 6).attr('flood-color', '#1a2540').attr('flood-opacity', 0.20);

    leaves.forEach((d, i) => {
      const g = defs.append('radialGradient').attr('id', `${containerId}-g${i}`).attr('cx', '32%').attr('cy', '28%').attr('r', '80%');
      g.append('stop').attr('offset', '0%').attr('stop-color', d3.color(d.data.color).brighter(0.9));
      g.append('stop').attr('offset', '100%').attr('stop-color', d.data.color);
    });

    const node = svg.append('g').attr('transform', 'translate(4,4)').selectAll('g').data(leaves).join('g')
      .attr('transform', d => `translate(${d.x},${d.y})`).style('cursor', 'pointer');

    const body = node.append('g').attr('class', 'bubble-body');
    body.append('circle').attr('r', 0).attr('fill', (d, i) => `url(#${containerId}-g${i})`)
      .attr('stroke', '#fff').attr('stroke-width', 2).attr('filter', `url(#${containerId}-shadow)`)
      .transition().duration(900).delay((d, i) => i * 70).ease(d3.easeBackOut.overshoot(1.4)).attr('r', d => d.r);

    // labels — smaller type so even small bubbles can show part of their name
    const label = body.append('text').attr('class', 'bubble-label').attr('text-anchor', 'middle').attr('opacity', 0);
    label.each(function (d) {
      const t = d3.select(this), r = d.r;
      const fsV = Math.max(9, Math.min(20, r / 3.2));                  // number size
      const fsN = Math.max(6.5, Math.min(10.5, r / 6));                // name size
      const fits = Math.floor((r * 1.75) / (fsN * 0.56));              // characters that fit across the bubble
      const showName = r >= 18 && fits >= 3;                           // small bubbles now show a short name too
      const n = Math.min(NAME_CHARS, fits);
      const short = d.data.name.length > n ? d.data.name.slice(0, Math.max(2, n - 1)).trim() + '…' : d.data.name;
      t.append('tspan').attr('class', 'bl-val').attr('x', 0).attr('dy', showName ? '-0.05em' : '0.35em').attr('font-size', fsV).text(d.data.value);
      if (showName) t.append('tspan').attr('class', 'bl-name').attr('x', 0).attr('dy', '1.3em').attr('font-size', fsN).text(short);
    });
    label.transition().duration(500).delay((d, i) => 500 + i * 70).attr('opacity', 1);

    // highlight (shared by bubble hover and legend hover)
    host._hl = item => {
      node.style('opacity', d => !item || d.data === item ? 1 : 0.3);
      node.selectAll('.bubble-body').transition().duration(150).attr('transform', d => item && d.data === item ? 'scale(1.07)' : 'scale(1)');
      if (legendEl) legendEl.querySelectorAll('.bl-item').forEach(el => {
        const on = item && sorted[+el.dataset.i] === item;
        el.classList.toggle('active', !!on); el.classList.toggle('dim', !!item && !on);
      });
    };

    const box = () => host.getBoundingClientRect();
    node.on('mousemove', function (ev, d) {
      const b = box();
      host._hl(d.data);
      tip.innerHTML = `<i style="background:${d.data.color}"></i><b>${esc(d.data.name)}</b><br>${d.data.value} entrepreneurs · ${Math.round(d.data.value / total * 100)}% of benefits`;
      tip.style.opacity = 1;
      tip.style.left = Math.max(90, Math.min(W - 90, ev.clientX - b.left)) + 'px';
      tip.style.top  = (ev.clientY - b.top - 14) + 'px';
    }).on('mouseleave', () => { host._hl(null); tip.style.opacity = 0; });
  }

  if (host._bubbleRO) host._bubbleRO.disconnect();
  let last = 0;
  host._bubbleRO = new ResizeObserver(() => {
    const w = host.clientWidth; if (w === last) return; last = w;
    requestAnimationFrame(draw);
  });
  host._bubbleRO.observe(host);
  draw();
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