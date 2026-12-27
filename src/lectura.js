// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La lectura: qué lee de verdad cada persona y qué ponerle después.
// La página mide el tiempo que alguien está leyendo (a la vista y con la persona ahí) y hasta dónde baja (publico/lectura.js y la app).
// Aquí eso se vuelve un puntaje de 0 a 100, la señal con la que se acomoda su orden (puntaje.js) y las noticias que le siguen.
// La persona manda: puede ver lo que se aprendió, borrar un tema, borrar todo o apagarlo.
// ─────────────────────────────────────────────────────────────────────────────
import { aprender, aprendido, clavesDe, deLaGente, parecidas, reacomodar, tope } from "./puntaje.js";
import { modeloDe, olvidosDe, senalDeLectura } from "./aprendizaje.js";
import { ETIQUETAS } from "./etiquetas.js";
import { TEMAS } from "./fuentes.js";
import { origenDe } from "./monitor.js";
import { lugarDe } from "./lugar.js";
import { borrarEtiquetas, etiquetasDe, guardarEtiquetas } from "./persona.js";
import { nombreMedio } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const DIA = 864e5, HORA = 36e5;
const marcas = (n) => Array(n).fill("?").join(",");
const TIPOS_L = { noticia: /^[0-9a-f]{18}$/, historia: /^[a-z0-9-]{2,90}$/, paper: /^[a-z0-9.-]{3,130}$/, unicornio: /^[a-z0-9-]{2,90}$/ };

// ── El puntaje de lectura ────────────────────────────────────────────────────
export const PPM = 238;                                                            // palabras por minuto de quien lee en silencio
export const esperadoMs = (palabras) => Math.max(8e3, (tope(palabras || 0, 20, 4000) / PPM) * 6e4);
// Mitad tiempo, mitad avance. Bajar hasta el final en tres segundos no es leer: el avance solo cuenta con su tiempo
export function calificar({ ms = 0, avance = 0, palabras = 0 }) {
  const t = Math.min(1, ms / (0.7 * esperadoMs(palabras))), a = tope(avance, 0, 100) / 100;
  return { calif: Math.round(100 * (0.5 * t + 0.5 * a * Math.min(1, t * 2))), completa: a >= 0.9 && t >= 0.6 ? 1 : 0 };
}
// De puntaje a señal: la que cerró luego luego resta poquito; la que terminó pesa como un corazón, aunque no lo haya puesto
export const pesoDeLectura = ({ calif, ms, fuente, compartio, veces }) => (ms < 3500 && !fuente && !compartio ? -0.6 : Math.round((0.3 + 3.2 * Math.pow(calif / 100, 1.3) + (veces > 1 ? 0.5 : 0)) * 100) / 100);

