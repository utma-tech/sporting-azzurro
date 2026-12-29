// Sugerencia de carga. Regla simple y explicable: compara lo hecho con lo pedido en la última sesión del mismo ejercicio.
import { num, rango, repsHechas, repsMin, repsMax, kgf } from './util.js';
import { aPaso, kilosDe, kilosPara } from './maximos.js';
import { masPesado, pesoValido } from './carga.js';
/** @typedef {{kg:number,por:string,accion:'subir'|'mantener'|'bajar'|'objetivo'|'inicio'}} Sugerencia */
/** series de aproximación: parte de la carga de trabajo y repeticiones */
export const APROX = [[.4, 8], [.6, 5], [.75, 3]];
/** kilos de una serie de aproximación; nunca menos que la barra @param {number|null} trabajo @param {number} i */
export const kilosAprox = (trabajo, i) => trabajo ? aPaso(Math.max(20, trabajo * APROX[i][0])) : null;
const paso = (/** @type {number} */ kg) => kg < 20 ? 1 : 2.5;
/** @param {import('./programa.js').Item} x lo pedido hoy @param {{series:any[],r:string,s:number}|null} ant última vez (solo series marcadas) @param {number|null} max máximo estimado @returns {Sugerencia|null} */
export function sugerir(x, ant, max) {
  if (x.u !== 'kg') return null;
  if (x.kg) return { kg: x.kg, accion: 'objetivo', por: 'Es la carga que te marcó el preparador físico.' };
  if (x.pctObj && max) return { kg: kilosDe(max, x.pctObj), accion: 'objetivo', por: `Es el ${kgf(x.pctObj)} % de tu máximo estimado, como te marcó el preparador físico.` };
  const L = ant ? ant.series.filter(l => l && l.ok && pesoValido(l.kg)) : [];
  if (!L.length || !ant) { const k = max && x.pct ? kilosPara(max, x.pct) : null; return k ? { kg: k[0], accion: 'inicio', por: `Todavía no hay registros de este ejercicio. Es el ${rango(x.pct)?.[0]} % de tu máximo estimado: si te sobran más repeticiones que las pedidas, subí.` } : null }
  const kg = masPesado(L), top = L.filter(l => num(l.kg) === kg), pide = repsMin(ant.r), techo = repsMax(ant.r), rir = rango(x.rir);
  const reps = Math.min(...top.map(l => repsHechas(l, ant.r))), R = top.map(l => num(l.rir)).filter(v => v !== null), r = R.length ? Math.min(.../** @type {number[]} */ (R)) : null, p = paso(kg);
  if (reps < pide) return { kg: Math.max(p, aPaso(kg - Math.max(p, kg * .05), p)), accion: 'bajar', por: `La última vez hiciste ${reps} de ${pide} repeticiones con ${kgf(kg)} kg. Bajá un poco y completá todas.` };
  if (r !== null && rir && r < rir[0]) return { kg: Math.max(p, aPaso(kg - p, p)), accion: 'bajar', por: `Con ${kgf(kg)} kg terminaste con RIR ${r} y hoy se pide ${x.rir}.` };
  if (L.length < ant.s) return { kg, accion: 'mantener', por: `La última vez quedaron series sin hacer con ${kgf(kg)} kg. Repetí el peso y completalas.` };
  if (r !== null && rir && r > rir[1]) return { kg: aPaso(kg + p, p), accion: 'subir', por: `Completaste todo con ${kgf(kg)} kg y te sobraban ${r} repeticiones; hoy se pide RIR ${x.rir}.` };
  if (!rir && techo > pide && reps >= techo) return { kg: aPaso(kg + p, p), accion: 'subir', por: `Llegaste a ${techo} repeticiones en todas las series con ${kgf(kg)} kg.` };
  return { kg, accion: 'mantener', por: `La última vez cumpliste con ${kgf(kg)} kg.${rir && r === null ? ' Anotá el RIR para poder ajustar mejor.' : ''}` };
}
