// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Las cartas: un correo por persona, con un motivo suyo (su estudio, su página, su empresa).
// Aquí solo está cómo salen: poco a poco, en días y horas de trabajo, con baja de un toque y freno. A quién y qué dicen vive en la base.
// ─────────────────────────────────────────────────────────────────────────────
import { relojDe } from "./avisos.js";
import { esc, SITIO } from "./correos.js";
import { cupo, tocan, motivoDeFreno } from "./cartas_ritmo.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", ZONA = "America/Monterrey";
const DE = "Noticias CapitalTorreon <noticias@capitaltorreon.com>";
const secreto = async (x) => (typeof x === "string" ? x : x && typeof x.get === "function" ? await x.get().catch(() => "") : "");
const PIE = {
  es: ["Noticias CapitalTorreon, Torreón, México. Es el único correo que enviamos, a una dirección de contacto pública.", "No recibir más"],
  en: ["Noticias CapitalTorreon, Torreón, Mexico. This is the only email we will send, to a publicly listed contact address.", "Do not contact me again"],
};

// El cuerpo se escribe como texto: un renglón vacío separa los párrafos y [texto](liga) es una liga
export function vestir(c) {
  const pie = PIE[c.idioma] || PIE.es, baja = `${SITIO}/cartas/${c.id}`, L = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
  const ps = String(c.cuerpo).trim().split(/\n\s*\n/);
  const html = ps.map((p) => `<p style="margin:0 0 16px">${esc(p).replace(L, (_, t, u) => `<a href="${u}" style="color:#a85800;font-weight:600">${t}</a>`).replace(/\n/g, "<br>")}</p>`);
  if (c.imagen) html.splice(Math.min(2, html.length), 0, `<p style="margin:0 0 16px"><img src="${esc(c.imagen)}" alt="${esc(c.alt || "")}" width="520" style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:12px"></p>`);
  return {
    html: `<!DOCTYPE html><html lang="${c.idioma}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.asunto)}</title></head><body style="margin:0;background:#ffffff;color:#16181d;font:16px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"><div style="max-width:560px;padding:24px 18px">${html.join("")}<p style="margin:26px 0 0;padding-top:14px;border-top:1px solid #e7e8ec;font-size:12.5px;line-height:1.55;color:#6b7079">${pie[0]} <a href="${baja}" style="color:#6b7079">${pie[1]}</a></p></div></body></html>`,
    texto: ps.join("\n\n").replace(L, "$1: $2") + `\n\n--\n${pie[0]} ${pie[1]}: ${baja}\n`, baja,
  };
}

