// Objetivos individuales. El avance de un máximo o de las sesiones se calcula solo; el resto lo actualiza el PF.
import { num, avance } from './util.js';
/** clave: [cómo se mide, unidad] @type {Object<string,[string,string]>} */
export const MEDIDAS = { manual: ['Lo actualiza el preparador físico', ''], max_sq: ['Máximo estimado de sentadilla', 'kg'], max_bp: ['Máximo estimado de press de banca', 'kg'], max_hex: ['Máximo estimado de peso muerto', 'kg'], max_pm: ['Máximo estimado de press militar', 'kg'], sesiones: ['Sesiones de gimnasio terminadas', 'sesiones'] };
/** @param {any} o @param {{maximo:(l:string)=>number|null,registros:()=>any[]}} m modelo del jugador */
export function progreso(o, m) {
  const q = o.medida || 'manual', actual = q === 'sesiones' ? m.registros().filter(r => r.tipo === 'gimnasio' && r.fin).length : q.startsWith('max_') ? m.maximo(q.slice(4)) : num(o.actual);
  return { actual, unidad: (MEDIDAS[q] || ['', ''])[1], pct: o.cumplido ? 100 : actual === null ? null : avance({ desde: o.desde, meta: o.meta, actual }) };
}
