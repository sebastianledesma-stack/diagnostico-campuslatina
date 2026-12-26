// Prueba de los topes y filtros contra envíos automatizados, con Supabase y Resend simulados.
//   node scripts/test-antiabuso.mjs
Object.assign(process.env, { SUPABASE_URL: "https://mock.supabase.co", SUPABASE_SERVICE_KEY: "service", RESEND_API_KEY: "re_test",
  MAIL_INTERNAL_TO: "interno@ejemplo.com", CONTACT_EMAIL: "contacto@ejemplo.com", MAX_MAILS_DIA: "10", MAX_INFORMES_TALLER_DIA: "5" });
const { sampleDiagnostico } = await import("./sample-data.mjs");
let mismos = 0, actividad = [], informes = 0, caida = false, mails = [], fila;
const resp = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json" } });
globalThis.fetch = async (url, init = {}) => {
  url = new URL(String(url));
  const metodo = init.method || "GET", q = url.searchParams;
  if (url.host === "api.resend.com") { mails.push(JSON.parse(init.body)); return resp({ id: "m" }); }
  if (url.pathname.endsWith("/taller_envios")) return caida ? resp({ message: "x" }, 500) : resp(Number(q.get("offset") || 0) < informes ? [{ id: 1 }] : []);
  if (url.pathname.endsWith("/rpc/agregar_colaborador")) return resp([fila]);
  if (url.pathname.includes("/rpc/")) return resp({ message: "sesion_no_encontrada" }, 400);
  if (metodo === "POST") return resp({ ...JSON.parse(init.body), id: "d1", created_at: new Date().toISOString() }, 201);
  if (metodo === "PATCH") return new Response(null, { status: 204 });
  if (q.has("clave_hash")) return resp(fila ? [fila] : []);
  if (caida) return resp({ message: "x" }, 500);
  if (q.has("email")) return resp(Array.from({ length: mismos }, (_, i) => ({ id: i })));
  if (q.has("actualizado_at")) return resp(actividad);
  throw new Error(`fetch inesperado ${url}`);
};
const { tieneLink } = await import("../netlify/lib/antiabuso.js");
const { notificar } = await import("../netlify/lib/diagnostico.js");
const { default: crear, config } = await import("../netlify/functions/diagnostico-crear.mjs");
const { default: diag } = await import("../netlify/functions/diagnostico.mjs");
const { default: taller } = await import("../netlify/functions/taller-informe.mjs");
let fallas = 0;
const esperar = (n, real, esp) => { const ok = real === esp; if (!ok) fallas++; console.log(`${ok ? "ok  " : "MAL "} ${n.padEnd(48)} ${real}${ok ? "" : ` (esperado ${esp})`}`); };
for (const t of ["Universidad de Buenos Aires", "U.A.I.", "unal.edu.co", "uba.edu.ar", "Dra. María Pérez", "Univ. Católica S.A."]) esperar(`texto normal: ${t}`, tieneLink(t), false);
for (const t of ["Entre a https://x.y", "www.premio.ar", "Gane en premio.com", "bit.ly/abc", "premio.com.ar"]) esperar(`con link: ${t}`, tieneLink(t), true);
const RANGO = "5k-15k", META = "hasta50";
const base = { universidad: "Universidad Demo", pais: "Argentina", nombre: "Ana Díaz", cargo: "Rectora", email: "ana@ejemplo.edu", whatsapp: "+5491100000000", alumnos_actuales: RANGO, alumnos_meta: META };
const post = (fn, body, params) => { mails = []; return fn(new Request("http://x/api", { method: "POST", body: JSON.stringify(body) }), { params }); };
esperar("crear: normal", (await post(crear, base)).status, 200); esperar("crear: sale el mail", mails.length, 1);
esperar("crear: con link", (await post(crear, { ...base, nombre: "Gane en premio.com" })).status, 400); esperar("  sin mail", mails.length, 0);
mismos = 5; esperar("crear: mismo correo, 5 en un día", (await post(crear, base)).status, 429); esperar("  sin mail", mails.length, 0); mismos = 0;
actividad = Array.from({ length: 11 }, () => ({ estado: "en_curso", colaboradores: [] }));
esperar("crear: pasado el tope, guarda igual", (await post(crear, base)).status, 200); esperar("  sin mail", mails.length, 0);
fila = { ...base, id: "d1", estado: "en_curso", respuestas: {}, colaboradores: [], etapas_por: {} };
const p = { clave: "a".repeat(32), accion: "invitar" }, inv = { nombre: "Juan", email: "juan@ejemplo.edu", etapas: ["decision"], mensaje: "TEXTO LIBRE" };
esperar("invitar: pasado el tope", (await post(diag, inv, p)).status, 429); esperar("  sin mail", mails.length, 0);
mails = []; await notificar({ ...sampleDiagnostico(), mail_enviado: false, notif_enviada: false });
esperar("informe: pasado el tope, solo aviso interno", mails.map((m) => [].concat(m.to)[0]).join(), "interno@ejemplo.com");
actividad = [];
esperar("invitar: normal", (await post(diag, inv, p)).status, 200); esperar("  sale el mail", mails.length, 1);
esperar("  sin texto libre", JSON.stringify(mails).includes("TEXTO LIBRE"), false);
esperar("invitar: remitente con link", (await post(diag, { ...inv, de: "premio.com" }, p)).status, 400);
const pedido = { codigo: "DEMO", participante: "0f8fad5b-d9cb-469f-a165-70867728950e", email: "a@ejemplo.edu" };
esperar("taller: con cupo llega a la base", (await post(taller, pedido)).status, 400);
informes = 5; esperar("taller: pasado el tope", (await post(taller, pedido)).status, 429);
caida = true; esperar("si falla la consulta del tope, se sigue", (await post(crear, base)).status, 200);
esperar("crear tiene límite por IP", !!config.rateLimit, true);
console.log(fallas ? `\n${fallas} fallas` : "\nTodo bien"); process.exit(fallas ? 1 : 0);
