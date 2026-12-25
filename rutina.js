/* RUTINA EDITADA POR EL PF
   data.js tiene el programa original y no se toca. El panel guarda en la base, por semana y día, solo las sesiones
   que cambiaron: una lista de ejercicios por bloque. Lo que no está escrito (nota, % 1RM, progresión) sale de data.js.
     {id}                       igual al original
     {id, s, r, per, rest}      solo lo que cambia
     {id:'x…', n, u, s, r, …}   ejercicio nuevo
   En la app y en el panel las sesiones se piden con sesionDe(); build() sigue siendo el programa original. */
const RUTINA = (() => {
  const orig = {}, original = (day, w) => orig[day + '-' + w] ||= build(day, w); // solo lectura: siempre se copia antes de cambiar
  const LIM = { s: [1, 8], rest: [0, 600] }, SEM = [1, 2, 3, 4, 5, 6, 7, 8];
  const ent = (v, k) => Number.isInteger(v) && v >= LIM[k][0] && v <= LIM[k][1];
  const lista = x => Array.isArray(x) ? x : [];
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // los textos del PF van a parar al HTML de la app: se guardan sin los caracteres que lo romperían
  const limpio = t => String(t ?? '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);

  /* "8", "8-10", "20 s", "10 por pierna" → {r, per}. null si no se entiende */
  function leerReps(t) {
    const m = /^(\d{1,3})(?:\s*(?:-|–|a)\s*(\d{1,3}))?\s*(s|seg|min|m|reps?)?(?:\s*(?:por|\/)\s*(lado|pierna))?$/i.exec(String(t ?? '').trim());
    if (!m || !+m[1] || (m[2] && +m[2] <= +m[1])) return null;
    const u = (m[3] || '').toLowerCase().replace('seg', 's').replace(/^reps?$/, '');
    return { r: +m[1] + (m[2] ? '–' + +m[2] : '') + (u ? ' ' + u : ''), per: (m[4] || '').toLowerCase() };
  }
  const textoReps = x => x.r + (x.per ? ' por ' + x.per : '');
  const prom = r => { const n = r.match(/\d+/g).map(Number); return n.reduce((a, b) => a + b, 0) / n.length };
  const segundos = r => Math.max(10, Math.min(300, Math.round(prom(r) * (/min$/.test(r) ? 60 : / s$/.test(r) ? 1 : 3.5)))); // trabajo por serie, para la duración

  /* ejercicio del programa aunque esa semana o ese día no esté: toma la semana más cercana que lo tenga */
  const cat = {};
  function delPrograma(id, w) {
    const k = w + '-' + id; if (k in cat) return cat[k];
    for (const q of SEM.slice().sort((a, b) => Math.abs(a - w) - Math.abs(b - w))) for (const d of [1, 2, 3]) {
      const x = allItems(original(d, q)).find(y => y.id === id); if (x) return cat[k] = x;
    }
    return cat[k] = null;
  }
  /* fuera de su superserie: sin la letra ni la frase que nombra al compañero */
  function suelto(x) {
    const y = { ...x }; delete y.ss;
    if (y.note) { y.note = y.note.replace(/^Superserie con [^.]*\.\s*/, ''); if (!y.note) delete y.note }
    return y;
  }
  const sueltos = L => L.map((x, i) => x.ss && ![L[i - 1], L[i + 1]].some(y => y && y.ss === x.ss) ? suelto(x) : x);

  function nuevo(e) {
    const n = limpio(e.n), r = leerReps(textoReps({ r: e.r, per: e.per }));
    if (!/^x[a-z0-9]{4,12}$/.test(e.id) || n.length < 2 || !r || !ent(e.s, 's')) return null;
    const y = { id: e.id, n, s: e.s, r: r.r, rest: 90, w: segundos(r.r), u: e.u === 'kg' ? 'kg' : 'rep', d: [], i: [] };
    if (r.per) y.per = r.per;
    return y;
  }
  function item(e, base) {
    const y = base ? { ...base } : nuevo(e); if (!y) return null;
    if (ent(e.s, 's')) y.s = e.s;
    if (ent(e.rest, 'rest')) y.rest = e.rest;
    const r = base && e.r != null && leerReps(textoReps(e));
    if (r) {
      if (y.u === 's' && /\d$/.test(r.r)) r.r += ' s';
      y.w = Math.max(5, Math.min(300, Math.round(y.w * prom(r.r) / prom(y.r)))); y.r = r.r;
      if (r.per) y.per = r.per; else delete y.per;
      if (y.p) y.p = { ...y.p, c: parseInt(r.r) * (r.per ? 2 : 1) }; // contactos por serie
    }
    return y;
  }
  /* valores del programa para ese ejercicio en ese día y semana. null: lo creó el PF */
  function ref(id, day, w) {
    const x = allItems(original(day, w)).find(y => y.id === id); if (x) return x;
    const c = delPrograma(id, w); return c && suelto(c);
  }

  /* sesión completa a partir de lo guardado; sin cambios (o si vienen rotos) es la original */
  function armar(day, w, bloques) {
    const o = original(day, w); if (!Array.isArray(bloques)) return o;
    const ya = new Set();
    const bs = o.blocks.map((b, i) => ({ ...b, items: sueltos(lista(bloques[i]).map(e => {
      if (!e || typeof e.id !== 'string' || ya.has(e.id)) return null;
      const x = item(e, ref(e.id, day, w)); if (x) ya.add(e.id); return x;
    }).filter(Boolean)) }));
    return ya.size ? { ...o, blocks: bs } : o;
  }
  const entradas = s => s.blocks.reduce((o, b, i) => { // la app saca los bloques vacíos: k es la posición original
    o[b.k ?? i] = b.items.map(x => ({ id: x.id, n: x.n, u: x.u, s: x.s, r: x.r, per: x.per || '', rest: x.rest })); return o;
  }, [[], [], [], []]);
  /* deja solo lo distinto al programa. null: la sesión quedó igual a la original */
  function limpiar(day, w, bloques) {
    const out = entradas(armar(day, w, bloques)).map(b => b.map(x => {
      const q = ref(x.id, day, w); if (!q) return x;
      const e = { id: x.id };
      if (x.s !== q.s) e.s = x.s;
      if (textoReps(x) !== textoReps(q)) { e.r = x.r; e.per = x.per }
      if (x.rest !== q.rest) e.rest = x.rest;
      return e;
    }));
    return igual(out, entradas(original(day, w)).map(b => b.map(x => ({ id: x.id })))) ? null : out;
  }

  /* vuelve a poner un ejercicio donde estaba en el orden original */
  function poner(L, x, orden) {
    const p = orden.indexOf(x.id), pos = L.map(y => orden.indexOf(y.id));
    let j = pos.findIndex(q => q > p);
    if (j < 0) { j = 0; pos.forEach((q, i) => { if (q >= 0) j = i + 1 }) }
    L.splice(j, 0, x);
  }
  const ordenDe = o => o.blocks.map(b => b.items.map(x => x.id));

  /* un cambio en una sesión. undefined: ahí no hay nada que cambiar */
  function cambiar(day, w, bloques, op) {
    const orden = ordenDe(original(day, w)), antes = limpiar(day, w, bloques), bs = entradas(armar(day, w, bloques));
    const bi = bs.findIndex(b => b.some(x => x.id === op.id)), i = bi < 0 ? -1 : bs[bi].findIndex(x => x.id === op.id);
    if (op.t === 'agregar') {
      if (bi >= 0 || !bs[op.b]) return undefined;
      const x = item({ ...op.c, id: op.id }, ref(op.id, day, w)); if (!x) return undefined;
      bs[op.b].push({ id: x.id, n: x.n, u: x.u, s: x.s, r: x.r, per: x.per || '', rest: x.rest });
    } else if (op.t === 'original') {
      const b0 = orden.findIndex(b => b.includes(op.id));
      if (bi >= 0) bs[bi].splice(i, 1);
      if (b0 >= 0) poner(bs[b0], { id: op.id }, orden[b0]);
    } else {
      if (bi < 0) return undefined;
      if (op.t === 'editar') Object.assign(bs[bi][i], op.c); else bs[bi].splice(i, 1);
    }
    if (!bs.some(b => b.length)) return undefined; // una sesión no puede quedar vacía
    const n = limpiar(day, w, bs); return igual(n, antes) ? undefined : n;
  }
  const aplicar = (day, semanas, rut, op) => semanas.map(w => ({ week: w, day, blocks: cambiar(day, w, (rut || {})[w + '-' + day], op) })).filter(x => x.blocks !== undefined);

  /* para el panel: por bloque, cada ejercicio con su marca ('' | mod | nuevo | fuera) y el original (q) */
  function ver(day, w, bloques) {
    const o = original(day, w), orden = ordenDe(o), s = armar(day, w, bloques), hay = new Set(allItems(s).map(x => x.id));
    return s.blocks.map((b, i) => {
      const L = b.items.map(x => {
        const q = o.blocks[i].items.find(y => y.id === x.id);
        return { id: x.id, x, q, m: !q ? 'nuevo' : x.s !== q.s || x.rest !== q.rest || textoReps(x) !== textoReps(q) ? 'mod' : '' };
      });
      o.blocks[i].items.forEach(q => { if (!hay.has(q.id)) poner(L, { id: q.id, x: q, q, m: 'fuera' }, orden[i]) });
      return L;
    });
  }
  /* ejercicios del programa que se pueden sumar a ese día, sin nombres repetidos */
  function catalogo(day, w, bloques) {
    const hay = new Set(allItems(armar(day, w, bloques)).map(x => x.n)), out = new Map();
    for (const d of [day, 1, 2, 3]) for (const q of [w, ...SEM]) allItems(original(d, q)).forEach(x => { if (!hay.has(x.n) && !out.has(x.n)) out.set(x.n, ref(x.id, day, w)) });
    return [...out.values()].sort((a, b) => a.n.localeCompare(b.n, 'es'));
  }

  /* ---------- JUGADOR ----------
     Lo que ya marcó no desaparece: si el PF quita un ejercicio o le baja series, en esa sesión se sigue viendo lo hecho.
     La sesión terminada guarda en sess[].rut la rutina con la que se hizo. */
  function hechas(log, w, day) {
    const o = {}, p = w + '-' + day + '-';
    for (const k in log) if (k.startsWith(p) && log[k] && log[k].ok) { const [id, i] = k.slice(p.length).split('-'); if (+i < 12) o[id] = Math.max(o[id] || 0, +i + 1) }
    return o;
  }
  function sesionDe(day, w, st, rut) {
    st = st || {};
    const fin = lista(st.sess).find(s => s && s.week === w && s.day === day);
    const o = original(day, w), orden = ordenDe(o), s = armar(day, w, fin ? fin.rut : (rut || {})[w + '-' + day]);
    const h = hechas(st.log || {}, w, day), ej = st.ej || {};
    const bs = s.blocks.map((b, k) => ({ ...b, k, items: b.items.map(x => { const n = h[x.id] || 0; delete h[x.id]; return n > x.s ? { ...x, s: n } : x }) }));
    for (const id in h) {
      const b0 = orden.findIndex(b => b.includes(id)), e = ej[id];
      const x = b0 >= 0 ? suelto(allItems(o).find(y => y.id === id)) : e && item({ ...e, id }, ref(id, day, w));
      if (x && b0 >= 0) poner(bs[b0].items, { ...x, s: h[id] }, orden[b0]);
      else if (x) ((Number.isInteger(e.b) && bs[e.b]) || bs[bs.length - 1]).items.push({ ...x, s: h[id] });
    }
    return { ...s, blocks: bs.filter(b => b.items.length) };
  }
  /* al marcar una serie de un ejercicio agregado, sus datos quedan con el jugador por si después lo quitan */
  function recordar(st, day, w, id, rut) {
    if (allItems(original(day, w)).some(x => x.id === id)) return;
    const b = sesionDe(day, w, st, rut).blocks.find(q => q.items.some(x => x.id === id)); if (!b) return;
    const x = b.items.find(y => y.id === id);
    st.ej = st.ej || {}; st.ej[id] = { b: b.k, n: x.n, u: x.u, s: x.s, r: x.r, per: x.per || '', rest: x.rest };
  }

  function semanas(L) {
    const n = L.length; if (n === 1) return 'semana ' + L[0];
    if (n > 2 && L[n - 1] - L[0] === n - 1) return `semanas ${L[0]} a ${L[n - 1]}`;
    return `semanas ${L.slice(0, -1).join(', ')} y ${L[n - 1]}`;
  }
  return { LIM, leerReps, textoReps, limpio, ref, armar, entradas, limpiar, aplicar, ver, catalogo, sesionDe, recordar, semanas };
})();
