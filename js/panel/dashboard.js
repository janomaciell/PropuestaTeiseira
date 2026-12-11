// Dashboard: KPIs con contadores, gráfico SVG de obras por etapa,
// próximas visitas y últimas consultas. Todo filtrado por sede.

import { ETAPAS } from '../config.js';
import { load } from '../utils/store.js';
import { formatDate, formatM2, formatMoney, formatNumber, toISODate } from '../utils/format.js';
import { el } from '../utils/dom.js';
import { bySede, countUp, sedeDot } from './ui.js';
import { resolveEvents, weekStart } from './agenda.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, text) => {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  if (text !== undefined) node.textContent = text;
  return node;
};

function kpi(label, value, format, hint) {
  const valueNode = el('p', { class: 'kpi__value', text: '0' });
  countUp(valueNode, value, format);
  return el('article', { class: 'kpi' }, [
    el('p', { class: 'kpi__label', text: label }),
    valueNode,
    el('p', { class: 'kpi__hint', text: hint }),
  ]);
}

function stageChart(obras) {
  const counts = ETAPAS.map((etapa) => obras.filter((obra) => obra.etapa === etapa).length);
  const max = Math.max(1, ...counts);
  const width = 520;
  const height = 240;
  const barWidth = 56;
  const gap = (width - barWidth * ETAPAS.length) / (ETAPAS.length - 1);
  const chartHeight = 170;
  const chart = svg('svg', { class: 'chart', viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': `Obras por etapa: ${ETAPAS.map((e, i) => `${e} ${counts[i]}`).join(', ')}` });

  [0, 0.5, 1].forEach((ratio) => {
    const y = 20 + chartHeight * (1 - ratio);
    chart.append(svg('line', { class: 'chart__grid', x1: 0, x2: width, y1: y, y2: y }));
  });

  counts.forEach((count, index) => {
    const barHeight = Math.max(2, (count / max) * chartHeight);
    const x = index * (barWidth + gap);
    const y = 20 + chartHeight - barHeight;
    const bar = svg('rect', { class: `chart__bar${ETAPAS[index] === 'Obra' ? ' chart__bar--accent' : ''}`, x, y, width: barWidth, height: barHeight, rx: 2, style: `animation-delay:${index * 80}ms` });
    bar.append(svg('title', {}, `${ETAPAS[index]}: ${count}`));
    chart.append(bar);
    chart.append(svg('text', { class: 'chart__value', x: x + barWidth / 2, y: y - 8, 'text-anchor': 'middle' }, String(count)));
    chart.append(svg('text', { class: 'chart__label', x: x + barWidth / 2, y: height - 22, 'text-anchor': 'middle' }, ETAPAS[index].split(' ')[0].toUpperCase()));
    if (ETAPAS[index].includes(' ')) chart.append(svg('text', { class: 'chart__label', x: x + barWidth / 2, y: height - 8, 'text-anchor': 'middle' }, ETAPAS[index].split(' ').slice(1).join(' ').toUpperCase()));
  });
  return chart;
}

function upcomingVisits(events) {
  const today = toISODate(new Date());
  const upcoming = events.filter((event) => event.fecha >= today).sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`)).slice(0, 5);
  if (!upcoming.length) return el('p', { class: 'empty', text: 'Sin visitas próximas esta semana.' });
  return el('ul', { class: 'mini-list', role: 'list' }, upcoming.map((event) => el('li', {}, [
    sedeDot(event.sede),
    el('span', { text: event.titulo }),
    el('span', { class: 'meta', text: `${formatDate(event.fecha).slice(0, 6)} · ${event.hora}` }),
  ])));
}

function latestLeads(consultas) {
  const latest = [...consultas].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5);
  if (!latest.length) return el('p', { class: 'empty', text: 'Sin consultas.' });
  return el('ul', { class: 'mini-list', role: 'list' }, latest.map((consulta) => el('li', {}, [
    sedeDot(consulta.sede),
    el('span', { text: `${consulta.nombre} — ${consulta.tipo}` }),
    el('span', { class: 'meta', text: consulta.estado }),
  ])));
}

export async function renderDashboard(container, { sede }) {
  const [obrasAll, consultasAll, honorarios, agenda] = await Promise.all([load('obras'), load('consultas'), load('honorarios'), load('agenda')]);
  const obras = obrasAll.filter(bySede(sede));
  const activas = obras.filter((obra) => obra.etapa !== 'Entregada');
  const consultas = consultasAll.filter(bySede(sede));
  const obraIds = new Set(obras.map((obra) => obra.id));
  const porCobrar = honorarios.filter((fee) => obraIds.has(fee.obraId) && fee.estado !== 'pagado');
  const vencidos = porCobrar.filter((fee) => fee.estado === 'vencido').length;
  const events = resolveEvents(agenda, weekStart(new Date())).filter(bySede(sede));

  container.append(
    el('section', { class: 'kpis', 'aria-label': 'Indicadores' }, [
      kpi('Obras activas', activas.length, (v) => String(Math.round(v)), `${obras.length - activas.length} entregadas`),
      kpi('Consultas nuevas', consultas.filter((c) => c.estado === 'Nueva').length, (v) => String(Math.round(v)), `${consultas.length} en total`),
      kpi('m² en proyecto', activas.reduce((sum, obra) => sum + Number(obra.m2 || 0), 0), (v) => formatM2(Math.round(v)), 'Obras activas'),
      kpi('Honorarios por cobrar', porCobrar.reduce((sum, fee) => sum + fee.monto, 0), (v) => formatMoney(v), `${formatNumber(vencidos)} vencidos`),
    ]),
    el('div', { class: 'grid-cards grid-cards--2' }, [
      el('section', { class: 'card' }, [el('h2', { class: 'card__title', text: 'Obras por etapa' }), stageChart(obras)]),
      el('section', { class: 'card' }, [el('h2', { class: 'card__title', text: 'Próximas visitas y reuniones' }), upcomingVisits(events)]),
    ]),
    el('div', { class: 'grid-cards', style: 'margin-top: var(--space-4)' }, [
      el('section', { class: 'card' }, [el('h2', { class: 'card__title', text: 'Últimas consultas' }), latestLeads(consultas)]),
    ]),
  );
}
