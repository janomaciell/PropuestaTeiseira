// Helpers de interfaz del panel: modal, toast, campos de formulario,
// contador animado y compresión de imágenes.

import { el, prefersReducedMotion, qs } from '../utils/dom.js';

/* ---------- Toast ---------- */
let toastTimer;
export function toast(message) {
  const node = qs('[data-toast]');
  node.textContent = message;
  node.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('is-visible'), 2600);
}

/* ---------- Contador animado ---------- */
export function countUp(node, target, format = (value) => String(Math.round(value))) {
  if (prefersReducedMotion()) {
    node.textContent = format(target);
    return;
  }
  const start = performance.now();
  const duration = 1200;
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    node.textContent = format(target * eased);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Modal ---------- */
/**
 * Abre el modal compartido.
 * @param {{ title: string, body: Node[], actions: { label: string, variant?: string, onClick: () => (boolean|void|Promise<boolean|void>) }[] }} options
 * Si `onClick` devuelve `false`, el modal queda abierto (p. ej. por errores de validación).
 */
export function openModal({ title, body, actions }) {
  const dialog = qs('[data-modal]');
  qs('[data-modal-title]').textContent = title;
  qs('[data-modal-body]').replaceChildren(...body);
  qs('[data-modal-foot]').replaceChildren(...actions.map((action) => el('button', {
    class: `btn btn--sm ${action.variant ?? ''}`,
    type: 'button',
    text: action.label,
    onclick: async () => {
      const keepOpen = (await action.onClick?.()) === false;
      if (!keepOpen) dialog.close();
    },
  })));
  qs('[data-modal-close]').onclick = () => dialog.close();
  dialog.showModal();
  qs('input, select, textarea', qs('[data-modal-body]'))?.focus();
  return () => dialog.close();
}

/* ---------- Campos ---------- */
let fieldCounter = 0;

/** Campo con label + control + error. `control` es un input/select/textarea ya creado. */
export function field(label, control, { span2 = false } = {}) {
  fieldCounter += 1;
  const id = control.id || `pf-${fieldCounter}`;
  control.id = id;
  control.classList.add('field__input');
  const error = el('p', { class: 'field__error', id: `${id}-error`, 'aria-live': 'polite' });
  control.setAttribute('aria-describedby', error.id);
  return el('div', { class: `field${span2 ? ' span-2' : ''}`, dataset: { name: control.name } }, [
    el('label', { class: 'field__label', for: id, text: label }),
    control,
    error,
  ]);
}

export const input = (name, value = '', attrs = {}) => el('input', { name, value: value ?? '', type: 'text', ...attrs });

export function select(name, options, value) {
  const node = el('select', { name }, options.map((option) => {
    const [optValue, optLabel] = Array.isArray(option) ? option : [option, option];
    return el('option', { value: optValue, text: optLabel, selected: optValue === value });
  }));
  return node;
}

/** Muestra errores { name: mensaje } dentro de `scope`. Devuelve true si no hay errores. */
export function showFieldErrors(scope, errors) {
  scope.querySelectorAll('.field[data-name]').forEach((wrapper) => {
    const message = errors[wrapper.dataset.name] ?? '';
    qs('.field__error', wrapper).textContent = message;
    wrapper.toggleAttribute('data-invalid', Boolean(message));
  });
  const first = Object.keys(errors)[0];
  if (first) qs(`[name="${first}"]`, scope)?.focus();
  return !first;
}

/* ---------- Imágenes ---------- */
/** Reduce una foto a máx. `maxWidth` px y la devuelve como data URL JPEG (para localStorage). */
export function compressImage(file, maxWidth = 1100, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('El archivo no es una imagen.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen.')); };
    img.src = url;
  });
}

export const sedeDot = (sede) => el('span', { class: `sede-dot sede--${sede}`, 'aria-hidden': 'true' });

/** Ajusta una URL relativa del sitio (assets/...) para usarla desde /panel/. */
export function siteUrl(src) {
  if (!src || /^(https?:|data:)/.test(src)) return src;
  return `../${src}`;
}

export const bySede = (sede) => (item) => sede === 'todas' || item.sede === sede;
