// Datos del jugador: {clave: {v: valores, h: hora de cada campo}}. La misma fusión que hace la base en _datos_fundir.
/** @typedef {Object<string,{v:Object<string,any>,h:Object<string,number>}>} Datos */
const texto = (/** @type {any} */ x) => x === undefined || x === null ? 'null' : JSON.stringify(x);
/** Edita campos de un dato. Devuelve los que cambiaron @param {Datos} D @param {string} k @param {Object<string,any>} campos @param {number} hora */
export function editar(D, k, campos, hora) {
  const f = D[k] || { v: {}, h: {} }, cambio = [];
  for (const c in campos) { const n = campos[c] === undefined ? null : campos[c]; if (texto(f.v[c]) === texto(n)) continue; if (n === null) delete f.v[c]; else f.v[c] = n; f.h[c] = Math.max(hora, (f.h[c] || 0) + 1); cambio.push(c) }
  if (cambio.length) D[k] = f; return cambio;
}
/** Suma lo que llegó de la nube: por campo queda la edición más reciente. Devuelve las claves que cambiaron acá
 * @param {Datos} D @param {[string,any,any][]} filas */
export function fundir(D, filas) {
  const out = [];
  for (const [k, v, h] of filas) {
    const f = D[k] || { v: {}, h: {} }; let c = false;
    for (const x in h) { const a = f.h[x]; if (a === undefined || h[x] > a || (h[x] === a && texto(v[x]) > texto(f.v[x]))) { if (texto(f.v[x]) !== texto(v[x])) c = true; f.h[x] = h[x]; if (v[x] === undefined) delete f.v[x]; else f.v[x] = v[x] } }
    D[k] = f; if (c) out.push(k);
  }
  return out;
}
/** Cola: qué campos faltan subir → lo que se manda @param {Datos} D @param {Object<string,string[]>} cola */
export function paraSubir(D, cola) {
  /** @type {Object<string,Object<string,[number,any]>>} */ const o = {};
  for (const k in cola) { const f = D[k]; if (!f) continue; o[k] = {}; cola[k].forEach(c => o[k][c] = [f.h[c], f.v[c] === undefined ? null : f.v[c]]) }
  return o;
}
/** Saca de la cola lo confirmado, salvo lo que se volvió a editar mientras subía @param {Datos} D @param {Object<string,string[]>} cola @param {Object<string,Object<string,[number,any]>>} enviado */
export function confirmar(D, cola, enviado) {
  for (const k in enviado) { const q = (cola[k] || []).filter(c => !enviado[k][c] || (D[k] && D[k].h[c] > enviado[k][c][0])); if (q.length) cola[k] = q; else delete cola[k] }
}
/** Un celular con la hora adelantada deja ediciones con fecha futura: se bajan a la hora del servidor, así no tapan lo que se corrija después en otro lado.
 * Lo que todavía falta subir queda un instante más nuevo @param {Datos} D @param {Object<string,string[]>} cola @param {number} ahora hora del servidor */
export function sinFuturo(D, cola, ahora) { for (const k in D) { const h = D[k].h, q = cola[k] || []; for (const c in h) if (h[c] > ahora) h[c] = q.includes(c) ? ahora + 1 : ahora } }
export const pendientes = (/** @type {Object<string,string[]>} */ cola) => Object.keys(cola).length;

/* ---------- LECTURA ---------- */
/** @param {Datos} D @param {string} k @returns {Object<string,any>} */
export const leer = (D, k) => (D[k] && D[k].v) || {};
export const kSerie = (/** @type {number} */ a, /** @type {string} */ ses, /** @type {string} */ ej, /** @type {number|string} */ i) => `l/${a}/${ses}/${ej}/${i}`;
/** Series de una sesión: {ejercicio: {trabajo: [...], aprox: [...]}} @param {Datos} D @param {number} a @param {string} ses */
export function seriesDe(D, a, ses) {
  const p = `l/${a}/${ses}/`; /** @type {Object<string,{trabajo:any[],aprox:any[]}>} */ const o = {};
  for (const k in D) if (k.startsWith(p)) { const [ej, i] = k.slice(p.length).split('/'), q = o[ej] ||= { trabajo: [], aprox: [] }; if (i[0] === 'a') q.aprox[+i.slice(1)] = D[k].v; else if (+i < 20) q.trabajo[+i] = D[k].v }
  return o;
}
/** cuántas series marcadas tiene cada ejercicio @param {ReturnType<typeof seriesDe>} S */
export function hechasDe(S) { /** @type {Object<string,number>} */ const o = {}; for (const e in S) { let n = 0; S[e].trabajo.forEach((l, i) => { if (l && l.ok) n = i + 1 }); if (n) o[e] = n } return o }
/** claves con un prefijo, ordenadas @param {Datos} D @param {string} p */
export const conPrefijo = (D, p) => Object.keys(D).filter(k => k.startsWith(p)).sort();
