// Descanso entre series. Guarda la hora de fin, no una cuenta: sigue exacto con la pantalla apagada o al reabrir la app.
import { $, html, pintar, acciones, vibrar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { ui, guardarUi } from './nav.js';
import * as J from '../datos/jugador.js';
/** @type {{fin:number,tot:number,n:string,p?:number,ya?:number}|null} */ let T = ui.T || null; let cada = 0;
if (T && T.p == null && Date.now() - T.fin > 6000) T = null;
const poner = (/** @type {any} */ t) => { T = t; if (t) ui.T = t; else delete ui.T; guardarUi() };
const resta = () => T ? T.p ?? Math.max(0, (T.fin - Date.now()) / 1000) : 0;
export const hayDescanso = () => !!T;
/** @param {number} s @param {string} n */
export function descansar(s, n) { poner({ fin: Date.now() + s * 1000, tot: s, n }); $('#tdice').textContent = `Descanso de ${s} segundos`; tic() }
export function cortarDescanso() { clearInterval(cada); cada = 0; if (T) poner(null); mostrar() }
export function tic() {
  if (!T) return mostrar(); if (!cada) cada = window.setInterval(tic, 250);
  if (T.p == null && Date.now() >= T.fin) { if (!T.ya) { T.ya = Date.now(); poner(T); if (Date.now() - T.fin < 3000) { vibrar([200, 100, 200]); $('#tdice').textContent = 'Terminó el descanso' } } if (Date.now() - T.ya > 6000) return cortarDescanso() } mostrar();
}
function mostrar() {
  const box = $('#timer'); if (!box) return; const ve = !!T && ui.tab === 'entrenar' && !!J.ses, l = Math.ceil(resta()), tx = Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0'), b = $('#nbdg');
  box.classList.toggle('on', ve); document.body.classList.toggle('timer', ve); if (b) { b.hidden = !T || ve || !!T.ya; b.textContent = tx } if (!T) return; const fin = !!T.ya, pa = T.p != null; box.classList.toggle('end', fin);
  pintar(box, html`<div><b><span>${fin ? '¡A la serie!' : tx}</span><small>${fin ? 'Descanso terminado' : pa ? 'En pausa' : T.n || 'Descanso'}</small></b><button class="run" data-a="sumarDescanso" data-v="-15" aria-label="Restar 15 segundos">−15</button><button class="run" data-a="pausarDescanso" aria-label="${pa ? 'Reanudar' : 'Pausar'}">${ic(pa ? 'play' : 'pause', 20)}</button><button class="run" data-a="sumarDescanso" data-v="15" aria-label="Sumar 15 segundos">+15</button><button data-a="cortarDescanso" aria-label="Terminar el descanso">${ic('x', 21)}</button><s data-st="width:${(T.tot ? l / T.tot * 100 : 0).toFixed(1)}%"></s></div>`);
}
acciones({
  cortarDescanso, sumarDescanso: v => { if (!T) return; const l = Math.max(0, resta() + +v); if (T.p != null) T.p = l; else T.fin = Date.now() + l * 1000; T.tot = Math.max(T.tot, l); poner(T); tic() },
  pausarDescanso: () => { if (!T) return; if (T.p != null) { T.fin = Date.now() + T.p * 1000; delete T.p } else T.p = resta(); poner(T); tic() }
});
