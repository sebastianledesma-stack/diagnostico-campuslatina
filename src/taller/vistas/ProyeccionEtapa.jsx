// Pantalla proyectada durante una etapa (1920×1080): abierta (contador en vivo) y sus resultados en
// 2 pasos: resultado (puntaje y la salud de cada pregunta) e ideas para subir.
// Solo el nombre y la pregunta guía de la etapa: sin el resumen, que describe dudas puntuales del aspirante.
import { Qr } from "../Qr.jsx";
import { ETAPAS_DATA, CONSIGNA_TITULO, urlParticipante, urlCorta } from "../datos.js";
import { voz } from "../formato.js";
import { getNivel, fmt1 } from "../../lib/scoring.js";
import { completaron, conRespuestas, puntajeEtapa, ideasEtapa, puntajeConIdeas } from "../sala.js";
import { Cabecera, Recorrido, Pie, EscalonGrande } from "./proyector.jsx";
import { SaludPreguntas } from "./Salud.jsx";

const marco = { position: "absolute", inset: 0, padding: "52px 96px 44px", display: "flex", flexDirection: "column" };
const Numero = ({ valor, tam = 200 }) => (
  <p style={{ lineHeight: 1, fontWeight: 700 }}>
    <span style={{ fontSize: tam, letterSpacing: "-.04em" }}>{fmt1(valor)}</span>
    <span style={{ fontSize: tam / 5, color: "var(--apagado)", fontWeight: 500 }}> de 5</span>
  </p>
);

// Encabezado común de los resultados: evento, paso y recorrido de 7 etapas.
function Encabezado({ datos, e, paso }) {
  const n = conRespuestas(datos.participantes, e.id).length;
  return (
    <>
      <Cabecera nombre={datos.nombre} derecha={`${paso} · ${n} ${n === 1 ? "persona" : "personas"}`} />
      <Recorrido etapa={e.num} reveladas={datos.reveladas} compacto />
    </>
  );
}

function TituloEtapa({ e, tam = 64 }) {
  return (
    <>
      <p style={{ fontSize: 24, color: "var(--apagado)" }}>Etapa {e.num} de 7</p>
      <h1 style={{ fontSize: tam, lineHeight: 1.02, fontWeight: 700, letterSpacing: "-.02em", marginTop: 6 }}>{e.name}</h1>
      <p className="t-cursiva" style={{ fontSize: tam * 0.58, color: "var(--petroleo)", marginTop: 6 }}>{e.pregunta}</p>
    </>
  );
}

