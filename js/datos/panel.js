// Lo que el panel sabe del club abierto. Trae los datos una vez y arma un modelo por jugador con los mismos cálculos que la app.
import * as C from './cuenta.js';
import { leerLocal, escribir, borrar } from './guardado.js';
import { fechaDe, lunes, masDias, igual } from '../nucleo/util.js';
import { crearModelo } from '../nucleo/modelo.js';
import { nivelPara, leToca } from '../nucleo/programa.js';
/** @typedef {{id:string,name:string,active:boolean,plantel_id:number|null,categoria:string,posicion:string,nivel:string}} Jugador */
/** @typedef {{id:number,tipo:string,fecha:string,hora:string,titulo:string,lugar:string,notas:string,rpe_plan:number|null,min_plan:number|null,plantel_id:number|null,grupo_id:number|null,player_id:string|null,asig_id:number|null,sem:number|null,dia:number|null,rev:number,por:string,actualizado:string}} Actividad */
export const hoy = () => fechaDe(Date.now());
/** clubes de esta cuenta */ export let cuenta = /** @type {{plataforma:boolean,clubes:any[]}|null} */ (null);
/** club abierto */ export let club = /** @type {any} */ (null);
const VACIO = { jugadores: /** @type {Jugador[]} */ ([]), planteles: /** @type {any[]} */ ([]), grupos: /** @type {any[]} */ ([]), enGrupo: /** @type {any[]} */ ([]), disp: /** @type {Object<string,any>} */ ({}), asig: /** @type {any[]} */ ([]), programas: /** @type {any[]} */ ([]), versiones: /** @type {any[]} */ ([]), contenido: /** @type {Object<string,any>} */ ({}),
  act: /** @type {Actividad[]} */ ([]), marcas: /** @type {any[]} */ ([]), hechas: /** @type {any[]} */ ([]), convocados: /** @type {any[]} */ ([]), D: /** @type {Object<string,any>} */ ({}), visto: /** @type {Object<string,string>} */ ({}), disp7: /** @type {Object<string,string>} */ ({}), desde: '', hasta: '' };
export let P = VACIO; /** @type {Map<string,any>} */ let modelos = new Map();
export const rol = (/** @type {string[]} */ ...r) => !!club && r.some(x => club.roles.includes(x));
export const funcion = (/** @type {string} */ f) => { const v = club && club.funciones && club.funciones[f]; return v === undefined ? f !== 'motivo_dt' : !!v };
/** cuándo se leyó la cuenta */ export let cuentaEn = 0;
export async function traerCuenta() { cuenta = await C.llamar('mi_cuenta'); cuentaEn = Date.now(); return cuenta }
export const ultimoClub = () => leerLocal('ap:panel', { club: '' }).club;
export function elegirClub(/** @type {any} */ c) { club = c; P = VACIO; bajada = 0; deCopia = false; modelos = new Map(); if (c) escribir('ap:panel', { club: c.id }) }
/** cambió la configuración: sigue siendo el mismo club @param {any} c */
export function cambiarClub(c) { const mismo = igual(club, c); club = c; if (!mismo) { P = { ...P }; modelos = new Map() } }
export function cerrar() { cuenta = null; elegirClub(null) }
/* ---------- COPIA PARA VER SIN CONEXIÓN ---------- */
/** cuándo se bajaron los datos que se ven */ export let bajada = 0; /** son de la copia guardada en este equipo */ export let deCopia = false;
const guardarCopia = () => { escribir('ap:pan', { de: C.yo ? C.yo.id : '', en: bajada, cuenta, club: club.id, P }) };
export const borrarCopia = () => borrar('ap:pan', 'ap:panel');
/** pone lo último que se bajó en este equipo, si es de esta cuenta y ese club @param {string} [id] */
export function abrirCopia(id) {
  const c = /** @type {any} */ (leerLocal('ap:pan', /** @type {any} */ (null))); if (!c || !C.yo || c.de !== C.yo.id || (id && c.club !== id)) return false;
  cuenta = c.cuenta; club = c.cuenta.clubes.find((/** @type {any} */ x) => x.id === c.club) || null; if (!club) return false; P = { ...VACIO, ...c.P }; modelos = new Map(); bajada = c.en; deCopia = true; return true;
}
const eq = (/** @type {any} */ v) => 'eq.' + v, SEMANAS = 8; // cuánto historial baja al abrir
const porClub = (/** @type {string} */ t, /** @type {string} */ select, /** @type {any} */ mas = {}) => C.leer(t, { select, club_id: eq(club.id), ...mas });

