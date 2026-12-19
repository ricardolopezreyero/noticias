// RLR · Ricardo López Reyero · Noticias CapitalTorreon · 19-dic-2026
// El monitor público (/monitor): «que todo mundo pueda ver las métricas… si todo mundo oculta sus datos, aquí están
// expuestos… todo real». Cuántas noticias, papers, medios, reporteros y centros hay; lo que entra cada día; quién
// escribe más; la historia que más medios contaron; los temas; y la gente: visitas, de dónde llegan, corazones,
// compartidas y minutos. Pensado para la pantalla grande de la oficina; también se ve en el Data Room (espejo).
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

// ---------- La foto: todo lo que pinta el monitor ----------
const filas = (p) => p.then((r) => r.results || []).catch((e) => { console.warn("monitor", e?.message || e); return []; });
const uno = (p) => p.catch((e) => { console.warn("monitor", e?.message || e); return null; });

export async function armarFoto(env) {
  const db = env.DB, ahora = Date.now(), hoy = diaDe(ahora), desde = Date.parse(diaDe(ahora - DIAS_SERIE * DIA) + "T00:00:00Z") + LOCAL, desdeDia = diaDe(desde);
  const grupos = await filas(db.prepare("SELECT nombre, grupo, tipo FROM medios_candidatos WHERE aceptado = 1").all());
  const ind = JSON.stringify(grupos.filter((g) => g.grupo === "independientes").map((g) => g.nombre)), asia = JSON.stringify(grupos.filter((g) => g.grupo === "asia").map((g) => g.nombre));
  const COMPARTIDA = `(que LIKE 'WhatsApp · %' OR que LIKE 'Telegram · %' OR que LIKE 'X · %' OR que LIKE 'Facebook · %' OR que LIKE 'correo · %' OR que LIKE 'copió %' OR que LIKE 'mandó %' OR que LIKE 'descargó %')`;
  const [tot, porDia, papersDia, trafico, appDia, corDia, corPDia, compDia, topMedios, topRep, nombresRep, temas, temas7, temas14, tonos, idiomas, paises, hist, uso, finos] = await Promise.all([
    uno(db.prepare(`SELECT (SELECT COUNT(*) FROM articulos WHERE titulo IS NOT NULL) AS noticias, (SELECT COUNT(*) FROM articulos WHERE titulo IS NOT NULL AND imagen IS NOT NULL) AS conFoto,
      (SELECT COUNT(*) FROM papers WHERE ${VISIBLES} AND dia <= ?1) AS papers, (SELECT COUNT(*) FROM papers WHERE ${VISIBLES} AND dia <= ?1 AND mexico = 1) AS papersMx,
      (SELECT COUNT(*) FROM medios WHERE total > 0) AS medios, (SELECT COUNT(DISTINCT lugar) FROM papers_lugar) AS centros, (SELECT COUNT(*) FROM papers_autores) AS autores,
      (SELECT COUNT(DISTINCT m.pais) FROM medios m WHERE m.total > 0 AND m.pais IS NOT NULL) AS paises, (SELECT COUNT(*) FROM suscripciones WHERE activa = 1) AS suscripciones,
      (SELECT COUNT(*) FROM dispositivos) AS dispositivos, (SELECT MIN(creado) FROM articulos) AS desde`).bind(visibleHasta()).first()),
    filas(db.prepare(`SELECT ${SQL_DIA("creado")} AS d, CASE WHEN fuente IN (SELECT value FROM json_each(?1)) THEN 'i' WHEN fuente IN (SELECT value FROM json_each(?2)) THEN 'a' ELSE 'r' END AS g, COUNT(*) AS n
      FROM articulos WHERE titulo IS NOT NULL AND creado >= ?3 GROUP BY d, g`).bind(ind, asia, desde).all()),
    filas(db.prepare(`SELECT dia AS d, COUNT(*) AS n, SUM(mexico) AS mx FROM papers WHERE ${VISIBLES} AND dia <= ? AND dia >= ? GROUP BY dia`).bind(visibleHasta(), desdeDia).all()),
    filas(db.prepare("SELECT dia AS d, clave, n FROM trafico WHERE dia >= ?").bind(desdeDia).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("inicio")} AS d, COUNT(*) AS n, SUM(visible_ms) AS ms, SUM(CASE WHEN visible_ms > 0 THEN 1 ELSE 0 END) AS conMs FROM uso_visitas WHERE inicio >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("creado")} AS d, COUNT(*) AS n FROM senales WHERE tipo = 1 AND creado >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("creado")} AS d, COUNT(*) AS n FROM papers_senales WHERE tipo = 'favorita' AND creado >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT ${SQL_DIA("t")} AS d, SUM(CASE WHEN ${COMPARTIDA} THEN 1 ELSE 0 END) AS mando, SUM(CASE WHEN ${COMPARTIDA} THEN 0 ELSE 1 END) AS toque FROM uso_eventos WHERE tipo = 'compartir' AND t >= ? GROUP BY d`).bind(desde).all()),
    filas(db.prepare(`SELECT a.dominio, COALESCE(m.nombre, MAX(a.fuente)) AS nombre, m.pais, COUNT(*) AS n FROM articulos a LEFT JOIN medios m ON m.dominio = a.dominio WHERE a.titulo IS NOT NULL GROUP BY a.dominio ORDER BY n DESC LIMIT 3`).all()),
    filas(db.prepare(`SELECT reportero AS id, COUNT(*) AS n FROM notas_reportero GROUP BY reportero ORDER BY n DESC LIMIT 40`).all()),
    filas(db.prepare("SELECT nombre FROM reporteros").all()),
    filas(db.prepare("SELECT tema AS k, COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL GROUP BY tema ORDER BY n DESC").all()),
    filas(db.prepare("SELECT tema AS k, COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL AND creado >= ? GROUP BY tema").bind(ahora - 7 * DIA).all()),
    filas(db.prepare("SELECT tema AS k, COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL AND creado >= ? AND creado < ? GROUP BY tema").bind(ahora - 14 * DIA, ahora - 7 * DIA).all()),
    filas(db.prepare("SELECT tono AS k, COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL GROUP BY tono").all()),
    filas(db.prepare("SELECT idioma AS k, COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL GROUP BY idioma ORDER BY n DESC").all()),
    filas(db.prepare("SELECT m.pais AS k, COUNT(*) AS n FROM articulos a JOIN medios m ON m.dominio = a.dominio WHERE a.titulo IS NOT NULL AND m.pais IS NOT NULL GROUP BY m.pais ORDER BY n DESC LIMIT 10").all()),
    filas(db.prepare("SELECT id, titulo, mejor, medios, notas, tema, primera FROM historias ORDER BY medios DESC, notas DESC LIMIT 14").all()),
    uno(db.prepare(`SELECT (SELECT COUNT(*) FROM senales WHERE tipo = 1) AS corazones, (SELECT COUNT(*) FROM papers_senales WHERE tipo = 'favorita') AS corazonesPapers,
      (SELECT COUNT(*) FROM uso_visitas) AS aperturas, (SELECT COUNT(DISTINCT COALESCE(quien, equipo)) FROM uso_visitas) AS lectores,
      (SELECT SUM(visible_ms) FROM uso_visitas WHERE visible_ms > 0) AS msApp, (SELECT COUNT(*) FROM uso_visitas WHERE visible_ms > 0) AS conMsApp,
      (SELECT COUNT(*) FROM uso_visitas WHERE referido IS NOT NULL AND referido != '') AS llegaronPorLiga`).first()),
    cuentasDeTemas(env).catch(() => new Map()),
  ]);

  // Reporteros: solo personas (no «Redacción», no agencias)
  const personas = nombresRep.filter((r) => esPersona(r.nombre)).length;
  const candidatos = topRep.length ? await filas(db.prepare(`SELECT id, nombre FROM reporteros WHERE id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(topRep.map((r) => r.id))).all()) : [];
  const nombreDe = new Map(candidatos.map((r) => [r.id, r.nombre]));
  const escritores = [];
  for (const r of topRep) {
    const nombre = nombreDe.get(r.id); if (!nombre || !esPersona(nombre)) continue;
    const casa = await uno(db.prepare("SELECT n.dominio, COALESCE(m.nombre, n.dominio) AS medio, COUNT(*) AS c FROM notas_reportero n LEFT JOIN medios m ON m.dominio = n.dominio WHERE n.reportero = ? GROUP BY n.dominio ORDER BY c DESC LIMIT 1").bind(r.id).first());
    escritores.push({ id: r.id, nombre, n: r.n, medio: casa?.medio || "", dominio: casa?.dominio || "" });
    if (escritores.length === 3) break;
  }

  // Las series por día, del primer día con datos a hoy
  const mapa = new Map(), fila = (d) => { let f = mapa.get(d); if (!f) mapa.set(d, (f = { d })); return f; };
  for (const x of porDia) fila(x.d)["n" + x.g] = x.n;
  for (const x of papersDia) { const f = fila(x.d); f.p = x.n; f.pmx = x.mx || 0; }
  for (const x of trafico) { const f = fila(x.d); f[x.clave] = (f[x.clave] || 0) + x.n; }
  for (const x of appDia) { const f = fila(x.d); f.app = x.n; f.msApp = x.ms || 0; f.conMsApp = x.conMs || 0; }
  for (const x of corDia) fila(x.d).cor = (fila(x.d).cor || 0) + x.n;
  for (const x of corPDia) fila(x.d).cor = (fila(x.d).cor || 0) + x.n;
  for (const x of compDia) { const f = fila(x.d); f.mando = (f.mando || 0) + (x.mando || 0); f.toque = (f.toque || 0) + (x.toque || 0); }
  const primero = [...mapa.keys()].filter((d) => (mapa.get(d).nr || mapa.get(d).ni || mapa.get(d).na || mapa.get(d).p)).sort()[0] || hoy;
  const dias = [];
  for (let d = primero; d <= hoy; d = new Date(Date.parse(d + "T12:00:00Z") + DIA).toISOString().slice(0, 10)) {
    const f = mapa.get(d) || { d };
    dias.push({
      d, ni: f.ni || 0, na: f.na || 0, nr: f.nr || 0, p: f.p || 0,
      // visitas de personas: buscadores (Google, Bing y los demás), ligas compartidas y redes, y lo demás (directas, la app, otros sitios, asistentes de IA)
      vb: (f["o:google"] || 0) + (f["o:bing"] || 0) + (f["o:buscadores"] || 0), vg: f["o:google"] || 0, vbi: f["o:bing"] || 0,
      vc: (f["o:compartida"] || 0) + (f["o:redes"] || 0), vi: f["o:ia"] || 0,
      vd: (f["o:directa"] || 0) + (f["o:sitios"] || 0) + (f["o:ia"] || 0) + (f.app || 0),
      pv: Object.keys(f).filter((k) => k.startsWith("p:")).reduce((s, k) => s + f[k], 0), app: f.app || 0, u: f["u:personas"] || 0,
      rg: f["r:google"] || 0, rb: f["r:bing"] || 0, ri: f["r:ia"] || 0, rp: f["r:previa"] || 0, ro: f["r:otros"] || 0,
      cor: f.cor || 0, toque: (f.toque || 0) + (f["c:toque"] || 0), mando: (f.mando || 0) + (f["c:mando"] || 0),
      ms: (f["ms:sitio"] || 0) + (f.msApp || 0), ses: (f["ses:sitio"] || 0) + (f.conMsApp || 0),
    });
  }
  const suma = (k, desdeD = "") => dias.filter((x) => x.d >= desdeD).reduce((s, x) => s + (x[k] || 0), 0);
  const nuevasDe = (x) => x.ni + x.na + x.nr;

  // Las historias: la más contada y las que siguen, sin repetir la misma con otro titular
  const historias = [];
  for (const h of hist) { const k = clavesDe(h.titulo); if (historias.some((y) => fuerte(k, y.k))) continue; historias.push({ ...h, k }); if (historias.length === 5) break; }

  const t7 = new Map(temas7.map((x) => [x.k, x.n])), t14 = new Map(temas14.map((x) => [x.k, x.n]));
  const temasL = temas.filter((x) => x.k).map((x) => ({ k: x.k, nombre: TEMAS[x.k] || (x.k === "otros" ? "Otros" : x.k), n: x.n, sem: t7.get(x.k) || 0, antes: t14.get(x.k) || 0 }));
  const ms = suma("ms"), ses = suma("ses");
  const minApp = uso?.conMsApp ? uso.msApp / uso.conMsApp / 60e3 : 0;
  const sitioMs = dias.reduce((s, x) => s + (mapa.get(x.d)?.["ms:sitio"] || 0), 0), sitioSes = dias.reduce((s, x) => s + (mapa.get(x.d)?.["ses:sitio"] || 0), 0);
  const indepN = grupos.filter((g) => g.grupo === "independientes").length, asiaN = grupos.filter((g) => g.grupo === "asia").length;

  const foto = {
    t: ahora, hoy,
    totales: {
      noticias: tot?.noticias || 0, conFoto: tot?.conFoto || 0, papers: tot?.papers || 0, papersMx: tot?.papersMx || 0, medios: tot?.medios || 0,
      independientes: indepN, indepSolos: grupos.filter((g) => g.grupo === "independientes" && g.tipo === "independiente").length, asia: asiaN,
      reporteros: personas, centros: tot?.centros || 0, autores: tot?.autores || 0, paises: tot?.paises || 0,
      temasFinos: [...(finos?.values?.() || [])].filter((c) => conPagina(c)).length, desde: tot?.desde || ahora,
    },
    hoyN: { noticias: nuevasDe(dias[dias.length - 1] || { ni: 0, na: 0, nr: 0 }), papers: (dias[dias.length - 1] || {}).p || 0 },
    dias,
    medios: topMedios.map((m) => ({ dominio: m.dominio, nombre: m.nombre || m.dominio, n: m.n, pais: m.pais || "" })),
    escritores,
    historias: historias.map(({ k, ...h }) => h),
    temas: temasL,
    tonos: Object.fromEntries(tonos.map((x) => [x.k || "neutra", x.n])),
    idiomas: idiomas.slice(0, 6).map((x) => ({ k: x.k || "?", n: x.n })),
    paises: paises.map((x) => ({ k: x.k, n: x.n, nombre: PAISES[x.k] || NOMBRE_PAIS[x.k] || x.k, b: bandera(x.k) })),
    gente: {
      corazones: (uso?.corazones || 0) + (uso?.corazonesPapers || 0), toques: suma("toque"), mandadas: suma("mando"),
      llegaronPorLiga: (uso?.llegaronPorLiga || 0) + dias.reduce((s, x) => s + (mapa.get(x.d)?.["o:compartida"] || 0), 0),
      previas: suma("rp"), aperturas: uso?.aperturas || 0, lectores: uso?.lectores || 0, vistas: suma("pv"), personasDia: suma("u"),
      minApp: Math.round(minApp * 10) / 10, minSitio: sitioSes ? Math.round(sitioMs / sitioSes / 60e3 * 10) / 10 : 0, minTodo: ses ? Math.round(ms / ses / 60e3 * 10) / 10 : 0,
      suscripciones: tot?.suscripciones || 0, dispositivos: tot?.dispositivos || 0,
      buscadores: suma("vb"), google: suma("vg"), bing: suma("vbi"), robotsGoogle: suma("rg"), robotsBing: suma("rb"), robotsIa: suma("ri"), robotsOtros: suma("ro"),
    },
  };
  foto.narra = narrar(foto);
  await db.prepare("INSERT INTO monitor_foto (clave, datos, t) VALUES ('general', ?, ?) ON CONFLICT (clave) DO UPDATE SET datos = excluded.datos, t = excluded.t").bind(JSON.stringify(foto), ahora).run();
  return foto;
}

