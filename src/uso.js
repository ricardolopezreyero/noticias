// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Cómo se usa la app: la página junta lo que pasa (clics, lo que abre, cuánto se queda) y lo manda de un jalón;
// aquí se le suma lo que dice la red (IP, lugar, compañía de internet, navegador) y se guarda en D1.
// El tablero lo ve solo quien está en la tabla «duenos» (por huella del correo).

import { anotarLecturas, anotarMiradas, canal, esCentroDeDatos } from "./lectura.js";
import { robotDe } from "./monitor.js";

const DIA = 864e5, LOCAL = -6 * 3600; // las horas del tablero, en hora de Torreón (UTC−6, sin horario de verano)
const corta = (t, n) => (t == null ? null : String(t).replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n) || null);
const num = (x, min = -1e12, max = 1e12) => (Number.isFinite(Number(x)) ? Math.min(max, Math.max(min, Math.round(Number(x)))) : null);
const real = (x) => (Number.isFinite(Number(x)) ? Number(x) : null);
const esVisita = (x) => typeof x === "string" && /^[a-z0-9]{12,40}$/i.test(x);
const TIPOS = new Set(["clic", "marca", "abrir", "lector", "favorita", "quitar", "compartir", "recargar", "detener", "filtro", "seccion", "ajustes", "bienvenida", "vio", "error", "gustos", "lugar", "medio", "persona", "avisos", "app", "tema", "sinred", "entrar", "salir", "buscar", "mas", "ritmo", "nunca", "dosis", "aldia", "sitio", "compra", "lote", "invitar", "medios", "racha", "foto", "reportero", "voz", "historia", "velocidad", "vitrina", "ia", "paises",
  "pagina", "leyo", "vacio", "furia", "regreso", "orden", "retrato", "sigue"]);

export async function huella(correo) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(correo || "").trim().toLowerCase()));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export async function esDueno(env, quien) {
  if (!quien?.cuenta || !quien.correo) return false;
  return !!(await env.DB.prepare("SELECT 1 FROM duenos WHERE huella = ?").bind(await huella(quien.correo)).first().catch(() => null));
}

// RLR · el equipo por su user-agent (y las pistas que da Chrome); el iPhone no dice su modelo: se deduce por su pantalla
const IPHONES = {
  "440x956@3": "iPhone 16/17 Pro Max", "430x932@3": "iPhone 14/15 Pro Max · 15/16 Plus", "420x912@3": "iPhone Air", "402x874@3": "iPhone 16 Pro · 17/17 Pro",
  "393x852@3": "iPhone 14 Pro · 15 · 15 Pro · 16", "390x844@3": "iPhone 12/13/14 · 16e", "428x926@3": "iPhone 12/13 Pro Max · 14 Plus",
  "375x812@3": "iPhone X/XS/11 Pro · 12/13 mini", "360x780@3": "iPhone 12/13 mini", "414x896@3": "iPhone XS Max · 11 Pro Max", "414x896@2": "iPhone XR · 11",
  "375x667@2": "iPhone SE · 6/7/8", "414x736@3": "iPhone 6/7/8 Plus", "320x568@2": "iPhone SE (1.ª) · 5",
};
const SAMSUNG = [["SM-S938", "Galaxy S25 Ultra"], ["SM-S937", "Galaxy S25 Edge"], ["SM-S936", "Galaxy S25+"], ["SM-S931", "Galaxy S25"], ["SM-S928", "Galaxy S24 Ultra"], ["SM-S926", "Galaxy S24+"], ["SM-S921", "Galaxy S24"],
  ["SM-S721", "Galaxy S24 FE"], ["SM-S918", "Galaxy S23 Ultra"], ["SM-S911", "Galaxy S23"], ["SM-A566", "Galaxy A56"], ["SM-A556", "Galaxy A55"], ["SM-A366", "Galaxy A36"], ["SM-A356", "Galaxy A35"], ["SM-A266", "Galaxy A26"],
  ["SM-A256", "Galaxy A25"], ["SM-A166", "Galaxy A16 5G"], ["SM-A165", "Galaxy A16"], ["SM-A155", "Galaxy A15"], ["SM-A156", "Galaxy A15 5G"], ["SM-A065", "Galaxy A06"], ["SM-A055", "Galaxy A05"], ["SM-F956", "Galaxy Z Fold6"], ["SM-F741", "Galaxy Z Flip6"]];

