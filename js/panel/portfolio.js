// Portfolio: publicar/ocultar, destacar en la home y reordenar proyectos.
// Impacta directamente en proyectos.html y en la home (mismo store).

import { load, save } from '../utils/store.js';
import { el } from '../utils/dom.js';
import { siteUrl } from './ui.js';

const thumb = (src) => siteUrl(src.includes('unsplash') ? `${src}?w=160&q=60&auto=format&fit=crop` : src);

function toggle(label, checked, onChange) {
  const box = el('input', { type: 'checkbox', checked });
  box.addEventListener('change', () => onChange(box.checked));
  return el('label', { class: 'switch' }, [box, el('span', { class: 'switch__track', 'aria-hidden': 'true' }), label]);
}

export async function renderPortfolio(container, { toast, rerender }) {
  const proyectos = await load('proyectos');

  const persist = (list, message) => {
    save('proyectos', list);
    toast(message);
    rerender();
  };
  const update = (id, changes, message) => persist(proyectos.map((p) => (p.id === id ? { ...p, ...changes } : p)), message);
  const moveBy = (index, delta) => {
    const list = [...proyectos];
    const [item] = list.splice(index, 1);
    list.splice(index + delta, 0, item);
    persist(list, 'Orden actualizado');
  };

  const items = proyectos.map((project, index) => el('li', { class: `pf-item${project.publicado ? '' : ' is-hidden'}` }, [
    el('div', { class: 'pf-item__order' }, [
      el('button', { type: 'button', 'aria-label': `Subir ${project.titulo}`, text: '↑', disabled: index === 0, onclick: () => moveBy(index, -1) }),
      el('button', { type: 'button', 'aria-label': `Bajar ${project.titulo}`, text: '↓', disabled: index === proyectos.length - 1, onclick: () => moveBy(index, 1) }),
    ]),
    el('img', { src: thumb(project.portada), alt: '', width: '64', height: '64', loading: 'lazy' }),
    el('div', { class: 'pf-item__info' }, [
      el('p', { class: 'obra-row__name', text: `${String(index + 1).padStart(2, '0')} · ${project.titulo}` }),
      el('p', { class: 'obra-row__sub', text: `${project.localidad} · ${project.tipologia} · ${project.estado}${project.demo ? ' · ejemplo' : ''}` }),
    ]),
    el('div', { class: 'pf-item__toggles' }, [
      toggle('Publicado', project.publicado, (value) => update(project.id, { publicado: value }, value ? 'Proyecto publicado' : 'Proyecto oculto')),
      toggle('Destacado en home', project.destacado, (value) => update(project.id, { destacado: value }, value ? 'Destacado en la home' : 'Quitado de destacados')),
      el('a', { class: 'btn-mini', href: `../proyecto.html?id=${encodeURIComponent(project.id)}`, target: '_blank', rel: 'noopener', text: 'Ver ↗' }),
    ]),
  ]));

  container.append(
    el('div', { class: 'toolbar' }, [
      el('p', { class: 'label', text: `${proyectos.filter((p) => p.publicado).length} de ${proyectos.length} publicados` }),
      el('a', { class: 'btn btn--ghost btn--sm', href: '../proyectos.html', target: '_blank', rel: 'noopener', text: 'Ver proyectos en el sitio ↗' }),
    ]),
    el('ol', { class: 'pf-list', role: 'list' }, items),
  );
}
