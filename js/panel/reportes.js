// Reportes: plantel o un jugador, en un período y comparado con otro. Se imprimen o se guardan en PDF desde el navegador.
import * as C from '../datos/cuenta.js';
import * as D from '../datos/panel.js';
import { html, acciones, bajar } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { cargando, falla, lista, vacio, TIPOS } from '../ui/piezas.js';
import { barras, leyenda, tabla, linea, ancho } from '../ui/graficos.js';
import { escudo } from '../ui/tema.js';
import { resumen, cambio, cargaMedia, cumplimientoJunto, diferencia, porciento, mediaPorJugador, cargaPorTipo, enPeriodo } from '../nucleo/carga.js';
import { evolucion } from '../nucleo/maximos.js';
import { progreso } from '../nucleo/objetivos.js';
import { comparar } from '../nucleo/evaluaciones.js';
import { armarCsv } from '../nucleo/csv.js';
import { SEMANA, diasEntre, esFecha, fechaAr, fechaCorta, kgf, lunes, masDias, media, nf, otroMes, plural, suma } from '../nucleo/util.js';
import { ui, dibujar } from './nav.js';
import { activos, asistenciaDe, asistencia, estadoDe, eventos, filtrado, filtrar, filtros, limites } from './estado.js';
import { guardar } from './guardar.js';
import { etiquetaDisp, sinJugadores } from './inicio.js';
import { traerFicha } from './ficha.js';
import { bib } from './biblioteca.js';
import { semaforoDia } from '../nucleo/alertas.js';
const PER = /** @type {[string,string][]} */ ([['4', 'Últimas 4 semanas'], ['8', 'Últimas 8 semanas'], ['1', 'Esta semana'], ['mes', 'Este mes'], ['x', 'Elegir fechas']]);
/** período elegido y con cuál se compara @returns {{a:string,b:string,c:string|null,d:string|null}} */
function periodos() {
  const h = D.hoy(), l = lunes(h), R = ui.rep ||= { per: '4', vs: 'antes', quien: '' }, fin = masDias(l, 6); let a = masDias(l, -21), b = h, atras = 28; // hasta hoy, y el anterior hasta la misma altura
  if (R.per === '8') { a = masDias(l, -49); atras = 56 } else if (R.per === '1') { a = l; atras = 7 } else if (R.per === 'mes') a = h.slice(0, 7) + '-01'; else if (R.per === 'x') { a = esFecha(R.a) ? R.a : a; b = esFecha(R.b) && R.b >= a ? R.b : a > fin ? a : fin }
  if (R.vs === 'no') return { a, b, c: null, d: null }; if (R.vs === 'x' && esFecha(R.c) && esFecha(R.d) && R.c <= R.d) return { a, b, c: R.c, d: R.d }; const n = diasEntre(a, b) + 1, c = R.per === 'x' ? masDias(a, -n) : R.per === 'mes' ? otroMes(h.slice(0, 7), -1) + '-01' : masDias(a, -atras), d = masDias(c, n - 1); return { a, b, c, d: d < a ? d : masDias(a, -1) };
}
const pc = (/** @type {number|null} */ v) => v === null ? '–' : v + ' %', un = (/** @type {number|null} */ v) => v === null ? '–' : kgf(v);
/** @param {number|null} x @param {number|null} y @param {string} como pts: puntos · pct: porcentaje · num: diferencia */
const dif = (x, y, como) => { if (x === null || y === null) return '–'; if (como === 'pct') { const c = x ? cambio(x, y) : null; return c === null ? '–' : `${c > 0 ? '+' : c < 0 ? '−' : ''}${Math.abs(c)} %` } const d = /** @type {number} */ (diferencia(x, y)); return `${d > 0 ? '+' : d < 0 ? '−' : ''}${un(Math.abs(d))}${como === 'pts' ? (Math.abs(d) === 1 ? ' punto' : ' puntos') : ''}` };
/** números de un grupo de jugadores en un período @param {D.Jugador[]} L @param {string} a @param {string} b */
function numeros(L, a, b) {
  const h = D.hoy(), R = L.map(j => resumen(estadoDe(j).R, estadoDe(j).P, a, b, h)), B = L.flatMap(j => /** @type {any[]} */ (estadoDe(j).bien).filter(x => x.fecha >= a && x.fecha <= b)), rp = R.map(r => r.rpe).filter(x => x !== null), hs = B.map(x => +x.hs).filter(Boolean), val = B.map(x => semaforoDia(x, limites()).nivel);
  return { ses: suma(R, r => r.sesiones), cumpl: cumplimientoJunto(R.map(r => r.cumpl)).pct, asis: asistenciaDe(L, a, b).pct, carga: mediaPorJugador(R, r => r.cargaSemanal), vol: mediaPorJugador(R, r => r.vol), min: mediaPorJugador(R, r => r.min), rpe: media(/** @type {number[]} */ (rp)), hs: media(hs), verde: porciento(val.filter(x => x === 'g').length, val.length), reg: B.length, sem: new Set(L.flatMap(j => /** @type {any[]} */ (estadoDe(j).R).filter(r => r.fin && enPeriodo(r, a, b)).map(r => lunes(r.fecha)))).size };
}
/** @param {ReturnType<typeof numeros>} x @param {ReturnType<typeof numeros>|null} y @param {boolean} uno */
function tablaPeriodos(x, y, uno) {
  const { a, b, c, d } = periodos(), menos = !!y && x.sem > 1 && y.sem < x.sem, tot = (/** @type {number} */ p, /** @type {number|null} */ q, /** @type {string} */ como) => menos ? '–' : dif(p, q, como), F = /** @type {[string,any,any,string][]} */ ([['Cumplimiento de gimnasio', pc(x.cumpl), y && pc(y.cumpl), dif(x.cumpl, y && y.cumpl, 'pts')], ['Asistencia', pc(x.asis), y && pc(y.asis), dif(x.asis, y && y.asis, 'pts')], ['Sesiones de gimnasio', x.ses, y && y.ses, tot(x.ses, y && y.ses, 'num')], [uno ? 'Carga por semana (UA)' : 'Carga por jugador y semana (UA)', nf(x.carga), y && nf(y.carga), tot(x.carga, y && y.carga, 'pct')], [uno ? 'Volumen (kg)' : 'Volumen por jugador (kg)', nf(x.vol), y && nf(y.vol), tot(x.vol, y && y.vol, 'pct')], [uno ? 'Minutos registrados' : 'Minutos por jugador', nf(x.min), y && nf(y.min), tot(x.min, y && y.min, 'pct')], ['Esfuerzo promedio (RPE)', un(x.rpe), y && un(y.rpe), dif(x.rpe, y && y.rpe, 'num')], ['Horas de sueño promedio', un(x.hs), y && un(y.hs), dif(x.hs, y && y.hs, 'num')], ['Registros de bienestar en verde', pc(x.verde), y && pc(y.verde), dif(x.verde, y && y.verde, 'pts')]]);
  return html`<section class="card bk"><h2>Resumen del período</h2><div class="tw"><table class="lt res"><tr><th scope="col">Medida</th><th scope="col">${fechaCorta(a)} al ${fechaCorta(b)}</th>${c && d ? html`<th scope="col">${fechaCorta(c)} al ${fechaCorta(d)}</th><th scope="col">Cambio</th>` : ''}</tr>${F.map(f => html`<tr><th scope="row">${f[0]}</th><td><b>${f[1]}</b></td>${c ? html`<td>${f[2]}</td><td>${f[3]}</td>` : ''}</tr>`)}</table></div>${c && y && menos ? html`<p class="pie">${y.sem ? `El período anterior tiene registros en ${plural(y.sem, 'semana', 'semanas')} y este en ${x.sem}: con menos semanas, el cambio de carga, volumen y minutos no se calcula.` : 'No hay registros en el período anterior.'}</p>` : ''}</section>`;
}
/** @param {D.Jugador[]} L */
function grafico(L) {
  const { a, b } = periodos(), l0 = lunes(a), n = Math.min(26, Math.ceil((diasEntre(l0, b) + 1) / 7)), S = Array.from({ length: n }, (_, i) => { const x = masDias(l0, i * 7), y = masDias(x, 6), c = cargaMedia(L.map(j => cargaPorTipo(estadoDe(j).R.filter((/** @type {any} */ r) => enPeriodo(r, x < a ? a : x, y > b ? b : y))))); return { x, n: c.n, t: c.total, p: ['gimnasio', 'cancha', 'partido'].map(t => ({ s: t, v: c[/** @type {'cancha'} */ (t)] })) } }), hay = ['gimnasio', 'cancha', 'partido'].filter((_, i) => S.some(s => s.p[i].v)); if (!hay.length) return '';
  return html`<section class="card"><h2>Carga semanal${L.length > 1 ? ' por jugador' : ''} <small class="mut">(UA)</small></h2>${barras('rep', S.map(s => ({ k: fechaCorta(s.x), full: 'Semana del ' + fechaCorta(s.x), v: s.n ? s.t : null, partes: s.p })), { W: ancho('#vista'), unidad: 'UA', lab: 'Carga semanal', nombres: TIPOS })}${hay.length > 1 ? leyenda(hay.map(t => [t, TIPOS[/** @type {'cancha'} */ (t)]])) : ''}${tabla(['Semana', 'Gimnasio', 'Cancha', 'Partido', 'Total'], S.map(s => [fechaCorta(s.x), ...s.p.map(p => nf(p.v)), nf(s.t)]))}</section>`;
}
/** @param {D.Jugador[]} L */
function porJugador(L) {
  const { a, b, c, d } = periodos(); return html`<section class="card bk"><h2>Por jugador</h2><div class="tw"><table class="lt angosta"><tr><th scope="col">Jugador</th><th scope="col">Cumplimiento</th><th scope="col">Asistencia</th><th scope="col">Sesiones</th><th scope="col">Carga por semana</th>${c ? html`<th scope="col">Cambio de carga</th>` : ''}<th scope="col">Volumen (kg)</th><th scope="col">Bienestar en verde</th><th scope="col" class="iz">Disponibilidad</th></tr>${L.map(j => { const x = numeros([j], a, b), y = c && d ? numeros([j], c, d) : null, e = estadoDe(j); return html`<tr data-a="repQuien" data-v="${j.id}"><th scope="row"><button class="nom">${j.name}</button></th><td>${pc(x.cumpl)}</td><td>${pc(x.asis)}</td><td>${x.ses}</td><td>${nf(x.carga)}</td>${c ? html`<td>${y && y.sem < x.sem ? '–' : dif(x.carga, y && y.carga, 'pct')}</td>` : ''}<td>${nf(x.vol)}</td><td>${pc(x.verde)}</td><td class="iz">${etiquetaDisp(e.disp, e.hasta)}</td></tr>` })}</table></div></section>`;
}
/** lo propio del reporte de un jugador @param {D.Jugador} j */
function individual(j) {
  const f = traerFicha(j.id); if (f.est === 'va') return cargando(2); if (f.est !== 'ok') return falla('No se pudo traer el detalle', html`<span>${f.error}</span><button class="btn sm" data-a="reintentarPedido" data-v="ficha/">Reintentar</button>`);
  const { a, b, c, d } = periodos(), x = f.v, m = D.modelo(j, x.D, { ejercicios: bib() }), H = Object.values(m.historias()).filter(h => h.u === 'kg').map(h => ({ h, E: evolucion(h, a, b), Q: c && d ? evolucion(h, c, d).rec : null })).filter(z => z.E.rec).sort((p, q) => q.E.P.length - p.E.P.length), B = /** @type {any[]} */ (m.bienestar()).filter(z => z.fecha >= a && z.fecha <= b && z.hs), M = m.molestias(true).filter(z => (z.desde || '') <= b && (!z.hasta || z.hasta >= a)), F = [...new Set(x.evaluaciones.map((/** @type {any} */ e) => e.fecha))].sort(), ev = F.length ? comparar(x.evaluaciones, F[0], F[F.length - 1]) : [];
  return html`${H.length ? html`<section class="card bk"><h2>Cargas en el período</h2><div class="tw"><table class="lt"><tr><th scope="col">Ejercicio</th><th scope="col">Veces</th><th scope="col">Más alto (kg)</th>${c ? html`<th scope="col">Período anterior</th>` : ''}</tr>${H.slice(0, 14).map(z => html`<tr><th scope="row">${z.h.n}</th><td>${z.E.P.length}</td><td><b>${kgf(z.E.rec.top)}</b></td>${c ? html`<td>${z.Q ? kgf(z.Q.top) : '–'}</td>` : ''}</tr>`)}</table></div></section>` : ''}
  ${B.length > 2 ? html`<section class="card"><h2>Horas de sueño</h2>${linea('repHs', B.slice(-28).map(z => ({ k: fechaCorta(z.fecha), full: fechaAr(z.fecha), v: +z.hs })), { W: ancho('#vista'), unidad: 'h', lab: 'Horas de sueño' })}</section>` : ''}
  ${M.length ? html`<section class="card bk"><h2>Molestias del período</h2>${M.map(z => html`<div class="row"><span class="g"><b>${z.zona}</b><small>${z.hasta ? `Del ${fechaCorta(z.desde)} al ${fechaCorta(z.hasta)}` : `Desde el ${z.desde ? fechaCorta(z.desde) : '–'}, abierta`}</small></span><span class="v">${z.int ? z.int + ' de 5' : ''}</span></div>`)}</section>` : ''}
  ${x.objetivos.length ? html`<section class="card bk"><h2>Objetivos</h2>${x.objetivos.map((/** @type {any} */ o) => { const p = progreso(o, m), u = p.unidad ? ' ' + p.unidad : ''; return html`<div class="row"><span class="g"><b>${o.texto}</b><small>${p.actual === null ? 'Sin datos para medirlo' : `Hoy: ${kgf(p.actual)}${u}`}. Meta: ${kgf(+o.meta)}${u}</small></span><span class="v">${o.cumplido ? 'Cumplido' : p.pct === null ? '–' : p.pct + ' %'}</span></div>` })}</section>` : ''}
  ${ev.length ? html`<section class="card bk"><h2>Evaluaciones físicas</h2><div class="tw"><table class="lt"><tr><th scope="col">Prueba</th>${F.length > 1 ? html`<th scope="col">${fechaAr(F[0])}</th>` : ''}<th scope="col">${fechaAr(F[F.length - 1])}</th></tr>${ev.map(g => g.filas.map(r => html`<tr><th scope="row">${r.p.n} (${r.p.u})</th>${F.length > 1 ? html`<td>${r.x === null ? '–' : kgf(r.x)}</td>` : ''}<td>${r.y === null ? '–' : kgf(r.y)}</td></tr>`))}</table></div></section>` : ''}`;
}
export function vistaReportes() {
  const T = activos(), R = ui.rep ||= { per: '4', vs: 'antes', quien: '' }, { a, b, c, d } = periodos(), j = R.quien ? D.jugador(R.quien) : null, L = j ? [j] : filtrar(T), pide = D.deCopia ? null : D.asegurar(c && c < a ? c : a, b); if (pide) pide.then(dibujar, dibujar); if (!D.P.jugadores.length) return { t: 'Reportes', v: sinJugadores() };
  const f = (/** @type {string} */ id, /** @type {string} */ t, /** @type {string|null} */ v) => html`<label class="campo" for="${id}"><span>${t}</span><input class="in1 izq" type="date" id="${id}" value="${v || ''}" data-c="repFecha" data-v="${id.slice(1)}"></label>`;
  const barra = html`<section class="card stack noimp"><div class="filtros">${lista('Reporte de', 'repDe', [['', 'Todo el plantel'], ...T.map(x => /** @type {[string,string]} */ ([x.id, x.name]))], R.quien)}${lista('Período', 'repPer', PER, R.per)}${lista('Comparar con', 'repVs', [['antes', 'Comparar con el período anterior'], ['x', 'Comparar con otras fechas'], ['no', 'Sin comparar']], R.vs)}</div>${R.per === 'x' ? html`<div class="dos">${f('ra', 'Desde', a)}${f('rb', 'Hasta', b)}</div>` : ''}${R.vs === 'x' ? html`<div class="dos">${f('rc', 'Comparar desde', R.c || c)}${f('rd', 'Hasta', R.d || d)}</div>` : ''}${j ? '' : filtros()}</section>`;
  const cab = html`<div class="soloimp">${escudo(D.club, 56)}<div><b>${D.club.nombre}</b><p>${j ? j.name : 'Reporte del plantel'} · ${fechaAr(a)} al ${fechaAr(b)}${c && d ? `, comparado con ${fechaAr(c)} al ${fechaAr(d)}` : ''}</p><p class="mut">Hecho el ${fechaAr(D.hoy())} por ${D.club.yo}</p></div></div>`;
  const x = L.length ? numeros(L, a, b) : null;
  return { t: j ? 'Reporte de ' + j.name : 'Reporte del plantel', s: `${fechaAr(a)} al ${fechaAr(b)}${j ? '' : ' · ' + plural(L.length, 'jugador', 'jugadores')}`, acc: html`<button class="btn sm alt" data-a="imprimir">${ic('print', 18)}Imprimir o guardar PDF</button><button class="btn sm alt" data-a="exportar">${ic('bajar', 18)}Exportar CSV</button>`,
    v: html`${cab}${barra}${x ? html`${tablaPeriodos(x, c && d ? numeros(L, c, d) : null, !!j)}${grafico(L)}${j ? individual(j) : porJugador(L)}<p class="mut">Cumplimiento: sesiones de gimnasio terminadas sobre las que ya tocaban. Carga: esfuerzo × minutos. Volumen: kilos × repeticiones de las series marcadas, sin las de aproximación.</p>` : vacio('filtro', filtrado() ? 'Ningún jugador coincide con los filtros' : 'No hay jugadores activos')}` };
}
/** todas las sesiones de los jugadores elegidos, dentro del período */
async function exportar() {
  const diaDe = (/** @type {any} */ r) => { const x = D.P.asig.find(z => z.id === r.asig), v = x && D.publicada(x.programa_id), c = v && D.P.contenido[v.id], d = c && c.dias[r.dia - 1]; return d ? SEMANA[(d.dow || 1) - 1] : String(r.dia) };
  const { a, b } = periodos(), R = ui.rep, j = R.quien ? D.jugador(R.quien) : null, L = j ? [j] : filtrar(activos()), E = eventos(), nom = (/** @type {any} */ r) => { const x = D.P.asig.find(z => z.id === r.asig); return x ? D.nombrePrograma(x.programa_id) : '' };
  const txt = armarCsv(L.map(x => { const e = estadoDe(x); return { jugador: x.name, posicion: x.posicion, categoria: x.categoria, registros: e.R.filter((/** @type {any} */ r) => enPeriodo(r, a, b)), bien: new Map(/** @type {any[]} */ (e.bien).map(z => [z.fecha, z])), programa: nom, dia: diaDe, asistencia: (/** @type {any} */ r) => { const v = E.find(z => r.asig ? z.asig === r.asig && z.sem === r.sem && z.dia === r.dia : String(z.id) === String(r.act)), m = v && asistencia(v, x.id); return m ? m.e : '' } } }));
  if (await guardar(() => C.llamar('exportacion_anotar', { p_club: D.club.id, p_que: `Sesiones de ${j ? j.name : plural(L.length, 'jugador', 'jugadores')}, ${fechaAr(a)} al ${fechaAr(b)}` }), { ok: 'Archivo exportado', recargar: false, cerrar: false })) bajar(`${D.club.slug}-sesiones-${D.hoy()}.csv`, txt);
}
acciones({
  repDe: (_, el) => { ui.rep.quien = el.value; dibujar() }, repQuien: id => { ui.rep.quien = id; dibujar(); scrollTo(0, 0) }, repPer: (_, el) => { ui.rep.per = el.value; if (el.value === 'x' && !ui.rep.a) { ui.rep.a = masDias(lunes(D.hoy()), -21); ui.rep.b = D.hoy() } dibujar() }, repVs: (_, el) => { ui.rep.vs = el.value; dibujar() }, repFecha: (k, el) => { if (esFecha(el.value)) { ui.rep[k] = el.value; dibujar() } },
  imprimir: () => window.print(), exportar
});

