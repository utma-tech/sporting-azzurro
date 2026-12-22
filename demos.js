/* DEMOSTRACIONES ANIMADAS DE EJERCICIOS
   Relaciona cada ejercicio del programa (id de data.js) con su equivalente verificado en
   https://github.com/hasaneyldrm/exercises-dataset (id del dataset).

   LICENCIA: los GIF son © Gym visual (https://gymvisual.com/). El dataset aclara que clonarlo no da
   licencia sobre los GIF, y los términos de Gym visual solo permiten usar en una app los que se compran
   (licencia N-CRFL). Por eso NO están incluidos en este proyecto.

   PARA ACTIVAR UNA DEMOSTRACIÓN con licencia propia:
     1) guardar el archivo como demos/<id del dataset>.gif   (ej.: demos/0043.gif)
     2) agregar ese id a DEMOS_HABILITADAS                   (ej.: ['0043'])
   El botón "Ver ejercicio" aparece solo en los ejercicios habilitados: nunca hay enlaces rotos. */

const DEMOS_HABILITADAS = [];
const DEMOS_CREDITO = '© Gym visual — https://gymvisual.com/';

const DEMOS = {
  // Lunes
  sq: '0043',      // barbell full squat
  bp: '0025',      // barbell bench press
  row: '0327',     // dumbbell incline row (pecho apoyado en banco inclinado)
  rdl: '0085',     // barbell romanian deadlift
  lat1: '0334',    // dumbbell lateral raise
  curl1: '0294',   // dumbbell biceps curl
  tri1: '0201',    // cable pushdown
  wheel: '0857',   // wheel rollerout (desde rodillas)
  calf1: '0605',   // lever standing calf raise
  // Miércoles
  hex: '0032',     // barbell deadlift
  pu: '0652',      // pull-up (la versión con banda es 0970)
  bulg: '0410',    // dumbbell single leg split squat (pie de atrás en banco)
  incdb: '0314',   // dumbbell incline bench press
  ham: '0313',     // dumbbell hammer curl
  tri2: '0194',    // cable overhead triceps extension (rope)
  nord: '0696',    // self assisted inverse leg curl (on floor): frena y empuja con las manos
  pall: '0979',    // band horizontal pallof press
  // Viernes
  box_sq: '0026',  // barbell bench squat (se sienta en el banco)
  pm: '1457',      // barbell standing wide military press
  jal: '0150',     // cable bar lateral pulldown
  chm: '0577',     // lever chest press
  rowc: '0861',    // cable seated row
  face: '0233',    // cable standing rear delt row (with rope), codos altos a la cara
  curl3: '0294',
  tri3: '0201',
  cop2: '1775',    // side plank hip adduction (pierna de arriba en el banco, dinámico)
  calf2: '0594',   // lever seated calf raise
  lat2: '0334'
};

/* Sin equivalente exacto en el dataset: no se asigna nada hasta tener un recurso correcto. */
const DEMOS_PENDIENTES = {
  pogo: 'No está en el dataset.',
  box: 'Solo hay una bajada de cajón a una pierna (1374).',
  cmj: 'Lo más cercano es jump squat (0514), sin manos en la cadera.',
  cop1: 'Solo está la versión dinámica (1775); acá es isométrico.',
  stepup: 'Solo hay step-up con carga y sin intención explosiva (0431).',
  pp: 'Solo hay versión con mancuernas o kettlebell (1700).',
  hipt: 'Solo hay puente en el piso (1409) o con pies en el banco (3562).',
  tib: 'No está en el dataset.',
  hop: 'No está en el dataset.',
  lat_bi: 'No está en el dataset.',
  lat_uni: 'Lo más cercano es skater hops (3361), otra ejecución.',
  slrdl: 'Existe con dos mancuernas (1757); el programa pide una sola, del lado contrario.',
  sidep: 'Solo hay plancha lateral inclinada en banco (3544).'
};
