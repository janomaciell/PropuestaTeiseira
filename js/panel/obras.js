// Obras: listado + alta/edición/baja. Las fotos de avance y los mensajes
// cargados acá aparecen en el portal del cliente (misma clave del store).

import { ETAPAS } from '../config.js';
import { load, newId, save } from '../utils/store.js';
import { formatDate, toISODate } from '../utils/format.js';
import { el, qs } from '../utils/dom.js';
import { bySede, compressImage, field, input, openModal, sedeDot, select, showFieldErrors, siteUrl } from './ui.js';

const TIPOLOGIAS = ['Vivienda', 'Reforma', 'Comercial', 'Interiorismo'];
const SEDES = ['Pinamar', 'Madariaga'];

const emptyObra = () => ({
  id: newId('obra'),
  nombre: '',
  proyectoId: '',
  cliente: '',
  portalUsuario: '',
  sede: 'Pinamar',
  ubicacion: '',
  tipologia: 'Vivienda',
  etapa: 'Anteproyecto',
  avance: 0,
  m2: '',
  inicio: toISODate(new Date()),
  fin: '',
  fotos: [],
  documentos: [],
  hitos: [],
  mensajes: [],
});

function validateObra(values) {
  const errors = {};
  if (values.nombre.length < 2) errors.nombre = 'Ingresá el nombre de la obra.';
  if (values.cliente.length < 2) errors.cliente = 'Ingresá el cliente.';
  if (!ETAPAS.includes(values.etapa)) errors.etapa = 'Etapa inválida.';
  if (!(values.avance >= 0 && values.avance <= 100)) errors.avance = 'Entre 0 y 100.';
  if (values.m2 !== '' && !(Number(values.m2) > 0)) errors.m2 = 'Ingresá un número mayor a 0.';
  if (values.fin && values.inicio && values.fin < values.inicio) errors.fin = 'La entrega no puede ser anterior al inicio.';
  if (values.portalUsuario && !/^[a-z0-9._-]{3,30}$/.test(values.portalUsuario)) errors.portalUsuario = 'Solo minúsculas, números, punto o guion (3 a 30).';
  return errors;
}

/* ---------- Listado ---------- */
function obraRow(obra, onEdit, onDelete) {
  return el('article', { class: 'obra-row' }, [
    el('div', { class: 'obra-row__main' }, [
      el('p', { class: 'obra-row__name', text: obra.nombre }),
      el('p', { class: 'obra-row__sub' }, [sedeDot(obra.sede), ` ${obra.sede} · ${obra.ubicacion || '—'} · ${obra.cliente}`]),
    ]),
    el('div', { class: 'obra-row__main' }, [
      el('span', { class: 'chip-status', text: obra.etapa }),
      el('p', { class: 'obra-row__sub', text: `${formatDate(obra.inicio)} → ${obra.fin ? formatDate(obra.fin) : 'a definir'}` }),
    ]),
    el('div', { class: 'obra-row__progress' }, [
      el('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': obra.avance, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': `Avance de ${obra.nombre}` }, [
        el('span', { style: `width:${obra.avance}%` }),
      ]),
      el('span', { class: 'bar-value', text: `${obra.avance}%` }),
    ]),
    el('div', { class: 'obra-row__actions' }, [
      obra.portalUsuario ? el('span', { class: 'chip-status', title: 'Tiene acceso al portal', text: 'Portal' }) : null,
      el('button', { class: 'btn-mini', type: 'button', text: 'Editar', onclick: onEdit }),
      el('button', { class: 'btn-mini btn-mini--danger', type: 'button', text: 'Eliminar', 'aria-label': `Eliminar ${obra.nombre}`, onclick: onDelete }),
    ]),
  ]);
}

