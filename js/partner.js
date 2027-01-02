/* KE partner network — reads window.KE_DATA (data.js). No dependencies. */
(() => {
const D = window.KE_DATA, $ = s => document.querySelector(s), svg = $('#map');

/* ---- config: tweak to restyle ---- */
const CFG = {
  colors: { Local: '#f59e0b', International: '#0ea5a4', 'Public Authority': '#7c4dff' },
  order: ['Public Authority', 'International', 'Local'],
  minR: 14, maxR: 52, keR: 70, pow: 0.65,                  // circle sizes
  arms: { 'Public Authority': 2, International: 3, Local: 12 }, // number of lines per type
  startAngle: -30,     // degrees, 0 = right, -90 = top
  curl: 1.7,           // how strongly lines curl inward (negative = other direction, 0 = straight)
  firstGap: 25,        // space between KE and the first partner on each line
  nodeGap: 6,          // space between partners
  logoMinR: 0,         // raise this to keep very small nodes as solid shapes
  top: 180,            // how many partners to draw, biggest budget first
  full: 120,           // this many keep full size and logos; the rest shrink
  tailMinR: 2.5,       // size of the very last node
  fade: 1.6,           // above 1 = shrinking speeds up toward the end
  spread: 1,          // 0 = packed; higher = partners use more of their own line's dotted trail (0 to 1)
  maxSpread: 22,       // most extra space added between two partners
  tall: 1,   // tall = stretch to fill the portrait page;         
  showBudget: false,   // true = hover tooltip and detail card also show budget figures (hidden: budgets are confidential)
  labels: {
    Local: 'ក្នុងស្រុក',
    International: 'អន្តរជាតិ',
    'Public Authority': 'អាជ្ញាធរសាធារណៈ'
  },
  desc: {
    Local: 'Business associations, incubators, enterprises and other organisations based in Cambodia. They bring close knowledge of local entrepreneurs and the realities they face.',
    International: 'Development organisations and global networks working across borders. They contribute experience, methods and connections drawn from other markets.',
    'Public Authority': 'Ministries, universities and other public institutions. They provide the policy environment and institutional reach that allow initiatives to scale.'
  },
  descKh: {
    Local: 'សមាគមធុរកិច្ច អ្នកជួយបណ្តុះអាជីវកម្ម សហគ្រាស និងអង្គការផ្សេងៗទៀតដែលមានមូលដ្ឋាននៅកម្ពុជា។ ពួកគេនាំមកនូវចំណេះដឹងស៊ីជម្រៅអំពីសហគ្រិនក្នុងស្រុក និងស្ថានភាពជាក់ស្តែងដែលសហគ្រិនទាំងនោះកំពុងជួបប្រទះ។',
    International: 'អង្គការអភិវឌ្ឍន៍ និងបណ្តាញសកលលោកដែលធ្វើការឆ្លងប្រទេស។ ពួកគេរួមចំណែកបទពិសោធន៍ វិធីសាស្ត្រ និងទំនាក់ទំនងដែលទទួលបានពីទីផ្សារផ្សេងៗ។',
    'Public Authority': 'ក្រសួង សាកលវិទ្យាល័យ និងស្ថាប័នសាធារណៈផ្សេងៗទៀត។ ពួកគេផ្តល់បរិយាកាសគោលនយោបាយ និងវិសាលភាពស្ថាប័នដែលអនុញ្ញាតឱ្យគំនិតផ្តួចផ្តើមនានាអាចពង្រីកខ្លួនបាន។'
  }
};
const usd = n => '$' + Math.round(n).toLocaleString('en-US');
const short = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : '$' + Math.round(n / 1e3) + 'K';
const hex = r => [0, 1, 2, 3, 4, 5].map(i => (Math.cos(Math.PI / 3 * i - Math.PI / 2) * r * 1.1).toFixed(1) + ',' + (Math.sin(Math.PI / 3 * i - Math.PI / 2) * r * 1.1).toFixed(1)).join(' ');
/* octagon = Local, hexagon = International, shield = Public Authority */
const oct = r => [0,1,2,3,4,5,6,7].map(i => (Math.cos(Math.PI / 4 * i + Math.PI / 8) * r * 1.04).toFixed(1) + ',' + (Math.sin(Math.PI / 4 * i + Math.PI / 8) * r * 1.04).toFixed(1)).join(' ');
const shp = (t, r, a = '') =>
  t === 'Local' ? `<polygon points="${oct(r)}" ${a}/>` :
  t === 'International' ? `<polygon points="${hex(r)}" ${a}/>` :
  t === 'Public Authority' ? `<path d="M0,${-r} L${r * .95},${-r * .62} V${r * .1} C${r * .95},${r * .62} ${r * .42},${r * .92} 0,${r * 1.1} C${-r * .42},${r * .92} ${-r * .95},${r * .62} ${-r * .95},${r * .1} V${-r * .62} Z" ${a}/>` : `<circle r="${r}" ${a}/>`;

/* ---- sizes + rank ---- */
const ke = D.nodes.find(n => n.type === 'KE');
const partners = D.nodes.filter(n => n !== ke).sort((a, b) => b.budget - a.budget).slice(0, CFG.top);
D.nodes = [ke, ...partners];   // only these are drawn
const maxB = Math.max(...partners.map(n => n.budget)), totalB = partners.reduce((s, n) => s + n.budget, 0);
const CAP = 800000;   // Capped at 700,000: any budget above this is drawn at the same size
const radius = b => CFG.minR + (CFG.maxR - CFG.minR) * Math.pow(Math.min(b, CAP) / CAP, CFG.pow);
D.nodes.forEach(n => { n.r = n === ke ? CFG.keR : radius(n.budget) * (n.type === 'Public Authority' ? 1 : 1); n.x = n.y = 0; });  // change the size of Public authority 1.25 : 1 or something
/* after the first CFG.full partners, shrink faster and faster down to a tiny dot */
const r0 = partners[Math.min(CFG.full, partners.length) - 1].r;
partners.slice(CFG.full).forEach((n, i, tail) => { n.small = true; n.r = r0 - (r0 - CFG.tailMinR) * Math.pow((i + 1) / tail.length, CFG.fade); });
[...partners].sort((a, b) => b.budget - a.budget).forEach((n, i) => n.rank = i + 1);

/* ---- layout: spiral lines from KE, biggest budget first; the further out, the more each line curls around ---- */
const arms = [];
CFG.order.forEach(t => {
  const own = Array.from({ length: CFG.arms[t] }, () => ({ type: t, nodes: [] }));
  partners.filter(n => n.type === t).sort((a, b) => b.budget - a.budget).forEach((n, i) => own[i % own.length].nodes.push(n));
  arms.push(...own);
});
arms.forEach((a, k) => a.angle = (CFG.startAngle + 360 * k / arms.length) * Math.PI / 180);
const angleAt = (arm, R) => arm.angle - CFG.curl * Math.pow(Math.max(0, R - CFG.keR) / 600, 2);
const trace = (arm, R) => 'M0,0' + Array.from({ length: 60 }, (_, i) => 'L' + point(arm, R * (i + 1) / 60).map(v => v.toFixed(1))).join('');
const point = (arm, R) => [Math.cos(angleAt(arm, R)) * R, Math.sin(angleAt(arm, R)) * R * CFG.tall];
const placed = [], clash = n => placed.some(m => Math.hypot(m.x - n.x, m.y - n.y) < m.r + n.r + (n.small ? 3 : CFG.nodeGap));
const longest = Math.max(...arms.map(a => a.nodes.length));
function place() {
  placed.length = 0;
  for (let i = 0; i < longest; i++) arms.forEach(arm => {
    const n = arm.nodes[i]; if (!n) return;
    let R = i ? arm.nodes[i - 1].R + n.r : CFG.keR + n.r + CFG.firstGap;
    if (arm.extra) R = Math.max(R, n.base + arm.extra * (i + 1));
    do { [n.x, n.y] = point(arm, R); n.R = R; R += 3; } while (clash(n));   // slide outward until it fits
    n.arm = arm; placed.push(n);
  });
}
place();   // packed layout first: it fixes the size of the outer edge
/* then give each line a little more room, based only on how much dotted trail that line has left */
const reach = n => Math.hypot(n.x, n.y / 1.05) + n.r;
const outer = Math.max(...placed.map(reach));
placed.forEach(n => n.base = n.R);
arms.forEach(a => {
  const last = a.nodes[a.nodes.length - 1];
  if (last) a.extra = Math.min(CFG.maxSpread, Math.max(0, outer - reach(last)) * CFG.spread / a.nodes.length + 4 * CFG.spread);
});
place();
const TALL = 1.05, edgeR = Math.max(outer, ...placed.map(reach)) + 8;

/* ---- draw ---- */
let defs = `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe38a"/><stop offset=".5" stop-color="#d49a14"/><stop offset="1" stop-color="#f6d365"/></linearGradient>
<radialGradient id="kg"><stop offset="0" stop-color="#f6c945" stop-opacity=".35"/><stop offset="1" stop-color="#f6c945" stop-opacity="0"/></radialGradient>`;
let blobs = ``, links = '';
CFG.order.forEach(t => {
  const g = partners.filter(n => n.type === t), cx = g.reduce((s, n) => s + n.x, 0) / g.length, cy = g.reduce((s, n) => s + n.y, 0) / g.length, c = CFG.colors[t];
  defs += `<radialGradient id="b${t[0]}${t[1]}"><stop offset="0" stop-color="${c}" stop-opacity=".16"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  // blobs += `<circle cx="${cx}" cy="${cy}" r="${t === 'Local' ? 440 : 330}" fill="url(#b${t[0]}${t[1]})"/>`;
});
arms.filter(a => a.nodes.length).forEach((arm, k) => {
  links += `<path id="row${k}" class="link" pathLength="1" d="${trace(arm, arm.nodes[arm.nodes.length - 1].R)}" stroke="${CFG.colors[arm.type]}" stroke-width="1.2" style="animation-delay:${k * 40}ms"/>`;
  arm.row = 'row' + k;
});
D.nodes.forEach(n => { defs += `<clipPath id="c${n.id}">${shp(n.type === 'KE' ? '' : n.type, n.r * .86)}</clipPath>`; });
svg.innerHTML = `<defs>${defs}</defs><g id="root"><g>${blobs}</g><g>${links}</g><g id="nodes"></g></g>`;
const root = $('#root'), gNodes = $('#nodes');
partners.forEach(n => n.link = $('#' + n.arm.row));

D.nodes.forEach(n => {
  const isKE = n === ke, c = isKE ? 'url(#gold)' : CFG.colors[n.type], t = isKE ? '' : n.type, s = (n.r - (isKE ? 14 : n.r * .18)) * 2;
  const logo = n.img && (isKE || n.r >= CFG.logoMinR);   // no logo (or too small to read) = solid shape in the type colour backup=   const logo = n.img && !n.small && (isKE || n.r >= CFG.logoMinR);
  const g = n.g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'node'); g.setAttribute('transform', `translate(${n.x},${n.y})`); g.tabIndex = 0;
  g.innerHTML = `<circle r="${Math.max(n.r, 8)}" fill="transparent"/><g class="body${isKE ? ' kebody' : ''}" style="animation-delay:${isKE ? 0 : 200 + n.rank * 5}ms">
    ${shp(t, n.r, `class="shape" fill="${c}" stroke="${c}" stroke-width="${isKE ? 9 : Math.min(3, n.r * .22)}"`)}
    ${logo ? `<image href="${n.img}" x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" clip-path="url(#c${n.id})" preserveAspectRatio="xMidYMid meet"/>` : ''}</g>`;
  const img = g.querySelector('image');
  if (img) {   // turn the shape white only once the logo has really loaded
    img.addEventListener('load', () => g.querySelector('.shape').setAttribute('fill', '#fff'));
    img.addEventListener('error', () => img.remove());
  }
  g.addEventListener('mouseenter', e => { tip(n, e); n.link && n.link.classList.add('hv'); });
  g.addEventListener('mousemove', e => tip(n, e));
  g.addEventListener('mouseleave', () => { $('#tip').hidden = true; n.link && n.link.classList.remove('hv'); });
  g.addEventListener('click', e => { e.stopPropagation(); select(n); });
  g.addEventListener('keydown', e => { if (e.key === 'Enter') select(n); });
  gNodes.appendChild(g);
});

/* ---- legend (all types stay visible) ---- */
CFG.order.slice().reverse().forEach(t => {
  const li = document.createElement('li');
  li.innerHTML = `<svg viewBox="-14 -14 28 28" width="34" height="34" fill="${CFG.colors[t]}">${shp(t, 11)}</svg><span><b data-en="${t}" data-kh="${CFG.labels[t]}">${t}</b><small data-en="${CFG.desc[t]}" data-kh="${CFG.descKh[t]}">${CFG.desc[t]}</small></span>`;
  $('#legend').appendChild(li);
});

/* ---- tooltip, selection ---- */
function tip(n, e) {
  const t = $('#tip'); t.hidden = false;
  t.innerHTML = `<b>${n.name}</b><br><small>${n === ke ? 'Programme owner' : n.type}</small><br>${CFG.showBudget ? usd(n.budget) + ' · ' : ''}${n.projects} project${n.projects > 1 ? 's' : ''}`;
  t.style.left = Math.min(e.clientX + 16, innerWidth - 256) + 'px'; t.style.top = e.clientY + 16 + 'px';
}
function select(n) {
  clearSel(); svg.classList.add('dim'); n.g.classList.add('on'); n.link && n.link.classList.add('on');
  const d = $('#detail'), isKE = n === ke, c = isKE ? '#d49a14' : CFG.colors[n.type], B = CFG.showBudget;
  d.hidden = false; d.style.setProperty('--c', c);
  const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  const mark = `<svg viewBox="-12 -12 24 24" width="44" height="44" fill="${c}">${shp(isKE ? '' : n.type, 10)}</svg>`;
  d.innerHTML = `<button aria-label="Close">×</button>
    <div class="cbody"><div class="head"><div class="lg">${mark}${n.img ? `<img src="${n.img}" alt="" onload="this.previousElementSibling.remove()" onerror="this.remove()">` : ''}</div>
    <div><div class="ty"><svg viewBox="-12 -12 24 24" width="14" height="14" fill="${c}">${shp(isKE ? '' : n.type, 9)}</svg>${isKE ? 'Programme owner' : n.type}</div><h2>${n.name}</h2></div></div>
    ${B ? `<div class="big"><small>Programme budget</small><b>${usd(n.budget)}</b></div>` : `<div class="big"><small>Projects</small><b>${n.projects}</b></div>`}
    ${B && !isKE ? `<div class="meter"><span style="width:${Math.max(3, n.budget / maxB * 100)}%"></span></div><div class="mlabel">${(n.budget / maxB * 100).toFixed(0)}% of the largest partner budget</div>` : ''}
    ${B ? `<div class="rows">${row('Projects', n.projects)}${row('Average per project', short(n.budget / n.projects))}${isKE ? '' : row('Budget rank', `#${n.rank} of ${partners.length}`) + row('Share of partner budget', (n.budget / totalB * 100).toFixed(1) + '%')}</div>` : ''}</div>`;
  d.querySelector('button').onclick = clearSel;
}
function clearSel() { svg.classList.remove('dim'); svg.querySelectorAll('.on').forEach(e => e.classList.remove('on')); $('#detail').hidden = true; }

/* ---- view: the viewBox fits the whole artwork (so screen and print match); ---- */
{
  const hw = edgeR + 8, hh = edgeR * TALL + 8;
  svg.setAttribute('viewBox', `${-hw} ${-hh} ${2 * hw} ${2 * hh}`);   // KE (0,0) is the exact centre
}
svg.addEventListener('click', clearSel);
})();


/* colour every second row, however many columns the screen shows */
(() => {
  const paint = () => document.querySelectorAll('.names').forEach(list => {
    let top = null, row = -1;
    [...list.children].forEach(cell => {
      if (cell.offsetTop !== top) { top = cell.offsetTop; row++; }
      cell.classList.toggle('alt', row % 2 === 1);
    });
  });
  addEventListener('resize', paint);
  document.fonts.ready.then(paint);
})();