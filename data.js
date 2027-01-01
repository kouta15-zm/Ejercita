// Biblioteca y plan de "De a Poco". Datos editables.
// mode: "reps" (la voz marca el ritmo y terminás con "Listo") o "time" (cuenta regresiva en segundos).
const EJERCICIOS = {
  // Calentamiento / resistencia
  marcha:        {n:"Marcha en el lugar", cat:"Resistencia", nivel:0, eq:"Ninguno", mode:"time", t:60, emo:"🚶", cue:["Brazos sueltos, rodillas arriba.","Respirá tranquilo, sin aguantar el aire."], err:["Encorvarse","Aguantar la respiración"]},
  tijera:        {n:"Tijera sin impacto", cat:"Resistencia", nivel:1, eq:"Ninguno", mode:"time", t:40, emo:"🙆", easy:"marcha", cue:["Un pie al costado, brazos arriba.","Suave, sin saltar."], err:["Bloquear rodillas"]},
  escalon:       {n:"Subir escalón", cat:"Resistencia", nivel:1, eq:"Escalón", mode:"time", t:45, emo:"🪜", easy:"marcha", cue:["Pisá con todo el pie.","Alterná la pierna que sube."], err:["Apoyar solo la punta"]},
  swing:         {n:"Swing con kettlebell", cat:"Resistencia", nivel:2, eq:"Kettlebell 8 kg", mode:"reps", r:10, emo:"🔔", easy:"pesoMuerto", cue:["La fuerza sale de la cadera.","Espalda recta, brazos sueltos."], err:["Levantar con los brazos","Agacharse como sentadilla"]},
  // Movilidad / flexibilidad
  hombros:       {n:"Rotaciones de hombro", cat:"Flexibilidad", nivel:0, eq:"Ninguno", mode:"time", t:30, emo:"🔄", cue:["Círculos grandes y lentos."], err:["Subir los hombros a las orejas"]},
  gatoCamello:   {n:"Gato-camello", cat:"Flexibilidad", nivel:0, eq:"Colchoneta", mode:"time", t:30, emo:"🐈", cue:["Redondeá la espalda al exhalar.","Arqueá suave al inhalar."], err:["Moverse rápido"]},
  flexCadera:    {n:"Estiramiento flexores de cadera", cat:"Flexibilidad", nivel:0, eq:"Colchoneta", mode:"time", t:30, emo:"🧎", cue:["Rodilla atrás en el piso, cadera adelante.","Sin dolor, solo tensión suave."], err:["Arquear la zona lumbar"]},
  isquios:       {n:"Estiramiento isquiotibiales", cat:"Flexibilidad", nivel:0, eq:"Ninguno", mode:"time", t:30, emo:"🦵", cue:["Espalda larga, inclinate desde la cadera."], err:["Rebotar"]},
  pecho:         {n:"Apertura de pecho", cat:"Flexibilidad", nivel:0, eq:"Pared", mode:"time", t:30, emo:"🫁", cue:["Brazo en la pared, girá el cuerpo suave."], err:["Forzar el hombro"]},
  nino:          {n:"Postura del niño", cat:"Flexibilidad", nivel:0, eq:"Colchoneta", mode:"time", t:30, emo:"🧘", cue:["Soltá el peso, respirá hondo."], err:[]},
  // Fuerza
  sentSilla:     {n:"Sentadilla a silla", cat:"Fuerza", nivel:0, eq:"Silla", mode:"reps", r:10, emo:"🪑", hard:"goblet", cue:["Pecho arriba, rodillas hacia afuera.","Rozá la silla y subí empujando el piso."], err:["Rodillas hacia adentro","Despegar los talones"]},
  goblet:        {n:"Sentadilla goblet", cat:"Fuerza", nivel:1, eq:"Kettlebell 8 kg", mode:"reps", r:10, emo:"🏋️", easy:"sentSilla", cue:["Pesa pegada al pecho.","Pecho arriba, rodillas hacia afuera."], err:["Inclinarse hacia adelante"]},
  flexPared:     {n:"Flexiones en pared", cat:"Fuerza", nivel:0, eq:"Pared", mode:"reps", r:10, emo:"🧱", hard:"flexInclinada", cue:["Cuerpo en línea, como una tabla.","Codos a cuarenta y cinco grados."], err:["Cadera hacia atrás"]},
  flexInclinada: {n:"Flexiones inclinadas", cat:"Fuerza", nivel:1, eq:"Mesa o silla firme", mode:"reps", r:8, emo:"💪", easy:"flexPared", hard:"flexSuelo", cue:["Manos en la mesa, cuerpo firme."], err:["Hundir la cadera"]},
  flexSuelo:     {n:"Flexiones en el suelo", cat:"Fuerza", nivel:2, eq:"Ninguno", mode:"reps", r:6, emo:"🤸", easy:"flexInclinada", cue:["Abdomen apretado, bajá en control."], err:["Cabeza colgando"]},
  remo:          {n:"Remo con mancuerna", cat:"Fuerza", nivel:1, eq:"Mancuerna", mode:"reps", r:10, emo:"🚣", cue:["Llevá el codo hacia la cadera.","Espalda plana, mirá al piso."], err:["Girar el torso"]},
  press:         {n:"Press de hombros", cat:"Fuerza", nivel:1, eq:"Mancuerna", mode:"reps", r:10, emo:"🙌", cue:["Abdomen firme, empujá hacia arriba.","Sin arquear la espalda."], err:["Arquear la zona lumbar"]},
  pesoMuerto:    {n:"Peso muerto rumano", cat:"Fuerza", nivel:1, eq:"Kettlebell 8 kg", mode:"reps", r:10, emo:"⬇️", cue:["Cadera atrás, espalda recta.","Rodillas apenas flexionadas."], err:["Redondear la espalda"]},
  zancada:       {n:"Zancada estática", cat:"Fuerza", nivel:1, eq:"Ninguno", mode:"reps", r:8, emo:"🦿", easy:"sentSilla", cue:["Bajá recto, como un ascensor.","Rodilla de adelante sobre el tobillo."], err:["Rodilla pasa la punta del pie"]},
  // Core
  puente:        {n:"Puente de glúteos", cat:"Core", nivel:0, eq:"Colchoneta", mode:"reps", r:12, emo:"🌉", cue:["Apretá glúteos arriba, un segundo.","Costillas abajo."], err:["Arquear la espalda"]},
  deadBug:       {n:"Dead bug", cat:"Core", nivel:0, eq:"Colchoneta", mode:"reps", r:8, emo:"🪲", cue:["Espalda baja pegada al piso.","Brazo y pierna contrarios, lento."], err:["Despegar la espalda"]},
  birdDog:       {n:"Bird dog", cat:"Core", nivel:0, eq:"Colchoneta", mode:"reps", r:8, emo:"🐕", cue:["Brazo y pierna contrarios, largos.","Cadera quieta, como una mesa."], err:["Girar la cadera"]},
  planchaRod:    {n:"Plancha en rodillas", cat:"Core", nivel:0, eq:"Colchoneta", mode:"time", t:20, emo:"🧱", hard:"plancha", cue:["Codos bajo los hombros.","Abdomen firme, respirá."], err:["Hundir la cadera"]},
  plancha:       {n:"Plancha", cat:"Core", nivel:1, eq:"Colchoneta", mode:"time", t:25, emo:"📏", easy:"planchaRod", cue:["Cuerpo en línea recta.","Respirá, no aguantes el aire."], err:["Cadera muy alta"]},
  planchaLat:    {n:"Plancha lateral", cat:"Core", nivel:1, eq:"Colchoneta", mode:"time", t:20, emo:"📐", easy:"planchaRod", cue:["Cadera arriba, cuerpo largo."], err:["Dejar caer la cadera"]},
  caminataKb:    {n:"Caminata con kettlebell", cat:"Core", nivel:1, eq:"Kettlebell 8 kg", mode:"time", t:40, emo:"🧳", cue:["Hombros parejos, caminá derecho."], err:["Inclinarse hacia la pesa"]}
};

