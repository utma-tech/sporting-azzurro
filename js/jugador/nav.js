// Navegación y estado propio de este celular (pestaña, filtros). No se sube.
import { leerLocal, escribir } from '../datos/guardado.js';
import { acciones, $ } from '../ui/base.js';
import { pasarAviso } from '../ui/hoja.js';
/** @typedef {import('./modelo.js').Ref} Ref */
/** @type {{tab:string,sub?:string,r?:Ref|null,mes?:string,dia?:string,T?:any,[k:string]:any}} */
export let ui = { tab: 'inicio', ...leerLocal('ap:ui', {}) };
export const guardarUi = () => { escribir('ap:ui', ui) };
export const reiniciarUi = () => { ui = { tab: 'inicio' }; guardarUi() };
/** lo abierto o cerrado a mano; se olvida al cambiar de sesión */
export let abierto = /** @type {Object<string,boolean>} */ ({}); export const olvidarAbierto = () => { abierto = {} };
let f = () => {}; export const alDibujar = (/** @type {()=>void} */ x) => { f = x }; export const dibujar = () => f();
/** @param {string} tab @param {string} [sub] */
export function ir(tab, sub) {
  ui.tab = tab; if (sub) ui.sub = sub; guardarUi(); pasarAviso(); f(); scrollTo(0, 0); const m = $('#vista'); m.classList.remove('in'); void m.offsetWidth; m.classList.add('in'); $('#ttl').focus({ preventScroll: true });
}
/** @param {Ref} r */
export function abrirSesion(r) { const q = ui.r; if (!q || q.asig !== r.asig || q.sem !== r.sem || q.dia !== r.dia) olvidarAbierto(); ui.r = { asig: r.asig, sem: r.sem, dia: r.dia }; ir('entrenar') }
export const aRef = (/** @type {string} */ v) => { const [asig, sem, dia] = v.split('/').map(Number); return { asig, sem, dia } };
export const deRef = (/** @type {Ref} */ r) => `${r.asig}/${r.sem}/${r.dia}`;
acciones({ ir: v => { const [t, s] = v.split('/'); ir(t, s) }, abrirSesion: v => abrirSesion(aRef(v)) });
