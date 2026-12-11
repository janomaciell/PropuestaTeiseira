// Listado de proyectos con filtros animados (GSAP Flip).

import { initSite } from './site.js';
import { loadPublishedProjects, projectCard } from './projects.js';
import { qs, qsa } from './utils/dom.js';

const grid = qs('[data-projects-grid]');
const countLabel = qs('[data-count-label]');
const empty = qs('[data-empty]');

const matchesFilter = (card, filter) =>
  filter === 'todos' || card.dataset.tipologia === filter || card.dataset.estado === filter;

function updateCount(visible) {
  countLabel.textContent = `${String(visible).padStart(2, '0')} proyectos`;
  empty.hidden = visible > 0;
}

function applyFilter(filter) {
  const cards = qsa('.project-card', grid);
  const animated = window.Flip && !document.documentElement.classList.contains('reduced-motion');
  const state = animated ? window.Flip.getState(cards) : null;

  cards.forEach((card) => { card.hidden = !matchesFilter(card, filter); });
  updateCount(cards.filter((card) => !card.hidden).length);

  if (!animated) return;
  window.Flip.from(state, {
    duration: 0.7,
    ease: 'power3.inOut',
    stagger: 0.03,
    absolute: true,
    onEnter: (els) => window.gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.6, delay: 0.15 }),
    onLeave: (els) => window.gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.4 }),
    onComplete: () => window.ScrollTrigger.refresh(),
  });
}

function initFilters() {
  const buttons = qsa('[data-filter]');
  buttons.forEach((button) => button.addEventListener('click', () => {
    buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    applyFilter(button.dataset.filter);
  }));
}

initSite(async () => {
  if (window.Flip) window.gsap.registerPlugin(window.Flip);
  const projects = await loadPublishedProjects();
  projects.forEach((project, index) => {
    const card = projectCard(project, index);
    card.dataset.reveal = 'fade';
    card.dataset.delay = String((index % 3) * 0.08);
    grid.append(card);
  });
  updateCount(projects.length);
  initFilters();
});
