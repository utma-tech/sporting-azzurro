// Base de las pantallas: plantillas que escapan todo solas, dibujo que conserva lo que se está escribiendo y acciones sin eventos en línea.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (/** @type {any} */ t) => String(t ?? '').replace(/[&<>"']/g, c => ESC[/** @type {'&'} */ (c)]);
export class Html { /** @param {string} t */ constructor(t) { this.t = t } toString() { return this.t } }
/** solo para textos propios que ya son HTML @param {string} t */
export const crudo = t => new Html(t);
const valor = (/** @type {any} */ v) => v === null || v === undefined || v === false || v === true ? '' : v instanceof Html ? v.t : Array.isArray(v) ? v.map(valor).join('') : esc(v);
/** Plantilla: html`<b>${nombre}</b>` escapa todo lo que no salga de otra plantilla @param {TemplateStringsArray} s @param {...any} v */
export const html = (s, ...v) => new Html(s.reduce((a, t, i) => a + valor(v[i - 1]) + t));
/** atributo opcional @param {any} si @param {string} t */
export const si = (si, t) => si ? crudo(t) : '';

export const $ = (/** @type {string} */ s, /** @type {ParentNode} */ r = document) => /** @type {any} */ (r.querySelector(s));
export const $$ = (/** @type {string} */ s, /** @type {ParentNode} */ r = document) => /** @type {any[]} */ ([...r.querySelectorAll(s)]);

/* ---------- DIBUJO ----------
   Compara lo nuevo con lo que está en pantalla y toca solo lo distinto: no se pierde el foco, ni lo que se está escribiendo, ni la posición. */
const clave = (/** @type {any} */ n) => n.nodeType === 1 ? n.id || n.getAttribute('data-k') : null;
function atributos(/** @type {any} */ a, /** @type {any} */ b) {
  const campo = a.localName === 'input' || a.localName === 'textarea';
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) { a.setAttribute(name, value); if (name === 'value' && campo && a !== document.activeElement) a.value = value; if (name === 'checked') a.checked = true }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'style' && !(name === 'open' && (a.localName === 'details' || a.localName === 'dialog'))) { a.removeAttribute(name); if (name === 'value' && campo && a !== document.activeElement) a.value = ''; if (name === 'checked') a.checked = false }
  if (b.hasAttribute('data-st')) { if (a._st !== b.dataset.st) { a._st = b.dataset.st; a.style.cssText = b.dataset.st } } else if (a._st) { a._st = ''; a.style.cssText = '' }
}
const elegida = (/** @type {any} */ s) => { const o = [...s.options].find(o => o.hasAttribute('selected')); return o ? o.value : s.options[0] ? s.options[0].value : '' };
function hijos(/** @type {any} */ a, /** @type {any} */ b) {
  const porClave = new Map(); for (const n of a.childNodes) { const k = clave(n); if (k) porClave.set(k, n) }
  let v = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = clave(n); let m = k ? porClave.get(k) : v;
    if (m && !k) while (m && clave(m)) m = m.nextSibling;
    if (m && m.nodeType === n.nodeType && m.nodeName === n.nodeName) {
      if (m !== v) a.insertBefore(m, v); else v = v.nextSibling;
      if (n.nodeType === 1) { const antes = m.localName === 'select' ? m._ele : null; atributos(m, n); hijos(m, n); if (m.localName === 'select') { const e = elegida(n); if (antes !== e) m.value = e; m._ele = e } else if (m.localName === 'textarea' && m._txt !== n.textContent) { m._txt = n.textContent; if (m !== document.activeElement) m.value = n.textContent } }
      else if (m.data !== n.data) m.data = n.data;
    } else { const nuevo = document.importNode(n, true); a.insertBefore(nuevo, v); preparar(nuevo) }
  }
  while (v) { const s = v.nextSibling; a.removeChild(v); v = s }
}
function preparar(/** @type {any} */ n) {
  if (n.nodeType !== 1) return;
  for (const e of [n, ...n.querySelectorAll('[data-st],select,textarea')]) { if (e.dataset.st) { e._st = e.dataset.st; e.style.cssText = e.dataset.st } if (e.localName === 'select') e._ele = e.value; if (e.localName === 'textarea') e._txt = e.value }
}
/** @param {Element} raiz @param {any} contenido */
export function pintar(raiz, contenido) { const t = document.createElement('template'); t.innerHTML = valor(contenido); t.content.querySelectorAll('.tw').forEach(e => { if (!e.querySelector('button,a,input,select')) /** @type {any} */ (e).tabIndex = 0 }); hijos(raiz, t.content) } // una tabla que se desliza tiene que alcanzarse con el teclado