/** Lo que hace falta para trabajar. Las fuentes y los motivos (doc) se piden recién al abrirlos: ver completo() en panel/programas.js */
const PARTES = ['semanas', 'dias', 'ej', 'ses', 'niveles'];
/** Trae todo lo del club. Lo que el rol no puede ver no se pide */
export async function cargar() {
  const c = club, h = hoy(), l = lunes(h), desde = P.desde || masDias(l, -7 * SEMANAS), hasta = P.hasta || masDias(l, 7 * 8 - 1), pf = rol('pf');
  const [jugadores, planteles, grupos, enGrupo, disp, asig, programas, versiones, act, asis, convocados, res] = await Promise.all([
    porClub('players', 'id,name,active,plantel_id,categoria,posicion,nivel', { order: 'name' }), porClub('planteles', 'id,nombre,categoria', { order: 'id' }), porClub('grupos', 'id,nombre', { order: 'nombre' }), porClub('jugador_grupos', 'player_id,grupo_id'), porClub('disponibilidad', 'player_id,estado,hasta,por,actualizado'),
    porClub('asignaciones', 'id,programa_id,inicio,plantel_id,grupo_id,player_id,activa', { order: 'id' }), porClub('programas', 'id,nombre,etapa,plantilla,archivado', { order: 'id' }), porClub('programa_versiones', 'id,programa_id,numero,estado,rev,notas,por,publicado', { order: 'numero' }),
    traerActividades(desde, hasta), C.llamar('asistencia_ver', { p_club: c.id, p_desde: desde, p_hasta: hasta }), funcion('convocatorias') ? porClub('convocados', 'actividad_id,player_id,estado') : [], pf ? C.llamar('panel_resumen', { p_club: c.id, p_desde: desde, p_hasta: h }) : null]);
  if (club !== c) return; const n = { ...VACIO, jugadores, planteles, grupos, enGrupo, disp: Object.fromEntries(disp.map((/** @type {any} */ d) => [d.player_id, d])), asig, programas, versiones, act, marcas: asis.marcas, hechas: asis.hechas, convocados, contenido: P.contenido, desde, hasta };
  const faltan = [...new Set(asig.filter((/** @type {any} */ a) => a.activa).map((/** @type {any} */ a) => a.programa_id))].map(p => publicada(p, versiones)).filter(v => v && !n.contenido[v.id]).map(v => v.id);
  if (faltan.length) { const L = await C.leer('programa_versiones', { select: 'id,' + PARTES.map(k => `${k}:contenido->${k}`) + ',fund:contenido->doc->consulta', id: `in.(${faltan})` }); if (club !== c) return; n.contenido = { ...n.contenido, ...Object.fromEntries(L.map((/** @type {any} */ v) => [v.id, Object.fromEntries([...PARTES, 'fund'].filter(k => v[k]).map(k => [k, v[k]]))])) } }
  if (res) { n.D = armarD(res); n.visto = Object.fromEntries(res.visto.map((/** @type {any[]} */ [i, f]) => [res.jug[i], f])); const s7 = masDias(h, -7); n.disp7 = Object.fromEntries(res.disp7.map((/** @type {any[]} */ [i, e, hh]) => [res.jug[i], hh && hh < s7 ? 'disponible' : e])) } if (!deCopia || !igual(P, n)) { P = n; modelos = new Map() } bajada = Date.now(); deCopia = false; guardarCopia();
}
const traerActividades = (/** @type {string} */ a, /** @type {string} */ b) => C.leer('actividades', { select: 'id,tipo,fecha,hora,titulo,lugar,notas,rpe_plan,min_plan,plantel_id,grupo_id,player_id,asig_id,sem,dia,rev,por,actualizado', club_id: eq(club.id), and: `(fecha.gte.${a},fecha.lte.${b})`, order: 'fecha,hora,id' });
/** si el calendario o un reporte pide fechas que no están, amplía lo que se baja @param {string} a @param {string} b @returns {Promise<void>|null} */
export function asegurar(a, b) { if (a >= P.desde && b <= P.hasta) return null; P = { ...P, desde: a < P.desde ? a : P.desde, hasta: b > P.hasta ? b : P.hasta }; return cargar() }
/** última versión publicada de un programa @param {number} programa @param {any[]} [L] */
export const publicada = (programa, L = P.versiones) => L.filter(v => v.programa_id === programa && v.estado === 'publicada').pop() || null;
export const borrador = (/** @type {number} */ programa) => P.versiones.find(v => v.programa_id === programa && v.estado === 'borrador') || null;

