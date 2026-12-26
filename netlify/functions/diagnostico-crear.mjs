// POST /api/diagnostico: crea el diagnóstico. Va en una function aparte de diagnostico.mjs para tener
// su propio límite por IP sin frenar a quienes ya están respondiendo desde la misma red.
import { json } from "../lib/env.js";
import { crear } from "./diagnostico.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  try {
    return await crear(req);
  } catch (err) {
    console.error("[diagnostico-crear]", err);
    return json({ error: "Error del servidor" }, 500);
  }
};

export const config = {
  path: "/api/diagnostico",
  rateLimit: { windowLimit: 20, windowSize: 180, aggregateBy: ["ip", "domain"] },
};
