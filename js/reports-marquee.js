/* Edit, add or remove reports here. Row 1: annual reports. Row 2: everything else. */
(function(){
const REPORTS=[
{"type": "annual", "title": "KE Annual Report 2025", "subtitle": "Khmer Enterprise — English Edition", "description": "The latest annual report documenting KE's achievements, programme outcomes, SME development initiatives, and ecosystem building efforts in 2025.", "external_url": "https://drive.google.com/file/d/18nDbXhe4aS1SJKGtUYRfSb54eLRam3G-/view?usp=sharing", "cover_image": "uploads/covers/KE-Anual-Report-Cover 2025 EN.png", "publisher": "Khmer Enterprise", "lang": "en", "year": 2025, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2025", "subtitle": "Khmer Enterprise — Khmer Edition", "description": "របាយការណ៍ប្រចាំឆ្នាំ ២០២៥ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។", "external_url": "https://drive.google.com/file/d/1HZs8V45b3Q3S0cSYT62K9Ewjm5Sc7dnA/view?usp=sharing", "cover_image": "uploads/covers/KE-Anual-Report-Cover 2025 KH.png", "publisher": "Khmer Enterprise", "lang": "kh", "year": 2025, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2024", "subtitle": "Khmer Enterprise — English Edition", "description": "The latest annual report documenting KE's achievements, programme outcomes, SME development initiatives, and ecosystem building efforts in 2024.", "external_url": "https://drive.google.com/file/d/1V91mAOdN5Dn29hF80OXB2UbJq-zvp9xK/view?usp=sharing", "cover_image": "uploads/covers/KE_Annual_report24_EN.png", "publisher": "Khmer Enterprise", "lang": "en", "year": 2024, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2024", "subtitle": "Khmer Enterprise — Khmer Edition", "description": "របាយការណ៍ប្រចាំឆ្នាំ ២០២៤ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។", "external_url": "https://drive.google.com/file/d/17JhfKmpZHsKwpMb0-a68QYQTYjh2I5UE/view?usp=sharing", "cover_image": "uploads/covers/KE_Annual_report24_KH.png", "publisher": "Khmer Enterprise", "lang": "kh", "year": 2024, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2023", "subtitle": "Khmer Enterprise — English Edition", "description": "Annual performance report highlighting KE's programmes, impact metrics, entrepreneur support statistics, and strategic highlights for 2023.", "external_url": "https://drive.google.com/file/d/1QgQJIh64yajnQLlDOyTkSYxhg90NpkvJ/view?usp=sharing", "cover_image": "uploads/covers/KE_Annual_report23_EN.png", "publisher": "Khmer Enterprise", "lang": "en", "year": 2023, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2023", "subtitle": "Khmer Enterprise — Khmer Edition", "description": "របាយការណ៍ប្រចាំឆ្នាំ ២០២៣ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។", "external_url": "https://drive.google.com/file/d/10Fk1oDga6f3v-fgQ8X-Jlyj7bk_c6la9/view?usp=sharing", "cover_image": "uploads/covers/KE_Annual_report23_KH.png", "publisher": "Khmer Enterprise", "lang": "kh", "year": 2023, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2022", "subtitle": "Khmer Enterprise — English Edition", "description": "Annual performance report highlighting KE's programmes, impact metrics, entrepreneur support statistics, and strategic highlights for 2022.", "external_url": "https://drive.google.com/file/d/1orVsYDaewkMCU_vFyczAELJ-db85_74a/view?usp=sharing", "cover_image": "uploads/covers/KE-Anual-Report-Cover 2022 EN.png", "publisher": "Khmer Enterprise", "lang": "en", "year": 2022, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2022", "subtitle": "Khmer Enterprise — Khmer Edition", "description": "របាយការណ៍ប្រចាំឆ្នាំ ២០២២ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។", "external_url": "https://drive.google.com/file/d/1v_oYPUCucfIFH6QoNTunOX_6j7C88HMz/view?usp=sharing", "cover_image": "uploads/covers/KE-Anual-Report-Cover 2022 KH.png", "publisher": "Khmer Enterprise", "lang": "kh", "year": 2022, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2021", "subtitle": "Khmer Enterprise — English Edition", "description": "Annual performance report highlighting KE's programmes, impact metrics, entrepreneur support statistics, and strategic highlights for 2021.", "external_url": "https://drive.google.com/file/d/1uE3naRuxqDc-ZRkigCxdBc9shoV3Ieaq/view?usp=sharing", "cover_image": "uploads/covers/KE-Anual-Report-Cover 2021 EN.png", "publisher": "Khmer Enterprise", "lang": "en", "year": 2021, "is_featured": false},
{"type": "annual", "title": "KE Annual Report 2021", "subtitle": "Khmer Enterprise — Khmer Edition", "description": "របាយការណ៍ប្រចាំឆ្នាំ ២០២១ ដែលបង្ហាញពីសមិទ្ធផល និងផែនការនៃ Khmer Enterprise ក្នុងការគាំទ្រ SMEs ។", "external_url": "https://drive.google.com/file/d/1SFkh1sM9EtEYEPjcUnePTUu4T8RDCGuE/view?usp=sharing", "cover_image": "uploads/covers/KE-Anual-Report-Cover 2021 KH.png", "publisher": "Khmer Enterprise", "lang": "kh", "year": 2021, "is_featured": false},
{"type": "research", "title": "SNA of Cambodia Ecosystem 2021", "subtitle": "Social Network Analysis — Baseline", "description": "The foundational social network analysis study of Cambodia's SME and entrepreneurship ecosystem, establishing baseline network metrics and connectivity patterns.", "external_url": "https://drive.google.com/file/d/1gYR9-cZ_pBzRVwo-uRdJtRkgoiqXldZa/view?usp=sharing", "cover_image": "uploads/covers/SNA_ECO_report21.png", "publisher": "Khmer Enterprise", "lang": null, "year": 2021, "is_featured": false},
{"type": "research", "title": "SNA of Cambodia Ecosystem 2024", "subtitle": "Social Network Analysis — Latest Edition", "description": "The latest social network analysis of Cambodia's entrepreneurial ecosystem, tracking changes since 2021 and providing updated network maps across Phnom Penh, Siem Reap, and Battambang.", "external_url": "https://drive.google.com/file/d/1OLshS4QRFwRIjCaQGHA6-cHKYcsj57Za/view?usp=sharing", "cover_image": "uploads/covers/SNA_ECO_report24.png", "publisher": "Khmer Enterprise", "lang": null, "year": 2024, "is_featured": false},
{"type": "research", "title": "Entrepreneurial Ecosystem Roadmap", "subtitle": "EER — Cambodia", "description": "A strategic roadmap outlining key pillars and priorities for strengthening Cambodia's entrepreneurial ecosystem. Covers policy recommendations, ESO capacity, and SME support frameworks.", "external_url": "https://drive.google.com/file/d/1H1RzuiUfCTbEGkwBCVkzIHoFBXLEC4t1/view?usp=sharing", "cover_image": "uploads/covers/EER_report.png", "publisher": "Khmer Enterprise", "lang": null, "year": null, "is_featured": false},
{"type": "research", "title": "3EI-Annual Report 2025", "subtitle": "Enhancing Entrepreneurial Ecosystem and Investment", "description": "The 3Ei project connected Cambodia's entrepreneurs and support organizations, forming many new partnerships. Supported small businesses grew their revenue by 37% on average, but raising investment was still hard. Moving forward, the focus is on helping more businesses become ready for funding.", "external_url": "https://drive.google.com/file/d/1ygWG_uKdMdpvUV_tLGDJm3zIauWYR11Y/view?usp=sharing", "cover_image": "uploads/covers/3EI 2025 Cover.png", "publisher": "KE & Partners", "lang": null, "year": 2025, "is_featured": false},
{"type": "global", "title": "Global Entrepreneurship Index 2025", "subtitle": "Opinium — Global Benchmarking", "description": "A comprehensive global index benchmarking entrepreneurship conditions, ecosystem strength, and startup activity across countries. Provides context for Cambodia's position in the global landscape.", "external_url": "https://drive.google.com/file/d/1pSzqsyRh2bjxQMQbYwstn0Z_0nsOPIGi/view?usp=sharing", "cover_image": "uploads/covers/Opinium_GEI_report.png", "publisher": "Opinium Research", "lang": null, "year": 2025, "is_featured": false},
{"type": "global", "title": "Global Entrepreneurship Index 2026", "subtitle": "Opinium — Global Benchmarking", "description": "A 2026 global index benchmarking entrepreneurship conditions. Provides context for Cambodia's position in the global landscape.", "external_url": "https://drive.google.com/file/d/1ak0wfp8xMGVHQWyI3ghA6_x1KBeW44dF/view?usp=sharing", "cover_image": "uploads/covers/Opinium_GEI_report_2026.png", "publisher": "Opinium Research", "lang": null, "year": 2026, "is_featured": false}
];
// same card markup as the report page
function cards(list){
    return list.map((item, i) => {
        const isFeatured = item.is_featured;
        const stagger    = `stagger-${(i % 4) + 1}`;
        const yearBadge  = item.year
            ? `<div class="year-badge ${item.type} ${item.year >= 2024 ? 'new' : ''}">${item.year}</div>`
            : '';
        const featuredBadge = isFeatured
            ? `<div class="featured-badge">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                Featured
               </div>`
            : '';
        const langBadge = item.lang
            ? `<span class="report-lang ${item.lang}">${item.lang.toUpperCase()}</span>`
            : `<span class="report-format pdf">
                <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>
                PDF
               </span>`;
        const tagLabel = item.type === 'annual'   ? 'Annual Report'
                       : item.type === 'research' ? 'Research'
                       : 'Global Index';
        const publisherDotClass = item.type === 'annual' ? 'annual'
                                : item.type === 'global' ? 'global' : '';
        const readBtnClass = item.type === 'annual' ? 'annual'
                           : item.type === 'global' ? 'global' : '';
        const descClass = item.lang === 'kh' ? 'report-desc report-desc-kh' : 'report-desc';

        return `
        <div class="report-card ${isFeatured ? 'featured' : ''}"
             data-category="${item.type}"
             data-year="${item.year || ''}"
             data-title="${item.title}">
          <div class="report-card-inner">
            <div class="report-cover">
              <img src="${item.cover_image}" alt="${item.title} cover" loading="lazy" />
              <div class="report-cover-overlay">
                <a class="report-cover-btn" href="${item.external_url}" target="_blank" rel="noopener">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                  Read Report
                </a>
              </div>
              ${yearBadge}
              ${featuredBadge}
            </div>
            <div class="report-body">
              <div class="report-meta-row">
                <span class="report-tag ${item.type}">${tagLabel}</span>
                ${langBadge}
              </div>
              <div class="report-title">${item.title}</div>
              <div class="report-subtitle">${item.subtitle || ''}</div>
              <div class="${descClass}">${item.description || ''}</div>
              <div class="report-footer">
                <div class="report-org">
                  <div class="report-org-dot ${publisherDotClass}"></div>
                  ${item.publisher || 'Khmer Enterprise'}
                </div>
                <a class="report-read-btn ${readBtnClass}" href="${item.external_url}" target="_blank" rel="noopener">
                  Read
                  <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                </a>
              </div>
            </div>
          </div>
        </div>`;
    }).join('');
}
[REPORTS.filter(r=>r.type==='annual'),REPORTS.filter(r=>r.type!=='annual')].forEach((list,i)=>{
  const track=document.getElementById('rm-row-'+(i+1));
  const html=cards(list);
  track.innerHTML=html+html; // second copy makes the loop seamless
  [...track.children].slice(list.length).forEach(c=>{
    c.setAttribute('aria-hidden','true');
    c.querySelectorAll('a').forEach(a=>a.tabIndex=-1);
  });
});
})();

// Wrap every report cover in a 3D book, including cards added later by report.js
(function () {
  const grid = document.querySelector('.rm-section');
  function makeBooks() {
    grid.querySelectorAll('.report-cover img').forEach(img => {
      if (img.closest('.book, .report-cover-overlay')) return;
      const book = document.createElement('div');
      book.className = 'book';
      img.replaceWith(book);
      const hinge = document.createElement('span');
      hinge.className = 'book-hinge';
      book.append(img, hinge);
    });
  }
  new MutationObserver(makeBooks).observe(grid, { childList: true, subtree: true });
  makeBooks();
})();


// Auto flow + drag / swipe
document.querySelectorAll('.rm-row').forEach(row => {
  const track = row.firstElementChild;
  const dir = row.classList.contains('rm-right') ? -1 : 1;
  const SPEED = 70;    // pixels per second
  const WAIT = 1500;   // pause after they stop moving (ms)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = () => track.children[track.children.length / 2].offsetLeft - track.children[0].offsetLeft;
  let pos = dir < 0 ? loop() : 1, last = 0, active = -WAIT;
  let held = false, hover = false, dragged = false, x = 0, startX = 0;
  row.scrollLeft = pos;

  // mouse drag (phones swipe on their own)
  row.addEventListener('pointerdown', e => {
    dragged = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    held = true; x = startX = e.clientX;
  });
  window.addEventListener('pointermove', e => {
    if (!held || e.pointerType !== 'mouse') return;
    if (Math.abs(e.clientX - startX) > 5) { dragged = true; row.classList.add('dragging'); }
    row.scrollLeft -= e.clientX - x;
    x = e.clientX;
  });
  const release = () => { held = false; active = performance.now(); row.classList.remove('dragging'); };
  window.addEventListener('pointerup', release);
  row.addEventListener('touchstart', () => held = true, { passive: true });
  row.addEventListener('touchend', release);
  row.addEventListener('touchcancel', release);
  row.addEventListener('pointerenter', e => hover = e.pointerType === 'mouse');
  row.addEventListener('pointerleave', () => hover = false);
  row.addEventListener('dragstart', e => e.preventDefault());
  // don't open a report when they were only dragging
  row.addEventListener('click', e => { if (dragged) e.preventDefault(); }, true);

  if (still) return;
  requestAnimationFrame(function tick(t) {
    const dt = Math.min(t - last, 50) / 1000;
    last = t;
    const moved = Math.abs(row.scrollLeft - pos) > 2;
    if (moved) active = t;
    if (moved || held) pos = row.scrollLeft;
    let next = pos;
    if (!held && !hover && t - active > WAIT && !row.querySelector(':focus-visible')) next += dir * SPEED * dt;
    const size = loop();
    if (next < 1) next += size;
    else if (next >= size + 1) next -= size;
    if (next !== pos) row.scrollLeft = pos = next;
    requestAnimationFrame(tick);
  });
});