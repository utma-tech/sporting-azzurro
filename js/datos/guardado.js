// Guardado en el dispositivo. Si el navegador no deja escribir, la app sigue andando y avisa.
let falla = false;
export const sinEspacio = () => falla;
/** @template T @param {string} k @param {T} d @returns {T} */
export const leerLocal = (k, d) => { try { const t = localStorage.getItem(k); return t === null ? d : JSON.parse(t) ?? d } catch (e) { return d } };
/** @param {string} k @param {any} v @returns {boolean} */
export function escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); falla = false; return true } catch (e) { falla = true; return false } }
export const borrar = (/** @type {string[]} */ ...ks) => ks.forEach(k => { try { localStorage.removeItem(k) } catch (e) { /* no se puede escribir */ } });
/** prueba real de escritura, para avisar antes de entrenar */
export function probar() { const ok = escribir('ap:prueba', 'x'.repeat(4096)); borrar('ap:prueba'); return ok }
/** pide al navegador que no borre los datos por falta de espacio */
export async function pedirPersistencia() { try { return navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false } catch (e) { return false } }
