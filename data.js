/* SPORTING AZZURRO — ATHLETIC PERFORMANCE · OFF-SEASON 2026/27
   Motor del programa: genera las 24 sesiones de gimnasio y calcula volumen, contactos y duración. */

const MUSC = {
  quad: 'Cuádriceps', isq: 'Isquiotibiales', glu: 'Glúteos', add: 'Aductores',
  gem: 'Gastrocnemio', sol: 'Sóleo', pec: 'Pecho', esp: 'Espalda', hom: 'Hombros',
  bic: 'Bíceps', tri: 'Tríceps', core: 'Core'
};

const WK = [
  { n: 1, pct: '60–65',   f: .60, rir: '3–4', phase: 1, name: 'Adaptación' },
  { n: 2, pct: '65–70',   f: .70, rir: '3–4', phase: 1, name: 'Adaptación' },
  { n: 3, pct: '70–75',   f: .85, rir: '2–3', phase: 2, name: 'Estructural' },
  { n: 4, pct: '75–80',   f: .90, rir: '2–3', phase: 2, name: 'Estructural' },
  { n: 5, pct: '80–82,5', f: .95, rir: '2–3', phase: 3, name: 'Fuerza y potencia' },
  { n: 6, pct: '82,5–85', f: 1.0, rir: '2–3', phase: 3, name: 'Fuerza y potencia' },
  { n: 7, pct: '80–85',   f: .85, rir: '2–3', phase: 3, name: 'Fuerza y potencia' },
  { n: 8, pct: '60–70',   f: .55, rir: '4+',  phase: 4, name: 'Descarga y test' }
];
const PHASES = {
  1: 'Fase 1 · Adaptación anatómica',
  2: 'Fase 2 · Desarrollo estructural',
  3: 'Fase 3 · Fuerza máxima y potencia',
  4: 'Fase 4 · Descarga y evaluación'
};

// series por semana: progresión explícita con pico de volumen en la semana 6 (100 %), descarga en la 8
const SETS = {
  main4: [2, 3, 3, 4, 4, 5, 4, 2],   // sentadilla, press de banca
  main3: [2, 3, 3, 3, 3, 4, 3, 2],   // peso muerto, box squat
  sec3:  [2, 2, 2, 2, 3, 3, 2, 2],   // multiarticulares de hipertrofia
  acc2:  [1, 1, 2, 2, 2, 2, 2, 1]    // accesorios y aislados
};
const S = (base, w, min = 2) => SETS[base === 4 ? 'main4' : base === 3 ? (min === 3 ? 'main3' : 'sec3') : 'acc2'][w - 1];
const REPS5 = [6, 6, 5, 5, 4, 4, 4, 4];     // básicos: reps por semana (coherentes con el RIR objetivo)
const REPS_DL = [5, 5, 5, 4, 3, 3, 3, 3];

// ítem: n nombre, s series, r reps, rest seg, w seg de trabajo por serie (para duración),
// d músculos directos, i indirectos, p pliometría {c contactos/serie, k bi|uni, i low|med|high}
function it(o) { return Object.assign({ u: 'kg', rest: 90, w: 40, d: [], i: [] }, o); }

