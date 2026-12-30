/* ════════════════════════════════
   KE · Global Entrepreneurship Dashboard
   Updated gei.js with PostgreSQL Backend
   ═══════════════════════════════ */

// ─── CONSTANTS ───
// Country coordinates [lat, lng] for map dots
const countryCoords = {
    'Albania': [41.15, 20.17], 'Algeria': [28.03, 1.66], 'Angola': [-11.20, 17.87],
    'Argentina': [-38.42, -63.62], 'Armenia': [40.07, 45.04], 'Australia': [-25.27, 133.78],
    'Austria': [47.52, 14.55], 'Azerbaijan': [40.14, 47.58],
    'Bangladesh': [23.68, 90.36], 'Barbados': [13.19, -59.54], 'Belarus': [53.71, 27.97],
    'Belgium': [50.50, 4.47], 'Belize': [17.19, -88.50], 'Benin': [9.31, 2.32],
    'Bosnia and Herzegovina': [43.92, 17.68], 'Botswana': [-22.33, 24.68],
    'Brazil': [-14.24, -51.93], 'Brunei Darussalam': [4.54, 114.73], 'Bulgaria': [42.73, 25.48],
    'Burkina Faso': [12.36, -1.53], 'Burundi': [-3.37, 29.92],
    'Cabo Verde': [14.93, -23.51], 'Cambodia': [12.57, 104.99],
    'Cameroon': [7.37, 12.35], 'Canada': [56.13, -106.35], 'Chad': [15.45, 18.73],
    'Chile': [-35.68, -71.54], 'China': [35.86, 104.19], 'Colombia': [4.57, -74.30],
    'Congo, Democratic Republic of': [-4.04, 21.76], 'Costa Rica': [9.75, -83.75],
    'Croatia': [45.10, 15.20], 'Cyprus': [35.13, 33.43], 'Czech Republic': [49.82, 15.47],
    "Côte d'Ivoire": [7.54, -5.55],
    'Denmark': [56.26, 9.50], 'Djibouti': [11.83, 42.59],
    'Dominican Republic': [18.74, -70.16], 'Ecuador': [-1.83, -78.18],
    'Egypt, Arab Republic of': [26.82, 30.80], 'El Salvador': [13.79, -88.90],
    'Estonia': [58.60, 25.01], 'Eswatini': [-26.52, 31.47], 'Ethiopia': [9.14, 40.49],
    'Fiji': [-17.71, 178.07], 'Finland': [61.92, 25.75], 'France': [46.23, 2.21],
    'Georgia': [42.32, 43.36], 'Germany': [51.17, 10.45], 'Ghana': [7.95, -1.02],
    'Greece': [39.07, 21.82], 'Guatemala': [15.78, -90.23], 'Guinea': [9.95, -11.19],
    'Guyana': [4.86, -58.93],
    'Hong Kong (SAR, China)': [22.32, 114.17], 'Hungary': [47.16, 19.50],
    'Iceland': [64.96, -19.02], 'India': [20.59, 78.96], 'Indonesia': [-0.79, 113.92],
    'Iran, Islamic Republic of': [32.43, 53.69], 'Ireland': [53.41, -8.24],
    'Israel': [31.05, 34.85], 'Italy': [41.87, 12.57], 'Jamaica': [18.11, -77.30],
    'Japan': [36.20, 138.25], 'Jordan': [30.59, 36.24],
    'Kazakhstan': [48.02, 66.92], 'Kenya': [-0.02, 37.91], 'Korea, Republic of': [35.91, 127.77],
    'Kuwait': [29.31, 47.48], 'Kyrgyz Republic': [41.20, 74.77],
    'Laos': [19.86, 102.50], 'Latvia': [56.88, 24.60], 'Lesotho': [-29.61, 28.23],
    'Lithuania': [55.17, 23.88], 'Luxembourg': [49.82, 6.13],
    'Macau (SAR, China)': [22.17, 113.55], 'Madagascar': [-18.77, 46.87],
    'Malaysia': [4.21, 101.98], 'Mali': [17.57, -3.99], 'Malta': [35.94, 14.37],
    'Mauritania': [21.01, -10.94], 'Mauritius': [-20.35, 57.55], 'Mexico': [23.63, -102.55],
    'Moldova': [47.41, 28.37], 'Mongolia': [46.86, 103.85], 'Montenegro': [42.71, 19.37],
    'Morocco': [31.79, -7.09], 'Mozambique': [-18.67, 35.53],
    'Namibia': [-22.96, 18.49], 'Nepal': [28.39, 84.12], 'Netherlands': [52.13, 5.29],
    'New Zealand': [-40.90, 174.89], 'Nicaragua': [12.87, -85.21], 'Niger': [17.61, 8.08],
    'North Macedonia': [41.61, 21.75], 'Norway': [60.47, 8.47],
    'Oman': [21.51, 55.92], 'Pakistan': [30.38, 69.35], 'Panama': [8.54, -80.78],
    'Paraguay': [-23.44, -58.44], 'Peru': [-9.19, -75.02], 'Philippines': [12.88, 121.77],
    'Poland': [51.92, 19.15], 'Portugal': [39.40, -8.22], 'Romania': [45.94, 24.97],
    'Russian Federation': [61.52, 105.32], 'Rwanda': [-1.94, 29.87],
    'Samoa': [-13.76, -172.10], 'Saudi Arabia': [23.89, 45.08], 'Senegal': [14.50, -14.45],
    'Serbia': [44.02, 21.01], 'Singapore': [1.35, 103.82], 'Slovak Republic': [48.67, 19.70],
    'Slovenia': [46.15, 14.99], 'South Africa': [-30.56, 22.94], 'Spain': [40.46, -3.75],
    'Sri Lanka': [7.87, 80.77], 'Suriname': [3.92, -56.03], 'Sweden': [60.13, 18.64],
    'Switzerland': [46.82, 8.23], 'Tajikistan': [38.86, 71.28], 'Tanzania': [-6.37, 34.89],
    'Thailand': [15.87, 100.99], 'Timor-Leste': [-8.87, 125.73], 'Togo': [8.62, 0.82],
    'Tunisia': [33.89, 9.54], 'Turkey': [38.96, 35.24], 'Uganda': [1.37, 32.29],
    'Ukraine': [48.38, 31.17], 'United Arab Emirates': [23.42, 53.85],
    'United Kingdom': [55.38, -3.44], 'United States of America': [37.09, -95.71],
    'Uruguay': [-32.52, -55.77], 'Uzbekistan': [41.38, 64.59],
    'Vanuatu': [-15.38, 166.96], 'Vietnam': [14.06, 108.28],
};
let GEI = null;
const YEARS = ['2011','2012','2013','2014','2015','2016','2017','2018','2019','2020','2021','2022','2023','2024','2025','2026'];
const PILLARS = ['economic','human_capital','connectedness','governance','market_potential'];
const PILLAR_LABELS = ['Economic & Financial','Human Capital','Connectedness','Governance','Market Potential'];
let charts = {};

// ─── INCOME TYPE COLOR SYSTEM ───
const INCOME_COLORS = {
  'High income':           { base:'#1a6bb5', shades:['#0d4a82','#1a6bb5','#3b9ee8','#6fbff5','#a0d4fa'] },
  'Upper middle income':   { base:'#1a9b7a', shades:['#0d6e55','#1a9b7a','#27c99a','#5ddab7','#90ead4'] },
  'Lower middle income':   { base:'#c8a800', shades:['#8a7400','#c8a800','#f5d000','#f7dc55','#f9e88a'] },
  'Low income':            { base:'#c86432', shades:['#8a4020','#c86432','#e08050','#eda880','#f5c8a8'] }
};


function getIncomeColor(income, score) {
  const ic = INCOME_COLORS[income] || INCOME_COLORS['Low income'];
  const idx = Math.max(0, Math.min(4, Math.floor((100-(score||0))/20)));
  return ic.shades[idx];
}

function getColor(score) {
  if (!score) return '#ccddcc';
  if (score >= 80) return '#0d6e42';
  if (score >= 70) return '#1a9b5f';
  if (score >= 60) return '#2ecc8a';
  if (score >= 50) return '#7fd4ae';
  if (score >= 40) return '#a8d8c0';
  if (score >= 30) return '#c8e8d8';
  return '#e8f5f0';
}

// ─── NAVIGATION ───
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  
  // Sync top nav (PC)
  document.querySelectorAll('.nav-item[data-page]').forEach(b => b.classList.remove('active'));
  const topNav = document.querySelector(`.nav-item[data-page="${name}"]`);
  if (topNav) topNav.classList.add('active');
  
  // Sync bottom nav (Mobile)
  document.querySelectorAll('.mob-nav-item').forEach(b => b.classList.remove('active'));
  const mobNav = document.querySelector(`.mob-nav-item[data-page="${name}"]`);
  if (mobNav) mobNav.classList.add('active');
  
  closeFilterSheet();
  updateFilterUI(name);

  window.scrollTo({top:0, behavior:'smooth'});
  
  if (name === 'cambodia' && GEI) renderCambodiaPage();
  if (name === 'insights' && GEI) renderInsightsPage();
  if (name === 'comparison' && GEI) initComparison();
}

// ─── DATA LOAD ───
async function loadData() {
  try {
    const years = ['2026', '2025'];   // newest first
    const files = await Promise.all(years.map(async y => {
      const res = await fetch(`data/gei_data_${y}.json`);
      if (!res.ok) throw new Error(`gei_data_${y}.json: HTTP ${res.status}`);
      return res.json();
    }));
    GEI = buildData(years, files);
    document.getElementById('loader').style.display = 'none';
    initAll();
  } catch(e) {
    console.error('Failed to load data:', e);
    document.getElementById('loader').innerHTML =
      '<div style="color:red;font-size:16px;text-align:center;padding:20px">' +
      '⚠️ Could not load data.<br>' +
      '<small>Open this site through a local web server and check the data/ folder</small></div>';
  }
}

function buildData(years, files) {
  const editions = {}, historical = {};
  years.forEach((y, i) => editions[y] = [...files[i].countries].sort((a, b) => b.index_score - a.index_score));
  // oldest first, so newer files win where they overlap
  [...files].reverse().forEach(f => Object.entries(f.historical || {}).forEach(([name, scores]) =>
    historical[name] = { ...historical[name], ...scores }));
  const all = Object.values(editions).flat();
  const unique = key => [...new Set(all.map(c => c[key]).filter(Boolean))].sort();
  return {
    countries: editions[years[0]], editions, edition_years: years, historical,
    regions: unique('region'), incomes: unique('income'), country_names: unique('country'),
    coordinates: countryCoords
  };
}

function initAll() {
  populateFilters();
  populateCountrySelectors();
  applyFilters();
  renderCambodiaPage();
  renderInsightsPage();
  initComparison();
}

function populateFilters() {
  const rSel = document.getElementById('filter-region');
  const iSel = document.getElementById('filter-income');
  const cSel = document.getElementById('filter-country');
  const ySel = document.getElementById('filter-year');
  const yrs = GEI.edition_years || ['2026'];
  yrs.forEach(y => ySel.innerHTML += `<option value="${y}">${y}</option>`);
  ySel.value = yrs[0];

  
  if (GEI.regions) {
    GEI.regions.forEach(r => rSel.innerHTML += `<option value="${r}">${r}</option>`);
  }
  if (GEI.incomes) {
    GEI.incomes.forEach(i => iSel.innerHTML += `<option value="${i}">${i}</option>`);
  }
  if (GEI.country_names) {
    GEI.country_names.forEach(c => cSel.innerHTML += `<option value="${c}">${c}</option>`);
  }
  ['cmp-year','detail-year','cam-year','ins-year'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = yrs.map(y => `<option value="${y}">${y}</option>`).join('');
    el.value = yrs[0];            // newest edition is selected by default
  });
}

function getEditionCountries() {
  const y = document.getElementById('filter-year')?.value;
  return (GEI.editions && GEI.editions[y]) || GEI.countries;
}

function editionList(y) {
  return (GEI.editions && GEI.editions[y]) || GEI.countries;
}

function populateCountrySelectors() {
  ['cmp-c1','cmp-c2','cmp-c3','detail-country'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    sel.innerHTML = '<option value="">Select Country</option>';
    if (GEI.country_names) {
      GEI.country_names.forEach(c => sel.innerHTML += `<option value="${c}">${c}</option>`);
    }
  });
  
  const c1 = document.getElementById('cmp-c1');
  const c2 = document.getElementById('cmp-c2');
  const c3 = document.getElementById('cmp-c3');
  const detailCountry = document.getElementById('detail-country');
  
  if (c1) c1.value = 'Cambodia';
  if (c2) c2.value = 'Malaysia';
  if (c3) c3.value = 'Vietnam';
  if (detailCountry) detailCountry.value = 'Cambodia';
}

// ─── FILTERS ───
function getFiltered() {
  const r = document.getElementById('filter-region').value;
  const i = document.getElementById('filter-income').value;
  const c = document.getElementById('filter-country').value;
  
  return getEditionCountries().filter(row => {
    if (r && row.region !== r) return false;
    if (i && row.income !== i) return false;
    if (c && row.country !== c) return false;
    return true;
  });
}

function resetFilters() {
  document.getElementById('filter-region').value = '';
  document.getElementById('filter-income').value = '';
  document.getElementById('filter-country').value = '';
  document.getElementById('filter-year').value = (GEI.edition_years || ['2026'])[0];  // NEW
  applyFilters();
}

function applyFilters() {
  const data = getFiltered();
  updateKPIs(data);
  renderMap(data);
  renderTopTable(data);
  renderRegionChart(data);
  renderIncomeChart(data);
  renderPillarRadar(data);
  renderDistribution(data);
  renderMainTable(data);
  updateFilterBadge();
}

// ─── KPI UPDATE ───
function updateKPIs(data) {
  document.getElementById('kpi-count').textContent = data.length;
  if (!data.length) return;
  
  const avg = Math.round(data.reduce((s,c) => s+(c.index_score||0),0) / data.length);
  document.getElementById('kpi-avg').textContent = avg;
  
  const sorted = [...data].sort((a,b) => (b.index_score||0)-(a.index_score||0));
  document.getElementById('kpi-top').textContent = sorted[0]?.country || '—';
  document.getElementById('kpi-top-score').textContent = `Score: ${sorted[0]?.index_score||'—'}/100`;
  
  const allSorted = [...getEditionCountries()].sort((a,b)=>(b.index_score||0)-(a.index_score||0));
  const camIdx = allSorted.findIndex(c=>c.country==='Cambodia');
  document.getElementById('kpi-cambodia-rank').textContent = camIdx >= 0 ? `#${camIdx+1}` : '—';
  
  const cam = getEditionCountries().find(c=>c.country==='Cambodia');
  document.getElementById('kpi-cambodia-score').textContent = `Score: ${cam?.index_score||'—'}/100`;
}

// ─── MAP · filled-country choropleth (D3 + local TopoJSON) ───
const MAP_W = 960;                 // drawing width (the SVG scales to its card)
const MAP_TINY = 16;               // shapes smaller than this (px²) also get a dot so they stay visible
const MAP_NO_DATA = '#dde6f0';
const SCORE_RAMP = [[20,'#e3f0fa'],[40,'#a3cdea'],[60,'#4f9fd9'],[80,'#1a6bb5'],[100,'#0b3f73']];
const MAP_PILLARS = [['Economic','economic'],['Human capital','human_capital'],['Connected','connectedness'],['Governance','governance'],['Market','market_potential']];
let mapMode = 'score';             // 'score' | 'income'
let mapState = null;

