// Persistencia de la demo: los datos base viven en /data/*.json y
// cualquier cambio hecho desde el panel o los formularios se guarda en
// localStorage con el prefijo "tc:data:". "Restablecer demo" borra ese prefijo.

const PREFIX = 'tc:data:';
const cache = new Map();

function dataUrl(name) {
  const base = location.pathname.includes('/panel/') ? '../data/' : 'data/';
  return `${base}${name}.json`;
}

export async function load(name) {
  if (cache.has(name)) return structuredClone(cache.get(name));
  const saved = readLocal(name);
  const data = saved ?? await fetchJson(name);
  cache.set(name, data);
  return structuredClone(data);
}

export function save(name, data) {
  cache.set(name, structuredClone(data));
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn('No se pudo guardar en localStorage (¿espacio lleno?)', error);
    return false;
  }
}

export function resetDemo() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .forEach((key) => localStorage.removeItem(key));
  cache.clear();
}

export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function readLocal(name) {
  try {
    const raw = localStorage.getItem(PREFIX + name);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function fetchJson(name) {
  const response = await fetch(dataUrl(name));
  if (!response.ok) throw new Error(`No se pudo cargar ${name}.json`);
  return response.json();
}
