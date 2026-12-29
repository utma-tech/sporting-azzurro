// Semáforo y alertas. Orientan una conversación entre el PF y el jugador: no diagnostican ni predicen lesiones.
import { diasEntre, media, plural, fechaCorta, lunes, masDias } from './util.js';
import { cambio } from './carga.js';
export const UMBRALES = { sue: 2, dol: 4, fat: 4, art: 3, seguidas: 2, ausencias: 2, dias_sin: 7, suba: 30 };
/** @param {any} u @returns {typeof UMBRALES} */
export const umbrales = u => ({ ...UMBRALES, ...(u || {}) });
export const BIENESTAR = [
  { f: 'sue', n: 'Calidad del sueño', s: 'Sueño', w: ['Muy mala', 'Mala', 'Regular', 'Buena', 'Excelente'], inv: true },
  { f: 'dol', n: 'Dolor muscular', s: 'Dolor', w: ['Ninguno', 'Leve', 'Moderado', 'Alto', 'Muy alto'], inv: false },
  { f: 'fat', n: 'Fatiga general', s: 'Fatiga', w: ['Muy fresco', 'Leve', 'Moderada', 'Alta', 'Agotado'], inv: false },
  { f: 'art', n: 'Molestias articulares', s: 'Articular', w: ['Ninguna', 'Leve', 'Moderada', 'Alta', 'Muy alta'], inv: false }
];
export const ZONAS = ['Tobillo', 'Pie', 'Pantorrilla', 'Rodilla', 'Isquiotibiales', 'Cuádriceps', 'Aductores', 'Cadera', 'Espalda baja', 'Espalda alta', 'Hombro', 'Codo', 'Muñeca o mano', 'Cuello', 'Otra'];
/** @typedef {{fecha:string,sue:number|null,dol:number|null,fat:number|null,art:number|null}} Bien */
/** si una respuesta sola pasa su límite: r, y o nada @param {'sue'|'dol'|'fat'|'art'} f @param {any} v @param {typeof UMBRALES} u */
export const pasaLimite = (f, v, u) => v == null ? '' : f === 'art' ? (v >= u.art ? 'r' : '') : f === 'sue' ? (v <= u.sue ? 'y' : '') : v >= u[f] ? 'y' : '';
const DICE = { sue: 'Sueño', dol: 'Dolor muscular', fat: 'Fatiga', art: 'Molestia articular' };
/** qué respuestas pasan el límite @param {any} b @param {typeof UMBRALES} u @returns {{nivel:'r'|'y'|'g'|'n',por:string[],falta?:boolean}} falta: cargó, pero incompleto */
export function semaforoDia(b, u) {
  if (!b) return { nivel: 'n', por: ['Sin registro'] };
  const pasan = (/** @type {'r'|'y'} */ n) => /** @type {const} */ (['sue', 'dol', 'fat', 'art']).filter(f => pasaLimite(f, b[f], u) === n).map(f => `${DICE[f]} ${b[f]} de 5 (límite ${u[f]})`), r = pasan('r'), y = pasan('y');
  if (r.length) return { nivel: 'r', por: r }; if (y.length) return { nivel: 'y', por: y };
  const falta = BIENESTAR.filter(q => b[q.f] == null).map(q => q.s.toLowerCase()); return falta.length ? { nivel: 'n', falta: true, por: ['Faltan datos: ' + falta.join(', ')] } : { nivel: 'g', por: ['Todo dentro de los límites'] };
}
/** Estado de un jugador a partir de sus registros, del más viejo al más nuevo @param {Bien[]} L @param {typeof UMBRALES} u */
export function semaforo(L, u) {
  const R = L.slice(-Math.max(1, u.seguidas)), dias = R.map(b => semaforoDia(b, u)), z = dias[dias.length - 1]; if (!z) return { nivel: /** @type {'r'|'y'|'g'|'n'} */ ('n'), por: ['Sin registros'], fecha: null };
  const fecha = R[R.length - 1].fecha;
  if (z.nivel === 'y' && R.length >= u.seguidas && dias.every(d => d.nivel === 'y')) return { nivel: /** @type {const} */ ('r'), por: [`${u.seguidas} registros seguidos en amarillo`, ...z.por], fecha };
  return { ...z, fecha };
}
export const COLOR = { r: 'Rojo', y: 'Amarillo', g: 'Verde', n: 'Sin datos' };
/** el estado en palabras: no es lo mismo no haber cargado que haber cargado a medias @param {{nivel:'r'|'y'|'g'|'n',falta?:boolean}} s */
export const enPalabras = s => s.falta ? 'Faltan datos' : COLOR[s.nivel];
/** @typedef {{tipo:string,nivel:'r'|'y'|'n',titulo:string,regla:string,datos:string}} Alerta */
/** Motivos para mirar a un jugador, del más importante al menos importante
 * @param {{bien:Bien[],molestias:{zona:string,int:number|null,desde:string|null}[],disp?:{estado:string,hasta?:string|null}|null,faltas:string[],previstas:{fecha:string|null,fin:boolean}[],semanas:{total:number}[],ultimo:string|null}} j
 * @param {typeof UMBRALES} u @param {string} hoy @returns {Alerta[]} */
