// Asistencia. Lo que marcó el cuerpo técnico manda; si nadie marcó, una sesión finalizada o un esfuerzo de cancha registrado cuentan como presente.
import { porciento } from './carga.js';
/** @typedef {'presente'|'ausente'|'justificado'} Estado */
/** @param {{marcas:any[][],hechas:any[][]}} x marcas: [actividad, jugador, estado, por] · hechas: [jugador, tipo, fecha, asig, sem, dia, actividad] */
export function indice(x) {
  const M = new Map(x.marcas.map(m => [m[0] + '|' + m[1], { e: /** @type {Estado} */ (m[2]), por: m[3] }])), H = new Set(x.hechas.map(h => h[1] === 'gimnasio' ? `g|${h[3]}|${h[4]}-${h[5]}|${h[0]}` : `a|${h[6]}|${h[0]}`));
  /** @param {{id?:number|null,asig?:number|null,sem?:number|null,dia?:number|null}} a @param {string} j @returns {{e:Estado,por:string,auto:boolean,hizo:boolean}|null} hizo: el jugador registró esa sesión, diga lo que diga la marca */
  return (a, j) => { const m = a.id ? M.get(a.id + '|' + j) : null, hizo = H.has(a.asig ? `g|${a.asig}|${a.sem}-${a.dia}|${j}` : `a|${a.id}|${j}`); return m ? { ...m, auto: false, hizo } : hizo ? { e: 'presente', por: '', auto: true, hizo } : null };
}
/** cuántos presentes hubo sobre lo que tiene asistencia cargada @param {({e:Estado}|null)[]} L */
export function contar(L) { const o = { presente: 0, ausente: 0, justificado: 0, sin: 0, de: 0, pct: /** @type {number|null} */ (null) }; L.forEach(x => { if (x) { o[x.e]++; o.de++ } else o.sin++ }); o.pct = porciento(o.presente, o.de); return o }
