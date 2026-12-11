// Servicios: detalle de cada servicio y diagrama de proceso animado.

import { animateProcess } from './sections.js';
import { initSite } from './site.js';
import { qs } from './utils/dom.js';

initSite().then(() => animateProcess(qs('[data-process]')));
