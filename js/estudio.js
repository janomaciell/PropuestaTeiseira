// Estudio: carruseles "Conocé a…" estilo Instagram y timeline animada.

import { initSite } from './site.js';
import { qs, qsa } from './utils/dom.js';

function initCarousel(name) {
  const viewport = qs(`[data-carousel="${name}"]`);
  const slides = qsa('.slide', viewport);
  const count = qs(`[data-carousel-count="${name}"]`);
  const total = String(slides.length).padStart(2, '0');

  const currentIndex = () => {
    const left = viewport.scrollLeft;
    return slides.reduce((best, slide, index) =>
      Math.abs(slide.offsetLeft - slides[0].offsetLeft - left) < Math.abs(slides[best].offsetLeft - slides[0].offsetLeft - left) ? index : best, 0);
  };
  const goTo = (index) => {
    const target = slides[Math.max(0, Math.min(slides.length - 1, index))];
    viewport.scrollTo({ left: target.offsetLeft - slides[0].offsetLeft, behavior: 'smooth' });
  };

  viewport.addEventListener('scroll', () => {
    count.textContent = `${String(currentIndex() + 1).padStart(2, '0')} / ${total}`;
  }, { passive: true });
  qs(`[data-carousel-prev="${name}"]`).addEventListener('click', () => goTo(currentIndex() - 1));
  qs(`[data-carousel-next="${name}"]`).addEventListener('click', () => goTo(currentIndex() + 1));
  viewport.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') goTo(currentIndex() + 1);
    if (event.key === 'ArrowLeft') goTo(currentIndex() - 1);
  });
}

function animateTimeline() {
  const list = qs('[data-timeline]');
  if (document.documentElement.classList.contains('reduced-motion')) {
    list.style.setProperty('--progress', 1);
    return;
  }
  window.ScrollTrigger.create({
    trigger: list,
    start: 'top 70%',
    end: 'bottom 60%',
    scrub: 0.5,
    onUpdate: ({ progress }) => list.style.setProperty('--progress', progress.toFixed(3)),
  });
}

initSite(() => {
  initCarousel('guillermo');
  initCarousel('agustina');
}).then(animateTimeline);
