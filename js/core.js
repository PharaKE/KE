const SPEED = 45;   // flow speed, pixels per second
const WAIT = 1500;  // pause after the person stops moving (ms)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const player = document.getElementById('cp-player');

document.querySelectorAll('.flow').forEach(row => {
  const track = row.firstElementChild;
  const originals = [...track.children];
  // two extra copies so wide screens never show a gap
  for (let i = 0; i < 2; i++) originals.forEach(el => {
    const copy = el.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.tabIndex = -1;
    track.appendChild(copy);
  });
  const dir = row.classList.contains('right') ? -1 : 1;
  const size = () => track.children[originals.length].offsetLeft - track.children[0].offsetLeft;
  let pos = 0, last = 0, active = -WAIT, held = false, hover = false, dragged = false, x = 0, startX = 0;

  row.addEventListener('pointerdown', e => {
    dragged = false;
    held = true;
    x = startX = e.clientX;
  });
  window.addEventListener('pointermove', e => {
    if (!held || e.pointerType !== 'mouse') return;
    if (Math.abs(e.clientX - startX) > 5) dragged = true;
    row.scrollLeft -= e.clientX - x;
    x = e.clientX;
  });
  const release = () => { if (held) active = performance.now(); held = false; };
  window.addEventListener('pointerup', release);
  row.addEventListener('touchstart', () => held = true, { passive: true });
  row.addEventListener('touchend', release);
  row.addEventListener('touchcancel', release);
  row.addEventListener('pointerenter', e => hover = e.pointerType === 'mouse');
  row.addEventListener('pointerleave', () => hover = false);
  row.addEventListener('dragstart', e => e.preventDefault());
  row.addEventListener('click', e => { if (dragged) e.stopPropagation(); }, true);

  if (still) return;
  let visible = false;
  new IntersectionObserver(([en]) => visible = en.isIntersecting).observe(row);
  requestAnimationFrame(function tick(t) {
    const dt = Math.min(t - last, 50) / 1000;
    last = t;
    if (!visible) { requestAnimationFrame(tick); return; }
    const s = size();
    if (s > 0) {
      const moved = Math.abs(row.scrollLeft - pos) > 2;
      if (moved) active = t;
      if (moved || held) pos = row.scrollLeft;
      if (!held && !hover && !player.open && t - active > WAIT) pos += dir * SPEED * dt;
      if (pos < 1) pos += s;
      else if (pos > s + 1) pos -= s;
      row.scrollLeft = pos;
    }
    requestAnimationFrame(tick);
  });
});

/* video pop-up */
const frame = player.querySelector('.cp-frame');
const link = player.querySelector('a');
const videos = [...document.querySelectorAll('.cp-video:not([aria-hidden])')];
let current = 0;

// YouTube controls for the 15-second buttons
const api = document.createElement('script');
api.src = 'https://www.youtube.com/iframe_api';
document.head.appendChild(api);
let yt;

const controls = document.createElement('div');
controls.className = 'cp-controls';
controls.innerHTML = '<button data-step="-1" aria-label="Previous">‹<i> Previous</i></button><button data-seek="-15">↺ 15s</button><button data-seek="15">15s ↻</button><span></span><button data-step="1" aria-label="Next"><i>Next </i>›</button>';
link.innerHTML = '▶\uFE0E <i>Watch on </i>YouTube';   // \uFE0E stops phones showing an emoji
controls.appendChild(link);
player.appendChild(controls);

function play(i) {
  current = (i + videos.length) % videos.length;
  const { id, title } = videos[current].dataset;
  player.querySelector('.cp-bar b').textContent = title;
  controls.querySelector('span').textContent = (current + 1) + ' / ' + videos.length;
  link.href = 'https://www.youtube.com/watch?v=' + id;
  frame.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0&enablejsapi=1" title="YouTube video player" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  yt = window.YT && YT.Player ? new YT.Player(frame.firstElementChild) : null;
}

document.addEventListener('click', e => {
  const card = e.target.closest('.cp-video');
  if (!card) return;
  play(videos.findIndex(v => v.dataset.id === card.dataset.id));
  player.showModal();
});
controls.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button) return;
  const step = button.dataset.step;
  if (step) play(current + Number(step));
  const seek = Number(button.dataset.seek);
  if (seek && yt && yt.getCurrentTime) yt.seekTo(Math.max(0, yt.getCurrentTime() + seek), true);
});
player.querySelector('.cp-bar button').onclick = () => player.close();
player.onclick = e => { if (e.target === player) player.close(); };
player.addEventListener('close', () => frame.innerHTML = '');

/* 3D curve: videos turn toward the middle of the screen */
const stage = document.querySelector('.cp-stage .flow');
if (stage && !still) {
  const curve = () => {
    const mid = innerWidth / 2;
    stage.querySelectorAll('.cp-video').forEach(card => {
      const box = card.getBoundingClientRect();
      const d = Math.max(-1, Math.min(1, (box.left + box.width / 2 - mid) / mid));
      card.style.setProperty('--ry', (-32 * d).toFixed(1) + 'deg');
      card.style.setProperty('--sc', (1 - Math.abs(d) * 0.1).toFixed(3));
    });
  };
  stage.addEventListener('scroll', curve, { passive: true });
  window.addEventListener('resize', curve);
  curve();
}