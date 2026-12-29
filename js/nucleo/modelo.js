// Lo que se sabe de un jugador hoy, a partir de sus datos y del programa asignado. Lo usan igual la app y el panel. Sin pantalla.
import { serieDe } from './maximos.js';
import { diasDe, rige, sesion, porNivel, adaptar, reemplazar, conHechas, desdePlan, items, vigente, largo, semanaActual, fechaPrevista, refDe, BASICOS } from './programa.js';
import { seriesDe, hechasDe, conPrefijo } from './datos.js';
import { totales, cumplimiento, masPesado, pesoValido } from './carga.js';
import { fechaDe, lunes, num, diasEntre, masDias } from './util.js';
/** @typedef {import('./programa.js').Asignacion} Asignacion */
/** @typedef {{asig:number,sem:number,dia:number}} Ref */
/** @typedef {import('./carga.js').Reg & {clave:string,hechas?:number,tot?:number,act?:number|null}} Registro */
/** De dónde salen los datos: en la app, el almacén del celular; en el panel, lo que bajó de cada jugador
 * @typedef {{readonly D:import('./datos.js').Datos,readonly paquete:any,dato:(k:string)=>any,hoy:()=>string,hora:()=>number,guardar:(k:string,campos:any)=>void}} Fuente */
const DOCE = 432e5;
/** @param {Fuente} J */
export function crearModelo(J) {
  const funcion = (/** @type {string} */ f) => { const c = J.paquete.club; const v = c && c.funciones && c.funciones[f]; return v === undefined ? f !== 'motivo_dt' : !!v };
  const asignacion = (/** @type {number} */ id) => J.paquete.asignaciones.find(a => a.id === id) || null;
  const actual = () => vigente(J.paquete.asignaciones.filter(a => a.contenido && a.contenido.semanas), J.hoy());
  const yo = () => J.dato('p/yo');
  const kSes = (/** @type {Ref} */ r) => `s/${r.asig}/${r.sem}-${r.dia}`;
  const datoSes = (/** @type {Ref} */ r) => J.dato(kSes(r));
  const terminada = (/** @type {Ref} */ r) => !!datoSes(r).fin;
  const series = (/** @type {Ref} */ r) => seriesDe(J.D, r.asig, r.sem + '-' + r.dia);
  const dias = (/** @type {Asignacion} */ a) => diasDe(a.contenido).map(d => d.n);
  const entreno = (/** @type {Asignacion} */ a, /** @type {number} */ w) => a.contenido.dias.some((_, i) => { const r = { asig: a.id, sem: w, dia: i + 1 }; return terminada(r) || Object.keys(hechasDe(series(r))).length > 0 });
  const mio = (/** @type {Asignacion} */ a) => { const y = yo(); return y.asig && y.asig !== a.id ? {} : { sem: y.sem, wm: y.wm } };
  /** semana del programa. 0: no empezó; más que el largo: terminó @param {Asignacion|null} [a] */
  const semana = (a = actual()) => a ? semanaActual(a, J.hoy(), mio(a), w => entreno(a, w)) : 0;
  const semanaVisible = (/** @type {Asignacion} */ a) => Math.max(1, Math.min(largo(a), semana(a)));
  /** Con ritmo propio (sin fecha de inicio) la semana avanza sola al cambiar la semana calendario, si hubo entrenamientos */
  function avanzarSemana() { const a = actual(); if (!a || a.inicio) return; const w = semana(a), wm = lunes(J.hoy()), y = yo(); if (y.wm !== wm || y.sem !== w || y.asig !== a.id) J.guardar('p/yo', { sem: w, wm, asig: a.id }) }
  const ponerSemana = (/** @type {number} */ w) => { const a = actual(); if (a) J.guardar('p/yo', { sem: w, wm: lunes(J.hoy()), asig: a.id }) };

  const biblioteca = () => J.paquete.ejercicios;
  const ficha = (/** @type {any} */ x) => biblioteca()[refDe(x)] || null;
  /** nombre y unidad de un ejercicio que ya no está en la rutina @param {Asignacion|null} a @param {string} id */
  const datosDe = (a, id) => { const e = a && a.contenido.ej && a.contenido.ej[id], b = biblioteca()[id], p = J.dato('j/' + id); return e || (b ? { n: b.n, u: b.u } : { n: p.n || 'Ejercicio que ya no está en la rutina', u: p.u || 'kg' }) };
  /** La sesión como la ve este jugador: programa, ajustes del PF, cambios propios y lo que ya registró @param {Ref} r */
  function sesionDe(r) {
    const a = asignacion(r.asig), ds = datoSes(r), base = a && r.sem <= largo(a) ? porNivel(sesion(a.contenido, r.sem, r.dia), a.contenido, (J.paquete.jugador || {}).nivel, biblioteca()) : { sem: r.sem, dia: r.dia, titulo: 'Sesión', dow: 0, calor: [], cardio: null, bloques: [] }, S = series(r), hechas = hechasDe(S);
    const sabe = (/** @type {string} */ id) => { const e = datosDe(a, id), l = S[id].trabajo.find(l => l && l.ok) || {}; return { ...e, r: e.r || (/^\d+$/.test(l.rep) ? String(l.rep) : '1') } }, empezado = (/** @type {string} */ id) => nota(r, id).hizo;
    if (ds.fin && Array.isArray(ds.plan)) { const en = new Set(ds.plan.map((/** @type {any} */ p) => p && p.id)); return conHechas(desdePlan(ds.plan, { ...base, titulo: ds.tit || base.titulo }), hechas, sabe, id => en.has(id) ? null : empezado(id)) }
    const s = adaptar(base, J.paquete.adaptaciones.filter(x => x.asig === r.asig), biblioteca());
    const con = { ...s, bloques: s.bloques.map(b => ({ ...b, items: b.items.map(x => { const e = J.dato(`e/${r.asig}/${r.sem}-${r.dia}/${x.id}`); return e.alt ? reemplazar(x, e.alt, biblioteca()) : x }) })) };
    return conHechas(con, hechas, sabe, empezado);
  }
  const itemsDe = (/** @type {Ref} */ r) => items(sesionDe(r));
  const cuenta = (/** @type {Ref} */ r) => totales(itemsDe(r), series(r));
  const nota = (/** @type {Ref} */ r, /** @type {string} */ id) => J.dato(`e/${r.asig}/${r.sem}-${r.dia}/${id}`);

  /* ---------- FECHAS ---------- */
  const movidas = () => J.paquete.actividades.filter(x => x.tipo === 'gimnasio' && x.asig);
  /** @param {Asignacion} a @param {number} w @param {number} d */
  const fecha = (a, w, d) => fechaPrevista(a, w, d, { hoy: J.hoy(), sem: Math.min(largo(a), semana(a)), movidas: movidas() });
  /** ok terminada · part empezada · miss no se hizo · todo pendiente @param {Ref} r @returns {'ok'|'part'|'miss'|'todo'} */
  function estado(r) {
    if (terminada(r)) return 'ok'; if (datoSes(r).parcial || (datoSes(r).ini && enCurso(r))) return 'part'; if (Object.keys(hechasDe(series(r))).length) return 'part';
    const a = asignacion(r.asig), f = a && fecha(a, r.sem, r.dia); return f && f < J.hoy() ? 'miss' : 'todo';
  }
  /** si esa sesión existe para el jugador: es de un día y una semana del programa, o ya la empezó @param {Ref} r */
  const vale = r => { const s = datoSes(r), a = asignacion(r.asig), d = a && a.contenido.dias[r.dia - 1]; return !!(s.fin || (a && s.ini) || (a && d && !d.quitado && r.sem <= largo(a))) };
  /** Todas las sesiones de una asignación, con su fecha. Lo que hizo cuenta siempre, aunque el día o la semana ya no estén; lo demás, mientras el día rige @param {Asignacion|null} [a] */
  const previstas = (a = actual()) => { if (!a) return []; const c = { hoy: J.hoy(), sem: Math.min(largo(a), semana(a)), movidas: movidas() }, n = largo(a); return Array.from({ length: Math.max(26, n) }, (_, i) => i + 1).flatMap(w => a.contenido.dias.flatMap((d, i) => { const r = { asig: a.id, sem: w, dia: i + 1 }, s = datoSes(r); if (w > n && !s.fin) return []; const f = fechaPrevista(a, w, i + 1, c); return s.fin || s.ini || rige(d, f) ? [{ ...r, fecha: s.fin && s.f ? s.f : f, prevista: f, fin: !!s.fin }] : [] })) };
  const enCurso = (/** @type {Ref} */ r) => { const s = datoSes(r); return !!s.ini && !s.fin && J.hora() - (s.reto || s.ini) < DOCE };
  /** la sesión que está abierta ahora @returns {Ref|null} */
  function activa() { let /** @type {any} */ m = null, t = 0; for (const k of conPrefijo(J.D, 's/')) { const [, a, s] = k.split('/'), [w, d] = s.split('-').map(Number), r = { asig: +a, sem: w, dia: d }, v = J.D[k].v; if (enCurso(r) && (v.reto || v.ini) > t && asignacion(r.asig)) { m = r; t = v.reto || v.ini } } return m }
  /** minutos entrenados: desde que empezó, sin las pausas @param {Ref} r */
  function minutosReales(r) { const s = datoSes(r); if (!s.ini) return 0; const P = Array.isArray(s.pausas) ? s.pausas : [], fin = J.hora(); return Math.max(0, Math.round((fin - s.ini - P.reduce((/** @type {number} */ t, /** @type {any} */ p) => t + ((p[1] || fin) - p[0]), 0)) / 6e4)) }
  const enPausa = (/** @type {Ref} */ r) => { const P = datoSes(r).pausas; return Array.isArray(P) && P.length > 0 && !P[P.length - 1][1] };
  /** Qué toca hoy
   * @returns {{q:'sin'|'pre'|'todo'|'act'|'ok'|'desc'|'fin',r?:Ref,fecha?:string|null}} */
  function queToca() {
    const a = actual(), act = activa(); if (act) return { q: 'act', r: act }; if (!a) return { q: 'sin' }; const hoy = J.hoy(), P = previstas(a), S = P.slice().sort((x, y) => (x.prevista || '').localeCompare(y.prevista || ''));
    if (a.inicio && hoy < a.inicio && !S.some(x => x.prevista === hoy)) return { q: 'pre', r: S[0], fecha: S[0].prevista };
    const h = S.find(x => x.prevista === hoy && !x.fin) || S.find(x => x.prevista === hoy); if (h) return { q: h.fin ? 'ok' : estado(h) === 'part' ? 'act' : 'todo', r: h };
    const g = S.find(x => x.fin && x.fecha === hoy); if (g) return { q: 'ok', r: g }; // entrenó hoy una sesión de otro día
    const n = S.find(x => x.prevista && x.prevista > hoy && !x.fin); return n ? { q: 'desc', r: n, fecha: n.prevista } : { q: 'fin' };
  }

  /* ---------- REGISTROS ---------- */
  /** gimnasio terminado, cancha y partidos, del más viejo al más nuevo @returns {Registro[]} */
  function registros() {
    /** @type {Registro[]} */ const o = [];
    for (const k in J.D) {
      const v = J.D[k].v; if (k[0] === 's' && v.fin) { const [, a, s] = k.split('/'), [w, d] = s.split('-').map(Number); o.push({ clave: k, tipo: 'gimnasio', fecha: v.f || null, rpe: v.rpe ?? null, min: v.min ?? null, fin: true, vol: num(v.vol), hechas: v.done, tot: v.tot, asig: +a, sem: w, dia: d }) }
      else if (k.startsWith('k/') && !v.quitado && v.tipo) o.push({ clave: k, tipo: v.tipo, fecha: k.split('/')[1], rpe: v.rpe ?? null, min: v.min ?? null, fin: v.rpe != null && v.min != null, act: v.act || null });
    }
    return o.sort((x, y) => (x.fecha || '').localeCompare(y.fecha || '') || x.clave.localeCompare(y.clave));
  }
  /** sesiones previstas de todos los programas con fecha, para el cumplimiento */
  const todasPrevistas = () => { const a = actual(), otras = J.paquete.asignaciones.filter(x => x.inicio && a && x.id !== a.id && x.inicio < (a.inicio || J.hoy())); return [...otras.flatMap(x => previstas(x).filter(p => p.fin)), ...previstas(a)] };
  const cumplido = (/** @type {string} */ desde, /** @type {string} */ hasta) => cumplimiento(todasPrevistas(), J.hoy(), desde, hasta);
  /** fecha en que se hizo una sesión (o la prevista) @param {Ref} r */
  const fechaDeSes = r => { const s = datoSes(r), a = asignacion(r.asig); return s.f || (s.ini ? fechaDe(s.ini) : a ? fecha(a, r.sem, r.dia) : null) };
  /** Cada vez que hizo un ejercicio, de la más vieja a la más nueva @returns {Object<string,{ref:string,n:string,u:string,veces:any[]}>} */
  function historias() {
    /** @type {Object<string,{ref:string,n:string,u:string,veces:any[]}>} */ const o = {}, ses = new Set(Object.keys(J.D).filter(k => k.startsWith('l/')).map(k => k.split('/').slice(1, 3).join('/')));
    for (const k of ses) {
      const [a, s] = k.split('/'), [w, d] = s.split('-').map(Number), r = { asig: +a, sem: w, dia: d }, S = series(r), f = fechaDeSes(r);
      itemsDe(r).forEach(x => { const L = (S[x.id] ? S[x.id].trabajo : []).filter(l => l && l.ok); if (!L.length) return; const ref = refDe(x), h = o[ref] ||= { ref, n: x.n, u: x.u, veces: [] }; h.n = x.n; h.veces.push({ ...r, fecha: f, series: L, r: x.r, s: x.s, id: x.id }) });
    }
    for (const k in o) o[k].veces.sort((x, y) => (x.fecha || '').localeCompare(y.fecha || '') || x.sem - y.sem || x.dia - y.dia); return o;
  }
  /** la última vez que hizo un ejercicio antes de esta sesión; primero busca el mismo día del programa @param {ReturnType<typeof historias>} H @param {any} x @param {Ref} r */
  function anterior(H, x, r) {
    const h = H[refDe(x)]; if (!h) return null; const f = fechaDeSes(r) || J.hoy(), L = h.veces.filter(v => !(v.asig === r.asig && v.sem === r.sem && v.dia === r.dia) && (v.asig === r.asig ? v.sem < r.sem || (v.sem === r.sem && v.dia < r.dia) : (v.fecha || '') <= f));
    const mismo = L.filter(v => v.asig === r.asig && v.dia === r.dia); return mismo[mismo.length - 1] || L[L.length - 1] || null;
  }
  /** básicos con máximo estimado que usa el programa */
  function basicos() { const o = { ...BASICOS }, a = actual(); if (a) for (const id in a.contenido.ej) { const e = a.contenido.ej[id]; if (e.lift && !(/** @type {any} */ (o))[e.lift]) (/** @type {any} */ (o))[e.lift] = e.n } return o }
  const maximo = (/** @type {string|undefined} */ l) => l ? pesoValido(J.dato('x/' + l).kg) : null;
  const historiaMax = (/** @type {string} */ l) => conPrefijo(J.D, `h/${l}/`).map(k => ({ fecha: k.split('/')[2], kg: J.D[k].v.kg, serie: serieDe(J.D[k].v) })).filter(x => x.kg);
  const serieMax = (/** @type {string|undefined} */ l) => serieDe(J.dato('x/' + l));

  /* ---------- BIENESTAR ---------- */
  /** @returns {{clave:string,fecha:string,sue:any,dol:any,fat:any,art:any,hs:any,nota?:any}[]} */
  const bienestar = () => conPrefijo(J.D, 'b/').map(k => /** @type {any} */ ({ clave: k, fecha: k.slice(2, 12), ...J.D[k].v })).filter(b => b.sue || b.dol || b.fat || b.art || b.hs);
  /** clave del registro de un día: si ya hay uno importado de la app anterior se sigue editando ese @param {string} f */
  const kBien = f => { const L = conPrefijo(J.D, 'b/' + f); return L[L.length - 1] || 'b/' + f };
  const completo = (/** @type {any} */ b) => ['sue', 'dol', 'fat', 'art'].every(q => b[q]);
  const acepto = () => !!yo().acepta;
  const molestias = (/** @type {boolean} */ todas) => conPrefijo(J.D, 'm/').map(k => /** @type {{clave:string,zona:string,int:any,desde:string,hasta:any,nota:any,quitada:any}} */ ({ clave: k, ...J.D[k].v })).filter(m => m.zona && m.desde && !m.quitada && (todas || !m.hasta)).sort((a, b) => (b.desde || '').localeCompare(a.desde || ''));

  /* ---------- CALENDARIO Y RECORDATORIOS ---------- */
  const kCancha = (/** @type {any} */ a) => `k/${a.fecha}/${a.id}`;
  const registroDe = (/** @type {any} */ a) => J.dato(kCancha(a));
  const actividades = () => J.paquete.actividades.filter(x => !x.asig);
  /** lo que hay cada día de un rango @param {string} a @param {string} b @returns {Object<string,{t:string,e:string,x:any}[]>} */
  function agenda(a, b) {
    /** @type {Object<string,{t:string,e:string,x:any}[]>} */ const o = {}, pon = (/** @type {string|null} */ f, /** @type {any} */ v) => { if (f && f >= a && f <= b) (o[f] ||= []).push(v) };
    const vig = actual(); J.paquete.asignaciones.forEach(q => previstas(q).forEach(p => { if (q === vig || p.fin) pon(p.fecha, { t: 'gimnasio', e: estado(p), x: p }) }));
    actividades().forEach(x => pon(x.fecha, { t: x.tipo, e: x.tipo === 'cancha' || x.tipo === 'partido' ? (registroDe(x).rpe != null ? 'ok' : x.fecha < J.hoy() ? 'miss' : 'todo') : x.asistencia === 'presente' ? 'ok' : 'todo', x }));
    registros().filter(r => r.tipo !== 'gimnasio' && !r.act).forEach(r => pon(r.fecha, { t: r.tipo, e: 'ok', x: { suelto: r } })); return o;
  }
  /** lo que falta cargar. Cada tipo se apaga desde Perfil */
  function recordatorios() {
    const o = [], y = yo(), hoy = J.hoy(), t = queToca();
    if (y.r_ses !== false && t.q === 'todo' && t.r) o.push({ q: 'hoy', t: 'Hoy tenés sesión', s: sesionDe(t.r).titulo, r: t.r });
    if (y.r_bien !== false && acepto() && !completo(J.dato(kBien(hoy)))) o.push({ q: 'bien', t: 'Falta tu bienestar de hoy', s: 'Lleva menos de un minuto' });
    if (y.r_ses !== false && t.q === 'act' && t.r && datoSes(t.r).ini && !enCurso(t.r)) o.push({ q: 'ses', t: 'Quedó una sesión sin finalizar', s: 'Terminala para que cuente', r: t.r });
    if (y.r_ses !== false && funcion('cancha')) actividades().filter(x => (x.tipo === 'cancha' || x.tipo === 'partido') && x.fecha <= hoy && diasEntre(x.fecha, hoy) <= 2 && registroDe(x).rpe == null && x.asistencia !== 'ausente' && x.asistencia !== 'justificado').forEach(x => o.push({ q: 'cancha', t: `Falta el esfuerzo ${x.tipo === 'partido' ? 'del partido' : 'de cancha'}`, s: x.fecha === hoy ? 'De hoy' : x.fecha === masDias(hoy, -1) ? 'De ayer' : 'De anteayer', x }));
    return o;
  }
  return { funcion, asignacion, actual, yo, kSes, datoSes, terminada, series, dias, semana, semanaVisible, avanzarSemana, ponerSemana, biblioteca, ficha, sesionDe, itemsDe, cuenta, nota, fecha, estado, vale, previstas, activa, minutosReales, enPausa, queToca, registros, todasPrevistas, cumplido, fechaDeSes, historias, anterior, basicos, maximo, serieMax, historiaMax, bienestar, kBien, completo, acepto, molestias, kCancha, registroDe, actividades, agenda, recordatorios };
}
