// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · «Llévalo a tu sitio»: cada tema, medio, periodista, autor, universidad y tema de papers
// se puede llevar a cualquier sitio, de tres formas (todas con la liga de regreso a cada nota):
//   1 · Recuadro   /insertar/lista?tipo=&clave=&n=&tema=   un iframe que se actualiza solo
//   2 · Webhook    cada que hay algo nuevo, se manda en JSON a la URL que la persona dé (Zapier, Make, n8n, Slack,
//                  Discord, Google Chat o su propio servidor). Va firmado con HMAC-SHA256 y trae «text»/«content»
//                  para que Slack, Google Chat y Discord lo publiquen tal cual.
//   3 · RSS / JSON Feed / API   /rss.xml?tipo=&clave=  ·  /feed.json?tipo=&clave=  ·  /api/v1/lista?tipo=&clave=
// ─────────────────────────────────────────────────────────────────────────────
import { TIPOS } from "./suscripciones.js";
import { BASE, ATRIBUCION, COLS, FIRMA, notaPublica, paperPublico } from "./abierto.js";
import { CORTE } from "./puntaje.js";

const _RLR = "Ricardo López Reyero";
const NOMBRE = "Noticias CapitalTorreon";
const DE_PAPERS = new Set(["autor", "lugar", "ptema"]);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const limpio = (s, n = 90) => String(s || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const marcas = (n) => Array(n).fill("?").join(",");
export const valido = (tipo, clave) => !!TIPOS[tipo] && typeof clave === "string" && clave.length > 0 && clave.length <= 90 && TIPOS[tipo].ok(clave);

async function nombreDe(env, tipo, clave, dado) {
  const f = TIPOS[tipo].nombre && TIPOS[tipo].nombre(clave); if (f) return f;
  const db = env.DB;
  const r = tipo === "medio" ? await db.prepare("SELECT fuente AS n FROM articulos WHERE dominio = ? AND fuente IS NOT NULL LIMIT 1").bind(clave).first().catch(() => null)
    : tipo === "reportero" ? await db.prepare("SELECT nombre AS n FROM reporteros WHERE id = ?").bind(clave).first().catch(() => null)
    : tipo === "empresa" ? await db.prepare("SELECT nombre AS n FROM marcas_sitios WHERE clave = ?").bind(clave).first().catch(() => null)
    : tipo === "autor" ? await db.prepare("SELECT nombre AS n FROM papers_autores WHERE slug = ? LIMIT 1").bind(clave).first().catch(() => null) : null;
  return limpio(String(r?.n || "").split(" · ")[0]) || limpio(dado) || clave;
}

// Lo más nuevo de algo (desde cierto momento, para los webhooks), ya con imagen, resumen y fuente
export async function listaDe(env, tipo, clave, n = 10, dado, desde = 0) {
  if (!valido(tipo, clave)) return null;
  const lim = Math.min(40, Math.max(1, Number(n) || 10)), db = env.DB;
  // Sin «desde» (recuadro, RSS, API): lo mejor de los últimos 3 días; si no hubo nada, lo último que haya
  const pide = DE_PAPERS.has(tipo) ? lim : Math.min(60, lim * 3);   // de noticias se piden de más para quedarse con las de fecha más reciente
  let filas = !desde && !DE_PAPERS.has(tipo) ? await TIPOS[tipo].nuevas(db, clave, Date.now() - 3 * 864e5, pide).catch(() => []) : [];
  if (!filas.length) filas = await TIPOS[tipo].nuevas(db, clave, desde, pide).catch(() => []);
  const ids = filas.map((x) => x.id).filter(Boolean);
  let items = [];
  if (ids.length && DE_PAPERS.has(tipo)) {
    const r = (await db.prepare(`SELECT * FROM papers WHERE id IN (${marcas(ids.length)})`).bind(...ids).all()).results, por = new Map(r.map((p) => [p.id, p]));
    items = ids.map((id) => por.get(id)).filter(Boolean).map((p) => { const x = paperPublico(p); return { id: x.id, tipo: "paper", titulo: x.titulo, resumen: x.en_una_frase || "", url: x.url, imagen: x.imagen, publicado: new Date((p.listo || p.creado) || Date.now()).toISOString(), fuente: { medio: x.revista || "Paper", url_original: x.doi ? "https://doi.org/" + x.doi : null }, cita: x.cita }; });
  } else if (ids.length) {
    const r = (await db.prepare(`SELECT ${COLS}, ${FIRMA} FROM articulos a WHERE a.id IN (${marcas(ids.length)})`).bind(...ids).all()).results, por = new Map(r.map((a) => [a.id, a]));
    items = ids.map((id) => por.get(id)).filter(Boolean).map((a) => ({ tipo: "noticia", ...notaPublica(a) })).sort((x, y) => y.publicado.localeCompare(x.publicado)).slice(0, lim);
  }
  return { tipo, clave, nombre: await nombreDe(env, tipo, clave, dado), url: BASE + TIPOS[tipo].u(clave), items, atribucion: ATRIBUCION };
}

// ── 1 · El recuadro para insertar ────────────────────────────────────────────
export const altoRecuadro = (n) => 64 + Math.min(10, Math.max(1, n)) * 84 + 46;
export async function recuadro(env, ctx, url) {
  const cache = caches.default, llave = new Request(url.toString());
  const ya = await cache.match(llave); if (ya) return ya;
  const q = url.searchParams, n = Math.min(10, Math.max(1, Number(q.get("n")) || 5)), tema = ["claro", "oscuro"].includes(q.get("tema")) ? q.get("tema") : "auto";
  const l = await listaDe(env, q.get("tipo"), q.get("clave") || "", n, q.get("nombre"));
  if (!l) return new Response("No existe", { status: 404 });
  const utm = (u) => u + (u.includes("?") ? "&" : "?") + "utm_source=recuadro";
  const hace = (iso) => { const m = Math.round((Date.now() - new Date(iso)) / 60000); if (m < 60) return "hace " + Math.max(1, m) + " min"; const h = Math.round(m / 60); if (h < 24) return "hace " + h + " h"; const d = Math.round(h / 24); return "hace " + d + (d === 1 ? " día" : " días"); };
  const claro = ":root{--bg:#fff;--tx:#0b0c10;--te:#5b6070;--bo:#e6e7ec;--hv:#f5f6f8}", oscuro = ":root{--bg:#111318;--tx:#f2f3f5;--te:#9aa0ad;--bo:#262a33;--hv:#1a1d24}";
  const colores = tema === "claro" ? claro : tema === "oscuro" ? oscuro : claro + "@media(prefers-color-scheme:dark){" + oscuro + "}";
  const r = new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="${tema === "claro" ? "light" : tema === "oscuro" ? "dark" : "light dark"}"><base target="_blank"><title>${esc(l.nombre)} · ${NOMBRE}</title>
<style>${colores}*{box-sizing:border-box}html,body{margin:0;background:transparent;font:14px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.r{border:1px solid var(--bo);border-radius:14px;background:var(--bg);color:var(--tx);overflow:hidden}
.c{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-bottom:1px solid var(--bo)}.c a{color:var(--tx);text-decoration:none;font-weight:700;font-size:15px}.c small{color:var(--te);font-size:11.5px;white-space:nowrap}
.c i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#f59e0b;margin-right:8px;vertical-align:1px}
ul{list-style:none;margin:0;padding:0}li a{display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center;height:84px;padding:10px 14px;color:var(--tx);text-decoration:none;border-bottom:1px solid var(--bo)}li a:hover{background:var(--hv)}
li .f{width:64px;height:64px;border-radius:10px;background:#0b0c10 center/cover no-repeat}li .f.no{background:linear-gradient(135deg,#f59e0b33,#2A89FB33)}
li b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;font-weight:600}li small{display:block;color:var(--te);font-size:12px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;font-size:12.5px}.p a{color:var(--te);text-decoration:none}.p a.m{color:#f59e0b;font-weight:600}
.v{padding:24px 14px;color:var(--te);text-align:center}</style></head><body><div class="r">
<div class="c"><a href="${esc(utm(l.url))}"><i></i>${esc(l.nombre)}</a><small>Lo más nuevo</small></div>
${l.items.length ? `<ul>${l.items.map((x) => `<li><a href="${esc(utm(x.url))}"><span class="f${x.imagen ? "" : " no"}"${x.imagen ? ` style="background-image:url('${esc(x.imagen)}')"` : ""}></span><span><b>${esc(x.titulo)}</b><small>${esc(x.fuente?.medio || "")} · ${hace(x.publicado)}</small></span></a></li>`).join("")}</ul>` : `<p class="v">Pronto habrá noticias aquí.</p>`}
<div class="p"><a href="${esc(utm(BASE))}">${NOMBRE}</a><a class="m" href="${esc(utm(l.url))}">Ver más →</a></div>
</div></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300", "content-security-policy": "frame-ancestors *", "access-control-allow-origin": "*" } });
  if (l.items.length) ctx.waitUntil(cache.put(llave, r.clone()));   // vacío no se guarda: que se llene en cuanto haya
  return r;
}

// ── 2 · Webhooks ─────────────────────────────────────────────────────────────
const TOPE = 25, CADA_INSTANTE = 10 * 60e3, CADA_DIA = 20 * 36e5, FALLAS_MAX = 30;
const horaMx = (t = Date.now()) => (new Date(t).getUTCHours() + 18) % 24;
const azar = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
async function firma(secreto, cuerpo) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return "sha256=" + [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(cuerpo)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function urlValida(u) {
  try {
    const x = new URL(String(u || "").trim());
    if (x.protocol !== "https:" || x.username || x.password || String(u).length > 600) return null;
    const h = x.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal") || /^[\d.]+$/.test(h) || h.includes(":") || h.endsWith("capitaltorreon.com")) return null;
    return x.toString();
  } catch { return null; }
}
// El mensaje: JSON para máquinas, y «text»/«content» para que Slack, Google Chat y Discord lo publiquen solos
function mensaje(g, l, evento) {
  const n = l.items.length;
  const enc = evento === "prueba" ? `Webhook conectado: ${l.nombre} · ${NOMBRE}. Así te van a llegar las novedades:` : `${n} ${n === 1 ? "novedad" : "novedades"} de ${l.nombre} · ${NOMBRE}`;
  let texto = enc + "\n" + l.items.slice(0, 8).map((x) => `• ${x.titulo} — ${x.url}`).join("\n");
  if (texto.length > 1900) texto = texto.slice(0, 1890) + "…";
  return { evento, id: g.id, fuente: NOMBRE, sigue: { tipo: l.tipo, clave: l.clave, nombre: l.nombre, url: l.url }, total: n, noticias: l.items, enviado: new Date().toISOString(), text: texto, content: texto, atribucion: ATRIBUCION };
}
async function entregar(env, g, l, evento) {
  const cuerpo = JSON.stringify(mensaje(g, l, evento));
  let estado = 0;
  try {
    const r = await fetch(g.url, { method: "POST", headers: { "content-type": "application/json", "user-agent": "NoticiasCapitalTorreon-Webhook/1.0 (+" + BASE + "/llms.txt)", "x-noticias-evento": evento, "x-noticias-id": g.id, "x-noticias-firma": await firma(g.secreto, cuerpo) }, body: cuerpo, redirect: "manual", signal: AbortSignal.timeout(8000) });
    estado = r.status;
  } catch { estado = 0; }
  const ok = estado >= 200 && estado < 300;
  await env.DB.prepare("UPDATE ganchos SET ultimo = ?, ultimo_t = ?, fallas = CASE WHEN ? THEN 0 ELSE fallas + 1 END, activo = CASE WHEN fallas + 1 >= ? AND NOT ? THEN 0 ELSE activo END WHERE id = ?").bind(estado, Date.now(), ok ? 1 : 0, FALLAS_MAX, ok ? 1 : 0, g.id).run().catch(() => null);
  return { ok, estado };
}
const publico = (g) => ({ id: g.id, tipo: g.tipo, clave: g.clave, nombre: g.nombre, url: g.url, frecuencia: g.frecuencia, activo: !!g.activo, creado: g.creado, ultimo: g.ultimo, ultimo_t: g.ultimo_t, fallas: g.fallas });

// /api/ganchos: los webhooks de la persona (necesita su cuenta: así los puede ver y quitar desde cualquier equipo)
export async function ganchosApi(env, quien, metodo, url, cuerpo) {
  const db = env.DB;
  if (metodo === "GET") {
    if (!quien.cuenta) return { lista: [], entra: true };
    const t = url.searchParams.get("tipo"), c = url.searchParams.get("clave");
    const r = t ? await db.prepare("SELECT * FROM ganchos WHERE quien = ? AND tipo = ? AND clave = ? ORDER BY creado DESC").bind(quien.id, t, c || "").all() : await db.prepare("SELECT * FROM ganchos WHERE quien = ? ORDER BY creado DESC").bind(quien.id).all();
    return { lista: r.results.map(publico) };
  }
  if (!quien.cuenta) return { error: "entra" };
  const d = cuerpo || {};
  if (d.accion === "quitar" || d.accion === "probar" || d.accion === "activa") {
    const g = await db.prepare("SELECT * FROM ganchos WHERE id = ? AND quien = ?").bind(String(d.id || ""), quien.id).first();
    if (!g) return { error: "no" };
    if (d.accion === "quitar") { await db.prepare("DELETE FROM ganchos WHERE id = ?").bind(g.id).run(); return { ok: true }; }
    if (d.accion === "activa") { await db.prepare("UPDATE ganchos SET activo = ?, fallas = 0 WHERE id = ?").bind(d.on ? 1 : 0, g.id).run(); return { ok: true }; }
    const l = await listaDe(env, g.tipo, g.clave, 3, g.nombre);
    return { prueba: await entregar(env, g, l, "prueba") };
  }
  if (!valido(d.tipo, d.clave)) return { error: "no-valida" };
  const destino = urlValida(d.url);
  if (!destino) return { error: "url", mensaje: "Pon una URL https de tu servidor o de Zapier, Make, n8n, Slack, Discord o Google Chat." };
  const n = await db.prepare("SELECT COUNT(*) AS n FROM ganchos WHERE quien = ?").bind(quien.id).first();
  if ((n?.n || 0) >= TOPE) return { error: "tope", tope: TOPE };
  const l = await listaDe(env, d.tipo, d.clave, 3, d.nombre);
  const g = { id: "wh_" + azar(10), quien: quien.id, tipo: d.tipo, clave: d.clave, nombre: l.nombre, url: destino, secreto: "whsec_" + azar(20), frecuencia: d.frecuencia === "dia" ? "dia" : "instante", creado: Date.now() };
  await db.prepare("INSERT INTO ganchos (id, quien, tipo, clave, nombre, url, secreto, frecuencia, creado, enviado, activo, fallas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)").bind(g.id, g.quien, g.tipo, g.clave, g.nombre, g.url, g.secreto, g.frecuencia, g.creado, g.creado).run();
  const prueba = await entregar(env, g, l, "prueba");
  return { ok: true, gancho: publico({ ...g, activo: 1, fallas: prueba.ok ? 0 : 1, ultimo: prueba.estado }), secreto: g.secreto, prueba };
}

// El reloj (cada 5 min): al instante = cada 10 min; diario = una vez en la mañana de México
export async function enviarGanchos(env, ahora = Date.now()) {
  const db = env.DB, h = horaMx(ahora), manana = h >= 7 && h < 10;
  const r = (await db.prepare(`SELECT * FROM ganchos WHERE activo = 1 AND ((frecuencia = 'instante' AND enviado < ?) ${manana ? "OR (frecuencia = 'dia' AND enviado < ?)" : ""}) ORDER BY enviado LIMIT 60`).bind(ahora - CADA_INSTANTE, ...(manana ? [ahora - CADA_DIA] : [])).all().catch(() => ({ results: [] }))).results;
  let enviados = 0;
  for (let i = 0; i < r.length; i += 10) await Promise.all(r.slice(i, i + 10).map(async (g) => {
    const l = await (g.tipo === "edicion" ? edicionDe(env, g.clave, g.enviado) : listaDe(env, g.tipo, g.clave, 20, g.nombre, g.enviado)).catch(() => null);
    await db.prepare("UPDATE ganchos SET enviado = ? WHERE id = ?").bind(ahora, g.id).run();
    if (l && l.items.length && (await entregar(env, g, l, "noticias")).ok) enviados++;
  }));
  return enviados;
}

// ── Los avisos de un agente: la edición personal de su persona, a su servidor ──
// RLR · Lo que el motor calificó para esa persona (pasa el corte) desde la última entrega
async function edicionDe(env, quien, desde = 0, n = 20) {
  const r = await env.DB.prepare(`SELECT ${COLS}, ${FIRMA} FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND u.puntaje >= ? AND COALESCE(u.voto, 0) >= 0 AND a.titulo IS NOT NULL AND u.creado > ? AND a.publicado > ? ORDER BY u.puntaje DESC, a.publicado DESC LIMIT ?`)
    .bind(quien, CORTE, desde, Date.now() - 2 * 864e5, n).all();
  return { tipo: "edicion", clave: quien, nombre: "Edición personal", url: BASE, items: r.results.map((a) => ({ tipo: "noticia", ...notaPublica(a) })), atribucion: ATRIBUCION };
}
export async function ganchoDeAgente(env, quien, d = {}) {
  const db = env.DB, accion = d.accion || (d.url ? "alta" : "lista");
  if (accion === "lista") return { avisos: (await db.prepare("SELECT * FROM ganchos WHERE quien = ? AND tipo = 'edicion' ORDER BY creado DESC").bind(quien).all()).results.map(publico) };
  if (accion === "quitar") { await db.prepare("DELETE FROM ganchos WHERE id = ? AND quien = ? AND tipo = 'edicion'").bind(String(d.id || ""), quien).run(); return { ok: true }; }
  const destino = urlValida(d.url);
  if (!destino) return { error: "url: pon una URL https de tu servidor (o de Zapier, Make, n8n, Slack, Discord o Google Chat)." };
  const n = await db.prepare("SELECT COUNT(*) AS n FROM ganchos WHERE quien = ?").bind(quien).first();
  if ((n?.n || 0) >= 5) return { error: "Ya tiene 5 avisos. Quita uno con accion «quitar»." };
  const g = { id: "wh_" + azar(10), quien, tipo: "edicion", clave: quien, nombre: "Edición personal", url: destino, secreto: "whsec_" + azar(20), frecuencia: d.frecuencia === "instante" ? "instante" : "dia", creado: Date.now() };
  await db.prepare("INSERT INTO ganchos (id, quien, tipo, clave, nombre, url, secreto, frecuencia, creado, enviado, activo, fallas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)").bind(g.id, g.quien, g.tipo, g.clave, g.nombre, g.url, g.secreto, g.frecuencia, g.creado, g.creado).run();
  const l = await edicionDe(env, quien, 0, 3), prueba = await entregar(env, g, l, "prueba");
  return { ok: true, aviso: publico({ ...g, activo: 1, fallas: prueba.ok ? 0 : 1, ultimo: prueba.estado }), secreto: g.secreto, prueba,
    como_verificar: "Cada envío trae la cabecera x-noticias-firma: «sha256=» más el HMAC-SHA256 del cuerpo con tu secreto, en hexadecimal.", frecuencia: g.frecuencia === "dia" ? "Una vez al día, en la mañana de México." : "Cada 10 minutos, si hay algo nuevo." };
}
