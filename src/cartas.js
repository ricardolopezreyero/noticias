// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Las cartas: un correo por persona, con un motivo suyo (su estudio, su página, su empresa).
// Salen en dos fechas (src/cartas_ritmo.js): la primera a todos; la segunda, una sola vez, a quien no abrió. Con baja de un toque y freno.
// Aquí solo está cómo salen y cómo se ven. A quién y qué dicen vive en la base.
// ─────────────────────────────────────────────────────────────────────────────
import { relojDe } from "./avisos.js";
import { esc, SITIO } from "./correos.js";
import { salidaDe, lotes, motivoDeFreno, SALE, LOTE } from "./cartas_ritmo.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", ZONA = "America/Monterrey", API = "https://api.resend.com/emails";
const DE = "Noticias CapitalTorreon <noticias@capitaltorreon.com>";
const secreto = async (x) => (typeof x === "string" ? x : x && typeof x.get === "function" ? await x.get().catch(() => "") : "");
const PIE = {
  es: ["Escribimos a una dirección de contacto pública. Si este correo no se abre, mandamos un solo recordatorio.", "Escribimos a una dirección de contacto pública. Este es el último correo que mandamos.", "No recibir más", "Noticias CapitalTorreon · Torreón, México"],
  en: ["We wrote to a publicly listed contact address. If this email is not opened, we will send a single reminder.", "We wrote to a publicly listed contact address. This is the last email we will send.", "Do not contact me again", "Noticias CapitalTorreon · Torreón, Mexico"],
};

