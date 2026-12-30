// Navegación del panel por dirección (#/jugadores/…): el botón Atrás funciona y cada pantalla se puede compartir. Y datos que se piden al entrar a una pantalla.
import { acciones, $ } from '../ui/base.js';
import { cerrarHoja, hojaAbierta, pasarAviso } from '../ui/hoja.js';
import { motivo } from '../datos/cuenta.js';
/** @type {{tab:string,id:string,sub:string,mas:string}} */ export let ruta = { tab: '', id: '', sub: '', mas: '' };
const leerRuta = () => { const [tab = '', id = '', sub = '', mas = ''] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); ruta = { tab, id, sub, mas } };
let f = () => {}; export const alDibujar = (/** @type {()=>void} */ x) => { f = x }; export const dibujar = () => f();
/** estado de las pantallas: filtros, período, lo abierto. No sale de este equipo */
export const ui = /** @type {Object<string,any>} */ ({});
/** con pantalla ancha, la ficha lleva el plantel al costado */
export const conLista = () => matchMedia('(min-width:1400px)').matches;
export const ir = (/** @type {string} */ h) => { if (location.hash === '#/' + h) return entrar(); location.hash = '/' + h };
/** cambia la dirección sin sumar un paso a Atrás */
export const cambiarRuta = (/** @type {string} */ h) => { history.replaceState(null, '', '#/' + h); anterior = location.hash; leerRuta(); f() };
let anterior = location.hash;
let guarda = /** @type {null|(()=>Promise<boolean>)} */ (null);
/** la pantalla con cambios sin guardar pide confirmar antes de salir */
export const alSalirDeAca = (/** @type {null|(()=>Promise<boolean>)} */ g) => { guarda = g };
async function entrar() {
  if (guarda && location.hash !== anterior) { const va = location.hash; history.replaceState(null, '', anterior || '#/'); if (!await guarda()) return; guarda = null; history.pushState(null, '', va) }
  const antes = ruta; leerRuta(); anterior = location.hash; if (hojaAbierta()) cerrarHoja(); pasarAviso(); f(); if (antes.tab !== ruta.tab || antes.id !== ruta.id) { scrollTo(0, 0); const t = $('#ttl'); if (t) t.focus({ preventScroll: true }) }
}
export function iniciarNav() { leerRuta(); addEventListener('hashchange', entrar) }

/* ---------- DATOS A PEDIDO ---------- */
/** @typedef {{est:'va'|'ok'|'mal',v?:any,error?:string,viejo?:boolean,llega?:Promise<any>}} Pedido */
/** @type {Map<string,Pedido>} */ const pedidos = new Map();
/** Pide algo la primera vez que se muestra y redibuja cuando llega. Si ya estaba pero quedó viejo, muestra lo que hay mientras trae lo nuevo @param {string} k @param {()=>Promise<any>} traer @returns {Pedido} */
export function usar(k, traer) {
  let e = pedidos.get(k); if (e && !e.viejo) return e; if (!e) { e = { est: 'va' }; pedidos.set(k, e) } e.viejo = false; const n = e;
  n.llega = traer().then(v => { n.est = 'ok'; n.v = v }, x => { if (n.est !== 'ok') { n.est = 'mal'; n.error = motivo(x) } }).finally(() => { if (pedidos.get(k) === n) f() }); return n;
}
/** lo que empieza con esa clave se vuelve a pedir @param {string} [pre] */
export const olvidar = (pre = '') => { for (const [k, e] of pedidos) if (k.startsWith(pre)) { if (e.est === 'ok') e.viejo = true; else pedidos.delete(k) } };
/** espera a que llegue lo que se está volviendo a pedir, cuatro segundos como mucho @param {string} pre */
export const alDia = pre => Promise.race([Promise.all([...pedidos].filter(([k]) => k.startsWith(pre)).map(([, e]) => e.llega)), new Promise(r => setTimeout(r, 4000))]);
/** lo que ya llegó, sin pedirlo @param {string} k */
export const yaVino = k => { const e = pedidos.get(k); return e ? e.v : undefined };
export const vaciar = () => pedidos.clear();
acciones({ ir: v => ir(v), reintentarPedido: v => { olvidar(v); f() } });