/* ---------- ACCIONES ----------
   data-a: al tocar · data-c: al cambiar · data-i: al escribir · data-s: al enviar un formulario. data-v: dato para la acción. */
/** @typedef {(v:string,el:any,e:Event)=>any} Accion */
/** @type {Object<string,Accion>} */ const ACC = {};
/** @param {Object<string,Accion>} o */
export function acciones(o) { for (const k in o) { if (ACC[k]) throw new Error('Acción repetida: ' + k); ACC[k] = o[k] } }
let alFallar = (/** @type {any} */ e) => { console.error(e) };
export const siFalla = (/** @type {(e:any)=>void} */ f) => { alFallar = f };
export function correr(/** @type {string} */ k, /** @type {string} */ v, /** @type {any} */ el, /** @type {Event} */ e) {
  if (!ACC[k]) return alFallar(new Error('Falta la acción ' + k));
  try { const r = ACC[k](v, el, e); if (r && r.catch) r.catch(alFallar) } catch (x) { alFallar(x) }
}
for (const [ev, at] of [['click', 'a'], ['change', 'c'], ['input', 'i'], ['submit', 's']]) document.addEventListener(ev, e => {
  const el = /** @type {any} */ (e.target instanceof Element && e.target.closest(`[data-${at}]`)); if (ev === 'submit') e.preventDefault(); if (!el || el.disabled) return;
  correr(el.dataset[at], el.dataset.v ?? '', el, e);
});
document.addEventListener('focusin', e => { const t = /** @type {any} */ (e.target); if (t.matches && t.matches('input[data-sel]')) t.select() });
document.addEventListener('keydown', e => { const t = /** @type {any} */ (e.target); if (e.key === 'Enter' && t.matches && t.matches('input[data-sel]') && !t.form) t.blur() });
/** Después de ingresar se ve la pantalla desde arriba, aunque el formulario haya quedado corrido por el teclado del celular, y el foco va al título: el formulario ya no está, y si no el teclado queda sin punto de partida. No lo saca de donde la persona ya lo puso. La selección que queda del formulario se limpia: Firefox arranca el Tab desde ahí y no volvía a pasar por el menú */
export const alTitulo = () => { const t = $('#ttl'), e = document.activeElement; if (!t || (e && e !== document.body && e.id !== 'vista')) return; const s = getSelection(); if (s) s.removeAllRanges(); scrollTo(0, 0); t.focus({ preventScroll: true, focusVisible: false }) };
/** Dibuja y deja lo que se tocó en el mismo lugar de la pantalla, aunque arriba algo se haya plegado. Se mide lo que lo contiene: el botón puede estar animándose @param {any} el @param {()=>void} f */
export function sinSaltar(el, f) { const e = el && el.parentElement, a = e ? e.getBoundingClientRect().top : 0; f(); if (!e || !e.isConnected || !e.offsetParent) return; const d = e.getBoundingClientRect().top - a; if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }) }
export const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const vibrar = (/** @type {number|number[]} */ ms) => { try { if (navigator.vibrate) navigator.vibrate(ms) } catch (e) { /* sin vibración */ } };
/** baja un archivo hecho en la app @param {string} nombre @param {string} txt @param {string} tipo */
export function bajar(nombre, txt, tipo = 'text/csv;charset=utf-8') { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([txt], { type: tipo })); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000) }