// El cuerpo se escribe como texto: un renglón vacío separa los párrafos, [texto](liga) es una liga y un párrafo que empieza con «<a » es código para copiar
export function vestir(c, vez = 1) {
  const pie = PIE[c.idioma] || PIE.es, dos = vez === 2, baja = `${SITIO}/cartas/${c.id}`, ver = baja + "/ver", L = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
  const titulo = dos ? c.titulo2 : c.titulo, asunto = dos ? c.asunto2 : c.asunto, ps = String(dos ? c.cuerpo2 : c.cuerpo).trim().split(/\n\s*\n/);
  const html = ps.map((p) => p.startsWith("<a ") ? `<p style="margin:0 0 16px;padding:12px 14px;background:#f5f6f8;border-radius:10px;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#3a3f49;word-break:break-all">${esc(p)}</p>`
    : `<p style="margin:0 0 16px">${esc(p).replace(L, (_, t, u) => `<a href="${u}" style="color:#a85800;font-weight:600">${t}</a>`).replace(/\n/g, "<br>")}</p>`).join("");
  return {
    asunto, baja, html: `<!DOCTYPE html><html lang="${c.idioma}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(asunto)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;color:#16181d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.previo)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td align="center" style="padding:32px 18px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding-bottom:22px"><a href="${ver}" style="text-decoration:none;color:#16181d"><img src="${SITIO}/icono-192.png" width="40" height="40" alt="" style="display:inline-block;vertical-align:middle;border-radius:10px;border:0"><span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:18px;font-weight:700;letter-spacing:-.01em">Noticias</span></a></td></tr>
<tr><td style="padding-bottom:26px"><a href="${ver}" style="text-decoration:none"><img src="${baja}/lamina-${dos ? 2 : 1}.png" alt="${esc(c.alt || titulo)}" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:16px;background:#0b0c0f;color:#f2f3f5"></a></td></tr>
<tr><td style="font-size:30px;line-height:1.16;font-weight:800;letter-spacing:-.03em;padding-bottom:16px">${esc(titulo)}</td></tr>
<tr><td style="font-size:16.5px;line-height:1.6;color:#2b2f37">${html}</td></tr>
<tr><td style="padding:12px 0 36px"><a href="${ver}" style="display:inline-block;background:#f7931a;color:#1a1203;text-decoration:none;font-weight:700;font-size:16.5px;padding:15px 28px;border-radius:12px">${esc(c.boton)}</a></td></tr>
<tr><td style="border-top:1px solid #e7e8ec;padding-top:16px;font-size:12.5px;line-height:1.6;color:#6b7079">${pie[3]}<br>${pie[dos ? 1 : 0]} <a href="${baja}" style="color:#6b7079">${pie[2]}</a></td></tr>
</table></td></tr></table></body></html>`,
    texto: `${titulo}\n\n${ps.join("\n\n").replace(L, "$1: $2")}\n\n${c.boton}: ${ver}\n\n--\n${pie[3]}\n${pie[dos ? 1 : 0]} ${pie[2]}: ${baja}\n`,
  };
}
const sobre = (c, vez, responder) => { const v = vestir(c, vez); return { from: DE, to: [c.correo], reply_to: responder, subject: v.asunto, html: v.html, text: v.texto, headers: { "List-Unsubscribe": `<${v.baja}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, tags: [{ name: "carta", value: c.grupo }] }; };
const pedir = (llave, u, o = {}) => fetch(API + u, { ...o, headers: { authorization: "Bearer " + llave, "content-type": "application/json", ...o.headers }, signal: AbortSignal.timeout(20000) }).catch(() => null);

// Una tanda completa. Se repite con la misma clave si no hubo respuesta, así que nunca llega dos veces
async function mandarTanda(env, llave, tanda, responder, ahora) {
  const db = env.DB, vez = tanda[0] === "2" ? 2 : 1, van = (await db.prepare("SELECT * FROM cartas WHERE tanda = ? AND estado = 'saliendo' ORDER BY turno").bind(tanda).all()).results; if (!van.length) return 0;
  const r = await pedir(llave, "/batch", { method: "POST", headers: { "idempotency-key": "cartas-" + tanda }, body: JSON.stringify(van.map((c) => sobre(c, vez, responder))) });
  let ids = r?.ok ? ((await r.json().catch(() => ({}))).data || []).map((x) => x.id) : [];
  // Una dirección que Resend no acepta tumba a las otras 99: entonces van de una en una, y solo se queda la mala
  if (r?.status === 422 || r?.status === 400) for (const c of van) { const u = await pedir(llave, "", { method: "POST", headers: { "idempotency-key": `carta-${c.id}-${vez}` }, body: JSON.stringify(sobre(c, vez, responder)) }); ids.push(u?.ok ? (await u.json().catch(() => ({}))).id : null); }
  if (!ids.length) {
    console.warn("cartas: tanda sin salir", tanda, r?.status || 0);
    await db.prepare("UPDATE cartas SET intentos = intentos + 1, estado = CASE WHEN intentos >= 9 OR ? = 409 THEN 'fallo' ELSE estado END WHERE tanda = ? AND estado = 'saliendo'").bind(r?.status || 0, tanda).run(); return 0;
  }
  const col = vez === 2 ? "salio2" : "salio";
  await db.batch(van.map((c, i) => ids[i] ? db.prepare(`UPDATE cartas SET ${col} = ?, envio = ?, revisada = 0, estado = CASE estado WHEN 'saliendo' THEN 'enviada' ELSE estado END WHERE id = ?`).bind(ahora, ids[i], c.id) : db.prepare("UPDATE cartas SET estado = 'fallo' WHERE id = ? AND estado = 'saliendo'").bind(c.id)));
  return ids.filter(Boolean).length;
}

const QUE = { delivered: "entregada", opened: "entregada", clicked: "entregada", bounced: "rebote", complained: "queja", suppressed: "rebote", failed: "rebote" };
// Qué fue de las que ya salieron: recién salidas se ven de cien en cien; después, unas cuantas por minuto (las quejas llegan días más tarde)
async function revisar(env, llave, ahora, enSalida) {
  const db = env.DB, visto = [];
  if (enSalida) {
    for (let i = 0, tras = ""; i < 5; i++) {
      const r = await pedir(llave, "?limit=100" + tras), j = r?.ok ? await r.json().catch(() => null) : null;
      if (!j) { if (!r?.ok) console.warn("cartas: no se pudo revisar", r?.status || 0); break; }
      for (const x of j.data || []) if (QUE[x.last_event]) visto.push([x.id, QUE[x.last_event]]);
      if (!j.has_more || !j.data?.length) break; tras = "&after=" + j.data.at(-1).id;
    }
  } else {
    const van = (await db.prepare("SELECT id, envio FROM cartas WHERE envio IS NOT NULL AND COALESCE(salio2, salio) BETWEEN ? AND ? AND ((estado = 'enviada' AND revisada < 6) OR (estado = 'entregada' AND revisada < 4)) ORDER BY revisada, turno LIMIT 4").bind(ahora - 7 * 864e5, ahora - 60000).all()).results;
    for (const c of van) {
      const r = await pedir(llave, "/" + c.envio), e = r?.ok ? QUE[(await r.json().catch(() => ({}))).last_event] : ""; if (r && !r.ok) console.warn("carta: no se pudo revisar", r.status);
      if (e) visto.push([c.envio, e]); await db.prepare("UPDATE cartas SET revisada = revisada + 1 WHERE id = ?").bind(c.id).run();
    }
  }
  if (visto.length) await db.prepare("UPDATE cartas SET estado = (SELECT j.value ->> 1 FROM json_each(?1) j WHERE j.value ->> 0 = cartas.envio) WHERE estado IN ('enviada', 'entregada') AND envio IN (SELECT value ->> 0 FROM json_each(?1))").bind(JSON.stringify(visto)).run();
  const s = await db.prepare("SELECT COUNT(salio) + COUNT(salio2) AS salieron, SUM(estado = 'rebote') AS rebotes, SUM(estado = 'queja') AS quejas FROM cartas WHERE grupo <> 'prueba'").first();
  const motivo = motivoDeFreno({ salieron: s.salieron, rebotes: s.rebotes || 0, quejas: s.quejas || 0 });
  if (motivo) await db.prepare("UPDATE cartas_freno SET motivo = ?, t = ? WHERE id = 1 AND motivo IS NULL").bind(motivo, ahora).run();
}

const TOCA = { 1: "estado = 'espera'", 2: "estado IN ('enviada', 'entregada') AND salio IS NOT NULL AND salio2 IS NULL AND abierta IS NULL" };
// Se apartan primero, de un golpe: si otra vuelta llega al mismo tiempo, no sale dos veces
const apartar = async (db, vez, tanda, cuales, ...v) => (await db.prepare(`UPDATE cartas SET estado = 'saliendo', tanda = ?, intentos = 0 WHERE id IN (SELECT id FROM cartas WHERE ${TOCA[vez]} AND ${cuales} ORDER BY turno LIMIT ${LOTE})`).bind(tanda, ...v).run()).meta?.changes || 0;

// Cada tanda lleva su propia clave: si el reloj toca dos veces en el mismo minuto, son dos tandas distintas y ninguna se pierde
const clave = (x) => `${x}-${crypto.randomUUID().slice(0, 8)}`;

// RLR · cada minuto
export async function cartasAlDia(env, ahora = Date.now()) {
  if (env.LOCAL === "1") return 0;
  const { dia, min } = relojDe(ZONA, ahora), vez = salidaDe(dia, min), db = env.DB;
  const hay = await db.prepare("SELECT (SELECT 1 FROM cartas WHERE grupo = 'prueba' AND (estado IN ('espera', 'saliendo') OR (salio2 IS NULL AND abierta IS NULL AND estado IN ('enviada', 'entregada'))) LIMIT 1) AS prueba, (SELECT 1 FROM cartas WHERE envio IS NOT NULL LIMIT 1) AS salio").first();
  if (!vez && !hay?.prueba && !hay?.salio) return 0;
  const llave = await secreto(env.RESEND_API_KEY); if (!llave) return 0;
  if (hay.salio) await revisar(env, llave, ahora, vez && min > SALE && min < SALE + 25).catch((e) => console.warn("cartas: revisar", e?.message || e));
  const freno = await db.prepare("SELECT motivo, responder FROM cartas_freno WHERE id = 1").first(); if (!freno?.responder) return 0;   // sin a dónde responder, no sale nada
  let n = 0;
  // Las de prueba salen luego luego, y su recordatorio a los tres minutos si nadie las abrió
  if (hay.prueba) for (const [v, mas] of [[1, 0], [2, 3 * 60000]]) { const t = clave(`${v}-prueba`); if (await apartar(db, v, t, "grupo = 'prueba' AND COALESCE(salio, 0) <= ?", ahora - mas)) n += await mandarTanda(env, llave, t, freno.responder, ahora); }
  if (!vez || freno.motivo) return n;
  const pendientes = (await db.prepare("SELECT DISTINCT tanda FROM cartas WHERE estado = 'saliendo' AND grupo <> 'prueba' ORDER BY tanda LIMIT 2").all()).results.map((x) => x.tanda);
  for (const t of pendientes) n += await mandarTanda(env, llave, t, freno.responder, ahora);
  for (let i = pendientes.length; i < lotes(min); i++) { const t = clave(`${vez}-${dia}-${min}-${i}`); if (!(await apartar(db, vez, t, "grupo <> 'prueba'"))) break; n += await mandarTanda(env, llave, t, freno.responder, ahora); }
  return n;
}

// RLR · /cartas/<id>: dejar de recibir (el botón, o el propio programa de correo, lo confirma) · /ver: a su página · /lamina-N.png: su lámina
export async function paginaCarta(req, env, url, lamina) {
  const m = url.pathname.match(/^\/cartas\/([0-9a-f]{32})(\/ver|\/lamina-[12]\.png)?\/?$/), id = m?.[1], leer = () => env.DB.prepare("SELECT id, idioma, estado, liga, imagen, COALESCE(salio2, salio) AS salio FROM cartas WHERE id = ?").bind(id).first();
  const c = id && (await leer().catch(() => new Promise((ok) => setTimeout(ok, 400)).then(leer)));   // muchos la abren a la misma hora: si la base tropieza, un segundo intento
  if (!c) return new Response(null, { status: 302, headers: { location: "/" } });
  if (m[2]) {
    const ver = m[2] === "/ver", t = Date.now();
    // Los primeros segundos no cuentan: ahí entran los filtros de seguridad, no las personas
    if (req.method === "GET" && c.salio && t - c.salio > 20000) await env.DB.prepare(`UPDATE cartas SET abierta = COALESCE(abierta, ?1)${ver ? ", clic = COALESCE(clic, ?1)" : ""} WHERE id = ?2`).bind(t, id).run().catch(() => 0);
    if (ver) return new Response(null, { status: 302, headers: { location: c.liga || "/", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer" } });
    const r = await lamina(c); return r ? new Response(r.body, { headers: { "content-type": "image/png", "cache-control": "private, no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" } }) : new Response(null, { status: 404 });
  }
  const en = c.idioma === "en", post = req.method === "POST";
  if (post) await env.DB.prepare("UPDATE cartas SET estado = 'baja' WHERE id = ?").bind(id).run();
  const listo = post || c.estado === "baja", t = listo ? (en ? "Done" : "Listo") : en ? "Do not contact me again" : "No recibir más";
  const p = listo ? (en ? "We will not write to you again." : "No te volveremos a escribir.") : en ? "Press the button and we will not write to you again." : "Toca el botón y no te volvemos a escribir.";
  return new Response(`<!DOCTYPE html><html lang="${en ? "en" : "es"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t} · Noticias</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff;color:#16181d;font:17px/1.55 system-ui,sans-serif}main{max-width:420px;padding:32px 22px;text-align:center}h1{font-size:26px;margin:0 0 10px}button{font:700 16px/1 system-ui,sans-serif;background:#f7931a;color:#1a1203;border:0;border-radius:12px;padding:15px 26px;margin-top:14px;cursor:pointer}</style></head><body><main><h1>${t}</h1><p>${p}</p>${listo ? "" : `<form method="post"><button>${en ? "Confirm" : "Confirmar"}</button></form>`}</main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'" } });
}
