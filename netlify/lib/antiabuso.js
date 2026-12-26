// Protección contra envíos automatizados: topes de mails por día y textos sin links.
// El límite por IP va en el `rateLimit` de cada function (lo aplica Netlify antes de ejecutarla).
// Si la consulta del tope falla, se sigue: un problema de base no debe frenar a una universidad real.
import { env } from "./env.js";
import { supabaseAdmin } from "./supabaseAdmin.js";

const DIA_MS = 24 * 3600 * 1000;
const MAX_FILAS = 1000; // máximo de filas por request en Supabase
export const MAX_POR_EMAIL = 5; // diagnósticos iniciados con el mismo mail en 24 h

const desdeAyer = () => new Date(Date.now() - DIA_MS).toISOString();

// Links en campos que salen en los mails (nombre, universidad…). Se permiten dominios académicos,
// porque hay quien escribe el sitio de su universidad como nombre.
const LINK = /https?:|www\.|\/\/|\b(?!(?:edu|ac)\.)[a-z0-9-]{2,}\.(?:com|net|org|info|io|co|me|ly|app|dev|site|online|shop|store|xyz|top|club|link|click|live|ru|cn|tk)(?![a-z0-9])/i;
export const tieneLink = (...textos) => textos.some((t) => LINK.test(String(t || "")));

// Mails a clientes que generan los diagnósticos con actividad en las últimas 24 h:
// el link para continuar, las invitaciones y, si está completo, el informe y los avisos a los colegas.
export const contarMails = (filas) => filas.reduce((n, f) => {
  const colegas = (f.colaboradores || []).length;
  return n + 1 + colegas + (f.estado === "completo" ? 1 + colegas : 0);
}, 0);

export async function hayCupoDeMails() {
  try {
    const { data, error } = await supabaseAdmin().from("diagnosticos").select("estado, colaboradores")
      .gte("actualizado_at", desdeAyer()).limit(MAX_FILAS);
    if (error) throw error;
    const hay = data.length < MAX_FILAS && contarMails(data) <= env.MAX_MAILS_DIA;
    if (!hay) console.error(`[antiabuso] tope diario de mails alcanzado (${env.MAX_MAILS_DIA})`);
    return hay;
  } catch (err) {
    console.error("[antiabuso] cupo de mails", err);
    return true;
  }
}

export async function demasiadosConEseEmail(email) {
  try {
    const { data, error } = await supabaseAdmin().from("diagnosticos").select("id")
      .eq("email", email).gte("created_at", desdeAyer()).limit(MAX_POR_EMAIL);
    if (error) throw error;
    return data.length >= MAX_POR_EMAIL;
  } catch (err) {
    console.error("[antiabuso] diagnósticos por email", err);
    return false;
  }
}

// Informes del taller pedidos en 24 h, entre todas las sesiones.
export async function hayCupoDeTaller(db) {
  try {
    const { data, error } = await db.from("taller_envios").select("id").gte("creado_at", desdeAyer())
      .order("id").range(env.MAX_INFORMES_TALLER_DIA - 1, env.MAX_INFORMES_TALLER_DIA - 1);
    if (error) throw error;
    if (data.length) console.error(`[antiabuso] tope diario de informes de taller alcanzado (${env.MAX_INFORMES_TALLER_DIA})`);
    return !data.length;
  } catch (err) {
    console.error("[antiabuso] cupo de taller", err);
    return true;
  }
}