/** respuesta liviana de la base → los mismos registros que guarda la app, sin las series @param {any} r @returns {Object<string,any>} */
function armarD(r) {
  /** @type {Object<string,any>} */ const o = Object.fromEntries(r.jug.map((/** @type {string} */ id) => [id, {}]));
  for (const [i, t, f, asig, sem, dia, fin, rpe, min, done, tot, vol, act, nota] of r.sesiones) { const D = o[r.jug[i]]; if (t === 'g') D[`s/${asig}/${sem}-${dia}`] = { v: fin ? { fin: 1, f, rpe, min, done, tot, vol, nota } : { f, parcial: true } }; else D[`k/${f}/${act || 'p' + Object.keys(D).length}`] = { v: { tipo: t === 'c' ? 'cancha' : 'partido', rpe, min, act } } }
  for (const [i, f, sue, dol, fat, art, hs] of r.bienestar) { const D = o[r.jug[i]]; D['b/' + f + (D['b/' + f] ? '~2' : '')] = { v: { sue, dol, fat, art, hs } } }
  for (const [i, zona, int, desde, id] of r.molestias) o[r.jug[i]]['m/' + id] = { v: { zona, int, desde } }; for (const [i, sem, wm, asig] of r.yo) o[r.jug[i]]['p/yo'] = { v: { sem, wm, asig } }; return o;
}
/** asignaciones que le tocan, con su contenido @param {Jugador} j */
export const asignacionesDe = j => { const g = gruposDe(j.id); return P.asig.filter(a => a.activa).map(a => ({ a, nivel: nivelPara(a, j, g) })).filter(x => x.nivel >= 0).map(({ a, nivel }) => { const p = P.programas.find(p => p.id === a.programa_id), v = publicada(a.programa_id); return { id: a.id, inicio: a.inicio, nivel, programa: p ? p.nombre : '', programa_id: a.programa_id, etapa: p ? p.etapa : '', version: v ? v.numero : 0, contenido: v ? P.contenido[v.id] : null } }).filter(a => a.contenido) };
export const gruposDe = (/** @type {string} */ id) => P.enGrupo.filter(x => x.player_id === id).map(x => x.grupo_id);
export const actividadesDe = (/** @type {Jugador} */ j) => { const g = gruposDe(j.id); return P.act.filter(a => leToca(a, j, g)).map(a => { const m = P.marcas.find(m => m[0] === a.id && m[1] === j.id), k = P.convocados.find(k => k.actividad_id === a.id && k.player_id === j.id); return { id: a.id, tipo: a.tipo, fecha: a.fecha, hora: a.hora, titulo: a.titulo, lugar: a.lugar, notas: a.notas, rpe: a.rpe_plan, min: a.min_plan, asig: a.asig_id, sem: a.sem, dia: a.dia, asistencia: m && m[2], citado: k && k.estado } }) };
/** El modelo de un jugador. D completo cuando se abre su ficha @param {Jugador} j @param {any} [D] @param {any} [mas] @returns {ReturnType<typeof crearModelo>} */
export function modelo(j, D, mas = {}) {
  if (!D && modelos.has(j.id)) return modelos.get(j.id); const datos = D || P.D[j.id] || {}, paquete = { club, jugador: j, asignaciones: asignacionesDe(j), adaptaciones: [], actividades: actividadesDe(j), ejercicios: {}, disponibilidad: P.disp[j.id] || null, ...mas };
  const m = crearModelo({ D: datos, paquete, dato: k => (datos[k] && datos[k].v) || {}, hoy, hora: Date.now, guardar: () => {} }); if (!D) modelos.set(j.id, m); return m;
}
export const jugador = (/** @type {string} */ id) => P.jugadores.find(j => j.id === id) || null;
export const nombrePrograma = (/** @type {number} */ id) => (P.programas.find(p => p.id === id) || { nombre: '' }).nombre;
/** a quién va dirigida una actividad o una asignación @param {{plantel_id:any,grupo_id:any,player_id:any}} x */
export const destino = x => x.player_id ? (jugador(x.player_id) || { name: 'Un jugador' }).name : x.grupo_id ? (P.grupos.find(g => g.id === x.grupo_id) || { nombre: 'Un grupo' }).nombre : x.plantel_id ? (P.planteles.find(g => g.id === x.plantel_id) || { nombre: 'Un plantel' }).nombre : 'Todo el club';
