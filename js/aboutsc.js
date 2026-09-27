/* ════════════════════════════════
   SC · About Swisscontact — aboutsc.js
════════════════════════════════ */

/* ── Nav scroll shadow ── */
const nav = document.getElementById('main-nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

/* ── Mobile hamburger ── */
function toggleMenu() {
  const links = document.getElementById('nav-links');
  const burger = document.getElementById('hamburger');
  links.classList.toggle('open');
  burger.classList.toggle('open');
}

/* ── Language toggle ── */
let currentLang = localStorage.getItem('ke-lang') || 'en';

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('ke-lang', lang);
  document.body.classList.toggle('lang-kh', lang === 'kh');

  const enBtn = document.querySelector('.lang-option-en');
  const khBtn = document.querySelector('.lang-option-kh');
  if (enBtn) enBtn.classList.toggle('active', lang === 'en');
  if (khBtn) khBtn.classList.toggle('active', lang === 'kh');

  document.querySelectorAll('[data-en]').forEach(el => {
    const text = lang === 'kh' ? el.getAttribute('data-kh') : el.getAttribute('data-en');
    if (text) el.textContent = text;
  });
}

function toggleLanguage() {
  applyLanguage(currentLang === 'en' ? 'kh' : 'en');
}

applyLanguage(currentLang);

/* ── AOS (Animate on Scroll) ── */
function initAOS() {
  const items = document.querySelectorAll('[data-aos]');
  if (!items.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = parseInt(el.getAttribute('data-aos-delay') || '0', 10);
        setTimeout(() => el.classList.add('aos-animate'), delay);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  items.forEach(el => observer.observe(el));
}

document.addEventListener('DOMContentLoaded', initAOS);

/* ── Add extra mid-ring satellites via JS (for 4 mid icons) ── */
document.addEventListener('DOMContentLoaded', function() {
  const emblem = document.querySelector('.ake-hero-emblem');
  if (!emblem) return;

  // Check if mid-3 and mid-4 already exist
  if (!document.querySelector('.emblem-orbit-mid-3')) {
    // We need to add 2 more mid orbits (mid-3 and mid-4)
    // They use the same structure as mid-1 and mid-2
    const midOrbits = [
      { className: 'emblem-orbit-mid-3', rotation: 180, icon: 'images/swiss-Sustainable Agriculture.png', alt: 'Sustainable Agriculture' },
      { className: 'emblem-orbit-mid-4', rotation: 270, icon: 'images/swiss-Trade.png', alt: 'Trade' }
    ];

    midOrbits.forEach(orbit => {
      const div = document.createElement('div');
      div.className = `emblem-orbit ${orbit.className}`;
      div.style.transform = `rotate(${orbit.rotation}deg)`;

      const satellite = document.createElement('div');
      satellite.className = 'emblem-satellite emblem-satellite-mid';

      const img = document.createElement('img');
      img.src = orbit.icon;
      img.alt = orbit.alt;

      satellite.appendChild(img);
      div.appendChild(satellite);
      emblem.appendChild(div);
    });
  }
});