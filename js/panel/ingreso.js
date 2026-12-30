// Ingreso del cuerpo técnico, recuperación de contraseña, invitaciones y elección de club.
import * as C from '../datos/cuenta.js';
import * as D from '../datos/panel.js';
import { AJUSTES, rpc } from '../datos/red.js';
import { html, $, acciones, pintar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { campo, nota, cargando } from '../ui/piezas.js';
import { aplicarTema, escudo } from '../ui/tema.js';
import { ruta, dibujar, ir } from './nav.js';
export const ROL = { admin: 'Administrador del club', dt: 'Director técnico', pf: 'Preparador físico' };
/** con qué entra quien usa la invitación @param {{rol:string,con_pf?:boolean}} i */
export const rolDe = i => ROL[/** @type {'pf'} */ (i.rol)] + (i.con_pf ? ' y preparador físico' : '');
/** ingresar | recuperar | enviado | clave | confirmar */ let modo = '', error = '', correo = '', inv = /** @type {any} */ (null); let entrado = () => {};
export const alEntrar = (/** @type {()=>void} */ f) => { entrado = f };
export const pedirClave = () => { modo = 'clave' }; export const enClave = () => modo === 'clave'; export const conError = (/** @type {string} */ e) => { modo = 'ingresar'; error = e };
const aca = () => location.origin + location.pathname, clave = (/** @type {string} */ lab, /** @type {string} */ id, /** @type {string} */ auto) => html`<label class="campo" for="${id}"><span>${lab}</span><span class="pin"><input id="${id}" class="in1 izq" type="password" autocomplete="${auto}" maxlength="72"><button type="button" class="icb" data-a="verClave" data-v="${id}" aria-label="Mostrar contraseña">${ic('eye')}</button></span></label>`;
const marco = (/** @type {any} */ club, /** @type {string} */ sub, /** @type {any} */ v) => html`<div class="login"><div class="ing">${club ? escudo(club, 80, 'escudo') : html`<img class="escudo" src="icons/app-icon-192.png" width="80" height="80" alt="">`}<h1>AZZURRO PERFORMANCE</h1><p>${sub}</p>${v}</div></div>`;
const err = () => html`<p class="err" id="lerr" role="alert">${error}</p>`;
/** Invitación: #/invitacion/<código> */
function invitacion() {
  if (!inv || inv.codigo !== ruta.id) { const c = inv = { codigo: ruta.id, est: 'va', v: /** @type {any} */ (null) }; rpc('invitacion_ver', { p_codigo: ruta.id }).then(v => { c.v = v; c.est = v ? 'ok' : 'no'; if (v) aplicarTema(v.club) }, e => { c.est = 'mal'; error = e.message }).finally(dibujar) }
  if (inv.est === 'va') return marco(null, 'Panel del cuerpo técnico', cargando(1)); if (inv.est === 'mal') return marco(null, 'Panel del cuerpo técnico', html`<div class="stack">${err()}<button class="btn" data-a="otraVezInv">Reintentar</button></div>`);
  if (inv.est === 'no') return marco(null, 'Panel del cuerpo técnico', html`<div class="stack">${nota('w', 'alert', 'La invitación no existe, ya se usó o venció. Pedile una nueva al administrador de tu club.')}<button class="btn alt" data-a="ir" data-v="">Ir al ingreso</button></div>`);
  const v = inv.v, r = rolDe(v); if (modo === 'confirmar') return marco(v.club, v.club.nombre, nota('a', 'link', html`Te mandamos un correo a <b>${correo}</b>. Abrilo y tocá el enlace; después volvé a abrir la invitación.`));
  if (C.yo) return marco(v.club, v.club.nombre, html`<div class="stack"><p class="txt">${v.nombre}, te invitaron como <b>${r.toLowerCase()}</b>. Estás usando la cuenta ${C.yo.correo}.</p>${err()}<button class="btn" data-a="aceptarInv">Aceptar invitación</button><button class="btn alt" data-a="otraCuenta">Usar otra cuenta</button></div>`);
  const nueva = modo !== 'ingresar'; return marco(v.club, v.club.nombre, html`<form data-s="${nueva ? 'crearCuenta' : 'ingresar'}" novalidate><p class="txt">${v.nombre}, te invitaron como <b>${r.toLowerCase()}</b>. ${nueva ? 'Creá tu cuenta para entrar.' : 'Ingresá con tu cuenta para aceptar.'}</p>${campo('Correo', 'lc', correo, { tipo: 'email', auto: 'username', max: 120 })}${clave(nueva ? 'Contraseña nueva (10 letras o más)' : 'Contraseña', 'lp', nueva ? 'new-password' : 'current-password')}${err()}<button class="btn" id="lbtn">${nueva ? 'Crear cuenta' : 'Ingresar'}</button><button type="button" class="lnk" data-a="modoIngreso" data-v="${nueva ? 'ingresar' : 'crear'}">${nueva ? 'Ya tengo cuenta' : 'Crear una cuenta nueva'}</button></form>`);
}
export function pantallaIngreso() {
  if (ruta.tab === 'invitacion' && ruta.id && modo !== 'clave') return invitacion(); const s = 'Panel del cuerpo técnico';
  if (modo === 'clave') return marco(null, 'Elegí una contraseña nueva', html`<form data-s="nuevaClave" novalidate>${clave('Contraseña nueva (10 letras o más)', 'lp', 'new-password')}${clave('Repetila', 'lp2', 'new-password')}${err()}<button class="btn" id="lbtn">Guardar contraseña</button></form>`);
  if (modo === 'enviado') return marco(null, s, html`<div class="stack">${nota('a', 'link', html`Si <b>${correo}</b> tiene cuenta, te llega un correo con un enlace para elegir una contraseña nueva. Revisá también el correo no deseado.`)}<button class="btn alt" data-a="modoIngreso" data-v="ingresar">Volver</button></div>`);
  if (modo === 'recuperar') return marco(null, s, html`<form data-s="recuperar" novalidate><p class="mut">Escribí tu correo y te mandamos un enlace para elegir una contraseña nueva.</p>${campo('Correo', 'lc', correo, { tipo: 'email', auto: 'username', max: 120 })}${err()}<button class="btn" id="lbtn">Mandar enlace</button><button type="button" class="btn alt" data-a="modoIngreso" data-v="ingresar">Volver</button></form>`);
  return marco(null, s, html`<form data-s="ingresar" novalidate>${campo('Correo', 'lc', correo, { tipo: 'email', auto: 'username', max: 120 })}${clave('Contraseña', 'lp', 'current-password')}${err()}<button class="btn" id="lbtn">Ingresar</button><div class="pie"><button type="button" class="lnk" data-a="modoIngreso" data-v="recuperar">Olvidé mi contraseña</button><a class="lnk" href="./">Soy jugador</a></div></form>`);
}
/** la cuenta existe pero no está en ningún club, o está en varios */
export function pantallaClubes() {
  const L = D.cuenta ? D.cuenta.clubes : []; return marco(null, L.length ? 'Elegí el club' : 'Panel del cuerpo técnico', html`<div class="stack">${L.length ? html`<section class="card rows">${L.map(c => html`<button class="row" data-a="abrirClub" data-v="${c.id}">${escudo(c, 36)}<span class="g"><b>${c.nombre}</b><small>${c.estado === 'suspendido' ? 'Acceso suspendido' : c.roles.map((/** @type {'pf'} */ r) => ROL[r]).join(' y ')}</small></span>${ic('right', 18)}</button>`)}${D.cuenta && D.cuenta.plataforma ? html`<button class="row" data-a="abrirPlataforma">${ic('gear')}<span class="g"><b>Administrar la plataforma</b><small>Clubes, planes y estado</small></span>${ic('right', 18)}</button>` : ''}</section>` : nota('w', 'alert', html`La cuenta <b>${C.yo ? C.yo.correo : ''}</b> todavía no está en ningún club. Pedile al administrador que te mande una invitación.`)}<button class="btn alt" data-a="salirPanel">Cerrar sesión</button></div>`);
}
const ocupar = async (/** @type {string} */ t, /** @type {()=>Promise<string>} */ f) => { const b = $('#lbtn'), antes = b.textContent; if (b.disabled) return 'x'; b.disabled = true; b.textContent = t; error = await f(); const x = $('#lbtn'); if (x) { x.disabled = false; x.textContent = antes } return error };
const correoOk = () => { correo = $('#lc').value.trim(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return true; $('#lerr').textContent = 'Escribí un correo válido.'; $('#lc').focus(); return false }, claveOk = (/** @type {string} */ v) => v.length >= 10 ? '' : 'La contraseña tiene que tener 10 letras o más.';
acciones({
  verClave: (id, el) => { const i = $('#' + id), v = i.type === 'password'; i.type = v ? 'text' : 'password'; pintar(el, ic(v ? 'eyeoff' : 'eye')); el.setAttribute('aria-label', v ? 'Ocultar contraseña' : 'Mostrar contraseña'); i.focus() },
  modoIngreso: v => { modo = v; error = ''; dibujar() }, otraVezInv: () => { inv = null; error = ''; dibujar() }, otraCuenta: async () => { await C.salir(); modo = 'ingresar'; dibujar() },
  ingresar: async () => { if (!correoOk()) return; const c = $('#lp').value; if (!c) { $('#lerr').textContent = 'Escribí tu contraseña.'; $('#lp').focus(); return } if (await ocupar('Ingresando…', () => C.ingresar(correo, c))) return dibujar(); if (ruta.tab === 'invitacion') dibujar(); else entrado() },
  crearCuenta: async () => { if (!correoOk()) return; const c = $('#lp').value; if (claveOk(c)) { $('#lerr').textContent = claveOk(c); return } const r = await ocupar('Creando…', () => C.registrar(correo, c, aca() + '#/invitacion/' + ruta.id)); if (r === 'confirmar') { modo = 'confirmar'; error = '' } dibujar() },
  recuperar: async () => { if (!correoOk()) return; if (!await ocupar('Mandando…', () => C.recuperar(correo, aca()))) modo = 'enviado'; dibujar() },
  nuevaClave: async () => { const a = $('#lp').value, e = claveOk(a) || (a !== $('#lp2').value ? 'Las dos contraseñas no son iguales.' : ''); if (e) { $('#lerr').textContent = e; return } if (await ocupar('Guardando…', () => C.cambiarClave(a))) return dibujar(); modo = 'ingresar'; error = ''; entrado() },
  aceptarInv: async () => { try { const r = await C.llamar('invitacion_aceptar', { p_codigo: ruta.id }); inv = null; error = ''; ir(''); entrado(); return r } catch (e) { error = C.motivo(e); dibujar() } }
});
export { AJUSTES };
