// PDF del Diagnóstico colectivo que recibe cada asistente por email (@react-pdf/renderer):
//  1. Su mirada: su puntaje en cada etapa al lado del de la sala, y dónde queda entre todos
//     (un punto por persona, sin decir quién es quién).
//  2. La sala: las 7 etapas hoy y con las ideas elegidas, y dónde hubo más y menos acuerdo.
//  3. El recorrido del aspirante: el haz de la pantalla según su mirada, la sala hoy y con las ideas
//     (ilustrativo, sin cantidades de aspirantes).
//  4. Qué mide cada etapa y qué implica para el camino del aspirante.
//  5. Ideas para subir de cada etapa, con las que eligió la sala.
// Identidad Campus Latina (petróleo con ámbar, Schibsted Grotesk). Sin nada comercial.
import React from "react";
import { Document, Page, Text, View, Svg, Path, Circle, Line, StyleSheet, Font, renderToBuffer } from "@react-pdf/renderer";
import { ETAPAS_DATA } from "../../src/data/etapas.js";
import { getNivel, fmt1 } from "../../src/lib/scoring.js";
import { voz } from "../../src/taller/formato.js";
import { diagnostico, miMirada, estadisticas, ideasEtapa, puntajeEtapa, puntajeConIdeas } from "../../src/taller/sala.js";
import { N, FIN, posEtapa, retencion, acumulada, anchoEn } from "../../src/taller/recorrido.js";
import * as F from "./fonts-taller.generated.js";

const h = React.createElement;

Font.register({ family: "Schibsted", fonts: [
  { src: F.SCHIBSTED_400 },
  { src: F.SCHIBSTED_600, fontWeight: 600 },
  { src: F.SCHIBSTED_700, fontWeight: 700 },
]});
Font.register({ family: "Newsreader", fonts: [{ src: F.NEWSREADER_ITALIC, fontStyle: "italic" }] });
Font.registerHyphenationCallback((w) => [w]); // no cortar palabras con guiones

const C = { petroleo: "#0B6470", profundo: "#123A42", noche: "#0A2329", texto: "#1F3A40", gris: "#4D6166", linea: "#D5E3E5", bruma: "#EAF3F4", coral: "#F08C1A", coralSuave: "#FFCF8A", punto: "#A8CDD1", ambarTexto: "#A85F08" }; // coral = ámbar (destaque); ambarTexto, el mismo en texto chico
const ANCHO = 515; // ancho útil de la hoja A4 con márgenes de 40 pt

const s = StyleSheet.create({
  pagina: { fontFamily: "Schibsted", fontSize: 9.5, color: C.texto, paddingTop: 36, paddingBottom: 54, paddingHorizontal: 40 },
  etiqueta: { fontWeight: 600, fontSize: 7.5, letterSpacing: 1, textTransform: "uppercase", color: C.gris },
  h1: { fontWeight: 700, fontSize: 22, color: C.profundo, marginTop: 4 },
  h2: { fontWeight: 700, fontSize: 14, color: C.profundo, marginTop: 18, marginBottom: 6 },
  cursiva: { fontFamily: "Newsreader", fontStyle: "italic", fontWeight: 400 },
  parrafo: { fontSize: 9.5, lineHeight: 1.45, color: C.texto },
  fila: { flexDirection: "row", alignItems: "center", borderTopWidth: 0.6, borderTopColor: C.linea, paddingVertical: 5 },
  pie: { position: "absolute", bottom: 22, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.gris, borderTopWidth: 0.6, borderTopColor: C.linea, paddingTop: 6 },
});

// Isotipo (las 3 plumas, cada una en su tono) y nombre: el logo, discreto, como fuente de la herramienta.
function Logo() {
  return h(View, { style: { flexDirection: "row", alignItems: "center" } },
    h(Svg, { viewBox: "6 4 91 90", width: 20, height: 20 },
      h(Path, { d: "M6 94C15 58 44 24 97 4C91 16 87 24 84 32C62 43 37 62 6 94Z", fill: C.petroleo }),
      h(Path, { d: "M6 94C35 66 60 48 94 39C90 47 87 53 83 59C62 65 37 77 6 94Z", fill: "#2D8E98" }),
      h(Path, { d: "M6 94C39 80 63 71 91 68C87 75 83 80 78 85C57 87 35 89 6 94Z", fill: "#64BCC5" })),
    h(View, { style: { marginLeft: 5 } },
      h(Text, { style: { fontWeight: 700, fontSize: 8.5, lineHeight: 1, color: C.profundo } }, "Campus"),
      h(Text, { style: { fontWeight: 700, fontSize: 8.5, lineHeight: 1, color: C.profundo } }, "Latina")));
}

