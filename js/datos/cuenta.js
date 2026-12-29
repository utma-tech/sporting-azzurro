// Cuenta del cuerpo técnico: ingreso con correo y contraseña (Supabase Auth), renovación, recuperación y pedidos con esa credencial.
import { pedir, Rechazo, Corte } from './red.js';
import { leerLocal, escribir, borrar } from './guardado.js';
/** @typedef {{token:string,refresco:string,vence:number,id:string,correo:string}} Cuenta */
const K = 'ap:staff'; /** @type {Cuenta|null} */ export let yo = /** @type {any} */ (leerLocal(K, /** @type {any} */ (null)));
let alSalir = () => {}; export const siSale = (/** @type {()=>void} */ f) => { alSalir = f };
const tomar = (/** @type {any} */ r) => { yo = { token: r.access_token, refresco: r.refresh_token, vence: Date.now() + ((r.expires_in || 3600) - 60) * 1000, id: r.user.id, correo: r.user.email }; escribir(K, yo) };
const olvidar = () => { yo = null; borrar(K) };
const auth = (/** @type {string} */ ruta, /** @type {any} */ cuerpo, /** @type {string} */ metodo = 'POST', /** @type {string|null} */ token = null) => pedir('/auth/v1/' + ruta, { metodo, cuerpo, token });
/** Mensaje para mostrar. Los que ya son nuestros pasan igual @param {any} e */
export function motivo(e) {
  if (e instanceof Corte) return e.message; const c = e.codigo, m = String(e.message || '');
  if (c === 'invalid_credentials' || /invalid login/i.test(m)) return 'Correo o contraseña incorrectos.'; if (c === 'email_not_confirmed') return 'Falta confirmar tu correo: abrí el mensaje que te mandamos y tocá el enlace.';
  if (c === 'user_already_exists' || /already registered/i.test(m)) return 'Ese correo ya tiene cuenta. Ingresá con tu contraseña.'; if (c === 'weak_password' || /password.*(least|weak|short)/i.test(m)) return 'La contraseña es muy débil: usá 10 letras o más.';
  if (c === 'same_password') return 'Elegí una contraseña distinta de la anterior.'; if (c === 'over_email_send_rate_limit' || e.estado === 429) return 'Se pidieron muchos correos seguidos. Esperá unos minutos.';
  if (c === '42501' || e.estado === 403) return 'No tenés permiso para hacer esto.'; if (c === '23505') return 'Ya existe uno igual.'; if (c === '23514' || c === '22P02' || c === '23502') return 'Revisá los datos: hay un valor que no se acepta.'; if (c === '23503') return 'No se puede: hay datos que dependen de esto o ya no existen.';
  return /[áéíóúñ]|^(No|El|La|Ya|Esa?) /.test(m) ? m : 'No se pudo completar. Probá de nuevo.';
}
/** @param {string} correo @param {string} clave @returns {Promise<string>} '' si entró, o el motivo */
export const ingresar = async (correo, clave) => { try { tomar(await auth('token?grant_type=password', { email: correo.trim(), password: clave })); return '' } catch (e) { return motivo(e) } };
/** crea la cuenta para aceptar una invitación. 'confirmar': falta abrir el correo */
export const registrar = async (/** @type {string} */ correo, /** @type {string} */ clave, /** @type {string} */ vuelta) => { try { const r = await auth('signup?redirect_to=' + encodeURIComponent(vuelta), { email: correo.trim(), password: clave }); if (!r || !r.access_token) return 'confirmar'; tomar(r); return '' } catch (e) { return motivo(e) } };
export const recuperar = async (/** @type {string} */ correo, /** @type {string} */ vuelta) => { try { await auth('recover?redirect_to=' + encodeURIComponent(vuelta), { email: correo.trim() }); return '' } catch (e) { return motivo(e) } };
export const cambiarClave = async (/** @type {string} */ clave) => { try { await auth('user', { password: clave }, 'PUT', await token()); return '' } catch (e) { return motivo(e) } };
export async function salir() { const t = yo && yo.token; olvidar(); if (t) try { await auth('logout?scope=local', {}, 'POST', t) } catch (e) { /* la credencial vence sola */ } }
/** Enlace de recuperación o confirmación: la credencial viene después del # y se saca de la dirección. @returns {Promise<{tipo:string,error?:string}|null>} */
export async function desdeEnlace() {
  const p = new URLSearchParams(location.hash.replace(/^#\/?/, '')); if (!p.get('access_token') && !p.get('error_code') && !p.get('error')) return null; const vuelta = location.pathname + location.search; history.replaceState(null, '', vuelta);
  if (!p.get('access_token')) return { tipo: 'error', error: 'El enlace venció o ya se usó. Pedí uno nuevo.' };
  try { const t = /** @type {string} */ (p.get('access_token')), u = await pedir('/auth/v1/user', { token: t }); tomar({ access_token: t, refresh_token: p.get('refresh_token'), expires_in: +(p.get('expires_in') || 3600), user: u }); return { tipo: p.get('type') || 'signup' } } catch (e) { return { tipo: 'error', error: e instanceof Corte ? e.message : 'El enlace venció o ya se usó. Pedí uno nuevo.' } }
}
/** @type {Promise<void>|null} */ let renueva = null;
async function renovar() {
  const g = /** @type {Cuenta|null} */ (leerLocal(K, /** @type {any} */ (null))); if (g && yo && g.token !== yo.token && g.vence > Date.now()) { yo = g; return } // la renovó otra pestaña
  if (!yo) throw new Rechazo('Volvé a ingresar.', 401);
  try { tomar(await auth('token?grant_type=refresh_token', { refresh_token: yo.refresco })) } catch (e) { if (e instanceof Rechazo) { olvidar(); alSalir() } throw e }
}
export async function token() { if (yo && yo.vence < Date.now()) { renueva ||= renovar().finally(() => { renueva = null }); await renueva } if (!yo) throw new Rechazo('Volvé a ingresar.', 401); return yo.token }
/** pedido con la credencial; si la rechazan por vencida, se renueva una vez @param {string} ruta @param {any} [o] */
export async function api(ruta, o = {}) {
  const t = await token(); try { return await pedir(ruta, { ...o, token: t }) } catch (e) { if (!(e instanceof Rechazo) || e.estado !== 401) throw e; if (yo && yo.token === t) { renueva ||= renovar().finally(() => { renueva = null }); await renueva } return pedir(ruta, { ...o, token: await token() }) }
}
/** función de la base; si contesta con un motivo, lo lanza como error @param {string} fn @param {any} [cuerpo] */
export async function llamar(fn, cuerpo = {}) { const r = await api('/rest/v1/rpc/' + fn, { metodo: 'POST', cuerpo }); if (r && r.error) throw Object.assign(new Rechazo(r.mensaje || r.error, 200, r.error === 'cambio' ? 'cambio' : 'propio'), { datos: r }); return r }
const Q = (/** @type {Object<string,any>} */ f) => Object.entries(f).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
/** @param {string} tabla @param {Object<string,any>} filtro como PostgREST: {club_id:'eq.x'} */
export const leer = (tabla, filtro) => api(`/rest/v1/${tabla}?${Q(filtro)}`);
/** @param {string} tabla @param {any} filas @param {string} [unir] columnas que identifican la fila si ya existe */
export const agregar = (tabla, filas, unir) => api(`/rest/v1/${tabla}${unir ? '?on_conflict=' + unir : ''}`, { metodo: 'POST', cuerpo: filas, prefer: 'return=representation' + (unir ? ',resolution=merge-duplicates' : '') });
/** cambia filas; si no tocó ninguna, avisa en lugar de dar por guardado @param {string} tabla @param {Object<string,any>} filtro @param {any} campos */
export async function cambiar(tabla, filtro, campos) { const r = await api(`/rest/v1/${tabla}?${Q(filtro)}`, { metodo: 'PATCH', cuerpo: campos, prefer: 'return=representation' }); if (!r || !r.length) throw new Rechazo('No se guardó: otra persona lo cambió o lo borró.', 200, 'cambio'); return r }
/** borra solo si nadie lo cambió: el filtro lleva rev @param {string} tabla @param {Object<string,any>} filtro */
export async function quitarSi(tabla, filtro) { const r = await api(`/rest/v1/${tabla}?${Q(filtro)}`, { metodo: 'DELETE', prefer: 'return=representation' }); if (!r || !r.length) throw new Rechazo('No se borró: otra persona lo cambió o ya no está.', 200, 'cambio') }
export const quitar = (/** @type {string} */ tabla, /** @type {Object<string,any>} */ filtro) => api(`/rest/v1/${tabla}?${Q(filtro)}`, { metodo: 'DELETE' });
addEventListener('storage', e => { if (e.key !== K) return; const g = e.newValue ? JSON.parse(e.newValue) : null; if (!g) { if (yo) { yo = null; alSalir() } } else if (yo && g.id !== yo.id) location.reload(); else yo = g });
