// Panel interno (demo): login simulado, router por hash, sidebar colapsable,
// filtro global por sede y "Restablecer demo".

import { DEMO_USERS } from '../config.js';
import { load, resetDemo } from '../utils/store.js';
import { el, qs, qsa } from '../utils/dom.js';
import { toast } from './ui.js';
import { renderDashboard } from './dashboard.js';
import { renderObras } from './obras.js';
import { renderConsultas } from './consultas.js';
import { renderPortfolio } from './portfolio.js';
import { renderAgenda } from './agenda.js';
import { renderHonorarios } from './honorarios.js';

const SESSION_KEY = 'tc:panel-session';
const root = document.documentElement;

const ICON = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="${d}"/></svg>`;
const VIEWS = {
  dashboard: { title: 'Dashboard', kicker: 'Resumen del estudio', icon: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 4v3h6V4z', render: renderDashboard },
  obras: { title: 'Obras', kicker: 'Seguimiento y portal', icon: 'M3 21h18M5 21V9l7-5 7 5v12M10 21v-6h4v6', render: renderObras },
  consultas: { title: 'Consultas', kicker: 'Formulario web', icon: 'M4 5h16v11H8l-4 4z', render: renderConsultas },
  portfolio: { title: 'Portfolio', kicker: 'Proyectos publicados', icon: 'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4', render: renderPortfolio },
  agenda: { title: 'Agenda', kicker: 'Visitas y reuniones', icon: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', render: renderAgenda },
  honorarios: { title: 'Honorarios', kicker: 'Cobros por obra', icon: 'M12 3v18M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6', render: renderHonorarios },
};

const state = { sede: sessionStorage.getItem('tc:panel-sede') || 'todas' };

/* ---------- Sesión ---------- */
function initLogin() {
  const form = qs('[data-login-form]');
  qs('[data-login-fill]').addEventListener('click', () => {
    form.usuario.value = DEMO_USERS.panel.usuario;
    form.clave.value = DEMO_USERS.panel.clave;
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const ok = form.usuario.value.trim().toLowerCase() === DEMO_USERS.panel.usuario && form.clave.value === DEMO_USERS.panel.clave;
    if (!ok) {
      qs('[data-login-error]').textContent = 'Usuario o contraseña incorrectos.';
      return;
    }
    sessionStorage.setItem(SESSION_KEY, '1');
    startApp();
  });
}

function startApp() {
  qs('[data-login]').remove(); // un solo h1 en la página
  qs('[data-app]').hidden = false;
  buildNav();
  initChrome();
  window.addEventListener('hashchange', render);
  render();
}

/* ---------- Navegación ---------- */
function currentView() {
  const name = location.hash.slice(1);
  return VIEWS[name] ? name : 'dashboard';
}

function buildNav() {
  qs('[data-sidebar-nav]').replaceChildren(...Object.entries(VIEWS).map(([name, view]) => {
    const link = el('a', { class: 'side-link', href: `#${name}`, dataset: { navView: name } }, [
      el('span', { class: 'side-link__icon' }),
      el('span', { class: 'side-link__label', text: view.title }),
    ]);
    qs('.side-link__icon', link).innerHTML = ICON(view.icon); // ícono estático
    link.title = view.title;
    return link;
  }));
}

async function updateBadge() {
  const nuevas = (await load('consultas')).filter((c) => c.estado === 'Nueva').length;
  const link = qs('[data-nav-view="consultas"]');
  qs('.side-link__badge', link)?.remove();
  if (nuevas) link.append(el('span', { class: 'side-link__badge', text: String(nuevas), 'aria-label': `${nuevas} nuevas` }));
}

async function render() {
  const name = currentView();
  const view = VIEWS[name];
  qsa('[data-nav-view]').forEach((link) => {
    if (link.dataset.navView === name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  qs('[data-view-title]').textContent = view.title;
  qs('[data-view-kicker]').textContent = view.kicker;
  document.title = `${view.title} · Panel · Teisceira + Claverie`;
  setDrawer(false);

  const container = qs('[data-view-root]');
  container.classList.remove('view-enter');
  container.replaceChildren();
  await view.render(container, { sede: state.sede, toast, rerender: render });
  void container.offsetWidth; // reinicia la animación de entrada
  container.classList.add('view-enter');
  updateBadge();
}

/* ---------- Chrome: tema, sidebar, filtro, reset ---------- */
function setDrawer(open) {
  root.classList.toggle('drawer-open', open);
  qs('[data-drawer]').setAttribute('aria-expanded', String(open));
}

function initChrome() {
  const sedeFilter = qs('[data-sede-filter]');
  sedeFilter.value = state.sede;
  sedeFilter.addEventListener('change', () => {
    state.sede = sedeFilter.value;
    sessionStorage.setItem('tc:panel-sede', state.sede);
    render();
  });

  qs('[data-drawer]').addEventListener('click', () => setDrawer(!root.classList.contains('drawer-open')));
  qs('[data-scrim]').addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setDrawer(false); });

  const collapse = qs('[data-collapse]');
  const syncCollapse = () => {
    const collapsed = root.classList.contains('sidebar-collapsed');
    collapse.setAttribute('aria-expanded', String(!collapsed));
    collapse.setAttribute('aria-label', collapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral');
  };
  syncCollapse();
  collapse.addEventListener('click', () => {
    root.classList.toggle('sidebar-collapsed');
    localStorage.setItem('tc:sidebar', root.classList.contains('sidebar-collapsed') ? 'collapsed' : 'open');
    syncCollapse();
  });

  const themeButton = qs('[data-theme-toggle]');
  const syncTheme = () => themeButton.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  syncTheme();
  themeButton.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('tc:theme', root.dataset.theme);
    syncTheme();
  });

  qs('[data-reset]').addEventListener('click', () => {
    if (!window.confirm('¿Restablecer la demo? Se borran los cambios hechos en este navegador (obras, consultas, agenda, honorarios y portfolio).')) return;
    resetDemo();
    toast('Demo restablecida');
    render();
  });

  qs('[data-logout]').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    location.hash = '';
    location.reload();
  });
}

if (sessionStorage.getItem(SESSION_KEY)) startApp();
else initLogin();
