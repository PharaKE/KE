/* KE · Board of Trustees. Menu and language toggle come from aboutke.js. */
(function () {
  /* Show the expected file path if a photo can't load */
  document.querySelectorAll('.bt-photo img').forEach(img => {
    const fail = () => {
      const box = img.parentElement;
      if (box.classList.contains('missing')) return;
      box.classList.add('missing');
      box.append('Photo not found: ' + box.dataset.path);
    };
    img.addEventListener('error', fail);
    if (img.complete && !img.naturalWidth) fail();
  });
})();