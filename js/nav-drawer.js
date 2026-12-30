(function () {
  function init() {
    var nav = document.querySelector('.nav');
    var links = nav && nav.querySelector('.nav-links');
    var burger = nav && nav.querySelector('.hamburger');
    if (!links || !burger) return;

    var head = document.createElement('div');
    head.className = 'nav-drawer-head';
    var logo = nav.querySelector('.nav-logo');
    if (logo) {
      var copy = logo.cloneNode(true);
      copy.removeAttribute('id');
      copy.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
      head.appendChild(copy);
    }
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'nav-drawer-close';
    close.setAttribute('aria-label', 'Close menu');
    close.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    head.appendChild(close);
    links.insertBefore(head, links.firstChild);

    /* "Main Menu" label, bottom artwork and footer, same as the GEI sidebar */
    var label = document.createElement('div');
    label.className = 'nav-drawer-section';
    label.textContent = 'Main Menu';
    links.insertBefore(label, head.nextSibling);
    links.insertAdjacentHTML('beforeend',
      '<div class="sidebar-artwork"><img src="images/artwork_3.png" alt="" class="sidebar-artwork-img"></div>' +
      '<div class="sidebar-footer"><p>© 2026 All rights reserved <br>◉ Khmer Enterprise</p></div>');

    var overlay = document.createElement('div');
    overlay.className = 'nav-drawer-overlay';
    nav.appendChild(overlay);

    var wasOpen = false, oldOverflow = '';
    function set(open) {
      links.classList.toggle('open', open);
      burger.classList.toggle('open', open);
    }
    new MutationObserver(function () {
      var open = links.classList.contains('open');
      if (open === wasOpen) return;
      wasOpen = open;
      overlay.classList.toggle('active', open);
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
      if (open) { oldOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
      else { document.body.style.overflow = oldOverflow; }
    }).observe(links, { attributes: true, attributeFilter: ['class'] });

    /* capture phase: replaces the page's old hamburger handler, so it never toggles twice */
    document.addEventListener('click', function (e) {
      if (!burger.contains(e.target)) return;
      e.stopPropagation();
      e.preventDefault();
      set(!links.classList.contains('open'));
    }, true);
    close.addEventListener('click', function () { set(false); });
    overlay.addEventListener('click', function () { set(false); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.matchMedia('(min-width:769px)').addEventListener('change', function (m) { if (m.matches) set(false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();