/* ---------- Fotos dentro del modal ---------- */
function photosEditor(obra) {
  const thumbs = el('div', { class: 'thumbs' });
  const renderThumbs = () => thumbs.replaceChildren(...(obra.fotos.length ? obra.fotos.map((foto) => el('figure', { class: 'thumb' }, [
    el('img', { src: siteUrl(foto.src.includes('unsplash') ? `${foto.src}?w=300&q=60&auto=format&fit=crop` : foto.src), alt: foto.nota || 'Foto de avance', loading: 'lazy' }),
    el('figcaption', { text: `${formatDate(foto.fecha)} · ${foto.nota || ''}` }),
    el('button', { type: 'button', 'aria-label': 'Quitar foto', text: '✕', onclick: () => { obra.fotos = obra.fotos.filter((f) => f.id !== foto.id); renderThumbs(); } }),
  ])) : [el('p', { class: 'muted', text: 'Sin fotos todavía.' })]));
  renderThumbs();

  const file = el('input', { type: 'file', name: 'foto', accept: 'image/*' });
  const nota = input('notaFoto', '', { maxlength: 120, placeholder: 'Ej.: Hormigonado de losa' });
  const fecha = input('fechaFoto', toISODate(new Date()), { type: 'date' });
  const status = el('p', { class: 'field__error', 'aria-live': 'polite' });

  const add = el('button', { class: 'btn btn--sm', type: 'button', text: 'Agregar foto', onclick: async () => {
    const chosen = file.files[0];
    if (!chosen) { status.textContent = 'Elegí una imagen.'; return; }
    status.textContent = 'Procesando…';
    try {
      const src = await compressImage(chosen);
      obra.fotos.unshift({ id: newId('f'), fecha: fecha.value || toISODate(new Date()), src, nota: nota.value.trim().slice(0, 120) });
      file.value = '';
      nota.value = '';
      status.textContent = '';
      renderThumbs();
    } catch (error) {
      status.textContent = error.message;
    }
  } });

  return el('section', { class: 'subsection span-2' }, [
    el('h3', { class: 'card__title', text: 'Fotos de avance (se ven en el portal)' }),
    thumbs,
    el('div', { class: 'upload-row' }, [field('Foto', file), field('Fecha', fecha), add]),
    field('Nota de la foto', nota),
    status,
  ]);
}

/* ---------- Mensajes dentro del modal ---------- */
function messagesEditor(obra) {
  const thread = el('div', { class: 'msg-thread' });
  const renderThread = () => thread.replaceChildren(...(obra.mensajes.length ? obra.mensajes.map((m) => el('p', { class: m.autor === 'cliente' ? 'from-cliente' : '' }, [
    el('small', { text: `${m.autor === 'cliente' ? 'Cliente' : m.nombre} · ${formatDate(m.fecha)}` }),
    m.texto,
  ])) : [el('p', { class: 'muted', text: 'Sin mensajes.' })]));
  renderThread();
  const reply = el('textarea', { name: 'respuesta', rows: '2', maxlength: '600', placeholder: 'Responder al cliente…' });
  const send = el('button', { class: 'btn btn--sm', type: 'button', text: 'Agregar respuesta', onclick: () => {
    const texto = reply.value.trim();
    if (!texto) return;
    obra.mensajes.push({ id: newId('m'), autor: 'estudio', nombre: 'Estudio T+C', fecha: new Date().toISOString(), texto });
    reply.value = '';
    renderThread();
  } });
  return el('section', { class: 'subsection span-2' }, [
    el('h3', { class: 'card__title', text: 'Mensajes con el cliente' }),
    thread,
    field('Respuesta', reply),
    send,
  ]);
}

