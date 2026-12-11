// Home: obras destacadas con scroll horizontal pinneado, sedes y proceso.

import { animateProcess, renderSedes } from './sections.js';
import { initSite } from './site.js';
import { loadPublishedProjects, projectCard } from './projects.js';
import { el, qs } from './utils/dom.js';

async function renderWorks() {
  const track = qs('[data-works-track]');
  const projects = (await loadPublishedProjects()).filter((project) => project.destacado);
  projects.forEach((project, index) => track.append(el('li', { class: 'works__item' }, [projectCard(project, index)])));
  track.append(el('li', { class: 'works__item works__item--more' }, [
    el('a', { class: 'works__more', href: 'proyectos.html', 'data-cursor': true }, [
      el('span', { class: 'label', text: `${String(projects.length).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}` }),
      el('span', { class: 'title-md', text: 'Ver todos los proyectos →' }),
    ]),
  ]));
}

function pinWorks() {
  if (document.documentElement.classList.contains('reduced-motion')) return;
  const gsap = window.gsap;
  const track = qs('[data-works-track]');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 768px)', () => {
    const distance = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.works',
        pin: '.works__pin',
        start: 'top top',
        end: () => `+=${distance()}`,
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
  });
}

initSite(async () => {
  await renderWorks();
  renderSedes(qs('[data-sedes]'));
}).then(() => {
  pinWorks();
  animateProcess(qs('[data-process]'));
  window.ScrollTrigger?.refresh();
});
