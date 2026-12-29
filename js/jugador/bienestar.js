// Bienestar diario y molestias. No se guarda nada hasta que el jugador acepta qué se registra y quién lo ve.
import * as J from '../datos/jugador.js';
import * as M from './modelo.js';
import { html, $, acciones, vibrar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, cerrarHoja, aviso } from '../ui/hoja.js';
import { escala, respuestas, respuesta, nota, campo, vacio } from '../ui/piezas.js';
import { BIENESTAR, ZONAS, umbrales } from '../nucleo/alertas.js';
import { fechaLarga, fechaCorta, masDias, nombreDia, kgf } from '../nucleo/util.js';
import { dibujar, ui } from './nav.js';
let editando = false, reloj = 0; const HORAS = [5, 6, 7, 8, 9];
const dia = () => ui.bdia && ui.bdia <= J.hoy() ? ui.bdia : J.hoy();
export const CONSENTIMIENTO = html`<p><b>Qué se guarda:</b> cómo dormiste, dolor muscular, fatiga y molestias, con su fecha.</p><p><b>Para qué:</b> para que el preparador físico adapte tu entrenamiento. No es un diagnóstico médico.</p><p><b>Quién lo ve:</b> vos y los preparadores físicos de tu club. El director técnico y la dirigencia no lo ven.</p><p><b>Es voluntario:</b> si no aceptás, el resto de la app funciona igual. Desde Perfil podés dejar de cargarlo, o borrar lo que cargaste, cuando quieras.</p>`;
const pedirPermiso = (/** @type {boolean} */ chica) => chica ? nota('a', 'heart', html`Podés registrar cómo llegás a entrenar. <button class="lnk" data-a="ir" data-v="bienestar">Ver de qué se trata</button>`) : html`<section class="card stack"><h2>Antes de empezar</h2>${CONSENTIMIENTO}<button class="btn" data-a="aceptar">Acepto registrar mi bienestar</button></section>`;
/** @param {boolean} chica dentro de Entrenar */
export function tarjetaBienestar(chica) {
  if (!M.acepto()) return pedirPermiso(chica); const f = chica ? J.hoy() : dia(), b = J.dato(M.kBien(f)), ok = M.completo(b), u = umbrales(J.paquete.club && J.paquete.club.umbrales), n = BIENESTAR.filter(q => b[q.f]).length;
  const alta = b.art >= u.art ? nota('r', 'alert', html`<b>Molestia articular:</b> hablá con el preparador físico antes de entrenar.`) : '', donde = b.art >= 2 && !M.molestias(false).length ? nota('a', 'alert', html`¿Dónde es la molestia? <button class="lnk" data-a="molestia" data-v=":${b.art}">Indicar la zona</button>`) : '';
  if (ok && !editando) return html`<section class="card stack" id="bien"><div class="hd"><h2>Bienestar registrado</h2><button class="lnk" data-a="editarBien">Editar</button></div>${respuestas(b)}${b.hs ? html`<p class="mut">Dormiste ${kgf(b.hs)}${b.hs >= 9 ? ' horas o más' : ' horas'}</p>` : ''}${alta}${donde}</section>`;
  return html`<section class="card" id="bien"><div class="hd"><h2>${f === J.hoy() ? '¿Cómo te sentís hoy?' : 'Registro del ' + nombreDia(f).toLowerCase() + ' ' + fechaCorta(f)}</h2>${ok ? html`<button class="lnk" data-a="listoBien">Listo</button>` : html`<span class="mut">${n} de 4</span>`}</div>
  ${BIENESTAR.map(q => html`${escala(q.n, q.w, b[q.f], 'bien', f + ':' + q.f, q.inv)}${q.f === 'sue' ? html`<div class="sc" role="group" aria-label="Horas de sueño"><div class="q">Horas de sueño<span>${b.hs ? '' : 'Opcional'}</span></div><div class="bs">${HORAS.map(h => html`<button type="button" class="c0" aria-pressed="${String(b.hs === h)}" aria-label="${h} horas${h === 9 ? ' o más' : h === 5 ? ' o menos' : ''}" data-a="bien" data-v="${f}:hs:${h}">${h === 9 ? '9+' : h === 5 ? '≤5' : h}</button>`)}</div></div>` : ''}`)}<div class="stack">${alta}${donde}</div></section>`;
}
const filaMolestia = (/** @type {any} */ m) => html`<button class="row" data-a="molestia" data-v="${m.clave}:"><span class="g"><b>${m.zona}</b><small>${m.hasta ? `Del ${fechaCorta(m.desde)} al ${fechaCorta(m.hasta)}` : `Desde el ${fechaCorta(m.desde || J.hoy())}`}${m.nota ? ` · ${m.nota}` : ''}</small></span>${m.int ? respuesta(BIENESTAR[3], m.int) : ''}${ic('right', 18)}</button>`;
export function vistaBienestar() {
  const f = dia(), ab = M.molestias(false), res = M.molestias(true).filter(m => m.hasta), L = M.bienestar().reverse(), mas = ui.bmas ? L : L.slice(0, 14);
  return { t: 'Bienestar', s: f === J.hoy() ? fechaLarga(f) : 'Un día anterior', v: html`${M.acepto() ? html`<div class="pick"><select class="sel" aria-label="Día" data-c="diaBien">${[0, 1, 2, 3].map(n => { const x = masDias(J.hoy(), -n); return html`<option value="${x}" ${x === f ? html`selected` : ''}>${n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : nombreDia(x) + ' ' + fechaCorta(x)}</option>` })}</select></div>` : ''}${tarjetaBienestar(false)}
  ${M.acepto() ? html`<section class="card bk"><div class="bh"><h2>Molestias abiertas</h2><button class="lnk" data-a="molestia" data-v=":">Agregar</button></div>${ab.length ? ab.map(filaMolestia) : html`<p class="pad mut">No tenés molestias abiertas. Si algo te duele, agregalo para que el preparador físico lo sepa.</p>`}</section>` : ''}
  ${L.length ? html`<section class="card"><h2>Tus registros</h2><div class="tw"><table class="wt"><tr><th scope="col">Día</th>${BIENESTAR.map(q => html`<th scope="col">${q.s}</th>`)}<th scope="col">Horas</th></tr>${mas.map(b => html`<tr><th scope="row">${nombreDia(b.fecha).slice(0, 3)} ${fechaCorta(b.fecha)}</th>${BIENESTAR.map(q => html`<td>${respuesta(q, b[q.f] ?? null)}</td>`)}<td>${b.hs ? kgf(b.hs) : '–'}</td></tr>`)}</table></div>${L.length > mas.length ? html`<button class="lnk" data-a="masBien">Ver los ${L.length} registros</button>` : ''}<p class="mut">En sueño, 5 es lo mejor. En dolor, fatiga y articular, 1 es lo mejor.</p></section>` : M.acepto() ? vacio('heart', 'Todavía no hay registros', 'Con unos días cargados vas a ver cómo cambia tu descanso y tu fatiga.') : ''}
  ${res.length ? html`<section class="card bk"><h2>Molestias resueltas</h2>${res.map(filaMolestia)}</section>` : ''}` };
}
/** @type {{k:string,int:number|null}|null} */ let F = null;
const hoja = () => { const m = F && F.k ? J.dato(F.k) : {}; return html`<form class="stack" data-s="guardarMolestia" novalidate>${campo('Zona', 'mz', m.zona || '', { ops: [['', 'Elegí la zona…'], ...ZONAS.map(z => /** @type {[string,string]} */ ([z, z]))] })}${escala('Intensidad', BIENESTAR[3].w, F ? F.int : null, 'intMolestia', 'i')}${campo('Desde', 'md', m.desde || J.hoy(), { tipo: 'date' })}${campo('Detalle (opcional)', 'mn', m.nota || '', { area: true, max: 300, ph: 'Por ejemplo: al correr, lado derecho' })}<p class="err" id="merr" role="alert"></p><button class="btn">Guardar</button>${F && F.k ? (m.hasta ? html`<button type="button" class="btn alt" data-a="resolver" data-v="">Volver a abrirla</button>` : html`<button type="button" class="btn alt" data-a="resolver" data-v="1">Ya no me molesta</button>`) : ''}</form>` };
acciones({
  aceptar: () => { J.guardar('p/yo', { acepta: J.hoy() }); dibujar() }, editarBien: () => { editando = true; dibujar() }, listoBien: () => { editando = false; dibujar() }, masBien: () => { ui.bmas = true; dibujar() }, diaBien: (_, el) => { ui.bdia = el.value; editando = false; dibujar() },
  bien: v => {
    if (!M.acepto()) return; const [f, q, n] = v.split(':'), k = M.kBien(f), antes = M.completo(J.dato(k)); J.guardar(k, { [q]: q === 'hs' && J.dato(k).hs === +n ? null : +n }); vibrar(8);
    if (!antes && M.completo(J.dato(k))) { editando = true; clearTimeout(reloj); reloj = window.setTimeout(() => { editando = false; dibujar() }, 900) } dibujar();
  },
  molestia: v => { const i = v.lastIndexOf(':'), k = v.slice(0, i); F = { k, int: k ? J.dato(k).int ?? null : +v.slice(i + 1) || null }; abrirHoja(k ? 'Molestia' : 'Agregar molestia', hoja()) },
  intMolestia: (v, el) => { if (F) F.int = +v.split(':')[1]; el.closest('.bs').querySelectorAll('button').forEach((/** @type {any} */ b) => b.setAttribute('aria-pressed', String(b === el))); el.closest('.sc').querySelector('.q span').textContent = BIENESTAR[3].w[+v.split(':')[1] - 1] },
  guardarMolestia: () => {
    if (!F) return; const z = $('#mz').value, d = $('#md').value, e = $('#merr'); if (!z) { e.textContent = 'Elegí la zona.'; $('#mz').focus(); return } if (!F.int) { e.textContent = 'Elegí la intensidad, de 1 a 5.'; return } if (!d || d > J.hoy()) { e.textContent = 'Revisá la fecha: no puede ser futura.'; return }
    J.guardar(F.k || 'm/' + J.hora().toString(36), { zona: z, int: F.int, desde: d, nota: $('#mn').value.trim() || null }); cerrarHoja(); dibujar(); aviso('Molestia guardada. Tu preparador físico la va a ver.');
  },
  resolver: v => { if (!F) return; J.guardar(F.k, { hasta: v ? J.hoy() : null }); cerrarHoja(); dibujar(); aviso(v ? 'Marcada como resuelta' : 'Volvió a quedar abierta') }
});
