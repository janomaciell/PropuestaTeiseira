# CLAUDE.md — Propuesta web Teisceira + Claverie

## Objetivo
Prototipo navegable multipágina para presentar en persona al estudio de arquitectura
**Teisceira + Claverie** (Pinamar / General Madariaga). Vende tres cosas:
1. **Sitio público** (home, proyectos, ficha, estudio, servicios, contacto).
2. **Portal de obra** para clientes (`portal.html`).
3. **Panel de gestión interno** (`/panel`).
Se muestra en celular y tablet: tiene que verse impecable en 390 / 768 / 1440 px.

## Reglas de trabajo
- KISS / YAGNI. Nombres descriptivos, funciones chicas, sin código muerto ni dependencias innecesarias.
- Commits semánticos (`feat:`, `fix:`, `docs:`, `chore:`), uno por etapa.
- Nunca `innerHTML` con datos de usuario o de localStorage: usar `el()` de `js/utils/dom.js` (textContent).
  Las plantillas estáticas (header/footer en `js/layout.js`) sí usan innerHTML porque no tienen datos de usuario.
- Mantener este archivo actualizado al cerrar cada etapa.

## Stack y decisiones
- HTML5 + CSS vanilla con variables + JS vanilla (ES modules). Sin build, sin frameworks.
- GSAP 3.13 (+ ScrollTrigger + SplitText, gratuitos desde 3.13) y Lenis 1.3 por CDN (jsDelivr), cargados con `defer`
  antes del módulo de la página (el orden de ejecución está garantizado).
- Si GSAP no carga o hay `prefers-reduced-motion`, se agrega `.reduced-motion` a `<html>` y todo se muestra sin animar.
- Datos en `/data/*.json`. `js/utils/store.js` lee primero `localStorage` (`tc:data:<nombre>`) y si no, el JSON.
  Panel, formularios y portal escriben ahí. "Restablecer demo" borra el prefijo `tc:data:`.
- Transiciones entre páginas: View Transitions API cross-document (`@view-transition`) con fallback de cortina en JS
  cuando el navegador no tiene `pagereveal`.
- Terracota real del logo: **#B4391C** (muestreado del logo; el brief sugería #A6432A).
  Para texto chico sobre carbón se usa `--terracota-light` #E8876C (contraste 4.8:1, AA).
- Tipografías: Manrope (300–600) + JetBrains Mono (400–500), Google Fonts con `display=swap`.
- El "+" de la marca = escuadra en L (`M4 50H50V100`) + arco (`M50 0A50 50 0 0 0 100 50`), con `pathLength="1"`
  para animar `stroke-dashoffset`.

## Estructura
```
index.html proyectos.html proyecto.html estudio.html servicios.html contacto.html portal.html
panel/index.html
css/  tokens.css base.css components.css pages.css panel.css
js/   config.js layout.js site.js projects.js sections.js  (compartidos)
      home.js proyectos.js proyecto.js estudio.js servicios.js contacto.js portal.js (uno por página)
      panel/  (panel.js + un módulo por sección)
      utils/  dom.js store.js format.js
data/ proyectos.json obras.json consultas.json agenda.json honorarios.json
assets/ img/ docs/ logo-tc.svg favicon.svg og-image.jpg
```

## Datos reales vs. ejemplo
**Reales** (del brief y del Instagram @teisceiraclaverie.arq):
- Nombre, socios, oficinas (Av. Shaw 350, Pinamar / Alberti 913, Gral. Madariaga), claim "Arquitectura hecha para habitar".
- Guillermo: UBA, +30 años, años en Buenos Aires, volvió a Madariaga en 2017, +100 viviendas en Madariaga, Pinamar,
  Cariló, Villa Robles y Costa Esmeralda; se ocupa de gestión y construcción (Constructora ARXTE S.A.); Agustina del diseño.
- Goleta Hércules: Pinamar, en construcción, +600 m² en dos plantas, hormigón.
- **A validar con el estudio:** el brief dice que la sociedad nace en 2020; el post de Instagram dice que Agustina se
  sumó en 2019 "y así nació T + C". En el timeline figuran ambos hitos.