export function equipoDe(ua = "", d = {}) {
  const r = { navegador: "Otro", nav_version: "", so: "Otro", so_version: "", tipo: "computadora", marca: "", modelo: "" };
  const m = (re) => ua.match(re);
  let x;
  if ((x = m(/iPhone OS (\d+[_\d]*)/))) { r.so = "iOS"; r.so_version = x[1].replace(/_/g, "."); r.tipo = "telefono"; r.marca = "Apple"; }
  else if ((x = m(/iPad.*OS (\d+[_\d]*)/))) { r.so = "iPadOS"; r.so_version = x[1].replace(/_/g, "."); r.tipo = "tableta"; r.marca = "Apple"; r.modelo = "iPad"; }
  else if ((x = m(/Android (\d+(?:\.\d+)?)/))) { r.so = "Android"; r.so_version = x[1]; r.tipo = /Mobile/.test(ua) ? "telefono" : "tableta"; }
  else if ((x = m(/Windows NT (\d+\.\d+)/))) { r.so = "Windows"; r.so_version = x[1] === "10.0" ? (Number(String(d.pv || "").split(".")[0]) >= 13 ? "11" : "10") : x[1]; }
  else if ((x = m(/Mac OS X (\d+[_\d]*)/))) { r.so = "macOS"; r.so_version = x[1].replace(/_/g, "."); r.marca = "Apple"; r.modelo = "Mac"; if (d.tactil > 1) { r.so = "iPadOS"; r.tipo = "tableta"; r.modelo = "iPad"; } }
  else if (/CrOS/.test(ua)) r.so = "ChromeOS";
  else if (/Linux/.test(ua)) r.so = "Linux";
  if (r.so === "macOS" && d.pv) r.so_version = String(d.pv).slice(0, 12);
  if (r.so === "Android" && d.pv) r.so_version = String(d.pv).split(".")[0];
  const navs = [[/Instagram/, "Instagram"], [/FBAN|FBAV|FB_IAB/, "Facebook"], [/LinkedInApp/, "LinkedIn"], [/WhatsApp/, "WhatsApp"], [/Line\//, "LINE"], [/GSA\/([\d.]+)/, "App de Google"],
    [/EdgiOS\/([\d.]+)|Edg(?:A)?\/([\d.]+)/, "Edge"], [/OPR\/([\d.]+)|OPiOS\/([\d.]+)/, "Opera"], [/SamsungBrowser\/([\d.]+)/, "Samsung Internet"], [/CriOS\/([\d.]+)/, "Chrome"],
    [/FxiOS\/([\d.]+)|Firefox\/([\d.]+)/, "Firefox"], [/DuckDuckGo\/([\d.]+)/, "DuckDuckGo"], [/Brave/, "Brave"], [/Chrome\/([\d.]+)/, "Chrome"], [/Version\/([\d.]+).*Safari/, "Safari"]];
  for (const [re, n] of navs) { const y = ua.match(re); if (y) { r.navegador = n; r.nav_version = String(y.slice(1).find(Boolean) || "").split(".")[0]; break; } }
  if (Array.isArray(d.marcas)) { const b = d.marcas.find((z) => /Brave|Opera|Edge|Chrome/.test(z?.brand || "")); if (b && /Brave/.test(b.brand)) r.navegador = "Brave"; }
  // Modelo: Chrome en Android lo dice si se le pide (userAgentData); el iPhone, por su pantalla
  const modelo = corta(d.modelo, 40);
  if (modelo && r.so === "Android") {
    const s = SAMSUNG.find(([p]) => modelo.toUpperCase().startsWith(p));
    r.marca = /^SM-/i.test(modelo) ? "Samsung" : /^(Pixel)/i.test(modelo) ? "Google" : /^(Redmi|POCO|M\d{4}|2\d{3})/i.test(modelo) ? "Xiaomi" : /^(moto)/i.test(modelo) ? "Motorola" : /^(CPH|OPPO)/i.test(modelo) ? "OPPO" : /^(RMX)/i.test(modelo) ? "realme" : /^(V\d{4}|vivo)/i.test(modelo) ? "vivo" : /HUAWEI|^[A-Z]{3}-L/i.test(modelo) ? "Huawei" : /^(TECNO|Infinix|itel)/i.test(modelo) ? "Transsion" : "";
    r.modelo = s ? `${s[1]} (${modelo})` : modelo;
  } else if (r.so === "Android") { const y = ua.match(/Android [\d.]+; ([^;)]+)/); if (y && y[1] !== "K") r.modelo = corta(y[1], 40); }
  if (r.so === "iOS") { const [w, h] = String(d.pantalla || "").split("x").map(Number); const k = `${Math.min(w, h)}x${Math.max(w, h)}@${Math.round(d.dpr || 0)}`; r.modelo = IPHONES[k] || "iPhone"; }
  return r;
}