// Different sources spell country names differently → map every variant to the shape's name.
const MAP_ALIASES = {
  'United States of America': ['United States','USA','US','U.S.','U.S.A.'],
  'United Kingdom':           ['UK','Great Britain','Britain','U.K.'],
  'Russia':                   ['Russian Federation'],
  'South Korea':              ['Korea, Rep.','Korea, Republic of','Republic of Korea','Korea (Republic of)','Korea South','Korea'],
  'North Korea':              ["Korea, Dem. People's Rep.","Korea, Dem. Rep.","Democratic People's Republic of Korea",'Korea North','Korea (Democratic People\'s Republic of)'],
  'Czechia':                  ['Czech Republic'],
  'Vietnam':                  ['Viet Nam'],
  'Turkey':                   ['Türkiye','Turkiye'],
  'Iran':                     ['Iran, Islamic Rep.','Islamic Republic of Iran','Iran (Islamic Republic of)'],
  'Egypt':                    ['Egypt, Arab Rep.','Arab Republic of Egypt','Egypt, Arab Republic of'],
  'Hong Kong':                ['Hong Kong SAR, China','Hong Kong SAR','Hong Kong, China','Hong Kong S.A.R.'],
  'Macao':                    ['Macau','Macao SAR, China','Macao SAR','Macau SAR','Macau, China','Macao S.A.R.','Macau (SAR, China)','Macau SAR, China'],
  'Laos':                     ['Lao PDR',"Lao People's Democratic Republic",'Lao'],
  'Syria':                    ['Syrian Arab Republic'],
  'Venezuela':                ['Venezuela, RB','Venezuela (Bolivarian Republic of)','Bolivarian Republic of Venezuela'],
  'Yemen':                    ['Yemen, Rep.','Republic of Yemen'],
  'Kyrgyzstan':               ['Kyrgyz Republic'],
  'Slovakia':                 ['Slovak Republic'],
  'Brunei':                   ['Brunei Darussalam'],
  "Côte d'Ivoire":            ['Ivory Coast',"Cote d'Ivoire"],
  'Dem. Rep. Congo':          ['Congo, Dem. Rep.','Democratic Republic of the Congo','DR Congo','DRC','Congo (Kinshasa)','Congo, Democratic Republic of','Congo Democratic Republic','Democratic Republic of Congo'],
  'Congo':                    ['Congo, Rep.','Republic of the Congo','Congo (Brazzaville)','Republic of Congo','Congo Republic'],
  'Gambia':                   ['Gambia, The','The Gambia'],
  'Bahamas':                  ['Bahamas, The','The Bahamas'],
  'eSwatini':                 ['Eswatini','Swaziland','Kingdom of Eswatini'],
  'Macedonia':                ['North Macedonia','Republic of North Macedonia','FYR Macedonia'],
  'Myanmar':                  ['Burma','Myanmar (Burma)'],
  'Palestine':                ['West Bank and Gaza','State of Palestine','Palestinian Territories','Palestinian Territory','Occupied Palestinian Territory','Palestine, State of'],
  'Cabo Verde':               ['Cape Verde'],
  'Timor-Leste':              ['East Timor','Timor Leste'],
  'Bosnia and Herz.':         ['Bosnia and Herzegovina','Bosnia & Herzegovina','Bosnia-Herzegovina'],
  'Dominican Rep.':           ['Dominican Republic'],
  'Central African Rep.':     ['Central African Republic'],
  'Eq. Guinea':               ['Equatorial Guinea'],
  'S. Sudan':                 ['South Sudan'],
  'W. Sahara':                ['Western Sahara'],
  'Solomon Is.':              ['Solomon Islands'],
  'Antigua and Barb.':        ['Antigua and Barbuda'],
  'St. Kitts and Nevis':      ['Saint Kitts and Nevis','St Kitts and Nevis'],
  'St. Vin. and Gren.':       ['St. Vincent and the Grenadines','Saint Vincent and the Grenadines','St Vincent and the Grenadines'],
  'Saint Lucia':              ['St. Lucia','St Lucia'],
  'São Tomé and Principe':    ['Sao Tome and Principe','São Tomé and Príncipe','Sao Tome & Principe'],
  'United Arab Emirates':     ['UAE'],
  'Moldova':                  ['Moldova, Republic of','Republic of Moldova'],
  'Tanzania':                 ['Tanzania, United Republic of','United Republic of Tanzania'],
  'Micronesia':               ['Micronesia, Fed. Sts.','Federated States of Micronesia','Micronesia (Federated States of)'],
  'Marshall Is.':             ['Marshall Islands'],
  'Taiwan':                   ['Taiwan, China','Chinese Taipei','Taiwan, Province of China','Republic of China'],
  'Faeroe Is.':               ['Faroe Islands','Faroe Is.'],
  'Vatican':                  ['Vatican City','Holy See'],
  'Bolivia':                  ['Bolivia (Plurinational State of)','Plurinational State of Bolivia'],
  'Curaçao':                  ['Curacao'],
  'Cook Is.':                 ['Cook Islands'],
  'Turks and Caicos Is.':     ['Turks and Caicos Islands'],
  'Cayman Is.':               ['Cayman Islands'],
  'Falkland Is.':             ['Falkland Islands'],
  'Fr. Polynesia':            ['French Polynesia'],
  'N. Mariana Is.':           ['Northern Mariana Islands'],
  'U.S. Virgin Is.':          ['US Virgin Islands','United States Virgin Islands','Virgin Islands (U.S.)'],
  'British Virgin Is.':       ['British Virgin Islands','Virgin Islands (British)']
};

function mapKey(name) {
  return String(name || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/^the /, '').replace(/ the$/, '');
}
let _mapAliasLookup = null;
function mapCanonical(name) {
  if (!_mapAliasLookup) {
    _mapAliasLookup = {};
    Object.entries(MAP_ALIASES).forEach(([target, variants]) =>
      variants.forEach(v => { _mapAliasLookup[mapKey(v)] = mapKey(target); }));
  }
  const k = mapKey(name);
  return _mapAliasLookup[k] || k;
}
const mapEsc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const isCompactMap = () => window.matchMedia('(max-width: 768px)').matches;

