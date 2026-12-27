// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · «Llévalo a tu sitio»: cada tema, medio, periodista, autor, universidad y tema de papers
// se puede llevar a cualquier sitio, de tres formas (todas con la liga de regreso a cada nota):
//   1 · Recuadro   /insertar/lista?tipo=&clave=&n=&tema=   un iframe que se actualiza solo
//   2 · Webhook    cada que hay algo nuevo, se manda en JSON a la URL que se dé (Zapier, Make, n8n, Slack, Discord,
//                  Google Chat o un servidor propio). Sin cuenta: POST /api/v1/webhooks. Va firmado con el estándar
//                  Standard Webhooks, cada noticia llega una sola vez y lo que falla se reintenta (src/webhooks.js).
//   3 · RSS / JSON Feed / API   /rss.xml?tipo=&clave=  ·  /feed.json?tipo=&clave=  ·  /api/v1/lista?tipo=&clave=
// ─────────────────────────────────────────────────────────────────────────────
import { TIPOS } from "./suscripciones.js";
import { BASE, ATRIBUCION, COLS, FIRMA, notaPublica, paperPublico, fts } from "./abierto.js";
import { CORTE, PORTADA } from "./puntaje.js";
import { nuevoSecreto, nuevoId, cabecerasFirma, urlValida, chatDe, cuerpoChat, esperaTras, frecuenciaDe, INTENTOS_MAX, FALLAS_MAX, CADA } from "./webhooks.js";