// ---------- Lo que está pasando, en palabras (sale de los mismos números; nada se inventa) ----------
function narrar(f) {
  const out = [], d = f.dias, hoy = d[d.length - 1], previos = d.slice(-8, -1).filter((x) => x.ni + x.na + x.nr > 0);
  const n = (x) => x.ni + x.na + x.nr;
  if (hoy && previos.length >= 3) {
    const prom = previos.reduce((s, x) => s + n(x), 0) / previos.length, h = new Date(f.t - LOCAL).getUTCHours() + new Date(f.t - LOCAL).getUTCMinutes() / 60;
    const ritmo = h > 1 ? (n(hoy) / h) * 24 : 0;
    out.push(`Hoy van <b>${cifra(n(hoy))}</b> noticias nuevas; el promedio de los últimos ${previos.length} días es <b>${cifra(Math.round(prom))}</b> por día${ritmo && h >= 6 ? ` y a este ritmo hoy cerraría en unas <b>${cifra(Math.round(ritmo / 100) * 100)}</b>` : ""}.`);
  }
  const crece = f.temas.filter((t) => t.antes >= 30 && t.k !== "otros").map((t) => ({ ...t, r: t.sem / t.antes })).sort((a, b) => b.r - a.r)[0];
  if (crece && crece.r > 1.08) out.push(`El tema que más crece esta semana es <b>${esc(crece.nombre)}</b>: ${cifra(crece.sem)} notas contra ${cifra(crece.antes)} la semana pasada (${crece.r >= 1.995 ? "el doble o más" : "+" + Math.round((crece.r - 1) * 100) + " %"}).`);
  const h = f.historias[0];
  if (h) out.push(`La historia que más medios contaron: <b>«${esc(h.titulo)}»</b>, en ${cifra(h.medios)} medios distintos.`);
  const tn = f.tonos, totTono = (tn.buena || 0) + (tn.mala || 0) + (tn.neutra || 0);
  if (totTono) out.push(`De cada 10 noticias, <b>${Math.round((tn.buena || 0) / totTono * 10)}</b> son buenas noticias y <b>${Math.round((tn.mala || 0) / totTono * 10)}</b> son malas; el resto solo informa.`);
  const g = f.gente;
  if (g.robotsGoogle + g.robotsBing > 0) out.push(g.buscadores ? `Google y Bing ya mandan lectores: <b>${cifra(g.buscadores)}</b> visitas llegaron desde un buscador, sin pagar publicidad.` : `Los robots de Google y Bing ya vinieron a leer <b>${cifra(g.robotsGoogle + g.robotsBing)}</b> páginas; las visitas de buscadores llegan después de que nos indexan.`);
  else out.push("Las visitas empiezan en cero: el experimento es ver cuánto tardan Google y Bing en mandar lectores sin pagar publicidad.");
  return out.slice(0, 5);
}

