// Comportamiento compartido del sitio público: tema, menú, navbar, cursor,
// scroll suave, loader, transiciones entre páginas y animaciones de entrada.
// GSAP, ScrollTrigger, SplitText y Lenis llegan por CDN como globales.

import { renderLayout } from './layout.js';
import { prefersReducedMotion, qs, qsa } from './utils/dom.js';

const root = document.documentElement;
const reduced = prefersReducedMotion();
const hasGsap = () => typeof window.gsap !== 'undefined';
export let lenis = null;

/**
 * Punto de entrada de cada página pública.
 * @param {() => Promise<void>|void} renderPage pinta el contenido dinámico antes de animar.
 */
export async function initSite(renderPage) {
  renderLayout();
  initTheme();
  initMenu();
  initNav();
  initCursor();
  initPageTransitions();

  if (reduced || !hasGsap()) root.classList.add('reduced-motion');
  else window.gsap.registerPlugin(window.ScrollTrigger, window.SplitText);

  lenis = initSmoothScroll();
  const loaderDone = playLoader();
  await waitForFonts();
  if (renderPage) await renderPage();
  await loaderDone;
  animateIn(document);
}

/* ---------------- Tema claro / oscuro ---------------- */
function initTheme() {
  const button = qs('[data-theme-toggle]');
  if (!button) return;
  const sync = () => {
    const dark = root.dataset.theme === 'dark';
    button.setAttribute('aria-label', dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    button.setAttribute('aria-pressed', String(dark));
  };
  sync();
  button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('tc:theme', next); } catch { /* modo privado */ }
    sync();
  });
}

/* ---------------- Menú a pantalla completa ---------------- */
function initMenu() {
  const toggle = qs('[data-menu-toggle]');
  const menu = qs('#menu');
  if (!toggle || !menu) return;
  const label = qs('.menu-btn__label', toggle);

  const setOpen = (open) => {
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Cerrar' : 'Menú';
    menu.inert = !open;
    if (open) {
      lenis?.stop();
      qs('.menu__link', menu)?.focus({ preventScroll: true });
    } else {
      lenis?.start();
    }
  };

  menu.inert = true;
  toggle.addEventListener('click', () => setOpen(!root.classList.contains('menu-open')));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.classList.contains('menu-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
}

/* ---------------- Navbar compacta con blur ---------------- */
function initNav() {
  const nav = qs('.nav');
  if (!nav) return;
  const update = () => nav.classList.toggle('is-compact', window.scrollY > 40);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

/* ---------------- Cursor dot + ring (solo mouse) ---------------- */
function initCursor() {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const dot = qs('.cursor-dot');
  const ring = qs('.cursor-ring');
  if (!fine || reduced || !dot || !ring) return;

  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const ringPos = { ...pos };

  window.addEventListener('pointermove', (event) => {
    pos.x = event.clientX;
    pos.y = event.clientY;
    root.classList.add('has-cursor');
  }, { passive: true });
  document.addEventListener('pointerleave', () => root.classList.remove('has-cursor'));

  document.addEventListener('pointerover', (event) => {
    const interactive = event.target.closest('a, button, [data-cursor], input, select, textarea, label');
    ring.classList.toggle('is-hover', Boolean(interactive));
  });

  const tick = () => {
    ringPos.x += (pos.x - ringPos.x) * 0.18;
    ringPos.y += (pos.y - ringPos.y) * 0.18;
    dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
    requestAnimationFrame(tick);
  };
  tick();
}

/* ---------------- Scroll suave ---------------- */
function initSmoothScroll() {
  if (reduced || typeof window.Lenis === 'undefined' || !hasGsap()) return null;
  const instance = new window.Lenis({ lerp: 0.11, anchors: true });
  instance.on('scroll', window.ScrollTrigger.update);
  window.gsap.ticker.add((time) => instance.raf(time * 1000));
  window.gsap.ticker.lagSmoothing(0);
  return instance;
}

/* ---------------- Loader: se dibuja el "+" y entran T y C ---------------- */
function playLoader() {
  const loader = qs('.loader');
  if (!loader || root.classList.contains('no-loader')) {
    loader?.remove();
    return Promise.resolve();
  }
  const finish = () => {
    loader.remove();
    try { sessionStorage.setItem('tc:loaded', '1'); } catch { /* sin storage */ }
  };
  if (reduced || !hasGsap()) {
    finish();
    return Promise.resolve();
  }

  const gsap = window.gsap;
  const [escuadra, arco] = qsa('.plus', loader);
  const letters = qsa('.tc', loader);
  const counter = qs('.loader__count', loader);
  const progress = { value: 0 };
  lenis?.stop();

  return new Promise((resolve) => {
    gsap.timeline({ onComplete: () => { finish(); lenis?.start(); resolve(); } })
      .set([escuadra, arco], { strokeDasharray: 1, strokeDashoffset: 1 })
      .set(letters, { opacity: 0, y: 14 })
      .to(progress, { value: 100, duration: 2, ease: 'power1.inOut', onUpdate: () => { counter.textContent = String(Math.round(progress.value)).padStart(3, '0'); } }, 0)
      .to(escuadra, { strokeDashoffset: 0, duration: 0.75, ease: 'power2.inOut' }, 0.15)
      .to(arco, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' }, 0.8)
      .to(letters, { opacity: 1, y: 0, duration: 0.6, stagger: 0.12, ease: 'power3.out' }, 1.35)
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.95, ease: 'expo.inOut' }, 2.25);
  });
}

/* ---------------- Transiciones entre páginas ---------------- */
function initPageTransitions() {
  const supportsCrossDocument = 'onpagereveal' in window;
  const curtain = qs('.curtain');
  if (supportsCrossDocument || reduced || !curtain || !hasGsap()) return;

  const gsap = window.gsap;
  let entering = false;
  try { entering = sessionStorage.getItem('tc:curtain') === '1'; sessionStorage.removeItem('tc:curtain'); } catch { /* */ }
  if (entering) {
    gsap.fromTo(curtain, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut', delay: 0.05 });
  }

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) gsap.set(curtain, { clipPath: 'inset(100% 0% 0% 0%)' });
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || !isInternalNavigation(link, event)) return;
    event.preventDefault();
    try { sessionStorage.setItem('tc:curtain', '1'); } catch { /* */ }
    gsap.fromTo(curtain, { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'expo.inOut',
      onComplete: () => { location.href = link.href; },
    });
  });
}