const _RLR = "Ricardo López Reyero";
const NOMBRE = "Noticias CapitalTorreon";
const DE_PAPERS = new Set(["autor", "lugar", "ptema"]);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const limpio = (s, n = 90) => String(s || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const marcas = (n) => Array(n).fill("?").join(",");
// Además de lo que se sigue en el sitio, por webhook, RSS y API también se puede pedir una búsqueda, lo más importante o todo
const DE_FUERA = {
  busqueda: { ok: (k) => !!fts(k), u: (k) => "/buscar?q=" + encodeURIComponent(k), nombre: (k) => "«" + limpio(k, 80) + "»",
    nuevas: (db, k, desde, n) => db.prepare("SELECT a.id FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.creado > ? AND a.publicado > ? - 3 * 86400000 ORDER BY a.creado DESC LIMIT ?").bind(`{titulo resumen} : (${fts(k)})`, desde, desde, n).all().then((x) => x.results) },
  portada: { ok: (k) => k === "hoy", u: () => "/", nombre: () => "Lo más importante",
    nuevas: (db, k, desde, n) => db.prepare("SELECT a.id FROM afinidad p JOIN articulos a ON a.id = p.art WHERE p.quien = ? AND p.puntaje >= ? AND a.importante IS NOT NULL AND p.creado > ? AND a.publicado > ? ORDER BY p.puntaje DESC, a.publicado DESC LIMIT ?").bind(PORTADA, CORTE, desde, Date.now() - 2 * 864e5, n).all().then((x) => x.results) },
  // exacto: se pide justo desde la última entrega, en el orden en que cada nota quedó lista
  todo: { ok: (k) => k === "todo", u: () => "/", nombre: () => "Todas las noticias", exacto: true,
    recientes: (db, k, n) => db.prepare("SELECT a.id FROM articulos a WHERE a.importante IS NOT NULL AND a.titulo IS NOT NULL AND ABS(a.lista) > ? ORDER BY ABS(a.lista) DESC LIMIT ?").bind(Date.now() - 2 * 864e5, n).all().then((x) => x.results),
    nuevas: (db, k, desde, n) => db.prepare("SELECT a.id FROM articulos a WHERE a.importante IS NOT NULL AND a.titulo IS NOT NULL AND ABS(a.lista) > ? ORDER BY ABS(a.lista) LIMIT ?").bind(desde || Date.now() - 6 * 36e5, n).all().then((x) => x.results) },
};
const tipoDe = (t) => (Object.hasOwn(TIPOS, t) ? TIPOS[t] : Object.hasOwn(DE_FUERA, t) ? DE_FUERA[t] : null);
export const TIPOS_ABIERTOS = ["tema", "fino", "medio", "reportero", "empresa", "historia", "busqueda", "portada", "todo", "autor", "lugar", "ptema"];
export const valido = (tipo, clave) => !!tipoDe(tipo) && typeof clave === "string" && clave.length > 0 && clave.length <= 90 && tipoDe(tipo).ok(clave);

async function nombreDe(env, tipo, clave, dado) {
  const f = tipoDe(tipo).nombre && tipoDe(tipo).nombre(clave); if (f) return f;
  const db = env.DB;
  const r = tipo === "medio" ? await db.prepare("SELECT fuente AS n FROM articulos WHERE dominio = ? AND fuente IS NOT NULL LIMIT 1").bind(clave).first().catch(() => null)
    : tipo === "reportero" ? await db.prepare("SELECT nombre AS n FROM reporteros WHERE id = ?").bind(clave).first().catch(() => null)
    : tipo === "empresa" ? await db.prepare("SELECT nombre AS n FROM marcas_sitios WHERE clave = ?").bind(clave).first().catch(() => null)
    : tipo === "autor" ? await db.prepare("SELECT nombre AS n FROM papers_autores WHERE slug = ? LIMIT 1").bind(clave).first().catch(() => null) : null;
  return limpio(String(r?.n || "").split(" · ")[0]) || limpio(dado) || clave;
}

// Las fichas públicas de una lista de ids, en el mismo orden
async function itemsDe(env, tipo, ids) {
  const db = env.DB;
  if (!ids.length) return [];
  if (DE_PAPERS.has(tipo)) {
    const r = (await db.prepare(`SELECT * FROM papers WHERE id IN (${marcas(ids.length)})`).bind(...ids).all()).results, por = new Map(r.map((p) => [p.id, p]));
    return ids.map((id) => por.get(id)).filter(Boolean).map((p) => { const x = paperPublico(p); return { id: x.id, tipo: "paper", titulo: x.titulo, resumen: x.en_una_frase || "", url: x.url, imagen: x.imagen, publicado: new Date((p.listo || p.creado) || Date.now()).toISOString(), fuente: { medio: x.revista || "Paper", url_original: x.doi ? "https://doi.org/" + x.doi : null }, cita: x.cita }; });
  }
  const r = (await db.prepare(`SELECT ${COLS}, ${FIRMA} FROM articulos a WHERE a.id IN (${marcas(ids.length)})`).bind(...ids).all()).results, por = new Map(r.map((a) => [a.id, a]));
  return ids.map((id) => por.get(id)).filter(Boolean).map((a) => ({ tipo: "noticia", ...notaPublica(a) }));
}
// Lo más nuevo de algo, ya con imagen, resumen y fuente (recuadro, RSS, API y la prueba de un webhook)
export async function listaDe(env, tipo, clave, n = 10, dado, desde = 0) {
  if (!valido(tipo, clave)) return null;
  const lim = Math.min(40, Math.max(1, Number(n) || 10)), db = env.DB, T = tipoDe(tipo);
  // Sin «desde»: lo mejor de los últimos 3 días; si no hubo nada, lo último que haya
  const pide = DE_PAPERS.has(tipo) ? lim : Math.min(60, lim * 3);   // de noticias se piden de más para quedarse con las de fecha más reciente
  let filas = T.recientes ? await T.recientes(db, clave, pide).catch(() => []) : !desde && !DE_PAPERS.has(tipo) ? await T.nuevas(db, clave, Date.now() - 3 * 864e5, pide).catch(() => []) : [];
  if (!filas.length && !T.recientes) filas = await T.nuevas(db, clave, desde, pide).catch(() => []);
  let items = await itemsDe(env, tipo, filas.map((x) => x.id).filter(Boolean));
  if (!DE_PAPERS.has(tipo)) items = items.sort((x, y) => y.publicado.localeCompare(x.publicado)).slice(0, lim);
  return { tipo, clave, nombre: await nombreDe(env, tipo, clave, dado), url: BASE + T.u(clave), items, atribucion: ATRIBUCION };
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
// Tres promesas: cada noticia llega una sola vez; si el servidor del otro lado falla, se reintenta el mismo mensaje (mismo id)
// hasta ocho veces en dos días; y todo lo que salió queda en una bitácora que se puede consultar y reenviar.
const TOPE = 25, TOPE_URL = 10, TOPE_ABIERTOS = 5000, MARGEN = 3 * 36e5, VISTOS_MAX = 600, POR_MENSAJE = 20;
const agente = () => "NoticiasCapitalTorreon-Webhook/2.0 (+" + BASE + "/api)";   // se arma al usarse: BASE llega de un módulo que también importa a este
const horaMx = (t = Date.now()) => (new Date(t).getUTCHours() + 18) % 24;
const leer = (s) => { try { return JSON.parse(s || "null"); } catch { return null; } };
const CUANDO = { instante: "En cuanto hay algo nuevo (se revisa cada 5 minutos).", hora: "Una vez por hora, si hay algo nuevo.", dia: "Una vez al día, en la mañana de México." };

// El mensaje. A Slack, Discord y Google Chat les llega solo el texto; a los demás, el JSON completo y firmado
function cuerpoDe(g, l, evento, id, ahora) {
  const n = l.items.length;
  const enc = evento === "prueba" ? `Webhook conectado: ${l.nombre} · ${NOMBRE}. Así te van a llegar las novedades:` : `${n} ${n === 1 ? "novedad" : "novedades"} de ${l.nombre} · ${NOMBRE}`;
  let texto = enc + "\n" + l.items.slice(0, 8).map((x) => `• ${x.titulo} — ${x.url}`).join("\n");
  if (texto.length > 1900) texto = texto.slice(0, 1890) + "…";
  const chat = chatDe(g.url);
  return chat ? cuerpoChat(chat, texto) : JSON.stringify({ id, evento, creado: new Date(ahora).toISOString(), webhook: g.id, fuente: NOMBRE, sigue: { tipo: l.tipo, clave: l.clave, nombre: l.nombre, url: l.url }, total: n, noticias: l.items, texto, atribucion: ATRIBUCION });
}
// Un intento. Dice si llegó, qué contestó y cuánto tardó
async function intento(g, id, cuerpo, evento) {
  const t0 = Date.now(); let estado = 0;
  try {
    const firma = chatDe(g.url) ? {} : { ...(await cabecerasFirma(g.secreto, id, cuerpo)), "x-noticias-evento": evento, "x-noticias-webhook": g.id };
    const r = await fetch(g.url, { method: "POST", headers: { "content-type": "application/json", "user-agent": agente(), ...firma }, body: cuerpo, redirect: "manual", signal: AbortSignal.timeout(10000) });
    estado = r.status; await r.body?.cancel().catch(() => {});
  } catch { estado = 0; }
  return { ok: estado >= 200 && estado < 300, estado, ms: Date.now() - t0 };
}
const porQue = (r) => (r.estado ? `Tu URL contestó ${r.estado}.` : "Tu URL no contestó en 10 segundos.") + " Tiene que contestar 200 (o cualquier 2xx) a un POST con JSON.";
const publico = (g) => ({ id: g.id, tipo: g.tipo, clave: g.clave, nombre: g.nombre, url: g.url, frecuencia: g.frecuencia, activo: !!g.activo, estado: !g.activo ? "en pausa" : g.pendiente ? "reintentando" : "activo",
  creado: g.creado, ultimo: g.ultimo ?? null, ultimo_t: g.ultimo_t ?? null, fallas: g.fallas || 0 });

// Lo que ya vio no se le repite. Al crearlo se anota lo que ya había, para que solo le llegue lo que salga después
const candidatas = async (env, g, desde) => (g.tipo === "edicion" ? (await edicionDe(env, g.clave, desde, 200)).items : await tipoDe(g.tipo).nuevas(env.DB, g.clave, desde, 200).catch(() => [])).map((x) => x.id).filter(Boolean);
async function novedades(env, g, ahora) {
  const T = tipoDe(g.tipo), vistos = new Set(leer(g.vistos) || []);
  // Se mira un poco hacia atrás (una nota puede quedar lista después de llegar); si estuvo caído, hasta un día
  const desde = T?.exacto ? g.enviado : Math.max(g.enviado - MARGEN, ahora - 27 * 36e5);
  const todos = (await candidatas(env, g, desde)).filter((id) => !vistos.has(id)), ids = todos.slice(0, POR_MENSAJE);
  let items = g.tipo === "edicion" ? await itemsDe(env, "tema", ids) : await itemsDe(env, g.tipo, ids);
  if (!DE_PAPERS.has(g.tipo)) items = items.sort((x, y) => y.publicado.localeCompare(x.publicado));
  return { l: { tipo: g.tipo, clave: g.tipo === "edicion" ? "" : g.clave, nombre: g.nombre, url: g.tipo === "edicion" ? BASE : BASE + T.u(g.clave), items }, ids: items.map((x) => x.id), todos, quedan: g.frecuencia === "instante" && todos.length > ids.length };
}

// Alta: primero la prueba. Si la URL no contesta bien, no se crea
async function alta(env, { quien, tipo, clave, nombre, url, frecuencia }) {
  const db = env.DB, ahora = Date.now(), destino = urlValida(url);
  if (!destino) return { error: "url", mensaje: "Pon una URL https de tu servidor o de Zapier, Make, n8n, Slack, Discord o Google Chat." };
  if (tipo !== "edicion" && !valido(tipo, clave)) return { error: "no-valida", mensaje: "No conozco eso que quieres seguir. tipo: " + TIPOS_ABIERTOS.join(", ") + "." };
  const g = { id: nuevoId("wh"), quien, tipo, clave, url: destino, secreto: nuevoSecreto(), frecuencia: frecuenciaDe(frecuencia), creado: ahora, enviado: ahora, activo: 1, fallas: 0, pendiente: 0 };
  const l = tipo === "edicion" ? await edicionDe(env, clave, 0, 3) : await listaDe(env, tipo, clave, 3, nombre);
  g.nombre = l.nombre;
  const ev = nuevoId("ev", 12), cuerpo = cuerpoDe(g, l, "prueba", ev, ahora), prueba = await intento(g, ev, cuerpo, "prueba");
  if (!prueba.ok) return { error: "prueba", mensaje: porQue(prueba), prueba };
  const vistos = tipoDe(tipo)?.exacto ? [] : (await candidatas(env, g, ahora - MARGEN).catch(() => [])).slice(0, VISTOS_MAX);
  await db.batch([
    db.prepare("INSERT INTO ganchos (id, quien, tipo, clave, nombre, url, secreto, frecuencia, creado, enviado, activo, fallas, ultimo, ultimo_t, proximo, pendiente, vistos) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, 0, ?)")
      .bind(g.id, g.quien, g.tipo, g.clave, g.nombre, g.url, g.secreto, g.frecuencia, ahora, ahora, prueba.estado, ahora, g.frecuencia === "hora" ? ahora + CADA.hora : ahora, JSON.stringify(vistos)),   // al instante: desde la siguiente revisión (antes de 5 minutos); el diario, en la siguiente mañana
    db.prepare("INSERT INTO ganchos_entregas (id, gancho, evento, creado, n, intentos, estado, ms, ok, ultimo, cuerpo) VALUES (?, ?, 'prueba', ?, ?, 1, ?, ?, 1, ?, ?)").bind(ev, g.id, ahora, l.items.length, prueba.estado, prueba.ms, ahora, cuerpo),
  ]);
  return { g: { ...g, ultimo: prueba.estado, ultimo_t: ahora }, secreto: g.secreto, prueba: { ...prueba, id: ev } };
}
// Una prueba a un webhook que ya existe: se manda, se anota y no se reintenta
async function probar(env, g) {
  const ahora = Date.now(), l = g.tipo === "edicion" ? await edicionDe(env, g.clave, 0, 3) : await listaDe(env, g.tipo, g.clave, 3, g.nombre);
  const ev = nuevoId("ev", 12), cuerpo = cuerpoDe(g, l, "prueba", ev, ahora), r = await intento(g, ev, cuerpo, "prueba");
  await env.DB.batch([
    env.DB.prepare("INSERT INTO ganchos_entregas (id, gancho, evento, creado, n, intentos, estado, ms, ok, ultimo, cuerpo) VALUES (?, ?, 'prueba', ?, ?, 1, ?, ?, ?, ?, ?)").bind(ev, g.id, ahora, l.items.length, r.estado, r.ms, r.ok ? 1 : 2, ahora, cuerpo),
    env.DB.prepare("UPDATE ganchos SET ultimo = ?, ultimo_t = ? WHERE id = ?").bind(r.estado, ahora, g.id),
  ]).catch(() => null);
  return { ...r, id: ev, ...(r.ok ? {} : { mensaje: porQue(r) }) };
}

// /api/ganchos: los webhooks de la persona (con su cuenta los ve y los quita desde cualquier equipo)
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
    if (d.accion === "quitar") { await quitar(db, g.id); return { ok: true }; }
    if (d.accion === "activa") { await db.prepare("UPDATE ganchos SET activo = ?, fallas = 0, proximo = ? WHERE id = ?").bind(d.on ? 1 : 0, Date.now(), g.id).run(); return { ok: true }; }
    return { prueba: await probar(env, g) };
  }
  const n = await db.prepare("SELECT COUNT(*) AS n FROM ganchos WHERE quien = ?").bind(quien.id).first();
  if ((n?.n || 0) >= TOPE) return { error: "tope", tope: TOPE };
  const r = await alta(env, { quien: quien.id, tipo: d.tipo, clave: d.clave, nombre: d.nombre, url: d.url, frecuencia: d.frecuencia });
  return r.error ? r : { ok: true, gancho: publico(r.g), secreto: r.secreto, prueba: r.prueba };
}
const quitar = (db, id) => db.batch([db.prepare("DELETE FROM ganchos WHERE id = ?").bind(id), db.prepare("DELETE FROM ganchos_entregas WHERE gancho = ?").bind(id)]);

