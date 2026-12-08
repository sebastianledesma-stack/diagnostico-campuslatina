// Los dos formatos del taller y cómo se nombra al grupo en cada uno.
//  - Por institución (el de siempre desde UNICAH, diciembre de 2026): todos los participantes son de
//    la misma universidad, casi siempre a distancia (un Meet con la pantalla compartida). El grupo es
//    «el equipo» y el resultado es la mirada colectiva de la universidad sobre sí misma. En el informe
//    consolidado del /admin la sesión cuenta como una sola institución.
//  - Masivo (REALCUP): cada asistente responde por su propia universidad, en un salón. El grupo es
//    «la sala» y en el consolidado cada persona cuenta por la institución de su email.
// Los masivos se listan acá por código: para un taller masivo nuevo, sumar su código.
export const MASIVOS = ["REALCUP"];
export const esMasivo = (codigo) => MASIVOS.includes(String(codigo || "").toUpperCase());

const SALA = {
  masivo: true,
  grupo: "la sala", Grupo: "La sala", delGrupo: "de la sala", Corto: "Sala",
  pantalla: "la pantalla del salón",
  dispositivo: "su teléfono",
  consigna: "Responda con la realidad de su universidad, o con lo que considere más cercano a ella. Sus respuestas las ve solo usted.",
  puntos: [
    ["Sus respuestas las ve solo usted.", "Nadie más en la sala: en esta pantalla aparece solo el promedio de todos."],
    ["Para que le sirva, responda con la realidad de su universidad.", "O con lo que considere más cercano a ella. No hay respuestas correctas."],
    ["En su teléfono verá cómo está su universidad frente al promedio de la sala.", "Etapa por etapa, y al final, con un informe en PDF si lo pide."],
  ],
  entrar: "Escanee el código con su teléfono o entre a",
  recorridoEn: "en las universidades de esta sala",
  esperar: "Puede dejar el teléfono sobre la mesa: cuando se abra la etapa, las preguntas aparecen acá.",
};

const EQUIPO = {
  masivo: false,
  grupo: "el equipo", Grupo: "El equipo", delGrupo: "del equipo", Corto: "Equipo",
  pantalla: "la pantalla compartida",
  dispositivo: "su teléfono o computadora",
  consigna: "Responda con la realidad de la universidad tal como la ve desde su lugar. Sus respuestas las ve solo usted.",
  puntos: [
    ["Sus respuestas las ve solo usted.", "Nadie más del equipo: en esta pantalla aparece solo el promedio de todos."],
    ["Responda con la realidad de la universidad, tal como la ve usted.", "No hay respuestas correctas: lo que suma es la mirada de cada uno."],
    ["En su teléfono o computadora verá su mirada frente a la del equipo.", "Etapa por etapa, y al final, con un informe en PDF si lo pide."],
  ],
  entrar: "Escanee el código con su teléfono o entre desde su computadora a",
  recorridoEn: "en su universidad, según el equipo",
  esperar: "Deje esta página abierta: cuando se abra la etapa, las preguntas aparecen acá.",
};

// Los textos que cambian según el formato de la sesión.
export const voz = (codigo) => (esMasivo(codigo) ? SALA : EQUIPO);