export async function fotoDe(env, ctx) {
  const r = await env.DB.prepare("SELECT datos, t FROM monitor_foto WHERE clave = 'general'").first().catch(() => null);
  if (r?.datos) {
    if (Date.now() - r.t > 20 * 60e3 && ctx) ctx.waitUntil(armarFoto(env).catch((e) => console.warn("monitor", e?.message || e)));
    return JSON.parse(r.datos);
  }
  await historiasAlDia(env).catch((e) => console.warn("historias", e?.message || e));   // la primera vez: las historias de los últimos 60 días
  return armarFoto(env);
}

// ---------- La página ----------
const COLORES = { azul: "#2A89FB", verde: "#1FAF6E", ambar: "#C98A12" };   // validados contra el fondo #001240 (los tres pasan las seis pruebas)
const NOMBRE_IDIOMA = { es: "Español", en: "Inglés", zh: "Chino", pt: "Portugués", fr: "Francés", de: "Alemán", ja: "Japonés", ko: "Coreano", it: "Italiano" };
const MX = (t, op) => new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", ...op }).format(new Date(t));
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);

export function paginaMonitor(f, { base = "", espejo = false } = {}) {
  const T = f.totales, g = f.gente, L = (p) => (espejo ? BASE + p : p), fuera = espejo ? ' target="_blank" rel="noopener"' : "";
  const hace = Math.max(0, Math.round((Date.now() - f.t) / 60e3));
  const sinc = hace < 2 ? "hace un momento" : hace < 60 ? `hace ${hace} min` : `hace ${Math.round(hace / 60)} h`;
  const totTemas = f.temas.reduce((s, x) => s + x.n, 0), maxTema = Math.max(1, ...f.temas.map((x) => x.n));
  const tn = f.tonos, totTono = (tn.buena || 0) + (tn.mala || 0) + (tn.neutra || 0);
  const totIdioma = f.idiomas.reduce((s, x) => s + x.n, 0), totPais = T.noticias;
  const inicial = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
  const icono = (d, n) => `<span class="mn-logo" data-l="${esc(inicial(n).charAt(0))}"><img src="${BASE}/medio/${encodeURIComponent(d)}" alt="" loading="lazy" onerror="this.remove()"></span>`;
  const tile = (ceja, val, sub, liga) => `<${liga ? `a href="${esc(L(liga))}"${fuera}` : "div"} class="mon-tarjeta mn-tile"><div class="mon-ceja">${ceja}</div><div class="mon-val">${val}</div>${sub ? `<div class="mon-sub">${sub}</div>` : ""}</${liga ? "a" : "div"}>`;
  const datos = JSON.stringify({ dias: f.dias, c: COLORES, total: T.noticias }).replace(/</g, "\\u003c");

  const cuerpo = `
  <section class="mn-heroe">
    <div class="mon-tarjeta mon-h1 mn-h1">
      <div class="mon-ceja">Noticias en la base de datos</div>
      <div class="mon-h1-num"><b>${cifra(T.noticias)}</b></div>
      <div class="mn-spark" id="mn-spark" aria-hidden="true"></div>
      <div class="mon-h1-pie"><span class="mon-estado bien"><i></i>+${cifra(f.hoyN.noticias)} hoy</span><span>de <b>${cifra(T.medios)}</b> medios de <b>${cifra(T.paises)}</b> países · ${pct(T.conFoto, T.noticias)} % con foto · desde el ${MX(T.desde, { day: "numeric", month: "long", year: "numeric" })}</span></div>
    </div>
    ${tile("Papers explicados", cifra(T.papers), `+${cifra(f.hoyN.papers)} hoy · ${cifra(T.papersMx)} de México`, "/papers")}
    ${tile("Medios", cifra(T.medios), `que publican y salen aquí con su nombre`, "/medios")}
    ${tile("Medios independientes", cifra(T.independientes), `${cifra(T.indepSolos)} periodistas por su cuenta · más ${cifra(T.asia)} de China y Asia`, "/medios/independientes")}
    ${tile("Reporteros", cifra(T.reporteros), `personas con nombre y apellido, cada una con su página`, "/reporteros")}
    ${tile("Universidades y centros", cifra(T.centros), `que generan los papers · ${cifra(T.autores)} autores`, "/papers/lugares")}
    ${tile("Temas con página propia", cifra(T.temasFinos), `de ${cifra(f.temas.length)} temas grandes`, "/temas")}
  </section>

  <section class="mon-tarjeta mn-narra" aria-label="Lo que está pasando">
    <div class="mon-ceja"><span class="punto" style="background:${COLORES.verde}"></span>Lo que está pasando</div>
    <ul>${f.narra.map((x) => `<li>${x}</li>`).join("")}</ul>
  </section>

  <section class="mn-dos mn-graficas">
    <div class="mon-tarjeta">
      <div class="mon-titulo"><h2>Noticias nuevas por <span data-modo-txt>día</span></h2>
        <div class="mon-leyenda"><span><i class="k" style="background:${COLORES.azul}"></i>Resto de los medios</span><span><i class="k" style="background:${COLORES.verde}"></i>Independientes</span><span><i class="k" style="background:${COLORES.ambar}"></i>China y Asia</span></div></div>
      <div class="mn-graf" id="mn-noticias" role="img" aria-label="Noticias nuevas por día, por tipo de medio"></div>
    </div>
    <div class="mon-tarjeta">
      <div class="mon-titulo"><h2>Papers por <span data-modo-txt>día</span></h2><div class="mn-modos" role="group" aria-label="Ver por"><button type="button" data-modo="dia" class="on">Día</button><button type="button" data-modo="semana">Semana</button></div></div>
      <div class="mn-graf" id="mn-papers" role="img" aria-label="Papers explicados por día"></div>
    </div>
  </section>

  <section class="mn-tres">
    <div class="mon-tarjeta">
      <div class="mon-titulo"><h2>Los tres medios con más noticias</h2></div>
      <ol class="mn-top">${f.medios.map((m, i) => `<li><a href="${esc(L("/medios/" + m.dominio))}"${fuera}><span class="mn-pos">${i + 1}</span>${icono(m.dominio, m.nombre)}<span class="mn-txt"><b>${esc(m.nombre)}</b><small>${m.pais ? bandera(m.pais) + " " : ""}${esc(m.dominio)}</small></span><span class="mn-num"><b>${cifra(m.n)}</b><small>noticias</small></span></a></li>`).join("")}</ol>
    </div>
    <div class="mon-tarjeta">
      <div class="mon-titulo"><h2>Los tres reporteros con más noticias</h2></div>
      <ol class="mn-top">${f.escritores.map((r, i) => `<li><a href="${esc(L("/reporteros/" + r.id))}"${fuera}><span class="mn-pos">${i + 1}</span><span class="mn-logo mn-cara" data-l="${esc(inicial(r.nombre))}"><img src="${BASE}/firma/${encodeURIComponent(r.id)}" alt="" loading="lazy" onerror="this.remove()"></span><span class="mn-txt"><b>${esc(r.nombre)}</b><small>${esc(r.medio)}</small></span><span class="mn-num"><b>${cifra(r.n)}</b><small>noticias</small></span></a></li>`).join("")}</ol>
    </div>
    <div class="mon-tarjeta mn-hist">
      <div class="mon-titulo"><h2>La noticia más repetida</h2></div>
      ${f.historias[0] ? `<a class="mn-hist1" href="${esc(L("/noticia/" + f.historias[0].mejor))}"${fuera}><b class="mn-hist-n">${cifra(f.historias[0].medios)}</b><span><small>medios distintos la contaron</small>${esc(f.historias[0].titulo)}</span></a>
      <ol class="mn-hist-mas">${f.historias.slice(1).map((h) => `<li><a href="${esc(L("/noticia/" + h.mejor))}"${fuera}><b>${cifra(h.medios)}</b><span>${esc(h.titulo)}</span></a></li>`).join("")}</ol>` : `<p class="mon-vacio">Se calcula en la próxima vuelta del reloj.</p>`}
    </div>
  </section>

  <section class="mn-dos mn-temas-fila">
    <div class="mon-tarjeta">
      <div class="mon-titulo"><h2>Noticias por tema</h2><span class="mon-sub">${cifra(totTemas)} noticias · la flecha compara esta semana contra la anterior</span></div>
      <ul class="mn-barras">${f.temas.map((t) => { const r = t.antes ? t.sem / t.antes : 0, fl = !t.antes ? "" : r > 1.08 ? `<em class="sube">▲ ${Math.round((r - 1) * 100)} %</em>` : r < 0.92 ? `<em class="baja">▼ ${Math.round((1 - r) * 100)} %</em>` : `<em>＝</em>`;
        return `<li><a href="${esc(L(t.k === "otros" ? "/temas" : "/temas/" + t.k))}"${fuera} title="${esc(t.nombre)}: ${cifra(t.n)} noticias (${pct(t.n, totTemas)} %); esta semana ${cifra(t.sem)}, la anterior ${cifra(t.antes)}"><span class="mn-bn">${esc(t.nombre)}</span><span class="mn-bb"><i style="width:${Math.max(0.6, (t.n / maxTema) * 100).toFixed(1)}%"></i></span><span class="mn-bv">${cifra(t.n)}<small>${pct(t.n, totTemas)} %</small></span>${fl}</a></li>`; }).join("")}</ul>
    </div>
    <div class="mn-col">
      <div class="mon-tarjeta">
        <div class="mon-titulo"><h2>¿Buenas o malas?</h2></div>
        <div class="mn-tono"><i style="flex:${tn.buena || 0};background:${COLORES.verde}" title="Buenas: ${cifra(tn.buena)}"></i><i style="flex:${tn.neutra || 0};background:rgba(255,255,255,.28)" title="Solo informan: ${cifra(tn.neutra)}"></i><i style="flex:${tn.mala || 0};background:#F0706F" title="Malas: ${cifra(tn.mala)}"></i></div>
        <div class="mn-tono-l"><span><i class="k" style="background:${COLORES.verde}"></i>Buenas <b>${pct(tn.buena, totTono)} %</b></span><span><i class="k" style="background:rgba(255,255,255,.28)"></i>Solo informan <b>${pct(tn.neutra, totTono)} %</b></span><span><i class="k" style="background:#F0706F"></i>Malas <b>${pct(tn.mala, totTono)} %</b></span></div>
      </div>
      <div class="mon-tarjeta">
        <div class="mon-titulo"><h2>En qué idioma se escribieron</h2><span class="mon-sub">todas se leen aquí en español</span></div>
        <ul class="mn-mini">${f.idiomas.map((x) => `<li><span>${esc(NOMBRE_IDIOMA[x.k] || x.k)}</span><b>${pct(x.n, totIdioma)} %</b><small>${cifra(x.n)}</small></li>`).join("")}</ul>
      </div>
      <div class="mon-tarjeta">
        <div class="mon-titulo"><h2>De qué país es el medio</h2></div>
        <ul class="mn-mini mn-paises">${f.paises.map((x) => `<li><span>${x.b} ${esc(x.nombre)}</span><b>${pct(x.n, totPais)} %</b><small>${cifra(x.n)}</small></li>`).join("")}</ul>
      </div>
    </div>
  </section>

  <section class="mn-dos mn-gente">
    <div class="mon-tarjeta">
      <div class="mon-titulo"><h2>Visitas de personas por <span data-modo-txt>día</span></h2>
        <div class="mon-leyenda"><span><i class="k" style="background:${COLORES.verde}"></i>Desde Google, Bing y otros buscadores</span><span><i class="k" style="background:${COLORES.ambar}"></i>Ligas compartidas y redes</span><span><i class="k" style="background:${COLORES.azul}"></i>Directas y la app</span></div></div>
      <div class="mn-graf" id="mn-visitas" role="img" aria-label="Visitas de personas por día, por origen"></div>
      <p class="mon-sub mn-nota">El experimento: cero publicidad pagada. Las visitas de buscadores llegan cuando Google y Bing deciden mostrarnos; los robots vienen primero a leer.</p>
      <div class="mn-robots">
        <span title="Páginas que leyó el robot de Google">Robot de Google <b>${cifra(g.robotsGoogle)}</b></span>
        <span title="Páginas que leyó el robot de Bing">Robot de Bing <b>${cifra(g.robotsBing)}</b></span>
        <span title="Robots de asistentes de IA (ChatGPT, Claude, Perplexity…)">Asistentes de IA <b>${cifra(g.robotsIa)}</b></span>
        <span title="Vistas previas que generan WhatsApp, X, Facebook… al pegar una liga">Vistas previas de ligas <b>${cifra(g.previas)}</b></span>
      </div>
    </div>
    <div class="mn-gente-tiles">
      ${tile("Páginas vistas", cifra(g.vistas), `${cifra(g.personasDia)} visitantes distintos por día, sumados · ${cifra(g.aperturas)} aperturas de la app`)}
      ${tile("Desde buscadores", cifra(g.buscadores), `Google ${cifra(g.google)} · Bing ${cifra(g.bing)}`)}
      ${tile("Corazones", cifra(g.corazones), "noticias y papers marcados como favoritos")}
      ${tile("Tocaron «Compartir»", cifra(g.toques), `<b>${cifra(g.mandadas)}</b> sí se mandaron o copiaron`)}
      ${tile("Llegaron por una liga compartida", cifra(g.llegaronPorLiga), `más ${cifra(g.previas)} vistas previas en chats y redes`)}
      ${tile("Minutos por visita", `${String(g.minTodo).replace(".", ".")}<small>min</small>`, `en la app ${g.minApp} min · en las páginas ${g.minSitio} min`)}
      ${tile("Siguen algo", cifra(g.suscripciones), `avisos de «Avísame» activos · ${cifra(g.dispositivos)} ${g.dispositivos === 1 ? "equipo recibe" : "equipos reciben"} avisos`, "/notificaciones")}
    </div>
  </section>

  <details class="mon-tarjeta mn-tabla-caja"><summary>Ver los datos de cada día</summary>
    <div class="mn-tabla-scroll"><table class="mon-tabla"><thead><tr><th>Día</th><th class="n">Noticias</th><th class="n">Independientes</th><th class="n">China y Asia</th><th class="n">Papers</th><th class="n">Páginas vistas</th><th class="n">Desde buscadores</th><th class="n">Robot Google</th><th class="n">Robot Bing</th><th class="n">Corazones</th><th class="n">Compartidas</th></tr></thead>
    <tbody>${f.dias.slice().reverse().map((x) => `<tr><td>${MX(Date.parse(x.d + "T18:00:00Z"), { weekday: "short", day: "numeric", month: "short" })}</td><td class="n">${cifra(x.ni + x.na + x.nr)}</td><td class="n">${cifra(x.ni)}</td><td class="n">${cifra(x.na)}</td><td class="n">${cifra(x.p)}</td><td class="n">${cifra(x.pv + x.app)}</td><td class="n">${cifra(x.vb)}</td><td class="n">${cifra(x.rg)}</td><td class="n">${cifra(x.rb)}</td><td class="n">${cifra(x.cor)}</td><td class="n">${cifra(x.mando)}</td></tr>`).join("")}</tbody></table></div>
  </details>`;

  const html = `<div class="mon-marco"><div class="mon" data-vista="noticias">
  <header class="mon-cab">
    <a class="mon-logo-caja" href="${L("/")}"${fuera}><img class="mon-logo" src="${BASE}/marca.svg" alt=""><b class="mon-logo-txt">Noticias</b></a>
    <div class="mon-cambia-caja"><div class="mon-cambia"><span>Noticias en números</span></div></div>
    <div class="mon-cab-der">
      <div class="mon-sinc" title="Los números se recalculan cada 10 minutos"><i></i><span>Al día · ${sinc}</span></div>
      <div class="mon-fecha">${MX(Date.now(), { weekday: "long", day: "numeric", month: "long" })}</div>
      <div class="mon-hora" id="mon-hora">${MX(Date.now(), { hour: "2-digit", minute: "2-digit", hour12: false })}</div>
      <button type="button" class="mon-boton mon-boton-ico" id="mon-pantalla" title="Pantalla completa (tecla F)" aria-label="Pantalla completa"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>
  </header>
  <p class="mn-lema">Todo lo que tenemos y todo lo que pasa, a la vista: los números reales de Noticias, sin esconder nada. Se mueven solos cada día.</p>
  ${cuerpo}
  <footer class="mon-pie"><span>Fuentes: el almacén de Noticias (cada nota con su medio y su liga original), los papers explicados en español y las visitas contadas aquí mismo, por día y sin datos de nadie. Cuentas de robots según su identificación. Días en hora de Torreón.</span><span>Foto de los números: ${MX(f.t, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}</span></footer>
  </div></div>
<script type="application/json" id="mn-datos">${datos}</script>
<script>${MONITOR_JS}</script>`;
  return `<style>${ESTILOS}</style>` + html;
}

