/* Makes .art-item float up and come back from the bottom.
   Load after js/art-pattern.js. */
(() => {
  const SPEED = 25; // pixels per second (bigger = faster)

  function float(box) {
    const items = [...box.querySelectorAll('.art-item')];
    items.forEach(el => el.classList.remove('floating')); // back to original spots

    const height = box.clientHeight;
    if (!height || !items.length) return;

    const size = Math.max(...items.map(el => el.offsetHeight));

    // find the rows (tops that are close together count as one row)
    const rows = [];
    items.map(el => el.offsetTop).sort((a, b) => a - b).forEach(top => {
      if (!rows.length || top - rows[rows.length - 1] > size / 2) rows.push(top);
    });
    const gap = rows.length > 1
      ? (rows[rows.length - 1] - rows[0]) / (rows.length - 1)
      : height + size;

    // loop length is a whole number of rows, so rows never pile up
    const loop = Math.max(rows.length, Math.ceil((height + size) / gap)) * gap;
    const duration = loop / SPEED;

    items.forEach(el => {
      const progress = (((loop - size - el.offsetTop) / loop) % 1 + 1) % 1;

      el.style.setProperty('--from', loop - size + 'px');
      el.style.setProperty('--size', size + 'px');
      el.style.setProperty('--duration', duration + 's');
      el.style.setProperty('--delay', -progress * duration + 's');
      el.classList.add('floating');
    });
  }

  const seen = new WeakSet();
  const resize = new ResizeObserver(entries => entries.forEach(e => float(e.target)));

  // picks up artwork even if it is created after this script runs
  function scan(changes = []) {
    document.querySelectorAll('.art-pattern').forEach(box => {
      if (!seen.has(box)) {
        seen.add(box);
        resize.observe(box); // runs float() now and on every resize
      } else if (changes.some(c => c.target === box)) {
        float(box); // items were rebuilt
      }
    });
  }

  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();