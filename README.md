# Teisceira + Claverie: propuesta web

Prototipo navegable para el estudio de arquitectura **Teisceira + Claverie** (Pinamar / General Madariaga).
Incluye tres productos:

| Producto | Dónde | Acceso demo |
|---|---|---|
| Sitio público | `index.html`, `proyectos.html`, `proyecto.html?id=…`, `estudio.html`, `servicios.html`, `contacto.html` | abierto |
| Portal de obra para clientes | `portal.html` | usuario **cliente** · clave **goleta2026** |
| Panel de gestión interno | `panel/` | usuario **estudio** · clave **tc2026** |

## Cómo correrlo

Es un sitio estático (HTML + CSS + JS con ES modules, sin build). Los módulos no funcionan con `file://`,
así que hace falta un servidor local:

```bash
python3 -m http.server 5173
```

Después abrir http://localhost:5173.

## Recorrido sugerido para la demo

1. **Home**: loader con el "+", hero de Goleta Hércules, obras destacadas con scroll horizontal y proceso.
2. **Proyectos**: filtros (Vivienda, Reforma, Comercial, Interiorismo, En obra) y ficha con rótulo de plano y galería.
3. **Contacto**: completar el formulario. La consulta aparece en el panel, en la columna "Nueva".
4. **Panel** (`estudio` / `tc2026`): mover la consulta en el kanban, editar el avance de Goleta Hércules y responder un mensaje.
5. **Portal** (`cliente` / `goleta2026`): ver el avance, las fotos y el mensaje que se acaba de escribir desde el panel.
6. En el panel, **Restablecer demo** vuelve todo a los datos originales.

## Qué es real y qué es simulado

**Real** (tomado del brief y del Instagram público @teisceiraclaverie.arq): nombre, socios, sedes
(Av. Shaw 350, Pinamar / Alberti 913, Gral. Madariaga), claim, trayectoria de Guillermo Teisceira,
obra Goleta Hércules y las fotos de socios y de la obra.

**Simulado / a reemplazar:**
- Todos los proyectos salvo Goleta Hércules y todas las fotos de Unsplash (listadas en `CLAUDE.md`).
- Obras del panel, consultas, agenda, honorarios, hitos y mensajes (marcados `"demo": true` o "(demo)").
- Bio de Agustina Claverie, WhatsApp y mail (`js/config.js`).
- PDFs de planos (`assets/docs/*-ejemplo.pdf`).
- **Los logins.** Las credenciales están en el código y los datos se guardan en el `localStorage`
  del navegador: cada persona que abre la demo ve su propia copia y nada se comparte entre dispositivos.

## Seguridad: qué necesita la versión real

Este prototipo no tiene backend. Para usarlo con clientes reales hace falta:

- **Backend con autenticación real**: contraseñas con hash (argon2/bcrypt), sesiones o tokens con
  expiración, recuperación de clave y, para el panel, segundo factor.
- **Aislamiento por cliente**: cada consulta al servidor filtra por el usuario autenticado; un cliente
  nunca puede ver la obra, los documentos ni los honorarios de otro (control de acceso en el servidor,
  no en el front).
- **Archivos privados con URLs firmadas** y de corta duración para planos, fotos y comprobantes.
- **Rate limiting** en login y en el formulario de contacto, más un captcha liviano o un honeypot del lado del servidor.
- **Backups** automáticos de la base y de los archivos, con prueba de restauración.
- Validación de todos los datos también en el servidor, HTTPS, cabeceras de seguridad (CSP) y registro de accesos.

En el front ya se respeta: nada de `innerHTML` con datos de usuarios (todo pasa por `textContent`),
validación de formularios, honeypot en contacto y ningún secreto en el código.

## Stack

HTML5, CSS con variables y JS vanilla (ES modules). GSAP 3.13 (ScrollTrigger, SplitText, Flip) y Lenis por CDN.
Transiciones con View Transitions API y cortina de respaldo. Respeta `prefers-reduced-motion`.
Datos en `/data/*.json`. Detalle de decisiones y estructura en [`CLAUDE.md`](CLAUDE.md).

## Deploy

Sin build: en Vercel se importa el repo con el preset "Other" y la raíz como directorio de salida.
`vercel.json` agrega cabeceras de seguridad y caché para assets.