export function EtapaAbierta({ datos }) {
  const e = ETAPAS_DATA[datos.etapa - 1];
  const total = datos.participantes.length;
  const listos = completaron(datos.participantes, e.id).length;
  return (
    <div style={{ ...marco, padding: "64px 120px 56px" }}>
      <Cabecera nombre={datos.nombre} derecha={`Responda en ${voz(datos.codigo).dispositivo}`} />
      <Recorrido etapa={e.num} reveladas={datos.reveladas} />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 560px", gap: 96, alignItems: "center" }}>
        <div className="t-sube">
          <h1 style={{ fontSize: 150, lineHeight: 1, fontWeight: 700, letterSpacing: "-.025em" }}>{e.name}</h1>
          <p className="t-cursiva" style={{ fontSize: 76, lineHeight: 1.1, color: "var(--petroleo)", marginTop: 20 }}>{e.pregunta}</p>
          {/* La consigna, solo al empezar: después ya se conoce. */}
          {e.num === 1 && (
            <p style={{ fontSize: 30, color: "var(--apagado)", marginTop: 56, maxWidth: 1000, lineHeight: 1.4 }}>
              <span style={{ color: "var(--profundo)" }}>{CONSIGNA_TITULO}</span> {voz(datos.codigo).consigna}
            </p>
          )}
        </div>
        <div className="t-sube" style={{ "--i": 2 }}>
          <p style={{ fontSize: 30, color: "var(--apagado)" }}>Respondieron</p>
          <p style={{ lineHeight: 1, marginTop: 8, fontWeight: 700 }}>
            <span style={{ fontSize: 240, color: "var(--coral)", letterSpacing: "-.03em" }}>{listos}</span>
            <span style={{ fontSize: 80, color: "var(--apagado)", fontWeight: 500 }}> / {total}</span>
          </p>
          <div style={{ height: 16, borderRadius: 8, background: "var(--linea)", marginTop: 24, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${total ? (listos / total) * 100 : 0}%`, background: "var(--coral)", borderRadius: 8, transition: "width .8s cubic-bezier(.2,.7,.2,1)" }} />
          </div>
        </div>
      </div>
      <Pie>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <p style={{ fontSize: 24, color: "var(--apagado)", textAlign: "right", lineHeight: 1.35 }}>
            ¿Todavía no entró?<br /><span style={{ color: "var(--profundo)", fontWeight: 600 }}>{urlCorta(datos.codigo)}</span>
          </p>
          <div style={{ background: "#fff", border: "1px solid var(--linea)", borderRadius: 14, padding: 12 }}><Qr texto={urlParticipante(datos.codigo)} tamano={112} /></div>
        </div>
      </Pie>
    </div>
  );
}

// Paso 1: puntaje de la sala y la salud de cada pregunta (cómo se repartieron las respuestas y su
// promedio, en un solo gráfico).
export function ResultadoEtapa({ datos }) {
  const e = ETAPAS_DATA[datos.etapa - 1];
  const filas = datos.participantes;
  const valor = puntajeEtapa(filas, e.id);
  const nivel = valor != null ? getNivel(valor).label : null;
  return (
    <div style={marco}>
      <Encabezado datos={datos} e={e} paso={`Resultado ${voz(datos.codigo).delGrupo}`} />
      <div style={{ display: "grid", gridTemplateColumns: "520px 1fr", gap: 80, marginTop: 44, flex: 1, minHeight: 0 }}>
        <div className="t-sube">
          <TituloEtapa e={e} />
          {valor == null ? <p style={{ fontSize: 32, marginTop: 48 }}>Nadie respondió esta etapa.</p> : (
            <>
              <div style={{ marginTop: 44 }}><Numero valor={valor} /></div>
              <p style={{ fontSize: 40, fontWeight: 700, color: "var(--petroleo)", marginTop: 8 }}>{nivel}</p>
              <div style={{ marginTop: 20 }}><EscalonGrande nivel={nivel} /></div>
            </>
          )}
        </div>
        {valor != null && <div style={{ alignSelf: "center" }}><SaludPreguntas filas={filas} etapa={e.id} /></div>}
      </div>
    </div>
  );
}

// Paso 2: ideas para subir, como en el diagnóstico. La sala elige algunas o todas (en la pantalla
// del expositor, con un clic) y se ve el puntaje potencial de la etapa.
export function IdeasEtapa({ datos, onElegir }) {
  const e = ETAPAS_DATA[datos.etapa - 1];
  const filas = datos.participantes;
  const ideas = ideasEtapa(filas, e.id);
  const claves = (datos.elegidas[e.id] || []).filter((c) => ideas.some((i) => i.clave === c));
  const hoy = puntajeEtapa(filas, e.id);
  const con = claves.length ? puntajeConIdeas(filas, e.id, claves) : hoy;
  const alternar = (clave) => onElegir?.(e.num, claves.includes(clave) ? claves.filter((c) => c !== clave) : [...claves, clave]);
  return (
    <div style={marco}>
      <Encabezado datos={datos} e={e} paso="Ideas para subir" />
      <div style={{ display: "grid", gridTemplateColumns: "520px 1fr", gap: 72, marginTop: 44, flex: 1, minHeight: 0 }}>
        <div className="t-sube">
          <TituloEtapa e={e} />
          {hoy != null && (
            <div style={{ marginTop: 44 }}>
              <p style={{ fontSize: 26, color: "var(--apagado)" }}>Hoy</p>
              <Numero valor={hoy} tam={120} />
              <p style={{ fontSize: 26, color: "var(--apagado)", marginTop: 28 }}>{claves.length ? `Con ${claves.length === 1 ? "la idea elegida" : `las ${claves.length} ideas elegidas`}` : "Elijan las ideas que aplicarían"}</p>
              <p style={{ lineHeight: 1, fontWeight: 700, color: claves.length ? "var(--coral)" : "#9DB5B9" }}>
                <span style={{ fontSize: 160, letterSpacing: "-.04em" }}>{fmt1(con)}</span>
                {claves.length > 0 && <span style={{ fontSize: 40, fontWeight: 600 }}> +{fmt1(con - hoy)}</span>}
              </p>
              <div style={{ marginTop: 20 }}><EscalonGrande nivel={getNivel(con).label} /></div>
            </div>
          )}
        </div>
        {ideas.length === 0 ? (
          <p style={{ fontSize: 36, alignSelf: "center" }}>{voz(datos.codigo).Grupo} ya está en el nivel más alto en todas las preguntas de esta etapa.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, alignContent: "center" }}>
            {ideas.map((i, k) => {
              const elegida = claves.includes(i.clave);
              return (
                <button key={i.clave} type="button" onClick={() => alternar(i.clave)} disabled={!onElegir} aria-pressed={elegida}
                  className="t-sube" style={{ "--i": k + 1, textAlign: "left", font: "inherit", color: "var(--profundo)", cursor: onElegir ? "pointer" : "default",
                    background: elegida ? "#E1EFF0" : "#fff", border: `2px solid ${elegida ? "var(--petroleo)" : "var(--linea)"}`,
                    borderRadius: 22, padding: "26px 30px", minHeight: 300, display: "flex", flexDirection: "column", transition: "background .2s, border-color .2s" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
                    <span style={{ fontSize: 56, fontWeight: 700, lineHeight: 1, color: "var(--coral)" }}>{i.sube >= 0.05 ? `+${fmt1(i.sube)}` : "+0.0"}</span>
                    <span aria-hidden="true" style={{ width: 44, height: 44, borderRadius: 12, border: `2px solid ${elegida ? "var(--petroleo)" : "#9DB5B9"}`,
                      background: elegida ? "var(--petroleo)" : "transparent", display: "grid", placeItems: "center" }}>
                      {elegida && <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                    </span>
                  </div>
                  <p style={{ fontSize: 26, lineHeight: 1.35, marginTop: 18, fontWeight: 500 }}>{i.texto}</p>
                  <p style={{ fontSize: 19, color: "var(--apagado)", marginTop: "auto", paddingTop: 16 }}>
                    {i.tipo === "nivel" ? `${i.detalle} · pregunta ${i.q + 1}` : `${i.detalle} · pregunta ${i.q + 1}`}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
