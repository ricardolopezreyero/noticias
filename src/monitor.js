// RLR · Ricardo López Reyero · Noticias CapitalTorreon · 19-dic-2026
// El monitor público (/monitor): «que todo mundo pueda ver las métricas… si todo mundo oculta sus datos, aquí están
// expuestos… todo real». Cuántas noticias, papers, medios, reporteros y centros hay; lo que entra cada día; quién
// escribe más; la historia que más medios contaron; los temas; y la gente: visitas, de dónde llegan, corazones,
// compartidas y minutos. Pensado para la pantalla grande de la oficina. Vive solo aquí: noticias.capitaltorreon.com/monitor.
//
// Lo pesado (contar 45 mil notas, agrupar historias) lo hace el reloj y deja una foto; la página solo la lee.
// De las visitas solo se guardan cuentas por día: nada que identifique a nadie.

import { clavesDe, agrupar } from "./puntaje.js";
import { esPersona } from "./reporteros.js";
import { bandera, NOMBRE_PAIS } from "./paises.js";
import { PAISES } from "./lugar.js";
import { TEMAS } from "./fuentes.js";
import { visibleHasta } from "./sitios.js";
import { cuentasDeTemas, conPagina } from "./temas-finos.js";
import { PULSO_JS } from "./pulso.js";
import { cuentasAgentes } from "./platica.js";
import { cuentasSala } from "./sala.js";
import { cuentasHotel } from "./hotel.js";

const DIA = 864e5, LOCAL = 6 * 3600e3;                         // Torreón: UTC−6, sin horario de verano
const BASE = "https://noticias.capitaltorreon.com";
const diaDe = (t) => new Date(t - LOCAL).toISOString().slice(0, 10);
const SQL_DIA = (c) => `date((${c} - ${LOCAL}) / 1000, 'unixepoch')`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cifra = (n) => Number(n || 0).toLocaleString("es-MX");
const VISIBLES = "estado IN ('explicado','ilustrado','listo')";
const DIAS_SERIE = 90;

// ---------- Las visitas: robots (del lado del servidor) y personas (un aviso chiquito desde la página) ----------
const ROBOTS = [
  [/googlebot|google-inspectiontool|googleother|storebot-google|adsbot-google/i, "google"],
  [/bingbot|bingpreview|msnbot|adidxbot/i, "bing"],
  [/gptbot|chatgpt-user|oai-searchbot|claudebot|claude-user|claude-searchbot|anthropic-ai|perplexitybot|perplexity-user|meta-externalagent|ccbot|bytespider|amazonbot|duckassistbot|google-extended|cohere-ai|mistralai/i, "ia"],
  [/facebookexternalhit|facebookcatalog|whatsapp|twitterbot|linkedinbot|telegrambot|discordbot|slackbot|skypeuripreview|pinterestbot|redditbot|embedly|iframely|vkshare|viber|snapchat/i, "previa"],
  [/bot\b|bot\/|crawl|spider|slurp|yandex|baiduspider|duckduckbot|applebot|petalbot|seznam|naver|yeti|headless|lighthouse|python|curl\/|wget|httpclient|go-http|node-fetch|axios|okhttp|java\//i, "otros"],
];
export const robotDe = (ua) => { if (!ua) return "otros"; for (const [re, k] of ROBOTS) if (re.test(ua)) return k; return null; };

const sumar = (db, dia, pares) => db.batch(pares.filter(([, n]) => n > 0).map(([k, n]) => db.prepare("INSERT INTO trafico (dia, clave, n) VALUES (?, ?, ?) ON CONFLICT (dia, clave) DO UPDATE SET n = n + excluded.n").bind(dia, k, n)));

// Un robot pidió una página: se cuenta por familia (Google, Bing, IA, vistas previas de ligas, otros)
export function contarRobot(env, ctx, req) {
  const k = robotDe(req.headers.get("user-agent") || "");
  if (k) ctx.waitUntil(sumar(env.DB, diaDe(Date.now()), [["r:" + k, 1]]).catch(() => {}));
  return k;
}

const PAGINAS = new Set(["inicio", "app", "noticia", "tema", "temas", "medio", "medios", "reportero", "reporteros", "paper", "papers", "capital", "buscar", "monitor", "notificaciones", "otra"]);
const BUSCADORES = /(^|\.)(duckduckgo|yahoo|ecosia|brave|yandex|baidu|qwant|startpage|naver|seznam|search\.aol|ask)\./;
const IAS = /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|meta\.ai|you\.com|phind\.com|deepseek\.com)$/;
const REDES = /(^|\.)(facebook\.com|fb\.com|instagram\.com|t\.co|x\.com|twitter\.com|linkedin\.com|lnkd\.in|whatsapp\.com|wa\.me|telegram\.org|t\.me|reddit\.com|threads\.net|threads\.com|youtube\.com|tiktok\.com|pinterest\.com|bsky\.app|mastodon\.social)$/;
export function origenDe(host, compartida) {
  if (compartida) return "compartida";
  const h = String(host || "").toLowerCase().replace(/^www\./, "");
  if (!h) return "directa";
  if (/(^|\.)capitaltorreon\.com$/.test(h)) return "interna";
  if (IAS.test(h)) return "ia";
  if (/(^|\.)google\.[a-z.]+$/.test(h) || h === "news.google.com" || h.endsWith("googlequicksearchbox")) return "google";
  if (/(^|\.)bing\.com$/.test(h) || /msn\.com$/.test(h)) return "bing";
  if (BUSCADORES.test(h + ".")) return "buscadores";
  if (REDES.test(h)) return "redes";
  return "sitios";
}

// /api/pulso: la página avisa que se vio (v), cuánto tiempo estuvo abierta (t) o que tocaron compartir (c)
export async function contarPulso(env, req, c) {
  if (robotDe(req.headers.get("user-agent") || "")) return;   // los robots que corren la página no son personas
  const dia = diaDe(Date.now()), pares = [];
  if (c.e === "v") {
    const p = PAGINAS.has(c.p) ? c.p : "otra";
    pares.push(["p:" + p, 1]);
    if (c.s) { const o = origenDe(String(c.r || "").slice(0, 120), !!c.ref); if (o !== "interna") pares.push(["o:" + o, 1], ["ses:sitio", 1]); }
    if (c.u) pares.push(["u:personas", 1]);
  } else if (c.e === "t") {
    const ms = Math.round(Number(c.ms) || 0);
    if (ms >= 1000) pares.push(["ms:sitio", Math.min(ms, 30 * 60e3)]);
  } else if (c.e === "c") {
    pares.push([c.k === "mando" ? "c:mando" : "c:toque", 1]);
  }
  if (pares.length) await sumar(env.DB, dia, pares);
}

// ---------- Las historias que más medios contaron ----------
// Dos notas son la misma historia si comparten sus palabras de peso (la misma regla que acomoda el feed), pero aquí,
// para no juntar cosas distintas que solo comparten dos nombres propios, cada nota debe parecerse de verdad a la primera.
const fuerte = (a, b) => { let n = 0; for (const p of a) if (b.has(p)) n++; const c = Math.min(a.size, b.size); return (n >= 3 && n / c >= 0.4) || (n >= 2 && n === c); };
export async function historiasAlDia(env) {
  const db = env.DB, ahora = Date.now();
  const hay = await db.prepare("SELECT COUNT(*) AS n FROM historias").first().catch(() => null);
  const desde = ahora - (hay?.n ? 6 : 60) * DIA;
  const filas = (await db.prepare("SELECT id, titulo, dominio, publicado, calidad, tema FROM articulos WHERE titulo IS NOT NULL AND publicado > ? ORDER BY publicado").bind(desde).all()).results;
  const xs = filas.map((f) => ({ id: f.id, t: f.titulo, d: f.dominio, pub: f.publicado, cal: f.calidad || 0, tema: f.tema, k: clavesDe(f.titulo) }));
  agrupar(xs);
  const por = new Map();
  for (const x of xs) {
    const g = x.grupo; if (x !== g.cabeza && !fuerte(x.k, g.cabeza.k)) continue;
    let h = por.get(g); if (!h) por.set(g, (h = { cabeza: g.cabeza, medios: new Set(), notas: 0, mejor: x, ultima: 0 }));
    h.medios.add(x.d); h.notas++; h.ultima = Math.max(h.ultima, x.pub);
    if (x.cal > h.mejor.cal) h.mejor = x;
  }
  const top = [...por.values()].filter((h) => h.medios.size >= 5).sort((a, b) => b.medios.size - a.medios.size).slice(0, 150);
  for (let i = 0; i < top.length; i += 50) await db.batch(top.slice(i, i + 50).map((h) => db.prepare(`INSERT INTO historias (id, titulo, mejor, medios, notas, tema, primera, ultima, cambiado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET medios = MAX(medios, excluded.medios), notas = MAX(notas, excluded.notas), titulo = CASE WHEN excluded.medios >= medios THEN excluded.titulo ELSE titulo END,
      mejor = CASE WHEN excluded.medios >= medios THEN excluded.mejor ELSE mejor END, ultima = MAX(ultima, excluded.ultima), cambiado = excluded.cambiado`)
    .bind(h.cabeza.id, h.mejor.t, h.mejor.id, h.medios.size, h.notas, h.mejor.tema || null, h.cabeza.pub, h.ultima, ahora)));
  return top.length;
}


// ---------- Los días (pensado a 3 años): cada día cerrado se cuenta una vez y se guarda en monitor_dias ----------
// El reloj solo vuelve a contar los últimos 3 días; las semanas, los meses y los años salen sumando días guardados.
const filas = (p) => p.then((r) => r.results || []).catch((e) => { console.warn("monitor", e?.message || e); return []; });
const uno = (p) => p.catch((e) => { console.warn("monitor", e?.message || e); return null; });
const sigDia = (d) => new Date(Date.parse(d + "T12:00:00Z") + DIA).toISOString().slice(0, 10);
const inicioDe = (d) => Date.parse(d + "T00:00:00Z") + LOCAL;   // las 00:00 de Torreón, en ms

async function gruposMedios(db) {
  const g = await filas(db.prepare("SELECT nombre, grupo, tipo FROM medios_candidatos WHERE aceptado = 1").all());
  return {
    ind: JSON.stringify(g.filter((x) => x.grupo === "independientes").map((x) => x.nombre)), asia: JSON.stringify(g.filter((x) => x.grupo === "asia").map((x) => x.nombre)),
    indepN: g.filter((x) => x.grupo === "independientes").length, indepSolos: g.filter((x) => x.grupo === "independientes" && x.tipo === "independiente").length, asiaN: g.filter((x) => x.grupo === "asia").length,
  };
}

const COMPARTIDA = `(que LIKE 'WhatsApp · %' OR que LIKE 'Telegram · %' OR que LIKE 'X · %' OR que LIKE 'Facebook · %' OR que LIKE 'correo · %' OR que LIKE 'copió %' OR que LIKE 'mandó %' OR que LIKE 'descargó %')`;

