// Datos del jugador en este celular y su sincronización. Todo se guarda primero acá y se sube después; el servidor junta campo por campo.
import { editar, fundir, paraSubir, confirmar, sinFuturo, pendientes, leer } from '../nucleo/datos.js';
import { sano } from '../nucleo/sano.js';
import { fechaDe } from '../nucleo/util.js';
import { leerLocal, escribir, borrar, sinEspacio, pedirPersistencia } from './guardado.js';
import { rpc, AJUSTES, Corte } from './red.js';
/** @typedef {{token:string,id:string,nombre:string,vencida?:boolean}} Ses */
/** @typedef {{club:any,jugador:any,asignaciones:import('../nucleo/programa.js').Asignacion[],adaptaciones:any[],actividades:any[],disponibilidad:any,objetivos:any[],observaciones:any[],ejercicios:Object<string,any>,marca:string}} Paquete */
/** @type {Paquete} */ const VACIO = { club: null, jugador: null, asignaciones: [], adaptaciones: [], actividades: [], disponibilidad: null, objetivos: [], observaciones: [], ejercicios: {}, marca: '' };
/** @type {Ses|null} */ export let ses = null;
/** @type {import('../nucleo/datos.js').Datos} */ export let D = {};
/** @type {Object<string,string[]>} */ let cola = {};
/** @type {Paquete} */ export let paquete = VACIO;
let meta = { rev: 0, ultima: 0 }, desfase = leerLocal('ap:desfase', 0), susp = '';
export const hora = () => Math.round(Date.now() + desfase);
export const hoy = () => fechaDe(hora());
export const dato = (/** @type {string} */ k) => leer(D, k);
export const faltan = () => pendientes(cola);
export const ultimaSubida = () => meta.ultima;
/** ingresó recién y todavía no bajaron sus datos: nada de lo que se calcule ahora vale, y no hay que guardarlo */
export const sinBajar = () => !!ses && !meta.ultima;
export const suspendido = () => susp;
const K = (/** @type {string} */ t) => `ap:${t}:${ses && ses.id}`;

/* ---------- AVISOS A LAS PANTALLAS ---------- */
/** @type {((q:string,x?:any)=>void)[]} */ const OYEN = [];
export const escuchar = (/** @type {(q:string,x?:any)=>void} */ f) => { OYEN.push(f) };
const avisar = (/** @type {string} */ q, /** @type {any} */ x = null) => OYEN.forEach(f => f(q, x));

/* ---------- ESTADO QUE SE MUESTRA ---------- */
/** @typedef {'ok'|'save'|'off'|'pend'|'err'|'auth'|'susp'|'lleno'} EstadoSync */
/** @type {EstadoSync} */ let est = 'ok';
export const estadoSync = () => /** @type {EstadoSync} */ (sinEspacio() ? 'lleno' : est);
const poner = (/** @type {EstadoSync} */ e) => { est = e; avisar('sync') };