// ── De dónde llegó ───────────────────────────────────────────────────────────
const IA = [[/chatgpt|openai/, "chatgpt"], [/perplexity/, "perplexity"], [/claude/, "claude"], [/gemini/, "gemini"], [/copilot/, "copilot"], [/meta\.ai/, "meta"], [/deepseek/, "deepseek"], [/you\.com|phind/, "otra"]];
const RED = [[/whatsapp|wa\.me/, "whatsapp"], [/facebook|fb\.com/, "facebook"], [/instagram/, "instagram"], [/(^|\.)t\.co$|(^|\.)x\.com|twitter/, "x"], [/linkedin|lnkd/, "linkedin"], [/telegram|(^|\.)t\.me/, "telegram"], [/reddit/, "reddit"], [/youtube/, "youtube"], [/tiktok/, "tiktok"], [/threads/, "threads"]];
const APPS = [[/Instagram/, "red:instagram"], [/FBAN|FBAV|FB_IAB/, "red:facebook"], [/LinkedInApp/, "red:linkedin"], [/WhatsApp/, "red:whatsapp"], [/GSA\//, "google-app"]];
const de = (l, x) => l.find(([re]) => re.test(x))?.[1];
export function canal({ ref = "", utm = "", codigo = "", ua = "", donde = "", origen = "" }) {
  const u = String(utm).toLowerCase(), h = String(ref).toLowerCase().replace(/^www\./, "");
  if (donde !== "sitio" && /^aviso/.test(origen)) return "aviso";
  if (/^(avisos?|resumen)$/.test(u)) return "aviso"; if (/correo|email|semanal/.test(u)) return "correo";
  if (codigo === "wa") return "red:whatsapp"; if (codigo) return "invitacion";
  const x = u || h; if (!x) return de(APPS, ua) || (donde !== "sitio" && origen === "app" ? "icono" : "directa");
  if (de(IA, x)) return "ia:" + de(IA, x); if (de(RED, x)) return "red:" + de(RED, x);
  if (h.endsWith("googlequicksearchbox")) return "google-app"; if (h === "news.google.com") return "google-noticias";
  const o = origenDe(h, false);
  if (o === "interna") return "interna"; if (["google", "bing", "buscadores"].includes(o)) return o === "buscadores" ? "buscador:" + h.replace(/^(search|www|duckduckgo)\.(?=.*\.)/, "") : o;
  return (u ? "liga:" + u : "sitio:" + h).slice(0, 60);
}
// Las visitas que salen de un centro de datos son robots con navegador, no personas (Cloudflare, Akamai y Fastly no: por ahí sale gente con su privacidad puesta)
const DATOS = /egihosting|internet archive|amazon|google (llc|cloud)|microsoft|digital ?ocean|\bovh|hetzner|scaleway|tencent|alibaba|linode|zenlayer|m247|palo alto|datacamp|leaseweb|contabo|hostroyale|oracle|vultr|choopa|huawei cloud|ucloud|censys|shodan|truview|colocrossing|psychz|hostinger|quadranet/i;
export const esCentroDeDatos = (red) => DATOS.test(red || "");

// ── Anotar lo que se leyó ────────────────────────────────────────────────────
// Llega lo nuevo desde el último envío (`ms`) y lo más lejos que ha bajado (`a`); aquí se suma y se vuelve a calificar
export async function anotarLecturas(env, quien, lista, { donde = "app", llego = "" } = {}) {
  if (!quien) return [];
  const db = env.DB, ahora = Date.now(), van = (Array.isArray(lista) ? lista : []).filter((x) => TIPOS_L[x?.t]?.test(String(x.id || ""))).slice(0, 12);
  if (!van.length || (await olvidosDe(env, quien)).has("no")) return [];
  const hechas = [];
  for (const x of van) {
    const n = (v, max) => Math.round(tope(Number(v) || 0, 0, max));
    const f = await db.prepare(`INSERT INTO lecturas (quien, tipo, id, ms, avance, palabras, veces, fuente, compartio, donde, llego, tema, dominio, primera, ultima)
      SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, COALESCE(a.tema, ''), COALESCE(a.dominio, ''), ?12, ?12 FROM (SELECT 1) LEFT JOIN articulos a ON a.id = ?3 AND ?2 = 'noticia' WHERE ?2 <> 'noticia' OR a.id IS NOT NULL
      ON CONFLICT (quien, tipo, id) DO UPDATE SET ms = MIN(3600000, ms + excluded.ms), avance = MAX(avance, excluded.avance), palabras = MAX(palabras, excluded.palabras),
        veces = veces + (excluded.veces > 0 AND excluded.ultima - ultima > 1800000), fuente = MAX(fuente, excluded.fuente), compartio = MAX(compartio, excluded.compartio), ultima = excluded.ultima
      RETURNING ms, avance, palabras, veces, fuente, compartio, calif`).bind(quien, x.t, String(x.id), n(x.ms, 9e5), n(x.a, 100), n(x.w, 6000), x.n ? 1 : 0, x.f ? 1 : 0, x.k ? 1 : 0, donde, llego || null, ahora).first().catch((e) => { console.warn("lectura", e?.message || e); return null; });
    if (!f) continue;
    const c = calificar(f), peso = pesoDeLectura({ ...f, calif: c.calif });
    await db.prepare("UPDATE lecturas SET calif = ?, completa = ? WHERE quien = ? AND tipo = ? AND id = ?").bind(c.calif, c.completa, quien, x.t, String(x.id)).run();
    await senalDeLectura(env, quien, x.t, String(x.id), peso, !!f.compartio);
    hechas.push({ t: x.t, id: x.id, calif: c.calif, completa: c.completa, peso, antes: f.calif });
  }
  return hechas;
}
// Cuánto se detuvo en cada tarjeta: se suma en su renglón de siempre (lo que solo pasó volando ni se escribe)
export function anotarMiradas(db, quien, eventos) {
  const por = new Map(); for (const e of eventos) if (e[1] === "vio" && /^[0-9a-f]{18}$/.test(e[3] || "") && e[4] >= 1000) por.set(e[3], Math.min(6e5, (por.get(e[3]) || 0) + e[4]));
  return quien ? [...por].map(([id, ms]) => db.prepare("UPDATE afinidad SET mirada = mirada + ? WHERE quien = ? AND art = ?").bind(Math.round(ms), quien, id)) : [];
}

// ── Lo que leyeron los demás (estos cuatro días) ─────────────────────────────
export async function gente(env, quien, desde = Date.now() - 4 * DIA) {
  const r = await env.DB.prepare("SELECT id, COUNT(*) AS n, AVG(calif) AS c FROM lecturas WHERE tipo = 'noticia' AND ultima > ? AND quien <> ? GROUP BY id HAVING n >= 2").bind(desde, quien || "").all().catch(() => ({ results: [] }));
  return new Map(r.results.map((x) => [x.id, deLaGente(x.n, x.c)]));
}
// El país por donde entra quien no ha dicho dónde vive. Solo el país: la ciudad que dice la red suele ser la de la compañía de internet
export async function paisDeRed(env, quien) {
  const r = quien ? await env.DB.prepare("SELECT pais FROM uso_visitas WHERE quien = ? AND pais IS NOT NULL AND ajena = 0 ORDER BY inicio DESC LIMIT 1").bind(quien).first().catch(() => null) : null;
  return r?.pais || "";
}

// ── Acomodar lo que sigue ────────────────────────────────────────────────────
// Solo con lo que enseñó desde que se armó esa lista: lo de antes ya venía contado en el orden
export async function acomodar(env, quien, ids, desde, { antes = [], sinGustos = false } = {}) {
  if (!quien || ids.length < 3) return null;
  const nuevas = (await env.DB.prepare("SELECT art, tipo, peso, titulo, tema, dominio, etiquetas, creado FROM senales WHERE quien = ? AND creado > ? ORDER BY creado DESC LIMIT 60").bind(quien, desde).all()).results;
  if (!nuevas.length) return null;
  const m = aprender(nuevas, Date.now(), await olvidosDe(env, quien));
  if (!m.fuertes) return null;
  const todas = [...ids, ...antes.slice(-3)], por = new Map();
  for (let k = 0; k < todas.length; k += 90) for (const x of (await env.DB.prepare(`SELECT a.id, a.titulo, a.tema, a.dominio, a.etiquetas, COALESCE(u.visto, 0) AS visto, COALESCE(u.voto, 0) AS voto FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.id IN (${marcas(Math.min(90, todas.length - k))})`).bind(quien, ...todas.slice(k, k + 90)).all()).results)
    por.set(x.id, { id: x.id, tm: x.tema, d: x.dominio, e: x.etiquetas, k: clavesDe(x.titulo), visto: x.visto, voto: x.voto });
  const nada = (id) => ({ id, tm: "", d: id, e: "", k: clavesDe(""), visto: 0 });
  // Lo que ya vio se queda donde está; solo se mueve lo que falta, entre los lugares que quedan libres
  const libres = ids.map((id, i) => [id, i]).filter(([id]) => !(por.get(id)?.visto || por.get(id)?.voto));
  if (libres.length < 3) return null;
  const orden = reacomodar(libres.map(([id]) => por.get(id) || nada(id)), m, { sinGustos, antes: antes.slice(-3).map((id) => por.get(id) || nada(id)) });
  const nuevo = ids.slice(); libres.forEach(([, i], k) => { nuevo[i] = orden[k].id; });
  return nuevo.some((id, i) => id !== ids[i]) ? nuevo : null;
}

// ── «Sigue con estas»: al terminar una nota, las que más probablemente quiere leer esa persona ───────────────────────────
let CALIENTES = { t: 0, l: [] };                                                   // lo bueno de estos días, el mismo para todos: se guarda cinco minutos
async function calientes(env) {
  if (Date.now() - CALIENTES.t < 3e5 && CALIENTES.l.length) return CALIENTES.l;
  const r = (await env.DB.prepare(`SELECT a.id, a.titulo, a.resumen, a.fuente, a.dominio, a.tema, a.etiquetas, a.pais, a.calidad, a.tono, a.publicado, a.foto_c, a.imagen IS NOT NULL AND a.imagen <> '' AS foto, n.asunto
    FROM articulos a LEFT JOIN asunto_notas n ON n.art = a.id WHERE a.publicado > ? AND a.titulo IS NOT NULL AND a.importante IS NOT NULL AND a.calidad >= 5 AND a.dominio <> '' ORDER BY a.calidad DESC, a.publicado DESC LIMIT 500`).bind(Date.now() - 4 * DIA).all()).results;
  const l = r.map((x) => ({ ...x, tm: x.tema, d: x.dominio, e: x.etiquetas, k: clavesDe(x.titulo) }));
  if (l.length) CALIENTES = { t: Date.now(), l };
  return l;
}
export async function sigueCon(env, quien, { tipo = "noticia", id = "", n = 3, pais = "" } = {}) {
  const db = env.DB, ahora = Date.now();
  const [todas, esta, m, demas, lugar, vistas] = await Promise.all([calientes(env),
    tipo === "noticia" ? db.prepare("SELECT a.id, a.titulo, a.tema, a.etiquetas, a.dominio, n.asunto FROM articulos a LEFT JOIN asunto_notas n ON n.art = a.id WHERE a.id = ?").bind(id).first()
      : tipo === "historia" ? db.prepare("SELECT slug AS id, titulo, tema, asunto FROM historias_sitio WHERE slug = ?").bind(id).first() : null,
    quien ? modeloDe(env, quien, ahora) : null, gente(env, quien), quien ? lugarDe(env, quien) : null,
    quien ? db.prepare("SELECT id FROM lecturas WHERE quien = ? AND tipo = 'noticia' AND ultima > ? UNION SELECT art FROM afinidad WHERE quien = ? AND creado > ? AND (visto = 1 OR clic = 1 OR voto <> 0)").bind(quien, ahora - 6 * DIA, quien, ahora - 6 * DIA).all().then((r) => new Set(r.results.map((x) => x.id))).catch(() => new Set()) : new Set()]);
  const k0 = clavesDe(esta?.titulo), e0 = new Set(String(esta?.etiquetas || "").split(",").filter(Boolean)), deAqui = lugar?.pais || pais;
  const conoce = (m?.buenas || 0) >= 3;                                            // ya hay con qué: manda lo que le gusta; si no, lo que se parece a lo que acaba de leer
  const xs = todas.filter((x) => x.id !== id && !vistas.has(x.id) && !(esta?.asunto && x.asunto === esta.asunto) && !parecidas(x.k, k0) && (x.tono !== "mala" || x.calidad >= 8)).map((x) => {
    let comun = 0; for (const c of x.k) if (k0.has(c)) comun++;
    const parecido = (x.tema === esta?.tema ? 4 : 0) + String(x.etiquetas || "").split(",").filter((c) => e0.has(c)).length * 5 + Math.min(3, comun) * 3;
    const suyo = aprendido(m, x, { sinGustos: true, ahora }), horas = Math.max(0, ahora - x.publicado) / HORA;
    return { ...x, suyo, parecido, s: x.calidad * 2 + (conoce ? 0.7 : 1.2) * parecido + suyo + (demas.get(x.id) || 0) + (x.foto ? 2 : -3) + (deAqui && x.pais === deAqui ? 3 : 0) - Math.min(12, horas / 8) };
  }).sort((a, b) => b.s - a.s);
  const van = []; for (const x of xs) { if (van.length >= n) break; if (van.some((y) => y.d === x.d || (x.asunto && y.asunto === x.asunto) || parecidas(y.k, x.k)) || van.filter((y) => y.tema === x.tema).length >= 2) continue; van.push(x); }
  return { conoce, notas: van.map((x) => ({ id: x.id, t: x.titulo, r: x.resumen || "", f: nombreMedio(x.fuente, x.dominio), tema: TEMAS[x.tema] || "", foto: x.foto ? 1 : 0, fc: x.foto_c || "", porque: (m?.fuertes || 0) >= 6 && m.temas.get(x.tema)?.s > 0 && x.suyo >= 6 ? "Lees mucho de esto" : "" })) };
}

// ── Lo que voy aprendiendo de ti: a la vista de la persona, y suyo ───────────
export const nombreEtiqueta = (e) => (Array.isArray(ETIQUETAS[e]) ? ETIQUETAS[e][0] : ETIQUETAS[e]) || e;
export async function retrato(env, quien) {
  const db = env.DB, ahora = Date.now(), ols = await olvidosDe(env, quien);
  const [m, t, h] = await Promise.all([modeloDe(env, quien, ahora),
    db.prepare("SELECT COUNT(*) AS n, SUM(completa) AS c, SUM(ms) AS ms, AVG(calif) AS calif FROM lecturas WHERE quien = ? AND ms >= 3500").bind(quien).first(),
    db.prepare(`SELECT CAST(strftime('%H', ultima / 1000 - 21600, 'unixepoch') AS INTEGER) AS h, COUNT(*) AS n FROM lecturas WHERE quien = ? AND ms >= 3500 GROUP BY 1`).bind(quien).all().then((r) => r.results).catch(() => [])]);
  const top = (mapa, pre, nombre, n) => [...(mapa || [])].map(([k, v]) => ({ k: pre + k, nombre: nombre(k), v: v.s / (v.n + 8), n: v.n })).filter((x) => x.nombre && Math.abs(x.v) >= 0.12).sort((a, b) => b.v - a.v).slice(0, n);
  const ceros = (l) => { const max = Math.max(1e-6, ...l.map((x) => Math.abs(x.v))); return l.map((x) => ({ k: x.k, nombre: x.nombre, f: Math.round((100 * x.v) / max) })); };
  const temas = ceros(top(m?.temas, "t:", (k) => (k === "otros" ? "" : TEMAS[k] || ""), 16)), finos = ceros(top(m?.etiquetas, "e:", nombreEtiqueta, 60)), medios = ceros(top(m?.medios, "d:", (k) => k, 40));
  const partes = { mañana: 0, tarde: 0, noche: 0 }; for (const x of h) partes[x.h < 5 || x.h >= 19 ? "noche" : x.h < 12 ? "mañana" : "tarde"] += x.n;
  // RLR · sus etiquetas (src/persona.js): se rehacen aquí y quedan guardadas, así lo que ve es lo mismo que se usa para acomodarle
  const ets = await etiquetasDe(env, quien, { modelo: m, ahora }).catch(() => null);
  await guardarEtiquetas(env, quien, ets || [], ahora).catch(() => {});
  const de = (c) => (ets || []).filter((x) => x.clase === c && x.f > 0);
  const etiquetas = { asuntos: de("asunto").slice(0, 8).map((x) => ({ k: "a:" + x.clave, nombre: x.nombre, f: x.f })), empresas: de("empresa").slice(0, 8).map((x) => ({ k: "m:" + x.clave, nombre: x.nombre, f: x.f })), como: [...de("enfoque").slice(0, 3), ...de("tono"), ...de("ritmo"), ...de("formato")].map((x) => ({ clase: x.clase, nombre: x.nombre, f: x.f })) };
  return { aprende: !ols.has("no"), etiquetas, leidas: t?.n || 0, completas: t?.c || 0, ms: t?.ms || 0, calif: Math.round(t?.calif || 0), senales: m?.fuertes || 0, momento: Object.entries(partes).sort((a, b) => b[1] - a[1]).find((x) => x[1] >= 5)?.[0] || "",
    mas: { temas: temas.filter((x) => x.f > 0).slice(0, 6), finos: finos.filter((x) => x.f > 0).slice(0, 8), medios: medios.filter((x) => x.f > 0).slice(0, 5) }, menos: [...temas, ...finos].filter((x) => x.f < -20).sort((a, b) => a.f - b.f).slice(0, 5) };
}
export async function cambiarRetrato(env, quien, c) {
  const db = env.DB, ahora = Date.now(), clave = String(c?.olvida || "");
  if (c?.aprende === false || clave) await db.prepare("DELETE FROM aprendizaje WHERE quien = ?").bind(quien).run();   // el resumen se vuelve a escribir sin lo olvidado
  if (c?.aprende === false || clave === "todo") await borrarEtiquetas(env, quien).catch(() => {});                          // sus etiquetas se van con lo demás
  if (typeof c?.aprende === "boolean") await (c.aprende ? db.prepare("DELETE FROM olvidos WHERE quien = ? AND clave = 'no'").bind(quien) : db.prepare("INSERT OR REPLACE INTO olvidos (quien, clave, creado) VALUES (?, 'no', ?)").bind(quien, ahora)).run();
  if (clave === "todo") await db.batch([db.prepare("DELETE FROM busquedas WHERE quien = ?").bind(quien), db.prepare("DELETE FROM senales WHERE quien = ?").bind(quien), db.prepare("DELETE FROM lecturas WHERE quien = ?").bind(quien), db.prepare("DELETE FROM uso_eventos WHERE quien = ? AND tipo IN ('vio', 'leyo', 'abrir', 'lector', 'regreso')").bind(quien), db.prepare("DELETE FROM olvidos WHERE quien = ? AND clave <> 'no'").bind(quien), db.prepare("DELETE FROM cortes WHERE quien = ?").bind(quien), db.prepare("UPDATE afinidad SET mirada = 0, clic = 0 WHERE quien = ?").bind(quien)]);
  else if (/^[tedma]:[a-z0-9.-]{1,80}$/.test(clave)) await db.prepare("INSERT OR REPLACE INTO olvidos (quien, clave, creado) VALUES (?, ?, ?)").bind(quien, clave, ahora).run();
  return retrato(env, quien);
}

// Lo que ya leyó en la misma visita, sin cuenta, se va con su cuenta cuando entra
export const adoptarLecturas = (db, a, b) => [
  db.prepare(`INSERT INTO lecturas (quien, tipo, id, ms, avance, palabras, calif, completa, veces, fuente, compartio, donde, llego, tema, dominio, primera, ultima) SELECT ?, tipo, id, ms, avance, palabras, calif, completa, veces, fuente, compartio, donde, llego, tema, dominio, primera, ultima FROM lecturas WHERE quien = ?
    ON CONFLICT (quien, tipo, id) DO UPDATE SET ms = MIN(3600000, ms + excluded.ms), avance = MAX(avance, excluded.avance), calif = MAX(calif, excluded.calif), completa = MAX(completa, excluded.completa), ultima = MAX(ultima, excluded.ultima)`).bind(a, b),
  db.prepare("DELETE FROM lecturas WHERE quien = ?").bind(b),
  db.prepare("INSERT OR IGNORE INTO olvidos (quien, clave, creado) SELECT ?, clave, creado FROM olvidos WHERE quien = ?").bind(a, b),
  db.prepare("DELETE FROM olvidos WHERE quien = ?").bind(b),
];