// ─── COUNTRY SHAPE (used beside the country cards) ───
// Draws a country's outline from the same TopoJSON the map uses, so it always matches the map.
const SHAPE_MAIN_ONLY = new Set(['united states of america','france','spain','portugal','norway']); // drop far-away overseas pieces
// Pre-drawn outlines (viewBox 0 0 100 100) for small countries, from the detailed Natural Earth data.
const SHAPE_HI = {"burundi":"M76,10L75,11L72,18L71,19L71,20L73,22L72,24L72,25L71,27L71,29L72,30L75,31L78,32L83,33L86,34L86,35L86,37L87,39L87,42L86,45L82,47L79,48L79,49L79,50L79,51L75,54L71,58L70,61L69,64L68,66L65,69L61,75L60,79L51,88L44,92L42,94L29,94L28,88L26,79L22,72L21,68L21,62L21,54L21,49L21,46L22,40L22,36L19,32L15,28L13,26L13,24L13,23L14,20L15,18L17,18L21,19L25,21L27,26L29,26L32,26L39,26L41,26L45,25L48,23L49,20L50,16L51,7L52,7L57,10L58,10L59,10L61,9L63,7L65,7L70,6L73,9L75,9Z","cabo verde":"M27,87L28,88L28,88L28,89L28,89L28,90L28,90L27,90L27,91L27,91L27,90L26,90L26,90L26,90L26,89L26,89L26,89L26,89L26,89L26,88L26,88L27,88ZM41,87L41,87L41,88L41,88L41,88L41,89L40,90L38,90L37,90L36,90L34,88L33,87L33,87L33,86L34,85L34,84L35,84L37,83L38,83L39,83L39,83L40,83L40,84L40,85L41,86ZM68,83L68,83L68,84L68,84L69,84L68,84L68,85L68,85L68,85L67,86L67,86L67,87L66,87L66,87L66,87L66,87L65,87L65,87L65,87L64,87L63,87L62,87L61,86L60,85L59,85L59,83L59,83L58,83L58,83L58,83L58,82L58,82L57,82L57,81L57,81L57,81L58,80L58,80L58,79L57,78L58,78L58,78L58,77L58,77L58,77L58,77L58,76L59,76L58,76L58,75L58,74L57,74L58,74L58,74L58,74L58,74L59,73L59,73L59,73L59,73L59,73L59,74L60,73L60,73L60,74L60,74L60,75L61,75L62,76L62,76L62,76L63,77L63,77L64,79L65,79L65,79L65,79L65,79L65,79L66,79L65,79L66,80L66,80L66,80L66,80L66,80L66,80L66,80L66,80L68,83L68,83L68,83L68,83ZM79,74L79,74L79,74L79,75L80,77L80,78L79,79L79,79L78,79L78,79L78,79L78,80L78,80L77,80L77,80L76,80L75,79L75,79L75,78L75,78L75,77L75,77L75,77L75,76L76,76L75,75L75,75L75,75L76,74L76,74L76,73L76,73L76,73L76,73L77,73L77,73L77,73L77,73L77,73L77,73L78,73L77,73L78,73L79,73ZM94,46L94,46L94,47L94,47L94,47L94,47L94,48L94,48L93,48L91,50L90,50L90,51L88,51L87,51L87,51L86,50L86,50L85,49L84,49L84,48L84,48L84,47L85,47L85,46L86,46L86,43L86,42L86,42L86,42L87,43L87,43L88,43L89,43L89,43L89,42L90,42L92,43L92,43L92,43L93,43L93,44L93,44L94,44L94,45ZM48,29L49,30L49,30L49,30L49,31L49,31L47,31L44,30L43,30L42,30L41,31L40,32L40,34L40,33L39,32L39,32L39,32L38,31L38,31L38,30L38,30L38,30L38,30L37,30L37,29L36,28L37,28L39,27L39,27L39,27L40,27L40,28L41,28L41,28L43,28L43,28L45,29L45,29L48,29ZM85,30L85,27L85,26L84,27L84,26L84,26L84,25L84,25L84,24L84,24L84,24L83,23L83,22L84,22L86,21L86,21L86,22L87,22L86,22L86,22L86,23L86,23L86,23L86,23L86,25L86,26L86,26L87,26L87,27L87,27L87,28L87,28L87,28L86,28L86,29L86,29L86,29L86,29L87,29L86,30L86,30L86,30ZM20,20L20,20L21,20L21,20L22,21L22,21L22,21L22,22L22,22L21,22L21,23L20,23L19,23L19,23L18,23L18,23L18,23L16,23L16,22L15,22L15,22L15,22L15,21L15,21L16,20L16,20L17,20L18,20L17,19L18,19L18,19L19,19L19,19L19,19L20,19L20,19L20,19L21,19ZM16,15L16,15L14,16L13,17L12,18L12,19L10,19L9,19L9,19L8,19L8,19L8,19L8,18L8,16L7,15L7,15L6,15L6,15L6,14L6,14L7,13L7,12L8,12L8,12L9,12L9,12L10,11L10,11L11,11L12,10L14,9L14,9L15,9L15,10L16,10L16,10L17,10L17,10L17,11L17,11L18,11L18,12L18,12L19,12L19,12L19,13L18,13L17,14L17,14L17,15L16,15Z","sri lanka":"M32,6L34,6L36,6L38,6L41,10L48,16L52,23L53,24L53,25L54,26L55,26L59,32L60,34L60,35L60,36L61,36L62,37L63,38L64,42L64,44L64,45L70,52L70,53L70,54L70,55L71,56L73,60L73,60L74,64L74,70L74,72L73,76L72,79L71,81L69,83L63,87L62,88L54,91L48,93L43,94L38,93L34,89L32,85L31,80L29,74L27,57L27,52L26,46L26,43L26,41L26,46L27,47L28,46L28,40L29,38L31,32L31,30L30,28L31,27L34,22L34,20L35,17L35,14L34,11L37,12L38,13L39,14L40,14L42,14L41,12L38,11L33,10L32,9L31,8L31,6Z","cyprus":"M94,44L94,45L93,46L91,47L91,48L90,49L90,51L90,52L90,53L90,54L89,54L89,55L88,56L88,56L87,57L85,57L84,57L84,57L83,58L82,59L82,59L80,60L78,61L76,61L75,60L75,62L74,63L69,64L68,65L68,65L67,65L66,66L61,65L57,66L56,66L55,66L52,69L52,70L50,70L49,71L49,71L48,71L48,70L49,69L49,69L50,69L50,67L48,67L47,68L47,69L47,68L46,68L45,68L44,68L43,67L42,66L42,65L42,66L41,66L41,66L41,66L40,65L40,66L40,66L40,66L39,67L38,68L37,67L36,67L36,68L36,69L35,69L33,70L30,69L28,68L25,66L24,66L22,65L20,65L18,65L18,64L15,62L15,61L14,59L14,59L14,58L13,54L12,54L11,53L10,52L10,51L9,51L9,50L10,49L8,47L8,46L8,44L8,43L7,41L6,39L6,38L6,36L7,36L8,37L10,39L11,39L12,40L15,40L17,39L19,37L20,35L21,32L22,31L23,30L23,30L23,30L23,30L24,30L24,30L25,30L25,30L26,31L27,31L28,32L28,31L29,31L29,30L30,29L32,29L32,31L33,32L33,33L34,33L36,34L37,35L38,35L39,36L39,37L39,38L39,38L40,39L41,39L42,38L43,38L43,37L44,36L44,36L45,36L45,37L46,38L47,38L48,37L49,36L50,35L51,34L52,33L53,33L54,33L55,33L57,33L58,33L59,33L60,32L60,32L61,31L63,31L63,31L64,31L65,31L65,32L66,33L67,33L68,34L69,34L70,34L70,34L70,33L71,33L72,31L73,31L74,31L75,31L76,31L77,31L77,32L77,33L77,34L78,34L79,35L79,36L79,37L79,38L79,40L79,42L78,43L78,44L79,45L80,45L81,44L81,43L81,41L82,41L82,40L83,40L83,40L83,42L84,43L84,43L86,43L86,42L86,41L87,42L88,42L88,42L89,42L90,42L90,42L92,43L92,43L93,43Z","el salvador":"M33,27L34,27L40,29L42,28L45,30L46,31L47,33L52,36L52,38L56,40L58,41L59,42L62,42L65,43L65,44L65,46L66,48L67,48L69,47L73,45L78,43L81,44L82,46L84,47L88,46L91,47L93,48L94,49L92,56L92,58L92,61L93,61L93,62L93,63L90,65L89,66L90,69L88,72L86,73L83,74L77,74L68,72L62,70L58,70L59,70L62,71L66,73L65,73L52,70L36,62L27,61L17,59L11,54L6,52L6,51L6,49L8,46L12,42L15,41L16,40L18,40L19,39L21,37L22,35L26,34L27,33L26,32L25,29L26,28L27,27L28,27L31,26L33,26Z","estonia":"M83,78L82,78L81,78L78,77L77,76L77,76L75,77L71,78L70,78L68,76L67,75L64,72L64,71L64,70L61,69L60,68L59,68L58,67L55,65L54,65L54,65L54,66L54,66L53,66L52,65L52,64L49,66L48,66L47,66L42,68L41,69L41,69L41,68L42,63L43,59L43,58L44,58L43,57L41,56L41,56L40,57L39,58L38,59L36,58L33,56L32,54L32,52L30,51L29,48L29,47L31,46L32,45L29,45L29,45L29,44L28,41L29,40L29,39L29,38L29,37L29,36L29,34L31,33L33,32L37,31L37,29L38,29L41,26L44,27L48,25L56,25L57,24L57,23L57,22L59,22L61,22L70,24L73,24L76,26L78,27L83,27L90,28L92,26L92,26L93,27L94,28L94,29L94,29L93,30L93,30L92,31L91,31L90,32L90,34L89,38L87,41L85,42L84,43L84,45L84,46L85,54L85,56L85,57L85,59L85,60L86,62L87,66L87,68L88,68L89,69L89,69L89,70L88,70L85,71L85,72L85,73L84,75L83,76L83,78ZM17,49L18,50L19,50L19,49L21,50L26,53L27,54L24,54L23,55L23,56L22,56L20,58L19,59L18,60L15,60L13,60L12,62L11,65L10,67L9,68L8,68L8,67L8,66L10,63L11,62L10,61L9,60L6,59L6,58L7,58L7,58L8,57L8,56L6,53L7,52L8,52L9,53L10,52L11,52L12,52L13,50L15,50L16,49Z","fiji":"M88,7L88,7L87,8L86,8L86,8L86,8L85,9L85,9L85,9L85,10L84,10L84,10L84,10L84,11L83,12L82,13L82,13L82,14L81,15L80,15L80,16L77,17L77,18L77,18L77,18L77,19L77,19L77,19L76,20L76,20L75,21L75,21L75,21L75,22L74,22L74,22L74,22L74,22L74,23L74,23L74,24L74,24L74,24L75,23L75,24L76,24L76,24L77,23L77,23L77,23L78,23L78,22L78,22L78,22L79,21L79,21L79,21L79,21L79,21L79,21L79,21L80,21L80,21L80,20L80,19L81,19L81,19L81,19L81,19L81,19L81,18L82,18L82,18L83,18L84,17L84,17L84,16L86,16L86,16L86,15L86,15L86,15L87,15L87,15L87,16L87,16L87,16L87,17L86,17L86,18L85,20L85,20L85,20L85,20L85,20L85,20L85,20L84,21L85,21L85,21L86,22L86,23L86,22L86,23L87,23L87,23L87,24L86,23L85,23L85,23L86,24L86,24L85,24L85,24L85,24L84,24L84,24L84,23L83,23L83,23L83,23L82,23L82,23L81,23L81,23L80,23L80,23L80,23L79,23L79,23L79,23L79,24L79,23L79,23L78,23L78,24L77,25L77,25L76,25L76,25L74,25L74,25L73,25L73,25L72,25L71,25L69,25L69,25L69,25L69,24L69,24L70,24L70,24L70,23L70,23L70,23L69,23L68,22L68,22L68,22L67,22L65,23L65,23L64,24L64,24L64,25L63,25L63,25L62,25L62,26L61,28L62,27L62,27L62,27L62,28L61,28L61,28L61,28L61,28L59,28L59,28L59,28L59,27L59,27L58,27L58,27L58,27L58,26L58,26L58,27L57,27L57,27L57,27L57,27L55,28L55,28L55,29L55,30L55,30L54,30L55,30L54,31L54,31L53,31L53,31L52,31L52,30L52,30L51,29L51,28L51,27L50,27L50,26L50,25L50,25L49,25L49,24L48,25L47,25L46,25L46,25L46,25L46,24L46,24L46,24L46,24L46,24L46,23L47,23L48,22L48,23L48,22L48,22L48,22L48,22L49,22L49,21L49,21L48,21L48,21L48,20L47,20L48,20L49,20L49,20L49,20L49,20L50,20L51,21L52,21L52,21L52,21L52,21L52,21L53,21L54,19L54,19L55,19L55,20L55,20L55,20L55,19L55,19L56,18L56,18L56,18L56,18L57,18L57,18L57,18L57,17L57,17L57,18L58,17L58,17L58,17L58,17L58,16L58,16L58,15L58,15L59,16L59,16L59,15L59,15L59,15L59,15L60,15L61,15L62,15L63,14L64,14L65,14L65,14L65,14L66,14L66,13L66,13L66,13L67,13L67,13L68,13L69,14L69,13L70,13L70,13L70,13L70,13L71,13L71,13L71,13L71,13L71,13L71,13L72,13L72,13L71,13L71,12L71,12L71,12L72,12L72,12L72,12L72,11L72,11L73,11L73,11L73,10L73,10L74,10L74,9L75,9L75,9L75,9L75,9L76,9L76,9L76,10L76,9L76,8L76,9L77,9L77,9L77,9L77,9L78,9L78,9L78,9L78,9L78,9L78,9L78,9L79,8L79,8L79,8L79,8L79,8L79,8L79,8L79,8L80,8L80,8L80,8L80,8L81,7L82,7L82,7L82,8L82,8L82,8L83,8L83,8L84,8L84,8L84,8L83,8L84,8L84,8L84,8L85,8L86,7L86,7L88,6L88,6L88,7ZM45,88L45,88L46,88L46,88L46,89L46,89L46,90L46,90L45,90L45,90L45,90L44,90L44,90L45,90L44,91L44,91L44,91L43,91L43,91L42,91L42,91L42,90L42,90L42,90L42,90L42,90L41,90L42,90L42,90L42,90L41,89L40,90L39,91L39,91L38,91L38,91L38,91L38,92L38,92L38,91L37,92L37,92L37,92L38,92L38,92L38,93L38,93L38,94L38,94L38,94L37,94L37,94L37,94L37,93L37,93L37,93L36,93L36,93L36,94L36,94L35,94L35,94L34,94L34,94L33,94L33,94L32,94L32,94L32,94L32,94L31,93L31,93L32,92L32,92L33,92L33,92L33,91L34,91L34,91L34,91L36,91L36,91L36,91L36,91L36,91L37,90L37,91L37,90L37,90L37,89L38,89L39,88L40,88L41,89L41,88L41,88L42,88L42,87L42,87L42,87L42,87L42,87L43,87L43,87L43,87L43,88L44,88L45,88ZM52,60L52,60L52,60L52,61L52,61L52,61L52,62L52,62L51,62L51,63L50,63L49,64L49,63L48,64L48,64L48,63L48,63L48,63L48,63L48,63L48,63L47,63L46,63L46,63L46,64L46,64L45,64L45,64L45,64L45,64L45,64L44,63L44,63L44,63L43,63L44,63L44,63L43,63L43,64L43,64L43,64L43,64L43,64L43,63L42,63L42,63L42,64L42,64L42,64L41,64L41,64L41,64L40,64L40,64L40,64L40,65L40,65L40,65L40,65L39,65L39,66L39,66L38,67L37,67L37,67L37,67L36,68L36,67L34,68L33,68L32,68L32,68L32,67L32,68L31,68L31,68L31,68L30,68L30,68L30,68L29,67L29,67L29,67L29,68L29,68L29,68L28,68L28,67L28,67L28,67L26,66L24,66L23,66L23,66L21,65L20,65L20,65L19,65L18,65L18,65L17,64L17,64L17,64L17,64L15,63L14,63L13,62L13,62L13,62L13,61L13,61L13,61L13,61L13,61L13,60L13,60L12,60L12,60L12,59L12,59L12,59L12,59L12,58L12,58L12,58L12,57L12,57L12,57L12,56L12,56L13,56L14,56L15,55L15,55L15,55L15,55L15,54L15,54L15,53L15,53L15,53L15,53L16,53L16,53L17,53L17,52L17,52L17,52L17,52L17,51L16,51L16,51L16,50L16,50L16,50L16,49L16,49L16,49L17,48L17,48L17,48L18,48L18,48L18,47L18,47L18,47L18,47L19,47L19,47L19,46L19,46L19,45L19,45L20,46L20,46L21,45L22,44L22,44L22,44L22,44L22,44L22,43L23,43L23,44L23,44L23,44L23,44L23,44L23,45L23,45L23,45L23,45L23,44L23,44L23,44L23,44L24,43L24,43L26,43L26,43L26,43L26,42L26,42L26,42L26,42L27,42L27,42L27,42L27,42L28,41L28,41L28,41L28,42L28,42L28,42L28,43L27,43L28,43L28,43L29,42L29,42L30,43L30,43L31,42L32,42L33,42L33,42L33,41L34,41L34,41L35,41L36,41L37,41L38,40L38,40L38,40L39,40L40,41L40,41L40,41L41,42L41,42L40,43L40,43L39,44L40,44L40,44L40,44L39,44L40,44L41,43L41,43L42,43L42,44L43,44L43,44L43,45L43,45L43,45L43,45L44,46L44,46L44,46L45,47L45,47L46,47L46,47L46,47L47,48L47,48L48,49L49,49L49,49L49,50L49,50L49,51L49,51L49,52L48,52L48,53L48,53L48,53L49,53L49,54L49,54L49,54L49,54L49,55L49,55L50,55L50,55L50,55L50,55L50,55L50,56L50,56L50,56L50,56L50,56L50,56L50,57L49,57L49,58L50,59L50,59L51,59L51,59L51,60L51,60L51,60L51,60L51,60L52,60L52,60L52,60L52,60L52,60L52,60Z","djibouti":"M82,66L78,73L72,81L66,91L63,91L60,91L57,89L53,87L49,87L44,89L36,91L29,92L24,93L19,94L15,93L11,92L11,82L10,71L10,62L11,57L12,55L19,48L21,46L29,35L35,25L40,18L41,17L43,15L45,16L54,23L56,22L59,20L61,13L64,10L64,10L70,8L76,6L76,8L85,18L87,23L90,32L89,37L86,40L83,43L72,50L60,54L53,63L47,63L48,66L50,66L53,66L60,63L66,62L72,62L78,63Z","guatemala":"M8,77L9,76L9,75L10,74L10,72L9,71L10,69L10,68L10,67L11,66L12,65L9,62L9,61L9,60L12,56L14,52L17,47L19,44L25,44L29,44L35,44L40,44L44,44L46,44L45,42L45,40L46,38L46,37L45,36L43,35L42,34L42,33L41,32L40,30L38,28L35,27L32,24L29,21L27,19L26,19L26,18L30,18L34,18L34,14L34,10L34,6L42,6L51,6L60,6L68,6L72,6L72,11L72,17L72,22L71,28L71,34L71,42L71,48L71,48L73,48L77,48L78,48L79,48L80,48L82,50L84,51L85,49L84,48L84,47L84,46L92,51L91,52L89,54L85,57L82,59L79,62L76,64L76,64L73,65L72,66L71,69L71,70L72,71L72,74L72,75L70,77L68,78L68,79L68,79L67,79L65,80L64,80L64,80L64,81L64,82L64,83L64,84L62,84L61,85L60,87L59,87L58,87L57,87L56,88L54,90L53,92L53,93L53,94L45,90L42,90L31,90L26,89L21,86L17,83Z","hong kong":"M67,20L68,20L67,21L66,22L65,23L64,23L64,25L65,25L66,24L67,24L68,23L69,21L70,20L70,21L71,20L71,21L71,22L72,22L73,23L73,24L74,25L75,24L75,25L75,26L75,27L76,27L77,28L78,29L83,28L83,27L84,28L81,30L79,32L77,33L75,34L73,35L73,36L71,37L70,37L67,34L65,35L65,34L64,35L64,36L65,37L65,38L64,38L64,37L63,36L61,36L61,37L57,38L59,39L61,40L62,41L65,43L64,44L65,44L64,46L65,46L66,44L68,42L69,40L70,40L71,41L73,41L74,42L73,43L74,44L75,43L77,42L75,39L77,37L79,36L78,35L82,32L82,33L83,34L82,35L84,36L84,38L83,39L84,41L85,40L86,42L87,42L87,39L88,36L89,37L89,38L89,39L92,39L94,40L93,41L94,44L92,43L91,43L89,46L90,46L92,48L92,52L92,52L92,51L90,51L91,52L90,54L89,55L88,55L87,58L87,56L87,54L85,55L84,54L83,53L84,50L82,49L81,48L80,49L78,49L76,48L75,48L73,50L74,52L75,54L75,55L73,54L73,52L72,52L71,54L73,55L74,60L75,60L77,60L77,62L78,62L79,62L80,64L79,64L78,65L77,65L77,65L77,66L77,67L78,67L79,68L79,69L78,70L77,69L75,68L75,66L74,64L73,63L73,61L73,60L71,59L71,62L71,64L69,66L67,64L65,61L65,63L65,63L62,60L61,62L61,63L61,63L60,63L60,64L59,64L58,65L57,64L58,62L57,61L57,60L56,60L56,59L55,58L53,57L51,56L51,57L49,54L49,52L48,51L47,52L44,52L44,52L42,52L42,53L40,53L39,53L38,54L35,54L34,54L34,53L31,53L30,52L29,52L27,50L27,50L27,48L26,49L27,51L24,51L23,52L21,51L20,51L18,50L18,48L17,46L15,45L17,43L21,43L22,42L24,38L28,36L31,31L32,31L33,32L33,32L33,34L34,33L35,33L36,33L36,32L36,31L36,30L38,29L40,28L41,28L42,26L43,26L44,26L45,25L44,24L45,23L48,23L49,24L49,24L52,23L53,22L55,23L56,20L57,19L58,18L60,20L62,20L66,20ZM65,65L66,66L67,66L68,67L70,69L71,70L71,72L70,73L70,74L71,76L70,76L71,79L70,80L69,79L68,78L67,76L67,74L66,73L65,74L66,74L66,76L66,76L65,77L66,79L65,80L66,81L64,82L64,79L64,79L64,78L62,79L61,78L62,77L61,77L62,76L61,75L60,74L60,73L58,74L57,75L57,74L57,73L55,72L53,72L52,72L51,70L51,70L50,68L49,68L49,67L49,66L50,66L52,65L53,65L55,65L56,66L57,66L60,66L61,65L62,64L64,65ZM7,80L6,79L6,77L6,75L6,74L8,74L8,72L9,72L9,71L8,70L8,70L9,69L11,68L11,68L12,68L13,66L14,64L17,64L19,64L20,66L22,65L25,63L27,63L29,62L30,61L31,59L34,57L35,58L38,55L39,56L40,57L39,58L39,60L39,59L38,59L36,59L36,62L33,61L33,63L35,63L34,65L34,69L32,69L31,68L33,71L30,73L34,75L31,77L29,78L28,77L28,74L26,74L25,74L23,74L20,76L19,76L18,77L20,77L20,78L18,79L17,79L14,77L14,76L13,76L12,78L9,80Z","israel":"M65,6L65,7L64,8L64,10L65,10L65,11L66,13L65,14L65,15L65,16L66,17L65,19L64,21L63,22L62,22L60,23L60,23L59,24L59,24L59,29L58,29L56,28L56,27L55,27L54,27L52,26L50,28L49,31L48,32L48,35L48,36L48,38L48,40L48,41L48,42L48,42L48,42L49,42L51,42L52,43L52,44L51,44L49,46L48,47L47,49L46,52L46,52L47,53L50,52L54,51L56,50L57,50L57,53L56,55L56,56L57,58L56,61L55,64L54,65L53,68L52,71L51,73L51,74L51,78L51,79L50,83L49,85L49,87L48,92L47,94L46,92L45,87L43,83L42,78L40,73L39,71L39,69L37,64L36,61L34,56L36,54L36,53L40,49L39,49L39,48L39,47L42,41L45,34L47,25L49,20L50,17L51,14L53,14L54,14L56,14L58,13L59,10L60,10L60,10L60,10L62,8L63,7L64,6Z","jamaica":"M91,54L91,55L92,56L92,57L93,58L94,58L94,59L92,59L90,60L89,60L88,60L89,60L89,60L89,59L88,60L88,61L87,61L86,61L86,60L85,60L84,60L81,61L78,60L78,60L78,60L77,60L77,60L77,60L77,59L77,59L76,59L76,59L76,58L75,58L75,58L74,58L74,57L73,57L72,57L71,58L70,58L68,58L68,57L73,57L72,57L72,57L72,56L70,56L69,56L69,56L68,55L67,55L67,56L67,56L67,57L66,57L66,57L66,57L66,58L65,61L64,61L64,62L63,62L63,62L63,62L62,61L60,61L60,61L61,61L60,60L60,60L59,59L59,59L58,59L57,59L56,60L55,61L55,62L55,63L55,63L54,63L54,63L54,64L54,64L54,64L54,64L53,64L53,64L53,64L53,65L54,65L55,65L56,65L56,66L56,67L55,67L54,67L53,67L53,67L49,64L48,63L45,61L45,61L44,61L43,61L42,61L41,62L39,61L38,61L32,61L32,61L31,60L30,60L29,59L29,59L29,58L29,58L28,57L28,57L28,57L27,56L28,55L27,54L26,54L24,54L23,53L22,51L22,51L21,51L21,50L20,50L20,50L20,50L20,49L19,47L18,46L15,47L13,46L13,46L12,47L12,47L12,47L11,46L10,46L9,46L8,46L7,45L7,45L6,44L6,44L6,43L7,43L7,42L7,42L7,41L7,40L8,40L8,39L8,39L8,39L9,39L9,38L9,38L10,38L10,37L12,36L13,36L14,36L15,36L16,36L16,36L17,36L20,36L21,36L21,36L21,36L22,36L22,36L23,36L23,35L23,35L23,35L24,34L24,33L25,33L27,33L28,33L32,33L35,34L38,34L40,34L43,35L44,35L45,35L46,35L48,35L50,35L52,36L52,36L52,36L52,37L53,37L53,37L53,36L53,36L55,37L55,37L56,37L56,37L57,38L58,37L59,37L60,37L61,38L61,38L63,38L64,37L65,37L65,37L66,37L66,38L66,38L66,39L66,39L68,40L69,41L69,41L69,43L70,43L70,43L71,43L73,43L74,44L74,44L75,45L76,45L76,45L78,45L78,46L78,46L79,46L79,46L79,46L82,46L83,46L83,47L83,47L86,48L87,48L88,49L89,50L90,52Z","jordan":"M26,20L28,20L29,21L31,24L34,25L35,26L37,27L38,28L45,29L49,25L53,23L58,20L61,18L67,14L70,12L75,9L80,6L81,11L82,15L84,20L85,25L83,25L84,29L86,28L88,28L89,30L86,33L84,35L83,35L80,36L73,39L68,40L62,42L57,43L52,45L47,46L50,49L54,53L56,56L60,60L62,63L65,67L63,68L60,70L60,70L59,71L58,74L57,77L56,77L51,78L47,79L43,80L42,81L40,84L38,88L35,91L31,94L30,94L27,93L23,93L18,92L15,91L11,91L12,88L11,86L12,82L13,79L13,78L14,74L14,73L15,69L14,69L15,66L16,63L17,61L18,59L19,57L20,54L19,52L19,52L19,50L20,46L20,45L21,42L22,40L21,36L21,33L22,30L22,27L22,22L22,22L23,21L23,21L25,20Z","kuwait":"M71,14L72,15L72,16L73,17L73,18L73,20L73,21L74,23L75,25L76,27L78,27L78,30L80,32L82,35L82,37L82,38L81,38L79,38L78,37L78,36L77,36L76,36L75,36L72,36L71,38L70,39L67,40L65,42L64,44L63,45L61,46L61,47L60,48L61,48L63,47L64,47L65,47L67,46L67,47L66,48L66,48L66,49L67,50L67,50L68,49L69,49L69,48L70,48L71,48L72,47L73,46L73,46L74,46L74,47L75,47L75,48L76,48L77,49L79,48L78,51L78,52L78,53L79,56L79,57L80,58L80,59L81,66L82,68L84,71L85,72L87,73L87,73L87,74L87,75L87,76L89,78L89,79L89,80L90,80L92,80L92,81L91,82L91,83L92,84L91,84L91,83L91,84L91,84L91,84L91,84L91,85L91,85L91,85L91,85L90,85L90,86L91,86L91,86L92,85L92,86L92,88L92,89L93,90L94,91L94,91L86,91L77,91L69,91L61,92L59,92L58,90L57,89L56,88L55,88L54,86L54,85L53,83L53,80L53,79L50,72L48,68L48,67L48,67L45,67L40,66L36,66L31,65L27,64L21,64L16,63L11,63L6,62L7,60L14,52L17,48L20,44L21,43L22,40L26,34L27,32L27,31L27,30L27,29L29,26L33,16L34,14L37,12L44,9L47,8L59,8L61,9ZM90,29L89,31L88,33L86,34L84,35L84,35L82,35L82,33L80,30L78,26L78,26L77,25L76,25L76,24L77,24L77,23L78,23L79,23L79,22L80,20L79,20L78,20L78,20L78,19L79,19L80,20L81,20L81,20L82,20L81,19L82,19L83,18L83,18L82,17L82,17L81,17L81,17L81,17L81,16L80,16L81,15L80,15L80,15L79,15L80,15L80,14L81,14L82,14L82,14L83,15L90,25L91,27Z","lesotho":"M69,71L66,72L65,72L63,72L60,72L58,73L56,73L53,76L48,84L47,86L47,89L45,92L44,94L42,94L38,93L33,92L29,90L26,86L25,84L23,83L23,82L21,81L20,80L19,80L18,78L18,77L18,73L16,71L14,67L12,64L10,60L8,56L7,52L7,50L8,49L12,47L16,46L18,43L20,39L22,37L23,36L24,34L26,30L29,26L32,21L35,20L40,18L45,14L50,11L59,7L63,7L65,6L66,7L67,9L69,10L72,14L74,14L77,19L81,22L85,25L88,27L90,28L91,31L93,33L93,35L93,37L92,43L90,48L88,50L86,52L84,54L83,58L82,63L80,65L78,66L75,68Z","luxembourg":"M51,13L50,14L50,16L49,19L50,19L50,19L50,20L49,21L50,22L50,23L51,25L51,27L51,28L52,30L53,33L54,34L55,32L56,35L59,41L60,42L63,43L64,44L64,44L64,45L65,47L65,47L65,47L67,46L67,46L69,47L71,49L72,50L74,51L77,51L80,51L80,51L81,52L81,52L80,52L80,53L80,53L80,56L80,56L80,57L80,57L79,58L79,59L79,60L80,61L80,62L80,62L79,62L79,62L79,63L80,63L74,67L73,68L73,69L73,69L74,70L74,70L74,71L73,72L72,73L70,76L69,78L69,79L69,83L69,84L68,88L68,92L68,92L67,92L65,91L61,88L61,88L59,87L57,87L52,88L53,89L50,89L50,89L49,90L50,91L49,91L48,92L48,93L47,93L40,94L38,94L37,91L36,89L31,88L29,87L28,86L25,83L27,82L29,80L30,78L28,77L29,76L30,75L31,72L31,72L32,71L33,70L32,68L32,68L30,68L29,67L29,66L29,66L30,66L30,65L30,64L30,64L31,63L30,63L30,62L30,62L29,62L29,62L28,62L28,61L27,61L26,60L26,60L26,59L26,58L24,54L24,54L23,53L22,53L21,53L21,51L20,50L20,48L20,47L21,47L20,46L21,45L21,45L21,45L21,44L23,44L22,43L20,42L19,41L20,40L23,36L23,35L23,34L23,34L24,33L24,32L26,32L26,31L27,30L27,29L26,28L26,27L27,26L28,26L29,25L29,24L29,23L29,22L29,21L31,20L31,19L31,18L31,16L32,15L33,14L36,13L37,12L38,10L38,8L38,7L40,7L41,6L42,7L42,8L43,9L43,9L44,9L45,9L46,9L47,8L47,8L48,8L49,9L49,10L49,11L50,12Z","macao":"M54,50L61,51L67,51L67,55L64,58L61,59L59,59L56,67L61,68L64,69L69,68L69,69L67,72L69,73L74,73L74,76L74,77L74,80L72,81L67,78L69,82L67,84L64,82L61,81L59,85L59,89L59,93L54,90L49,93L49,94L46,94L44,93L41,89L46,88L44,67L36,60L36,58L39,51L41,50L44,50L51,47ZM33,20L39,16L36,14L36,15L33,16L31,12L33,11L39,11L39,9L41,6L44,9L44,10L49,11L51,12L51,16L54,19L49,19L46,20L49,22L49,23L54,20L51,24L51,25L49,24L49,25L49,27L49,28L49,29L46,31L44,34L41,34L39,34L36,38L33,38L31,42L26,34L28,33L28,29L31,27Z","malta":"M90,64L93,70L94,76L92,81L90,79L86,83L85,85L85,89L81,87L80,87L73,86L61,82L51,77L47,71L46,70L43,68L43,66L43,58L41,48L41,43L38,41L41,38L44,36L47,35L50,34L50,37L49,37L47,38L44,41L62,42L66,44L73,51L80,53L82,55L82,58L82,61L83,61ZM23,11L29,13L36,18L41,23L38,25L34,25L27,28L24,29L19,29L15,27L10,25L7,23L8,20L7,17L6,14L9,13Z","mauritius":"M88,46L87,50L87,54L85,59L84,62L86,64L82,66L77,69L75,73L76,75L76,77L77,78L77,79L77,80L76,81L75,81L74,81L72,85L71,87L68,88L56,92L43,94L38,94L31,91L27,91L24,92L15,84L13,82L12,80L14,79L18,80L20,79L22,77L22,72L22,71L20,70L22,66L22,57L23,52L24,49L27,42L28,41L29,40L32,37L34,37L37,36L38,35L41,32L41,29L41,26L44,22L46,16L46,15L48,13L51,10L52,10L55,10L55,9L56,8L57,7L59,6L61,7L68,8L70,10L71,11L70,14L70,16L71,17L72,20L74,22L75,24L75,25L76,25L77,25L78,25L80,27L80,28L80,33L81,35L82,36L84,40L87,44Z","moldova":"M15,13L16,11L20,9L21,9L23,9L27,9L29,7L31,8L32,7L34,6L34,6L34,6L37,7L39,8L40,9L42,10L43,11L44,11L44,13L46,13L48,13L49,14L49,15L49,16L50,15L51,16L51,17L52,18L53,16L54,16L58,17L60,20L61,22L62,22L63,22L64,21L65,21L66,24L67,27L67,28L66,30L65,33L65,34L65,35L66,36L66,37L69,39L70,40L71,41L73,41L73,42L73,42L73,44L73,46L73,47L74,48L74,50L74,51L74,51L77,53L80,55L81,56L81,58L81,60L81,63L85,66L84,67L84,68L80,68L79,68L77,66L76,66L76,66L75,67L73,67L72,66L71,65L71,65L70,66L69,66L68,65L67,67L67,68L66,68L66,64L66,63L65,63L63,64L62,65L61,66L61,68L61,70L63,73L62,75L61,77L59,79L57,80L57,83L56,84L54,86L52,88L53,89L53,91L53,91L52,92L52,92L49,93L48,93L47,94L46,92L45,91L44,90L44,89L45,89L46,88L46,87L45,84L45,83L45,82L45,79L45,74L47,68L47,65L47,64L47,60L47,58L46,56L44,50L42,48L40,46L39,45L38,43L37,41L35,40L33,36L32,34L32,33L29,31L28,29L28,27L27,25L26,21L24,19L23,17L22,16L21,14L18,13L17,12Z","montenegro":"M42,7L42,7L42,9L43,11L46,13L51,17L56,24L59,26L61,26L65,29L68,30L71,31L80,36L84,38L87,41L87,43L87,44L82,45L81,48L78,47L76,47L75,49L76,51L77,54L76,58L76,59L75,59L71,61L68,62L65,62L64,61L63,60L63,55L63,54L62,53L60,54L58,58L56,62L53,66L50,69L48,74L46,78L48,80L49,84L48,86L49,87L48,91L48,94L42,90L39,84L31,74L21,68L20,66L21,65L21,64L19,64L18,65L16,65L15,62L13,60L13,58L14,58L15,57L17,55L17,54L17,52L14,47L14,43L13,36L14,35L15,34L20,33L20,28L20,27L22,25L22,23L25,20L29,16L31,16L32,17L34,20L36,19L36,16L34,11L33,8L33,7L34,6L36,7L38,7L39,7L41,6Z","vanuatu":"M70,92L71,92L71,92L71,92L71,92L70,93L70,94L70,94L70,94L70,94L69,94L69,94L68,93L68,93L68,93L68,93L68,93L68,93L68,92L68,92L68,92L68,92L67,91L67,91L67,91L67,91L67,90L67,90L67,90L67,90L67,90L67,89L67,89L68,89L68,89L68,89L69,89L69,89L69,89L69,89L69,90L69,90L69,91L69,91L69,91L70,91ZM69,83L69,84L68,84L68,84L68,84L68,84L66,83L66,83L66,83L66,83L65,83L65,83L65,83L65,83L65,83L64,82L64,82L64,81L64,81L64,81L64,81L64,81L64,81L64,79L64,79L64,79L65,79L65,78L66,78L66,79L66,79L66,79L66,80L66,80L67,80L67,80L67,80L67,80L67,80L67,80L67,80L67,80L68,80L68,80L68,81L68,81L68,81L67,81L67,81L67,82L67,82L68,82L68,82L68,82L69,82L69,83ZM58,65L58,65L58,65L58,65L58,64L58,65L58,66L58,66L57,66L57,66L57,66L57,66L57,66L57,66L57,67L57,66L57,66L56,66L56,66L55,67L55,67L55,66L55,66L55,66L55,66L55,66L55,66L55,66L55,66L55,66L55,66L55,66L54,66L54,66L54,66L54,66L54,66L54,66L54,66L54,66L53,66L53,66L54,66L54,66L54,65L54,65L54,65L54,65L54,65L54,65L54,65L54,65L54,65L53,65L53,65L53,65L53,65L53,65L53,65L52,65L52,65L52,65L52,65L52,65L52,65L52,64L53,64L53,64L53,63L54,63L54,62L54,62L54,62L55,62L55,63L55,62L56,62L56,62L56,62L56,63L56,63L56,63L57,63L57,63L57,63L57,63L57,64L57,64L57,64L57,64L58,65ZM53,52L52,51L52,51L52,51L52,51L52,50L52,50L52,50L52,50L52,50L52,49L52,49L52,49L52,49L52,49L52,48L52,48L52,48L52,48L52,48L52,48L52,48L52,48L52,48L52,48L53,48L53,48L53,48L53,49L53,49L53,49L53,49L53,50L53,50L53,50L54,50L54,50L54,50L54,50L54,50L54,50L54,50L54,50L55,50L55,50L55,51L55,51L55,51L55,51L56,51L56,51L57,51L56,51L56,52L57,52L57,52L56,52L56,52L56,52L55,51L55,51L55,51L55,51L54,51L54,52L53,52ZM52,45L52,45L52,45L52,45L52,45L51,45L51,45L51,45L51,45L51,44L50,44L50,44L50,44L50,44L49,44L49,44L49,44L49,43L49,43L49,43L49,43L49,43L50,43L50,42L50,42L51,42L51,42L51,42L52,42L52,41L52,41L52,41L52,41L53,41L53,42L53,42L53,43L53,43L54,44L54,44L54,44L54,44L54,45ZM47,46L47,46L47,46L48,46L48,46L47,47L47,47L47,47L47,47L47,47L47,47L47,47L47,47L47,48L46,48L46,48L46,47L46,47L46,47L46,47L45,47L45,47L45,47L45,47L45,47L45,47L44,47L44,47L44,47L44,47L44,47L44,47L44,47L44,48L44,48L44,48L43,48L43,48L43,48L43,48L43,48L43,48L43,48L43,48L42,48L42,48L42,47L42,47L42,47L42,47L42,47L42,47L42,47L42,47L42,47L42,47L42,46L41,46L41,46L41,46L41,45L41,45L41,45L41,45L41,45L41,45L41,45L41,44L41,44L41,43L41,43L41,43L41,42L41,42L41,42L41,42L41,42L40,41L40,41L40,41L40,41L40,42L39,42L39,42L38,42L38,42L38,42L38,41L38,41L38,41L38,41L38,41L38,41L38,41L38,40L38,39L38,38L38,38L38,38L38,38L38,38L38,38L39,38L40,38L40,39L41,40L41,40L41,40L41,41L41,41L41,41L41,41L42,41L42,41L42,41L42,42L42,42L42,41L42,41L42,41L42,41L42,41L43,42L43,42L43,42L43,42L43,42L43,42L43,42L43,42L43,42L43,42L43,42L43,42L43,42L43,42L44,43L44,43L44,43L44,43L45,43L45,43L45,44L45,43L45,43L45,43L45,44L45,44L46,44L46,45L47,45L47,45L47,46L47,46L47,46L47,47L47,46L47,46L47,46ZM39,36L38,36L38,36L38,35L38,35L37,35L37,35L37,35L37,34L37,34L37,34L38,34L39,34L39,35L39,35L39,35L39,36ZM52,32L53,33L53,33L53,33L53,33L53,34L53,34L53,35L53,35L53,35L53,36L53,37L53,37L54,37L54,38L54,38L54,39L53,39L53,39L53,39L53,39L52,39L52,39L52,38L52,37L52,36L52,35L52,35L52,34L52,33L52,32L52,32L52,32ZM49,31L49,31L49,31L48,32L48,32L46,32L46,32L45,32L45,31L45,31L47,30L47,29L48,29L48,29L49,29L50,29L50,29L50,29L49,30L49,30L49,30ZM51,25L51,24L51,24L51,24L51,24L51,24L51,24L51,24L51,24L52,24L52,24L52,24L52,24L52,25L52,26L52,26L52,26L52,26L52,27L52,27L52,27L52,28L52,28L53,28L52,29L53,29L53,29L52,30L52,30L52,31L52,31L52,31L52,31L52,30L52,30L52,29L52,29L52,27L52,27ZM38,33L37,33L37,33L37,34L37,34L37,34L36,34L36,33L36,33L36,33L35,33L34,33L34,34L34,34L34,34L34,34L34,34L33,34L33,34L33,34L33,35L33,35L32,34L32,34L32,34L32,33L32,33L32,33L32,33L31,32L31,32L31,32L31,31L31,31L30,31L30,31L30,31L30,30L30,30L30,30L31,29L31,29L31,28L31,28L30,27L30,27L30,26L30,26L30,26L30,25L30,25L30,25L30,25L30,24L30,24L29,24L29,24L29,22L29,22L29,22L29,22L29,21L29,21L29,20L29,20L29,20L30,20L30,19L30,19L30,20L30,20L30,20L30,20L31,20L31,20L31,21L31,21L31,21L31,21L31,21L31,22L31,22L32,22L32,22L32,23L32,23L32,24L32,25L32,25L33,25L33,25L33,25L33,27L33,27L33,27L34,27L34,27L35,27L35,27L35,27L35,27L35,27L35,26L35,26L35,25L35,24L35,24L35,24L36,24L36,24L37,24L37,24L37,24L36,24L36,24L36,25L36,25L36,25L36,25L37,25L37,26L37,27L37,27L37,27L37,27L38,27L38,27L38,28L38,28L38,28L38,29L38,29L38,29L38,29L38,29L38,29L38,29L38,30L38,30L38,30L38,30L38,30L38,30L38,31L39,32L39,32L39,32L39,32L39,32L39,32L39,33L39,33L39,32L39,32L38,32L38,33ZM43,12L43,12L44,13L44,13L44,13L44,14L44,14L44,14L44,15L43,15L43,15L43,15L42,15L42,15L42,15L42,15L41,15L41,15L41,15L41,14L41,14L41,13L41,13L42,13L42,13L42,13L42,13L42,13L42,13L43,13L43,12ZM42,9L42,9L42,9L42,8L42,8L41,8L41,7L41,7L41,7L41,6L42,6L42,6L43,6L43,6L43,6L43,7L44,7L43,8L43,8L43,8L44,8L44,8L44,8L44,8L44,8L44,8L44,8L44,8L44,8L44,8L44,8L43,8L43,9L43,9L43,9L43,9L43,9L43,9L43,9L43,9L43,9L42,9Z","timor leste":"M17,57L17,58L17,60L17,60L17,61L17,61L17,61L16,62L15,62L15,62L15,62L15,62L14,63L14,64L14,64L14,64L14,64L14,65L14,65L14,65L14,66L14,66L13,66L13,66L12,66L12,66L12,66L12,66L12,66L12,65L12,65L12,64L12,64L11,64L11,63L11,63L10,63L10,63L10,63L9,63L9,64L8,64L8,64L7,63L6,62L6,62L9,61L9,61L9,61L10,60L10,59L11,59L13,59L16,58L16,58L16,58L17,58ZM30,52L31,51L31,50L33,48L33,48L33,48L34,47L35,47L35,47L35,44L35,43L35,43L36,43L36,42L38,42L38,42L38,42L39,42L40,42L40,41L42,41L43,41L44,41L45,41L47,40L47,40L48,40L48,40L49,40L49,40L50,40L52,40L55,39L56,38L59,39L60,40L61,40L61,39L62,39L63,39L63,39L64,39L65,39L66,39L67,38L68,37L69,37L69,37L70,37L70,37L70,37L71,37L72,38L72,38L72,38L74,39L75,38L77,37L77,37L78,37L78,37L78,37L79,37L79,37L80,37L81,36L84,34L85,34L85,34L86,34L87,35L88,35L89,35L89,35L90,35L91,34L91,34L91,34L91,35L91,35L91,35L92,35L93,36L94,36L94,37L94,37L92,39L91,40L88,42L86,43L86,44L86,44L84,44L82,45L81,46L77,46L77,46L77,46L76,47L75,47L75,47L75,47L74,47L73,49L72,50L71,51L70,51L63,52L62,53L62,53L60,54L57,56L57,56L55,56L55,56L54,56L54,57L54,57L53,57L52,57L50,58L50,58L48,58L48,58L47,58L47,58L45,59L42,60L41,61L40,62L39,62L39,63L38,63L38,64L38,64L37,64L36,64L36,64L35,65L35,65L34,66L33,64L33,64L33,63L33,63L33,62L33,62L32,62L32,61L31,61L31,61L31,60L31,59L31,58L31,58L32,58L33,58L33,58L33,58L33,58L34,58L34,58L34,58L34,58L35,58L35,58L36,58L36,58L36,57L36,57L36,57L36,57L36,56L36,55L36,54L36,54L36,53L35,53L35,53L35,52L34,52L34,52L34,52L34,52L34,53L34,53L33,54L32,54L31,55L31,55L31,55L30,55L30,54L30,54L30,54L30,53L30,52Z","rwanda":"M37,26L39,26L48,24L49,25L51,29L51,30L53,30L55,29L60,25L62,23L65,20L68,17L70,14L72,12L74,12L76,12L78,12L77,13L76,15L78,18L83,25L87,26L89,29L91,34L92,39L91,46L91,51L94,55L94,59L93,64L92,68L91,69L89,69L87,69L84,69L82,70L80,70L79,70L77,69L74,66L68,68L66,68L64,69L62,71L61,71L60,71L55,68L53,68L52,77L51,82L50,84L46,86L43,87L41,87L33,88L29,88L27,87L25,82L21,80L17,79L15,79L14,82L13,84L9,83L8,80L8,77L6,72L7,70L9,69L12,66L17,63L18,61L19,59L18,52L18,47L19,45L21,41L24,36L28,32L30,31L33,30L36,27Z","singapore":"M84,42L90,43L93,44L94,46L91,50L87,55L82,59L77,61L70,61L66,63L57,69L57,70L56,71L54,72L51,72L45,72L43,71L41,70L39,67L34,64L28,63L23,62L12,63L8,61L6,58L7,54L15,44L16,40L16,37L19,34L23,32L25,32L30,33L36,32L43,29L46,28L52,28L58,30L77,39Z","eswatini":"M75,18L76,19L78,20L81,21L80,23L81,25L81,27L82,29L81,30L80,35L79,36L80,42L80,44L83,48L83,53L83,67L82,67L81,66L80,66L77,66L77,67L76,72L75,77L75,82L75,85L75,87L75,91L75,91L75,92L76,93L76,93L76,94L71,94L67,94L59,94L54,94L50,93L45,91L41,90L40,89L35,88L35,87L34,87L31,83L26,78L25,76L25,75L25,73L26,71L25,70L25,69L23,68L23,67L22,64L22,64L21,64L20,65L19,65L18,66L18,66L17,64L17,60L17,53L17,47L18,43L22,37L26,32L29,26L32,20L33,17L34,16L38,12L43,7L44,6L46,6L48,6L49,6L54,10L59,13L64,16L65,17L69,20L71,20L72,20Z","togo":"M51,8L51,10L50,12L49,13L49,19L49,19L49,19L52,21L56,24L58,26L59,26L59,30L59,33L59,35L59,37L60,38L63,41L63,42L63,47L63,51L64,56L64,60L64,65L64,72L64,78L62,78L63,80L63,82L63,83L63,84L63,85L64,85L66,88L66,90L63,91L63,92L58,93L56,94L56,93L55,93L54,93L54,92L53,91L52,90L51,90L50,89L48,88L48,87L48,86L48,85L47,85L46,83L45,82L44,81L45,80L44,79L45,78L45,78L46,78L46,76L46,74L46,72L46,71L45,71L44,71L44,69L44,69L46,65L46,58L46,57L47,56L47,55L47,54L46,52L44,51L43,49L42,48L42,47L43,46L44,46L44,45L43,44L43,41L44,39L45,37L45,36L43,35L42,35L42,35L40,36L40,36L40,35L39,35L40,35L40,34L40,33L41,33L41,33L40,32L40,32L40,31L40,31L41,31L41,31L41,29L41,28L41,27L42,21L42,21L42,21L41,20L39,19L38,18L37,16L36,16L34,15L34,14L34,13L34,12L35,10L36,8L35,7L34,6L38,7L44,8L44,8L44,9L45,9L47,8Z","united arab emirates":"M92,24L94,26L94,37L94,37L93,38L93,38L92,40L91,40L90,41L89,42L88,42L87,41L86,40L87,40L87,40L87,39L87,38L86,38L85,38L85,38L84,39L83,40L83,41L83,43L83,44L83,46L83,47L83,49L83,49L83,50L82,52L83,53L86,53L86,54L87,55L87,56L85,56L83,57L81,57L79,57L77,58L78,59L78,59L78,61L78,63L77,64L76,67L75,69L74,73L72,76L72,79L72,80L72,83L71,84L71,85L69,84L69,84L67,84L65,84L62,83L59,83L55,83L51,82L47,81L43,81L39,80L36,80L32,79L30,79L27,79L26,79L26,79L24,78L23,77L22,76L21,75L20,73L19,72L18,71L17,70L16,68L15,67L14,66L13,64L12,63L11,62L10,60L9,59L8,58L7,56L6,56L6,55L6,52L6,51L7,50L7,51L8,52L9,52L10,52L10,56L11,57L12,57L16,58L18,57L23,55L26,54L33,54L38,55L47,56L48,56L53,54L56,52L58,52L59,50L59,48L60,47L61,46L62,45L62,43L64,41L70,36L74,32L74,31L77,29L78,27L86,21L87,19L88,16L88,16L89,15L90,16L90,18L90,20L90,22L90,23L90,24L91,24L92,24ZM92,32L92,31L92,31L91,31L91,32L91,33L91,33Z","macedonia":"M44,20L46,21L50,20L53,18L54,18L56,17L59,17L61,18L64,17L68,15L69,16L70,17L71,17L77,24L79,27L83,29L87,31L88,32L91,40L92,42L94,43L94,44L94,45L92,50L91,62L91,62L89,62L86,63L85,64L84,70L80,71L76,72L73,72L68,71L66,71L64,71L59,72L57,73L52,80L47,83L45,84L41,82L39,82L36,84L30,84L28,84L24,85L23,84L23,82L21,82L16,82L15,81L13,75L12,74L10,72L7,65L7,62L7,60L6,54L7,53L8,52L8,49L8,45L10,38L10,38L10,38L14,39L15,38L16,36L16,31L17,29L27,24L30,24L32,26L34,27L35,27L35,26L36,23L38,22Z","samoa":"M44,39L44,40L44,40L44,42L45,43L45,44L46,45L45,46L45,47L44,48L43,49L43,51L43,52L43,53L43,53L41,53L41,53L40,53L39,52L38,51L38,51L36,51L33,52L23,53L22,53L22,52L21,51L20,51L19,50L19,50L19,49L19,48L19,47L18,46L17,46L16,45L16,45L14,43L14,42L12,41L11,40L10,40L10,39L10,38L10,38L9,38L8,38L8,38L7,37L6,35L6,34L7,33L9,33L12,34L14,34L15,34L17,33L18,33L19,33L20,33L22,32L23,32L28,32L29,31L32,30L33,30L35,30L36,30L38,31L39,32L43,37L43,37L43,38L43,38L43,38L44,38ZM86,63L89,63L92,64L94,67L93,69L94,69L94,70L92,70L88,69L85,70L84,70L82,69L81,69L80,69L78,69L77,69L74,70L73,70L73,70L73,69L72,69L72,68L71,68L70,68L69,67L68,67L67,66L64,67L63,67L62,66L61,66L60,64L59,63L58,63L58,63L57,61L56,61L55,61L53,60L53,59L54,57L54,56L60,54L65,53L68,53L71,54L80,58L83,58L84,59L86,59L86,61L86,61L86,62L86,62Z","albania":"M32,29L32,28L32,25L32,25L32,23L32,21L31,20L32,18L33,15L35,13L36,11L38,8L39,7L40,6L41,6L41,7L41,10L41,11L42,11L43,11L45,10L48,9L48,9L49,10L51,13L52,15L54,16L56,17L57,19L58,20L59,25L59,28L59,29L59,29L58,34L58,36L58,38L57,39L57,40L57,43L57,45L57,47L59,51L60,52L61,53L62,57L63,58L66,57L67,58L68,59L68,59L68,61L68,63L69,65L69,66L69,68L68,70L66,70L64,71L64,73L63,74L62,76L62,77L61,80L61,81L60,82L58,82L57,82L56,83L55,83L54,84L53,85L53,85L54,87L55,89L55,90L55,90L53,90L53,90L53,92L53,93L52,93L51,94L49,94L48,93L47,92L47,92L46,90L46,88L43,83L35,78L33,76L32,74L32,72L32,72L33,73L34,73L35,72L34,70L32,66L32,65L33,61L35,57L35,52L35,48L34,45L34,42L35,38L37,37L37,36L37,32L35,30Z","armenia":"M43,64L42,63L37,57L33,53L30,52L27,52L22,53L20,53L16,51L13,49L13,48L14,47L13,45L11,40L11,39L11,37L10,36L13,32L14,30L14,27L13,24L12,19L10,18L8,17L7,14L6,13L8,12L12,12L16,12L19,11L24,10L26,9L28,9L35,10L37,9L45,9L45,9L44,8L44,7L49,7L50,6L50,8L52,10L54,10L55,11L55,12L52,13L51,14L52,14L53,14L57,17L60,17L61,17L62,19L64,21L66,22L66,23L66,24L61,28L60,29L60,30L62,34L66,38L70,41L76,45L77,47L76,50L75,51L74,52L74,53L67,53L66,53L66,54L66,54L68,55L72,58L74,60L76,61L78,64L80,65L83,68L86,67L91,69L91,71L91,72L88,74L88,74L88,75L88,76L90,77L92,79L94,81L93,82L91,82L89,82L89,82L89,83L91,85L91,87L91,89L91,93L86,92L82,94L81,94L80,91L79,89L76,83L77,81L75,79L72,77L71,76L71,74L72,72L71,70L71,69L69,69L67,70L62,72L59,70L58,69L57,68L54,69L54,68L54,66L53,64L52,63L51,62L46,64ZM50,16L50,15L50,14L49,14L49,14L48,15L49,16L50,16Z","barbados":"M83,62L82,72L75,79L69,83L65,86L59,92L57,92L55,92L54,93L52,94L48,89L43,86L37,84L33,84L31,84L26,81L23,75L19,62L17,21L18,17L20,13L24,8L30,6L35,9L38,15L40,18L42,23L47,35L52,40L57,44L64,50L68,53L75,55L80,57Z","belgium":"M45,18L47,19L48,19L49,19L49,17L50,15L51,15L52,16L53,17L54,17L57,14L58,15L58,16L59,16L59,17L59,18L61,17L63,16L63,15L64,16L64,17L65,20L68,22L70,23L73,22L74,22L74,22L75,24L77,25L80,26L81,27L82,28L82,29L80,33L80,34L80,34L80,35L78,37L77,38L78,39L79,40L80,41L81,41L83,41L85,41L86,42L88,44L89,45L91,47L90,49L90,50L90,50L92,51L94,52L94,54L94,57L90,60L88,63L88,64L88,64L88,63L87,63L85,62L83,65L81,68L81,70L80,71L80,73L80,73L79,74L79,75L81,77L81,78L83,81L82,82L82,83L81,84L81,85L79,85L77,85L75,86L74,86L73,84L71,82L70,81L69,80L68,79L66,78L64,77L63,76L61,76L60,76L59,74L59,71L58,70L60,63L59,63L58,63L56,65L55,67L55,68L52,70L48,70L44,70L43,69L43,69L43,68L43,67L44,66L44,65L43,64L43,63L43,62L44,60L44,60L41,57L39,56L37,56L35,56L34,56L33,57L33,57L32,57L31,52L31,51L28,50L24,50L23,49L23,47L22,45L21,42L20,41L19,40L17,41L15,42L14,43L13,43L11,41L9,39L8,37L7,35L8,34L7,33L6,30L6,29L16,23L22,19L25,18L26,22L26,23L27,23L28,23L29,23L30,22L32,22L34,23L35,24L36,25L38,25L41,23L44,21L45,20Z","belize":"M34,29L34,26L35,23L37,22L41,24L42,25L44,25L45,24L47,20L52,13L54,7L56,6L59,6L62,6L60,10L62,11L63,10L67,11L69,15L68,18L65,28L64,31L63,36L65,39L63,43L62,46L62,50L63,58L61,69L58,74L56,76L53,80L49,82L43,90L42,92L42,94L41,94L35,94L31,94L31,94L32,85L32,72L32,63L33,54L33,47L33,37Z","brunei":"M80,26L80,27L81,28L82,28L82,29L84,31L88,43L89,45L88,46L88,49L88,51L88,54L89,57L91,59L93,61L94,62L94,63L93,65L92,64L90,64L89,63L88,63L87,63L87,63L85,62L85,61L83,62L82,61L78,60L77,59L77,59L76,52L75,50L73,45L72,42L72,37L73,32L74,33L75,32L76,31L78,30L79,30L79,29L79,28L78,27L78,26L79,26L79,26ZM70,27L68,29L68,30L68,31L67,32L66,32L65,32L64,32L63,32L61,33L60,33L58,35L57,36L55,37L54,37L54,39L54,40L56,42L56,43L56,45L57,53L57,55L58,57L59,57L60,57L61,57L61,59L60,62L60,63L59,64L57,65L57,66L57,66L57,68L59,67L59,68L58,69L57,71L57,73L56,75L56,76L50,82L47,84L44,83L43,83L43,81L43,81L42,80L41,79L37,75L36,74L35,73L34,69L33,68L32,68L29,68L26,68L24,68L24,67L24,66L24,66L25,65L25,64L25,61L24,60L24,58L23,56L23,56L22,55L22,55L22,54L22,54L21,53L20,53L20,53L20,52L19,51L17,51L15,49L14,48L10,48L6,46L22,46L27,45L32,43L38,41L40,40L42,38L43,37L45,34L53,28L55,27L66,20L74,16L76,16L77,17L77,18L76,18L74,19L74,20L73,23L73,23L72,24L70,26Z"};
let _shapeIdx = null;
function shapeFeature(name) {
  if (!window.d3 || !window.topojson || !window.WORLD_TOPO) return null;
  if (!_shapeIdx) {
    _shapeIdx = new Map();
    topojson.feature(WORLD_TOPO, WORLD_TOPO.objects.countries).features
      .forEach(f => _shapeIdx.set(mapCanonical(f.properties.n), f));
  }
  return _shapeIdx.get(mapCanonical(name)) || null;
}
function countryShapeSVG(name, size = 64) {
  const hi = SHAPE_HI[mapCanonical(name)];
  if (hi) return `<svg class="country-shape" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${hi}" fill="currentColor"/></svg>`;
  const f = shapeFeature(name);
  if (!f) return '';
  let g = f.geometry;
  if (g.type === 'MultiPolygon') {
    const polys = g.coordinates.map(c => ({ type: 'Polygon', coordinates: c }));
    const areas = polys.map(p => d3.geoArea(p));
    const max = Math.max(...areas);
    const only = SHAPE_MAIN_ONLY.has(mapCanonical(name));
    const keep = polys.filter((p, i) => only ? areas[i] === max : areas[i] >= max * 0.04);
    g = keep.length === 1 ? keep[0] : { type: 'MultiPolygon', coordinates: keep.map(p => p.coordinates) };
  }
  // centre on the country's own longitude so shapes that cross the date line (Russia, Fiji) stay in one piece
  const bb = d3.geoBounds(g), w = bb[0][0], e = bb[1][0];
  const lon = w <= e ? (w + e) / 2 : ((w + e + 360) / 2 + 180) % 360 - 180;
  const pad = 4;
  const proj = d3.geoMercator().rotate([-lon, 0]).fitExtent([[pad, pad], [size - pad, size - pad]], g);
  const gp = d3.geoPath(proj), b = gp.bounds(g);
  let d = gp(g);
  if (!d || /NaN/.test(d) || !(b[1][0] - b[0][0] > 2) || d3.geoArea(g) < 1e-9) {            // micro-states (e.g. Macao) are a single point → show a dot
    d = `M${size / 2 - 7},${size / 2}a7,7 0 1,0 14,0a7,7 0 1,0 -14,0`;
  }
  return `<svg class="country-shape" viewBox="0 0 ${size} ${size}" aria-hidden="true" focusable="false"><path d="${d}" fill="currentColor"/></svg>`;
}