/* ---------- INGRESO ---------- */
function cargar() { D = leerLocal(K('d'), {}); for (const k in D) { if (!D[k] || typeof D[k] !== 'object') delete D[k]; else D[k] = { v: sano(k, D[k].v).v, h: D[k].h || {} } } cola = leerLocal(K('q'), {}); paquete = { ...VACIO, ...leerLocal(K('p'), {}) }; meta = { rev: 0, ultima: 0, ...leerLocal(K('m'), {}) } }
export function iniciar() { ses = /** @type {Ses|null} */ (leerLocal('ap:ses', /** @type {any} */ (null))); if (ses) { cargar(); est = ses.vencida ? 'auth' : !navigator.onLine ? 'off' : pendientes(cola) ? 'pend' : 'ok' } return !!ses }
export const clubGuardado = () => /** @type {any} */ (leerLocal('ap:club', null));
/** @param {string} slug */
export async function verClub(slug) { const c = await rpc('club_publico', { p_slug: slug }); if (c) escribir('ap:club', c); return c }
export const olvidarClub = () => borrar('ap:club');
/** @param {string} club @param {string} nombre @param {string} pin @returns {Promise<string>} mensaje de error, o vacío */
export async function entrar(club, nombre, pin) {
  const r = await rpc('jugador_entrar', { p_club: club, p_nombre: nombre, p_pin: pin }); if (!r || r.error) return (r && r.mensaje) || 'No se pudo entrar.';
  ses = { token: r.token, id: r.id, nombre: r.nombre }; escribir('ap:ses', ses); escribir('ap:club', r.club); susp = ''; cargar(); pedirPersistencia(); return '';
}
/** Cierra la sesión. Lo que no se llegó a subir queda en el celular para cuando ese jugador vuelva a ingresar */
export function salir() {
  const s = ses; clearTimeout(reloj); if (s) { if (pendientes(cola)) borrar(K('p')); else borrar(K('d'), K('q'), K('p'), K('m')) } borrar('ap:ses', 'ap:ui');
  ses = null; D = {}; cola = {}; paquete = VACIO; susp = ''; if (s) rpc('jugador_salir', { p_token: s.token }).catch(() => {});
}
/** Traspaso desde la app anterior: usa la misma credencial y sube lo que haya quedado sin subir. Lo viejo no se borra del celular.
 * @returns {Promise<'no'|'listo'|'corte'>} */
export async function traspasar() {
  const V = 'azz_offseason_2627_v1', a = /** @type {any} */ (leerLocal('azz_auth_v1', null)); if (ses || !a || !a.token || leerLocal('ap:traspaso', false)) return 'no';
  try {
    if (localStorage.getItem(V + '_dirty')) { const r = await rpc('player_fusionar', { p_token: a.token, p_state: leerLocal(V, {}), p_horas: leerLocal(V + '_horas', {}) }); if (r && r.error === 'auth') { escribir('ap:traspaso', true); return 'no' } if (!r || r.error) return 'corte' }
    const p = await rpc('jugador_traer', { p_token: a.token, p_marca: null }); if (!p || p.error) { if (p && p.error === 'auth') escribir('ap:traspaso', true); return p && p.error === 'auth' ? 'no' : 'corte' }
    ses = { token: a.token, id: p.jugador.id, nombre: p.jugador.nombre }; cargar(); tomar(p); escribir('ap:club', p.club); escribir('ap:ses', ses); escribir('ap:traspaso', true); return 'listo';
  } catch (e) { return e instanceof Corte ? 'corte' : 'no' }
}

/* ---------- GUARDAR ---------- */
const persistir = () => { const a = escribir(K('d'), D), b = escribir(K('q'), cola); return a && b };
/** @param {string} k @param {Object<string,any>} campos @returns {boolean} si algo cambió */
export function guardar(k, campos) {
  const c = editar(D, k, campos, hora()); if (!c.length) return false; const q = cola[k] || []; cola[k] = [...new Set([...q, ...c])]; persistir();
  poner(ses && ses.vencida ? 'auth' : navigator.onLine ? 'save' : 'off'); pronto(1200); return true;
}
/** @type {number|undefined} */ let reloj; let intentos = 0;
const pronto = (/** @type {number} */ ms) => { clearTimeout(reloj); reloj = window.setTimeout(() => { sincronizar() }, ms) };
export const reintentar = () => { intentos = 0; return sincronizar() };

