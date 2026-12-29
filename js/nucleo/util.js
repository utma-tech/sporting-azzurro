// Números, textos y fechas. Las fechas van siempre como texto AAAA-MM-DD, en hora de Argentina.
export const ZONA = 'America/Argentina/Buenos_Aires';
/** @param {any} v @returns {number|null} */
export const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : null; };
// a mano y no con toLocaleString ni Intl: cargar las tablas de idioma frena la apertura en un celular lento
const miles = (/** @type {number} */ n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
export const nf = (/** @type {number} */ n) => { const r = Math.round(n); return (r < 0 ? '-' : '') + miles(Math.abs(r)) };
/** con un decimal como mucho */
export const kgf = (/** @type {number} */ n) => { const d = Math.round(+(Math.abs(n) * 10).toFixed(6)), e = Math.floor(d / 10); return (n < 0 && d ? '-' : '') + miles(e) + (d % 10 ? ',' + d % 10 : '') };
/** @template T @param {T[]} L @param {(x:T)=>any} f */
export const suma = (L, f) => L.reduce((t, x) => t + (+f(x) || 0), 0);
/** @param {number[]} L */
export const media = L => L.length ? suma(L, x => x) / L.length : null;
export const plural = (/** @type {number} */ n, /** @type {string} */ uno, /** @type {string} */ varios) => n + ' ' + (n === 1 ? uno : varios);
export const obj = (/** @type {any} */ x) => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
/** @template T @param {T} x @returns {T} */
export const copia = x => JSON.parse(JSON.stringify(x));
export const igual = (/** @type {any} */ a, /** @type {any} */ b) => JSON.stringify(a) === JSON.stringify(b);

const dos = (/** @type {number} */ n) => String(n).padStart(2, '0'); let FMT = /** @type {Intl.DateTimeFormat|null} */ (null);
/** Fecha y hora en Argentina. Si el equipo ya está en esa hora (UTC−3) alcanza su reloj; si no, se usa el formateador @param {number|Date} t */
function enArgentina(t) {
  const d = new Date(t); if (d.getTimezoneOffset() === 180) return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
  FMT ||= new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); return FMT.format(t).replace(', ', ' ');
}
export const horaDe = (/** @type {number|Date} */ t) => enArgentina(t).slice(11);
/** día de Argentina de un instante @param {number|Date} [t] */
export const fechaDe = (t = Date.now()) => { const q = Math.floor(+t / 9e5); if (q !== cuarto) { dia = enArgentina(t).slice(0, 10); cuarto = q } return dia };
let cuarto = NaN, dia = ''; // dentro del mismo cuarto de hora el día no cambia, y dar formato es caro
export const esFecha = (/** @type {any} */ f) => /^\d{4}-\d\d-\d\d$/.test(f || '') && !isNaN(Date.parse(f + 'T00:00:00Z'));
const utc = (/** @type {string} */ f) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)));
export const masDias = (/** @type {string} */ f, /** @type {number} */ n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10) + n)).toISOString().slice(0, 10);
/** de a a b, en días */
export const diasEntre = (/** @type {string} */ a, /** @type {string} */ b) => Math.round((utc(b).getTime() - utc(a).getTime()) / 864e5);
/** 1 lunes … 7 domingo */
export const diaSemana = (/** @type {string} */ f) => utc(f).getUTCDay() || 7;
export const lunes = (/** @type {string} */ f) => masDias(f, 1 - diaSemana(f));
export const SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const nombreDia = (/** @type {string} */ f) => SEMANA[diaSemana(f) - 1];
export const fechaCorta = (/** @type {string} */ f) => +f.slice(8) + '/' + +f.slice(5, 7);
export const diaMes = (/** @type {string} */ f) => `${+f.slice(8)} de ${MESES[+f.slice(5, 7) - 1]}`;
export const fechaLarga = (/** @type {string} */ f) => `${nombreDia(f)} ${diaMes(f)}`;
export const fechaAr = (/** @type {string} */ f) => `${+f.slice(8)}/${+f.slice(5, 7)}/${f.slice(0, 4)}`;

/** cuadrícula de un mes, de lunes a domingo @param {string} mes AAAA-MM */
export const diasDelMes = mes => { const a = lunes(mes + '-01'), o = []; for (let f = a; o.length < 42; f = masDias(f, 1)) { if (o.length >= 35 && o.length % 7 === 0 && f.slice(0, 7) !== mes) break; o.push(f) } return o };
export const otroMes = (/** @type {string} */ mes, /** @type {number} */ n) => { const [a, m] = mes.split('-').map(Number), t = a * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}` };
export const nombreMes = (/** @type {string} */ mes) => { const n = MESES[+mes.slice(5) - 1]; return n[0].toUpperCase() + n.slice(1) + ' ' + mes.slice(0, 4) };

/* ---------- REPETICIONES ---------- */
/** «8», «8-10», «20 s», «10 por pierna» → {r, per}. null si no se entiende @param {any} t */
export function leerReps(t) {
  const m = /^(\d{1,3})(?:\s*(?:-|–|a)\s*(\d{1,3}))?\s*(s|seg|min|m|reps?)?(?:\s*(?:por|\/)\s*(lado|pierna))?$/i.exec(String(t ?? '').trim());
  if (!m || !+m[1] || (m[2] && +m[2] <= +m[1])) return null;
  const u = (m[3] || '').toLowerCase().replace('seg', 's').replace(/^reps?$/, '');
  return { r: +m[1] + (m[2] ? '–' + +m[2] : '') + (u ? ' ' + u : ''), per: (m[4] || '').toLowerCase() };
}
export const textoReps = (/** @type {{r:string,per?:string}} */ x) => x.r + (x.per ? ' por ' + x.per : '');
const cifras = (/** @type {string} */ r) => (r.match(/\d+/g) || ['0']).map(Number);
export const repsMin = (/** @type {string} */ r) => cifras(r)[0];
/** repeticiones de una serie: las anotadas o, si no anotó, las pedidas @param {any} l @param {string} r */
export const repsHechas = (l, r) => num(l.rep) ?? repsMin(r);
export const repsMax = (/** @type {string} */ r) => { const c = cifras(r); return c[c.length - 1]; };
export const repsMedia = (/** @type {string} */ r) => media(cifras(r)) || 1;
/** «60–65», «82,5–85» → [60, 65] @param {any} t @returns {[number,number]|null} */
export function rango(t) {
  const m = /^(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\+?$/.exec(String(t ?? '').trim()); if (!m) return null;
  const a = /** @type {number} */ (num(m[1])); return [a, m[2] ? /** @type {number} */ (num(m[2])) : a];
}
export const descanso = (/** @type {number} */ t) => { const m = Math.floor(t / 60), r = t % 60; return m ? m + ' min' + (r ? ' ' + r + ' s' : '') : r + ' s'; };
/** avance de un objetivo de 0 a 100, o null si no es medible @param {any} o */
export const avance = o => { const d = num(o.desde), m = num(o.meta), a = num(o.actual); return d === null || m === null || a === null || d === m ? null : Math.max(0, Math.min(100, Math.round((a - d) / (m - d) * 100))) };
