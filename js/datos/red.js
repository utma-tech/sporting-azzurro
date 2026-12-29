// Pedidos al servidor (Supabase por HTTP, sin librerías).
/** @type {{url:string,key:string,club:string}} */
export const AJUSTES = { url: '', key: '', club: '', .../** @type {any} */ (globalThis).AZZ };
/** no se pudo: sin señal, no se llegó al servidor o, con caido, el servidor contestó que está con problemas */
export class Corte extends Error { /** @param {string} m @param {boolean} [caido] */ constructor(m, caido = false) { super(m); this.caido = caido } }
export class Rechazo extends Error { /** @param {string} m @param {number} estado @param {string} [codigo] */ constructor(m, estado, codigo) { super(m); this.estado = estado; this.codigo = codigo || ''; /** lo que contestó la base @type {any} */ this.datos = null } }
/** @returns {Promise<any>} @param {string} ruta @param {{metodo?:string,cuerpo?:any,token?:string|null,prefer?:string,espera?:number}} [o] */
export async function pedir(ruta, o = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), o.espera || 20000); let r, x;
  try {
    r = await fetch(AJUSTES.url + ruta, { method: o.metodo || 'GET', signal: c.signal, headers: { apikey: AJUSTES.key, 'Content-Type': 'application/json', ...(o.token ? { Authorization: 'Bearer ' + o.token } : {}), ...(o.prefer ? { Prefer: o.prefer } : {}) }, body: o.cuerpo === undefined ? undefined : JSON.stringify(o.cuerpo) });
    x = await r.text();
  } catch (e) { throw new Corte(navigator.onLine ? 'No se pudo conectar. Revisá tu conexión y probá de nuevo.' : 'No hay conexión.') } finally { clearTimeout(t) }
  /** @type {any} */ let j = null; try { j = x ? JSON.parse(x) : null } catch (e) { if (r.ok) throw new Corte('La respuesta llegó incompleta.') }
  if (r.ok) return j; if (r.status >= 500 || r.status === 429) throw new Corte(r.status === 429 ? 'Hay demasiados pedidos. Esperá un minuto y probá de nuevo.' : 'El servidor no responde. Probá de nuevo en un rato.', true);
  throw new Rechazo((j && (j.message || j.msg || j.error_description)) || 'HTTP ' + r.status, r.status, j && (j.error_code || j.code));
}
/** @param {string} fn @param {any} cuerpo @param {string|null} [token] */
export const rpc = (fn, cuerpo, token) => pedir('/rest/v1/rpc/' + fn, { metodo: 'POST', cuerpo, token });