/* ---------- ENTRADA EN CALOR (por día) ---------- */
const WARM = {
  1: [
    ['Bicicleta suave', '3 min', 'Pulsaciones que suban, pero que puedas hablar.'],
    ['Cadera 90/90', '6 por lado', 'Sentado, pasar las rodillas de un lado al otro con la espalda erguida.'],
    ['Movilidad de tobillo en pared', '8 por lado', 'Rodilla hacia la pared sin despegar el talón.'],
    ['Rotaciones torácicas en cuadrupedia', '8 por lado', 'Mano en la nuca, abrir el codo hacia el techo.'],
    ['Rotación externa con banda (manguito rotador)', '2 × 12 por lado', 'Codo pegado al cuerpo a 90°, abrir el antebrazo hacia afuera sin mover el hombro. Banda liviana, lento y controlado.'],
    ['Puente de glúteos', '2 × 10', 'Pausa de 1 s arriba, sin arquear la lumbar.']
  ],
  2: [
    ['Bicicleta suave', '3 min', 'Pulsaciones que suban, pero que puedas hablar.'],
    ['Aductores en media rodilla con balanceo', '10 por lado', 'Una rodilla en la colchoneta y la otra pierna estirada al costado con el pie apoyado. Llevar la cadera atrás y adelante, espalda recta, sin rebotar.'],
    ['Estocada con rotación (flexores de cadera)', '5 por lado', 'Glúteo apretado de la pierna de atrás, rotar el tronco.'],
    ['Caminata lateral con minibanda', '2 × 10 pasos', 'Rodillas hacia afuera, pasos cortos y controlados.'],
    ['Rotación externa con banda (manguito rotador)', '2 × 12 por lado', 'Codo pegado al cuerpo a 90°, abrir el antebrazo hacia afuera sin mover el hombro. Banda liviana, lento y controlado.'],
    ['Puente de glúteos', '2 × 10', 'Pausa de 1 s arriba, sin arquear la lumbar.']
  ],
  3: [
    ['Bicicleta suave', '3 min', 'Pulsaciones que suban, pero que puedas hablar.'],
    ['Movilidad de tobillo en pared', '8 por lado', 'Rodilla hacia la pared sin despegar el talón.'],
    ['Cadera 90/90', '6 por lado', 'Sentado, pasar las rodillas de un lado al otro.'],
    ['Sentadilla profunda sin carga', '8 reps', 'Pausa abajo, talones apoyados, rodillas siguiendo la línea del pie.'],
    ['Rotaciones torácicas en cuadrupedia', '8 por lado', 'Mano en la nuca, abrir el codo hacia el techo.']
  ]
};