const NIVELES = [
  {id:0, n:"Despertar", sem:"1–2", desc:"3 sesiones de 20 min con peso corporal + caminatas de 15 min + 5 min de movilidad diaria"},
  {id:1, n:"Base", sem:"3–6", desc:"3 sesiones de fuerza (2 series × 10–12) + 2 de cardio de 20–25 min"},
  {id:2, n:"Construir", sem:"7–12", desc:"3 series, entra el swing con kettlebell, intervalos suaves"},
  {id:3, n:"Sostener", sem:"13+", desc:"Circuitos variados y llegar a 150 min semanales"}
];

// Sesiones por nivel: calentamiento, bloque principal (con series) y vuelta a la calma.
const SESIONES = {
  0:{n:"Despertar · Sesión A", warm:["marcha","hombros","gatoCamello"], main:["sentSilla","flexPared","puente","birdDog","deadBug","planchaRod"], series:2, rest:45, cool:["flexCadera","isquios","nino"]},
  1:{n:"Base · Fuerza completa", warm:["marcha","hombros","gatoCamello"], main:["goblet","flexInclinada","remo","puente","press","plancha"], series:2, rest:60, cool:["flexCadera","isquios","pecho"]},
  2:{n:"Construir · Fuerza + swing", warm:["marcha","tijera","hombros"], main:["goblet","pesoMuerto","flexInclinada","remo","swing","zancada","planchaLat"], series:3, rest:60, cool:["flexCadera","isquios","pecho","nino"]},
  3:{n:"Sostener · Circuito", warm:["marcha","tijera","hombros"], main:["goblet","remo","swing","flexSuelo","zancada","caminataKb","plancha"], series:3, rest:45, cool:["flexCadera","isquios","pecho","nino"]}
};
const MINI = {n:"Sesión mini · 10 min", warm:["marcha"], main:["sentSilla","flexPared","puente"], series:2, rest:30, cool:["nino"]};