// RLR · un envío de la página: la visita (se crea la primera vez, luego solo se ponen al día sus totales) y sus eventos
export async function anotar(env, req, quien, c) {
  if (!esVisita(c?.v)) return { ok: false };
  const db = env.DB, ahora = Date.now(), cf = req.cf || {}, d = c.d && typeof c.d === "object" ? c.d : {}, s = c.s && typeof c.s === "object" ? c.s : {};
  const ua = corta(req.headers.get("user-agent"), 400) || "", eq = equipoDe(ua, d);
  const equipo = corta(req.headers.get("x-equipo"), 40), cuenta = quien.cuenta ? quien : null;
  // RLR · de las páginas públicas no se guarda ni la IP, ni el correo, ni el punto en el mapa: solo país, ciudad y equipo
  const sitio = c.donde === "sitio", ip = corta(req.headers.get("cf-connecting-ip"), 60);
  const robot = !!robotDe(ua) || esCentroDeDatos(cf.asOrganization);
  if (robot && sitio) return { ok: true, n: 0 };
  // Lo nuestro (los dueños, su red y el equipo que pidió no contarse) se guarda aparte, para no confundirlo con los lectores
  const casa = c.casa === 1 || (await esDueno(env, quien)) || (c.n === 1 && ip && !!(await db.prepare("SELECT 1 FROM uso_visitas WHERE ip = ? AND correo IS NOT NULL AND ajena = 2 AND inicio > ? LIMIT 1").bind(ip, ahora - 30 * DIA).first().catch(() => null)));
  const ajena = robot ? 1 : casa ? 2 : 0;
  const llego = canal({ ref: corta(d.referido, 120) || "", utm: corta(d.utm, 40) || "", codigo: d.codigo ? (d.codigo === "wa" ? "wa" : "si") : "", ua, donde: sitio ? "sitio" : "app", origen: String(d.origen || "") });
  const ordenes = [db.prepare(`INSERT INTO uso_visitas (id, quien, equipo, correo, nombre, ip, pais, region, ciudad, cp, lat, lon, zona, red, asn, colo, protocolo, ua, navegador, nav_version, so, so_version, tipo, marca, modelo,
      pantalla, ventana, dpr, tactil, idioma, idiomas, zona_equipo, como_app, tema, conexion, memoria, nucleos, ahorro, origen, referido, version, carga_ms, ttfb_ms, inicio, ultimo,
      visible_ms, clics, toques_vacios, tarjetas, abiertas, lector, scroll_max, errores, donde, llego, entrada, salida, paginas, leidas, ajena, envios)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)
    ON CONFLICT (id) DO UPDATE SET ultimo = excluded.ultimo, envios = envios + 1,
      quien = CASE WHEN excluded.correo IS NOT NULL THEN excluded.quien ELSE quien END, correo = COALESCE(excluded.correo, correo), nombre = COALESCE(excluded.nombre, nombre),
      tema = COALESCE(excluded.tema, tema), ventana = COALESCE(excluded.ventana, ventana),
      visible_ms = MAX(visible_ms, excluded.visible_ms), clics = MAX(clics, excluded.clics), toques_vacios = MAX(toques_vacios, excluded.toques_vacios), tarjetas = MAX(tarjetas, excluded.tarjetas),
      abiertas = MAX(abiertas, excluded.abiertas), lector = MAX(lector, excluded.lector), scroll_max = MAX(scroll_max, excluded.scroll_max), errores = MAX(errores, excluded.errores),
      salida = COALESCE(excluded.salida, salida), paginas = MAX(paginas, excluded.paginas), leidas = MAX(leidas, excluded.leidas), ajena = MAX(ajena, excluded.ajena)`)
    .bind(c.v, quien.id || null, equipo, cuenta && !sitio ? corta(cuenta.correo, 120)?.toLowerCase() : null, cuenta && !sitio ? corta(cuenta.nombre, 80) : null,
      sitio ? null : ip, corta(cf.country, 4), corta(cf.region, 60), corta(cf.city, 60), sitio ? null : corta(cf.postalCode, 12), sitio ? null : real(cf.latitude), sitio ? null : real(cf.longitude), corta(cf.timezone, 50),
      corta(cf.asOrganization, 80), num(cf.asn, 0), corta(cf.colo, 8), corta(cf.httpProtocol, 12), ua, eq.navegador, eq.nav_version, eq.so, eq.so_version, eq.tipo, eq.marca || null, eq.modelo || null,
      corta(d.pantalla, 20), corta(d.ventana, 20), real(d.dpr), num(d.tactil, 0, 20), corta(d.idioma, 20), corta(d.idiomas, 80), corta(d.zona, 50), d.como_app ? 1 : 0, corta(d.tema, 10), corta(d.conexion, 10),
      real(d.memoria), num(d.nucleos, 0, 256), d.ahorro ? 1 : 0, corta(d.origen, 30), corta(d.referido, 120), corta(d.version, 12), num(d.carga, 0, 6e5), num(d.ttfb, 0, 6e5),
      Math.min(ahora, num(d.inicio, ahora - DIA, ahora) || ahora), ahora,
      num(s.visible, 0, 864e5) || 0, num(s.clics, 0, 1e5) || 0, num(s.vacios, 0, 1e5) || 0, num(s.tarjetas, 0, 1e5) || 0, num(s.abiertas, 0, 1e4) || 0, num(s.lector, 0, 1e4) || 0, num(s.scroll, 0, 1e5) || 0, num(s.errores, 0, 1e4) || 0,
      sitio ? "sitio" : "app", llego, corta(d.entrada, 160), corta(d.salida, 160), num(s.paginas, 0, 1e4) || 0, num(s.leidas, 0, 1e4) || 0, ajena)];
  const evs = (Array.isArray(c.e) ? c.e : []).slice(0, 150);
  for (const e of evs) {
    if (!Array.isArray(e) || !TIPOS.has(e[1])) continue;
    const t = num(e[0], ahora - 2 * DIA, ahora + 6e4) || ahora;
    ordenes.push(db.prepare("INSERT INTO uso_eventos (visita, quien, t, tipo, que, art, valor, extra) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(c.v, quien.id || null, t, e[1], corta(e[2], 120), /^[0-9a-f]{18}$/.test(e[3] || "") ? e[3] : null, e[4] == null ? null : num(e[4]), e[5] == null ? null : corta(typeof e[5] === "string" ? e[5] : JSON.stringify(e[5]), 400)));
  }
  if (!robot) ordenes.push(...anotarMiradas(db, quien.id, evs));
  await db.batch(ordenes);
  if (!robot && Array.isArray(c.l) && c.l.length) await anotarLecturas(env, quien.id, c.l, { donde: sitio ? "sitio" : "app", llego });
  return { ok: true, n: evs.length };
}

// RLR · el tablero: todo lo que se puede leer de esas dos tablas, ya contado
// `todos`: con los robots y lo nuestro; sin eso, solo la gente que lee
export async function tablero(env, dias = 30, persona = "", todos = false) {
  const db = env.DB, ahora = Date.now(), desde = ahora - Math.max(1, Math.min(400, dias)) * DIA;
  const hoy0 = Math.floor((ahora / 1000 + LOCAL) / 86400) * 86400 * 1000 - LOCAL * 1000;
  const QUIEN = "COALESCE(correo, 'e:' || equipo)", G = todos ? "" : "AND ajena = 0", GE = todos ? "" : "AND visita IN (SELECT id FROM uso_visitas WHERE ajena = 0)";
  const todas = async (sql, ...a) => (await db.prepare(sql).bind(...a).all()).results;
  const top = (col, n = 12, extra = "") => todas(`SELECT ${col} AS k, COUNT(*) AS visitas, COUNT(DISTINCT ${QUIEN}) AS personas, SUM(visible_ms) AS ms FROM uso_visitas WHERE inicio > ? ${G} ${extra} GROUP BY 1 ORDER BY personas DESC, visitas DESC LIMIT ${n}`, desde);

  if (persona) {
    const [visitas, eventos] = await Promise.all([
      todas(`SELECT * FROM uso_visitas WHERE ${QUIEN} = ? ORDER BY inicio DESC LIMIT 60`, persona),
      todas(`SELECT e.t, e.tipo, e.que, e.art, e.valor, e.extra, e.visita FROM uso_eventos e WHERE e.visita IN (SELECT id FROM uso_visitas WHERE ${QUIEN} = ? ORDER BY inicio DESC LIMIT 60) AND e.tipo <> 'vio' ORDER BY e.t DESC LIMIT 400`, persona),
    ]);
    return { persona, visitas, eventos };
  }

  const [total, hoyT, enLinea, porDia, porHora, tipo, so, navegador, modelo, pantalla, pais, ciudad, red, origen, comoApp, tema, conexion, idioma, eventos, clics, abiertas, leidas, quietas, personas, recientes, errores, recurrentes] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS visitas, COUNT(DISTINCT ${QUIEN}) AS personas, COUNT(DISTINCT correo) AS cuentas, SUM(visible_ms) AS ms, SUM(clics) AS clics, SUM(abiertas) AS abiertas, SUM(lector) AS lector, SUM(tarjetas) AS tarjetas,
      SUM(como_app) AS como_app, AVG(carga_ms) AS carga, SUM(errores) AS errores, SUM(toques_vacios) AS vacios FROM uso_visitas WHERE inicio > ? ${G}`).bind(desde).first(),
    db.prepare(`SELECT COUNT(*) AS visitas, COUNT(DISTINCT ${QUIEN}) AS personas, SUM(visible_ms) AS ms FROM uso_visitas WHERE inicio > ? ${G}`).bind(hoy0).first(),
    db.prepare(`SELECT COUNT(DISTINCT ${QUIEN}) AS n FROM uso_visitas WHERE ultimo > ? ${G}`).bind(ahora - 3 * 60000).first(),
    todas(`SELECT date(inicio / 1000 + ${LOCAL}, 'unixepoch') AS dia, COUNT(*) AS visitas, COUNT(DISTINCT ${QUIEN}) AS personas, SUM(visible_ms) AS ms FROM uso_visitas WHERE inicio > ? ${G} GROUP BY 1 ORDER BY 1`, desde),
    todas(`SELECT CAST(strftime('%H', inicio / 1000 + ${LOCAL}, 'unixepoch') AS INTEGER) AS hora, COUNT(*) AS visitas, COUNT(DISTINCT ${QUIEN}) AS personas FROM uso_visitas WHERE inicio > ? ${G} GROUP BY 1 ORDER BY 1`, desde),
    top("tipo"), top("so || ' ' || COALESCE(NULLIF(so_version, ''), '')"), top("navegador"), top("COALESCE(modelo, marca, tipo)", 15), top("pantalla || ' @' || COALESCE(dpr, '')", 12),
    top("pais"), top("COALESCE(ciudad, '?') || ', ' || COALESCE(region, '') || ' · ' || COALESCE(pais, '')", 15), top("red", 12), top("origen"), top("CASE como_app WHEN 1 THEN 'Instalada (app)' ELSE 'En el navegador' END"),
    top("COALESCE(tema, 'oscuro')"), top("COALESCE(conexion, '?')"), top("idioma"),
    todas(`SELECT tipo AS k, COUNT(*) AS n, COUNT(DISTINCT visita) AS visitas FROM uso_eventos WHERE t > ? ${GE} GROUP BY 1 ORDER BY 2 DESC`, desde),
    todas(`SELECT que AS k, COUNT(*) AS n, COUNT(DISTINCT visita) AS visitas FROM uso_eventos WHERE t > ? ${GE} AND tipo = 'clic' GROUP BY 1 ORDER BY 2 DESC LIMIT 25`, desde),
    todas(`SELECT art, MAX(que) AS titulo, COUNT(*) AS n, COUNT(DISTINCT visita) AS visitas FROM uso_eventos WHERE t > ? ${GE} AND tipo = 'abrir' GROUP BY 1 ORDER BY 3 DESC LIMIT 15`, desde),
    todas(`SELECT art, MAX(que) AS titulo, COUNT(*) AS n FROM uso_eventos WHERE t > ? ${GE} AND tipo = 'lector' GROUP BY 1 ORDER BY 3 DESC LIMIT 10`, desde),
    todas(`SELECT art, MAX(que) AS titulo, COUNT(*) AS n, CAST(AVG(valor) AS INTEGER) AS ms, MAX(valor) AS max FROM uso_eventos WHERE t > ? ${GE} AND tipo = 'vio' AND valor >= 1500 GROUP BY 1 HAVING n >= 1 ORDER BY 4 DESC LIMIT 15`, desde),
    todas(`SELECT ${QUIEN} AS k, MAX(correo) AS correo, MAX(nombre) AS nombre, COUNT(*) AS visitas, SUM(visible_ms) AS ms, SUM(clics) AS clics, SUM(abiertas) AS abiertas, SUM(tarjetas) AS tarjetas,
      MIN(inicio) AS primera, MAX(ultimo) AS ultimo, COUNT(DISTINCT date(inicio / 1000 + ${LOCAL}, 'unixepoch')) AS dias, COUNT(DISTINCT equipo) AS equipos
      FROM uso_visitas WHERE inicio > ? ${G} GROUP BY 1 ORDER BY ultimo DESC LIMIT 200`, desde),
    todas(`SELECT id, ${QUIEN} AS k, correo, nombre, equipo, ip, pais, region, ciudad, red, navegador, nav_version, so, so_version, tipo, modelo, pantalla, dpr, como_app, tema, conexion, origen, referido, version, carga_ms,
      inicio, ultimo, visible_ms, clics, toques_vacios, tarjetas, abiertas, lector, scroll_max, errores, donde, llego, entrada, salida, paginas, leidas, ajena FROM uso_visitas WHERE 1 = 1 ${G} ORDER BY inicio DESC LIMIT 80`),
    todas(`SELECT e.t, e.que, e.extra, v.navegador, v.so, v.version FROM uso_eventos e LEFT JOIN uso_visitas v ON v.id = e.visita WHERE e.t > ? AND e.tipo = 'error' ${todos ? "" : "AND v.ajena = 0"} ORDER BY e.t DESC LIMIT 30`, desde),
    db.prepare(`SELECT COUNT(*) AS n FROM (SELECT ${QUIEN} FROM uso_visitas WHERE inicio > ? ${G} GROUP BY 1 HAVING COUNT(DISTINCT date(inicio / 1000 + ${LOCAL}, 'unixepoch')) >= 2)`).bind(desde).first(),
  ]);
  // Lo más reciente de cada persona: con qué equipo, desde dónde y con qué IP entró la última vez
  const ultimas = new Map((await todas(`SELECT k, modelo, navegador, so, ciudad, ip FROM (SELECT ${QUIEN} AS k, modelo, navegador, so, ciudad, ip, ROW_NUMBER() OVER (PARTITION BY ${QUIEN} ORDER BY inicio DESC) AS n FROM uso_visitas WHERE inicio > ?) WHERE n = 1`, desde)).map((x) => [x.k, x]));
  for (const p of personas) { const u = ultimas.get(p.k) || {}; Object.assign(p, { modelo: u.modelo, nav: [u.navegador, u.so].filter(Boolean).join(" · "), ciudad: u.ciudad, ip: u.ip }); }
  return { ahora, dias, total, hoy: hoyT, enLinea: enLinea?.n || 0, recurrentes: recurrentes?.n || 0, porDia, porHora,
    equipos: { tipo, so, navegador, modelo, pantalla }, lugares: { pais, ciudad, red }, contexto: { origen, comoApp, tema, conexion, idioma },
    eventos, clics, abiertas, leidas, quietas, personas, recientes, errores };
}