/* ---------- SESIONES ---------- */
// Programa único para el plantel (principiantes e intermedios): sin contraste, cargas guiadas por RIR.
function build(day, w) {
  const k = WK[w - 1];
  const blocks = [];
  const reps5 = REPS5[w - 1];

  if (day === 1) {
    /* LUNES — fuerza y potencia bilateral */
    const pl = [];
    pl.push(it({ id: 'pogo', n: 'Pogo jumps', s: 2, r: w === 8 ? '8' : '10', rest: 60, w: 12, u: 'rep', d: ['gem', 'sol'], p: { c: w === 8 ? 8 : 10, k: 'bi', i: 'low' }, note: 'Contacto corto y rígido, tobillo duro, mirada al frente.' }));
    if (w <= 4) pl.push(it({ id: 'box', n: 'Salto al cajón (30–40 cm)', s: w <= 2 ? 2 : 3, r: '3', rest: 90, w: 10, u: 'rep', d: ['quad', 'glu'], p: { c: 3, k: 'bi', i: 'high' }, note: 'Bajar caminando (no saltar hacia abajo). Aterrizar silencioso y estable. Cada repetición se resetea.' }));
    if (w >= 5) pl.push(it({ id: 'cmj', n: 'Salto vertical CMJ', s: w === 8 ? 2 : 3, r: '3', rest: 90, w: 10, u: 'rep', d: ['quad', 'glu'], p: { c: 3, k: 'bi', i: 'med' }, note: w === 8 ? 'Bajo volumen, máxima intención. Solo para mantener la potencia.' : 'Reemplaza al cajón: salto máximo, manos en la cadera, aterrizaje estable. Pausa completa entre saltos.' }));
    blocks.push({ t: 'Bloque 1', tag: 'Potencia · en fresco', items: pl });

    const st = [];
    st.push(it({ id: 'sq', n: 'Sentadilla libre', s: S(4, w, 3), r: String(reps5), rest: 210, w: 45, lift: 'sq', pct: k.pct, rir: k.rir, d: ['quad', 'glu'], i: ['isq', 'esp', 'core'], note: 'Bajar controlado (2 s), subir rápido. Si la técnica todavía no es estable, hacerla goblet o al cajón.' }));
    st.push(it({ id: 'bp', n: 'Press de banca', s: S(4, w, 3), r: String(reps5), rest: 150, w: 40, lift: 'bp', pct: k.pct, rir: k.rir, ss: 'A', d: ['pec', 'tri'], i: ['hom'], note: 'Pausa breve en el pecho, subir explosivo.' }));
    st.push(it({ id: 'row', n: 'Remo con pecho apoyado', s: S(3, w, 2), r: '8–10', rest: 150, w: 40, ss: 'A', d: ['esp'], i: ['bic', 'hom'], note: 'Superserie con el press: no compiten. Escápulas atrás, sin tirar con la lumbar.' }));
    blocks.push({ t: 'Bloque 2', tag: 'Fuerza máxima', items: st });

    const hp = [];
    hp.push(it({ id: 'rdl', n: 'Peso muerto rumano', s: S(3, w, 2), r: '8', rest: 120, w: 40, ss: 'B', d: ['isq', 'glu'], i: ['esp', 'core'], note: 'Cadera atrás, barra pegada, isquios en tensión. Bajar hasta donde no se redondee la espalda.' }));
    hp.push(it({ id: 'lat1', n: 'Elevaciones laterales', s: S(2, w, 2), r: '15', rest: 120, w: 35, ss: 'B', d: ['hom'], note: 'Codos apenas flexionados, sin balanceo.' }));
    hp.push(it({ id: 'curl1', n: 'Curl de bíceps', s: S(2, w, 2), r: '12', rest: 75, w: 35, ss: 'C', d: ['bic'], note: 'Superserie con tríceps.' }));
    hp.push(it({ id: 'tri1', n: 'Tríceps en polea', s: S(2, w, 2), r: '12', rest: 75, w: 35, ss: 'C', d: ['tri'] }));
    blocks.push({ t: 'Bloque 3', tag: 'Hipertrofia', items: hp });

    const co = [];
    co.push(it({ id: 'cop1', n: 'Copenhagen plank', s: w === 8 ? 1 : 2, r: w <= 2 ? '15 s' : '20 s', u: 's', rest: 60, w: 50, ss: 'D', d: ['add'], i: ['core'], note: 'Pierna de arriba en el banco. Si cuesta, versión corta con la rodilla apoyada.', per: 'lado' }));
    co.push(it({ id: 'wheel', n: 'Rueda abdominal (desde rodillas)', s: S(2, w), u: 'rep', r: '8–10', rest: 60, w: 30, ss: 'D', d: ['core'], note: 'Pelvis en retroversión; si se hunde la lumbar, acortar el recorrido.' }));
    co.push(it({ id: 'calf1', n: 'Gemelos de pie', s: w === 8 ? 2 : 3, r: '12', rest: 60, w: 40, d: ['gem'], i: ['sol'], note: 'Tempo 2-1-2: bajar lento, pausa abajo, subir completo.' }));
    blocks.push({ t: 'Bloque 4', tag: 'Core y prevención', items: co });
  }

  if (day === 2) {
    /* MIÉRCOLES — fuerza y potencia unilateral */
    const pl = [];
    pl.push(it({ id: 'stepup', n: 'Step-up explosivo', s: 2, r: '4', u: 'rep', rest: 75, w: 25, per: 'pierna', d: ['quad', 'glu'], p: { c: 8, k: 'uni', i: 'med' }, note: w <= 2 ? 'Primeras 2 semanas: sin salto, subida rápida y bajada controlada.' : 'Empujar fuerte con la pierna de arriba; aterrizar suave en el cajón.' }));
    pl.push(it({ id: 'pp', n: 'Push press', s: S(3, w, 2), r: '4', rest: 120, w: 20, lift: 'pm', pct: 'Moderado: ≈ 55–70 % del 1RM de press militar', d: ['hom', 'tri'], i: ['quad', 'core'], note: 'Potencia, no fuerza: carga que se mueva rápido. Empuje de piernas + extensión completa.' }));
    blocks.push({ t: 'Bloque 1', tag: 'Potencia · en fresco', items: pl });

    const st = [];
    st.push(it({ id: 'hex', n: 'Peso muerto convencional con barra', s: S(3, w, 3), r: String(REPS_DL[w - 1]), rest: 210, w: 40, lift: 'hex', pct: k.pct, rir: k.rir, d: ['glu', 'isq', 'esp'], i: ['quad', 'core'], note: 'Barra pegada a las piernas, espalda neutra, tensión antes de despegar y empujar el piso. Cada repetición arranca desde el piso. Si no llegás con la espalda neutra, apoyá la barra sobre discos o un step.' }));
    st.push(it({ id: 'pu', n: 'Dominadas (asistidas con banda si no llegás a 5)', s: S(3, w, 2), u: 'bw', r: '5–8', rest: 150, w: 35, d: ['esp'], i: ['bic', 'hom'], note: 'Recorrido completo, sin balanceo. Cuando hagas 8 limpias, sacá la banda.' }));
    blocks.push({ t: 'Bloque 2', tag: 'Fuerza máxima', items: st });

    const hp = [];
    hp.push(it({ id: 'bulg', n: 'Sentadilla búlgara', s: S(3, w, 2), r: '8', per: 'pierna', rest: 120, w: 70, d: ['quad', 'glu'], i: ['isq', 'core'], note: 'Torso levemente inclinado para más glúteo; rodilla estable.' }));
    hp.push(it({ id: 'hipt', n: 'Hip thrust', s: S(3, w, 2), r: '8', rest: 90, w: 40, ss: 'E', d: ['glu'], i: ['isq'], note: 'Pausa de 1 s arriba, mentón al pecho, costillas abajo.' }));
    hp.push(it({ id: 'incdb', n: 'Press inclinado con mancuernas', s: S(3, w, 2), r: '10', rest: 90, w: 40, ss: 'E', d: ['pec', 'hom'], i: ['tri'], note: 'Banco a 30°.' }));
    hp.push(it({ id: 'ham', n: 'Curl martillo', s: S(2, w, 2), r: '12', rest: 75, w: 35, ss: 'F', d: ['bic'] }));
    hp.push(it({ id: 'tri2', n: 'Tríceps sobre cabeza en polea', s: S(2, w, 2), r: '12', rest: 75, w: 35, ss: 'F', d: ['tri'] }));
    blocks.push({ t: 'Bloque 3', tag: 'Hipertrofia', items: hp });

    const NS = [1, 2, 2, 3, 3, 3, 2, 1][w - 1];
    const co = [];
    co.push(it({ id: 'nord', n: 'Curl nórdico asistido', s: NS, r: w <= 2 ? '4' : '5', u: 'rep', rest: 90, w: 35, d: ['isq'], note: 'Progresión lenta: es un ejercicio de alto daño muscular, por eso se arranca con 1–2 series. Frenar la caída con las manos y empujar para volver.' }));
    co.push(it({ id: 'tib', n: 'Elevaciones de tibial anterior', s: S(2, w), u: 'rep', r: '15', rest: 45, w: 30, ss: 'G', d: [], note: 'Espalda contra la pared, punta de pie hacia arriba.' }));
    co.push(it({ id: 'pall', n: 'Pallof press', s: S(2, w), u: 'rep', r: '10', per: 'lado', rest: 45, w: 30, ss: 'G', d: ['core'], note: 'Anti-rotación: que el tronco no se mueva.' }));
    blocks.push({ t: 'Bloque 4', tag: 'Core y prevención', items: co });
  }

  if (day === 3) {
    /* VIERNES — fuerza reactiva e hipertrofia */
    const pl = [];
    pl.push(it({ id: 'hop', n: 'Saltos reactivos entre dos steps bajos', s: w === 8 ? 1 : 2, r: w <= 2 ? '6' : '8', u: 'rep', rest: 75, w: 14, d: ['gem', 'sol'], p: { c: w <= 2 ? 6 : 8, k: 'bi', i: 'med' }, note: 'Contacto mínimo con el piso, altura moderada. Si pierde rigidez, cortar la serie.' }));
    if (w <= 2) pl.push(it({ id: 'lat_bi', n: 'Saltos laterales bilaterales (sobre línea)', s: 2, r: '6', u: 'rep', rest: 75, w: 12, d: ['gem', 'sol', 'add'], p: { c: 6, k: 'bi', i: 'low' }, note: 'Preparación para el salto unipodal.' }));
    else pl.push(it({ id: 'lat_uni', n: 'Saltos laterales unipodales', s: w === 8 ? 1 : 2, r: '5', per: 'pierna', u: 'rep', rest: 75, w: 25, d: ['gem', 'sol', 'add', 'glu'], p: { c: 10, k: 'uni', i: 'med' }, note: 'Aterrizar y sostener 2 s. Rodilla alineada, no hacia adentro.' }));
    blocks.push({ t: 'Bloque 1', tag: 'Fuerza reactiva', items: pl });

    const st = [];
    st.push(it({ id: 'box_sq', n: 'Box squat', s: S(3, w, 3), r: String(reps5), rest: 180, w: 45, lift: 'sq', pct: 'Lunes −10 %', rir: k.rir, d: ['quad', 'glu'], i: ['isq', 'core'], note: 'Día de calidad, no de máximos: cargas ~10 % menores que el lunes. Sentarse controlado, sin relajar.' }));
    st.push(it({ id: 'pm', n: 'Press militar', s: S(3, w, 2), r: '5', rest: 120, w: 40, lift: 'pm', pct: k.pct, rir: k.rir, ss: 'H', d: ['hom', 'tri'], i: ['pec', 'core'], note: 'Glúteo apretado, sin arquear la lumbar.' }));
    st.push(it({ id: 'jal', n: 'Jalón al pecho', s: S(3, w, 2), r: '10', rest: 120, w: 40, ss: 'H', d: ['esp'], i: ['bic'], note: 'Superserie con el press militar.' }));
    blocks.push({ t: 'Bloque 2', tag: 'Fuerza', items: st });

    const hp = [];
    hp.push(it({ id: 'slrdl', n: 'Peso muerto unilateral', s: S(2, w, 2), r: '8', per: 'pierna', rest: 90, w: 60, ss: 'I', d: ['isq', 'glu'], i: ['core'], note: 'Cadera cuadrada al piso. Mancuerna del lado contrario.' }));
    hp.push(it({ id: 'chm', n: 'Press de pecho en máquina', s: S(2, w, 2), r: '10', rest: 90, w: 40, ss: 'I', d: ['pec'], i: ['tri', 'hom'] }));
    hp.push(it({ id: 'rowc', n: 'Remo en polea sentado', s: S(2, w, 2), r: '12', rest: 75, w: 40, ss: 'J', d: ['esp'], i: ['bic'], note: 'Equilibra los empujes de la semana.' }));
    hp.push(it({ id: 'face', n: 'Face pull', s: S(2, w, 2), r: '15', rest: 75, w: 35, ss: 'J', d: ['hom', 'esp'], note: 'Hombro posterior y manguito: liviano y limpio.' }));
    hp.push(it({ id: 'curl3', n: 'Curl de bíceps', s: S(2, w, 2), r: '12', rest: 60, w: 35, ss: 'K', d: ['bic'] }));
    hp.push(it({ id: 'tri3', n: 'Tríceps en polea', s: S(2, w, 2), r: '12', rest: 60, w: 35, ss: 'K', d: ['tri'] }));
    blocks.push({ t: 'Bloque 3', tag: 'Hipertrofia', items: hp });

    const co = [];
    co.push(it({ id: 'cop2', n: 'Copenhagen dinámico (aducción)', s: w === 8 ? 1 : 2, r: w <= 2 ? '5' : '6', u: 'rep', per: 'lado', rest: 60, w: 40, ss: 'L', d: ['add'], i: ['core'], note: 'Subir y bajar la pierna de abajo con control. Si cuesta, versión corta con la rodilla en el banco.' }));
    co.push(it({ id: 'sidep', n: 'Plancha lateral', s: S(2, w), r: '30 s', u: 's', per: 'lado', rest: 60, w: 70, ss: 'L', d: ['core'], i: ['add'] }));
    co.push(it({ id: 'calf2', n: 'Gemelos sentado (sóleo)', s: w === 8 ? 2 : 3, r: '12–15', rest: 60, w: 40, ss: 'M', d: ['sol'], note: 'Tempo 2-1-2. El sóleo es clave para el Aquiles y se entrena con la rodilla flexionada.' }));
    co.push(it({ id: 'lat2', n: 'Elevaciones laterales', s: S(2, w, 2), r: '15', rest: 60, w: 35, ss: 'M', d: ['hom'] }));
    blocks.push({ t: 'Bloque 4', tag: 'Prevención y accesorios', items: co });
  }

  const cardio = {
    1: ['Bicicleta estática', 10, 'Intensidad moderada: RPE 4–5/10, podés hablar.'],
    2: ['Remo ergométrico o bicicleta', 10, 'Intensidad moderada: RPE 4–5/10, podés hablar.'],
    3: ['Bicicleta estática', 10, 'Intensidad moderada: RPE 4–5/10, podés hablar.']
  }[day];
  return { day, week: w, blocks, cardio: { n: cardio[0], min: cardio[1], note: cardio[2] } };
}