let _mapScale = null;
function mapFill(row) {
  if (mapMode === 'income') return getIncomeColor(row.income, row.index_score);
  if (!_mapScale && window.d3) {
    _mapScale = d3.scaleLinear().domain(SCORE_RAMP.map(s => s[0])).range(SCORE_RAMP.map(s => s[1])).clamp(true);
  }
  return _mapScale(row.index_score || 0);
}

function mapTipHTML(row, withLink = true) {
  const inc  = (INCOME_COLORS[row.income] || INCOME_COLORS['Low income']).base;
  const rank = mapState.rank.get(row.country);
  const bars = MAP_PILLARS.map(([label, key]) => {
    const v = row[key];
    return `<div class="mt-bar"><span>${label}</span><i><b style="width:${Math.max(0, Math.min(100, +v || 0))}%;background:${inc}"></b></i><em>${v ?? '—'}</em></div>`;
  }).join('');
  return `
    <div class="mt-head"><div class="mt-name">${mapEsc(row.country)}</div>
      <span class="mt-inc" style="background:${inc}">${mapEsc(row.income || '—')}</span></div>
    <div class="mt-region">${mapEsc(row.region || '')}</div>
    <div class="mt-score" style="color:${inc}"><b>${row.index_score}</b><span>/100</span>
      <em>${rank ? `Rank #${rank} of ${mapState.total}` : ''}</em></div>
    <div class="mt-bars">${bars}</div>
    ${withLink ? `<button type="button" class="mt-link" data-country="${mapEsc(row.country)}">View full profile →</button>` : ''}`;
}
const mapTipSimple = name => `<div class="mt-head"><div class="mt-name">${mapEsc(name)}</div></div><div class="mt-region">Not in the current selection</div>`;

function renderMapLegend() {
  const el = document.getElementById('map-legend');
  if (!el) return;
  const nodata = `<span class="ml-item"><i class="ml-chip" style="background:${MAP_NO_DATA}"></i>No data / filtered out</span>`;
  if (mapMode === 'score') {
    const stops = SCORE_RAMP.map(([v, c]) => `${c} ${(v - 20) / 80 * 100}%`).join(',');
    el.innerHTML = `<span class="ml-title">Index score</span>
      <span class="ml-scale"><i class="ml-bar" style="background:linear-gradient(90deg,${stops})"></i>
      <span class="ml-ticks"><em>20</em><em>40</em><em>60</em><em>80</em><em>100</em></span></span>${nodata}`;
  } else {
    el.innerHTML = `<span class="ml-title">Income type</span>` +
      Object.entries(INCOME_COLORS).map(([name, c]) =>
        `<span class="ml-item"><i class="ml-chip" style="background:${c.base}"></i>${name.replace(' income', '')}</span>`).join('') +
      `<span class="ml-item" style="color:var(--text-light)">Darker = higher score</span>${nodata}`;
  }
}

function setMapMode(mode) {
  mapMode = mode;
  document.querySelectorAll('.map-mode-btn').forEach(b => {
    const on = b.dataset.mode === mode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on);
  });
  if (GEI) renderMap(getFiltered());
}

function openCountryProfile(name) {
  const sel = document.getElementById('detail-country');
  if (!sel) return;
  sel.value = name;
  showPage('country-detail');
  showCountryDetail();
}

function initMap() {
  const host = document.getElementById('world-map');
  if (!host) return null;
  if (!window.d3 || !window.topojson || !window.WORLD_TOPO) {
    host.innerHTML = '<div class="map-fallback">The map could not be loaded.</div>';
    return null;
  }
  const features = topojson.feature(WORLD_TOPO, WORLD_TOPO.objects.countries).features
    .filter(f => f.properties.n !== 'Antarctica');
  const fc = { type: 'FeatureCollection', features };

  const projection = d3.geoNaturalEarth1().fitWidth(MAP_W - 20, fc);
  const t0 = projection.translate();
  projection.translate([t0[0] + 10, t0[1] + 8]);
  const path = d3.geoPath(projection);
  const H = Math.ceil(path.bounds(fc)[1][1]) + 8;

  const svg = d3.select(host).append('svg').attr('class', 'map-svg')
    .attr('viewBox', `0 0 ${MAP_W} ${H}`).attr('preserveAspectRatio', 'xMidYMid meet').attr('role', 'img')
    .attr('aria-label', 'World map coloured by Global Entrepreneurship Index score');
  svg.append('rect').attr('width', MAP_W).attr('height', H).attr('fill', 'transparent');
  const gZoom = svg.append('g').attr('class', 'map-zoom');
  gZoom.append('path').attr('class', 'map-graticule')
    .attr('d', path(d3.geoGraticule().extent([[-180, -58], [180, 84]]).step([20, 20])()));

  features.forEach(f => {
    f._key  = mapCanonical(f.properties.n);
    f._tiny = path.area(f) < MAP_TINY;
    f._xy   = path.centroid(f);
    f._row  = null;
  });
  const paths = gZoom.append('g').attr('class', 'map-countries')
    .selectAll('path').data(features).join('path').attr('class', 'map-country').attr('d', path);
  const gDots = gZoom.append('g').attr('class', 'map-dots');

  // floating card + zoom buttons
  const tip = document.createElement('div');
  tip.className = 'map-tip';
  host.appendChild(tip);
  const ctl = document.createElement('div');
  ctl.className = 'map-zoom-ctl';
  ctl.innerHTML =
    '<button type="button" data-z="in" aria-label="Zoom in">+</button>' +
    '<button type="button" data-z="out" aria-label="Zoom out">−</button>' +
    '<button type="button" data-z="reset" aria-label="Reset view"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"/></svg></button>';
  host.appendChild(ctl);

  const S = { host, svg, gZoom, paths, gDots, features, projection, path, tip,
              k: 1, sel: null, rank: new Map(), total: 0, warned: false };

  // ── zoom / pan ──
  // The map box has a fixed (tall) height, so the world is first zoomed to FILL it (k0).
  // One finger / mouse drags the map, two fingers pinch, Ctrl/⌘ + wheel zooms.
  const zoom = d3.zoom().scaleExtent([1, 8])
    .extent([[0, 0], [MAP_W, H]]).translateExtent([[0, 0], [MAP_W, H]])
    .filter(ev => {
      if (ev.type === 'wheel') return ev.ctrlKey || ev.metaKey;
      return !ev.button;
    })
    .on('start', () => mapUnpin())
    .on('zoom', ev => {
      S.k = ev.transform.k;
      gZoom.attr('transform', ev.transform);
      gDots.selectAll('circle').attr('r', 3.6 / S.k);
    });
  svg.call(zoom).style('touch-action', 'none');
  S.zoom = zoom;
  S.T0 = d3.zoomIdentity;
  const layout = () => {
    // PC / laptop: size the box to the world's own shape (420–500px) so nothing is cut off on
    // narrower screens. Wide monitors still get the full 500px. Phones keep the CSS height.
    if (!isCompactMap() && host.clientWidth) {
      host.style.height = Math.round(host.clientWidth * H / MAP_W) + 'px';
    } else {
      host.style.height = '';
    }
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const s  = Math.min(w / MAP_W, h / H);          // px per drawing unit
    const vw = w / s, vh = h / s;                    // visible drawing units
    const fillK = Math.max(vw / MAP_W, vh / H);      // zoom that fills the box
    // PC: if filling would crop the sides (narrow laptop), show the whole world instead
    const k0 = (!isCompactMap() && vw / MAP_W <= 1.0001) ? 1 : fillK;
    const cx = MAP_W / 2, cy = H / 2;
    zoom.scaleExtent([k0, k0 * 8])
        .extent([[cx - vw / 2, cy - vh / 2], [cx + vw / 2, cy + vh / 2]]);
    // desktop: whole world centred · phone: the box only shows ~40% of the world, so open on Asia (not Africa)
    const focusX = isCompactMap() ? projection([105, 20])[0] : cx;
    S.T0 = d3.zoomIdentity.translate(cx - k0 * focusX, cy * (1 - k0)).scale(k0);
    svg.call(zoom.transform, S.T0);
  };
  if (window.ResizeObserver) {
    let lastW = 0;
    new ResizeObserver(() => { if (host.clientWidth !== lastW) { lastW = host.clientWidth; layout(); } }).observe(host);
  }
  layout();
  ctl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const tr = svg.transition().duration(260);
    if (b.dataset.z === 'in')  tr.call(zoom.scaleBy, 1.7);
    if (b.dataset.z === 'out') tr.call(zoom.scaleBy, 1 / 1.7);
    if (b.dataset.z === 'reset') tr.call(zoom.transform, S.T0);
  });

  // ── hover / click ──
  const place = ev => {
    const r = host.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = ev.clientX - r.left + 16, y = ev.clientY - r.top + 16;
    if (x + w > r.width - 6)  x = ev.clientX - r.left - w - 16;
    if (y + h > r.height - 6) y = r.height - h - 6;
    tip.style.transform = `translate(${Math.max(6, x)}px, ${Math.max(6, y)}px)`;
  };
  const over = (ev, row, name) => {
    if (isCompactMap() || S.sel) return;
    tip.innerHTML = row ? mapTipHTML(row, false) : mapTipSimple(name);
    tip.classList.add('show'); place(ev);
  };
  const move  = ev => { if (!S.sel && !isCompactMap() && tip.classList.contains('show')) place(ev); };
  const leave = () => { if (!S.sel) tip.classList.remove('show'); };
  const click = (ev, row) => {
    ev.stopPropagation();
    if (!row) { mapUnpin(); return; }
    if (S.sel === row.country) { mapUnpin(); return; }
    S.sel = row.country;
    if (isCompactMap()) {
      mapSetInfo(row);
    } else {
      tip.innerHTML = mapTipHTML(row, true);
      tip.classList.add('show', 'pinned'); place(ev);
    }
    mapMarkSelected();
  };
  S.handlers = { over, move, leave, click };

  paths.on('mouseenter', function (ev, f) { d3.select(this).raise(); over(ev, f._row, f.properties.n); })
       .on('mousemove', move).on('mouseleave', leave)
       .on('click', (ev, f) => click(ev, f._row));
  svg.on('click', ev => { if (!ev.target.closest('.map-country, .map-dot')) mapUnpin(); });
  tip.addEventListener('click', e => { const b = e.target.closest('.mt-link'); if (b) openCountryProfile(b.dataset.country); });
  const info = document.getElementById('map-info');
  if (info) info.addEventListener('click', e => { const b = e.target.closest('.mt-link'); if (b) openCountryProfile(b.dataset.country); });
  return S;
}

function mapMarkSelected() {
  const S = mapState; if (!S) return;
  S.paths.classed('is-pinned', f => !!f._row && f._row.country === S.sel);
  S.gDots.selectAll('circle').classed('is-pinned', d => d.row.country === S.sel);
}
function mapSetInfo(row) {
  const info = document.getElementById('map-info');
  if (info) info.innerHTML = row ? mapTipHTML(row, true) : 'Tap a country to see its score and pillars';
}
function mapUnpin() {
  const S = mapState; if (!S) return;
  S.sel = null;
  S.tip.classList.remove('show', 'pinned');
  mapSetInfo(null);
  mapMarkSelected();
}

function renderMap(data) {
  if (!mapState) mapState = initMap();
  const S = mapState;
  if (!S) return;

  // global rank (within the selected edition) for the card
  const all = [...getEditionCountries()].sort((a, b) => (b.index_score || 0) - (a.index_score || 0));
  S.rank = new Map(all.map((c, i) => [c.country, i + 1]));
  S.total = all.length;

  const byKey = new Map();
  data.forEach(r => { if (r.index_score) byKey.set(mapCanonical(r.country), r); });
  S.features.forEach(f => { f._row = byKey.get(f._key) || null; });

  S.paths.style('fill', f => f._row ? mapFill(f._row) : MAP_NO_DATA)
         .classed('has-data', f => !!f._row);

  // dots: tiny countries (Singapore, Malta…) + any market whose name found no shape
  const dots = [];
  const shaped = new Set(S.features.map(f => f._key));
  S.features.forEach(f => { if (f._row && f._tiny) dots.push({ row: f._row, xy: f._xy }); });
  const missing = [];
  byKey.forEach((row, key) => {
    if (shaped.has(key)) return;
    const c = GEI.coordinates && GEI.coordinates[row.country];
    const xy = c && !isNaN(c[0]) && !isNaN(c[1]) ? S.projection([c[1], c[0]]) : null;
    if (xy) dots.push({ row, xy }); else missing.push(row.country);
  });
  if (missing.length && !S.warned) { console.warn('[map] no shape or coordinates for:', missing.join(', ')); S.warned = true; }

  const { over, move, leave, click } = S.handlers;
  S.gDots.selectAll('circle').data(dots, d => d.row.country).join('circle')
    .attr('class', 'map-dot').attr('cx', d => d.xy[0]).attr('cy', d => d.xy[1]).attr('r', 3.6 / S.k)
    .style('fill', d => mapFill(d.row))
    .on('mouseenter', (ev, d) => over(ev, d.row, d.row.country))
    .on('mousemove', move).on('mouseleave', leave)
    .on('click', (ev, d) => click(ev, d.row));

  if (S.sel && !byKey.has(mapCanonical(S.sel))) mapUnpin(); else mapMarkSelected();
  renderMapLegend();
}

// ─── TOP TABLE ───
function renderTopTable(data) {
  const sorted = [...data].sort((a,b)=>(b.index_score||0)-(a.index_score||0)).slice(0,20);
  const allSorted = [...getEditionCountries()].sort((a,b)=>(b.index_score||0)-(a.index_score||0));
  
  let html = '';
  sorted.forEach((c,i) => {
    const globalRank = allSorted.findIndex(x=>x.country===c.country)+1;
    const bar = `<div class="score-bar"><div class="score-bar-bg"><div class="score-bar-fill" style="width:${c.index_score}%;background:${getColor(c.index_score)}"></div></div><span style="font-size:11px;font-weight:700;color:var(--green-dark)">${c.index_score}</span></div>`;
    html += `<tr><td><div class="rank-badge${globalRank<=3?' top3':''}">${globalRank}</div></td><td><strong>${c.country}</strong></td><td style="min-width:110px">${bar}</td></tr>`;
  });
  
  document.getElementById('top-table-body').innerHTML = html;
}

// ─── REGION CHART ───
function renderRegionChart(data) {
  const regionMap = {};
  data.forEach(c => {
    if (!c.region) return;
    if (!regionMap[c.region]) regionMap[c.region] = { scores:[], incomes:{} };
    regionMap[c.region].scores.push(c.index_score||0);
    if (c.income) regionMap[c.region].incomes[c.income] = (regionMap[c.region].incomes[c.income]||0)+1;
  });
  
  const labels = Object.keys(regionMap);
  const avgs = labels.map(r => Math.round(regionMap[r].scores.reduce((s,v)=>s+v,0)/regionMap[r].scores.length));
  const REGION_COLORS = ['#1a6bb5','#27a891','#c8a800','#c86432','#7b4fbf','#2ecc8a','#e05252'];
  
  const ctx = document.getElementById('regionChart');
  if (charts.region) charts.region.destroy();
  
  charts.region = new Chart(ctx, {
    type:'bar',
    data:{ 
      labels, 
      datasets:[{
        label:'Avg Index Score', 
        data:avgs,
        backgroundColor: labels.map((_,i)=>REGION_COLORS[i%REGION_COLORS.length]+'bb'),
        borderColor: labels.map((_,i)=>REGION_COLORS[i%REGION_COLORS.length]),
        borderWidth:0, 
        borderRadius:0
      }] 
    },
    options:{ 
      plugins:{
        legend:{display:false}
      }, 
      scales:{
        y:{
          beginAtZero:true,
          max:100,
          grid:{color:'rgba(26,107,181,0.07)'},
          ticks:{font:{family:'Poppins',size:9}}
        },
        x:{
          grid:{display:false},
          ticks:{font:{family:'Poppins',size:8}}
        }
      }, 
      responsive:true, 
      maintainAspectRatio:true, 
      aspectRatio:window.innerWidth>768?2:1.3
    },
    plugins: [{
      id: 'customDataLabels',
      afterDraw: function(chart) {
        const ctx = chart.ctx;
        chart.data.datasets[0].data.forEach((value, index) => {
          const meta = chart.getDatasetMeta(0);
          const x = meta.data[index].x;
          const y = meta.data[index].y;
          ctx.save();
          ctx.font = 'bold 9px Poppins';
          ctx.fillStyle = '#1a2540';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(value, x, y - 6);
          ctx.restore();
        });
      }
    }]
  });
}

// ─── INCOME CHART ───
function renderIncomeChart(data) {
  const incMap = {};
  data.forEach(c => { 
    if (!c.income) return; 
    if (!incMap[c.income]) incMap[c.income]=[]; 
    incMap[c.income].push(c.index_score||0); 
  });
  
  const order = ['High income','Upper middle income','Lower middle income','Low income'];
  const labels = order.filter(k=>incMap[k]);
  const avgs = labels.map(k=>Math.round(incMap[k].reduce((s,v)=>s+v,0)/incMap[k].length));
  const incomeColors = labels.map(l => (INCOME_COLORS[l]||INCOME_COLORS['Low income']).base);
  const totalAvg = Math.round(avgs.reduce((s,v)=>s+v,0) / avgs.length);
  
  const ctx = document.getElementById('incomeChart');
  if (charts.income) charts.income.destroy();
  
  charts.income = new Chart(ctx, {
    type:'doughnut',
    data:{ 
      labels, 
      datasets:[{ 
        data: avgs, 
        backgroundColor: incomeColors.map(c=>c+'cc'), 
        borderColor: incomeColors, 
        borderWidth: 0,
        hoverOffset: 8,
      }] 
    },
    options:{ 
      plugins:{ 
        legend:{
          position:'bottom',
          labels:{
            font:{family:'Poppins',size:10},
            padding:10,
            usePointStyle:true
          }
        }
      }, 
      responsive:true, 
      maintainAspectRatio:true, 
      aspectRatio:window.innerWidth>768?2:1.3,
      cutout: '65%'
    },
    plugins: [{
      id: 'centerText',
      beforeDraw: function(chart) {
        const { ctx, chartArea: { width, height } } = chart;
        const centerX = width / 2;
        const centerY = height / 2;
        
        ctx.save();
        
        ctx.font = 'bold 18px Poppins';
        ctx.fillStyle = '#1a2540';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(totalAvg, centerX, centerY - 8);
        
        ctx.font = '9px Poppins';
        ctx.fillStyle = '#6b8aaa';
        ctx.fillText('Avg Score', centerX, centerY + 11);
        ctx.restore();
      }
    }]
  });
}

// ─── PILLAR RADAR ───
function renderPillarRadar(data) {
  if (!data.length) return;
  const avgs = PILLARS.map(p=>Math.round(data.reduce((s,c)=>s+(c[p]||0),0)/data.length));
  
  const ctx = document.getElementById('pillarRadar');
  if (charts.radar) charts.radar.destroy();
  
  charts.radar = new Chart(ctx, {
    type:'radar',
    data:{ 
      labels:PILLAR_LABELS, 
      datasets:[{ 
        label:'Average Score', 
        data:avgs, 
        backgroundColor:'rgba(26,155,95,0.18)', 
        borderColor:'rgba(26,155,95,0.9)', 
        pointBackgroundColor:'rgba(26,155,95,1)', 
        borderWidth:1, 
        pointRadius:2 
      }] 
    },
    options:{ 
      scales:{
        r:{
          min:0,
          max:100,
          ticks:{
            stepSize:20,
            font:{family:'Poppins',size:8},
            callback: function() { return ''; }
          },
          grid:{color:'rgba(26,107,181,0.10)'},
          pointLabels:{font:{family:'Poppins',size:9}}
        }
      }, 
      plugins:{legend:{display:false}}, 
      responsive:true, 
      maintainAspectRatio:true, 
      aspectRatio:window.innerWidth>768?2:1.3
    }
  });
}

// ─── DISTRIBUTION ───
function renderDistribution(data) {
  const bins=[0,10,20,30,40,50,60,70,80,90,100];
  const counts=new Array(10).fill(0);
  data.forEach(c=>{ 
    if(c.index_score){ 
      const b=Math.min(Math.floor(c.index_score/10),9); 
      counts[b]++; 
    } 
  });
  
  const labels=bins.slice(0,-1).map((b,i)=>`${b}-${bins[i+1]}`);
  const ctx=document.getElementById('distributionChart');
  if(charts.dist) charts.dist.destroy();
  
  charts.dist=new Chart(ctx,{
    type:'bar',
    data:{
      labels,
      datasets:[{
        label:'Countries',
        data:counts,
        backgroundColor:'rgba(26,107,181,0.55)',
        borderColor:'rgba(26,107,181,0.8)',
        borderWidth:0,
        borderRadius:0
      }]
    },
    options:{
      plugins:{legend:{display:false}},
      scales:{
        y:{
          beginAtZero:true,
          max: 35,
          grid:{color:'rgba(26,107,181,0.07)'},
          ticks:{font:{family:'Poppins',size:9}}
        },
        x:{
          grid:{display:false},
          ticks:{font:{family:'Poppins',size:8}}
        }
      },
      responsive:true,
      maintainAspectRatio:true, 
      aspectRatio:window.innerWidth>768?2:1.3
    },
    plugins: [{
      id: 'customDataLabels',
      afterDraw: function(chart) {
        const ctx = chart.ctx;
        chart.data.datasets[0].data.forEach((value, index) => {
          if (value > 0) {
            const meta = chart.getDatasetMeta(0);
            const x = meta.data[index].x;
            const y = meta.data[index].y;
            ctx.save();
            ctx.font = 'bold 9px Poppins';
            ctx.fillStyle = '#1a2540';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(value, x, y - 6);
            ctx.restore();
          }
        });
      }
    }]
  });
}

// ─── MAIN TABLE (with global rank) ───
let currentTablePillar = 'index_score';

const PILLAR_META = {
  'index_score':     { label:'Index Score',    key:'index_score' },
  'economic':        { label:'Economic',        key:'economic' },
  'human_capital':   { label:'Human Capital',   key:'human_capital' },
  'connectedness':   { label:'Connected',       key:'connectedness' },
  'governance':      { label:'Governance',      key:'governance' },
  'market_potential':{ label:'Market Potential',key:'market_potential' }
};

function setTablePillar(pillar) {
  currentTablePillar = pillar;
  document.querySelectorAll('.pillar-tab').forEach(b => b.classList.remove('active'));
  const activeTab = document.getElementById('ptab-' + pillar);
  if (activeTab) activeTab.classList.add('active');
  if (GEI) renderMainTable(getFiltered());
}

function renderMainTable(data) {
  const pillar = currentTablePillar || 'index_score';
  const pillarKey = PILLAR_META[pillar]?.key || 'index_score';
  const allSorted = [...getEditionCountries()].sort((a,b)=>(b[pillarKey]||0)-(a[pillarKey]||0));
  const sorted = [...data].sort((a,b)=>(b[pillarKey]||0)-(a[pillarKey]||0));

  const colMap = {'index_score':4,'economic':5,'human_capital':6,'connectedness':7,'governance':8,'market_potential':9};
  
  const bar = (v, isActive) => {
    if (v === null || v === undefined) return '—';
    const fillStyle = isActive ? 'background:var(--grad-main)' : `background:${getColor(v)}`;
    return `<div class="score-bar"><div class="score-bar-bg"><div class="score-bar-fill" style="width:${v}%;${fillStyle}"></div></div><span style="font-size:10px;font-weight:${isActive?'800':'600'};${isActive?'color:var(--green-dark)':''}">${v}</span></div>`;
  };

  let html = '';
  sorted.forEach(c => {
    const globalRank = allSorted.findIndex(x=>x.country===c.country)+1;
    html += `<tr style="${c.country==='Cambodia'?'background:rgba(255, 213, 0, 0.08);':''}">
      <td><div class="rank-badge${globalRank<=3?' top3':''}">${globalRank}</div></td>
      <td><strong style="font-size:11.5px">${c.country}</strong></td>
      <td style="font-size:11px;color:var(--text-light)">${c.region||'—'}</td>
      <td style="font-size:11px">${c.income||'—'}</td>
      <td class="${pillar==='index_score'?'pillar-col-highlight':''}">${bar(c.index_score, pillar==='index_score')}</td>
      <td class="${pillar==='economic'?'pillar-col-highlight':''}">${bar(c.economic, pillar==='economic')}</td>
      <td class="${pillar==='human_capital'?'pillar-col-highlight':''}">${bar(c.human_capital, pillar==='human_capital')}</td>
      <td class="${pillar==='connectedness'?'pillar-col-highlight':''}">${bar(c.connectedness, pillar==='connectedness')}</td>
      <td class="${pillar==='governance'?'pillar-col-highlight':''}">${bar(c.governance, pillar==='governance')}</td>
      <td class="${pillar==='market_potential'?'pillar-col-highlight':''}">${bar(c.market_potential, pillar==='market_potential')}</td>
    </tr>`;
  });
  document.getElementById('main-table-body').innerHTML = html;
}

// ─── COUNTRY DETAIL ───
function showCountryDetail() {
  const sel = document.getElementById('detail-country').value;
  if (!sel) return;
  const y = document.getElementById('detail-year').value;
    const list = editionList(y);
    const c = list.find(x=>x.country===sel);
    if (!c) {
      document.getElementById('country-detail-content').style.display = 'none';
      alert(`${sel} has no data for the ${y} edition.`);
      return;
    }
  if (!c) return;
  
  document.getElementById('country-detail-content').style.display = 'block';
  document.getElementById('dh-name').textContent = c.country;
  document.getElementById('dh-sub').textContent = `${c.region||''} · ${c.income||''}`;
  document.getElementById('dh-shape').innerHTML = countryShapeSVG(c.country, 96);
  document.getElementById('dh-score').textContent = c.index_score||'—';
  document.getElementById('dh-detail').textContent = c.detail||'No detail available.';
  
  const allSorted = [...list].sort((a,b)=>(b.index_score||0)-(a.index_score||0));
  const rank = allSorted.findIndex(x=>x.country===c.country)+1;
  
  document.getElementById('dh-meta').innerHTML = `
    <div class="detail-meta-item"><strong>#${rank}</strong>Global Rank</div>
    <div class="detail-meta-item"><strong>${c.region||'—'}</strong>Region</div>
    <div class="detail-meta-item"><strong>${c.income||'—'}</strong>Income Class</div>
    <div class="detail-meta-item"><strong>${y}</strong>Edition</div>`;
    
  
  document.getElementById('p-eco').textContent = c.economic||'—';
  document.getElementById('p-hum').textContent = c.human_capital||'—';
  document.getElementById('p-con').textContent = c.connectedness||'—';
  document.getElementById('p-gov').textContent = c.governance||'—';
  document.getElementById('p-mkt').textContent = c.market_potential||'—';

  // Radar chart
  const rCtx = document.getElementById('detailRadar');
  if (charts.detailRadar) charts.detailRadar.destroy();
  charts.detailRadar = new Chart(rCtx, {
    type:'radar',
    data:{ 
      labels:PILLAR_LABELS, 
      datasets:[{ 
        label:c.country, 
        data:PILLARS.map(p=>c[p]||0), 
        backgroundColor:'rgba(26,155,95,0.18)', 
        borderColor:'rgba(26,155,95,0.9)', 
        pointBackgroundColor:'#1a9b5f', 
        borderWidth:1, 
        pointRadius:2 
      }] 
    },
    options:{ 
      scales:{
        r:{
          min:0,
          max:100,
          ticks:{
            stepSize:20,
            font:{family:'Poppins',size:8},
            callback: function() { return ''; }
          },
          pointLabels:{font:{family:'Poppins',size:9}}
        }
      }, 
      plugins:{legend:{display:false}}, 
      responsive:true, 
      maintainAspectRatio:true, 
      aspectRatio:window.innerWidth>768?2:1.3
    }
  });

  // Trend chart
  const hist = GEI.historical[c.country]||{};
  const trendData = YEARS.map(y=>hist[y]||null);
  const tCtx = document.getElementById('detailTrend');
  if (charts.detailTrend) charts.detailTrend.destroy();
  charts.detailTrend = new Chart(tCtx, {
    type:'line',
    data:{ 
      labels:YEARS, 
      datasets:[{ 
        label:c.country, 
        data:trendData, 
        borderColor:'rgba(26,107,181,0.9)', 
        backgroundColor:'rgba(26,107,181,0.10)', 
        fill:true, 
        tension:0.4, 
        borderWidth:1, 
        pointRadius:2 
      }] 
    },
    options:{ 
      scales:{
        y:{min:0,max:100,grid:{color:'rgba(26,107,181,0.07)'},ticks:{font:{family:'Poppins',size:8}}},
        x:{grid:{display:false},ticks:{font:{family:'Poppins',size:8}}}
      }, 
      plugins:{legend:{display:false}}, 
      responsive:true, 
      maintainAspectRatio:true, 
      aspectRatio:window.innerWidth>768?2:1.3
    }
  });
}

// ─── COMPARISON ───
function initComparison() { updateComparison(); }

function updateComparison() {
  const c1n = document.getElementById('cmp-c1').value;
  const c2n = document.getElementById('cmp-c2').value;
  const c3n = document.getElementById('cmp-c3').value;

  // NEW: which year is selected, and the list of countries for that year
  const y = document.getElementById('cmp-year').value;
  const list = editionList(y);

  // CHANGED: look up countries in `list` instead of GEI.countries
  const cs = [c1n,c2n,c3n].filter(Boolean).map(n=>list.find(x=>x.country===n)).filter(Boolean);

  const palette = [
    {border:'rgba(26,155,95,1)',bg:'rgba(26,155,95,0.15)'},
    {border:'rgba(26,107,181,1)',bg:'rgba(26,107,181,0.15)'},
    {border:'rgba(200,184,0,0.9)',bg:'rgba(200,184,0,0.12)'}
  ];

  // CHANGED: rank within the selected year's list
  const allSorted = [...list].sort((a,b)=>(b.index_score||0)-(a.index_score||0));
  let kpiHtml = '';

  cs.forEach((c,i) => {
    const rank = allSorted.findIndex(x=>x.country===c.country)+1;
    const scoreColor = ['var(--green-dark)','var(--blue)','var(--yellow-dark)'][i];
    kpiHtml += `<div class="kpi-card cmp-card">
      <div class="cmp-kpi-text">
        <div class="kpi-label" style="font-size:12px;font-weight:700;color:var(--text-dark);text-transform:none;letter-spacing:0">${c.country}</div>
        <div class="kpi-value" style="font-size:44px;color:${scoreColor};margin:6px 0">${c.index_score}</div>
        <div class="kpi-sub" style="font-size:12px">Rank <strong>#${rank}</strong> of ${list.length}</div>
        <div style="margin-top:6px;font-size:10px;color:var(--text-light)">${c.region} · ${y} edition</div>
      </div>
      <div class="cmp-shape" style="color:${scoreColor}">${countryShapeSVG(c.country, 80)}</div>
    </div>`;
  });

  document.getElementById('cmp-kpi-row').innerHTML = kpiHtml;
  if (!cs.length) return;

  // Radar chart
  const rCtx = document.getElementById('cmpRadar');
  if (charts.cmpRadar) charts.cmpRadar.destroy();
  charts.cmpRadar = new Chart(rCtx, {
    type:'radar',
    data:{ 
      labels:PILLAR_LABELS, 
      datasets:cs.map((c,i)=>({ 
        label:c.country, 
        data:PILLARS.map(p=>c[p]||0), 
        backgroundColor:palette[i].bg, 
        borderColor:palette[i].border, 
        pointBackgroundColor:palette[i].border, 
        borderWidth:1, 
        pointRadius:2 
      })) 
    },
    options:{ 
      scales:{
        r:{
          min:0,max:100,
          ticks:{stepSize:20,font:{family:'Poppins',size:8}, callback: function() { return ''; }},
          pointLabels:{font:{family:'Poppins',size:9,weight:'600'}}
        }
      }, 
      plugins:{legend:{position:'bottom',labels:{font:{family:'Poppins',size:10},padding:10}}}, 
      responsive:true, maintainAspectRatio:true, aspectRatio:window.innerWidth>768?2:1.3
    }
  });

  // Trend chart
  const tCtx = document.getElementById('cmpTrend');
  if (charts.cmpTrend) charts.cmpTrend.destroy();
  charts.cmpTrend = new Chart(tCtx, {
    type:'line',
    data:{ 
      labels:YEARS, 
      datasets:cs.map((c,i)=>{ 
        const hist=GEI.historical[c.country]||{}; 
        return { 
          label:c.country, 
          data:YEARS.map(y=>hist[y]||null), 
          borderColor:palette[i].border, 
          backgroundColor:palette[i].bg, 
          fill:false, 
          tension:0.4, 
          borderWidth:1, 
          pointRadius:2 
        }; 
      }) 
    },
    options:{ 
      scales:{
        y:{min:0,max:100,grid:{color:'rgba(26,107,181,0.07)'},ticks:{font:{family:'Poppins',size:8}}},
        x:{grid:{display:false},ticks:{font:{family:'Poppins',size:8}}}
      }, 
      plugins:{legend:{position:'bottom',labels:{font:{family:'Poppins',size:10}}}}, 
      responsive:true, maintainAspectRatio:true, aspectRatio:window.innerWidth>768?2:1.3
    }
  });

  // Bar comparison
  const bCtx = document.getElementById('cmpBar');
  if (charts.cmpBar) charts.cmpBar.destroy();
  charts.cmpBar = new Chart(bCtx, {
    type:'bar',
    data:{ 
      labels:PILLAR_LABELS, 
      datasets:cs.map((c,i)=>({ 
        label:c.country, 
        data:PILLARS.map(p=>c[p]||0), 
        backgroundColor:palette[i].bg.replace('0.15','0.65').replace('0.12','0.65'), 
        borderColor:palette[i].border, 
        borderWidth:0, 
        borderRadius:0 
      })) 
    },
    options:{ 
      scales:{
        y:{beginAtZero:true,max:120,grid:{color:'rgba(26,107,181,0.07)'},ticks:{font:{family:'Poppins',size:8}}},
        x:{grid:{display:false},ticks:{font:{family:'Poppins',size:9}}}
      }, 
      plugins:{legend:{position:'bottom',labels:{font:{family:'Poppins',size:10}}}}, 
      responsive:true, maintainAspectRatio:true, aspectRatio:window.innerWidth>768?3:1.3
    },
    plugins: [{
      id: 'customDataLabels',
      afterDraw: function(chart) {
        const ctx = chart.ctx;
        chart.data.datasets.forEach((dataset, datasetIndex) => {
          const meta = chart.getDatasetMeta(datasetIndex);
          dataset.data.forEach((value, index) => {
            if (value > 0) {
              ctx.save();
              ctx.font = 'bold 9px Poppins';
              ctx.fillStyle = '#1a2540';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'bottom';
              ctx.fillText(value, meta.data[index].x, meta.data[index].y - 4);
              ctx.restore();
            }
          });
        });
      }
    }]
  });
}

// ─── INSIGHTS PAGE ───
// Everything here follows the "Edition Year" chosen in the top-right filter.
function renderInsightsPage() {
  const years = GEI.edition_years || ['2026'];
  const y = document.getElementById('ins-year')?.value || years[0];
  const list = editionList(y);
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  ['ins-edition-badge','ins-top-year','ins-rise-year','ins-fall-year'].forEach(id => setText(id, y));

  // Regional scoreboard: average of each pillar per region, from the selected edition
  const regions = (GEI.regions || []).filter(r => list.some(c => c.region === r));
  const regionPillarData = PILLARS.map((p,pi) => ({
    label:PILLAR_LABELS[pi],
    data:regions.map(r => {
      const cs = list.filter(c => c.region === r && c[p] != null);
      return cs.length ? Math.round(cs.reduce((s,c)=>s+(+c[p]||0),0)/cs.length) : 0;
    }),
    backgroundColor:['rgba(26,155,95,0.65)','rgba(26,107,181,0.65)','rgba(200,184,0,0.65)','rgba(224,82,82,0.55)','rgba(100,60,200,0.55)'][pi],
    borderRadius:0
  }));

  const rpCtx = document.getElementById('regionalPillarChart');
  if (charts.regionalPillar) charts.regionalPillar.destroy();
  charts.regionalPillar = new Chart(rpCtx, {
    type:'bar',
    data:{ labels:regions.map(r=>r.replace('& ','&\n')), datasets:regionPillarData },
    options:{
      scales:{
        y:{beginAtZero:true,max:100,grid:{color:'rgba(26,107,181,0.07)'},ticks:{font:{family:'Poppins',size:8}}},
        x:{grid:{display:false},ticks:{font:{family:'Poppins',size:8}}}
      },
      plugins:{legend:{position:'bottom',labels:{font:{family:'Poppins',size:9}}}},
      responsive:true, maintainAspectRatio:true, aspectRatio:window.innerWidth>768?3:1.1,
      onResize(chart) {
        chart.options.aspectRatio = window.innerWidth > 768 ? 3 : 1.1;
}
    },
  });

  // Top 20 of the selected edition
  const byScore = l => [...l].sort((a,b)=>(b.index_score||0)-(a.index_score||0) || a.country.localeCompare(b.country));
  const sorted = byScore(list);
  let html = '';
  sorted.slice(0,20).forEach((c,i) => {
    html += `<div class="league-item"><div class="league-rank">${i+1}</div><div class="league-country">${c.country}</div><div class="league-score">${c.index_score}/100</div></div>`;
  });
  document.getElementById('insight-top-20').innerHTML = html;

  // Rising & Falling = rank change versus the previous edition (calculated, not hard-coded)
  const rEl = document.getElementById('insight-rising');
  const fEl = document.getElementById('insight-falling');
  const prevYear = String(parseInt(y, 10) - 1);
  const hasPrevEdition = !!(GEI.editions && GEI.editions[prevYear]);
  const hist = GEI.historical || {};
  let prevRank, curRank;
  if (hasPrevEdition) {
    // both years are official editions → compare their ranks directly
    prevRank = new Map(byScore(editionList(prevYear)).map((c,i)=>[c.country,i+1]));
    curRank  = new Map(sorted.map((c,i)=>[c.country,i+1]));
  } else {
    // no edition stored for the earlier year → rank both years from the historical scores
    const rankFromHist = yr => new Map(
      Object.keys(hist).filter(n => hist[n][yr] != null)
        .map(n => ({country:n, index_score:hist[n][yr]}))
        .sort((a,b)=>b.index_score-a.index_score || a.country.localeCompare(b.country))
        .map((c,i)=>[c.country,i+1]));
    prevRank = rankFromHist(prevYear);
    curRank  = rankFromHist(y);
  }
  if (!prevRank.size) {
    const msg = '<div class="league-item" style="font-size:11px;color:var(--text-light)">No earlier data to compare with.</div>';
    rEl.innerHTML = msg; fEl.innerHTML = msg;
    return;
  }
  const shownRank = new Map(sorted.map((c,i)=>[c.country,i+1]));
  const moves = [...curRank.keys()].filter(n => prevRank.has(n) && shownRank.has(n))
    .map(n => ({ country:n, rank:shownRank.get(n), change:prevRank.get(n) - curRank.get(n) }));
  const rising  = moves.filter(m => m.change > 0).sort((a,b)=>b.change-a.change || a.rank-b.rank).slice(0,8);
  const falling = moves.filter(m => m.change < 0).sort((a,b)=>a.change-b.change || a.rank-b.rank).slice(0,6);
  const row = (m, up) => `<div class="league-item"><div class="league-rank" style="font-size:11px">#${m.rank}</div><div class="league-country">${m.country}</div><div class="league-change ${up?'up':'down'}">${up?'▼':'▲'}${Math.abs(m.change)}</div></div>`;
  const none = '<div class="league-item" style="font-size:11px;color:var(--text-light)">No movement vs ' + prevYear + '.</div>';
  rEl.innerHTML = rising.length  ? rising.map(m=>row(m,true)).join('')   : none;
  fEl.innerHTML = falling.length ? falling.map(m=>row(m,false)).join('') : none;
}

