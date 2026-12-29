// Máximo estimado con la fórmula de Epley sobre repeticiones totales al fallo (hechas + RIR).
import { kgf, num, rango, repsHechas } from './util.js';
import { enPeriodo, masPesado, volumen } from './carga.js';
export const TOPE_REPS = 10; // con más, el error de la fórmula crece demasiado
export const aPaso = (/** @type {number} */ kg, paso = 2.5) => Math.round(kg / paso) * paso;
/** @param {any} kg @param {any} reps @param {any} rir @returns {number|null} */
export function estimar(kg, reps, rir) { const k = num(kg), r = num(reps), i = num(rir) ?? 0; if (!k || k <= 0 || k > 500 || !r || r <= 0 || i < 0 || r + i > TOPE_REPS) return null; return r + i === 1 ? k : k * (1 + (r + i) / 30); }
/** RIR que da la fórmula a un porcentaje del máximo haciendo r repeticiones @param {number} pct @param {number} r */
export const rirA = (pct, r) => 30 * (100 / pct - 1) - r;
/** kilos que corresponden a un porcentaje del máximo, al salto de disco más cercano @param {number} max @param {number} pct */
export const kilosDe = (max, pct) => aPaso(max * pct / 100);
/** kilos para un rango de porcentaje @param {number} max @param {any} pct @returns {[number,number]|null} */
export function kilosPara(max, pct) { const r = rango(pct); return r && [kilosDe(max, r[0]), kilosDe(max, r[1])]; }
/** la serie de la que sale un máximo guardado @param {any} e */
export const serieDe = e => e && e.ekg && e.er ? `de ${kgf(num(e.ekg) || 0)} kg × ${e.er}${e.ei != null ? ` con RIR ${e.ei}` : ''}` : 'sin la serie guardada';
/** una serie en palabras @param {any} l @param {string} u @param {string} r */
export const textoSerie = (l, u, r) => u === 'kg' ? `${l.kg ? l.kg + ' kg' : 'sin peso'} × ${repsHechas(l, r)}${l.rir != null && l.rir !== '' ? ` (RIR ${l.rir})` : ''}` : u === 'bw' ? `${repsHechas(l, r)} reps` : r;
/** Mejor registro de cada vez y el más alto de todos: el récord o, con fechas, el del período @param {any} h @param {string} [a] @param {string} [b] */
export function evolucion(h, a, b) {
  const kg = h.u === 'kg', P = h.veces.map((/** @type {any} */ v) => { const L = v.series, top = kg ? masPesado(L) : Math.max(...L.map((/** @type {any} */ l) => repsHechas(l, v.r))), e = kg ? Math.max(0, ...L.map((/** @type {any} */ l) => estimar(l.kg, repsHechas(l, v.r), l.rir) || 0)) : 0, vol = kg ? volumen(L, v.r) : 0; return { ...v, top, e, vol } }).filter((/** @type {any} */ p) => p.top > 0 && (!a || !b || enPeriodo(p, a, b)));
  const rec = P.reduce((/** @type {any} */ m, /** @type {any} */ p) => !m || p.top > m.top ? p : m, null); return { P, rec, kg };
}
/** el peso más alto de cada semana de un programa, o 0 @param {any} h @param {number} asig @param {number} n semanas */
export const porSemanaDe = (h, asig, n) => Array.from({ length: n }, (_, i) => masPesado(h.veces.filter((/** @type {any} */ v) => v.asig === asig && v.sem === i + 1).flatMap((/** @type {any} */ v) => v.series)));
