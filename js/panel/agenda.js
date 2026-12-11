// Agenda semanal de visitas a obra y reuniones, con color por sede.

import { load, newId, save } from '../utils/store.js';
import { formatDate, formatWeekday, toISODate } from '../utils/format.js';
import { el } from '../utils/dom.js';
import { bySede, field, input, openModal, select, showFieldErrors } from './ui.js';

const TIPOS = ['Visita a obra', 'Reunión', 'Trámite'];
const DAY_MS = 86400000;
let weekOffset = 0;

/** Lunes de la semana de `date`, a las 12:00 para evitar problemas de horario de verano. */
export function weekStart(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

/**
 * Los eventos de ejemplo traen `dia` (0 = lunes) relativo a la semana actual,
 * así la demo siempre muestra una semana con actividad. Los cargados a mano traen `fecha`.
 */
export function resolveEvents(events, currentMonday) {
  return events.map((event) => (event.fecha ? event : { ...event, fecha: toISODate(new Date(currentMonday.getTime() + event.dia * DAY_MS)) }));
}

function validateEvent(values) {
  const errors = {};
  if (values.titulo.length < 3) errors.titulo = 'Ingresá un título.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.fecha)) errors.fecha = 'Elegí una fecha.';
  if (!/^\d{2}:\d{2}$/.test(values.hora)) errors.hora = 'Elegí una hora.';
  return errors;
}

function openEventForm(event, { onSave, onDelete }) {
  const form = el('div', { class: 'form-grid' }, [
    field('Título *', input('titulo', event.titulo, { maxlength: 90 }), { span2: true }),
    field('Tipo', select('tipo', TIPOS, event.tipo)),
    field('Sede', select('sede', ['Pinamar', 'Madariaga'], event.sede)),
    field('Fecha *', input('fecha', event.fecha, { type: 'date' })),
    field('Hora *', input('hora', event.hora, { type: 'time', step: 900 })),
  ]);
  const actions = [{ label: 'Cancelar', variant: 'btn--ghost' }];
  if (onDelete) actions.push({ label: 'Eliminar', variant: 'btn--ghost', onClick: onDelete });
  actions.push({ label: 'Guardar', variant: 'btn--accent', onClick: () => {
    const value = (name) => form.querySelector(`[name="${name}"]`).value.trim();
    const values = { titulo: value('titulo'), tipo: value('tipo'), sede: value('sede'), fecha: value('fecha'), hora: value('hora') };
    if (!showFieldErrors(form, validateEvent(values))) return false;
    const { dia, ...rest } = event; // un evento editado pasa a tener fecha fija
    onSave({ ...rest, ...values });
    return undefined;
  } });
  openModal({ title: onDelete ? 'Editar evento' : 'Nuevo evento', body: [form], actions });
}

export async function renderAgenda(container, { sede, toast, rerender }) {
  const stored = await load('agenda');
  const thisMonday = weekStart(new Date());
  const events = resolveEvents(stored, thisMonday);
  const monday = new Date(thisMonday.getTime() + weekOffset * 7 * DAY_MS);
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getTime() + i * DAY_MS));
  const today = toISODate(new Date());

  const persist = (list, message) => { save('agenda', list); toast(message); rerender(); };
  const saveEvent = (updated) => {
    const exists = stored.some((item) => item.id === updated.id);
    persist(exists ? stored.map((item) => (item.id === updated.id ? updated : item)) : [...stored, updated], exists ? 'Evento actualizado' : 'Evento agendado');
  };
  const edit = (event) => openEventForm(event, {
    onSave: saveEvent,
    onDelete: () => {
      if (!window.confirm('¿Eliminar este evento?')) return false;
      persist(stored.filter((item) => item.id !== event.id), 'Evento eliminado');
      return undefined;
    },
  });
  const create = (fecha = today) => openEventForm({ id: newId('a'), titulo: '', tipo: TIPOS[0], sede: sede === 'todas' ? 'Pinamar' : sede, fecha, hora: '09:00' }, { onSave: saveEvent });

  const week = el('div', { class: 'week' }, days.map((day) => {
    const iso = toISODate(day);
    const dayEvents = events.filter((event) => event.fecha === iso).filter(bySede(sede)).sort((a, b) => a.hora.localeCompare(b.hora));
    const [weekday, number] = formatWeekday(day).split(' ');
    return el('section', { class: `day${iso === today ? ' day--today' : ''}`, 'aria-label': formatDate(iso) }, [
      el('header', { class: 'day__head' }, [el('span', { text: weekday.replace('.', '') }), el('span', { class: 'day__num', text: number })]),
      ...dayEvents.map((event) => el('button', { class: `event sede--${event.sede}`, type: 'button', onclick: () => edit(event) }, [
        el('span', { class: 'event__time', text: `${event.hora} · ${event.tipo}` }),
        el('span', { class: 'event__title', text: event.titulo }),
      ])),
      el('button', { class: 'btn-mini', type: 'button', text: '+', 'aria-label': `Agregar evento el ${formatDate(iso)}`, onclick: () => create(iso) }),
    ]);
  }));

  const rangeLabel = `${formatDate(toISODate(days[0]))} – ${formatDate(toISODate(days[6]))}`;
  container.append(
    el('div', { class: 'toolbar' }, [
      el('div', { class: 'week-nav' }, [
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Semana anterior', text: '←', onclick: () => { weekOffset -= 1; rerender(); } }),
        el('button', { class: 'btn-mini', type: 'button', text: 'Hoy', onclick: () => { weekOffset = 0; rerender(); } }),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Semana siguiente', text: '→', onclick: () => { weekOffset += 1; rerender(); } }),
        el('p', { class: 'label', text: rangeLabel }),
      ]),
      el('div', { class: 'legend' }, [
        el('span', {}, [el('span', { class: 'sede-dot sede--Pinamar' }), 'Pinamar']),
        el('span', {}, [el('span', { class: 'sede-dot sede--Madariaga' }), 'Madariaga']),
        el('button', { class: 'btn btn--accent btn--sm', type: 'button', text: '+ Nuevo evento', onclick: () => create() }),
      ]),
    ]),
    week,
  );
}
