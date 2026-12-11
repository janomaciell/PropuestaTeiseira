// Portal del cliente (demo): login simulado y tablero de la obra asignada.
// Lee las obras del store, así que todo lo que se carga en el panel aparece acá.

import { DEMO_USERS, ETAPAS } from './config.js';
import { imgUrl } from './projects.js';
import { animateIn, initSite } from './site.js';
import { formatDate, formatM2, formatMoney } from './utils/format.js';
import { load, newId, save } from './utils/store.js';
import { el, qs } from './utils/dom.js';

const SESSION_KEY = 'tc:portal-session';

const getSession = () => sessionStorage.getItem(SESSION_KEY);

async function findObra(usuario) {
  const obras = await load('obras');
  return obras.find((obra) => obra.portalUsuario === usuario) ?? null;
}

/* ---------- Login ---------- */
function initLogin(onSuccess) {
  const form = qs('[data-login-form]');
  const error = qs('[data-login-error]');

  qs('[data-login-fill]').addEventListener('click', () => {
    form.usuario.value = DEMO_USERS.portal.usuario;
    form.clave.value = DEMO_USERS.portal.clave;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const usuario = form.usuario.value.trim().toLowerCase();
    const valid = usuario === DEMO_USERS.portal.usuario && form.clave.value === DEMO_USERS.portal.clave;
    if (!valid) {
      error.textContent = 'Usuario o contraseña incorrectos.';
      return;
    }
    error.textContent = '';
    sessionStorage.setItem(SESSION_KEY, usuario);
    form.reset();
    onSuccess();
  });
}

/* ---------- Tablero ---------- */
function renderStages(obra) {
  const current = ETAPAS.indexOf(obra.etapa);
  qs('[data-stages]').replaceChildren(...ETAPAS.map((etapa, index) => {
    const state = index < current || obra.etapa === 'Entregada' ? 'done' : index === current ? 'current' : 'pending';
    const fill = state === 'done' ? 100 : state === 'current' ? Math.max(8, obra.avance) : 0;
    return el('li', { class: `stage stage--${state}` }, [
      el('span', { class: 'stage__bar', 'aria-hidden': 'true' }, [el('span', { style: `--fill:${fill}%` })]),
      el('span', { class: 'num', text: String(index + 1).padStart(2, '0') }),
      el('span', { class: 'stage__name', text: etapa }),
      el('span', { class: 'visually-hidden', text: state === 'done' ? 'completa' : state === 'current' ? 'en curso' : 'pendiente' }),
    ]);
  }));
}

function renderFacts(obra) {
  const facts = [
    ['Ubicación', obra.ubicacion],
    ['Superficie', formatM2(obra.m2)],
    ['Inicio', formatDate(obra.inicio)],
    ['Entrega estimada', formatDate(obra.fin)],
  ];
  qs('[data-facts]').replaceChildren(...facts.flatMap(([term, value]) => [
    el('div', { class: 'facts__item' }, [el('dt', { text: term }), el('dd', { text: value })]),
  ]));
}

function renderHitos(obra) {
  const list = qs('[data-hitos]');
  if (!obra.hitos.length) return list.replaceChildren(el('li', { class: 'muted', text: 'Sin hitos cargados.' }));
  list.replaceChildren(...obra.hitos.map((hito) => el('li', { class: 'hito' }, [
    el('span', { class: 'hito__date', text: formatDate(hito.fecha) }),
    el('span', { text: hito.titulo }),
  ])));
}

function renderDocs(obra) {
  const list = qs('[data-docs]');
  if (!obra.documentos.length) return list.replaceChildren(el('li', { class: 'muted', text: 'Todavía no hay documentos.' }));
  list.replaceChildren(...obra.documentos.map((doc) => el('li', {}, [
    el('a', { class: 'doc', href: doc.archivo, target: '_blank', rel: 'noopener', 'data-cursor': true }, [
      el('span', { class: 'doc__icon', 'aria-hidden': 'true', text: 'PDF' }),
      el('span', { class: 'doc__name', text: doc.nombre }),
      el('span', { class: 'doc__meta', text: `${doc.tipo} · ${formatDate(doc.fecha)}` }),
    ]),
  ])));
}

