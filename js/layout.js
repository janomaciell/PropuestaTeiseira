// Header, menú y footer compartidos por las páginas públicas.
// Son plantillas estáticas (sin datos de usuario), por eso usan innerHTML.

import { NAV, SEDES, SITE, whatsappUrl } from './config.js';

export const PLUS_PATHS = '<path pathLength="1" d="M4 50H50V100"/><path pathLength="1" d="M50 0A50 50 0 0 0 100 50"/>';

export const brandMarkup = () => `
  <span class="brand" aria-hidden="true">
    <span class="brand__line">Teisceira<span class="brand__reg">®</span></span>
    <span class="brand__line"><svg class="brand__plus plus-mark" viewBox="0 0 100 100">${PLUS_PATHS.replaceAll('<path', '<path stroke-width="16"')}</svg>Claverie</span>
  </span>`;

const ICONS = {
  moon: '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
  sun: '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z"/></svg>',
};

function currentPage() {
  const file = location.pathname.split('/').pop() || 'index.html';
  return file === 'proyecto.html' ? 'proyectos.html' : file;
}

function headerMarkup() {
  const page = currentPage();
  const links = NAV.slice(1, 5)
    .map(({ href, label }) => `<a href="${href}"${href === page ? ' aria-current="page"' : ''} data-cursor>${label}</a>`)
    .join('');
  return `
    <div class="nav__inner container">
      <a class="nav__brand" href="index.html" aria-label="Teisceira + Claverie, ir al inicio" data-cursor>${brandMarkup()}</a>
      <nav class="nav__links" aria-label="Principal">${links}</nav>
      <div class="nav__actions">
        <a class="btn btn--ghost btn--sm nav__portal" href="portal.html" data-cursor>Portal clientes</a>
        <button class="icon-btn theme-toggle" type="button" aria-label="Cambiar a modo oscuro" data-theme-toggle data-cursor>${ICONS.moon}${ICONS.sun}</button>
        <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu" data-menu-toggle data-cursor>
          <span class="menu-btn__label">Menú</span><span class="menu-btn__icon" aria-hidden="true"></span>
        </button>
      </div>
    </div>`;
}

function menuMarkup() {
  const page = currentPage();
  const items = NAV.map(({ href, label }, index) => `
    <li class="menu__item">
      <a class="menu__link" href="${href}"${href === page ? ' aria-current="page"' : ''} data-cursor>
        <span class="num">${String(index + 1).padStart(2, '0')}</span><span>${label}</span>
      </a>
    </li>`).join('');
  const sedes = SEDES.map((s) => `<p>${s.nombre} — ${s.direccion}<br><span class="coords">${s.coords}</span></p>`).join('');
  return `
    <nav aria-label="Menú completo"><ul class="menu__list" role="list">${items}</ul></nav>
    <div class="menu__foot">
      <div><p class="label">Sedes</p>${sedes}</div>
      <div><p class="label">Seguinos</p><p><a class="link-line" href="${SITE.instagram}" target="_blank" rel="noopener">${SITE.instagramHandle}</a></p></div>
      <div><p class="label">Escribinos</p><p><a class="link-line" href="${whatsappUrl()}" target="_blank" rel="noopener">WhatsApp</a></p></div>
    </div>`;
}

function footerMarkup() {
  const sedes = SEDES.map((s) => `
    <div class="footer__col">
      <p class="label">Sede ${s.nombre}</p>
      <p>${s.direccion}<br>${s.ciudad}</p>
      <p class="coords">${s.coords}</p>
    </div>`).join('');
  const year = new Date().getFullYear();
  return `
    <div class="container">
      <div class="footer__top">
        <p class="footer__claim">Arquitectura<br>hecha para habitar.</p>
        <div class="footer__cols">
          ${sedes}
          <div class="footer__col">
            <p class="label">Contacto</p>
            <a href="${whatsappUrl()}" target="_blank" rel="noopener">WhatsApp</a>
            <a href="mailto:${SITE.email.direccion}">Mail <span class="demo-note">(a completar)</span></a>
            <a href="${SITE.instagram}" target="_blank" rel="noopener">${SITE.instagramHandle}</a>
          </div>
        </div>
      </div>
      <div class="footer__bottom">
        ${brandMarkup()}
        <p class="coords">© ${year} Teisceira + Claverie · Estudio de arquitectura · Desde 2020</p>
        <a class="coords link-line" href="panel/index.html">Acceso estudio</a>
      </div>
    </div>`;
}

/** Inserta header, menú, footer, cursor, cortina y botón de WhatsApp. */
export function renderLayout() {
  const header = document.querySelector('[data-layout="header"]');
  const footer = document.querySelector('[data-layout="footer"]');

  if (header) {
    header.className = `nav${document.body.dataset.nav === 'dark' ? ' nav--on-dark' : ''}`;
    header.innerHTML = headerMarkup();
    const menu = document.createElement('div');
    menu.className = 'menu';
    menu.id = 'menu';
    menu.innerHTML = menuMarkup();
    header.after(menu);
  }
  if (footer) {
    footer.className = 'footer is-dark';
    footer.innerHTML = footerMarkup();
  }

  document.body.insertAdjacentHTML('beforeend', `
    <div class="cursor-dot" aria-hidden="true"></div>
    <div class="cursor-ring" aria-hidden="true"></div>
    <div class="curtain" aria-hidden="true"><svg viewBox="0 0 100 100">${PLUS_PATHS}</svg></div>
    ${document.body.dataset.whatsapp === 'off' ? '' : `<a class="wa-float" href="${whatsappUrl()}" target="_blank" rel="noopener" aria-label="Escribinos por WhatsApp" data-cursor>${ICONS.whatsapp}</a>`}
  `);
}