const PARQ = [
  "¿Algún médico te dijo que tenés un problema del corazón o presión alta?",
  "¿Sentís dolor en el pecho en reposo, en tu día a día o al hacer actividad?",
  "¿Perdiste el equilibrio por mareos o perdiste el conocimiento en el último año?",
  "¿Te diagnosticaron otra condición crónica (diabetes, asma, etc.)?",
  "¿Tomás medicamentos para una condición crónica?",
  "¿Tenés un problema de huesos, articulaciones o músculos que pueda empeorar con la actividad?",
  "¿Algún médico te dijo que solo hagas actividad física supervisada?"
];

// Ilustraciones: 1 cuadro (respira) o 2 cuadros (a = inicio, b = final)
const IMG = {
"birdDog": [
"img/birdDog_a.webp",
"img/birdDog_b.webp"
],
"caminataKb": [
"img/caminataKb.webp"
],
"deadBug": [
"img/deadBug_a.webp",
"img/deadBug_b.webp"
],
"escalon": [
"img/escalon_a.webp"
],
"flexCadera": [
"img/flexCadera.webp"
],
"flexInclinada": [
"img/flexInclinada_a.webp",
"img/flexInclinada_b.webp"
],
"flexPared": [
"img/flexPared_a.webp",
"img/flexPared_b.webp"
],
"flexSuelo": [
"img/flexSuelo_a.webp"
],
"gatoCamello": [
"img/gatoCamello_a.webp",
"img/gatoCamello_b.webp"
],
"goblet": [
"img/goblet_a.webp",
"img/goblet_b.webp"
],
"hombros": [
"img/hombros_a.webp",
"img/hombros_b.webp"
],
"isquios": [
"img/isquios.webp"
],
"marcha": [
"img/marcha_a.webp",
"img/marcha_b.webp"
],
"nino": [
"img/nino.webp"
],
"pecho": [
"img/pecho.webp"
],
"pesoMuerto": [
"img/pesoMuerto_a.webp",
"img/pesoMuerto_b.webp"
],
"plancha": [
"img/plancha.webp"
],
"planchaLat": [
"img/planchaLat.webp"
],
"planchaRod": [
"img/planchaRod.webp"
],
"press": [
"img/press_a.webp",
"img/press_b.webp"
],
"puente": [
"img/puente_a.webp",
"img/puente_b.webp"
],
"remo": [
"img/remo_a.webp",
"img/remo_b.webp"
],
"sentSilla": [
"img/sentSilla_a.webp",
"img/sentSilla_b.webp"
],
"swing": [
"img/swing_a.webp",
"img/swing_b.webp"
],
"tijera": [
"img/tijera_a.webp",
"img/tijera_b.webp"
],
"zancada": [
"img/zancada_a.webp",
"img/zancada_b.webp"
]
};