function renderFotos(obra) {
  const container = qs('[data-fotos]');
  const fotos = [...obra.fotos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  qs('[data-fotos-count]').textContent = `${String(fotos.length).padStart(2, '0')} registros`;
  if (!fotos.length) return container.replaceChildren(el('p', { class: 'muted', text: 'Todavía no hay fotos de avance.' }));

  const dialog = qs('[data-photo-dialog]');
  const open = (foto) => {
    qs('[data-photo-img]').src = imgUrl(foto.src, 1600);
    qs('[data-photo-img]').alt = foto.nota || 'Foto de avance de obra';
    qs('[data-photo-caption]').textContent = `${formatDate(foto.fecha)} — ${foto.nota}`;
    dialog.showModal();
  };
  qs('[data-photo-close]').onclick = () => dialog.close();

  container.replaceChildren(...fotos.map((foto) => el('figure', { class: 'photo-entry', 'data-reveal': 'fade' }, [
    el('span', { class: 'photo-entry__date label', text: formatDate(foto.fecha) }),
    el('button', { class: 'photo-entry__btn media', type: 'button', 'aria-label': `Ampliar foto del ${formatDate(foto.fecha)}`, onclick: () => open(foto) }, [
      el('img', { src: imgUrl(foto.src, 800), alt: foto.nota || 'Foto de avance de obra', width: '800', height: '600', loading: 'lazy' }),
    ]),
    el('figcaption', { class: 'muted', text: foto.nota }),
  ])));
}

async function renderFees(obra) {
  const fees = (await load('honorarios')).filter((fee) => fee.obraId === obra.id);
  const total = fees.reduce((sum, fee) => sum + fee.monto, 0);
  const paid = fees.filter((fee) => fee.estado === 'pagado').reduce((sum, fee) => sum + fee.monto, 0);
  qs('[data-fees-total]').textContent = `${formatMoney(paid)} de ${formatMoney(total)}`;
  qs('[data-fees-bar]').style.width = `${total ? (paid / total) * 100 : 0}%`;
  qs('[data-fees]').replaceChildren(...fees.map((fee) => el('tr', {}, [
    el('td', { text: fee.concepto }),
    el('td', { dataset: { label: 'Vence' }, text: formatDate(fee.vencimiento) }),
    el('td', { class: 'num-cell', dataset: { label: 'Monto' }, text: formatMoney(fee.monto) }),
    el('td', { dataset: { label: 'Estado' } }, [el('span', { class: `status status--${fee.estado}`, text: fee.estado })]),
  ])));
}

function renderMessages(obra) {
  const list = qs('[data-messages]');
  list.replaceChildren(...obra.mensajes.map((message) => el('li', { class: `msg msg--${message.autor}` }, [
    el('p', { class: 'msg__text', text: message.texto }),
    el('p', { class: 'msg__meta', text: `${message.autor === 'cliente' ? 'Vos' : message.nombre} · ${formatDate(message.fecha)}` }),
  ])));
  list.scrollTop = list.scrollHeight;
}

function initMessageForm(obraId) {
  const form = qs('[data-message-form]');
  form.onsubmit = async (event) => {
    event.preventDefault();
    const texto = form.texto.value.trim().slice(0, 600);
    if (!texto) return;
    const obras = await load('obras');
    const obra = obras.find((item) => item.id === obraId);
    obra.mensajes.push({ id: newId('m'), autor: 'cliente', nombre: 'Cliente', fecha: new Date().toISOString(), texto });
    save('obras', obras);
    form.reset();
    renderMessages(obra);
  };
}

async function renderDashboard() {
  const obra = await findObra(getSession());
  if (!obra) {
    sessionStorage.removeItem(SESSION_KEY);
    return showLogin('No encontramos una obra asignada a este usuario.');
  }
  qs('[data-portal-kicker]').textContent = 'Portal de clientes · Tu obra';
  qs('[data-portal-title]').textContent = obra.nombre;
  qs('[data-portal-lead]').textContent = `${obra.tipologia} en ${obra.ubicacion}. Última actualización: ${formatDate(obra.fotos[0]?.fecha ?? obra.inicio)}.`;
  qs('[data-etapa-tag]').textContent = obra.etapa;
  qs('[data-avance]').textContent = obra.avance;

  renderStages(obra);
  renderFacts(obra);
  renderHitos(obra);
  renderDocs(obra);
  renderFotos(obra);
  await renderFees(obra);
  renderMessages(obra);
  initMessageForm(obra.id);

  qs('[data-portal-login]').hidden = true;
  qs('[data-portal]').hidden = false;
  animateIn(qs('[data-portal]'));
}

function showLogin(message = '') {
  qs('[data-portal]').hidden = true;
  qs('[data-portal-login]').hidden = false;
  qs('[data-portal-kicker]').textContent = 'Portal de clientes';
  qs('[data-portal-title]').textContent = 'Seguí tu obra.';
  qs('[data-portal-lead]').textContent = 'Avance, fotos, documentos, hitos y mensajes con el estudio, en un solo lugar.';
  qs('[data-login-error]').textContent = message;
}

initSite(async () => {
  initLogin(renderDashboard);
  qs('[data-logout]').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    showLogin();
    window.scrollTo(0, 0);
  });
  if (getSession()) await renderDashboard();
});
