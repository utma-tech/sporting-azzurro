// Asistencia de una actividad y convocatoria de un partido.
import * as C from '../datos/cuenta.js';
import * as D from '../datos/panel.js';
import { Rechazo } from '../datos/red.js';
import { html, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, pintarHoja } from '../ui/hoja.js';
import { vacio } from '../ui/piezas.js';
import { fechaLarga, plural } from '../nucleo/util.js';
import { guardar, error } from './guardar.js';
import { asistencia, estadoDe, jugadoresDe } from './estado.js';
import { etiquetaDisp } from './inicio.js';
import { asegurarId, nombreEv } from './calendario.js';
/** @typedef {import('./estado.js').Evento} Evento */
/** lo que se está marcando, sin guardar @type {{e:Evento,que:'asis'|'conv',v:Object<string,string>,antes:Object<string,string>,puede:boolean,choca?:string[]}|null} */ let H = null;
const quien = (/** @type {D.Jugador} */ j, /** @type {any} */ mas) => html`<div class="lp" data-k="lp${j.id}"><span class="g"><b>${j.name}</b><small>${[j.posicion, j.categoria].filter(Boolean).join(' · ')}</small>${mas}</span>`;
const tri = (/** @type {string} */ id, /** @type {[string,string,string][]} */ ops, /** @type {string} */ on, /** @type {boolean} */ auto) => html`<span class="tri" role="group">${ops.map(([k, t, c]) => html`<button type="button" class="${c} ${auto && k === 'presente' ? 'auto' : ''}" aria-pressed="${String(on === k || (auto && k === 'presente'))}" data-a="marcar" data-v="${id}:${k}">${t}</button>`)}</span></div>`;
const A = /** @type {[string,string,string][]} */ ([['presente', 'Presente', 'p'], ['ausente', 'Ausente', 'a'], ['justificado', 'Justif.', 'j']]), K = /** @type {[string,string,string][]} */ ([['titular', 'Titular', 'p'], ['suplente', 'Suplente', 'j']]);
const NOM = { presente: 'Presente', ausente: 'Ausente', justificado: 'Justificado' };
/** @param {Evento} e @param {boolean} puede */
export function hojaAsistencia(e, puede) { const v = Object.fromEntries(D.P.marcas.filter(m => m[0] === e.id).map(m => [m[1], m[2]])); H = { e, que: 'asis', v, antes: { ...v }, puede }; abrirHoja('Asistencia', cuerpo()) }
/** @param {Evento} e */
export function hojaConvocatoria(e) { const v = Object.fromEntries(D.P.convocados.filter(c => c.actividad_id === e.id).map(c => [c.player_id, c.estado])); H = { e, que: 'conv', v, antes: { ...v }, puede: D.rol('dt') }; abrirHoja('Convocatoria', cuerpo()) }
function cuerpo() {
  if (!H) return ''; const { e, v, puede } = H, L = jugadoresDe(e), n = (/** @type {string} */ k) => L.filter(j => v[j.id] === k).length, cab = html`<p class="mut">${nombreEv(e)}, ${fechaLarga(e.fecha).toLowerCase()}${e.hora ? ', ' + e.hora : ''}.</p>`; if (!L.length) return html`${cab}${vacio('users', 'Esta actividad no incluye a ningún jugador activo')}`;
  if (H.que === 'asis') {
    const auto = (/** @type {D.Jugador} */ j) => { if (v[j.id]) return false; const a = asistencia(e, j.id); return !!(a && a.auto) }, raro = (/** @type {D.Jugador} */ j) => { const a = asistencia(e, j.id); return !!(a && a.hizo) && ['ausente', 'justificado'].includes(v[j.id]) }, q = L.filter(auto).length, sin = L.filter(j => !v[j.id] && !auto(j)).length;
    return html`<form data-s="guardarMarcas" novalidate><div class="stack">${cab}<p><b>${n('presente') + q}</b> ${n('presente') + q === 1 ? 'presente' : 'presentes'}, <b>${n('ausente')}</b> ${n('ausente') === 1 ? 'ausente' : 'ausentes'}, <b>${n('justificado')}</b> con aviso, <b>${sin}</b> sin marcar</p>${q ? html`<p class="mut">En verde claro: presentes porque registraron la sesión. Si marcás otra cosa, vale lo que marques.</p>` : ''}${puede && sin ? html`<button type="button" class="btn sm alt" data-a="todosPresentes">${ic('check', 18)}Presentes los que faltan marcar</button>` : ''}</div>
    <section class="rows caja">${L.map(j => { const x = estadoDe(j).disp, m = html`${x === 'disponible' ? '' : etiquetaDisp(x, null)}${raro(j) ? html`<small class="warn">Registró la sesión en la app</small>` : ''}`; return puede ? html`${quien(j, m)}${tri(j.id, A, v[j.id], auto(j))}` : html`${quien(j, m)}<span class="tag ${v[j.id] === 'ausente' ? 'r' : v[j.id] === 'justificado' ? 'w' : v[j.id] || auto(j) ? 'ok' : ''}">${v[j.id] ? NOM[/** @type {'presente'} */ (v[j.id])] : auto(j) ? 'Presente' : 'Sin marcar'}</span></div>` })}</section>${error()}${puede ? html`<button class="btn">Guardar asistencia</button>` : html`<p class="mut">La asistencia de esta actividad la marca el preparador físico.</p>`}</form>`;
  }
  const no = L.filter(j => v[j.id] && estadoDe(j).disp === 'no'); return html`<form data-s="guardarMarcas" novalidate><div class="stack">${cab}<p><b>${n('titular')}</b> ${n('titular') === 1 ? 'titular' : 'titulares'} y <b>${n('suplente')}</b> ${n('suplente') === 1 ? 'suplente' : 'suplentes'} de ${plural(L.length, 'jugador', 'jugadores')}</p>${no.length ? html`<p class="msg">${ic('alert')}<span>Citaste a ${no.map(j => j.name).join(', ')}, que ${no.length === 1 ? 'figura como no disponible' : 'figuran como no disponibles'}.</span></p>` : ''}</div>
  <section class="rows caja">${L.map(j => { const d = estadoDe(j), m = d.disp === 'disponible' ? '' : etiquetaDisp(d.disp, d.hasta); return puede ? html`${quien(j, m)}${tri(j.id, K, v[j.id], false)}` : html`${quien(j, m)}<span class="tag ${v[j.id] ? 'ok' : ''}">${v[j.id] === 'titular' ? 'Titular' : v[j.id] ? 'Suplente' : 'No citado'}</span></div>` })}</section>${error()}${puede ? html`<button class="btn">Guardar convocatoria</button><p class="mut">Los citados lo ven en su app.</p>` : html`<p class="mut">La arma el director técnico.</p>`}</form>`;
}
acciones({
  marcar: x => { if (!H) return; const i = x.lastIndexOf(':'), id = x.slice(0, i), k = x.slice(i + 1); if (H.v[id] === k) delete H.v[id]; else H.v[id] = k; pintarHoja(cuerpo()) },
  todosPresentes: () => { if (!H) return; for (const j of jugadoresDe(H.e)) if (!H.v[j.id] && !asistencia(H.e, j.id)) H.v[j.id] = 'presente'; pintarHoja(cuerpo()) },
  dejarMarcas: () => { if (!H) return; for (const j of H.choca || []) if (H.antes[j]) H.v[j] = H.antes[j]; else delete H.v[j]; H.choca = undefined; return marcas() }, guardarMarcas: () => marcas(),
});
/** Guarda solo lo que cambió. Si otra persona marcó distinto a alguno de esos jugadores desde que se abrió la lista, pregunta */
function marcas() {
    const h = H; if (!h) return; const t = h.que === 'asis' ? 'asistencias' : 'convocados', pon = Object.keys(h.v).filter(j => h.v[j] !== h.antes[j]), saca = Object.keys(h.antes).filter(j => !h.v[j]);
    return guardar(async () => {
      if (!pon.length && !saca.length) return; const id = await asegurarId(h.e), hay = Object.fromEntries((await C.leer(t, { actividad_id: 'eq.' + id, select: 'player_id,estado' })).map((/** @type {any} */ x) => [x.player_id, x.estado])), choca = [...pon, ...saca].filter(j => hay[j] !== h.antes[j] && hay[j] !== h.v[j]);
      for (const j of new Set([...Object.keys(hay), ...Object.keys(h.antes)])) if (h.v[j] === h.antes[j] && hay[j] !== h.v[j]) { if (hay[j]) h.v[j] = hay[j]; else delete h.v[j] } // lo que marcó otra persona y acá no se tocó, queda
      h.antes = hay; if (choca.length) { h.choca = choca; throw new Rechazo('Otra persona marcó al mismo jugador.', 200, 'cambio') }
      if (pon.length) await C.agregar(t, pon.map(j => ({ actividad_id: id, player_id: j, club_id: D.club.id, estado: h.v[j] })), 'actividad_id,player_id'); if (saca.length) await C.quitar(t, { actividad_id: 'eq.' + id, player_id: `in.(${saca})` }) }, { ok: h.que === 'asis' ? 'Asistencia guardada' : 'Convocatoria guardada', choque: () => choque(h) });
}
function choque(/** @type {NonNullable<typeof H>} */ h) {
  const di = (/** @type {string|undefined} */ e) => e ? { ...NOM, titular: 'Titular', suplente: 'Suplente' }[/** @type {'presente'} */ (e)] : h.que === 'asis' ? 'Sin marcar' : 'No citado';
  abrirHoja('Otra persona marcó a los mismos jugadores', html`<div class="stack">${(h.choca || []).map(j => html`<p class="txt"><b>${(D.jugador(j) || { name: 'Jugador' }).name}</b>: ahora figura «${di(h.antes[j])}» y vos marcaste «${di(h.v[j])}».</p>`)}<button class="btn" data-a="dejarMarcas">Dejar lo que marcó la otra persona</button><button class="btn alt" data-a="guardarMarcas">Guardar lo que marqué yo</button></div>`);
}