/* ---------- Modal de alta / edición ---------- */
function openObraForm(original, { onSave }) {
  const obra = structuredClone(original);
  const avanceNumber = input('avance', obra.avance, { type: 'number', min: 0, max: 100, inputmode: 'numeric' });
  const avanceRange = el('input', { type: 'range', min: '0', max: '100', value: String(obra.avance), 'aria-label': 'Avance (control deslizante)' });
  avanceRange.addEventListener('input', () => { avanceNumber.value = avanceRange.value; });
  avanceNumber.addEventListener('input', () => { avanceRange.value = avanceNumber.value; });

  const form = el('div', { class: 'form-grid' }, [
    field('Nombre de la obra *', input('nombre', obra.nombre, { maxlength: 80, required: true })),
    field('Cliente *', input('cliente', obra.cliente, { maxlength: 80, required: true })),
    field('Sede', select('sede', SEDES, obra.sede)),
    field('Ubicación', input('ubicacion', obra.ubicacion, { maxlength: 80 })),
    field('Tipología', select('tipologia', TIPOLOGIAS, obra.tipologia)),
    field('Etapa', select('etapa', ETAPAS, obra.etapa)),
    el('div', { class: 'field span-2', dataset: { name: 'avance' } }, [
      el('label', { class: 'field__label', for: 'obra-avance', text: '% de avance' }),
      el('div', { class: 'range-row' }, [avanceRange, Object.assign(avanceNumber, { id: 'obra-avance', className: 'field__input' })]),
      el('p', { class: 'field__error' }),
    ]),
    field('m²', input('m2', obra.m2, { type: 'number', min: 1, inputmode: 'numeric' })),
    field('Usuario del portal', input('portalUsuario', obra.portalUsuario, { maxlength: 30, autocapitalize: 'none', placeholder: 'Ej.: cliente' })),
    field('Inicio', input('inicio', obra.inicio, { type: 'date' })),
    field('Entrega estimada', input('fin', obra.fin, { type: 'date' })),
    photosEditor(obra),
    messagesEditor(obra),
  ]);

  openModal({
    title: original.nombre ? `Editar · ${original.nombre}` : 'Nueva obra',
    body: [form],
    actions: [
      { label: 'Cancelar', variant: 'btn--ghost' },
      { label: 'Guardar', variant: 'btn--accent', onClick: () => {
        const value = (name) => String(qs(`[name="${name}"]`, form).value ?? '').trim();
        const values = {
          nombre: value('nombre'),
          cliente: value('cliente'),
          sede: value('sede'),
          ubicacion: value('ubicacion'),
          tipologia: value('tipologia'),
          etapa: value('etapa'),
          avance: Number(value('avance')),
          m2: value('m2'),
          portalUsuario: value('portalUsuario').toLowerCase(),
          inicio: value('inicio'),
          fin: value('fin'),
        };
        if (!showFieldErrors(form, validateObra(values))) return false;
        return onSave({ ...obra, ...values, m2: values.m2 === '' ? '' : Number(values.m2) });
      } },
    ],
  });
}

/* ---------- Vista ---------- */
export async function renderObras(container, { sede, toast, rerender }) {
  const obras = await load('obras');

  const persist = (list, message) => {
    if (!save('obras', list)) {
      toast('No hay espacio para guardar (las fotos ocupan mucho). Probá con menos fotos.');
      return false;
    }
    toast(message);
    rerender();
    return true;
  };

  const edit = (obra) => openObraForm(obra, {
    onSave: (updated) => {
      const exists = obras.some((item) => item.id === updated.id);
      const list = exists ? obras.map((item) => (item.id === updated.id ? updated : item)) : [updated, ...obras];
      return persist(list, exists ? 'Obra actualizada' : 'Obra creada') ? undefined : false;
    },
  });

  const remove = (obra) => {
    if (!window.confirm(`¿Eliminar la obra "${obra.nombre}"? Esta acción no se puede deshacer.`)) return;
    persist(obras.filter((item) => item.id !== obra.id), 'Obra eliminada');
  };

  const visible = obras.filter(bySede(sede));
  container.append(
    el('div', { class: 'toolbar' }, [
      el('p', { class: 'label', text: `${visible.length} obras · ${visible.filter((o) => o.etapa !== 'Entregada').length} activas` }),
      el('button', { class: 'btn btn--accent btn--sm', type: 'button', text: '+ Nueva obra', onclick: () => edit(emptyObra()) }),
    ]),
    visible.length
      ? el('div', { class: 'obras-table' }, visible.map((obra) => obraRow(obra, () => edit(obra), () => remove(obra))))
      : el('p', { class: 'empty', text: 'No hay obras para esta sede.' }),
    el('p', { class: 'demo-note', style: 'margin-top: var(--space-5)', text: 'Tip demo: editá Goleta Hércules, subí una foto y abrí el portal (cliente / goleta2026).' }),
  );
}