export function alertas(j, u, hoy) {
  /** @type {Alerta[]} */ const A = [], s = semaforo(j.bien, u), rec = !!s.fecha && diasEntre(s.fecha, hoy) <= 7;
  if (rec && s.nivel === 'r') A.push({ tipo: 'bienestar', nivel: 'r', titulo: 'Bienestar en rojo', regla: s.por[0], datos: `Registro del ${fechaCorta(/** @type {string} */ (s.fecha))}${s.por.length > 1 ? ': ' + s.por.slice(1).join(', ') : ''}` });
  j.molestias.forEach(m => A.push({ tipo: 'molestia', nivel: pasaLimite('art', m.int, u) ? 'r' : 'y', titulo: `Molestia en ${m.zona.toLowerCase()}`, regla: 'Molestia abierta: el jugador no la marcó como resuelta', datos: `Intensidad ${m.int ?? 'sin dato'} de 5${m.desde ? `, desde el ${fechaCorta(m.desde)}` : ''}` }));
  if (j.disp && j.disp.estado !== 'disponible' && (!j.disp.hasta || j.disp.hasta >= hoy)) A.push({ tipo: 'disponibilidad', nivel: j.disp.estado === 'no' ? 'r' : 'y', titulo: j.disp.estado === 'no' ? 'No disponible' : 'Disponible con límites', regla: 'Estado cargado por el cuerpo técnico', datos: j.disp.hasta ? `Hasta el ${fechaCorta(j.disp.hasta)}` : 'Sin fecha de regreso' });
  if (j.faltas.length >= u.ausencias) A.push({ tipo: 'ausencias', nivel: 'y', titulo: 'Ausencias reiteradas', regla: `${u.ausencias} o más ausencias sin justificar en 14 días`, datos: j.faltas.map(fechaCorta).join(', ') });
  if (rec && s.nivel === 'y') A.push({ tipo: 'bienestar', nivel: 'y', titulo: 'Bienestar en amarillo', regla: s.por.join(', '), datos: `Registro del ${fechaCorta(/** @type {string} */ (s.fecha))}` });
  const debe = j.previstas.some(p => p.fecha && !p.fin && p.fecha < hoy && diasEntre(p.fecha, hoy) <= u.dias_sin);
  if (debe && (!j.ultimo || diasEntre(j.ultimo, hoy) >= u.dias_sin)) A.push({ tipo: 'sin_registro', nivel: 'n', titulo: 'Sin registros', regla: `${u.dias_sin} días o más sin cargar nada, con sesiones previstas`, datos: j.ultimo ? `Último registro: ${fechaCorta(j.ultimo)}` : 'Nunca cargó una sesión' });
  const w = j.semanas, act = w[w.length - 1], ant = w.slice(-4, -1).filter(x => x.total > 0), p = ant.length >= 2 ? media(ant.map(x => x.total)) || 0 : 0, c = act ? cambio(act.total, p) : null;
  if (c !== null && c > u.suba) A.push({ tipo: 'carga', nivel: 'y', titulo: 'Subió la carga semanal', regla: `Más de ${u.suba} % por encima de sus semanas anteriores`, datos: `${Math.round(act.total)} UA esta semana, promedio de ${plural(ant.length, 'semana', 'semanas')}: ${Math.round(p)} UA` });
  const O = { r: 0, y: 1, n: 2 }; return A.map((a, i) => ({ a, i })).sort((x, y) => O[x.a.nivel] - O[y.a.nivel] || x.i - y.i).map(x => x.a);
}
/** ventana de ausencias @param {string} hoy */
export const desdeFaltas = hoy => masDias(hoy, -14);
export { lunes };