const DAYS = {
  1: { short: 'LUN', sub: 'Carga', name: 'Lunes', title: 'Fuerza y potencia bilateral' },
  2: { short: 'MIÉ', sub: 'Unilateral', name: 'Miércoles', title: 'Fuerza y potencia unilateral' },
  3: { short: 'VIE', sub: 'Reactiva', name: 'Viernes', title: 'Fuerza reactiva e hipertrofia' }
};

/* ---------- CÁLCULOS ---------- */
function allItems(sess) { return sess.blocks.flatMap(b => b.items); }

function sessionMinutes(sess) {
  let sec = 0;
  for (const b of sess.blocks) {
    const done = new Set();
    for (const x of b.items) {
      if (done.has(x)) continue;
      const grp = x.ss ? b.items.filter(y => y.ss === x.ss) : [x];
      grp.forEach(y => done.add(y));
      const mult = g => g.per ? 2 : 1;
      const s = Math.max(...grp.map(y => y.s));
      let perSet = grp.reduce((a, y) => a + y.w * mult(y), 0);
      const rest = Math.max(...grp.map(y => y.rest));
      sec += s * (perSet + rest) * (grp.length > 1 ? 1 : 1);
    }
  }
  const warm = 9 * 60, cardio = (sess.cardio.min + 1) * 60, trans = 8 * 60; // transiciones, cambio de discos, agua
  return Math.round((sec + warm + cardio + trans) / 60);
}

