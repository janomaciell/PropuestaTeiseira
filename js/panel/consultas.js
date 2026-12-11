// Consultas del formulario web en un kanban. Drag & drop con Pointer Events
// (funciona con mouse y touch desde la manija) + selector "Mover a" accesible.

import { load, save } from '../utils/store.js';
import { formatDate } from '../utils/format.js';
import { el } from '../utils/dom.js';
import { bySede, sedeDot } from './ui.js';

const ESTADOS = ['Nueva', 'Contactada', 'Presupuestada', 'Ganada', 'Perdida'];

function waLink(telefono) {
  const digits = telefono.replace(/\D/g, '');
  return `https://wa.me/${digits}`;
}

function leadCard(consulta, onMove) {
  const mover = el('select', { class: 'select select--sm', 'aria-label': `Mover consulta de ${consulta.nombre}` },
    ESTADOS.map((estado) => el('option', { value: estado, text: estado, selected: estado === consulta.estado })));
  mover.addEventListener('change', () => onMove(consulta.id, mover.value));

  return el('article', { class: `kcard${consulta.estado === 'Nueva' ? ' kcard--new' : ''}`, dataset: { id: consulta.id } }, [
    el('div', { class: 'kcard__top' }, [
      el('p', { class: 'kcard__name', text: consulta.nombre }),
      el('button', { class: 'kcard__handle', type: 'button', 'aria-label': 'Arrastrar consulta (o usá el selector Mover a)', text: '⠿', dataset: { handle: '' } }),
    ]),
    el('p', { class: 'kcard__meta' }, [sedeDot(consulta.sede), ` ${consulta.sede} · ${consulta.tipo}${consulta.m2 ? ` · ${consulta.m2} m²` : ''}`]),
    consulta.ubicacion ? el('p', { class: 'kcard__meta', text: consulta.ubicacion }) : null,
    el('p', { class: 'kcard__msg', text: consulta.mensaje }),
    el('div', { class: 'kcard__foot' }, [
      el('span', { class: 'kcard__meta', text: formatDate(consulta.fecha) }),
      el('a', { href: waLink(consulta.telefono), target: '_blank', rel: 'noopener', text: 'WhatsApp' }),
    ]),
    el('label', { class: 'kcard__meta' }, ['Mover a ', mover]),
  ]);
}

/** Drag & drop entre columnas usando Pointer Events. */
function enableDrag(board, onMove) {
  board.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('[data-handle]');
    if (!handle || event.button !== 0) return;
    event.preventDefault();
    const card = handle.closest('.kcard');
    const rect = card.getBoundingClientRect();
    const offset = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    const ghost = card.cloneNode(true);
    ghost.classList.add('drag-ghost');
    ghost.style.width = `${rect.width}px`;
    document.body.append(ghost);
    card.classList.add('is-dragging');
    handle.setPointerCapture(event.pointerId);

    let target = null;
    const move = (e) => {
      ghost.style.transform = `translate(${e.clientX - offset.x}px, ${e.clientY - offset.y}px)`;
      const column = document.elementFromPoint(e.clientX, e.clientY)?.closest('.kcol');
      if (column !== target) {
        target?.classList.remove('is-over');
        target = column;
        target?.classList.add('is-over');
      }
      const edge = 60;
      const bounds = board.getBoundingClientRect();
      if (e.clientX > bounds.right - edge) board.scrollLeft += 12;
      if (e.clientX < bounds.left + edge) board.scrollLeft -= 12;
    };
    const end = () => {
      handle.removeEventListener('pointermove', move);
      ghost.remove();
      card.classList.remove('is-dragging');
      target?.classList.remove('is-over');
      if (target && target.dataset.estado !== card.closest('.kcol').dataset.estado) onMove(card.dataset.id, target.dataset.estado);
    };
    move(event);
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end, { once: true });
    handle.addEventListener('pointercancel', end, { once: true });
  });
}

export async function renderConsultas(container, { sede, toast, rerender }) {
  const consultas = await load('consultas');
  const visible = consultas.filter(bySede(sede));

  const onMove = (id, estado) => {
    const updated = consultas.map((consulta) => (consulta.id === id ? { ...consulta, estado } : consulta));
    save('consultas', updated);
    toast(`Consulta movida a "${estado}"`);
    rerender();
  };

  const board = el('div', { class: 'kanban', role: 'list', 'aria-label': 'Tablero de consultas' }, ESTADOS.map((estado) => {
    const items = visible.filter((consulta) => consulta.estado === estado).sort((a, b) => b.fecha.localeCompare(a.fecha));
    return el('section', { class: 'kcol', role: 'listitem', dataset: { estado }, 'aria-label': `${estado}: ${items.length}` }, [
      el('header', { class: 'kcol__head' }, [
        el('h2', { class: 'card__title', style: 'margin:0', text: estado }),
        el('span', { class: 'kcol__count', text: String(items.length) }),
      ]),
      ...items.map((consulta) => leadCard(consulta, onMove)),
    ]);
  }));

  enableDrag(board, onMove);
  container.append(
    el('div', { class: 'toolbar' }, [
      el('p', { class: 'label', text: `${visible.length} consultas · arrastrá desde ⠿ para cambiar de columna` }),
      el('a', { class: 'btn btn--ghost btn--sm', href: '../contacto.html', target: '_blank', rel: 'noopener', text: 'Abrir formulario web ↗' }),
    ]),
    board,
  );
}