function isInternalNavigation(link, event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (link.target === '_blank' || link.hasAttribute('download')) return false;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin) return false;
  const samePage = url.pathname === location.pathname && url.search === location.search;
  return !samePage && /\.html$|\/$/.test(url.pathname);
}

/* ---------------- Animaciones de entrada ---------------- */

/** Anima los elementos de `scope` que todavía no fueron animados. */
export function animateIn(scope = document) {
  const fresh = (selector) => qsa(selector, scope).filter((node) => {
    if (node.dataset.animated) return false;
    node.dataset.animated = 'true';
    return true;
  });

  if (root.classList.contains('reduced-motion')) {
    fresh('[data-count]').forEach((node) => { node.textContent = node.dataset.count; });
    return;
  }

  const gsap = window.gsap;
  const trigger = (node, start = 'top 88%') => ({ trigger: node, start, once: true });

  fresh('[data-split]').forEach((node) => {
    const immediate = node.dataset.split === 'now';
    window.SplitText.create(node, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'line',
      autoSplit: true,
      onSplit: (self) => {
        gsap.set(node, { visibility: 'visible' });
        return gsap.from(self.lines, {
          yPercent: 110,
          duration: 1.15,
          ease: 'expo.out',
          stagger: 0.09,
          delay: Number(node.dataset.delay || 0),
          scrollTrigger: immediate ? undefined : trigger(node),
        });
      },
    });
  });

  fresh('[data-reveal="fade"]').forEach((node) => {
    gsap.to(node, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', delay: Number(node.dataset.delay || 0), scrollTrigger: trigger(node, 'top 92%') });
  });

  fresh('[data-reveal="clip"]').forEach((node) => {
    const img = qs('img', node);
    const tl = gsap.timeline({ scrollTrigger: trigger(node), delay: Number(node.dataset.delay || 0) });
    tl.to(node, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut' });
    if (img) tl.from(img, { scale: 1.25, duration: 1.6, ease: 'expo.out' }, 0.1);
  });

  fresh('[data-parallax]').forEach((node) => {
    const img = qs('img', node);
    if (!img) return;
    gsap.fromTo(img, { yPercent: -7 }, {
      yPercent: 7, ease: 'none',
      scrollTrigger: { trigger: node, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  fresh('.motif').forEach((node) => {
    const paths = qsa('path', node);
    gsap.set(paths, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.to(paths, {
      strokeDashoffset: 0, duration: 1.4, stagger: 0.45, ease: 'power2.inOut',
      scrollTrigger: trigger(node.parentElement, 'top 75%'),
    });
  });

  fresh('.rule').forEach((node) => {
    gsap.from(node, { scaleX: 0, duration: 1, ease: 'expo.out', scrollTrigger: trigger(node, 'top 92%') });
  });

  fresh('[data-count]').forEach((node) => {
    const counter = { value: 0 };
    const target = Number(node.dataset.count);
    gsap.to(counter, {
      value: target, duration: 2.2, ease: 'power2.out',
      scrollTrigger: trigger(node, 'top 90%'),
      onUpdate: () => { node.textContent = Math.round(counter.value); },
    });
  });

  window.ScrollTrigger.refresh();
}

function waitForFonts() {
  const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
  return Promise.race([document.fonts?.ready ?? Promise.resolve(), timeout]);
}
