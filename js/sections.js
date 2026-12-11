// Bloques reutilizables entre páginas: sedes y diagrama de proceso.

import { SEDES } from './config.js';
import { el, qsa } from './utils/dom.js';

export function renderSedes(container) {
  if (!container) return;
  SEDES.forEach((sede, index) => {
    container.append(el('article', { class: 'sede-card', 'data-reveal': 'fade', dataset: { delay: String(index * 0.12) } }, [
      el('span', { class: 'num', text: `0${index + 1}` }),
      el('h3', { class: 'title-md', text: sede.nombre }),
      el('p', { class: 'sede-card__address', text: `${sede.direccion}, ${sede.ciudad}` }),
      el('p', { class: 'coords', text: sede.coords }),
      el('a', { class: 'link-line', href: sede.link, target: '_blank', rel: 'noopener', text: 'Cómo llegar →' }),
    ]));
  });
}

/** Dibuja la línea del proceso y enciende cada paso al scrollear. */
export function animateProcess(list) {
  if (!list) return;
  const steps = qsa('.process__step', list);
  if (document.documentElement.classList.contains('reduced-motion')) {
    list.style.setProperty('--progress', 1);
    steps.forEach((step) => step.classList.add('is-active'));
    return;
  }
  window.ScrollTrigger.create({
    trigger: list,
    start: 'top 75%',
    end: 'bottom 45%',
    scrub: 0.5,
    onUpdate: ({ progress }) => {
      list.style.setProperty('--progress', progress.toFixed(3));
      steps.forEach((step, index) => step.classList.toggle('is-active', progress >= index / steps.length));
    },
  });
}