// ── El reloj (cada 5 minutos) ────────────────────────────────────────────────
export async function enviarGanchos(env, ahora = Date.now()) {
  const db = env.DB, h = horaMx(ahora), manana = h >= 7 && h < 10 ? 1 : 0;
  const r = (await db.prepare("SELECT * FROM ganchos WHERE activo = 1 AND proximo <= ? AND (frecuencia != 'dia' OR pendiente = 1 OR ? = 1) ORDER BY proximo LIMIT 120").bind(ahora, manana).all().catch(() => ({ results: [] }))).results;
  let enviados = 0;
  for (let i = 0; i < r.length; i += 10) await Promise.all(r.slice(i, i + 10).map((g) => turno(env, g, ahora).then((ok) => { if (ok) enviados++; }).catch((e) => console.warn("webhook", g.id, e?.message || e))));
  // Una vez por hora: los cuerpos de más de tres días se sueltan, la bitácora de más de 30 se borra y los webhooks en pausa hace 60 días también
  if (new Date(ahora).getUTCMinutes() === 35) await db.batch([
    db.prepare("UPDATE ganchos_entregas SET cuerpo = NULL WHERE creado < ? AND cuerpo IS NOT NULL AND ok != 0").bind(ahora - 3 * 864e5),
    db.prepare("DELETE FROM ganchos_entregas WHERE creado < ?").bind(ahora - 30 * 864e5),
    db.prepare("DELETE FROM ganchos WHERE activo = 0 AND COALESCE(ultimo_t, creado) < ?").bind(ahora - 60 * 864e5),
  ]).catch(() => null);
  return enviados;
}
// El turno de un webhook: primero lo que quedó pendiente (el mismo mensaje); si no hay, lo nuevo
async function turno(env, g, ahora) {
  const db = env.DB;
  if (g.pendiente) {
    const e = await db.prepare("SELECT * FROM ganchos_entregas WHERE gancho = ? AND ok = 0 ORDER BY creado LIMIT 1").bind(g.id).first();
    if (e?.cuerpo) return cerrar(db, g, e, await intento(g, e.id, e.cuerpo, e.evento), ahora, false);
    await db.prepare("UPDATE ganchos SET pendiente = 0 WHERE id = ?").bind(g.id).run();
  }
  if (g.frecuencia !== "instante" && ahora - g.enviado < CADA[g.frecuencia] && g.enviado !== g.creado) { await db.prepare("UPDATE ganchos SET proximo = ? WHERE id = ?").bind(g.enviado + CADA[g.frecuencia], g.id).run(); return false; }
  const { l, ids, todos, quedan } = await novedades(env, g, ahora);
  if (!ids.length) { await db.prepare("UPDATE ganchos SET enviado = ?, proximo = ? WHERE id = ?").bind(ahora, ahora + CADA[g.frecuencia], g.id).run(); return false; }
  const id = nuevoId("ev", 12), cuerpo = cuerpoDe(g, l, "noticias.nuevas", id, ahora), enviado = quedan ? g.enviado : ahora;
  // Al instante, lo que no cupo sale en el siguiente mensaje; por hora o por día va solo lo mejor y lo demás se da por visto
  const vistos = [...(leer(g.vistos) || []), ...(g.frecuencia === "instante" ? ids : todos)].slice(-VISTOS_MAX);
  await db.batch([
    db.prepare("INSERT INTO ganchos_entregas (id, gancho, evento, creado, n, intentos, ok, cuerpo) VALUES (?, ?, 'noticias.nuevas', ?, ?, 0, 0, ?)").bind(id, g.id, ahora, ids.length, cuerpo),
    db.prepare("UPDATE ganchos SET pendiente = 1, vistos = ?, enviado = ? WHERE id = ?").bind(JSON.stringify(vistos), enviado, g.id),
  ]);
  return cerrar(db, { ...g, enviado }, { id, intentos: 0 }, await intento(g, id, cuerpo, "noticias.nuevas"), ahora, quedan);
}
// Se anota cómo le fue. Llegó: sigue su ritmo. No llegó: se espera cada vez más; al octavo intento se deja y, si ya van dos mensajes perdidos, se pone en pausa
async function cerrar(db, g, e, r, ahora, quedan) {
  const intentos = (e.intentos || 0) + 1, fallas = r.ok ? 0 : (g.fallas || 0) + 1, dejar = !r.ok && intentos >= INTENTOS_MAX, pausa = !r.ok && fallas >= FALLAS_MAX;
  const proximo = r.ok ? (quedan ? ahora : Math.max(ahora, g.enviado + CADA[g.frecuencia])) : dejar ? ahora : ahora + esperaTras(intentos) - 60e3;   // un minuto antes, para no perder la vuelta del reloj por segundos
  await db.batch([
    db.prepare("UPDATE ganchos_entregas SET intentos = ?, estado = ?, ms = ?, ultimo = ?, ok = ? WHERE id = ?").bind(intentos, r.estado, r.ms, ahora, r.ok ? 1 : dejar ? 2 : 0, e.id),
    db.prepare("UPDATE ganchos SET ultimo = ?, ultimo_t = ?, fallas = ?, pendiente = ?, activo = ?, proximo = ? WHERE id = ?").bind(r.estado, ahora, fallas, r.ok || dejar ? 0 : 1, pausa ? 0 : 1, proximo, g.id),
  ]);
  return r.ok;
}

