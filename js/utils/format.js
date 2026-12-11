// Formatos de presentación (es-AR).

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const number = new Intl.NumberFormat('es-AR');
const dateShort = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
const dateDay = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: '2-digit' });

export const formatMoney = (value) => money.format(Number(value) || 0);
export const formatNumber = (value) => number.format(Number(value) || 0);
export const formatM2 = (value) => `${formatNumber(value)} m²`;

export function formatDate(iso) {
  const date = new Date(`${iso}`.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(date.getTime()) ? '—' : dateShort.format(date);
}

export const formatWeekday = (date) => dateDay.format(date);

/** Fecha local en formato YYYY-MM-DD. */
export function toISODate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