/* ---------- SUBIR Y BAJAR ---------- */
/** @type {Promise<EstadoSync|'sin'>|null} */ let vuelo = null;
/** Una subida por vez. Devuelve 'ok' solo si el servidor confirmó todo lo que había al llamarla. */
export function sincronizar() { if (vuelo) return vuelo.then(r => r === 'ok' && pendientes(cola) ? sincronizar() : r); clearTimeout(reloj); vuelo = subir().finally(() => { vuelo = null }); return vuelo }
async function subir() {
  if (!ses) return 'sin'; if (ses.vencida) { poner('auth'); return 'auth' } if (!navigator.onLine) { poner('off'); return 'off' }
  const yo = ses, toca = new Set(); let primera = false; if (pendientes(cola) || !meta.ultima) poner('save');
  try {
    do {
      const envio = paraSubir(D, Object.fromEntries(Object.entries(cola).slice(0, 400))), r = await rpc('jugador_sync', { p_token: yo.token, p_cambios: envio, p_desde: meta.rev }); if (ses !== yo) return 'sin';
      if (!r) throw new Corte('Sin respuesta'); if (r.error === 'auth') { ses.vencida = true; escribir('ap:ses', ses); poner('auth'); return 'auth' }
      if (r.error === 'suspendido') { susp = 'Suspendido'; poner('susp'); return 'susp' } if (r.error) throw new Error(r.error);
      desfase = Math.abs(r.ahora - Date.now()) > 5000 ? r.ahora - Date.now() : 0; escribir('ap:desfase', desfase);
      confirmar(D, cola, envio); sinFuturo(D, cola, r.ahora); // en este orden: lo que se volvió a editar mientras subía sigue en la cola
      fundir(D, r.filas.map((/** @type {[string,any,any]} */ [k, v, h]) => [k, sano(k, v).v, h])).forEach(k => toca.add(k)); primera ||= !meta.ultima; meta = { rev: r.rev, ultima: r.ahora }; persistir(); escribir(K('m'), meta);
    } while (pendientes(cola));
    intentos = 0; if (susp) susp = ''; poner('ok'); if (toca.size || primera) avisar('datos', [...toca]); return 'ok';
  } catch (e) {
    if (ses !== yo) return 'sin'; /** @type {EstadoSync} */ const k = !navigator.onLine ? 'off' : e instanceof Corte ? 'pend' : 'err'; if (toca.size) avisar('datos', [...toca]);
    poner(k); pronto([5000, 15000, 30000, 60000][Math.min(intentos++, 3)]); return k;
  }
}
function tomar(/** @type {any} */ p) { paquete = { ...VACIO, ...p }; escribir(K('p'), paquete); escribir('ap:club', p.club) }
let trae = false;
/** Trae el programa, el calendario y lo demás que carga el cuerpo técnico */
export async function traer() {
  if (!ses || ses.vencida || trae || !navigator.onLine) return; trae = true; const yo = ses;
  try {
    const p = await rpc('jugador_traer', { p_token: yo.token, p_marca: paquete.marca || null }); if (ses !== yo || !p) return;
    if (p.error === 'auth') { ses.vencida = true; escribir('ap:ses', ses); poner('auth') } else if (p.error === 'suspendido') { susp = 'Suspendido'; poner('susp') } else if (!p.igual) { tomar(p); avisar('paquete') }
  } catch (e) { /* queda lo que ya estaba en el celular */ } finally { trae = false }
}
export const actualizar = () => { traer(); return sincronizar() };

/* dos pestañas abiertas: lo que guarda una se suma a la otra */
addEventListener('storage', e => {
  if (!ses || !e.newValue) { if (e.key === 'ap:ses' && !e.newValue) location.reload(); return }
  if (e.key === K('d')) { const o = JSON.parse(e.newValue), t = fundir(D, Object.keys(o).map(k => [k, o[k].v, o[k].h])); if (t.length) avisar('datos', t) }
  else if (e.key === K('q')) { const o = JSON.parse(e.newValue); for (const k in o) cola[k] = [...new Set([...(cola[k] || []), ...o[k]])] }
  else if (e.key === K('p')) { paquete = { ...VACIO, ...JSON.parse(e.newValue) }; avisar('paquete') }
});
addEventListener('online', () => { reintentar(); traer() }); addEventListener('offline', () => poner(ses && ses.vencida ? 'auth' : 'off'));
export const slugInicial = () => { const u = new URLSearchParams(location.search).get('club'); return (u || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || (clubGuardado() || {}).slug || AJUSTES.club };