// ── /api/v1/webhooks: para cualquiera, sin cuenta ────────────────────────────
// Se crea con una sola llamada. El secreto que se devuelve sirve para dos cosas: verificar la firma de lo que llega
// y administrar el webhook (verlo, probarlo, pausarlo, reenviar una entrega o quitarlo).
const RESULTADO = ["reintentando", "entregado", "abandonado"];
const entregaPublica = (e) => ({ id: e.id, evento: e.evento, creado: new Date(e.creado).toISOString(), noticias: e.n, intentos: e.intentos, respuesta: e.estado ?? null, ms: e.ms ?? null, resultado: RESULTADO[e.ok] || "reintentando", ultimo_intento: e.ultimo ? new Date(e.ultimo).toISOString() : null, se_puede_reenviar: !!e.tiene });
const detalle = (g) => ({ ...publico(g), creado: new Date(g.creado).toISOString(), ultimo_t: g.ultimo_t ? new Date(g.ultimo_t).toISOString() : null, cuando: CUANDO[g.frecuencia], sigue_url: g.tipo === "edicion" ? BASE : BASE + tipoDe(g.tipo).u(g.clave) });
const VERIFICA = { estandar: "Standard Webhooks (https://www.standardwebhooks.com): hay librerías para Node, Python, Go, Ruby, Java, PHP, Rust, C# y más.",
  cabeceras: ["webhook-id", "webhook-timestamp", "webhook-signature"],
  a_mano: "firma = «v1,» + base64( HMAC-SHA256( llave, id + «.» + timestamp + «.» + cuerpo ) ), donde llave = base64-decode de tu secreto sin «whsec_». Compárala con webhook-signature y rechaza si el timestamp tiene más de 5 minutos.",
  chats: "A Slack, Discord y Google Chat les llega solo el texto, listo para publicarse (sin firma)." };
