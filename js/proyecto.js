// Ficha de obra: hero, rótulo técnico, memoria, galería con lightbox y siguiente proyecto.

import { initSite } from './site.js';
import { imgUrl, loadPublishedProjects, projectUrl } from './projects.js';
import { formatM2 } from './utils/format.js';
import { el, qs } from './utils/dom.js';

const field = (name) => qs(`[data-field="${name}"]`);

function renderNotFound() {
  qs('[data-project]').replaceChildren(
    el('section', { class: 'page-hero' }, [
      el('div', { class: 'container page-hero__inner' }, [
        el('p', { class: 'label', text: 'Proyecto no encontrado' }),
        el('h1', { class: 'title-lg', text: 'Este proyecto no existe o no está publicado.' }),
        el('a', { class: 'btn btn--ghost', href: 'proyectos.html', text: 'Ver todos los proyectos' }),
      ]),
    ]),
  );
}

function renderRotulo(project) {
  const rows = [
    ['Ubicación', project.ubicacion],
    ['Superficie', project.id === 'goleta-hercules' ? `+${formatM2(project.m2)}` : formatM2(project.m2)],
    ['Año', project.anio],
    ['Estado', project.estado],
    ['Tipología', project.tipologia],
    ['Plantas', project.plantas],
    ['Estructura', project.estructura],
  ];
  qs('tbody', field('rotulo')).replaceChildren(
    ...rows.map(([label, value]) => el('tr', {}, [el('th', { scope: 'row', text: label }), el('td', { text: value || '—' })])),
  );
}

function renderGallery(project, openLightbox) {
  const images = [{ src: project.portada, alt: project.portadaAlt }, ...project.galeria];
  qs('[data-gallery]').replaceChildren(...images.map((image, index) => el('li', { class: 'gallery__item' }, [
    el('button', { class: 'gallery__btn', type: 'button', 'aria-label': `Ampliar imagen: ${image.alt}`, onclick: () => openLightbox(index) }, [
      el('div', { class: 'media', 'data-reveal': 'clip', dataset: { delay: String((index % 3) * 0.1) } }, [
        el('img', { src: imgUrl(image.src, 900), alt: image.alt, width: '900', height: '675', loading: 'lazy', decoding: 'async' }),
      ]),
    ]),
  ])));
  return images;
}

function initLightbox() {
  const dialog = qs('[data-lightbox]');
  const img = qs('[data-lightbox-img]');
  const caption = qs('[data-lightbox-caption]');
  let images = [];
  let current = 0;

  const show = (index) => {
    current = (index + images.length) % images.length;
    img.src = imgUrl(images[current].src, 1800);
    img.alt = images[current].alt;
    caption.textContent = `${String(current + 1).padStart(2, '0')} / ${String(images.length).padStart(2, '0')} — ${images[current].alt}`;
  };

  qs('[data-lightbox-close]').addEventListener('click', () => dialog.close());
  qs('[data-lightbox-prev]').addEventListener('click', () => show(current - 1));
  qs('[data-lightbox-next]').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
  dialog.addEventListener('click', (event) => { if (event.target === dialog || event.target.matches('.lightbox__figure')) dialog.close(); });

  return {
    setImages: (list) => { images = list; },
    open: (index) => { show(index); dialog.showModal(); },
  };
}

function renderNext(projects, index) {
  const next = projects[(index + 1) % projects.length];
  qs('[data-next]').replaceChildren(
    el('a', { class: 'next-project__link', href: projectUrl(next), 'data-cursor': true }, [
      el('div', { class: 'container next-project__inner' }, [
        el('span', { class: 'label label--accent', text: 'Siguiente proyecto' }),
        el('span', { class: 'title-xl next-project__title', text: `${next.titulo} →` }),
        el('span', { class: 'coords', text: `${next.localidad} · ${next.tipologia} · ${next.anio}` }),
      ]),
      el('div', { class: 'next-project__bg media', 'aria-hidden': 'true' }, [
        el('img', { src: imgUrl(next.portada, 1600), alt: '', width: '1600', height: '900', loading: 'lazy' }),
      ]),
    ]),
  );
}

async function renderProject() {
  const id = new URLSearchParams(location.search).get('id');
  const projects = await loadPublishedProjects();
  const index = projects.findIndex((project) => project.id === id);
  if (index === -1) return renderNotFound();
  const project = projects[index];

  document.title = `${project.titulo} · Teisceira + Claverie`;
  qs('meta[name="description"]').setAttribute('content', `${project.titulo}, ${project.ubicacion}. ${project.resumen}`);
  field('titulo').textContent = project.titulo;
  field('resumen').textContent = project.resumen;
  field('index').textContent = `${String(index + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;
  field('hoja').textContent = String(index + 1).padStart(2, '0');
  field('portada').closest('.project-cover').classList.toggle('project-cover--vertical', Boolean(project.portadaVertical));
  field('portada').append(el('img', { src: imgUrl(project.portada, 2000), alt: project.portadaAlt, width: '2000', height: '1125', fetchpriority: 'high' }));
  field('texto').replaceChildren(...project.texto.map((paragraph) => el('p', { text: paragraph })));
  field('demo').hidden = !project.demo;

  renderRotulo(project);
  const lightbox = initLightbox();
  lightbox.setImages(renderGallery(project, (i) => lightbox.open(i)));
  renderNext(projects, index);
}

initSite(renderProject);