function Encabezado({ nombre, fecha }) {
  return h(View, { style: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", borderBottomWidth: 1.2, borderBottomColor: C.profundo, paddingBottom: 8, marginBottom: 14 } },
    h(Logo),
    h(Text, { style: { fontSize: 8, color: C.gris, textAlign: "right", lineHeight: 1.4 } }, `${nombre}\n${fecha}`));
}

function Pie({ nombre }) {
  return h(View, { style: s.pie, fixed: true },
    h(Text, null, `Diagnóstico colectivo · ${nombre}`),
    h(Text, { render: ({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}` }));
}

// Un punto por persona (anónimo), el propio resaltado y una línea en el promedio. Escala de 1 a 5.
function Ubicacion({ yo, sala, todos, ancho = ANCHO, alto = 18 }) {
  const x = (v) => 6 + ((v - 1) / 4) * (ancho - 12);
  return h(Svg, { width: ancho, height: alto },
    h(Line, { x1: x(1), x2: x(5), y1: alto / 2, y2: alto / 2, stroke: C.linea, strokeWidth: 1.2 }),
    ...[1, 2, 3, 4, 5].map((v) => h(Line, { key: `t${v}`, x1: x(v), x2: x(v), y1: alto / 2 - 2, y2: alto / 2 + 2, stroke: C.linea, strokeWidth: 0.8 })),
    ...todos.map((v, i) => h(Circle, { key: i, cx: x(v), cy: alto / 2, r: 2.4, fill: C.punto, fillOpacity: 0.8 })),
    sala != null && h(Line, { x1: x(sala), x2: x(sala), y1: 1.5, y2: alto - 1.5, stroke: C.profundo, strokeWidth: 1.4 }),
    yo != null && h(Circle, { cx: x(yo), cy: alto / 2, r: 4.8, fill: C.coral, stroke: "#FFFFFF", strokeWidth: 1.2 }));
}

function Barra({ valor, potencial, resaltar }) {
  return h(View, { style: { height: 6, backgroundColor: C.bruma, borderRadius: 3, marginTop: 3, position: "relative" } },
    potencial != null && potencial > valor && h(View, { style: { position: "absolute", left: 0, top: 0, height: 6, borderRadius: 3, width: `${(potencial / 5) * 100}%`, backgroundColor: C.coralSuave } }),
    h(View, { style: { position: "absolute", left: 0, top: 0, height: 6, borderRadius: 3, width: `${((valor || 0) / 5) * 100}%`, backgroundColor: resaltar ? C.profundo : "#6FA7AE" } }));
}

// El haz quieto, como en la pantalla del salón: líneas finas que se angostan en cada etapa según el
// puntaje, en gris los aspirantes que quedan en el camino y en ámbar los que llegan. Los puntos salen
// de una semilla fija, así el mismo puntaje se dibuja siempre igual.
function HazPdf({ puntajes, ancho, alto = 84, semilla = 7 }) {
  const cum = acumulada(puntajes);
  const centro = alto / 2, semi = alto * 0.44;
  const x = (u) => u * FIN * ancho;
  const y = (u, v) => centro + v * semi * (0.1 + 0.9 * anchoEn(cum, Math.min(u, 1)));
  const camino = (v) => Array.from({ length: 41 }, (_, k) => `${k ? "L" : "M"}${x(k / 40).toFixed(1)} ${y(k / 40, v).toFixed(1)}`).join(" ");
  let sd = semilla;
  const R = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const puntos = [];
  for (let k = 0; k < 80; k++) {
    const v = R() * 1.8 - 0.9;
    let cae = N;
    for (let i = 0; i < N; i++) if (R() > retencion(puntajes[i])) { cae = i; break; }
    const hasta = cae < N ? (cae + 0.5) / N : 1;
    puntos.push({ x: x(R() * hasta), y: null, u: null, v, color: C.petroleo, r: 1.1 });
    puntos[puntos.length - 1].y = y(puntos[puntos.length - 1].x / (FIN * ancho), v);
    if (cae < N && R() < 0.45) puntos.push({ x: x(hasta) + 3 + R() * 8, y: y(hasta, v) + 4 + R() * 9, color: "#9AA8AB", r: 1.1 });
    if (cae === N && R() < 0.7) puntos.push({ x: FIN * ancho + 2 + R() * (ancho * 0.05), y: centro + (R() - 0.5) * semi * 0.3, color: C.coral, r: 1.4 });
  }
  return h(Svg, { width: ancho, height: alto },
    ...[22, 14, 8].map((r, i) => h(Circle, { key: `g${i}`, cx: FIN * ancho + 4, cy: centro, r, fill: C.coral, fillOpacity: (0.05 + 0.1 * cum[N - 1]) * (i + 1) })),
    ...Array.from({ length: 17 }, (_, k) => h(Path, { key: `l${k}`, d: camino(-1 + (2 * k) / 16), stroke: C.petroleo, strokeOpacity: 0.22, strokeWidth: 0.5, fill: "none" })),
    ...Array.from({ length: N }, (_, i) => h(Line, { key: `e${i}`, x1: x(posEtapa(i) / FIN), x2: x(posEtapa(i) / FIN), y1: y(posEtapa(i) / FIN, -1.25), y2: y(posEtapa(i) / FIN, 1.25), stroke: C.petroleo, strokeOpacity: 0.35, strokeWidth: 0.5 })),
    ...puntos.map((p, i) => h(Circle, { key: `p${i}`, cx: p.x, cy: p.y, r: p.r, fill: p.color, fillOpacity: 0.85 })));
}

// El recorrido: según su mirada, la sala hoy y la sala con las ideas que eligió. Con el puntaje de cada
// uno y sin cantidades de aspirantes: el haz es una ilustración, no una medición.
function RecorridoPagina({ v, mia, dx }) {
  const filas = [
    mia.yo != null && { titulo: "Según su mirada", valor: mia.yo, nota: mia.respondidas < 7 ? `en las etapas que respondió (las demás, como ${v.grupo})` : null,
      ps: mia.etapas.map((e, i) => (e.yo != null ? e.yo : dx.etapas[i].puntaje)) },
    { titulo: `${v.Grupo} hoy`, valor: dx.global, ps: dx.etapas.map((e) => e.puntaje) },
    { titulo: `Con las ideas que eligió ${v.grupo}`, valor: dx.globalConIdeas, ps: dx.etapas.map((e) => e.conIdeas), ideas: true },
  ].filter(Boolean);
  return h(View, null,
    h(Text, { style: s.h2 }, "El recorrido del aspirante"),
    h(Text, { style: s.parrafo }, `Lo mismo que se vio en ${v.pantalla}: en cada etapa el haz se angosta según el puntaje. En gris, los aspirantes que quedan en el camino; en ámbar, los que llegan. Es una ilustración, no una medición.`),
    h(View, { style: { position: "relative", height: 18, marginTop: 14, width: ANCHO } },
      ...ETAPAS_DATA.map((e, i) => h(Text, { key: e.id, style: { position: "absolute", left: posEtapa(i) * ANCHO - 34, width: 68, textAlign: "center", fontSize: 6.5, color: C.gris } }, `${e.num}. ${e.name}`))),
    ...filas.map((f) => h(View, { key: f.titulo, style: { marginTop: 10 }, wrap: false },
      h(View, { style: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" } },
        h(Text, { style: { fontWeight: 700, fontSize: 10, color: C.profundo } }, f.titulo, f.nota ? h(Text, { style: { fontWeight: 400, fontSize: 8, color: C.gris } }, `  ${f.nota}`) : null),
        h(Text, { style: { fontWeight: 700, fontSize: 12, color: f.ideas ? C.coral : C.profundo } }, f.valor == null ? "—" : fmt1(f.valor))),
      h(HazPdf, { puntajes: f.ps, ancho: ANCHO }))));
}

// Qué mide cada etapa (sus 4 preguntas) y qué implica en esta sala para el camino del aspirante. Sin
// describir al aspirante ni contar aspirantes: el foco es lo que hace la universidad.
function EtapasPagina({ v, mia, dx }) {
  return h(View, null,
    h(Text, { style: s.h2 }, "Qué mide cada etapa"),
    h(Text, { style: s.parrafo }, "Las 7 etapas son el camino del aspirante, desde que busca dónde estudiar hasta sus primeras semanas de clase. En cada una, el diagnóstico mide qué hace la universidad en ese momento, con 4 preguntas. Lo que se pierde en una etapa ya no llega a la siguiente."),
    ...dx.etapas.map((e, i) => {
      const yo = mia.etapas[i].yo;
      return h(View, { key: e.id, style: { marginTop: 12, borderTopWidth: 0.6, borderTopColor: C.linea, paddingTop: 7 }, wrap: false },
        h(View, { style: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" } },
          h(Text, { style: { fontWeight: 700, fontSize: 11, color: C.profundo } }, `${e.num}. ${e.name}  `, h(Text, { style: { ...s.cursiva, fontSize: 10, color: C.petroleo } }, e.pregunta)),
          h(Text, null, yo != null ? h(Text, { style: { fontWeight: 700, color: C.ambarTexto } }, `Usted ${fmt1(yo)}  ·  `) : null, h(Text, { style: { fontWeight: 700 } }, `${v.Corto} ${e.puntaje == null ? "—" : fmt1(e.puntaje)}`))),
        h(View, { style: { flexDirection: "row", marginTop: 5 } },
          h(View, { style: { flex: 3, marginRight: 16 } },
            h(Text, { style: s.etiqueta }, "Qué se mide"),
            ...e.preguntas.map((p, q) => h(Text, { key: q, style: { ...s.parrafo, marginTop: 2 } }, `${q + 1}. ${p.texto}`))),
          h(View, { style: { flex: 2 } },
            h(Text, { style: s.etiqueta }, "Qué implica para el camino"),
            e.puntaje == null
              ? h(Text, { style: { ...s.parrafo, marginTop: 2 } }, `${v.Grupo} no respondió esta etapa.`)
              : h(Text, { style: { ...s.parrafo, marginTop: 2 } },
                v.masivo ? "En esta sala, nivel " : "Según el equipo, nivel ",
                h(Text, { style: { fontWeight: 700, color: C.profundo } }, getNivel(e.puntaje).label.toLowerCase()),
                ".",
                dx.fuga?.id === e.id ? h(Text, { style: { fontWeight: 700, color: C.profundo } }, " Es la etapa donde más se pierden aspirantes.") : null))));
    }));
}

function SuMirada({ v, mia, n }) {
  const etapas = mia.etapas.filter((e) => e.yo != null);
  return h(View, null,
    h(Text, { style: s.h2 }, `Su mirada y la ${v.masivo ? "de la sala" : "del equipo"}`),
    h(Text, { style: s.parrafo }, `${quienes(v, n)} Cada punto gris es una persona (sin identificar a nadie); el punto ámbar es usted y la línea, el promedio ${v.delGrupo}.${mia.respondidas < 7 ? ` La comparación es solo en ${mia.respondidas === 1 ? "la etapa que respondió" : `las ${mia.respondidas} etapas que respondió`}.` : ""}`),
    h(View, { style: { flexDirection: "row", marginTop: 12, alignItems: "flex-end" } },
      h(View, { style: { marginRight: 36 } }, h(Text, { style: { ...s.etiqueta, color: C.ambarTexto } }, "Usted"), h(Text, { style: { fontSize: 34, fontWeight: 700, color: C.coral } }, fmt1(mia.yo))),
      h(View, { style: { marginRight: 36 } }, h(Text, { style: s.etiqueta }, v.Grupo), h(Text, { style: { fontSize: 34, fontWeight: 700, color: C.profundo } }, fmt1(mia.sala))),
      mia.ubicacion != null && h(Text, { style: { ...s.parrafo, flex: 1, marginBottom: 6 } }, `${v.masivo ? "Según sus respuestas, su universidad está más desarrollada que la de" : "Su mirada sobre la universidad es más favorable que la de"} ${Math.round(mia.ubicacion * 10)} de cada 10 personas ${v.delGrupo} (${getNivel(mia.yo).label.toLowerCase()} para usted, ${getNivel(mia.sala).label.toLowerCase()} el promedio ${v.delGrupo}).`)),
    h(View, { style: { marginTop: 8 } }, h(Ubicacion, { yo: mia.yo, sala: mia.sala, todos: mia.todos, alto: 22 })),
    h(View, { style: { marginTop: 14 } },
      ...etapas.map((e) => h(View, { key: e.id, style: { ...s.fila, flexDirection: "column", alignItems: "stretch" }, wrap: false },
        h(View, { style: { flexDirection: "row", justifyContent: "space-between" } },
          h(Text, { style: { fontWeight: 600, color: C.profundo } }, `${e.num}. ${e.name}`),
          h(Text, null, h(Text, { style: { fontWeight: 700, color: C.ambarTexto } }, `Usted ${fmt1(e.yo)}`), `  ·  ${v.Corto} ${fmt1(e.sala)}  ·  ${diferencia(v, e.yo, e.sala)}`)),
        h(View, { style: { marginTop: 3 } }, h(Ubicacion, { yo: e.yo, sala: e.sala, todos: e.todos, alto: 14 }))))));
}

// Quiénes respondieron: en la sala, cada uno por su universidad; en el equipo, todos por la misma.
function quienes(v, n) {
  const otras = n - 1;
  if (v.masivo) return `Usted respondió por su universidad, igual que ${otras === 1 ? "la otra persona" : `las otras ${otras} personas`} de la sala por la suya.`;
  if (otras <= 0) return "Usted fue la única persona del equipo que respondió.";
  return `Usted y ${otras === 1 ? "otra persona" : `otras ${otras} personas`} del equipo respondieron por la misma universidad, cada una desde su lugar.`;
}

const diferencia = (v, yo, sala) => {
  const d = yo - sala;
  return Math.abs(d) < 0.05 ? `igual que ${v.grupo}` : `${fmt1(Math.abs(d))} ${d > 0 ? "por encima" : "por debajo"}`;
};

function LaSala({ v, filas, elegidas, dx }) {
  const hayIdeas = dx.etapas.some((e) => e.eligieron > 0) && dx.globalConIdeas > dx.global;
  const est = estadisticas(filas);
  return h(View, null,
    h(Text, { style: s.h2 }, v.Grupo),
    h(View, { style: { flexDirection: "row", alignItems: "flex-end" } },
      h(View, { style: { marginRight: 36 } }, h(Text, { style: s.etiqueta }, "Hoy"),
        h(Text, { style: { fontSize: 34, fontWeight: 700, color: C.profundo } }, fmt1(dx.global)),
        h(Text, { style: { fontWeight: 600 } }, getNivel(dx.global).label)),
      hayIdeas && h(View, null, h(Text, { style: s.etiqueta }, `Con las ideas que eligió ${v.grupo}`),
        h(Text, { style: { fontSize: 34, fontWeight: 700, color: C.coral } }, fmt1(dx.globalConIdeas)),
        h(Text, { style: { fontWeight: 600 } }, `+${fmt1(dx.globalConIdeas - dx.global)}`))),
    h(View, { style: { marginTop: 10 } },
      ...dx.etapas.map((e) => h(View, { key: e.id, style: { marginTop: 6 }, wrap: false },
        h(View, { style: { flexDirection: "row", justifyContent: "space-between" } },
          h(Text, { style: { fontWeight: dx.fuga?.id === e.id ? 700 : 400, color: C.profundo } }, `${e.num}. ${e.name}${dx.fuga?.id === e.id ? "  ·  acá se pierden más aspirantes" : ""}`),
          h(Text, { style: { fontWeight: 700 } }, e.puntaje == null ? "—" : `${fmt1(e.puntaje)}${hayIdeas && e.conIdeas > e.puntaje ? ` → ${fmt1(e.conIdeas)}` : ""}`)),
        h(Barra, { valor: e.puntaje, potencial: hayIdeas ? e.conIdeas : null, resaltar: dx.fuga?.id === e.id })))),
    h(View, { wrap: false },
      h(Text, { style: s.h2 }, "Dónde hubo más acuerdo y más desacuerdo"),
      h(Lista, { titulo: "Más acuerdo", items: est.acuerdo }),
      h(Lista, { titulo: "Más desacuerdo", items: est.desacuerdo })));
}

function Lista({ titulo, items }) {
  return h(View, { style: { marginTop: 6 } },
    h(Text, { style: s.etiqueta }, titulo),
    ...items.map((x, i) => h(Text, { key: i, style: { ...s.parrafo, marginTop: 3 } }, `${i + 1}. ${x.texto} (${x.etapa.name}, promedio ${fmt1(x.promedio)})`)));
}

function Ideas({ v, filas, elegidas }) {
  return h(View, null,
    h(Text, { style: s.h2 }, "Ideas para subir, etapa por etapa"),
    h(Text, { style: s.parrafo }, `Las mismas ideas del diagnóstico, aplicadas a lo que respondió la mayoría ${v.delGrupo}. El número es cuánto subiría el puntaje ${v.delGrupo} con cada una.`),
    ...ETAPAS_DATA.map((e) => {
      const ideas = ideasEtapa(filas, e.id);
      const hoy = puntajeEtapa(filas, e.id);
      if (hoy == null) return null;
      const claves = (elegidas[e.id] || []).filter((c) => ideas.some((i) => i.clave === c));
      const con = claves.length ? puntajeConIdeas(filas, e.id, claves) : null;
      return h(View, { key: e.id, style: { marginTop: 12 }, wrap: false },
        h(View, { style: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", borderBottomWidth: 0.6, borderBottomColor: C.linea, paddingBottom: 3 } },
          h(Text, { style: { fontWeight: 700, fontSize: 11, color: C.profundo } }, `${e.num}. ${e.name}  `, h(Text, { style: { ...s.cursiva, fontSize: 10, color: C.petroleo } }, e.pregunta)),
          h(Text, null, h(Text, { style: { fontWeight: 700 } }, fmt1(hoy)), con != null && con > hoy ? `  →  ${fmt1(con)} con lo elegido` : "")),
        ideas.length === 0
          ? h(Text, { style: { ...s.parrafo, marginTop: 4 } }, `${v.Grupo} ya está en el nivel más alto en todas las preguntas.`)
          : ideas.map((i) => h(View, { key: i.clave, style: { flexDirection: "row", marginTop: 5 } },
            h(Text, { style: { width: 34, fontWeight: 700, color: C.coral } }, i.sube >= 0.05 ? `+${fmt1(i.sube)}` : "+0.0"),
            h(View, { style: { flex: 1 } },
              h(Text, { style: s.parrafo }, i.texto),
              h(Text, { style: { fontSize: 8, color: C.gris } }, `${i.detalle} · pregunta ${i.q + 1}${claves.includes(i.clave) ? `  ·  ELEGIDA POR ${v.grupo.toUpperCase()}` : ""}`)))));
    }));
}

function Informe({ codigo, nombre, fecha, mias, participantes, elegidas }) {
  const v = voz(codigo);
  const filas = participantes;
  const n = filas.filter((f) => Object.keys(f.r).length).length;
  const dx = diagnostico(filas, elegidas);
  const mia = miMirada(mias, filas);
  return h(Document, { title: `Diagnóstico colectivo · ${nombre}`, author: "Campus Latina" },
    h(Page, { size: "A4", style: s.pagina },
      h(Encabezado, { nombre, fecha }),
      h(Text, { style: s.etiqueta }, "Diagnóstico colectivo"),
      h(Text, { style: s.h1 }, "El viaje ", h(Text, { style: { ...s.cursiva, color: C.petroleo } }, "invisible"), " del aspirante"),
      mia.yo != null
        ? h(SuMirada, { v, mia, n })
        : h(Text, { style: { ...s.parrafo, marginTop: 10 } }, `No llegó a responder ninguna etapa, así que este informe muestra solo la mirada ${v.delGrupo}.`),
      h(Pie, { nombre })),
    h(Page, { size: "A4", style: s.pagina },
      h(Encabezado, { nombre, fecha }),
      h(LaSala, { v, filas, elegidas, dx }),
      h(Pie, { nombre })),
    h(Page, { size: "A4", style: s.pagina },
      h(Encabezado, { nombre, fecha }),
      h(RecorridoPagina, { v, mia, dx }),
      h(Pie, { nombre })),
    h(Page, { size: "A4", style: s.pagina },
      h(Encabezado, { nombre, fecha }),
      h(EtapasPagina, { v, mia, dx }),
      h(Pie, { nombre })),
    h(Page, { size: "A4", style: s.pagina },
      h(Encabezado, { nombre, fecha }),
      h(Ideas, { v, filas, elegidas }),
      h(Text, { style: { ...s.parrafo, color: C.gris, marginTop: 18 } }, "Cada respuesta vale de 1 a 5 (A = 1, B = 2, C = 4, D = 5); el puntaje de una etapa es el promedio de sus preguntas. Generado con el Diagnóstico colectivo de Campus Latina."),
      h(Pie, { nombre })));
}

// datos: { codigo, nombre, mias, participantes, elegidas } (taller_envio_iniciar). Devuelve un Buffer.
export async function generarInformeTaller(datos, fecha = new Date()) {
  const textoFecha = fecha.toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Guayaquil" });
  return renderToBuffer(h(Informe, { ...datos, elegidas: datos.elegidas || {}, fecha: textoFecha }));
}