export const GUIA_WEBHOOKS = () => ({
  que: "Te mandamos las noticias nuevas a tu URL en cuanto salen. Sin cuenta y gratis. La única regla: mencionarnos con la liga.",
  crear: { metodo: "POST", url: BASE + "/api/v1/webhooks", cuerpo: { url: "https://tu-servidor.com/noticias", q: "inteligencia artificial", frecuencia: "instante | hora | dia" },
    o_sigue_algo: { tipo: TIPOS_ABIERTOS.filter((x) => !["autor", "lugar", "ptema"].includes(x)).join(" | "), clave: "ia · nvidia · elpais.com · hoy · todo …" },
    ejemplo: `curl -X POST ${BASE}/api/v1/webhooks -H 'content-type: application/json' -d '{"url":"https://tu-servidor.com/noticias","q":"nvidia"}'`,
    nota: "Antes de crearlo mandamos una prueba: tu URL tiene que contestar 2xx. Sin «q» ni «tipo» recibes lo más importante del día." },
  administrar: { autorizacion: "Authorization: Bearer <tu secreto>", ver: "GET /api/v1/webhooks/<id>", probar: "POST /api/v1/webhooks/<id>/probar", reenviar: "POST /api/v1/webhooks/<id>/reenviar {entrega}", pausar: "POST /api/v1/webhooks/<id>/pausar", activar: "POST /api/v1/webhooks/<id>/activar", quitar: "DELETE /api/v1/webhooks/<id>" },
  promesas: ["Cada noticia te llega una sola vez.", "Si tu servidor falla, reintentamos el mismo mensaje (mismo id) 8 veces en 2 días: a los 5, 15 y 45 minutos, y a las 2, 6, 12 y 24 horas.", "Al volver te llega lo que se juntó del último día. Lo demás está en GET /api/v1/nuevas con tu cursor.", "Tras dos mensajes perdidos seguidos el webhook se pone en pausa; lo reactivas con /activar."],
  verificar: VERIFICA, frecuencias: CUANDO, guia: BASE + "/api", atribucion: ATRIBUCION,
});
const falla = (estado, codigo, error, extra = {}) => ({ estado, cuerpo: { error, codigo, guia: BASE + "/api#webhooks", ...extra } });
export async function webhooksApi(env, req, url, resto, pasa) {
  const db = env.DB, metodo = req.method, [id, accion] = resto.split("/");
  let c = {}; if (metodo === "POST") { try { c = (await req.json()) || {}; } catch { c = {}; } }
  if (!id) {
    if (metodo === "GET") return { estado: 200, cuerpo: GUIA_WEBHOOKS(), cache: 600 };
    if (metodo !== "POST") return falla(405, "metodo", "Usa POST con JSON para crear un webhook.");
    if (!(await pasa(10))) return falla(429, "demasiadas", "Demasiadas altas seguidas; espera un minuto.");
    const destino = urlValida(c.url);
    if (!destino) return falla(400, "url", "«url» tiene que ser una dirección https pública: la de tu servidor o la de Zapier, Make, n8n, Slack, Discord o Google Chat.");
    const sigue = c.sigue && typeof c.sigue === "object" ? c.sigue : c, q = typeof c.q === "string" ? c.q.trim() : "";
    const tipo = q ? "busqueda" : sigue.tipo ? String(sigue.tipo) : "portada", clave = q || (sigue.tipo ? String(sigue.clave ?? (sigue.tipo === "todo" ? "todo" : sigue.tipo === "portada" ? "hoy" : "")) : "hoy");
    if (tipo === "edicion" || !valido(tipo, clave)) return falla(400, "no_valida", "No conozco eso que quieres seguir.", { tipos: TIPOS_ABIERTOS, ejemplos: [{ q: "nvidia" }, { tipo: "tema", clave: "ia" }, { tipo: "empresa", clave: "nvidia" }, { tipo: "medio", clave: "elpais.com" }, { tipo: "portada" }, { tipo: "todo" }] });
    const [misma, abiertos] = await Promise.all([db.prepare("SELECT COUNT(*) AS n FROM ganchos WHERE url = ?").bind(destino).first(), db.prepare("SELECT COUNT(*) AS n FROM ganchos WHERE quien = 'api'").first()]);
    if ((misma?.n || 0) >= TOPE_URL) return falla(409, "tope_url", `Esa URL ya tiene ${TOPE_URL} webhooks. Quita alguno.`);
    if ((abiertos?.n || 0) >= TOPE_ABIERTOS) return falla(503, "lleno", "Por ahora no se pueden crear más webhooks. Usa GET /api/v1/nuevas con tu cursor.");
    const r = await alta(env, { quien: "api", tipo, clave, nombre: c.nombre, url: destino, frecuencia: c.frecuencia });
    if (r.error) return falla(r.error === "prueba" ? 422 : 400, r.error === "prueba" ? "prueba" : "no_valida", r.mensaje, r.prueba ? { prueba: r.prueba } : {});
    return { estado: 201, cuerpo: { ok: true, webhook: detalle(r.g), secreto: r.secreto, guarda_tu_secreto: "Solo se muestra esta vez. Con él verificas la firma y administras el webhook.", prueba: r.prueba, verificar: VERIFICA,
      administrar: { autorizacion: "Authorization: Bearer " + r.secreto, ver: `${BASE}/api/v1/webhooks/${r.g.id}`, quitar: `DELETE ${BASE}/api/v1/webhooks/${r.g.id}` }, atribucion: ATRIBUCION } };
  }
  const secreto = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim() || String(c.secreto || url.searchParams.get("secreto") || "");
  const g = /^wh_[0-9a-f]{8,40}$/.test(id) ? await db.prepare("SELECT * FROM ganchos WHERE id = ?").bind(id).first() : null;
  if (!g || !secreto || secreto !== g.secreto) return falla(g && !secreto ? 401 : 404, g && !secreto ? "sin_secreto" : "no_existe", g && !secreto ? "Manda tu secreto: Authorization: Bearer whsec_…" : "No existe ese webhook o el secreto no es el suyo.");
  if (!accion && metodo === "GET") {
    const e = (await db.prepare("SELECT id, evento, creado, n, intentos, estado, ms, ok, ultimo, cuerpo IS NOT NULL AS tiene FROM ganchos_entregas WHERE gancho = ? ORDER BY creado DESC LIMIT 30").bind(g.id).all()).results;
    return { estado: 200, cuerpo: { webhook: detalle(g), entregas: e.map(entregaPublica), proxima_revision: g.activo ? new Date(Math.max(g.proximo || 0, Date.now())).toISOString() : null } };
  }
  if ((!accion && metodo === "DELETE") || (accion === "quitar" && metodo === "POST")) { await quitar(db, g.id); return { estado: 200, cuerpo: { ok: true, quitado: g.id } }; }
  if (metodo !== "POST") return falla(405, "metodo", "Esa acción va con POST.");
  if (accion === "probar") { if (!(await pasa(5))) return falla(429, "demasiadas", "Demasiadas pruebas seguidas; espera un minuto."); const p = await probar(env, g); return { estado: p.ok ? 200 : 422, cuerpo: { ok: p.ok, prueba: p } }; }
  if (accion === "pausar" || accion === "activar") { await db.prepare("UPDATE ganchos SET activo = ?, fallas = 0, proximo = ? WHERE id = ?").bind(accion === "activar" ? 1 : 0, Date.now(), g.id).run(); return { estado: 200, cuerpo: { ok: true, estado: accion === "activar" ? "activo" : "en pausa" } }; }
  if (accion === "reenviar") {
    if (!(await pasa(5))) return falla(429, "demasiadas", "Demasiados reenvíos seguidos; espera un minuto.");
    const e = await db.prepare("SELECT * FROM ganchos_entregas WHERE id = ? AND gancho = ?").bind(String(c.entrega || c.id || ""), g.id).first();
    if (!e) return falla(404, "no_existe", "No existe esa entrega. Míralas con GET /api/v1/webhooks/" + g.id);
    if (!e.cuerpo) return falla(410, "vencida", "Esa entrega tiene más de tres días y ya no se guarda. Pide lo que te falte con GET /api/v1/nuevas.");
    const r = await intento(g, e.id, e.cuerpo, e.evento), ahora = Date.now();
    await db.batch([db.prepare("UPDATE ganchos_entregas SET intentos = intentos + 1, estado = ?, ms = ?, ultimo = ?, ok = CASE WHEN ? THEN 1 ELSE ok END WHERE id = ?").bind(r.estado, r.ms, ahora, r.ok ? 1 : 0, e.id),
      ...(r.ok && e.ok === 0 ? [db.prepare("UPDATE ganchos SET pendiente = 0, fallas = 0, proximo = ? WHERE id = ?").bind(ahora, g.id)] : [])]);
    return { estado: r.ok ? 200 : 422, cuerpo: { ok: r.ok, entrega: e.id, respuesta: r.estado || null, ms: r.ms, ...(r.ok ? {} : { mensaje: porQue(r) }) } };
  }
  return falla(404, "no_existe", "No conozco esa acción. Hay: probar, reenviar, pausar, activar y quitar.");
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
  if (accion === "quitar") { const g = await db.prepare("SELECT id FROM ganchos WHERE id = ? AND quien = ? AND tipo = 'edicion'").bind(String(d.id || ""), quien).first(); if (g) await quitar(db, g.id); return { ok: true }; }
  const n = await db.prepare("SELECT COUNT(*) AS n FROM ganchos WHERE quien = ?").bind(quien).first();
  if ((n?.n || 0) >= 5) return { error: "Ya tiene 5 avisos. Quita uno con accion «quitar»." };
  const r = await alta(env, { quien, tipo: "edicion", clave: quien, url: d.url, frecuencia: d.frecuencia === "instante" ? "instante" : d.frecuencia === "hora" ? "hora" : "dia" });
  if (r.error) return { error: r.mensaje };
  return { ok: true, aviso: publico(r.g), secreto: r.secreto, prueba: r.prueba, como_verificar: VERIFICA.a_mano, administrar: `${BASE}/api/v1/webhooks/${r.g.id} con Authorization: Bearer <secreto>`, frecuencia: CUANDO[r.g.frecuencia] };
}
