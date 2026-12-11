// Honorarios: cobros por obra con estado pagado / pendiente / vencido.

import { load, newId, save } from '../utils/store.js';
import { formatDate, formatMoney, toISODate } from '../utils/format.js';
import { el } from '../utils/dom.js';
import { bySede, countUp, field, input, openModal, select, showFieldErrors } from './ui.js';

const ESTADOS = ['pagado', 'pendiente', 'vencido'];
let filtro = 'todos';

function summaryCard(label, value, hint) {
  const node = el('p', { class: 'kpi__value', text: '0' });
  countUp(node, value, formatMoney);
  return el('article', { class: 'kpi' }, [el('p', { class: 'kpi__label', text: label }), node, el('p', { class: 'kpi__hint', text: hint })]);
}

function openFeeForm(obras, { onSave }) {
  const form = el('div', { class: 'form-grid' }, [
    field('Obra', select('obraId', obras.map((obra) => [obra.id, obra.nombre]), obras[0]?.id), { span2: true }),
    field('Concepto *', input('concepto', '', { maxlength: 80, placeholder: 'Ej.: Dirección de obra · cuota 4' }), { span2: true }),
    field('Monto (ARS) *', input('monto', '', { type: 'number', min: 1, inputmode: 'numeric' })),
    field('Vencimiento', input('vencimiento', toISODate(new Date()), { type: 'date' })),
    field('Estado', select('estado', ESTADOS, 'pendiente')),
  ]);
  openModal({
    title: 'Nuevo cobro',
    body: [form],
    actions: [
      { label: 'Cancelar', variant: 'btn--ghost' },
      { label: 'Guardar', variant: 'btn--accent', onClick: () => {
        const value = (name) => form.querySelector(`[name="${name}"]`).value.trim();
        const values = { obraId: value('obraId'), concepto: value('concepto'), monto: Number(value('monto')), vencimiento: value('vencimiento'), estado: value('estado') };
        const errors = {};
        if (values.concepto.length < 3) errors.concepto = 'Ingresá el concepto.';
        if (!(values.monto > 0)) errors.monto = 'Ingresá un monto mayor a 0.';
        if (!showFieldErrors(form, errors)) return false;
        onSave({ id: newId('h'), ...values });
        return undefined;
      } },
    ],
  });
}

export async function renderHonorarios(container, { sede, toast, rerender }) {
  const [honorarios, obrasAll] = await Promise.all([load('honorarios'), load('obras')]);
  const obras = obrasAll.filter(bySede(sede));
  const obraIds = new Set(obras.map((obra) => obra.id));
  const fees = honorarios.filter((fee) => obraIds.has(fee.obraId));
  const total = (estado) => fees.filter((fee) => fee.estado === estado).reduce((sum, fee) => sum + fee.monto, 0);

  const persist = (list, message) => { save('honorarios', list); toast(message); rerender(); };
  const setEstado = (id, estado) => persist(honorarios.map((fee) => (fee.id === id ? { ...fee, estado } : fee)), `Cobro marcado como ${estado}`);

  const filters = el('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrar por estado' }, ['todos', ...ESTADOS].map((estado) =>
    el('button', { class: 'chip', type: 'button', 'aria-pressed': String(filtro === estado), text: estado, onclick: () => { filtro = estado; rerender(); } })));

  const groups = obras.map((obra) => {
    const rows = fees.filter((fee) => fee.obraId === obra.id && (filtro === 'todos' || fee.estado === filtro));
    if (!rows.length) return null;
    const pendiente = rows.filter((fee) => fee.estado !== 'pagado').reduce((sum, fee) => sum + fee.monto, 0);
    return el('section', { class: 'card fee-group' }, [
      el('header', { class: 'fee-group__head' }, [
        el('h2', { class: 'obra-row__name', text: obra.nombre }),
        el('span', { class: 'label', text: `Por cobrar ${formatMoney(pendiente)}` }),
      ]),
      el('div', { class: 'table-scroll' }, [el('table', { class: 'panel-table' }, [
        el('thead', {}, [el('tr', {}, ['Concepto', 'Vencimiento', 'Monto', 'Estado'].map((h) => el('th', { scope: 'col', text: h })))]),
        el('tbody', {}, rows.map((fee) => {
          const estadoSelect = el('select', { class: `select select--sm estado--${fee.estado}`, 'aria-label': `Estado de ${fee.concepto}` },
            ESTADOS.map((estado) => el('option', { value: estado, text: estado, selected: estado === fee.estado })));
          estadoSelect.addEventListener('change', () => setEstado(fee.id, estadoSelect.value));
          return el('tr', {}, [
            el('td', { text: fee.concepto }),
            el('td', { text: formatDate(fee.vencimiento) }),
            el('td', { class: 'num-cell', text: formatMoney(fee.monto) }),
            el('td', {}, [estadoSelect]),
          ]);
        })),
      ])]),
    ]);
  }).filter(Boolean);

  container.append(
    el('section', { class: 'kpis kpis--3', 'aria-label': 'Resumen de honorarios' }, [
      summaryCard('Cobrado', total('pagado'), `${fees.filter((f) => f.estado === 'pagado').length} cobros`),
      summaryCard('Pendiente', total('pendiente'), `${fees.filter((f) => f.estado === 'pendiente').length} cobros`),
      summaryCard('Vencido', total('vencido'), `${fees.filter((f) => f.estado === 'vencido').length} cobros`),
    ]),
    el('div', { class: 'toolbar' }, [
      filters,
      el('button', { class: 'btn btn--accent btn--sm', type: 'button', text: '+ Nuevo cobro', onclick: () => openFeeForm(obras.length ? obras : obrasAll, { onSave: (fee) => persist([...honorarios, fee], 'Cobro agregado') }) }),
    ]),
    ...(groups.length ? groups : [el('p', { class: 'empty', text: 'No hay cobros con este filtro.' })]),
  );
}