// ─── CAMBODIA PAGE ───
function renderCambodiaPage() {
  const y = document.getElementById('cam-year')?.value || (GEI.edition_years || [])[0];
  const list = editionList(y);
  const cam = list.find(c=>c.country==='Cambodia');
  if (!cam) return;

  const allSorted = [...list].sort((a,b)=>(b.index_score||0)-(a.index_score||0));
  const rank = allSorted.findIndex(c=>c.country==='Cambodia')+1;
  document.getElementById('cam-rank').textContent = `#${rank}`;
  document.getElementById('cam-score').textContent = `${cam.index_score}/100`;
  
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const camShape = document.getElementById('cam-shape');
  if (camShape) camShape.innerHTML = countryShapeSVG('Cambodia', 96);
  const camHist = GEI.historical['Cambodia'] || {};
  const first = camHist['2011'];
  const gain  = first != null ? Math.round(cam.index_score - first) : null;

  setText('cam-growth',       gain != null ? `${gain >= 0 ? '+' : ''}${gain} pts` : '—');
  setText('cam-growth-range', first != null ? `${Math.round(first)} → ${cam.index_score}` : '—');
  setText('cam-eco-meta',     `${cam.economic}/100`);
  setText('cam-gov-meta',     `${cam.governance}/100`);
  PILLARS.forEach(p => setText(`cam-p-${p}`, cam[p]));

  setText('cam-txt-gain', gain ?? '—');
  setText('cam-txt-eco',  cam.economic);
  setText('cam-txt-con',  cam.connectedness);
  setText('cam-txt-gov',  cam.governance);
  setText('cam-txt-mkt',  cam.market_potential);
  setText('cam-txt-hc',   cam.human_capital);
  setText('cam-txt-rank', rank);

  // Trend chart
  const hist = GEI.historical['Cambodia']||{};
  const tData = YEARS.map(y=>hist[y]||null);
  const camTrendCtx = document.getElementById('camTrend');
  if (charts.camTrend) charts.camTrend.destroy();
  charts.camTrend = new Chart(camTrendCtx, {
    type:'line',
    data:{ 
      labels:YEARS, 
      datasets:[{ 
        label:'Cambodia', 
        data:tData, 
        borderColor:'rgba(26,155,95,1)', 
        backgroundColor:'rgba(26,155,95,0.12)', 
        fill:true, 
        tension:0.4, 
        borderWidth:1, 
        pointRadius:3, 
        pointBackgroundColor:'#0d6e42', 
        pointBorderColor:'#fff', 
        pointBorderWidth:1.5 
      }] 
    },
    options:{ 
      scales:{
        y:{min:0,max:60,grid:{color:'rgba(26,107,181,0.07)'},ticks:{font:{family:'Poppins',size:8}}},
        x:{grid:{display:false},ticks:{font:{family:'Poppins',size:8}}}
      }, 
      plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`Score: ${ctx.parsed.y}/100`}}}, 
      responsive:true, maintainAspectRatio:true 
    }
  });

  // Neighbor comparison
  const neighbors = ['Cambodia','Thailand','Vietnam','Singapore','Malaysia'];
  const nLabels = neighbors.filter(n=>list.find(x=>x.country===n));
  const nData = nLabels.map(n=>{ const c=list.find(x=>x.country===n); return c?c.index_score:null; });
  
  const camCmpCtx = document.getElementById('camCompare');
  if (charts.camCompare) charts.camCompare.destroy();
  charts.camCompare = new Chart(camCmpCtx, {
    type:'bar',
    data:{ 
      labels:nLabels, 
      datasets:[{ 
        label:'Index Score', 
        data:nData, 
        backgroundColor:nLabels.map(n=>n==='Cambodia'?'rgba(26,155,95,0.8)':'rgba(26,107,181,0.5)'), 
        borderColor:nLabels.map(n=>n==='Cambodia'?'rgba(26,155,95,1)':'rgba(26,107,181,0.8)'), 
        borderWidth:0, 
        borderRadius:0 
      }] 
    },
    options:{ 
      scales:{
        y:{beginAtZero:true,max:100,grid:{color:'rgba(26,107,181,0.07)'},ticks:{font:{family:'Poppins',size:8}}},
        x:{grid:{display:false},ticks:{font:{family:'Poppins',size:9}}}
      }, 
      plugins:{legend:{display:false}}, 
      responsive:true, maintainAspectRatio:true 
    },
    plugins: [{
      id: 'customDataLabels',
      afterDraw: function(chart) {
        const ctx = chart.ctx;
        chart.data.datasets[0].data.forEach((value, index) => {
          if (value !== null && value !== undefined) {
            const meta = chart.getDatasetMeta(0);
            ctx.save();
            ctx.font = 'bold 10px Poppins';
            ctx.fillStyle = '#1a2540';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(value, meta.data[index].x, meta.data[index].y - 6);
            ctx.restore();
          }
        });
      }
    }]
  });

  // Peer radar comparison
  const peers = ['Cambodia','Laos','Vietnam','Malaysia'];
  const peerColors = ['rgba(26,155,95','rgba(26,107,181','rgba(200,184,0','rgba(200,100,50'];
  const camRadarCtx = document.getElementById('camRadar');
  if (charts.camRadar) charts.camRadar.destroy();
  charts.camRadar = new Chart(camRadarCtx, {
    type:'radar',
    data:{ 
      labels:PILLAR_LABELS, 
      datasets:peers.map((pName,i)=>{ 
        const c=list.find(x=>x.country===pName); 
        if(!c) return null; 
        return { 
          label:pName, 
          data:PILLARS.map(p=>c[p]||0), 
          backgroundColor:`${peerColors[i]},0.12)`, 
          borderColor:`${peerColors[i]},1)`, 
          pointBackgroundColor:`${peerColors[i]},1)`, 
          borderWidth:1, 
          pointRadius:2 
        }; 
      }).filter(Boolean) 
    },
    options:{ 
      scales:{
        r:{
          min:0,max:100,
          ticks:{stepSize:20,font:{family:'Poppins',size:8}, callback: function() { return ''; }},
          pointLabels:{font:{family:'Poppins',size:9,weight:'600'}}
        }
      }, 
      plugins:{legend:{position:'bottom',labels:{font:{family:'Poppins',size:10}}}}, 
      responsive:true, maintainAspectRatio:true, aspectRatio: window.innerWidth>768 ? 3:1.1 
    }
  });
}

