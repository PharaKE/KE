/* Artwork pattern: staggered rows, ~6 per row on PC, fewer on mobile */
(function () {
  function build(art) {
    var w = art.offsetWidth, h = art.offsetHeight;
    if (!w || !h) return;
    var mobile = w < 560;
    var cols = mobile ? 3 : w < 900 ? 4 : 6;
    var step = w / cols;                       // horizontal spacing
    var size = Math.max(90, Math.min(112, step * (mobile ? .60 : .90)));
    var rowH = step * (mobile ? .85 : .7);                     // vertical spacing
    var rows = Math.ceil(h / rowH) + 1;
    var frag = document.createDocumentFragment();

    for (var r = 0; r < rows; r++) {
      var odd = r % 2 === 1;                   // contrast: odd rows shift half a step
      var count = odd ? cols + 1 : cols;
      for (var c = 0; c < count; c++) {
        var cx = odd ? c * step : (c + .5) * step;
        var el = document.createElement('span');
        el.className = 'art-item';
        el.style.width = el.style.height = size + 'px';
        el.style.left = (cx - size / 2) + 'px';
        el.style.top  = (r * rowH + (rowH - size) / 2) + 'px';
        frag.appendChild(el);
      }
    }
    art.textContent = '';
    art.appendChild(frag);
  }

  function attach(host) {
    if (host.querySelector(':scope > .art-pattern')) return;
    var art = document.createElement('div');
    art.className = 'art-pattern';
    art.setAttribute('aria-hidden', 'true');
    host.insertBefore(art, host.firstChild);

    var last = '';
    function run() {
      var key = art.offsetWidth + 'x' + art.offsetHeight;
      if (key === last) return;
      last = key; build(art);
    }
    if ('ResizeObserver' in window) new ResizeObserver(run).observe(art);
    else { run(); window.addEventListener('resize', run); }
    run();
  }

  function init() {
    document.querySelectorAll('footer.footer, .rp-inner').forEach(attach);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();