export function documentoMonitor(f, req) {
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
<style>html,body{margin:0;background:#00081f;font-family:"Plus Jakarta Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased}body{padding:20px 24px 32px}.mon-marco{max-width:2400px;margin:0 auto}</style>
</head><body data-author="RLR">${paginaMonitor(f)}<script>${PULSO_JS}</script></body></html>`;
}

// Espejo: lo que el Data Room pide por su enlace interno (sin cabecera: el Data Room pone la suya)
export function espejoMonitor(f) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Noticias en números · espejo</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
html,body{margin:0;background:transparent;font-family:"Plus Jakarta Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.mon-marco{padding:0}
.mon{background:transparent!important;box-shadow:none!important;border-radius:0!important;padding:4px 0 8px!important}
.mon::before{display:none!important}
.mon-logo-caja,.mon-logo,.mon-nombre,.mon-vistas,.mon-cambia-caja,.mon-fecha,.mon-hora,#mon-completa,#mon-pantalla,#mon-pdf{display:none!important}
</style></head><body class="espejo">${paginaMonitor(f, { espejo: true })}</body></html>`;
}

// ---------- Las gráficas (en el navegador; hover con los números de cada día) ----------
const MONITOR_JS = `(function(){
var D=JSON.parse(document.getElementById('mn-datos').textContent),C=D.c,modo='dia';
var MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],DS=['dom','lun','mar','mié','jue','vie','sáb'];
var fmt=function(n){return Number(n||0).toLocaleString('es-MX')};
var tip=document.createElement('div');tip.className='mn-tip';tip.hidden=true;document.body.appendChild(tip);
function semana(d){var t=new Date(d+'T12:00:00Z'),w=(t.getUTCDay()+6)%7;t.setUTCDate(t.getUTCDate()-w);return t.toISOString().slice(0,10)}
function agrupa(filas,claves){if(modo==='dia')return filas;var m=new Map();filas.forEach(function(f){var k=semana(f.d),x=m.get(k)||{d:k,sem:1};claves.forEach(function(c){x[c]=(x[c]||0)+(f[c]||0)});m.set(k,x)});return Array.from(m.values())}
function et(d,larga){var p=d.split('-'),t=new Date(d+'T12:00:00Z');return (larga?(modo==='semana'?'Semana del ':DS[t.getUTCDay()]+' '):'')+(+p[2])+' '+MES[+p[1]-1]}
function paso(max){var r=max/3,e=Math.pow(10,Math.floor(Math.log10(Math.max(1,r)))),m=r/e;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*e}
function tope(x,y,w,h,r){r=Math.min(r,w/2,h);return 'M'+x+','+(y+h)+'V'+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h)+'Z'}
function barras(id,series,alto){
  var el=document.getElementById(id);if(!el)return;
  var filas=agrupa(D.dias,series.map(function(s){return s.k}));
  var W=Math.max(320,el.clientWidth),H=alto,ml=48,mr=6,mt=12,mb=28,iw=W-ml-mr,ih=H-mt-mb;
  var tot=filas.map(function(f){return series.reduce(function(s,x){return s+(f[x.k]||0)},0)}),max=Math.max(1,Math.max.apply(null,tot));
  var p=paso(max),top=Math.ceil(max/p)*p,y=function(v){return mt+ih-(v/top)*ih};
  var n=filas.length,bw=iw/n,g=Math.min(8,Math.max(1,bw*.22)),w=Math.max(1,bw-g);
  var s='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'">';
  for(var v=0;v<=top+1e-9;v+=p){s+='<line x1="'+ml+'" x2="'+(W-mr)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="rgba(255,255,255,'+(v?'.08':'.22')+')" stroke-width="1"/><text x="'+(ml-8)+'" y="'+(y(v)+4)+'" text-anchor="end" fill="rgba(255,255,255,.5)" font-size="12" font-weight="600">'+fmt(v)+'</text>'}
  var cada=Math.max(1,Math.ceil(n/(W/86)));
  filas.forEach(function(f,i){
    var x=ml+i*bw+g/2,base=mt+ih,segs=series.filter(function(sr){return (f[sr.k]||0)>0});
    segs.forEach(function(sr,j){var h=(f[sr.k]/top)*ih,yy=base-h,ultimo=j===segs.length-1,hh=Math.max(0,h-(ultimo?0:2));
      s+=ultimo?'<path d="'+tope(x,yy,w,hh,4)+'" fill="'+sr.c+'"/>':'<rect x="'+x+'" y="'+(yy+2)+'" width="'+w+'" height="'+Math.max(0,h-2)+'" fill="'+sr.c+'"/>';base=yy});
    if(i%cada===0||i===n-1&&n<12)s+='<text x="'+(x+w/2)+'" y="'+(H-8)+'" text-anchor="middle" fill="rgba(255,255,255,.5)" font-size="12" font-weight="600">'+et(f.d)+'</text>';
    s+='<rect class="mn-hit" data-i="'+i+'" x="'+(ml+i*bw)+'" y="'+mt+'" width="'+bw+'" height="'+ih+'" fill="transparent"/>';
  });
  s+='</svg>';el.innerHTML=s;
  el.querySelectorAll('.mn-hit').forEach(function(r){
    r.addEventListener('mousemove',function(e){var f=filas[+r.dataset.i],t=0,h='<b>'+et(f.d,1)+'</b>';series.forEach(function(sr){t+=f[sr.k]||0;h+='<span><i style="background:'+sr.c+'"></i>'+sr.n+'<em>'+fmt(f[sr.k])+'</em></span>'});if(series.length>1)h+='<span class="t">Total<em>'+fmt(t)+'</em></span>';tip.innerHTML=h;tip.hidden=false;var x=e.clientX+16,yy=e.clientY+14;if(x+tip.offsetWidth>innerWidth-8)x=e.clientX-tip.offsetWidth-16;if(yy+tip.offsetHeight>innerHeight-8)yy=e.clientY-tip.offsetHeight-14;tip.style.left=x+'px';tip.style.top=yy+'px';r.setAttribute('fill','rgba(255,255,255,.05)')});
    r.addEventListener('mouseleave',function(){tip.hidden=true;r.setAttribute('fill','transparent')});
  });
}
function chispa(){var el=document.getElementById('mn-spark');if(!el)return;var d=D.dias,acc=[],t=D.total;for(var i=d.length-1;i>=0;i--){acc.unshift(t);t-=d[i].ni+d[i].na+d[i].nr}
  var W=Math.max(200,el.clientWidth),H=64,max=Math.max.apply(null,acc),min=Math.min(0,Math.min.apply(null,acc)),x=function(i){return acc.length<2?W:i/(acc.length-1)*W},y=function(v){return 4+(H-8)*(1-(v-min)/Math.max(1,max-min))};
  var l=acc.map(function(v,i){return (i?'L':'M')+x(i).toFixed(1)+','+y(v).toFixed(1)}).join('');
  el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" preserveAspectRatio="none"><path d="'+l+'L'+W+','+H+'L0,'+H+'Z" fill="rgba(31,175,110,.16)"/><path d="'+l+'" fill="none" stroke="'+C.verde+'" stroke-width="2" stroke-linejoin="round"/><circle cx="'+x(acc.length-1)+'" cy="'+y(acc[acc.length-1])+'" r="4" fill="'+C.verde+'"/></svg>';
  el.title='Cómo ha crecido la base: '+d.map(function(f,i){return et(f.d)+' '+fmt(acc[i])}).join(' · ')}
function todo(){
  barras('mn-noticias',[{k:'nr',n:'Resto de los medios',c:C.azul},{k:'ni',n:'Independientes',c:C.verde},{k:'na',n:'China y Asia',c:C.ambar}],250);
  barras('mn-papers',[{k:'p',n:'Papers',c:C.azul}],250);
  barras('mn-visitas',[{k:'vd',n:'Directas y la app',c:C.azul},{k:'vb',n:'Buscadores',c:C.verde},{k:'vc',n:'Ligas compartidas y redes',c:C.ambar}],230);
  chispa();
}
document.querySelectorAll('[data-modo]').forEach(function(b){b.onclick=function(){modo=b.dataset.modo;document.querySelectorAll('[data-modo]').forEach(function(x){x.classList.toggle('on',x===b)});document.querySelectorAll('[data-modo-txt]').forEach(function(x){x.textContent=modo==='dia'?'día':'semana'});todo()}});
var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(todo,150)});todo();
setInterval(function(){var e=document.getElementById('mon-hora');if(e)e.textContent=new Date().toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit',hour12:false})},15000);
var pant=function(){var m=document.querySelector('.mon-marco');if(!m)return;if(document.fullscreenElement)document.exitFullscreen();else if(m.requestFullscreen)m.requestFullscreen()};
var bp=document.getElementById('mon-pantalla');if(bp)bp.onclick=pant;
document.addEventListener('keydown',function(e){var t=(e.target&&e.target.tagName)||'';if(/INPUT|TEXTAREA|SELECT/.test(t)||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='f'||e.key==='F'){e.preventDefault();pant()}});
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
`;
