// Utilidades de proyectos compartidas por home, listado y ficha.

import { load } from './utils/store.js';
import { el } from './utils/dom.js';

/** Agrega parámetros de tamaño a las imágenes de Unsplash; las locales quedan igual. */
export function imgUrl(src, width = 1200) {
  if (!src) return '';
  if (src.startsWith('data:') || !src.includes('images.unsplash.com')) return src;
  return `${src}?w=${width}&q=70&auto=format&fit=crop`;
}

export async function loadPublishedProjects() {
  const projects = await load('proyectos');
  return projects.filter((project) => project.publicado);
}

export const projectUrl = (project) => `proyecto.html?id=${encodeURIComponent(project.id)}`;

/** Tarjeta de proyecto (todo con textContent). */
export function projectCard(project, index, { width = 900 } = {}) {
  const status = project.estado === 'En obra'
    ? el('span', { class: 'tag tag--live', text: 'En obra' })
    : el('span', { class: 'tag', text: project.estado });

  return el('article', { class: 'project-card', dataset: { tipologia: project.tipologia, estado: project.estado } }, [
    el('a', { class: 'project-card__link', href: projectUrl(project), 'aria-label': `${project.titulo}, ${project.localidad}`, 'data-cursor': true }, [
      el('div', { class: 'media project-card__media' }, [
        el('img', { src: imgUrl(project.portada, width), alt: project.portadaAlt, width: '900', height: '1125', loading: 'lazy', decoding: 'async' }),
      ]),
      el('div', { class: 'project-card__meta' }, [
        el('span', { class: 'num', text: String(index + 1).padStart(2, '0') }),
        el('h3', { class: 'project-card__title', text: project.titulo }),
        el('p', { class: 'project-card__sub', text: `${project.localidad} · ${project.tipologia} · ${project.anio}` }),
        el('div', { class: 'project-card__tags' }, [status, project.demo ? el('span', { class: 'tag tag--demo', text: 'Ejemplo' }) : null]),
      ]),
    ]),
  ]);
}