// ─── MOBILE SIDEBAR TOGGLE ───
function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const btn = document.getElementById('mobileMenuBtn');
  const isOpen = sidebar.classList.toggle('mobile-open');
  overlay.classList.toggle('active', isOpen);
  btn.classList.toggle('open', isOpen);
}

// ─── BOOT ───
window.addEventListener('load', () => {
    
    loadData();
    setTimeout(() => { if(GEI) showCountryDetail(); }, 1200);
});

// Close sidebar on nav item click (mobile)
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        const btn = document.getElementById('mobileMenuBtn');
        sidebar.classList.remove('mobile-open');
        overlay.classList.remove('active');
        btn.classList.remove('open');
      }
    });
  });
});




// ═══════════════════════════════════════════════
// FILTER PANEL — button in the top bar opens it
//   phone: bottom sheet · PC/tablet: dropdown under the button
// ═══════════════════════════════════════════════
const FILTER_PAGES = ['overview', 'comparison', 'country-detail', 'insights', 'cambodia'];

function openFilterSheet() {
  const sheet = document.querySelector('.page.active .filter-sheet');
  if (!sheet) return;
  // anchor the PC dropdown right under the top bar
  const bar = document.querySelector('.topbar');
  if (bar) document.documentElement.style.setProperty('--sheet-top', Math.round(bar.getBoundingClientRect().bottom) + 'px');
  sheet.classList.add('open');
  document.getElementById('filterBackdrop').classList.add('active');
  document.body.classList.add('sheet-open');
  const btn = document.getElementById('filterToggleBtn');
  if (btn) btn.setAttribute('aria-expanded', 'true');
}

