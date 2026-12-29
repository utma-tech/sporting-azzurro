// Guardar desde el panel: evita el doble toque, muestra el motivo si algo falla y vuelve a traer los datos.
import * as D from '../datos/panel.js';
import { motivo } from '../datos/cuenta.js';
import { $, html } from '../ui/base.js';
import { aviso, cerrarHoja, hojaAbierta } from '../ui/hoja.js';
import { alDia, dibujar, olvidar } from './nav.js';
let ocupado = false;
export const error = () => html`<p class="err" id="herr" role="alert"></p>`;
/** Corre algo que guarda. Devuelve si salió bien @param {()=>Promise<any>} f @param {{ok?:string,cerrar?:boolean,recargar?:boolean,olvida?:string,deshacer?:()=>any,choque?:(x:any)=>any}} [o] choque: qué hacer si otra persona lo cambió antes */
export async function guardar(f, o = {}) {
  if (ocupado) return false; ocupado = true; const b = /** @type {any[]} */ ([...document.querySelectorAll('#hoja form .btn:not(.alt)')]); b.forEach(x => { x.disabled = true }); const e = $('#herr'); if (e) e.textContent = '';
  try { await f(); if (o.olvida !== undefined) { olvidar(o.olvida); dibujar(); await alDia(o.olvida) } if (o.recargar !== false) await D.cargar(); if (o.cerrar !== false && hojaAbierta()) cerrarHoja(); dibujar(); if (o.ok) aviso(o.ok, o.deshacer ? { deshacer: o.deshacer } : {}); return true }
  catch (x) { if (o.choque && /** @type {any} */ (x).codigo === 'cambio') { ocupado = false; await o.choque(x); return false } const t = motivo(x), h = $('#herr'); if (h && hojaAbierta()) { h.textContent = t; h.scrollIntoView({ block: 'nearest' }) } else aviso(t); return false }
  finally { ocupado = false; b.forEach(x => { x.disabled = false }) }
}
/** valores de un formulario por su id @param {string} ids */
export const valores = ids => Object.fromEntries(ids.split(' ').map(k => { const e = $('#' + k); return [k, e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''] }));
/** marca el campo con problema y lo explica @param {string} id @param {string} t */
export function falta(id, t) { const e = $('#' + id), h = $('#herr'); if (h) h.textContent = t; if (e) { e.classList.add('bad'); e.setAttribute('aria-invalid', 'true'); e.focus(); e.addEventListener('input', () => { e.classList.remove('bad'); e.removeAttribute('aria-invalid') }, { once: true }) } }
