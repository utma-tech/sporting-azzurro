// Hoja inferior (en pantallas anchas, ventana centrada) y aviso breve con «Deshacer».
import { $, acciones, calmo, pintar, html } from './base.js';
import { ic } from './iconos.js';
let salida = 0, /** @type {any} */ antes = null, /** @type {null|(()=>void)} */ alCerrar = null;
const hoja = () => $('#hoja');
export const hojaAbierta = () => hoja().open;
/** @param {string} titulo @param {any} cuerpo @param {{ancha?:boolean,alCerrar?:()=>void}} [o] */
export function abrirHoja(titulo, cuerpo, o = {}) {
  const s = hoja(), nueva = !s.open; clearTimeout(salida); s.classList.remove('out'); s.classList.toggle('ancha', !!o.ancha);
  if (nueva) antes = document.activeElement; alCerrar = o.alCerrar || null;
  pintar(s, html`<div class="sh"><h2 id="hojat" tabindex="-1">${titulo}</h2><span class="mini" id="hojam"></span><button class="icb" data-a="cerrarHoja" aria-label="Cerrar">${ic('x', 22)}</button></div><div class="sb" id="hojab" data-k="${titulo}">${cuerpo}</div>`);
  if (nueva) { document.documentElement.classList.add('lock'); s.showModal(); $('#hojat').focus() } const b = $('#hojab'); b.scrollTop = 0; b.tabIndex = b.querySelector('button,a[href],input,select,textarea,summary') ? -1 : 0;
}
/** redibuja el contenido sin mover la posición @param {any} cuerpo @param {string} [titulo] */
export function pintarHoja(cuerpo, titulo) { const b = $('#hojab'); if (!b) return; pintar(b, cuerpo); if (titulo) $('#hojat').textContent = titulo }
export function cerrarHoja() {
  const s = hoja(); if (!s.open || s.classList.contains('out')) return; const a = /** @type {any} */ (document.activeElement); if (a && a.matches('input,textarea')) a.blur();
  s.classList.add('out'); document.documentElement.classList.remove('lock'); const f = alCerrar; alCerrar = null;
  salida = window.setTimeout(() => { s.close(); s.classList.remove('out'); s.replaceChildren(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); antes = null }, calmo() ? 0 : 140); if (f) f();
}
export function iniciarHoja() {
  const s = hoja(); s.addEventListener('cancel', (/** @type {Event} */ e) => { e.preventDefault(); cerrarHoja() });
  s.addEventListener('mousedown', (/** @type {Event} */ e) => { if (e.target === s) cerrarHoja() });
}
/** Pregunta antes de algo que no se deshace. Devuelve true si se confirmó @param {string} titulo @param {any} texto @param {string} boton @param {boolean} [peligro] @returns {Promise<boolean>} */
export const confirmar = (titulo, texto, boton, peligro = true) => new Promise(ok => { resolver = ok; abrirHoja(titulo, html`<div class="stack"><p class="txt">${texto}</p><button class="btn ${peligro ? 'bad' : ''}" data-a="confirmarSi">${boton}</button><button class="btn alt" data-a="cerrarHoja">Cancelar</button></div>`, { alCerrar: () => { const r = resolver; resolver = null; if (r) r(false) } }) });
/** @type {null|((v:boolean)=>void)} */ let resolver = null;
let avisoT = 0, /** @type {null|(()=>any)} */ deshacer = null;
let nacio = 0;
/** @param {string} t @param {{deshacer?:()=>any,texto?:string,fijo?:boolean}} [o] */
export function aviso(t, o = {}) {
  deshacer = o.deshacer || null; nacio = Date.now(); clearTimeout(avisoT);
  pintar($('#aviso'), html`<span>${t}</span>${deshacer ? html`<button class="lnk" data-a="avisoAccion">${o.texto || 'Deshacer'}</button>` : ''}`);
  if (!o.fijo) avisoT = window.setTimeout(cerrarAviso, deshacer ? 12000 : 5000);
}
/** al cambiar de pantalla se va, salvo que tenga algo para tocar o que recién haya salido */
export const pasarAviso = () => { if (!deshacer && Date.now() - nacio > 800) cerrarAviso() };
export function cerrarAviso() { clearTimeout(avisoT); deshacer = null; $('#aviso').replaceChildren() }
acciones({ cerrarHoja, avisoAccion: () => { const f = deshacer; cerrarAviso(); if (f) return f() }, confirmarSi: () => { const r = resolver; resolver = null; cerrarHoja(); if (r) r(true) } });
