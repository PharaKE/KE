/* KE partner network — reads window.KE_DATA (data.js). No dependencies. */
(() => {
const D = window.KE_DATA, $ = s => document.querySelector(s), svg = $('#map');

/* ---- config: tweak to restyle ---- */
const CFG = {
  colors: { Local: '#f59e0b', International: '#0ea5a4', 'Public Authority': '#7c4dff' },
  order: ['Public Authority', 'International', 'Local'],
  sectors: { 'Public Authority': [-80, -10], International: [3, 93], Local: [116, 252] }, // degrees, 0 = right, -90 = top
  minR: 16, maxR: 64, keR: 104, curve: 0.3, pow: 0.8,                                      // size contrast + link curve
  showBudget: false,   // true = hover tooltip and detail card also show budget figures (hidden: budgets are confidential)
  desc: {
    Local: 'Business associations, incubators, enterprises and other organisations based in Cambodia. They bring close knowledge of local entrepreneurs and the realities they face.',
    International: 'Development organisations and global networks working across borders. They contribute experience, methods and connections drawn from other markets.',
    'Public Authority': 'Ministries, universities and other public institutions. They provide the policy environment and institutional reach that allow initiatives to scale.'
  }
};
const usd = n => '$' + Math.round(n).toLocaleString('en-US');
const short = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : '$' + Math.round(n / 1e3) + 'K';
const initials = s => s.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(w => !/^(of|the|and|co|ltd)$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const hex = r => [0, 1, 2, 3, 4, 5].map(i => (Math.cos(Math.PI / 3 * i - Math.PI / 2) * r * 1.1).toFixed(1) + ',' + (Math.sin(Math.PI / 3 * i - Math.PI / 2) * r * 1.1).toFixed(1)).join(' ');
/* circle = Local, hexagon = International, rounded square = Public Authority */
const oct = r => [0,1,2,3,4,5,6,7].map(i => (Math.cos(Math.PI / 4 * i + Math.PI / 8) * r * 1.04).toFixed(1) + ',' + (Math.sin(Math.PI / 4 * i + Math.PI / 8) * r * 1.04).toFixed(1)).join(' ');
const shp = (t, r, a = '') =>
  t === 'Local' ? `<polygon points="${oct(r)}" ${a}/>` :
  t === 'International' ? `<polygon points="${hex(r)}" ${a}/>` :
  t === 'Public Authority' ? `<path d="M0,${-r} L${r * .95},${-r * .62} V${r * .1} C${r * .95},${r * .62} ${r * .42},${r * .92} 0,${r * 1.1} C${-r * .42},${r * .92} ${-r * .95},${r * .62} ${-r * .95},${r * .1} V${-r * .62} Z" ${a}/>` : `<circle r="${r}" ${a}/>`;

/* ---- sizes + rank ---- */
const partners = D.nodes.filter(n => n.type !== 'KE'), ke = D.nodes.find(n => n.type === 'KE');
const maxB = Math.max(...partners.map(n => n.budget)), totalB = partners.reduce((s, n) => s + n.budget, 0);
const CAP = 500000;   // Capped at 500,000: any budget above this is drawn at the same size
const radius = b => CFG.minR + (CFG.maxR - CFG.minR) * Math.pow(Math.min(b, CAP) / CAP, CFG.pow);
D.nodes.forEach(n => { n.r = n === ke ? CFG.keR : radius(n.budget) * (n.type === 'Public Authority' ? 1 : 1); n.x = n.y = 0; });  // change the size of Public authority 1.25 : 1 or something
[...partners].sort((a, b) => b.budget - a.budget).forEach((n, i) => n.rank = i + 1);

/* ---- organic layout: each type gets a lobe; bigger budget sits closer to KE ---- */
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rad = d => d * Math.PI / 180;
CFG.order.forEach(t => {
  const [a0, a1] = CFG.sectors[t].map(rad);
  partners.filter(n => n.type === t).sort((a, b) => b.budget - a.budget).forEach((n, i) => {
    n.sa = a0; n.sb = a1; n.a = a0 + (a1 - a0) * (.06 + .88 * ((i * .6180339) % 1));
    n.tr = (n.type === 'Local' ? 280 : 230) + (1 - Math.sqrt(n.budget / maxB)) * (n.type === 'Local' ? 470 : 430) + rnd() * 75;
    n.x = Math.cos(n.a) * n.tr; n.y = Math.sin(n.a) * n.tr;
  });
});
/* Local partners: five gently curving "streams" fanning out from KE; each stream runs biggest budget (near KE) to smallest (far) */
{
  const L = partners.filter(n => n.type === 'Local').sort((a, b) => b.budget - a.budget), ARMS = 5;
  const [a0, a1] = CFG.sectors.Local.map(rad), arms = Array.from({ length: ARMS }, () => []);
  L.forEach((n, i) => arms[i % ARMS].push(n));                          // round-robin keeps every stream balanced
  arms.forEach((arm, k) => {
    const centre = a0 + (a1 - a0) * (k + .5) / ARMS; let R = 400 + (k % 2) * 34, prev = null;
    arm.forEach(n => {
      if (prev) R += prev.r + n.r + 18;
      const ang = centre + .2 * (R - 300) / 500;                           // slight swirl, same direction as the links
      n.x = Math.cos(ang) * R; n.y = Math.sin(ang) * R; n.fixed = true; prev = n;
    });
  });
}
for (let it = 0; it < 500; it++) {
  partners.forEach(p => {
    if (p.fixed) return;
    const mid = (p.sa + p.sb) / 2, half = (p.sb - p.sa) / 2 * .96, d = Math.hypot(p.x, p.y);
    let ca = Math.atan2(p.y, p.x); const dd = Math.atan2(Math.sin(ca - mid), Math.cos(ca - mid));
    if (Math.abs(dd) > half) ca = mid + Math.sign(dd) * half;
    const nd = d + (p.tr - d) * .04; p.x = Math.cos(ca) * nd; p.y = Math.sin(ca) * nd;
  });
  for (let i = 0; i < D.nodes.length; i++) for (let j = i + 1; j < D.nodes.length; j++) {
    const a = D.nodes[i], b = D.nodes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, min = a.r + b.r + (a === ke || b === ke ? 28 : 9);
    if (d < min) {
      const k = (min - d) / 2, ux = dx / d, uy = dy / d;
      if (a !== ke && !a.fixed) { a.x -= ux * k; a.y -= uy * k; } if (b !== ke && !b.fixed) { b.x += ux * k; b.y += uy * k; }
    }
  }
}

/* ---- draw ---- */
let defs = `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe38a"/><stop offset=".5" stop-color="#d49a14"/><stop offset="1" stop-color="#f6d365"/></linearGradient>
<radialGradient id="kg"><stop offset="0" stop-color="#f6c945" stop-opacity=".35"/><stop offset="1" stop-color="#f6c945" stop-opacity="0"/></radialGradient>`;
let blobs = `<circle r="300" fill="url(#kg)"/>`, links = '';
CFG.order.forEach(t => {
  const g = partners.filter(n => n.type === t), cx = g.reduce((s, n) => s + n.x, 0) / g.length, cy = g.reduce((s, n) => s + n.y, 0) / g.length, c = CFG.colors[t];
  defs += `<radialGradient id="b${t[0]}${t[1]}"><stop offset="0" stop-color="${c}" stop-opacity=".16"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  blobs += `<circle cx="${cx}" cy="${cy}" r="${t === 'Local' ? 440 : 330}" fill="url(#b${t[0]}${t[1]})"/>`;
});
D.links.forEach(l => {
  const b = D.nodes.find(n => n.id === l.target), c = CFG.colors[b.type], k = CFG.curve;
  defs += `<linearGradient id="l${b.id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${b.x}" y2="${b.y}"><stop offset="0" stop-color="#c9a65a"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  links += `<path id="p${b.id}" class="link" pathLength="1" d="M0,0Q${b.x / 2 - b.y * k},${b.y / 2 + b.x * k} ${b.x},${b.y}" stroke="url(#l${b.id})" stroke-width="${(.6 + 1.7 * Math.pow(b.budget / maxB, .6)).toFixed(2)}" style="animation-delay:${b.rank * 14}ms"/>`;
});
D.nodes.forEach(n => { defs += `<clipPath id="c${n.id}">${shp(n.type === 'KE' ? '' : n.type, n.r - 4)}</clipPath>`; });
svg.innerHTML = `<defs>${defs}</defs><g id="root"><g>${blobs}</g><g>${links}</g><g id="nodes"></g></g>`;
const root = $('#root'), gNodes = $('#nodes');
partners.forEach(n => n.link = $('#p' + n.id));

D.nodes.forEach(n => {
  const isKE = n === ke, c = isKE ? 'url(#gold)' : CFG.colors[n.type], t = isKE ? '' : n.type, s = (n.r - (isKE ? 20 : 5)) * 2;
  const g = n.g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'node'); g.setAttribute('transform', `translate(${n.x},${n.y})`); g.tabIndex = 0;
  g.innerHTML = `<g class="body${isKE ? ' kebody' : ''}" style="animation-delay:${isKE ? 0 : 200 + n.rank * 14}ms">
    ${shp(t, n.r, `fill="#fff" stroke="${c}" stroke-width="${isKE ? 9 : 3.5}"`)}
    <text class="ini" style="font-size:${Math.max(9, n.r * .5)}px">${isKE ? 'KE' : initials(n.name)}</text>
    <image href="${n.img}" x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" clip-path="url(#c${n.id})" preserveAspectRatio="xMidYMid meet"/></g>`;
  const img = g.querySelector('image'), ini = g.querySelector('.ini');
  img.addEventListener('load', () => ini.remove()); img.addEventListener('error', () => img.remove());
  g.addEventListener('mouseenter', e => { tip(n, e); n.link && n.link.classList.add('hv'); });
  g.addEventListener('mousemove', e => tip(n, e));
  g.addEventListener('mouseleave', () => { $('#tip').hidden = true; n.link && n.link.classList.remove('hv'); });
  g.addEventListener('click', e => { e.stopPropagation(); select(n); });
  g.addEventListener('keydown', e => { if (e.key === 'Enter') select(n); });
  gNodes.appendChild(g);
});

/* ---- legend (click to filter) ---- */
const hidden = new Set();
CFG.order.slice().reverse().forEach(t => {
  const g = partners.filter(n => n.type === t), li = document.createElement('li');
  li.innerHTML = `<svg viewBox="-14 -14 28 28" width="34" height="34" fill="${CFG.colors[t]}">${shp(t, 11)}</svg><span><b>${t}</b><small>${CFG.desc[t]}</small></span>`;
  const toggle = () => { hidden.has(t) ? hidden.delete(t) : hidden.add(t); li.classList.toggle('off'); g.forEach(n => { n.g.classList.toggle('hide', hidden.has(t)); n.link.classList.toggle('hide', hidden.has(t)); }); };
  void toggle; // all types stay visible
  // = e => { if (e.key === 'Enter') toggle(); };
  $('#legend').appendChild(li);
});

/* ---- tooltip, selection ---- */
function tip(n, e) {
  const t = $('#tip'); t.hidden = false;
  t.innerHTML = `<b>${n.name}</b><br><small>${n === ke ? 'Programme owner' : n.type}</small><br>${CFG.showBudget ? usd(n.budget) + ' · ' : ''}${n.projects} project${n.projects > 1 ? 's' : ''}`;
  t.style.left = Math.min(e.clientX + 16, innerWidth - 256) + 'px'; t.style.top = e.clientY + 16 + 'px';
}
function select(n) {
  clearSel(); n.g.classList.add('on'); n.link && n.link.classList.add('on');
  const d = $('#detail'), isKE = n === ke, ini = isKE ? 'KE' : initials(n.name), c = isKE ? '#d49a14' : CFG.colors[n.type], B = CFG.showBudget;
  d.hidden = false; d.style.setProperty('--c', c);
  const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  d.innerHTML = `<button aria-label="Close">×</button>
    <div class="cbody"><div class="head"><div class="lg"><img src="${n.img}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${ini}'}))"></div>
    <div><div class="ty"><svg viewBox="-12 -12 24 24" width="14" height="14" fill="${c}">${shp(isKE ? '' : n.type, 9)}</svg>${isKE ? 'Programme owner' : n.type}</div><h2>${n.name}</h2></div></div>
    ${B ? `<div class="big"><small>Programme budget</small><b>${usd(n.budget)}</b></div>` : `<div class="big"><small>Projects</small><b>${n.projects}</b></div>`}
    ${B && !isKE ? `<div class="meter"><span style="width:${Math.max(3, n.budget / maxB * 100)}%"></span></div><div class="mlabel">${(n.budget / maxB * 100).toFixed(0)}% of the largest partner budget</div>` : ''}
    ${B ? `<div class="rows">${row('Projects', n.projects)}${row('Average per project', short(n.budget / n.projects))}${isKE ? '' : row('Budget rank', `#${n.rank} of ${partners.length}`) + row('Share of partner budget', (n.budget / totalB * 100).toFixed(1) + '%')}</div>` : ''}</div>`;
  d.querySelector('button').onclick = clearSel;
}
function clearSel() { svg.classList.remove('dim'); svg.querySelectorAll('.on').forEach(e => e.classList.remove('on')); $('#detail').hidden = true; }

/* ---- view: the viewBox fits the whole artwork (so screen and print match); wheel/drag zoom on top ---- */
{
  const xs = D.nodes.flatMap(n => [n.x - n.r, n.x + n.r]), ys = D.nodes.flatMap(n => [n.y - n.r, n.y + n.r]), pad = 40;
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
  svg.setAttribute('viewBox', `${x0} ${y0} ${Math.max(...xs) + pad - x0} ${Math.max(...ys) + pad - y0}`);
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