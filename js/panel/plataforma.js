// Administración de la plataforma: clubes, plan, estado y tope de jugadores. No muestra datos deportivos de ningún club.
import * as C from '../datos/cuenta.js';
import { html, $, acciones } from '../ui/base.js';
import { ic } from '../ui/iconos.js';
import { abrirHoja, confirmar } from '../ui/hoja.js';
import { campo, cargando, falla, vacio } from '../ui/piezas.js';
import { escudo } from '../ui/tema.js';
import { fechaAr, fechaDe, num, plural } from '../nucleo/util.js';
import { usar } from './nav.js';
import { guardar, error, falta, valores } from './guardar.js';
import { hojaInvitacion } from './club.js';
import * as I from './identidad.js';
const PLAN = { prueba: 'Prueba', inicial: 'Inicial', club: 'Club', a_medida: 'A medida' };
const traer = () => usar('clubes', () => C.llamar('clubes_ver'));
const crear = () => html`<button class="btn sm" data-a="nuevoClub">${ic('plus', 18)}Crear club</button>`;
export function vistaPlataforma() {
  const e = traer(), L = e.v || []; return { t: 'Clubes', s: e.est === 'ok' ? plural(L.length, 'club', 'clubes') : '', acc: crear(), v: e.est === 'va' ? cargando(3) : e.est === 'mal' ? falla('No se pudo traer la lista', html`<span>${e.error}</span><button class="btn sm" data-a="reintentarPedido" data-v="clubes">Reintentar</button>`) : L.length ? html`<section class="card rows">${L.map((/** @type {any} */ c) => html`<button class="row" data-a="verClub" data-v="${c.id}">${escudo(c, 40)}<span class="g"><b>${c.nombre}</b><small>${c.slug} · plan ${(PLAN[/** @type {'club'} */ (c.plan)] || c.plan).toLowerCase()} · ${c.jugadores} de ${c.tope} jugadores</small>${c.admins ? '' : html`<small>Todavía no tiene administrador</small>`}</span>${c.estado === 'suspendido' ? html`<span class="tag r">Suspendido</span>` : html`<span class="tag ok">Activo</span>`}${ic('right', 18)}</button>`)}</section><p class="mut">Desde acá no se ven los datos deportivos de los clubes.</p>` : vacio('edificio', 'Todavía no hay clubes', 'Creá el primero con su nombre, sus colores y quién lo va a administrar.', crear()) };
}
const slug = (/** @type {string} */ t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const tambienPf = (/** @type {boolean} */ si) => html`<label class="marca"><input type="checkbox" id="kpf" ${si ? html`checked` : ''}><span>También es el preparador físico<small>Para un club donde una sola persona hace las dos cosas. Después no se lo puede dar a sí mismo</small></span></label>`;
const comoQue = (/** @type {boolean} */ pf) => 'administrador del club' + (pf ? ' y preparador físico' : '');
let paso = 1, W = /** @type {any} */ ({});
function guia() {
  const cab = html`<p class="mut">Paso ${paso} de 3</p>`;
  abrirHoja('Crear club', paso === 1 ? html`<form data-s="pasoClub" novalidate>${cab}<label class="campo" for="kn"><span>Nombre del club</span><input class="in1 izq" id="kn" value="${W.nombre || ''}" maxlength="60" data-i="slugClub"></label>${campo('Código', 'ks', W.slug || '', { max: 40, ayuda: 'Identifica al club en su enlace. En minúsculas, sin espacios.' })}<div class="dos">${campo('Plan', 'kp', W.plan || 'prueba', { ops: Object.entries(PLAN) })}${campo('Tope de jugadores', 'kt', W.tope || 40, { modo: 'numeric', max: 4 })}</div>${error()}<button class="btn">Seguir</button></form>`
    : paso === 2 ? html`<form data-s="pasoClub" novalidate>${cab}<div id="idt" class="stack">${I.camposIdentidad()}</div>${error()}<button class="btn">Seguir</button><button type="button" class="btn alt" data-a="volverClub">Volver</button></form>`
      : html`<form data-s="pasoClub" novalidate>${cab}<p class="txt">El primer administrador recibe un enlace para crear su cuenta. Después, él invita al resto del cuerpo técnico.</p>${campo('Nombre del administrador', 'ka', W.admin || '', { max: 60 })}${tambienPf(!!W.pf)}${error()}<button class="btn">Crear club</button><button type="button" class="btn alt" data-a="volverClub">Volver</button></form>`);
}
acciones({
  nuevoClub: () => { paso = 1; W = {}; I.empezar(null); guia() }, volverClub: () => { if (paso === 3) Object.assign(W, { admin: $('#ka').value, pf: $('#kpf').checked }); paso--; guia() }, slugClub: (_, el) => { const s = $('#ks'); if (!W.slugPropio && s) s.value = slug(el.value) },
  pasoClub: async () => {
    if (paso === 1) { const v = valores('kn ks kp kt'), t = num(v.kt); if (v.kn.length < 2) return falta('kn', 'Escribí el nombre del club.'); if (!/^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/.test(v.ks)) return falta('ks', 'El código va en minúsculas, sin espacios ni acentos, de 3 a 40 letras.'); if (t === null || t < 1 || t > 2000 || t % 1) return falta('kt', 'El tope va de 1 a 2000.'); if ((traer().v || []).some((/** @type {any} */ c) => c.slug === v.ks)) return falta('ks', 'Ese código ya lo usa otro club.'); Object.assign(W, { nombre: v.kn, slug: v.ks, plan: v.kp, tope: t }); I.id.nombre = v.kn; paso = 2; return guia() }
    if (paso === 2) { const v = I.avisos(); if (v.length) { const h = $('#herr'); if (h) h.textContent = v[0].t + ' Elegí uno más oscuro o usá el sugerido.'; return } paso = 3; return guia() }
    W.admin = $('#ka').value.trim(); W.pf = $('#kpf').checked; if (W.admin.length < 2) return falta('ka', 'Escribí el nombre del administrador.'); let c = ''; if (await guardar(async () => { c = (await C.llamar('club_crear', { p_datos: { slug: W.slug, nombre: W.nombre, plan: W.plan, tope: W.tope, admin: W.admin, admin_pf: W.pf, colores: { primario: I.id.primario, acento: I.id.acento }, ...(I.id.escudo ? { escudo: I.id.escudo } : {}) } })).codigo }, { recargar: false, cerrar: false, olvida: 'clubes' })) hojaInvitacion(W.admin, c, comoQue(W.pf));
  },
  verClub: id => { const c = (traer().v || []).find((/** @type {any} */ x) => x.id === id); if (!c) return; const sus = c.estado === 'suspendido'; abrirHoja(c.nombre, html`<form data-s="guardarPlan" data-v="${id}" novalidate><div class="det">${[['Código', c.slug], ['Creado', fechaAr(fechaDe(new Date(c.creado)))], ['Jugadores activos', c.jugadores], ['Administradores', c.admins]].map(([t, v]) => html`<div><span>${t}</span><b>${v}</b></div>`)}</div><div class="dos">${campo('Plan', 'kp', c.plan, { ops: c.plan in PLAN ? Object.entries(PLAN) : [[c.plan, c.plan], ...Object.entries(PLAN)] })}${campo('Tope de jugadores', 'kt', c.tope, { modo: 'numeric', max: 4 })}</div>${error()}<button class="btn">Guardar</button>${c.admins ? '' : html`<button type="button" class="btn alt" data-a="invitarAdmin" data-v="${id}">Invitar al primer administrador</button>`}<button type="button" class="btn alt ${sus ? '' : 'bad'}" data-a="suspenderClub" data-v="${id}">${sus ? 'Reactivar club' : 'Suspender club'}</button></form>`) },
  guardarPlan: id => { const v = valores('kp kt'), t = num(v.kt); if (t === null || t < 1 || t > 2000 || t % 1) return falta('kt', 'El tope va de 1 a 2000.'); return guardar(() => C.llamar('club_estado', { p_club: id, p_datos: { plan: v.kp, tope: t } }), { ok: 'Plan guardado', recargar: false, olvida: 'clubes' }) },
  suspenderClub: async id => { const c = (traer().v || []).find((/** @type {any} */ x) => x.id === id), s = c.estado !== 'suspendido'; if (s && !await confirmar('Suspender club', `Los usuarios de ${c.nombre} van a ver un aviso y no van a poder entrar. No se borra ningún dato y se puede reactivar.`, 'Suspender')) return; await guardar(() => C.llamar('club_estado', { p_club: id, p_datos: { estado: s ? 'suspendido' : 'activo' } }), { ok: s ? 'Club suspendido' : 'Club reactivado', recargar: false, olvida: 'clubes' }) },
  invitarAdmin: id => abrirHoja('Primer administrador', html`<form data-s="guardarAdmin" data-v="${id}" novalidate>${campo('Nombre', 'ka', '', { max: 60 })}${tambienPf(false)}${error()}<button class="btn">Crear invitación</button></form>`),
  guardarAdmin: async id => { const n = $('#ka').value.trim(), pf = $('#kpf').checked; if (n.length < 2) return falta('ka', 'Escribí el nombre.'); let c = ''; if (await guardar(async () => { c = (await C.llamar('club_primer_admin', { p_club: id, p_nombre: n, p_pf: pf })).codigo }, { recargar: false, cerrar: false })) hojaInvitacion(n, c, comoQue(pf)) }
});

