// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Lo que hace confiable a un webhook y a una consulta por páginas, sin depender de nada más
// (por eso se prueba solo: herramientas/probar-webhooks.mjs).
//   · La firma sigue el estándar abierto Standard Webhooks (standardwebhooks.com): cualquier librería la verifica.
//   · Los reintentos se van espaciando: el mismo mensaje, con el mismo id, hasta ocho veces en dos días.
//   · El cursor: una marca que el que consulta guarda y devuelve, para recibir solo lo que sigue.
// ─────────────────────────────────────────────────────────────────────────────
const _RLR = "Ricardo López Reyero";

const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const azar = (n) => crypto.getRandomValues(new Uint8Array(n));
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
export const nuevoSecreto = () => "whsec_" + b64(azar(24));
export const nuevoId = (pre, n = 10) => pre + "_" + hex(azar(n));

// ── La firma ─────────────────────────────────────────────────────────────────
// La llave es lo que va después de «whsec_», en base64. Se firma «id.segundos.cuerpo» con HMAC-SHA256.
function llaveDe(secreto) {
  const s = String(secreto || "").trim().replace(/^whsec_/, "");
  try { const k = deB64(s); if (k.length) return k; } catch {}
  return new TextEncoder().encode(s);
}
export async function firmar(secreto, id, segundos, cuerpo) {
  const k = await crypto.subtle.importKey("raw", llaveDe(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return "v1," + b64(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${id}.${segundos}.${cuerpo}`))));
}
// Las tres cabeceras que acompañan cada envío. En un reintento cambian la hora y la firma; el id es el mismo
export async function cabecerasFirma(secreto, id, cuerpo, ahora = Date.now()) {
  const t = Math.floor(ahora / 1000);
  return { "webhook-id": id, "webhook-timestamp": String(t), "webhook-signature": await firmar(secreto, id, t, cuerpo) };
}
// Lo mismo que hace quien recibe: sirve para las pruebas y como ejemplo
export async function verificar(secreto, cabeceras, cuerpo, { tolerancia = 300, ahora = Date.now() } = {}) {
  const c = Object.fromEntries(Object.entries(cabeceras || {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
  const id = c["webhook-id"], t = parseInt(c["webhook-timestamp"], 10), firmas = String(c["webhook-signature"] || "").split(" ");
  if (!id || !Number.isFinite(t) || Math.abs(Math.floor(ahora / 1000) - t) > tolerancia) return false;
  const buena = await firmar(secreto, id, t, cuerpo);
  return firmas.some((f) => { if (f.length !== buena.length) return false; let d = 0; for (let i = 0; i < f.length; i++) d |= f.charCodeAt(i) ^ buena.charCodeAt(i); return d === 0; });
}

// ── Los reintentos ───────────────────────────────────────────────────────────
// Después de cada falla se espera más: 5 min, 15 min, 45 min, 2 h, 6 h, 12 h y 24 h. Ocho intentos en poco menos de dos días
export const ESPERAS = [5, 15, 45, 120, 360, 720, 1440].map((m) => m * 60e3);
export const INTENTOS_MAX = ESPERAS.length + 1;
export const esperaTras = (intentos) => ESPERAS[Math.max(1, Math.min(intentos, ESPERAS.length)) - 1];
export const FALLAS_MAX = INTENTOS_MAX * 2;   // dos mensajes seguidos que nunca llegaron: el webhook se pone en pausa
// Cada cuánto se revisa si hay algo nuevo
export const CADA = { instante: 3.5 * 60e3, hora: 58 * 60e3, dia: 20 * 3600e3 };   // un poco menos que el ritmo real: el reloj corre cada 5 minutos, pero no cae exacto en el segundo cero
export const frecuenciaDe = (f) => (f === "dia" || f === "diario" ? "dia" : f === "hora" ? "hora" : "instante");

// ── A dónde se puede mandar ──────────────────────────────────────────────────
export function urlValida(u) {
  try {
    const x = new URL(String(u || "").trim());
    if (x.protocol !== "https:" || x.username || x.password || String(u).length > 600) return null;
    const h = x.hostname.toLowerCase();
    if (h === "localhost" || !h.includes(".") || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal") || h.endsWith(".lan") || /^[\d.]+$/.test(h) || h.includes(":") || h.startsWith("[") || h.endsWith("capitaltorreon.com")) return null;
    return x.toString();
  } catch { return null; }
}
// Slack, Discord y Google Chat no aceptan campos de más: a ellos se les manda solo el texto
export function chatDe(u) {
  let x; try { x = new URL(u); } catch { return null; }
  const h = x.hostname.toLowerCase();
  if (h === "hooks.slack.com") return "slack";
  if ((h === "discord.com" || h === "discordapp.com" || h.endsWith(".discord.com")) && x.pathname.startsWith("/api/webhooks/")) return "discord";
  if (h === "chat.googleapis.com") return "google";
  return null;
}
export const cuerpoChat = (chat, texto) => JSON.stringify(chat === "discord" ? { content: texto.slice(0, 1990) } : { text: texto });

// ── El cursor ────────────────────────────────────────────────────────────────
// Una marca corta: el momento y el id de lo último que se entregó. Quien consulta no necesita entenderla, solo devolverla
export const cursorDe = (t, id) => `${Math.max(0, Math.floor(Number(t) || 0)).toString(36)}.${id || "0"}`;
export function leerCursor(c) {
  const m = /^([0-9a-z]{1,11})\.([0-9a-f]{1,24})$/.exec(String(c || "").trim());
  return m ? { t: parseInt(m[1], 36), id: m[2] } : null;
}
// Una fecha como la escribe cualquiera: 2026-12-01, 2026-12-01T08:00:00Z o los milisegundos
export function momento(s) {
  if (s == null || s === "") return null;
  const t = /^\d{10,13}$/.test(String(s)) ? Number(s) * (String(s).length <= 10 ? 1000 : 1) : Date.parse(String(s));
  return Number.isFinite(t) && t > 0 ? t : null;
}

// ── Para hojas de cálculo ────────────────────────────────────────────────────
const celda = (v) => { const s = v == null ? "" : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const aCSV = (cols, filas) => "\ufeff" + [cols.join(","), ...filas.map((f) => cols.map((c) => celda(f[c])).join(","))].join("\r\n") + "\r\n";