function closeFilterSheet() {
  document.querySelectorAll('.filter-sheet.open').forEach(s => s.classList.remove('open'));
  const bd = document.getElementById('filterBackdrop');
  if (bd) bd.classList.remove('active');
  document.body.classList.remove('sheet-open');
  const btn = document.getElementById('filterToggleBtn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

// Show the filter button only on pages that have filters
function updateFilterUI(page) {
  document.body.classList.toggle('has-filters', FILTER_PAGES.includes(page));
  updateFilterBadge(page);
}

// Small green number on the button = how many filters are active (Overview page)
function updateFilterBadge(page) {
  const badge = document.getElementById('filterBadge');
  if (!badge) return;
  if (!page) {
    const active = document.querySelector('.page.active');
    page = active ? active.id.replace('page-', '') : 'overview';
  }
  let n = 0;
  if (page === 'overview') {
    n = ['filter-region', 'filter-income', 'filter-country']
      .filter(id => { const el = document.getElementById(id); return el && el.value; }).length;
  }
  badge.textContent = n;
  badge.style.display = n ? 'flex' : 'none';
}

document.addEventListener('DOMContentLoaded', () => updateFilterUI('overview'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeFilterSheet(); });
// switching between phone ↔ PC layout (rotate / resize) → close so nothing is left half-open
window.matchMedia('(max-width: 768px)').addEventListener('change', closeFilterSheet);

/* Mobile legend for the pillar chart */
Chart.register({
  id: 'pillarLegend',
  beforeLayout(c) {
    if (c.canvas.id === 'regionalPillarChart' && c.legend)
      c.legend.options.display = window.innerWidth > 768;
  },
  afterUpdate(c) {
    if (c.canvas.id !== 'regionalPillarChart') return;
    let box = document.getElementById('pillar-legend');
    if (!box) {
      box = document.createElement('div');
      box.id = 'pillar-legend';
      c.canvas.parentNode.appendChild(box);
    }
    box.innerHTML = c.data.datasets.map(d => {
      const col = [].concat(d.borderColor || d.backgroundColor)[0];
      return `<span><i style="background:${col}"></i>${d.label}</span>`;
    }).join('');
  }
});