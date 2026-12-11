// Contacto: selector de sede con mapa, validación del formulario y
// guardado de la consulta en localStorage (la levanta el panel).

import { SEDES, whatsappUrl } from './config.js';
import { initSite } from './site.js';
import { load, newId, save } from './utils/store.js';
import { qs, qsa } from './utils/dom.js';

const PHONE_PATTERN = /^[+\d][\d\s()-]{7,22}$/;

function initSedeTabs() {
  const tabs = qsa('[data-sede]');
  const panel = qs('[data-sede-panel]');
  const select = qs('#f-sede');

  const activate = (tab, focus = false) => {
    const sede = SEDES.find((item) => item.id === tab.dataset.sede);
    tabs.forEach((other) => {
      const selected = other === tab;
      other.setAttribute('aria-selected', String(selected));
      other.tabIndex = selected ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tab.id);
    qs('[data-sede-field="nombre"]').textContent = sede.nombre;
    qs('[data-sede-field="direccion"]').textContent = `${sede.direccion}, ${sede.ciudad}`;
    qs('[data-sede-field="coords"]').textContent = sede.coords;
    const map = qs('[data-sede-map]');
    map.src = sede.mapa;
    map.title = `Mapa de la sede ${sede.nombre}`;
    qs('[data-sede-link]').href = sede.link;
    select.value = sede.id === 'pinamar' ? 'Pinamar' : 'Madariaga';
    if (focus) tab.focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
      const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      activate(next, true);
    });
  });
}

/** Devuelve { campo: mensaje } con los errores encontrados. */
export function validateConsulta(values) {
  const errors = {};
  if (values.nombre.length < 2) errors.nombre = 'Ingresá tu nombre (mínimo 2 caracteres).';
  if (!PHONE_PATTERN.test(values.telefono)) errors.telefono = 'Ingresá un teléfono válido, con código de área.';
  if (!['Pinamar', 'Madariaga'].includes(values.sede)) errors.sede = 'Elegí una sede.';
  if (!values.tipo) errors.tipo = 'Elegí el tipo de obra.';
  if (values.ubicacion.length > 120) errors.ubicacion = 'Máximo 120 caracteres.';
  if (values.m2 !== '' && (!Number.isFinite(Number(values.m2)) || Number(values.m2) < 10 || Number(values.m2) > 10000)) {
    errors.m2 = 'Ingresá un número entre 10 y 10.000.';
  }
  if (values.mensaje.length < 10) errors.mensaje = 'Contanos un poco más (mínimo 10 caracteres).';
  if (values.mensaje.length > 1000) errors.mensaje = 'Máximo 1000 caracteres.';
  return errors;
}

function readForm(form) {
  const data = new FormData(form);
  const text = (name) => String(data.get(name) ?? '').trim();
  return {
    nombre: text('nombre'),
    telefono: text('telefono'),
    sede: text('sede'),
    tipo: text('tipo'),
    ubicacion: text('ubicacion'),
    m2: text('m2'),
    mensaje: text('mensaje'),
    website: text('website'),
  };
}

function showErrors(form, errors) {
  qsa('[data-field]', form).forEach((field) => {
    const message = errors[field.dataset.field] ?? '';
    qs('.field__error', field).textContent = message;
    field.toggleAttribute('data-invalid', Boolean(message));
    qs('.field__input', field).setAttribute('aria-invalid', String(Boolean(message)));
  });
}

async function saveConsulta(values) {
  const consultas = await load('consultas');
  consultas.unshift({
    id: newId('c'),
    nombre: values.nombre,
    telefono: values.telefono,
    sede: values.sede,
    tipo: values.tipo,
    ubicacion: values.ubicacion,
    m2: values.m2 === '' ? null : Number(values.m2),
    mensaje: values.mensaje,
    fecha: new Date().toISOString(),
    estado: 'Nueva',
  });
  save('consultas', consultas);
}

function initForm() {
  const form = qs('[data-contact-form]');
  const success = qs('[data-form-success]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = readForm(form);
    if (values.website) return; // honeypot: bots
    const errors = validateConsulta(values);
    showErrors(form, errors);
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      qs(`[name="${firstError}"]`, form).focus();
      return;
    }
    await saveConsulta(values);
    qs('[data-success-name]').textContent = values.nombre.split(' ')[0];
    qs('[data-success-sede]').textContent = values.sede;
    form.hidden = true;
    success.hidden = false;
    success.focus();
    form.reset();
  });

  qs('[data-form-again]').addEventListener('click', () => {
    success.hidden = true;
    form.hidden = false;
    qs('#f-nombre').focus();
  });
}

initSite(() => {
  qs('[data-whatsapp]').href = whatsappUrl();
  initSedeTabs();
  initForm();
});
