// Máximos estimados, sin test al límite. Siempre muestran la serie de la que salen.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, $, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, cerrarHoja } from '../ui/hoja.js';
import { campo } from '../ui/piezas.js';
import { linea, ancho } from '../ui/graficos.js';
import { estimar, kilosPara, kilosDe, aPaso, serieDe, TOPE_REPS } from '../nucleo/maximos.js';
import { fechaCorta, fechaAr, kgf, num, repsHechas } from '../nucleo/util.js';
import { PESO_MAL, pesoEscrito } from '../nucleo/carga.js';
import { dibujar } from './nav.js';
/** mejor serie registrada que da una estimación mayor a la guardada @param {string} l */
function mejor(l) {
  const a = M.actual(), H = M.historias(), refs = a ? Object.entries(a.contenido.ej).filter(([, e]) => /** @type {any} */ (e).lift === l).map(([id, e]) => /** @type {any} */ (e).ref || id) : [], act = M.maximo(l) || 0; let m = /** @type {any} */ (null);
  refs.forEach(r => (H[r] ? H[r].veces : []).forEach(v => v.series.forEach((/** @type {any} */ s) => { if (s.rir == null || s.rir === '') return; const e = estimar(s.kg, repsHechas(s, v.r), s.rir); if (e && aPaso(e) > act && (!m || e > m.e)) m = { e, s, v } }))); return m;
}
export function vistaMaximos() {
  const B = /** @type {Object<string,string>} */ (M.basicos()), a = M.actual(), w = a ? M.semanaVisible(a) : 0, sem = a && a.contenido.semanas[w - 1], W = ancho('#vista');
  return html`${Object.entries(B).map(([id, n]) => {
    const e = J.dato('x/' + id), m = M.maximo(id), h = M.historiaMax(id), k = m && sem && sem.pct ? kilosPara(m, sem.pct) : null, x = mejor(id);
    return html`<section class="card"><div class="hd"><div><h2>${n}</h2><p class="mut">${m ? 'Máximo estimado' : 'Sin estimar todavía'}</p></div>${m ? html`<b class="maxk num">${kgf(m)} <small>kg</small></b>` : html`<button class="btn alt sm" data-a="estimar" data-v="${id}">Estimar</button>`}</div>
    ${m ? html`<p class="mut">${e.ekg && e.er ? `Sale ${serieDe(e)}.` : 'La serie de la que salió no quedó guardada: actualizalo para verla.'}</p>${k ? html`<p>Esta semana (${sem.pct} %): <b class="num">${k[0] === k[1] ? kgf(k[0]) : `${kgf(k[0])}–${kgf(k[1])}`} kg</b></p>` : ''}` : ''}
    ${x ? html`<div class="sug"><span>Tu serie de ${kgf(num(x.s.kg) || 0)} kg × ${repsHechas(x.s, x.v.r)} con RIR ${x.s.rir} da ${kgf(aPaso(x.e))} kg</span><button class="lnk" data-a="usarSerie" data-v="${id}:${x.s.kg}:${repsHechas(x.s, x.v.r)}:${x.s.rir}">Usar</button></div>` : ''}
    ${h.length > 1 ? linea('max-' + id, h.slice(-10).map(p => ({ k: fechaCorta(p.fecha), full: fechaAr(p.fecha), v: p.kg, nota: p.serie })), { W, unidad: 'kg', lab: 'Máximo estimado de ' + n }) : ''}
    ${m ? html`<div class="hd"><details><summary>Cargas de referencia ${ic('down', 16)}</summary><table>${[['60', 'Aproximación'], ['70', 'Hipertrofia'], ['80', 'Fuerza'], ['85', 'Fuerza alta']].map(([p, t]) => html`<tr><th scope="row">${t}</th><td>${p} %</td><td><b>${kgf(kilosDe(m, +p))} kg</b></td></tr>`)}</table></details><button class="lnk" data-a="estimar" data-v="${id}">Actualizar</button></div>` : ''}</section>`;
  })}<p class="foot">Son estimaciones para orientar la carga, no un test. Varían según el día y la técnica.</p>`;
}
const guardar = (/** @type {string} */ id, /** @type {any} */ kg, /** @type {any} */ r, /** @type {any} */ i) => { const x = { kg: aPaso(/** @type {number} */ (estimar(kg, r, i))), ekg: num(kg), er: +r, ei: +i }; J.guardar('x/' + id, x); J.guardar(`h/${id}/${J.hoy()}`, x); dibujar() };
acciones({
  estimar: id => { const e = J.dato('x/' + id), n = /** @type {any} */ (M.basicos())[id]; abrirHoja('Estimar ' + n.toLowerCase(), html`<form class="stack" data-s="guardarMax" data-v="${id}" novalidate><p class="mut">Cargá una serie de 3 a 8 repeticiones que hayas hecho con buena técnica. No hace falta probar tu máximo real.</p>${campo('Peso (kg)', 'xkg', e.ekg ?? '', { modo: 'decimal' })}${campo('Repeticiones hechas', 'xr', e.er ?? '', { modo: 'numeric' })}${campo('Repeticiones que te sobraban (RIR)', 'xi', e.ei ?? 2, { modo: 'numeric' })}<p class="err" id="xerr" role="alert"></p><button class="btn">Estimar máximo</button><p class="mut">Usa la fórmula de Epley sobre las repeticiones totales al fallo (hechas + RIR). Con más de ${TOPE_REPS} el error crece, por eso no se estima.</p></form>`) },
  guardarMax: id => {
    const tk = $('#xkg').value.trim(), k = pesoEscrito(tk), r = $('#xr').value.trim(), i = $('#xi').value.trim() || '0', e = $('#xerr'); if (!tk || !/^\d{1,2}$/.test(r) || !+r || !/^\d{1,2}$/.test(i)) { e.textContent = 'Cargá peso y repeticiones.'; return } if (!k) { e.textContent = PESO_MAL; return }
    if (+r + +i > TOPE_REPS) { e.textContent = `Son ${+r + +i} repeticiones al fallo. Usá una serie de hasta ${TOPE_REPS} entre hechas y las que te sobraban.`; return } guardar(id, k, r, i); cerrarHoja();
  },
  usarSerie: v => { const [id, k, r, i] = v.split(':'); guardar(id, k, r, i) }
});
