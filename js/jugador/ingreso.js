// Ingreso del jugador: club, usuario y PIN.
import * as J from '../datos/jugador.js';
import { html, $, alTitulo, acciones, pintar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { campo } from '../ui/piezas.js';
import { aplicarTema, escudo } from '../ui/tema.js';
import { abrirHoja, cerrarHoja } from '../ui/hoja.js';
import { AJUSTES } from '../datos/red.js';
import { reiniciarUi, dibujar } from './nav.js';
let club = J.clubGuardado(), error = '', eligiendo = false;
const formulario = (/** @type {string} */ nombre, /** @type {boolean} */ fijo) => html`<form data-s="entrar" novalidate>
  ${fijo ? html`<input type="hidden" id="ln" value="${nombre}">` : campo('Usuario', 'ln', nombre, { auto: 'username', max: 60 })}
  <label class="campo" for="lp"><span>PIN</span><span class="pin"><input id="lp" class="in1" inputmode="numeric" type="password" maxlength="6" autocomplete="current-password" enterkeyhint="go"><button type="button" class="icb" id="peye" data-a="verPin" aria-label="Mostrar PIN">${ic('eye')}</button></span></label>
  <p class="err" id="lerr" role="alert">${error}</p><button class="btn" id="lbtn">Ingresar</button></form>`;
const elegir = () => html`<form data-s="elegirClub" novalidate>${campo('Código del club', 'lc', '', { max: 40, ayuda: 'Te lo pasa tu preparador físico. Se escribe una sola vez.' })}<p class="err" id="lerr" role="alert">${error}</p><button class="btn" id="lbtn">Continuar</button>${club ? html`<button type="button" class="btn alt" data-a="volverClub">Volver</button>` : ''}</form>`;
export function pantallaIngreso() {
  const c = eligiendo ? null : club;
  return html`<div class="login">${c ? escudo(c, 92, 'escudo') : html`<img class="escudo" src="icons/app-icon-192.png" width="92" height="92" alt="">`}<h1>AZZURRO PERFORMANCE</h1><p>${c ? c.nombre : 'Programa de entrenamiento'}</p>
  ${c && c.estado === 'suspendido' ? html`<div class="msg r" id="lsusp" tabindex="-1">${ic('alert')}<span>El acceso de tu club está suspendido. Los datos están guardados. Consultá con el club.</span></div>` : ''}
  ${c ? html`${formulario('', false)}<div class="pie"><p class="mut">¿No tenés PIN? Pedíselo a tu preparador físico.</p><button class="lnk" data-a="otroClub">Soy de otro club</button></div>` : elegir()}</div>`;
}
/** busca el club del enlace, del celular o el predeterminado */
export async function buscarClub() {
  const slug = J.slugInicial(); if (club && club.slug === slug) aplicarTema(club); else club = null; if (!slug) { eligiendo = true; dibujar(); return }
  try { const c = await J.verClub(slug); if (c) { club = c; aplicarTema(c) } else { eligiendo = true; error = 'No encontramos ese club. Revisá el código.' } } catch (e) { if (!club) { club = { slug, nombre: 'Tu club', escudo: null, estado: 'activo' }; error = 'Sin conexión. Para entrar la primera vez necesitás internet.' } }
  if (!J.ses) dibujar();
}
/** la sesión venció: se sigue usando la app y se vuelve a ingresar desde acá */
export function pedirIngreso() { error = ''; const n = J.ses ? J.ses.nombre : ''; abrirHoja('Volvé a ingresar', html`<div class="stack"><p class="mut">Tu sesión se cerró: puede que te hayan cambiado el PIN o que haya pasado mucho tiempo. ${J.faltan() ? 'Lo que cargaste está guardado en este celular y se sube al ingresar.' : ''}</p><p><b>${n}</b></p>${formulario(n, true)}<button class="btn alt" data-a="pedirSalir">Entrar con otro usuario</button></div>`) }
acciones({
  verPin: () => { const i = $('#lp'), b = $('#peye'), v = i.type === 'password'; i.type = v ? 'text' : 'password'; pintar(b, ic(v ? 'eyeoff' : 'eye')); b.setAttribute('aria-label', v ? 'Ocultar PIN' : 'Mostrar PIN'); i.focus() },
  otroClub: () => { eligiendo = true; error = ''; dibujar(); $('#lc').focus() }, volverClub: () => { eligiendo = false; error = ''; dibujar() },
  elegirClub: async () => {
    const s = $('#lc').value.trim().toLowerCase(), e = $('#lerr'), b = $('#lbtn'); if (!s) { e.textContent = 'Escribí el código del club.'; $('#lc').focus(); return } b.disabled = true;
    try { const c = await J.verClub(s); if (!c) { e.textContent = 'No encontramos ese club. Revisá el código o pedile el enlace a tu preparador físico.'; return } club = c; eligiendo = false; error = ''; aplicarTema(c); dibujar(); $('#ln').focus() }
    catch (x) { e.textContent = /** @type {Error} */ (x).message } finally { b.disabled = false }
  },
  entrar: async () => {
    const n = $('#ln').value.trim(), p = $('#lp').value.trim(), e = $('#lerr'), b = $('#lbtn'); if (b.disabled) return; if (!n || !p) { e.textContent = 'Completá usuario y PIN.'; $(n ? '#lp' : '#ln').focus(); return }
    b.disabled = true; b.textContent = 'Ingresando…'; e.textContent = ''; const antes = J.ses && J.ses.id, slug = (J.clubGuardado() || club || {}).slug || AJUSTES.club;
    try {
      const m = await J.entrar(slug, n, p); if (m) { b.disabled = false; b.textContent = 'Ingresar'; const s = $('#lsusp'); if (s && /suspendido/.test(m)) { s.focus(); return } e.textContent = m; $('#lp').select(); return } // el aviso de club suspendido ya está a la vista: no se repite
      error = ''; cerrarHoja(); if (J.ses && J.ses.id !== antes) reiniciarUi(); dibujar(); alTitulo(); await Promise.all([J.traer(), J.sincronizar()]); dibujar();
    } catch (x) { e.textContent = navigator.onLine ? /** @type {Error} */ (x).message : 'Sin conexión. Para ingresar necesitás internet.'; b.disabled = false; b.textContent = 'Ingresar' }
  }
});
