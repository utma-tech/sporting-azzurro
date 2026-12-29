// Archivo de sesiones para planilla de cálculo. Las catorce primeras columnas son las de siempre, en el mismo orden.
import { srpe } from './carga.js';
export const COLUMNAS = ['jugador', 'semana', 'dia', 'fecha', 'rpe', 'minutos', 'srpe', 'series_hechas', 'series_totales', 'kg_movidos', 'sueno', 'dolor', 'fatiga', 'articular', 'tipo', 'programa', 'horas_sueno', 'posicion', 'categoria', 'asistencia'];
/** Un texto que empieza con =, +, -, @ se abriría como fórmula: se le antepone un apóstrofo @param {any} v */
export const celda = v => { if (v === null || v === undefined) return ''; if (typeof v === 'number') return String(v).replace('.', ','); let t = String(v).replace(/[\r\n]+/g, ' '); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return /[;"]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t };
/** @param {{jugador:string,posicion?:string,categoria?:string,registros:any[],bien:Map<string,any>,programa:(r:any)=>string,dia:(r:any)=>string,asistencia:(r:any)=>string}[]} L */
export function armarCsv(L) {
  const F = L.flatMap(j => j.registros.map(r => { const b = (r.fecha && j.bien.get(r.fecha)) || {}, g = r.tipo === 'gimnasio'; return [j.jugador, g ? r.sem : null, g ? j.dia(r) : null, r.fecha, r.rpe, r.min, srpe(r.rpe, r.min), g ? r.hechas : null, g ? r.tot : null, g ? r.vol : null, b.sue, b.dol, b.fat, b.art, r.tipo, g ? j.programa(r) : '', b.hs, j.posicion, j.categoria, j.asistencia(r)] }));
  return '\ufeff' + [COLUMNAS, ...F].map(f => f.map(celda).join(';')).join('\r\n');
}
