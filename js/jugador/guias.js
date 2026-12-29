// Textos de ayuda: consejos, guía aeróbica e instalación.
import * as J from '../datos/jugador.js';
import { html, acciones } from '../ui/base.js';
import { abrirHoja, pintarHoja, cerrarHoja, aviso } from '../ui/hoja.js';
import { umbrales } from '../nucleo/alertas.js';
const aerobico = () => {
  const t = J.dato('t/aero'), celda = (/** @type {string} */ s, /** @type {string} */ k) => html`<td><input class="in1" inputmode="numeric" data-sel aria-label="Semana ${s}, ${k === 'a' ? 'frecuencia cardíaca del minuto 6' : 'frecuencia cardíaca al minuto de recuperación'}" value="${t['s' + s + k] ?? ''}" data-c="aero" data-v="${'s' + s + k}"></td>`;
  return html`<p class="mut">Bici o remo, al final de la sesión. Es mantenimiento y recuperación; la resistencia fuerte se trabaja en cancha.</p>
  <h3>Cómo hacerlo</h3><p><b>Intensidad:</b> RPE 4–5 de 10. Hablás en frases completas.</p><p><b>Bici:</b> 80–90 rpm, resistencia baja. <b>Remo:</b> 18–20 paladas por minuto, tirón fluido.</p><p class="mut">No lo hagas más intenso: te quita calidad para el entrenamiento siguiente.</p>
  <h3>Test submáximo en bici (primera y última semana)</h3><ol class="pasos"><li>5 min de entrada suave.</li><li>6 min a <b>potencia fija</b>, la misma las dos veces (por ejemplo, 100 W).</li><li>Anotá la <b>frecuencia cardíaca</b> del minuto 5 al 6.</li><li>Pará y anotá la frecuencia a los 60 s de recuperación.</li></ol><p class="mut">Si la segunda vez la frecuencia es menor a la misma potencia y baja más rápido, es una señal de mejor capacidad aeróbica. Hacelo en el mismo horario y la misma bici, sin café ni entrenamiento intenso el día previo.</p>
  <h3>Registro del test</h3><table><tr><th scope="col"></th><th scope="col">FC min 6</th><th scope="col">FC +1 min</th></tr><tr><th scope="row">Semana 1</th>${celda('1', 'a')}${celda('1', 'b')}</tr><tr><th scope="row">Semana 8</th>${celda('8', 'a')}${celda('8', 'b')}</tr></table>`;
};
const consejos = () => {
  const u = umbrales(J.paquete.club && J.paquete.club.umbrales);
  return html`<p>Si la técnica se rompe, bajá el peso. En los saltos buscamos velocidad y altura, no cansancio. Si algo duele de forma punzante o en una articulación, cortá ese ejercicio y avisá.</p>
  <h3>Saltos</h3><p>Aterrizá silencioso, con las rodillas apuntando al segundo dedo del pie. Si no podés sostener el aterrizaje 2 segundos, el salto es demasiado alto. Bajá del cajón siempre caminando.</p>
  <h3>RIR: ¿cuántas te sobran?</h3><p>RIR 3 = podrías hacer 3 más. RIR 1 = una más y listo. En los básicos no se llega al fallo.</p>
  <h3>Semáforo del día</h3><p>Sale de tu registro de bienestar. Orienta la charla con el preparador físico; no es un diagnóstico.</p><div class="sem"><span><i class="c1"></i><span><b>Verde:</b> todo dentro de los límites.</span></span><span><i class="c3"></i><span><b>Amarillo:</b> sueño ${u.sue} o menos, ${u.dol === u.fat ? `o dolor o fatiga ${u.dol} o más` : `dolor ${u.dol} o más, o fatiga ${u.fat} o más`}. Hacé una serie menos por ejercicio y dejá los saltos al cajón.</span></span><span><i class="c5"></i><span><b>Rojo:</b> molestia articular ${u.art} o más, o ${u.seguidas} registros seguidos en amarillo. Hablá con el preparador físico antes de entrenar.</span></span></div>
  <h3>Dormir y comer</h3><p><b>Dormir:</b> 7 a 9 horas es la referencia, con horarios parecidos. Si te levantás cansado casi siempre, necesitás más.</p><p><b>Proteína:</b> repartida en 3 o 4 comidas; para ganar masa suele apuntarse a 1,6–2,2 g por kg de peso por día.</p><p><b>Antes de entrenar:</b> hidratos y proteína 2 o 3 horas antes. <b>Después:</b> una comida completa. <b>Agua:</b> tomá durante la sesión.</p><p class="mut">Si tenés una condición de salud, seguí lo que te indique tu médico o nutricionista.</p>
  <h3>Gimnasio y cancha</h3><p>Los días de cancha no se hace fuerza pesada de piernas. Si en cancha vas a hacer velocidad máxima, llegá descansado del día anterior.</p>`;
};
export const instalada = () => matchMedia('(display-mode:standalone)').matches || /** @type {any} */ (navigator).standalone === true;
/** @type {any} */ let invitacion = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invitacion = e });
const esIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const instalar = () => { const i = html`<h3>iPhone</h3><ol class="pasos"><li>Abrí esta página en Safari.</li><li>Tocá el botón Compartir (el cuadrado con la flecha hacia arriba).</li><li>Elegí «Agregar a inicio» y confirmá.</li></ol>`, a = html`<h3>Android</h3>${invitacion ? html`<button class="btn" data-a="instalarYa">Instalar ahora</button>` : html`<ol class="pasos"><li>Abrí esta página en Chrome.</li><li>Tocá el menú de los tres puntos.</li><li>Elegí «Instalar app» o «Agregar a la pantalla principal».</li></ol>`}`; return html`<p class="mut">Queda como una app más: abre a pantalla completa y funciona sin señal en el gimnasio.</p>${esIphone() ? [i, a] : [a, i]}` };
acciones({
  consejos: () => abrirHoja('Calidad antes que carga', consejos()), aerobico: () => abrirHoja('Aeróbico en el gimnasio', aerobico()), instalar: () => abrirHoja('Instalar la app', instalar()), instalarYa: async () => { if (!invitacion) return; const i = invitacion; invitacion = null; i.prompt(); const r = await i.userChoice; if (r && r.outcome === 'accepted') { cerrarHoja(); aviso('La app se está instalando') } else pintarHoja(instalar()) /* el permiso sirve una sola vez: quedan los pasos a mano */ },
  aero: (k, el) => { const v = el.value.trim(), ok = v === '' || (/^\d+$/.test(v) && +v >= 30 && +v <= 230); el.classList.toggle('bad', !ok); el.setAttribute('aria-invalid', String(!ok)); if (ok) J.guardar('t/aero', { [k]: v || null }) }
});