async function mandar(env, c, llave, responder) {
  const v = vestir(c), r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { authorization: "Bearer " + llave, "content-type": "application/json", "idempotency-key": "carta-" + c.id },
    body: JSON.stringify({ from: DE, to: [c.correo], reply_to: responder, subject: c.asunto, html: v.html, text: v.texto, headers: { "List-Unsubscribe": `<${v.baja}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, tags: [{ name: "carta", value: c.grupo }] }),
    signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (!r?.ok) { console.warn("carta no salió", c.grupo, r?.status || 0); return ""; }
  return (await r.json().catch(() => ({}))).id || "sin-id";
}

// Qué fue de las que ya salieron: se le pregunta a Resend, y con eso se decide si hay que parar
async function revisar(env, llave, ahora) {
  const db = env.DB, van = (await db.prepare("SELECT id, envio, revisada FROM cartas WHERE estado = 'enviada' AND salio < ? AND revisada < 6 AND envio IS NOT NULL ORDER BY revisada, salio LIMIT 4").bind(ahora - 15 * 60000).all()).results;
  for (const c of van) {
    const r = await fetch("https://api.resend.com/emails/" + c.envio, { headers: { authorization: "Bearer " + llave }, signal: AbortSignal.timeout(8000) }).catch(() => null);
    const e = r?.ok ? (await r.json().catch(() => ({}))).last_event : "";
    if (r && !r.ok) console.warn("carta: no se pudo revisar", r.status);
    const estado = { delivered: "entregada", opened: "entregada", clicked: "entregada", bounced: "rebote", complained: "queja", suppressed: "rebote", failed: "rebote" }[e] || "enviada";
    await db.prepare("UPDATE cartas SET estado = ?, revisada = revisada + 1 WHERE id = ? AND estado = 'enviada'").bind(estado, c.id).run();
  }
  // Las quejas llegan días después de la entrega: las entregadas de la última semana se vuelven a mirar de vez en cuando
  const e = await db.prepare("SELECT id, envio FROM cartas WHERE estado = 'entregada' AND salio > ? AND revisada < 12 ORDER BY revisada, salio LIMIT 1").bind(ahora - 7 * 864e5).first();
  if (e) {
    const r = await fetch("https://api.resend.com/emails/" + e.envio, { headers: { authorization: "Bearer " + llave }, signal: AbortSignal.timeout(8000) }).catch(() => null);
    const q = r?.ok && (await r.json().catch(() => ({}))).last_event === "complained";
    await db.prepare("UPDATE cartas SET estado = ?, revisada = revisada + 1 WHERE id = ? AND estado = 'entregada'").bind(q ? "queja" : "entregada", e.id).run();
  }
  const s = await db.prepare("SELECT COUNT(*) AS salieron, SUM(estado = 'rebote') AS rebotes, SUM(estado = 'queja') AS quejas FROM cartas WHERE salio IS NOT NULL").first();
  const motivo = motivoDeFreno({ salieron: s.salieron, rebotes: s.rebotes || 0, quejas: s.quejas || 0 });
  if (motivo) await db.prepare("UPDATE cartas_freno SET motivo = ?, t = ? WHERE id = 1 AND motivo IS NULL").bind(motivo, ahora).run();
}

// RLR · cada minuto: las que ya tocan
export async function cartasAlDia(env, ahora = Date.now()) {
  if (env.LOCAL === "1") return 0;
  const { dia, min } = relojDe(ZONA, ahora), hoy = cupo(dia); if (!hoy) return 0;
  const db = env.DB, llave = await secreto(env.RESEND_API_KEY); if (!llave) return 0;
  await revisar(env, llave, ahora).catch((e) => console.warn("cartas: revisar", e?.message || e));
  const meta = tocan(hoy, min); if (!meta) return 0;
  const freno = await db.prepare("SELECT motivo, responder FROM cartas_freno WHERE id = 1").first();
  if (!freno?.responder || freno.motivo) return 0;   // sin a dónde responder, tampoco sale nada
  const desde = ahora - min * 60000 - 60000, ya = (await db.prepare("SELECT COUNT(*) AS n FROM cartas WHERE salio > ?").bind(desde).first()).n;
  if (ya >= meta) return 0;
  const van = (await db.prepare("SELECT * FROM cartas WHERE estado = 'espera' ORDER BY turno LIMIT ?").bind(Math.min(2, meta - ya)).all()).results;
  let n = 0;
  for (const c of van) {
    // Se aparta primero: si otra vuelta llega al mismo tiempo, no sale dos veces
    if (!(await db.prepare("UPDATE cartas SET estado = 'saliendo' WHERE id = ? AND estado = 'espera'").bind(c.id).run()).meta?.changes) continue;
    const envio = await mandar(env, c, llave, freno.responder);
    if (envio) { n++; await db.prepare("UPDATE cartas SET estado = 'enviada', salio = ?, envio = ? WHERE id = ?").bind(ahora, envio, c.id).run(); }
    else await db.prepare("UPDATE cartas SET estado = CASE WHEN intentos >= 2 THEN 'fallo' ELSE 'espera' END, intentos = intentos + 1, turno = turno + 40 WHERE id = ?").bind(c.id).run();
  }
  return n;
}

// RLR · /cartas/<id>: dejar de recibir. El botón (o el propio programa de correo, con un toque) lo confirma
export async function paginaCarta(req, env, url) {
  const id = url.pathname.match(/^\/cartas\/([0-9a-f]{32})\/?$/)?.[1], c = id && (await env.DB.prepare("SELECT idioma, estado FROM cartas WHERE id = ?").bind(id).first());
  if (!c) return new Response(null, { status: 302, headers: { location: "/" } });
  const en = c.idioma === "en", post = req.method === "POST";
  if (post) await env.DB.prepare("UPDATE cartas SET estado = 'baja' WHERE id = ?").bind(id).run();
  const listo = post || c.estado === "baja", t = listo ? (en ? "Done" : "Listo") : en ? "Do not contact me again" : "No recibir más";
  const p = listo ? (en ? "We will not write to you again." : "No te volveremos a escribir.") : en ? "Press the button and we will not write to you again." : "Toca el botón y no te volvemos a escribir.";
  return new Response(`<!DOCTYPE html><html lang="${en ? "en" : "es"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t} · Noticias</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff;color:#16181d;font:17px/1.55 system-ui,sans-serif}main{max-width:420px;padding:32px 22px;text-align:center}h1{font-size:26px;margin:0 0 10px}button{font:700 16px/1 system-ui,sans-serif;background:#f7931a;color:#1a1203;border:0;border-radius:12px;padding:15px 26px;margin-top:14px;cursor:pointer}</style></head><body><main><h1>${t}</h1><p>${p}</p>${listo ? "" : `<form method="post"><button>${en ? "Confirm" : "Confirmar"}</button></form>`}</main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'" } });
}
