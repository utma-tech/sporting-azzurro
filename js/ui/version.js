// Versión nueva: se avisa y se aplica cuando se acepta o al reabrir, nunca en medio de una sesión.
import { aviso, cerrarAviso } from './hoja.js';
/** @type {ServiceWorker|null} */ let espera = null;
/** @param {()=>boolean} ocupado @param {boolean} [panel] guardar también los archivos del panel, para abrirlo sin conexión */
export function iniciarVersion(ocupado, panel = false) {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return; let recargar = false;
  const avisar = () => { if (espera && !ocupado()) aviso(panel ? 'Hay una versión nueva del panel' : 'Hay una versión nueva de la app', { texto: 'Actualizar', fijo: true, deshacer: () => { recargar = true; if (espera) espera.postMessage('activar') } }) };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recargar) location.reload() });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    if (panel) navigator.serviceWorker.ready.then(x => { if (x.active) x.active.postMessage('panel') });
    const mirar = (/** @type {ServiceWorker|null} */ w) => { if (!w || !navigator.serviceWorker.controller) return; espera = w; avisar(); w.addEventListener('statechange', () => { if (!recargar && espera === w) { espera = null; cerrarAviso() } }) /* se aplicó sola: ya no hay nada que aceptar */ }; mirar(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') mirar(w) }) });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { r.update().catch(() => {}); avisar() } });
  }).catch(() => { /* sin service worker la app anda igual, pero no abre sin señal */ });
}