**Ejemplo / reemplazar** (marcados `"demo": true` en `/data` o con "(demo)" en el texto):
- Todos los proyectos salvo Goleta Hércules, obras del panel salvo Goleta, consultas, agenda, honorarios, hitos, mensajes.
- Bio de Agustina Claverie (placeholder "completar").
- WhatsApp y mail (`js/config.js`, `placeholder: true`).
- PDFs de planos en `assets/docs/*-ejemplo.pdf` (generados, no son planos reales).

## Imágenes
Reales (bajadas del Instagram público del estudio, recortadas y en webp):
- `assets/img/socios-teisceira-claverie.webp`, `guillermo-teisceira.webp`, `agustina-claverie.webp` (recorte de la foto de socios)
- `assets/img/goleta-hercules-frame.webp` (frame del reel), `goleta-hercules-obra.webp` (recorte de ese frame)

**Unsplash — reemplazar por fotos reales del estudio** (se sirven desde images.unsplash.com con `?w=&q=70&auto=format`):
photo-1698994705178-d244d73ea573, photo-1780211662668-5f3311237b07, photo-1730170787463-53a7074137fa,
photo-1549791084-5f78368b208b, photo-1518107784960-eb57c673a7ba, photo-1605018075968-b014b8d2e487,
photo-1587487698423-16ab1fc388b0, photo-1625390711106-3728815ebcd9, photo-1768833684010-e2bfbcb57eec,
photo-1778731525593-5d14356f3dba, photo-1755884932029-c26586a7b06a, photo-1691247745529-729ce4906380,
photo-1646547329078-924f043c9463, photo-1635587780815-b0fca0fceb79, photo-1632277113842-4db3981cea58,
photo-1583723136127-f76c737ffc91, photo-1618832515490-e181c4794a45, photo-1517581177682-a085bb7ffb15,
photo-1593012671976-1422185230fb, photo-1554743096-a4afca389293, photo-1604326531570-2689ea7ae287,
photo-1755884931500-5f1d5e42f834

## Cómo correr
Servidor estático en la raíz (los ES modules no funcionan con `file://`):
`python3 -m http.server 5173` → http://localhost:5173

## Estado
- [x] Etapa 1: tokens, base, componentes, loader, navbar, menú, cursor, transiciones, home.
- [x] Etapa 2: proyectos (filtros con Flip), ficha con rótulo y lightbox, estudio (carruseles "Conocé a…" + timeline), servicios (diagrama de proceso), contacto (sedes con mapa + formulario validado que guarda en localStorage).
- [x] Etapa 3: portal del cliente (login demo cliente/goleta2026, sesión en sessionStorage; lee la obra con `portalUsuario` desde el store: etapas, fotos, documentos, hitos, honorarios y mensajes).
- [x] Etapa 4: panel (/panel, login demo estudio/tc2026, router por hash, filtro global por sede): dashboard con KPIs y gráfico SVG, CRUD de obras con fotos comprimidas a dataURL y mensajes (se ven en el portal), kanban de consultas con drag por Pointer Events + selector accesible, portfolio (publicar/destacar/ordenar), agenda semanal, honorarios, "Restablecer demo".
- [x] Etapa 5: pulido responsive (390/768/1440 + oscuro). Tabla de honorarios en tarjetas en celular, filas de obras apiladas, KPI de montos sin desborde, pasos del proceso con contraste AA. Lighthouse móvil local (home): 90 / 96+ / 100 / 100.
- [x] README.md (demo, real vs simulado, requisitos de seguridad) y vercel.json (cabeceras de seguridad, caché de assets).
- [ ] Etapa 6: deploy. Pendiente, lo hace el dueño de la cuenta de Vercel:
  `npx vercel login` y después `npx vercel deploy --prod` desde la raíz (sin build, preset "Other"),
  o subir el repo a GitHub e importarlo en Vercel.

## Próximos pasos
1. Deploy en Vercel y pasar el link (y un QR) al estudio.
2. Con la URL final: hacer absolutos `og:image` y `og:url` en todas las páginas.
3. Validar con el estudio: año de inicio (2019 vs 2020), WhatsApp, mail, bio de Agustina, fotos reales para reemplazar Unsplash.
4. Para producción (ver README): backend con autenticación, aislamiento por cliente, archivos privados con URLs firmadas,
   rate limiting, backups, CMS o panel conectado a base de datos, dominio propio, analytics y política de privacidad.