// series por músculo: directas e indirectas, por semana
function weeklyVolume(w) {
  const out = {};
  Object.keys(MUSC).forEach(m => out[m] = { d: 0, i: 0 });
  for (let day = 1; day <= 3; day++) {
    for (const x of allItems(build(day, w))) {
      const mult = x.per ? 2 : 1; // series por pierna cuentan una vez por serie (no duplicar)
      x.d.forEach(m => out[m].d += x.s);
      x.i.forEach(m => out[m].i += x.s);
    }
  }
  return out;
}

// contactos pliométricos: por sesión y semana, separando bilateral/unilateral e intensidad
function plioContacts(w) {
  const sess = [];
  const tot = { bi: 0, uni: 0, low: 0, med: 0, high: 0, all: 0 };
  for (let day = 1; day <= 3; day++) {
    const t = { bi: 0, uni: 0, low: 0, med: 0, high: 0, all: 0 };
    for (const x of allItems(build(day, w))) {
      if (!x.p) continue;
      const c = x.p.c * x.s;
      t[x.p.k] += c; t[x.p.i] += c; t.all += c;
    }
    sess.push(t);
    Object.keys(t).forEach(k => tot[k] += t[k]);
  }
  return { sess, tot };
}

function setCount(w) {
  return [1, 2, 3].map(d => allItems(build(d, w)).reduce((a, x) => a + x.s, 0));
}

// referencias de series para 4-5 repeticiones: % 1RM ≈ RIR (tabla de Brzycki aproximada)
const RM_TABLE = [[1, 100], [2, 95], [3, 93], [4, 90], [5, 87], [6, 85], [8, 80], [10, 75], [12, 70]];