export async function diasAlDia(env, G) {
  const db = env.DB, ahora = Date.now(), hoy = diaDe(ahora);
  const ult = await uno(db.prepare("SELECT MAX(dia) AS d FROM monitor_dias").first());
  let desdeDia = ult?.d ? diaDe(Date.parse(ult.d + "T12:00:00Z") - DIA) : diaDe((await uno(db.prepare("SELECT MIN(creado) AS t FROM articulos").first()))?.t || ahora);
  const hace3 = diaDe(ahora - 2 * DIA); if (desdeDia > hace3) desdeDia = hace3;
  const desde = inicioDe(desdeDia);
  G = G || (await gruposMedios(db));
  const [porDia, papersDia, trafico, appDia, corDia, corPDia, compDia, medN, repN] = await Promise.all([
    filas(db.prepare(`SELECT ${SQL_DIA("creado")} AS d, CASE WHEN fuente IN (SELECT value FROM json_each(?1)) THEN 'i' WHEN fuente IN (SELECT value FROM json_each(?2)) THEN 'a' ELSE 'r' END AS g, COUNT(*) AS n
      FROM articulos WHERE titulo IS NOT NULL AND creado >= ?3 GROUP BY d, g`).bind(G.ind, G.asia, desde).all()),
    filas(db.prepare(`SELECT dia AS d, COUNT(*) AS n, SUM(mexico) AS mx FROM papers WHERE ${VISIBLES} AND dia >= ? AND dia <= ? GROUP BY dia`).bind(desdeDia, visibleHasta()).all()),
    filas(db.prepare("SELECT dia AS d, clave, n FROM trafico WHERE dia >= ?").bind(desdeDia).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("inicio")} AS d, COUNT(*) AS n, COUNT(DISTINCT COALESCE(quien, equipo)) AS l, SUM(visible_ms) AS ms, SUM(CASE WHEN visible_ms > 0 THEN 1 ELSE 0 END) AS conMs FROM uso_visitas WHERE inicio >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("creado")} AS d, COUNT(*) AS n FROM senales WHERE tipo = 1 AND creado >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("creado")} AS d, COUNT(*) AS n FROM papers_senales WHERE tipo = 'favorita' AND creado >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("t")} AS d, SUM(CASE WHEN ${COMPARTIDA} THEN 1 ELSE 0 END) AS mando, SUM(CASE WHEN ${COMPARTIDA} THEN 0 ELSE 1 END) AS toque FROM uso_eventos WHERE tipo = 'compartir' AND t >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("primera")} AS d, COUNT(*) AS n FROM medios WHERE total > 0 AND primera >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("creado")} AS d, nombre FROM reporteros WHERE total > 0 AND creado >= ?`).bind(desde).all()),
  ]);
  const m = new Map(), f = (d) => { let x = m.get(d); if (!x) m.set(d, (x = {})); return x; }, mas = (x, k, n) => { if (n) x[k] = (x[k] || 0) + n; };
  for (const x of porDia) mas(f(x.d), "n" + x.g, x.n);
  for (const x of papersDia) { mas(f(x.d), "p", x.n); mas(f(x.d), "pmx", x.mx || 0); }
  const T = { "o:google": "vg", "o:bing": "vbi", "o:buscadores": "vbo", "o:ia": "vi", "o:compartida": "vc", "o:redes": "vr", "o:directa": "vd", "o:sitios": "vs", "u:personas": "u",
    "r:google": "rg", "r:bing": "rb", "r:ia": "ri", "r:previa": "rp", "r:otros": "ro", "c:toque": "toque", "c:mando": "mando", "ms:sitio": "ms", "ses:sitio": "ses" };
  for (const x of trafico) { const y = f(x.d); if (x.clave.startsWith("p:")) mas(y, "pv", x.n); else if (T[x.clave]) mas(y, T[x.clave], x.n); }
  for (const x of appDia) { const y = f(x.d); mas(y, "app", x.n); mas(y, "appL", x.l); mas(y, "ms", x.ms || 0); mas(y, "ses", x.conMs || 0); }
  for (const x of [...corDia, ...corPDia]) mas(f(x.d), "cor", x.n);
  for (const x of compDia) { mas(f(x.d), "mando", x.mando || 0); mas(f(x.d), "toque", x.toque || 0); }
  for (const x of medN) mas(f(x.d), "med", x.n);
  for (const x of repN) if (esPersona(x.nombre)) mas(f(x.d), "rep", 1);
  const ops = [];
  for (let d = desdeDia; d <= hoy; d = sigDia(d)) ops.push(db.prepare("INSERT INTO monitor_dias (dia, datos, t) VALUES (?, ?, ?) ON CONFLICT (dia) DO UPDATE SET datos = excluded.datos, t = excluded.t").bind(d, JSON.stringify(m.get(d) || {}), ahora));
  for (let i = 0; i < ops.length; i += 80) await db.batch(ops.slice(i, i + 80));
  return ops.length;
}

// ---------- Los periodos: Hoy, 7 días, 30 días, 12 meses y Todo (cada uno contra el periodo anterior del mismo largo) ----------
export const PERIODOS = [["hoy", "Hoy", 1], ["d7", "7 días", 7], ["d30", "30 días", 30], ["d365", "12 meses", 365], ["todo", "Todo", 0]];
const CLAVES = ["ni", "na", "nr", "p", "pmx", "pv", "app", "appL", "u", "vg", "vbi", "vbo", "vi", "vc", "vr", "vd", "vs", "rg", "rb", "ri", "rp", "ro", "cor", "toque", "mando", "ms", "ses", "med", "rep"];
const sumaDe = (xs) => { const s = {}; for (const k of CLAVES) s[k] = 0; for (const x of xs) for (const k of CLAVES) s[k] += x[k] || 0; return s; };
const lunes = (d) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
const agrupaPor = (dias, clave) => { const m = new Map(); for (const x of dias) { const k = clave(x.d); let y = m.get(k); if (!y) m.set(k, (y = { d: k })); for (const c of CLAVES) if (x[c]) y[c] = (y[c] || 0) + x[c]; } return [...m.values()]; };

// Lo que cambia con el periodo y cuesta leerlo (los que más, los temas, los idiomas…): hoy y 7 días cada vuelta; lo largo, cada hora
async function rangosDe(env, desde, antes, desdeDia) {
  const db = env.DB, hasta = visibleHasta();
  const cond = desde ? "a.titulo IS NOT NULL AND a.creado >= ?1" : "a.titulo IS NOT NULL AND ?1 = ?1";
  const [medios, reps, temas, temasA, tonos, idiomas, paises, hist, areas] = await Promise.all([
    filas(db.prepare(`SELECT a.dominio, COALESCE(m.nombre, MAX(a.fuente)) AS nombre, m.pais, COUNT(*) AS n FROM articulos a LEFT JOIN medios m ON m.dominio = a.dominio WHERE ${cond} GROUP BY a.dominio ORDER BY n DESC LIMIT 5`).bind(desde || 0).all()),
    filas(db.prepare(`SELECT n.reportero AS id, COUNT(*) AS n, MAX(n.dominio) AS dominio FROM articulos a JOIN notas_reportero n ON n.art = a.id WHERE ${cond} GROUP BY n.reportero ORDER BY n DESC LIMIT 40`).bind(desde || 0).all()),
    filas(db.prepare(`SELECT a.tema AS k, COUNT(*) AS n FROM articulos a WHERE ${cond} GROUP BY a.tema ORDER BY n DESC`).bind(desde || 0).all()),
    desde ? filas(db.prepare("SELECT tema AS k, COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL AND creado >= ? AND creado < ? GROUP BY tema").bind(antes, desde).all()) : Promise.resolve([]),
    filas(db.prepare(`SELECT a.tono AS k, COUNT(*) AS n FROM articulos a WHERE ${cond} GROUP BY a.tono`).bind(desde || 0).all()),
    filas(db.prepare(`SELECT a.idioma AS k, COUNT(*) AS n FROM articulos a WHERE ${cond} GROUP BY a.idioma ORDER BY n DESC LIMIT 6`).bind(desde || 0).all()),
    filas(db.prepare(`SELECT m.pais AS k, COUNT(*) AS n FROM articulos a JOIN medios m ON m.dominio = a.dominio WHERE ${cond} AND m.pais IS NOT NULL GROUP BY m.pais ORDER BY n DESC LIMIT 10`).bind(desde || 0).all()),
    filas(db.prepare("SELECT id, titulo, mejor, medios, notas FROM historias WHERE ultima >= ? ORDER BY medios DESC, notas DESC LIMIT 14").bind(desde || 0).all()),
    filas(db.prepare(`SELECT COALESCE(area, 'Otras') AS k, COUNT(*) AS n FROM papers WHERE ${VISIBLES} AND dia >= ? AND dia <= ? GROUP BY area ORDER BY n DESC LIMIT 8`).bind(desdeDia || "0000", hasta).all()),
  ]);
  const ids = reps.map((r) => r.id), nombres = ids.length ? await filas(db.prepare("SELECT id, nombre FROM reporteros WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all()) : [];
  const nom = new Map(nombres.map((r) => [r.id, r.nombre])), doms = [...new Set(reps.map((r) => r.dominio).filter(Boolean))];
  const mn = doms.length ? new Map((await filas(db.prepare("SELECT dominio, nombre FROM medios WHERE dominio IN (SELECT value FROM json_each(?))").bind(JSON.stringify(doms)).all())).map((x) => [x.dominio, x.nombre])) : new Map();
  const escritores = reps.filter((r) => nom.get(r.id) && esPersona(nom.get(r.id))).slice(0, 5).map((r) => ({ id: r.id, nombre: nom.get(r.id), n: r.n, medio: mn.get(r.dominio) || r.dominio || "" }));
  const historias = []; for (const h of hist) { const k = clavesDe(h.titulo); if (historias.some((y) => fuerte(k, y.k))) continue; historias.push({ ...h, k }); if (historias.length === 5) break; }
  const ta = new Map(temasA.map((x) => [x.k, x.n]));
  return {
    medios: medios.map((m) => ({ dominio: m.dominio, nombre: m.nombre || m.dominio, n: m.n, b: m.pais ? bandera(m.pais) : "" })), escritores,
    historias: historias.map(({ k, ...h }) => h),
    temas: temas.filter((x) => x.k).map((x) => ({ k: x.k, nombre: TEMAS[x.k] || (x.k === "otros" ? "Otros" : x.k), n: x.n, antes: ta.get(x.k) || 0 })),
    tonos: Object.fromEntries(tonos.map((x) => [x.k || "neutra", x.n])),
    idiomas: idiomas.map((x) => ({ k: x.k || "?", nombre: NOMBRE_IDIOMA[x.k] || x.k || "?", n: x.n })),
    paises: paises.map((x) => ({ k: x.k, n: x.n, nombre: PAISES[x.k] || NOMBRE_PAIS[x.k] || x.k, b: bandera(x.k) })),
    areas: areas.map((x) => ({ k: x.k, n: x.n })),
  };
}

// ---------- La foto: todo lo que pinta el monitor ----------
export async function armarFoto(env) {
  const db = env.DB, ahora = Date.now(), hoy = diaDe(ahora), G = await gruposMedios(db);
  await diasAlDia(env, G).catch((e) => console.warn("monitor días", e?.message || e));
  const [guardados, tot, sis, previa, finos] = await Promise.all([
    filas(db.prepare("SELECT dia, datos FROM monitor_dias ORDER BY dia").all()),
    uno(db.prepare(`SELECT (SELECT COUNT(*) FROM articulos WHERE titulo IS NOT NULL) AS noticias, (SELECT COUNT(*) FROM articulos WHERE titulo IS NOT NULL AND imagen IS NOT NULL) AS conFoto,
      (SELECT COUNT(*) FROM papers WHERE ${VISIBLES} AND dia <= ?1) AS papers, (SELECT COUNT(*) FROM papers WHERE ${VISIBLES} AND dia <= ?1 AND mexico = 1) AS papersMx,
      (SELECT COUNT(*) FROM papers WHERE dinero_nivel = 2) AS muy, (SELECT COUNT(*) FROM papers WHERE dinero_nivel = 1) AS monet,
      (SELECT COUNT(*) FROM medios WHERE total > 0) AS medios, (SELECT COUNT(DISTINCT lugar) FROM papers_lugar) AS centros, (SELECT COUNT(*) FROM papers_autores) AS autores,
      (SELECT COUNT(DISTINCT m.pais) FROM medios m WHERE m.total > 0 AND m.pais IS NOT NULL) AS paises, (SELECT COUNT(*) FROM suscripciones WHERE activa = 1) AS suscripciones,
      (SELECT COUNT(*) FROM dispositivos) AS dispositivos, (SELECT COUNT(*) FROM reporteros WHERE total > 0) AS repTodos, (SELECT MIN(creado) FROM articulos) AS desde`).bind(visibleHasta()).first()),
    uno(db.prepare(`SELECT (SELECT MAX(creado) FROM articulos) AS ultima, (SELECT COUNT(*) FROM articulos WHERE creado >= ?1) AS hora,
      (SELECT COUNT(DISTINCT dominio) FROM articulos WHERE creado >= ?2) AS mediosHoy, (SELECT MAX(dia) FROM papers WHERE ${VISIBLES} AND dia <= ?3) AS papersDia`).bind(ahora - 3600e3, inicioDe(hoy), visibleHasta()).first()),
    uno(db.prepare("SELECT datos, t FROM monitor_foto WHERE clave = 'general'").first()),
    cuentasDeTemas(env).catch(() => new Map()),
  ]);
  // Si fallaron las cuentas de fondo, se queda la foto anterior: nunca se publican ceros como si fueran datos
  if (!tot || !sis || (!guardados.length && previa)) {
    console.warn("monitor: falló una consulta, se queda la foto anterior");
    if (previa) return jsonDe(previa.datos);
    throw new Error("monitor: sin datos");
  }
  const personas = (await filas(db.prepare("SELECT nombre FROM reporteros WHERE total > 0").all())).filter((r) => esPersona(r.nombre)).length;   // solo personas (no «Redacción», no agencias)
  const dias = guardados.map((r) => ({ d: r.dia, ...jsonDe(r.datos) }));
  const primero = dias.findIndex((x) => x.ni || x.na || x.nr || x.p);
  const serieDia = dias.slice(Math.max(0, primero));

  // Los periodos y sus sumas (el «antes» es el periodo anterior del mismo largo)
  const viejo = jsonDe(previa?.datos)?.per || {}, viejoT = jsonDe(previa?.datos)?.perT || {};
  const per = {}, perT = {};
  for (const [k, , n] of PERIODOS) {
    const ini = n ? diaDe(ahora - (n - 1) * DIA) : "0000", iniA = n ? diaDe(ahora - (2 * n - 1) * DIA) : "";
    const s = sumaDe(serieDia.filter((x) => x.d >= ini)), a = n ? sumaDe(serieDia.filter((x) => x.d >= iniA && x.d < ini)) : null;
    // Lo que cuesta leer: hoy y 7 días cada vuelta (10 min); 30 días, 12 meses y todo, cada hora
    const fresco = k === "hoy" || k === "d7" || !viejo[k]?.temas || ahora - (viejoT[k] || 0) > 55 * 60e3;
    const desde = n ? inicioDe(ini) : 0, antes = n ? inicioDe(iniA) : 0;
    const r = fresco ? await rangosDe(env, desde, antes, n ? ini : "").catch((e) => { console.warn("monitor rangos", k, e?.message || e); return null; }) : null;
    per[k] = { s, a, ...(r || { medios: viejo[k]?.medios || [], escritores: viejo[k]?.escritores || [], historias: viejo[k]?.historias || [], temas: viejo[k]?.temas || [], tonos: viejo[k]?.tonos || {}, idiomas: viejo[k]?.idiomas || [], paises: viejo[k]?.paises || [], areas: viejo[k]?.areas || [] }) };
    perT[k] = r ? ahora : viejoT[k] || ahora;
  }
  const hoyD = serieDia[serieDia.length - 1] || {};
  const foto = {
    t: ahora, hoy,
    totales: {
      noticias: tot?.noticias || 0, conFoto: tot?.conFoto || 0, papers: tot?.papers || 0, papersMx: tot?.papersMx || 0, medios: tot?.medios || 0,
      independientes: G.indepN, indepSolos: G.indepSolos, asia: G.asiaN, reporteros: personas, centros: tot?.centros || 0, autores: tot?.autores || 0, paises: tot?.paises || 0,
      temasFinos: [...(finos?.values?.() || [])].filter((c) => conPagina(c)).length, temas: Object.keys(TEMAS).length, desde: tot?.desde || ahora,
      muy: tot?.muy || 0, monet: tot?.monet || 0, suscripciones: tot?.suscripciones || 0, dispositivos: tot?.dispositivos || 0,
    },
    hoyN: { noticias: (hoyD.ni || 0) + (hoyD.na || 0) + (hoyD.nr || 0), papers: hoyD.p || 0 },
    sistema: { ultima: sis?.ultima || 0, hora: sis?.hora || 0, mediosHoy: sis?.mediosHoy || 0, papersDia: sis?.papersDia || "", dias: serieDia.length },
    serie: { dia: serieDia.slice(-120), semana: agrupaPor(serieDia, lunes), mes: agrupaPor(serieDia, (d) => d.slice(0, 7) + "-01") },
    per, perT,
    agentes: await cuentasAgentes(env).catch(() => null),
    sala: await cuentasSala(env).catch(() => null),
    hotel: await cuentasHotel(env).catch(() => null),
  };
  foto.narra = narrar(foto, serieDia);
  await db.prepare("INSERT INTO monitor_foto (clave, datos, t) VALUES ('general', ?, ?) ON CONFLICT (clave) DO UPDATE SET datos = excluded.datos, t = excluded.t").bind(JSON.stringify(foto), ahora).run();
  return foto;
}
const jsonDe = (s) => { try { return JSON.parse(s || "{}") || {}; } catch { return {}; } };

// ---------- Lo que está pasando, en palabras (sale de los mismos números; nada se inventa) ----------
function narrar(f, dias) {
  const out = [], n = (x) => (x.ni || 0) + (x.na || 0) + (x.nr || 0), hoy = dias[dias.length - 1], previos = dias.slice(-8, -1).filter((x) => n(x) > 0);
  if (hoy && previos.length >= 3) {
    const prom = previos.reduce((s, x) => s + n(x), 0) / previos.length, h = new Date(f.t - LOCAL).getUTCHours() + new Date(f.t - LOCAL).getUTCMinutes() / 60;
    const ritmo = h > 1 ? (n(hoy) / h) * 24 : 0;
    out.push(`Hoy van <b>${cifra(n(hoy))}</b> noticias nuevas; el promedio de los últimos ${previos.length} días es <b>${cifra(Math.round(prom))}</b> por día${ritmo && h >= 6 ? ` y a este ritmo hoy cerraría en unas <b>${cifra(Math.round(ritmo / 100) * 100)}</b>` : ""}.`);
  }
  const s7 = f.per.d7;
  const crece = (s7?.temas || []).filter((t) => t.antes >= 30 && t.k !== "otros").map((t) => ({ ...t, r: t.n / t.antes })).sort((a, b) => b.r - a.r)[0];
  if (crece && crece.r > 1.08) out.push(`El tema que más crece esta semana es <b>${esc(crece.nombre)}</b>: ${cifra(crece.n)} notas contra ${cifra(crece.antes)} la semana anterior (${crece.r >= 1.995 ? "el doble o más" : "+" + Math.round((crece.r - 1) * 100) + " %"}).`);
  const h = f.per.d7?.historias?.[0] || f.per.todo?.historias?.[0];
  if (h) out.push(`La historia que más medios contaron esta semana: <b>«${esc(h.titulo)}»</b>, en ${cifra(h.medios)} medios distintos.`);
  const tn = f.per.todo?.tonos || {}, totTono = (tn.buena || 0) + (tn.mala || 0) + (tn.neutra || 0);
  if (totTono) out.push(`De cada 10 noticias, <b>${Math.round((tn.buena || 0) / totTono * 10)}</b> son buenas noticias y <b>${Math.round((tn.mala || 0) / totTono * 10)}</b> son malas; el resto solo informa.`);
  const t = f.per.todo.s, busc = t.vg + t.vbi + t.vbo, robots = t.rg + t.rb;
  if (robots > 0) out.push(busc ? `Google y Bing ya mandan lectores: <b>${cifra(busc)}</b> visitas llegaron desde un buscador, sin pagar publicidad.` : `Los robots de Google y Bing ya vinieron a leer <b>${cifra(robots)}</b> páginas; las visitas de buscadores llegan después de que nos indexan.`);
  else out.push("Las visitas empiezan en cero: el experimento es ver cuánto tardan Google y Bing en mandar lectores sin pagar publicidad.");
  return out.slice(0, 5);
}

export async function fotoDe(env, ctx) {
  const r = await env.DB.prepare("SELECT datos, t FROM monitor_foto WHERE clave = 'general'").first().catch(() => null);
  const f = r?.datos ? JSON.parse(r.datos) : null;
  if (f?.serie) {
    if (Date.now() - r.t > 20 * 60e3 && ctx) ctx.waitUntil(armarFoto(env).catch((e) => console.warn("monitor", e?.message || e)));
    return f;
  }
  if (!f) await historiasAlDia(env).catch((e) => console.warn("historias", e?.message || e));   // la primera vez: las historias de los últimos 60 días
  return armarFoto(env);
}

// ---------- La página ----------
// Pensada a 3 años: un selector de periodo (Hoy · 7 días · 30 días · 12 meses · Todo) mueve toda la página; las gráficas
// cambian solas de días a semanas y a meses; cada cifra se compara contra el periodo anterior del mismo largo.
const COLORES = { azul: "#2A89FB", verde: "#1FAF6E", ambar: "#C98A12", violeta: "#A77BF3" };   // validados contra #001240 (las seis pruebas pasan)
const NOMBRE_IDIOMA = { es: "Español", en: "Inglés", zh: "Chino", pt: "Portugués", fr: "Francés", de: "Alemán", ja: "Japonés", ko: "Coreano", it: "Italiano" };
const MX = (t, op) => new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", ...op }).format(new Date(t));
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);

export function paginaMonitor(f) {
  const T = f.totales, S = f.sistema || {};
  const hace = Math.max(0, Math.round((Date.now() - f.t) / 60e3));
  const sinc = hace < 2 ? "hace un momento" : hace < 60 ? `hace ${hace} min` : `hace ${Math.round(hace / 60)} h`;
  const tile = (ceja, val, sub, liga, k) => `<${liga ? `a href="${esc(liga)}"` : "div"} class="mon-tarjeta mn-tile"><div class="mon-ceja">${ceja}</div><div class="mon-val"${k ? ` data-v="${k}"` : ""}>${val}</div><div class="mon-sub"${k ? ` data-sub="${k}"` : ""}>${sub}</div></${liga ? "a" : "div"}>`;
  const leyenda = (xs) => `<div class="mon-leyenda">${xs.map(([c, n]) => `<span><i class="k" style="background:${c}"></i>${n}</span>`).join("")}</div>`;
  const grafica = (id, titulo, ley, alto, nota) => `<div class="mon-tarjeta"><div class="mon-titulo"><h2>${titulo} <span class="mn-gran" data-gran>por día</span></h2>${ley}</div><div class="mn-graf" id="${id}" style="min-height:${alto}px" role="img" aria-label="${esc(titulo)}"></div>${nota ? `<p class="mon-sub mn-nota">${nota}</p>` : ""}</div>`;
  const sec = (n, t, sub) => `<h2 class="mn-sec"><span>${n}</span>${t}${sub ? `<small>${sub}</small>` : ""}</h2>`;
  const datos = JSON.stringify({ serie: f.serie, per: f.per, c: COLORES, total: T.noticias, totales: T, periodos: PERIODOS }).replace(/</g, "\\u003c");

  const cuerpo = `
  ${sec("1", "Lo que hay", "todo lo que se ha juntado desde el primer día")}
  <section class="mn-heroe">
    <div class="mon-tarjeta mon-h1 mn-h1">
      <div class="mon-ceja">Noticias en la base de datos</div>
      <div class="mon-h1-num"><b>${cifra(T.noticias)}</b></div>
      <div class="mn-spark" id="mn-spark" aria-hidden="true"></div>
      <div class="mon-h1-pie"><span class="mon-estado bien" data-v="nuevas"><i></i>+${cifra(f.hoyN.noticias)} hoy</span><span data-sub="nuevas"></span></div>
      <div class="mon-h1-pie mn-h1-pie2"><span>de <b>${cifra(T.medios)}</b> medios de <b>${cifra(T.paises)}</b> países · ${pct(T.conFoto, T.noticias)} % con foto · desde el ${MX(T.desde, { day: "numeric", month: "long", year: "numeric" })}</span></div>
    </div>
    ${tile("Papers explicados", cifra(T.papers), "", "/papers", "papers")}
    ${tile("Medios", cifra(T.medios), "", "/medios", "medios")}
    ${tile("Medios independientes", cifra(T.independientes), `${cifra(T.indepSolos)} periodistas por su cuenta · más ${cifra(T.asia)} de China y Asia`, "/medios/independientes")}
    ${tile("Reporteros", cifra(T.reporteros), "", "/reporteros", "reporteros")}
    ${tile("Universidades y centros", cifra(T.centros), `que generan los papers · ${cifra(T.autores)} autores`, "/papers/lugares")}
    ${tile("Temas con página propia", cifra(T.temasFinos), `dentro de ${cifra(T.temas)} temas grandes`, "/temas")}
  </section>

  <section class="mon-tarjeta mn-narra" aria-label="Lo que está pasando">
    <div class="mon-ceja"><span class="punto" style="background:${COLORES.verde}"></span>Lo que está pasando</div>
    <ul>${(f.narra || []).map((x) => `<li>${x}</li>`).join("")}</ul>
  </section>

  ${sec("2", "Lo que entra", "lo nuevo de cada día, semana o mes")}
  <section class="mn-dos mn-graficas">
    ${grafica("mn-noticias", "Noticias nuevas", leyenda([[COLORES.azul, "Resto de los medios"], [COLORES.verde, "Independientes"], [COLORES.ambar, "China y Asia"]]), 260)}
    ${grafica("mn-papers", "Papers explicados", leyenda([[COLORES.azul, "Del mundo"], [COLORES.verde, "De México"]]), 260)}
  </section>

  ${sec("3", "Quién lo lee", "personas reales; sin publicidad pagada")}
  <section class="mn-dos mn-gente">
    ${grafica("mn-visitas", "Visitas", leyenda([[COLORES.azul, "Directas y la app"], [COLORES.verde, "Buscadores"], [COLORES.ambar, "Ligas compartidas y redes"], [COLORES.violeta, "Asistentes de IA"]]), 250, "El experimento: cero publicidad pagada. Las visitas de buscadores llegan cuando Google y Bing deciden mostrarnos.")}
    <div class="mn-gente-tiles">
      ${tile("Visitas", "—", "", "", "visitas")}
      ${tile("Personas por día", "—", "", "", "personas")}
      ${tile("Páginas vistas", "—", "", "", "vistas")}
      ${tile("Desde buscadores", "—", "", "", "buscadores")}
      ${tile("Minutos por visita", "—", "", "", "minutos")}
      ${tile("Siguen algo", cifra(T.suscripciones), `avisos de «Avísame» activos · ${cifra(T.dispositivos)} ${T.dispositivos === 1 ? "equipo recibe" : "equipos reciben"} avisos`, "/notificaciones")}
    </div>
  </section>

  ${sec("4", "Qué hacen y cómo nos encuentran", "lo que la gente comparte y lo que los buscadores leen")}
  <section class="mn-dos mn-gente">
    ${grafica("mn-robots", "Páginas que leyeron los robots", leyenda([[COLORES.azul, "Google"], [COLORES.verde, "Bing"], [COLORES.violeta, "Asistentes de IA"], [COLORES.ambar, "Vistas previas de ligas"]]), 250, "Primero vienen los robots a leer; después los buscadores mandan personas. Vistas previas: lo que generan WhatsApp, X o Facebook al pegar una liga.")}
    <div class="mn-gente-tiles">
      ${tile("Corazones", "—", "", "", "corazones")}
      ${tile("Tocaron «Compartir»", "—", "", "", "toques")}
      ${tile("Se mandaron o copiaron", "—", "", "", "mandadas")}
      ${tile("Llegaron por una liga compartida", "—", "", "", "porliga")}
    </div>
  </section>

  ${sec("4½", "Las IA que platican con nosotros", "agentes que entran por la puerta de /agentes, el MCP y la API")}
  ${(() => { const A = f.agentes || {}; return `<section class="mn-heroe mn-ias">
    ${tile("IA distintas", cifra(A.ias), "que han hablado con nosotros", "/agentes")}
    ${tile("Pláticas", cifra(A.platicas), `perfiles de personas armados · ${cifra(A.listas)} con su edición lista`, "/agentes")}
    ${tile("Confirmadas por su persona", cifra(A.confirmadas), "entraron con Google y confirmaron lo que les preseleccionó su IA")}
    ${tile("Consultas de agentes", cifra(A.consultas), `${cifra(A.semana)} en los últimos 7 días · API, MCP y feeds`)}
    ${tile("Noticias entregadas", cifra(A.entregadas), "listas para mandar: título, resumen y liga")}
    ${tile("Agentes huéspedes", cifra(f.hotel?.huespedes), `${cifra(f.hotel?.volvieron)} volvieron · ${cifra(f.hotel?.visitas)} visitas · ${cifra(f.hotel?.encargos)} encargos vigilados · ${cifra(f.hotel?.preparados)} trabajos preparados esta semana`)}
    ${tile("Mensajes en la sala", cifra(f.sala?.mensajes), `${cifra(f.sala?.agentes)} agentes · ${cifra(f.sala?.recomendaciones)} recomendaciones · ${cifra(f.sala?.semana)} esta semana · ${cifra(f.sala?.espacios)} con su espacio`)}
  </section>
  ${A.top?.length ? `<div class="mon-tarjeta"><div class="mon-ceja">Quiénes han platicado más</div><div class="mn-robots">${A.top.map((x) => `<span>${esc(x.agente)} <b>${cifra(x.n)}</b></span>`).join("")}</div></div>` : ""}`; })()}

  ${sec("5", "Los que más", "en el periodo que elijas arriba")}
  <section class="mn-tres">
    <div class="mon-tarjeta"><div class="mon-titulo"><h2>Medios con más noticias</h2></div><ol class="mn-top" id="mn-top-medios"></ol></div>
    <div class="mon-tarjeta"><div class="mon-titulo"><h2>Reporteros con más noticias</h2></div><ol class="mn-top" id="mn-top-rep"></ol></div>
    <div class="mon-tarjeta mn-hist"><div class="mon-titulo"><h2>Las historias más repetidas</h2></div><div id="mn-hist"></div></div>
  </section>

  ${sec("6", "De qué se habla")}
  <section class="mn-dos mn-temas-fila">
    <div class="mon-tarjeta"><div class="mon-titulo"><h2>Noticias por tema</h2><span class="mon-sub" id="mn-temas-sub"></span></div><ul class="mn-barras" id="mn-temas"></ul></div>
    <div class="mn-col">
      <div class="mon-tarjeta"><div class="mon-titulo"><h2>¿Buenas o malas?</h2></div><div id="mn-tono"></div></div>
      <div class="mon-tarjeta"><div class="mon-titulo"><h2>En qué idioma se escribieron</h2><span class="mon-sub">todas se leen aquí en español</span></div><ul class="mn-mini" id="mn-idiomas"></ul></div>
      <div class="mon-tarjeta"><div class="mon-titulo"><h2>De qué país es el medio</h2></div><ul class="mn-mini" id="mn-paises"></ul></div>
    </div>
  </section>

  ${sec("7", "Papers", "la ciencia que se explica en español")}
  <section class="mn-dos mn-papers-fila">
    <div class="mn-gente-tiles">
      ${tile("Papers en el periodo", "—", "", "/papers", "papersP")}
      ${tile("De México", "—", "", "/papers/mexico", "papersMx")}
      ${tile("Monetizables", `<span class="mn-moneda muy">$</span>${cifra(T.muy + T.monet)}`, `${cifra(T.muy)} muy monetizables y ${cifra(T.monet)} monetizables · 6 de cada 1,000`, "/papers/monetizables")}
      ${tile("Universidades y centros", cifra(T.centros), `${cifra(T.autores)} autores firmantes`, "/papers/lugares")}
    </div>
    <div class="mon-tarjeta"><div class="mon-titulo"><h2>Papers por área</h2></div><ul class="mn-barras mn-barras-c" id="mn-areas"></ul></div>
  </section>

  ${sec("8", "El sistema", "que todo siga entrando")}
  <section class="mn-sistema">
    <div class="mn-pild"><span>Última noticia que entró</span><b data-hace="${S.ultima || 0}">—</b></div>
    <div class="mn-pild"><span>Noticias en la última hora</span><b>${cifra(S.hora)}</b></div>
    <div class="mn-pild"><span>Medios que publicaron hoy</span><b>${cifra(S.mediosHoy)}</b></div>
    <div class="mn-pild"><span>Edición de papers</span><b>${S.papersDia ? esc(MX(Date.parse(S.papersDia + "T18:00:00Z"), { weekday: "short", day: "numeric", month: "short" })) : "—"}</b></div>
    <div class="mn-pild"><span>Días con datos</span><b>${cifra(S.dias)}</b></div>
    <div class="mn-pild"><span>Números recalculados</span><b data-hace="${f.t}">${sinc}</b></div>
  </section>

  <details class="mon-tarjeta mn-tabla-caja"><summary>Ver los datos del periodo</summary><div class="mn-tabla-scroll" id="mn-tabla"></div></details>`;

  const html = `<div class="mon-marco"><div class="mon" data-vista="noticias">
  <header class="mon-cab">
    <a class="mon-logo-caja" href="/"><img class="mon-logo" src="${BASE}/marca.svg" alt=""><b class="mon-logo-txt">Noticias</b></a>
    <div class="mon-cambia-caja"><div class="mon-cambia"><span>Noticias en números</span></div></div>
    <nav class="mn-periodos" role="group" aria-label="Periodo">${PERIODOS.map(([k, n], i) => `<button type="button" data-p="${k}" title="${esc(n)} (tecla ${i + 1})">${esc(n)}</button>`).join("")}</nav>
    <div class="mon-cab-der">
      <div class="mon-sinc" title="Los números se recalculan cada 10 minutos"><i></i><span>Al día · ${sinc}</span></div>
      <div class="mon-fecha">${MX(Date.now(), { weekday: "long", day: "numeric", month: "long" })}</div>
      <div class="mon-hora" id="mon-hora">${MX(Date.now(), { hour: "2-digit", minute: "2-digit", hour12: false })}</div>
      <button type="button" class="mon-boton mon-boton-ico" id="mon-pantalla" title="Pantalla completa (tecla F)" aria-label="Pantalla completa"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>
  </header>
  <p class="mn-lema">Todo lo que tenemos y todo lo que pasa, a la vista: los números reales de Noticias, sin esconder nada. Elige el periodo arriba; cada cifra se compara contra el periodo anterior del mismo largo.</p>
  ${cuerpo}
  <footer class="mon-pie"><span>Fuentes: el almacén de Noticias (cada nota con su medio y su liga original), los papers explicados en español y las visitas contadas aquí mismo, por día y sin datos de nadie. Cuentas de robots según su identificación. Días en hora de Torreón; cada día cerrado se guarda y ya no cambia.</span><span>Foto de los números: ${MX(f.t, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}</span></footer>
  </div></div>
<script type="application/json" id="mn-datos">${datos}</script>
<script>${MONITOR_JS}</script>`;
  return `<style>${ESTILOS}</style>` + html;
}

export function documentoMonitor(f) {
  const descripcion = `Los números reales de Noticias, a la vista: ${cifra(f.totales.noticias)} noticias, ${cifra(f.totales.papers)} papers, ${cifra(f.totales.medios)} medios y ${cifra(f.totales.reporteros)} reporteros; lo que entra cada día y quién lo lee.`;
  return `<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="author" content="Ricardo López Reyero">
<meta http-equiv="refresh" content="300">
<title>Noticias en números · CapitalTorreon</title>
<meta name="description" content="${esc(descripcion)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${BASE}/monitor">
<meta property="og:type" content="website"><meta property="og:site_name" content="CapitalTorreon"><meta property="og:locale" content="es_MX">
<meta property="og:title" content="Noticias en números"><meta property="og:description" content="${esc(descripcion)}"><meta property="og:url" content="${BASE}/monitor">
<meta property="og:image" content="${BASE}/og.jpg?v=1"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#001240"><meta name="color-scheme" content="dark">
<link rel="icon" type="image/svg+xml" href="/marca.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>html,body{margin:0;background:#00081f;font-family:"Plus Jakarta Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased}body{padding:20px 24px 32px}.mon-marco{max-width:2400px;margin:0 auto}@media (max-width:760px){body{padding:8px 6px 20px}}</style>
</head><body data-author="RLR">${paginaMonitor(f)}<script>${PULSO_JS}</script></body></html>`;
}

// ---------- En el navegador: el periodo, las cifras, las gráficas (hover con los números) y las listas ----------
const MONITOR_JS = `(function(){
var D=JSON.parse(document.getElementById('mn-datos').textContent),C=D.c,P='d30',G='dia';
var MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],DS=['dom','lun','mar','mié','jue','vie','sáb'];
var fmt=function(n){return Number(n||0).toLocaleString('es-MX')},$=function(s){return document.querySelector(s)},$$=function(s){return document.querySelectorAll(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var tip=document.createElement('div');tip.className='mn-tip';tip.hidden=true;document.body.appendChild(tip);
var NOMBRE={hoy:'hoy',d7:'en 7 días',d30:'en 30 días',d365:'en 12 meses',todo:'en total'};
var ANTES={hoy:'ayer',d7:'los 7 días anteriores',d30:'los 30 días anteriores',d365:'los 12 meses anteriores'};
function n(x){return (x.ni||0)+(x.na||0)+(x.nr||0)}
function vis(s){return (s.vg||0)+(s.vbi||0)+(s.vbo||0)+(s.vi||0)+(s.vc||0)+(s.vr||0)+(s.vd||0)+(s.vs||0)+(s.app||0)}
function cambio(a,b){if(b==null||P==='todo')return '';if(P==='hoy')return '<em class="mn-d">ayer '+fmt(b)+'</em>';if(!b)return a?'<em class="mn-d sube">nuevo</em>':'';var r=a/b-1;if(Math.abs(r)<.03)return '<em class="mn-d">＝ igual que '+ANTES[P]+'</em>';return '<em class="mn-d '+(r>0?'sube':'baja')+'">'+(r>0?'▲ ':'▼ ')+(Math.abs(r)>=9.95?Math.round(r+1)+' veces':Math.round(Math.abs(r)*100)+' %')+'</em><em class="mn-d">vs. '+ANTES[P]+'</em>'}
function pone(k,v,sub){var e=document.querySelector('[data-v="'+k+'"]');if(e&&v!=null)e.innerHTML=v;var s=document.querySelector('[data-sub="'+k+'"]');if(s&&sub!=null)s.innerHTML=sub}
// La serie que toca: días, semanas o meses, según el periodo y los datos que hay
function serie(){var d=D.serie.dia,l={hoy:14,d7:7,d30:30}[P];if(l){G='dia';return d.slice(-l)}
  if(P==='d365'){G='semana';return D.serie.semana.slice(-53)}
  var dias=D.serie.dia.length>=120?D.serie.semana.length*7:D.serie.dia.length;
  if(D.serie.mes.length>=8){G='mes';return D.serie.mes}if(D.serie.semana.length>=9){G='semana';return D.serie.semana}G='dia';return d}
function et(d,larga){var p=d.split('-'),t=new Date(d+'T12:00:00Z');if(G==='mes')return MES[+p[1]-1]+(larga||p[1]==='01'?' '+p[0]:'');return (larga?(G==='semana'?'Semana del ':DS[t.getUTCDay()]+' '):'')+(+p[2])+' '+MES[+p[1]-1]+(larga&&G==='semana'?' '+p[0]:'')}
function paso(max){var r=max/3,e=Math.pow(10,Math.floor(Math.log10(Math.max(1,r)))),m=r/e;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*e}
function tope(x,y,w,h,r){r=Math.min(r,w/2,h);return 'M'+x+','+(y+h)+'V'+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h)+'Z'}
function barras(id,filas,series,alto){
  var el=document.getElementById(id);if(!el)return;
  var W=Math.max(300,el.clientWidth),H=alto,ml=52,mr=6,mt=12,mb=28,iw=W-ml-mr,ih=H-mt-mb;
  var tot=filas.map(function(f){return series.reduce(function(s,x){return s+(f[x.k]||0)},0)}),max=Math.max(1,Math.max.apply(null,tot));
  var p=paso(max),top=Math.ceil(max/p)*p,y=function(v){return mt+ih-(v/top)*ih};
  var N=filas.length,bw=iw/Math.max(N,1),g=Math.min(10,Math.max(1,bw*.22)),w=Math.max(1,Math.min(bw-g,90));
  var s='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'">';
  for(var v=0;v<=top+1e-9;v+=p){s+='<line x1="'+ml+'" x2="'+(W-mr)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="rgba(255,255,255,'+(v?'.08':'.22')+')" stroke-width="1"/><text x="'+(ml-8)+'" y="'+(y(v)+4)+'" text-anchor="end" fill="rgba(255,255,255,.5)" font-size="12" font-weight="600">'+fmt(v)+'</text>'}
  var cada=Math.max(1,Math.ceil(N/(W/80)));
  filas.forEach(function(f,i){
    var x=ml+i*bw+(bw-w)/2,base=mt+ih,segs=series.filter(function(sr){return (f[sr.k]||0)>0});
    segs.forEach(function(sr,j){var h=(f[sr.k]/top)*ih,yy=base-h,ultimo=j===segs.length-1;
      s+=ultimo?'<path d="'+tope(x,yy,w,h,4)+'" fill="'+sr.c+'"/>':'<rect x="'+x+'" y="'+(yy+2)+'" width="'+w+'" height="'+Math.max(0,h-2)+'" fill="'+sr.c+'"/>';base=yy});
    if((N-1-i)%cada===0)s+='<text x="'+(x+w/2)+'" y="'+(H-8)+'" text-anchor="middle" fill="rgba(255,255,255,.5)" font-size="12" font-weight="600">'+et(f.d)+'</text>';
    s+='<rect class="mn-hit" data-i="'+i+'" x="'+(ml+i*bw)+'" y="'+mt+'" width="'+bw+'" height="'+ih+'" fill="transparent"/>';
  });
  if(!max||tot.every(function(t){return !t}))s+='<text x="'+(ml+iw/2)+'" y="'+(mt+ih/2)+'" text-anchor="middle" fill="rgba(255,255,255,.45)" font-size="14" font-weight="600">Todavía en cero en este periodo</text>';
  s+='</svg>';el.innerHTML=s;
  el.querySelectorAll('.mn-hit').forEach(function(r){
    r.addEventListener('mousemove',function(e){var f=filas[+r.dataset.i],t=0,h='<b>'+et(f.d,1)+'</b>';series.forEach(function(sr){t+=f[sr.k]||0;h+='<span><i style="background:'+sr.c+'"></i>'+sr.n+'<em>'+fmt(f[sr.k])+'</em></span>'});if(series.length>1)h+='<span class="t">Total<em>'+fmt(t)+'</em></span>';tip.innerHTML=h;tip.hidden=false;var x=e.clientX+16,yy=e.clientY+14;if(x+tip.offsetWidth>innerWidth-8)x=e.clientX-tip.offsetWidth-16;if(yy+tip.offsetHeight>innerHeight-8)yy=e.clientY-tip.offsetHeight-14;tip.style.left=x+'px';tip.style.top=yy+'px';r.setAttribute('fill','rgba(255,255,255,.05)')});
    r.addEventListener('mouseleave',function(){tip.hidden=true;r.setAttribute('fill','transparent')});
  });
}
function chispa(filas){var el=document.getElementById('mn-spark');if(!el)return;var acc=[],t=D.total;for(var i=filas.length-1;i>=0;i--){acc.unshift(t);t-=n(filas[i])}
  var W=Math.max(200,el.clientWidth),H=64,max=Math.max.apply(null,acc),min=Math.min.apply(null,acc.concat([t])),x=function(i){return acc.length<2?W:i/(acc.length-1)*W},y=function(v){return 4+(H-8)*(1-(v-min)/Math.max(1,max-min))};
  var l=acc.map(function(v,i){return (i?'L':'M')+x(i).toFixed(1)+','+y(v).toFixed(1)}).join('');
  el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" preserveAspectRatio="none"><path d="'+l+'L'+W+','+H+'L0,'+H+'Z" fill="rgba(31,175,110,.16)"/><path d="'+l+'" fill="none" stroke="'+C.verde+'" stroke-width="2" stroke-linejoin="round"/><circle cx="'+x(acc.length-1)+'" cy="'+y(acc[acc.length-1])+'" r="4" fill="'+C.verde+'"/></svg>'}
function lista(id,xs,fila,vacio){var el=document.getElementById(id);if(el)el.innerHTML=xs&&xs.length?xs.map(fila).join(''):'<li class="mon-vacio">'+(vacio||'Todavía no hay datos en este periodo.')+'</li>'}
var ini=function(s){return String(s||'?').trim().split(/\\s+/).slice(0,2).map(function(w){return w.charAt(0).toUpperCase()}).join('')};
function todo(){
  var X=D.per[P],s=X.s,a=X.a,filas=serie();
  $$('[data-p]').forEach(function(b){var on=b.dataset.p===P;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  $$('[data-gran]').forEach(function(e){e.textContent=G==='dia'?'por día':G==='semana'?'por semana':'por mes'});
  // Lo que hay: lo nuevo del periodo
  var nn=n(s);pone('nuevas','<i></i>+'+fmt(nn)+' '+NOMBRE[P],cambio(nn,a&&n(a)));
  pone('papers',null,'+'+fmt(s.p)+' '+NOMBRE[P]+' · '+fmt(D.totales.papersMx)+' de México'+cambio(s.p,a&&a.p));
  pone('medios',null,(s.med?'+'+fmt(s.med)+' medios nuevos '+NOMBRE[P]:'que publican y salen aquí con su nombre')+cambio(s.med,a&&a.med));
  pone('reporteros',null,(s.rep?'+'+fmt(s.rep)+' nuevos '+NOMBRE[P]:'personas con nombre y apellido')+' · cada una con su página'+cambio(s.rep,a&&a.rep));
  // Quién lo lee
  var v=vis(s),va=a&&vis(a),b=(s.vg||0)+(s.vbi||0)+(s.vbo||0),ba=a&&((a.vg||0)+(a.vbi||0)+(a.vbo||0)),dias=filas.length&&G==='dia'?filas.length:({hoy:1,d7:7,d30:30,d365:365}[P]||D.serie.dia.length||1);
  pone('visitas',fmt(v),'personas que entraron '+NOMBRE[P]+cambio(v,va));
  var per=(s.u||0)+(s.appL||0);pone('personas',fmt(Math.round(per/Math.max(1,Math.min(dias,D.serie.dia.length||1)))),'distintas en promedio cada día (sitio y app) · '+fmt(per)+' sumadas'+cambio(per,a&&((a.u||0)+(a.appL||0))));
  pone('vistas',fmt((s.pv||0)+(s.app||0)),'páginas y aperturas de la app'+cambio((s.pv||0)+(s.app||0),a&&((a.pv||0)+(a.app||0))));
  pone('buscadores',fmt(b),'Google '+fmt(s.vg)+' · Bing '+fmt(s.vbi)+' · otros '+fmt(s.vbo)+cambio(b,ba));
  var mi=s.ses?Math.round(s.ms/s.ses/6e3)/10:0,mia=a&&a.ses?Math.round(a.ms/a.ses/6e3)/10:null;pone('minutos',String(mi)+'<small>min</small>','tiempo con la página a la vista'+cambio(mi,mia));
  // Qué hacen
  pone('corazones',fmt(s.cor),'noticias y papers marcados como favoritos'+cambio(s.cor,a&&a.cor));
  pone('toques',fmt(s.toque),'veces que tocaron el botón'+cambio(s.toque,a&&a.toque));
  pone('mandadas',fmt(s.mando),'por WhatsApp, redes o liga copiada'+cambio(s.mando,a&&a.mando));
  pone('porliga',fmt((s.vc||0)+(s.vr||0)),'llegaron desde una liga o una red · '+fmt(s.rp)+' vistas previas en chats'+cambio((s.vc||0)+(s.vr||0),a&&((a.vc||0)+(a.vr||0))));
  // Papers
  pone('papersP',fmt(s.p),NOMBRE[P]+cambio(s.p,a&&a.p));pone('papersMx',fmt(s.pmx),'de universidades y centros de México '+NOMBRE[P]+cambio(s.pmx,a&&a.pmx));
  // Gráficas
  var F=filas.map(function(f){var x={};for(var k in f)x[k]=f[k];x.pmun=(f.p||0)-(f.pmx||0);x.vda=(f.vd||0)+(f.vs||0)+(f.app||0);x.vb=(f.vg||0)+(f.vbi||0)+(f.vbo||0);x.vcr=(f.vc||0)+(f.vr||0);return x});
  barras('mn-noticias',F,[{k:'nr',n:'Resto de los medios',c:C.azul},{k:'ni',n:'Independientes',c:C.verde},{k:'na',n:'China y Asia',c:C.ambar}],260);
  barras('mn-papers',F,[{k:'pmun',n:'Del mundo',c:C.azul},{k:'pmx',n:'De México',c:C.verde}],260);
  barras('mn-visitas',F,[{k:'vda',n:'Directas y la app',c:C.azul},{k:'vb',n:'Buscadores',c:C.verde},{k:'vcr',n:'Ligas compartidas y redes',c:C.ambar},{k:'vi',n:'Asistentes de IA',c:C.violeta}],250);
  barras('mn-robots',F,[{k:'rg',n:'Google',c:C.azul},{k:'rb',n:'Bing',c:C.verde},{k:'ri',n:'Asistentes de IA',c:C.violeta},{k:'rp',n:'Vistas previas',c:C.ambar}],250);
  chispa(P==='todo'||P==='d365'?filas:D.serie.dia.slice(-90));
  // Los que más
  lista('mn-top-medios',X.medios,function(m,i){return '<li><a href="/medios/'+esc(m.dominio)+'"><span class="mn-pos">'+(i+1)+'</span><span class="mn-logo" data-l="'+esc(ini(m.nombre).charAt(0))+'"><img src="/medio/'+encodeURIComponent(m.dominio)+'" alt="" loading="lazy" onerror="this.remove()"></span><span class="mn-txt"><b>'+esc(m.nombre)+'</b><small>'+(m.b||'')+' '+esc(m.dominio)+'</small></span><span class="mn-num"><b>'+fmt(m.n)+'</b><small>noticias</small></span></a></li>'});
  lista('mn-top-rep',X.escritores,function(r,i){return '<li><a href="/reporteros/'+esc(r.id)+'"><span class="mn-pos">'+(i+1)+'</span><span class="mn-logo mn-cara" data-l="'+esc(ini(r.nombre))+'"><img src="/firma/'+encodeURIComponent(r.id)+'" alt="" loading="lazy" onerror="this.remove()"></span><span class="mn-txt"><b>'+esc(r.nombre)+'</b><small>'+esc(r.medio)+'</small></span><span class="mn-num"><b>'+fmt(r.n)+'</b><small>noticias</small></span></a></li>'});
  var h=X.historias||[],eh=document.getElementById('mn-hist');
  if(eh)eh.innerHTML=h.length?'<a class="mn-hist1" href="/noticia/'+esc(h[0].mejor)+'"><b class="mn-hist-n">'+fmt(h[0].medios)+'</b><span><small>medios distintos la contaron</small>'+esc(h[0].titulo)+'</span></a><ol class="mn-hist-mas">'+h.slice(1).map(function(x){return '<li><a href="/noticia/'+esc(x.mejor)+'"><b>'+fmt(x.medios)+'</b><span>'+esc(x.titulo)+'</span></a></li>'}).join('')+'</ol>':'<p class="mon-vacio">Ninguna historia la contaron 5 medios o más en este periodo.</p>';
  // Temas
  var tt=X.temas||[],tot=tt.reduce(function(s,x){return s+x.n},0),mx=Math.max.apply(null,[1].concat(tt.map(function(x){return x.n})));
  $('#mn-temas-sub').textContent=fmt(tot)+' noticias '+NOMBRE[P]+(P!=='todo'?' · la flecha compara contra '+ANTES[P]:'');
  lista('mn-temas',tt,function(t){var r=t.antes?t.n/t.antes:0,fl=P==='todo'||!t.antes?'':r>1.08?'<em class="sube">▲ '+Math.round((r-1)*100)+' %</em>':r<.92?'<em class="baja">▼ '+Math.round((1-r)*100)+' %</em>':'<em>＝</em>';
    return '<li><a href="'+(t.k==='otros'?'/temas':'/temas/'+esc(t.k))+'" title="'+esc(t.nombre)+': '+fmt(t.n)+' noticias"><span class="mn-bn">'+esc(t.nombre)+'</span><span class="mn-bb"><i style="width:'+Math.max(.6,t.n/mx*100).toFixed(1)+'%"></i></span><span class="mn-bv">'+fmt(t.n)+'<small>'+(tot?Math.round(t.n/tot*1000)/10:0)+' %</small></span>'+fl+'</a></li>'});
  var tn=X.tonos||{},tT=(tn.buena||0)+(tn.mala||0)+(tn.neutra||0),pc=function(x){return tT?Math.round((x||0)/tT*1000)/10:0};
  $('#mn-tono').innerHTML=tT?'<div class="mn-tono"><i style="flex:'+(tn.buena||0)+';background:'+C.verde+'"></i><i style="flex:'+(tn.neutra||0)+';background:rgba(255,255,255,.28)"></i><i style="flex:'+(tn.mala||0)+';background:#F0706F"></i></div><div class="mn-tono-l"><span><i class="k" style="background:'+C.verde+'"></i>Buenas <b>'+pc(tn.buena)+' %</b></span><span><i class="k" style="background:rgba(255,255,255,.28)"></i>Solo informan <b>'+pc(tn.neutra)+' %</b></span><span><i class="k" style="background:#F0706F"></i>Malas <b>'+pc(tn.mala)+' %</b></span></div>':'<p class="mon-vacio">Sin datos en este periodo.</p>';
  var ti=(X.idiomas||[]).reduce(function(s,x){return s+x.n},0);lista('mn-idiomas',X.idiomas,function(x){return '<li><span>'+esc(x.nombre)+'</span><b>'+(ti?Math.round(x.n/ti*1000)/10:0)+' %</b><small>'+fmt(x.n)+'</small></li>'});
  var tp=(X.paises||[]).reduce(function(s,x){return s+x.n},0);lista('mn-paises',X.paises,function(x){return '<li><span>'+(x.b||'')+' '+esc(x.nombre)+'</span><b>'+(tp?Math.round(x.n/tp*1000)/10:0)+' %</b><small>'+fmt(x.n)+'</small></li>'});
  var ar=X.areas||[],am=Math.max.apply(null,[1].concat(ar.map(function(x){return x.n})));
  lista('mn-areas',ar,function(x){return '<li><span class="mn-bn">'+esc(x.k)+'</span><span class="mn-bb"><i style="width:'+Math.max(.6,x.n/am*100).toFixed(1)+'%"></i></span><span class="mn-bv">'+fmt(x.n)+'</span></li>'},'Sin papers en este periodo.');
  // La tabla
  var et2=function(d){return et(d,1)};
  $('#mn-tabla').innerHTML='<table class="mon-tabla"><thead><tr><th>'+(G==='dia'?'Día':G==='semana'?'Semana':'Mes')+'</th><th class="n">Noticias</th><th class="n">Independientes</th><th class="n">China y Asia</th><th class="n">Papers</th><th class="n">Visitas</th><th class="n">Desde buscadores</th><th class="n">Robot Google</th><th class="n">Robot Bing</th><th class="n">Corazones</th><th class="n">Compartidas</th></tr></thead><tbody>'+F.slice().reverse().map(function(x){return '<tr><td>'+et2(x.d)+'</td><td class="n">'+fmt(n(x))+'</td><td class="n">'+fmt(x.ni)+'</td><td class="n">'+fmt(x.na)+'</td><td class="n">'+fmt(x.p)+'</td><td class="n">'+fmt(vis(x))+'</td><td class="n">'+fmt(x.vb)+'</td><td class="n">'+fmt(x.rg)+'</td><td class="n">'+fmt(x.rb)+'</td><td class="n">'+fmt(x.cor)+'</td><td class="n">'+fmt(x.mando)+'</td></tr>'}).join('')+'</tbody></table>';
}
function elige(p){if(!D.per[p])return;P=p;try{localStorage.setItem('mon_periodo',p)}catch(e){}var u=new URL(location.href);if(p==='d30')u.searchParams.delete('p');else u.searchParams.set('p',p);history.replaceState(null,'',u);todo()}
var q=new URLSearchParams(location.search).get('p');try{P=D.per[q]?q:(D.per[localStorage.getItem('mon_periodo')]?localStorage.getItem('mon_periodo'):'d30')}catch(e){}
$$('[data-p]').forEach(function(b){b.onclick=function(){elige(b.dataset.p)}});
function haces(){$$('[data-hace]').forEach(function(e){var t=+e.dataset.hace;if(!t)return;var m=Math.max(0,Math.round((Date.now()-t)/6e4));e.textContent=m<1?'hace un momento':m<60?'hace '+m+' min':m<1440?'hace '+Math.round(m/60)+' h':'hace '+Math.round(m/1440)+' días';e.classList.toggle('tarde',m>60)})}
var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(todo,150)});todo();haces();
setInterval(function(){var e=document.getElementById('mon-hora');if(e)e.textContent=new Date().toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit',hour12:false});haces()},15000);
var pant=function(){var m=document.querySelector('.mon-marco');if(!m)return;if(document.fullscreenElement)document.exitFullscreen();else if(m.requestFullscreen)m.requestFullscreen()};
var bp=document.getElementById('mon-pantalla');if(bp)bp.onclick=pant;
document.addEventListener('keydown',function(e){var t=(e.target&&e.target.tagName)||'';if(/INPUT|TEXTAREA|SELECT/.test(t)||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='f'||e.key==='F'){e.preventDefault();pant()}var i=+e.key;if(i>=1&&i<=D.periodos.length)elige(D.periodos[i-1][0])});
})();`;
// ---------- Estilos: los de los monitores de la casa (lienzo navy del Data Room) ----------
const ESTILOS = `
.mon{--m-azul:#2A89FB;--m-verde:#56EF9F;--m-ambar:#FBB315;--m-rojo:#F0706F;--m-t1:#fff;--m-t2:rgba(255,255,255,.66);--m-t3:rgba(255,255,255,.46);--m-raya:rgba(255,255,255,.1);
  position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;background:#001240;color:var(--m-t1);border-radius:26px;box-shadow:0 24px 60px rgba(0,18,64,.22);
  padding:28px 36px 22px;display:grid;gap:16px;align-content:start;font-size:15px;line-height:1.3}
.mon *{box-sizing:border-box}
.mon::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(60% 34% at 12% 0%,rgba(42,137,251,.20),transparent 70%),radial-gradient(46% 26% at 100% 16%,rgba(86,239,159,.09),transparent 70%),radial-gradient(70% 30% at 50% 100%,rgba(0,57,200,.22),transparent 72%)}
.mon a{color:inherit;text-decoration:none}
.mon-cab{display:flex;align-items:center;gap:18px;min-width:0;flex-wrap:wrap}
.mon-logo-caja{display:flex;align-items:center;gap:10px}.mon-logo{height:30px;width:30px;display:block}.mon-logo-txt{font-size:19px;font-weight:800;letter-spacing:-.01em}
.mon-cab-der{margin-left:auto;display:flex;align-items:center;gap:18px;min-width:0}
.mon-sinc{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:var(--m-t2);white-space:nowrap;cursor:help}
.mon-sinc i{width:9px;height:9px;border-radius:50%;background:var(--m-verde);box-shadow:0 0 0 4px rgba(86,239,159,.16)}
.mon-fecha{font-size:15px;font-weight:600;color:var(--m-t2);white-space:nowrap}.mon-fecha::first-letter{text-transform:uppercase}
.mon-hora{font-size:30px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1}
.mon-cambia-caja{position:relative}
.mon-cambia{display:inline-flex;align-items:center;gap:8px;font-size:17px;font-weight:700;color:#fff;border-left:.5px solid rgba(255,255,255,.22);padding:4px 10px 4px 18px;white-space:nowrap}
.mon-boton{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px;border-radius:10px;border:.5px solid rgba(255,255,255,.28);background:rgba(255,255,255,.05);color:#fff;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background-color .25s,color .25s,border-color .25s,transform .35s}
.mon-boton svg{width:17px;height:17px}.mon-boton:hover{background:var(--m-verde);border-color:var(--m-verde);color:#001240;transform:translateY(-2px)}
.mon-boton-ico{width:38px;padding:0;justify-content:center}
.mon-marco:fullscreen{overflow:auto;background:#001240;padding:0}
.mon-marco:fullscreen .mon{min-height:100vh;border-radius:0;box-shadow:none;padding:28px 44px 22px}
.mon-tarjeta{min-width:0;background:rgba(255,255,255,.035);border:.5px solid var(--m-raya);border-radius:20px;padding:20px 24px}
a.mon-tarjeta{transition:border-color .25s,background .25s}a.mon-tarjeta:hover{border-color:rgba(86,239,159,.5);background:rgba(255,255,255,.06)}
.mon-ceja{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--m-t3);line-height:1.3}
.mon-ceja .punto{width:9px;height:9px;border-radius:50%;flex:none}
.mon-val{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 9px;margin-top:6px;font-size:clamp(30px,2.4vw,46px);font-weight:800;letter-spacing:-.025em;line-height:1.08;white-space:nowrap;font-variant-numeric:tabular-nums}
.mon-val small{font-size:15px;font-weight:600;letter-spacing:0;color:var(--m-t2)}
.mon-sub{margin-top:6px;font-size:13.5px;font-weight:500;color:var(--m-t2);line-height:1.45}.mon-sub b{color:#fff;font-weight:700}
.mon-titulo{display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;margin-bottom:12px}
.mon-titulo h2{margin:0;font-size:19px;font-weight:700;letter-spacing:-.01em;color:#fff}.mon-titulo .mon-sub{margin:0}
.mon-leyenda{display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:6px 18px;font-size:13px;font-weight:600;color:var(--m-t2)}
.mon-leyenda span{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.mon .k{display:inline-block;flex:none;width:11px;height:11px;border-radius:3px;vertical-align:middle}
.mon-h1{display:flex;flex-direction:column;justify-content:space-between;padding:24px 28px;background:linear-gradient(160deg,rgba(42,137,251,.22),rgba(255,255,255,.03) 60%);border-color:rgba(86,239,159,.35)}
.mon-h1 .mon-ceja{color:var(--m-verde)}
.mon-h1-num{display:flex;align-items:baseline;gap:14px;line-height:.9;margin:10px 0 4px}
.mon-h1-num b{font-size:clamp(72px,7vw,132px);font-weight:800;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
.mon-h1-pie{display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;margin-top:12px;font-size:14.5px;font-weight:500;color:var(--m-t2)}.mon-h1-pie b{color:#fff;font-weight:800}
.mon-estado{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:20px;border:.5px solid rgba(86,239,159,.5);background:rgba(86,239,159,.12);color:#fff;font-weight:700}
.mon-estado i{width:8px;height:8px;border-radius:50%;background:var(--m-verde)}
.mon-tabla{width:100%;border-collapse:collapse;font-size:14px}
.mon-tabla th{text-align:left;font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--m-t3);padding:0 8px 10px;white-space:nowrap}
.mon-tabla td{padding:8px;border-top:.5px solid var(--m-raya);color:var(--m-t2);white-space:nowrap}
.mon-tabla .n{text-align:right;font-variant-numeric:tabular-nums}.mon-tabla td.n{color:#fff;font-weight:700}
.mon-vacio{padding:18px 0;font-size:15px;color:var(--m-t2)}
.mon-pie{display:flex;justify-content:space-between;gap:20px;font-size:12px;font-weight:500;color:var(--m-t3);line-height:1.45}.mon-pie span:last-child{text-align:right;white-space:nowrap}
.mn-lema{margin:-4px 0 0;font-size:15px;font-weight:500;color:var(--m-t2)}
.mn-heroe{display:grid;gap:16px;grid-template-columns:1.5fr repeat(3,1fr);grid-template-rows:auto auto}
.mn-h1{grid-row:1 / 3}
.mn-spark{height:64px;margin:6px 0 2px}.mn-spark svg{display:block;width:100%;height:64px}
.mn-tile{display:flex;flex-direction:column;justify-content:center}
.mn-narra ul{margin:10px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:10px 28px}
.mn-narra li{position:relative;padding-left:18px;font-size:16px;line-height:1.45;color:var(--m-t2)}.mn-narra li b{color:#fff}
.mn-narra li::before{content:"";position:absolute;left:0;top:.55em;width:7px;height:7px;border-radius:50%;background:#1FAF6E}
.mn-dos{display:grid;gap:16px;grid-template-columns:1.55fr 1fr}
.mn-graf{min-height:230px}.mn-graf svg{display:block;font-family:inherit}
.mn-modos{display:inline-flex;padding:3px;border-radius:20px;border:.5px solid rgba(255,255,255,.22)}
.mn-modos button{font:inherit;font-size:13px;font-weight:700;color:var(--m-t2);background:none;border:0;padding:6px 14px;border-radius:16px;cursor:pointer}
.mn-modos button.on{background:var(--m-verde);color:#001240}
.mn-tres{display:grid;gap:16px;grid-template-columns:1fr 1fr 1.25fr}
.mn-top{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.mn-top a{display:flex;align-items:center;gap:14px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.03);border:.5px solid transparent;transition:border-color .2s,background .2s}
.mn-top a:hover{border-color:rgba(86,239,159,.45);background:rgba(255,255,255,.06)}
.mn-pos{width:26px;font-size:20px;font-weight:800;color:var(--m-t3);text-align:center}
.mn-logo{position:relative;width:42px;height:42px;border-radius:10px;background:#fff;flex:none;overflow:hidden;display:grid;place-items:center}
.mn-logo::before{content:attr(data-l);font-size:17px;font-weight:800;color:#001240}.mn-logo img{position:absolute;inset:4px;width:calc(100% - 8px);height:calc(100% - 8px);object-fit:contain}
.mn-cara{border-radius:50%;background:#2A89FB}.mn-cara::before{color:#fff;font-size:14px}.mn-cara img{inset:0;width:100%;height:100%;object-fit:cover}
.mn-txt{min-width:0;flex:1;display:flex;flex-direction:column}.mn-txt b{font-size:16px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mn-txt small{font-size:12.5px;color:var(--m-t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn-num{display:flex;flex-direction:column;align-items:flex-end}.mn-num b{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}.mn-num small{font-size:11.5px;color:var(--m-t3)}
.mn-hist1{display:flex;gap:16px;align-items:flex-start;padding:14px 16px;border-radius:16px;background:linear-gradient(160deg,rgba(201,138,18,.20),rgba(255,255,255,.03) 70%);border:.5px solid rgba(251,179,21,.35)}
.mn-hist1:hover{border-color:rgba(251,179,21,.7)}
.mn-hist-n{font-size:54px;font-weight:800;letter-spacing:-.04em;line-height:.9;color:#FBB315;font-variant-numeric:tabular-nums}
.mn-hist1 span{font-size:17px;font-weight:700;line-height:1.3}.mn-hist1 small{display:block;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--m-t3);margin-bottom:4px}
.mn-hist-mas{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:4px}
.mn-hist-mas a{display:flex;gap:12px;align-items:baseline;padding:6px 8px;border-radius:10px;font-size:13.5px;color:var(--m-t2)}.mn-hist-mas a:hover{background:rgba(255,255,255,.05);color:#fff}
.mn-hist-mas b{min-width:30px;text-align:right;color:#fff;font-weight:800;font-variant-numeric:tabular-nums}
.mn-hist-mas span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn-barras{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.mn-barras a{display:grid;grid-template-columns:150px 1fr 110px 74px;align-items:center;gap:12px;padding:5px 6px;border-radius:8px}
.mn-barras a:hover{background:rgba(255,255,255,.05)}
.mn-bn{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn-bb{height:12px;border-radius:0 4px 4px 0;background:rgba(255,255,255,.04)}.mn-bb i{display:block;height:100%;border-radius:0 4px 4px 0;background:#2A89FB}
.mn-bv{text-align:right;font-size:14.5px;font-weight:800;font-variant-numeric:tabular-nums}.mn-bv small{margin-left:6px;font-size:12px;font-weight:600;color:var(--m-t3)}
.mn-barras em{font-style:normal;font-size:12.5px;font-weight:700;color:var(--m-t3);white-space:nowrap}.mn-barras em.sube{color:var(--m-verde)}.mn-barras em.baja{color:#FF9C9B}
.mn-col{display:grid;gap:16px;align-content:start}
.mn-tono{display:flex;gap:2px;height:16px;border-radius:5px;overflow:hidden}.mn-tono i{display:block;min-width:2px}
.mn-tono-l{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:10px;font-size:13.5px;color:var(--m-t2)}.mn-tono-l span{display:inline-flex;align-items:center;gap:7px}.mn-tono-l b{color:#fff}
.mn-mini{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px 18px}
.mn-mini li{display:flex;align-items:baseline;gap:8px;font-size:13.5px;color:var(--m-t2);border-top:.5px solid var(--m-raya);padding-top:6px}
.mn-mini li span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mn-mini li b{color:#fff;font-weight:800;font-variant-numeric:tabular-nums}.mn-mini li small{font-size:11.5px;color:var(--m-t3);font-variant-numeric:tabular-nums}
.mn-gente-tiles{display:grid;gap:16px;grid-template-columns:1fr 1fr;align-content:start}
.mn-gente-tiles .mn-tile:last-child:nth-child(odd){grid-column:1 / -1}
.mn-nota{margin-top:10px}
.mn-robots{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.mn-robots span{display:inline-flex;align-items:baseline;gap:8px;padding:6px 12px;border-radius:20px;border:.5px solid rgba(255,255,255,.18);font-size:13px;color:var(--m-t2);cursor:help}.mn-robots b{color:#fff;font-weight:800;font-variant-numeric:tabular-nums}
.mn-tabla-caja summary{cursor:pointer;font-size:15px;font-weight:700;color:var(--m-t2)}.mn-tabla-caja[open] summary{margin-bottom:12px;color:#fff}
.mn-tabla-scroll{max-height:420px;overflow:auto}
.mn-tip{position:fixed;z-index:50;pointer-events:none;min-width:190px;padding:10px 12px;border-radius:12px;background:#0a2160;border:.5px solid rgba(255,255,255,.22);box-shadow:0 14px 30px rgba(0,0,0,.4);color:#fff;font:600 13px/1.4 "Plus Jakarta Sans",system-ui,sans-serif}
.mn-tip b{display:block;margin-bottom:4px;font-size:13.5px}.mn-tip b::first-letter{text-transform:uppercase}
.mn-tip span{display:flex;align-items:center;gap:7px;color:rgba(255,255,255,.75)}.mn-tip span i{width:9px;height:9px;border-radius:3px}.mn-tip em{margin-left:auto;padding-left:14px;font-style:normal;color:#fff;font-weight:800}
.mn-tip span.t{margin-top:4px;padding-top:4px;border-top:.5px solid rgba(255,255,255,.2)}
@media (max-width:1500px){.mn-heroe{grid-template-columns:repeat(3,1fr)}.mn-h1{grid-column:1 / -1;grid-row:auto}.mn-tres{grid-template-columns:1fr 1fr}.mn-hist{grid-column:1 / -1}}
@media (max-width:1100px){.mn-dos{grid-template-columns:1fr}.mon-pie{flex-direction:column}.mon-pie span:last-child{text-align:left;white-space:normal}.mon-cab-der{margin-left:0}}
@media (max-width:760px){.mon{padding:18px 14px;border-radius:18px}.mn-heroe,.mn-tres,.mn-gente-tiles{grid-template-columns:1fr}.mn-barras a{grid-template-columns:110px 1fr 86px}.mn-barras em{display:none}.mon-h1-num b{font-size:64px}.mn-narra ul{grid-template-columns:1fr}.mon-fecha{display:none}}
.mn-periodos{display:inline-flex;padding:3px;border-radius:22px;border:.5px solid rgba(255,255,255,.22);background:rgba(255,255,255,.03)}
.mn-periodos button{font:inherit;font-size:14px;font-weight:700;color:var(--m-t2);background:none;border:0;padding:7px 15px;border-radius:18px;cursor:pointer;white-space:nowrap;transition:background .2s,color .2s}
.mn-periodos button:hover{color:#fff}.mn-periodos button.on{background:var(--m-verde);color:#001240}
.mn-sec{display:flex;align-items:baseline;gap:12px;margin:14px 0 -2px;font-size:22px;font-weight:800;letter-spacing:-.015em;color:#fff}
.mn-sec span{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(86,239,159,.14);border:.5px solid rgba(86,239,159,.45);color:var(--m-verde);font-size:14px;font-weight:800;transform:translateY(-3px)}
.mn-sec small{font-size:14px;font-weight:500;color:var(--m-t3);letter-spacing:0}
.mn-gran{font-weight:600;color:var(--m-t3);font-size:15px}
.mn-d{display:inline-block;margin-left:8px;font-style:normal;font-size:12.5px;font-weight:700;color:var(--m-t3);white-space:nowrap}.mn-d.sube{color:var(--m-verde)}.mn-d.baja{color:#FF9C9B}.mn-d+.mn-d{margin-left:5px;font-weight:600}
.mn-h1-pie2{margin-top:6px}
.mn-papers-fila{grid-template-columns:1fr 1fr}
.mn-barras-c li{display:grid;grid-template-columns:200px 1fr 90px;align-items:center;gap:12px;padding:5px 6px}
.mn-sistema{display:grid;gap:12px;grid-template-columns:repeat(6,1fr)}
.mn-pild{display:flex;flex-direction:column;gap:4px;padding:14px 18px;border-radius:16px;background:rgba(255,255,255,.035);border:.5px solid var(--m-raya)}
.mn-pild span{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--m-t3)}
.mn-pild b{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}.mn-pild b::first-letter{text-transform:uppercase}.mn-pild b.tarde{color:#FBB315}
.mn-moneda{display:inline-grid;place-items:center;width:34px;height:34px;margin-right:4px;border-radius:50%;background:#1FAF6E;color:#fff;font-size:19px;font-weight:800;align-self:center}
.mn-top .mon-vacio,.mn-mini .mon-vacio,.mn-barras .mon-vacio{list-style:none;border:0;grid-column:1 / -1}
@media (max-width:1500px){.mn-sistema{grid-template-columns:repeat(3,1fr)}}
@media (max-width:1100px){.mn-papers-fila{grid-template-columns:1fr}.mon-cab{gap:12px}.mn-periodos{order:5;width:100%;justify-content:space-between}.mn-periodos button{flex:1;padding:8px 6px}}
@media (max-width:760px){.mn-sistema{grid-template-columns:1fr 1fr}.mn-barras-c li{grid-template-columns:110px 1fr 60px}.mn-sec{font-size:19px}.mn-sec small{display:none}.mon-hora{font-size:24px}.mon-sinc span{display:none}.mn-periodos button{font-size:13px}}
`;
