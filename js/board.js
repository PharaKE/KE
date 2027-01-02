/* KE · Board of Trustees. Menu and language toggle come from aboutke.js. */
(function () {
  /* Show the expected file path if a photo can't load */
  document.querySelectorAll('.bt-photo img').forEach(img => {
    const fail = () => {
      const box = img.parentElement;
      if (box.classList.contains('missing')) return;
      box.classList.add('missing');
      box.append('Photo not found: ' + (img.getAttribute('src') || box.dataset.path));
    };
    img.addEventListener('error', fail);
    if (img.complete && !img.naturalWidth) fail();
  });

  /* Swap Board, Chairman, and CEO images when language toggles between EN and KH */
  const syncPhotos = () => {
    const isKh = document.body.classList.contains('lang-kh');
    document.querySelectorAll('.bt-photo img[data-kh-src]').forEach(img => {
      const nextSrc = isKh ? img.dataset.khSrc : img.dataset.enSrc;
      if (nextSrc && img.getAttribute('src') !== nextSrc) {
        img.parentElement.classList.remove('missing');
        img.setAttribute('src', nextSrc);
      }
    });
  };

  syncPhotos();
  new MutationObserver(syncPhotos).observe(document.body, {
    attributes: true,
    attributeFilter: ['class']
  });
})();

/* Staff photos in "Structure of KE".
   A browser can't list a folder, so likely file names are tried in turn, .webp first.
   For any other file name, set it in board.html, e.g. data-photo="2.webp". */
(function () {
  const DIR = 'uploads/profile/';
  const EXTS = ['webp', 'jpg', 'png', 'jpeg', 'gif', 'avif'];

  document.querySelectorAll('.org-person').forEach(card => {
    const name = card.dataset.name;
    const face = card.querySelector('.org-face');
    const img = face.querySelector('img');
    const [family, ...given] = name.split(' ');

    const bases = [...new Set([
      name,                                              // Moeu Phearom
      name.toLowerCase(),                                // moeu phearom
      name.replace(/\s+/g, ''),                          // MoeuPhearom
      name.replace(/\s+/g, '').toLowerCase(),            // moeuphearom
      (given.join('') + '.' + family).toLowerCase()      // phearom.moeu
    ])];

    const files = card.dataset.photo
      ? [card.dataset.photo]
      : EXTS.flatMap(ext => bases.map(base => base + '.' + ext));

    let i = 0;
    const next = () => {
      if (i < files.length) img.src = DIR + encodeURIComponent(files[i++]);
      else {
        img.remove();                                    // initials stay visible
        console.warn('No photo found for ' + name);
      }
    };
    img.addEventListener('load', () => face.classList.add('loaded'));
    img.addEventListener('error', next);
    next();
  });
})();