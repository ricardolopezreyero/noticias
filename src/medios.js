// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Los medios favoritos de cada quien: se encuentran por nombre o por su dirección, y su buscador
// los revisa primero, cruzados con lo que le gusta.
import { MEDIOS, bajar, busqueda } from "./fuentes.js";
import { leerFeed } from "./rss.js";
import { absoluta } from "./articulo.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
export const TOPE_MEDIOS = 12;
const plano = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9.]+/g, " ").trim();
const NO_SON = /(^|\.)(google\.[a-z.]+|bing\.com|wikipedia\.org|facebook\.com|x\.com|twitter\.com|instagram\.com|youtube\.com|tiktok\.com|linkedin\.com|apple\.com|msn\.com)$/i;

export const dominioDe = (u) => { try { return new URL(/^https?:\/\//i.test(u) ? u : "https://" + u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };

export async function mediosDe(env, quien) {
  if (!quien) return [];
  return (await env.DB.prepare("SELECT dominio, nombre, feed FROM medios_propios WHERE quien = ? ORDER BY creado").bind(quien).all()).results;
}

// ¿Este texto de la página sí es un feed con noticias?
const sirve = (xml) => !!xml && /<(rss|feed|rdf:RDF)\b/i.test(xml.slice(0, 2000)) && leerFeed(xml, { n: "", t: "", i: "es" }).length > 0;

// RLR · de una página de inicio a su feed: lo que la página anuncia y, si no, las direcciones de costumbre
export async function feedDe(dominio) {
  const base = "https://" + dominio + "/";
  const html = await bajar(base, 8000, 600_000);
  const nombre = (html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']{2,60})["']/i) || html.match(/<title[^>]*>([^<|·–—-]{2,60})/i) || [])[1]?.trim() || "";
  const anunciados = [...html.slice(0, 300_000).matchAll(/<link\b[^>]*type=["']application\/(?:rss|atom)\+xml["'][^>]*>/gi)]
    .map((m) => (m[0].match(/href=["']([^"']+)["']/i) || [])[1]).filter(Boolean).map((h) => absoluta(h.replace(/&amp;/g, "&"), base)).filter((u) => u && !/comments/i.test(u));
  const intentos = [...new Set([...anunciados.slice(0, 3), base + "feed", base + "rss", base + "feed.xml", base + "rss.xml", base + "index.xml", base + "arc/outboundfeeds/rss/?outputType=xml"])];
  for (const u of intentos.slice(0, 7)) { if (sirve(await bajar(u, 6000, 1_500_000))) return { feed: u, nombre, vivo: !!html }; }
  return { feed: "", nombre, vivo: !!html };
}

// ¿El sitio se llama como el medio? («reforma.com» para «Reforma», «elpais.com» para «El País»)
function coincide(dominio, nombre) {
  const base = dominio.split(".").slice(0, -1).join("").replace(/[^a-z0-9]/g, ""), n = plano(nombre).replace(/\./g, " ");
  if (!base) return false;
  const junto = n.replace(/\s+/g, "");
  return base.includes(junto) || junto.includes(base) || n.split(" ").some((w) => w.length >= 4 && !/^(diario|noticias|news|periodico|revista|the)$/.test(w) && base.includes(w));
}

// RLR · un nombre suelto («Reforma», «The Economist»): primero en las noticias, donde el medio firma con su nombre;
// si no, en la web, y solo si el sitio se llama como el medio
async function sitioDe(nombre) {
  const p = plano(nombre);
  for (const i of ["es", "en"]) {
    const f = busqueda(nombre, i), notas = leerFeed(await bajar(f.u, 8000), f);
    const cuenta = new Map();
    for (const x of notas) { const q = plano(x.fuente); if (x.dominio && !NO_SON.test(x.dominio) && (q === p || (q.length >= 4 && (q.includes(p) || p.includes(q))))) cuenta.set(x.dominio, (cuenta.get(x.dominio) || 0) + 1); }
    const mejor = [...cuenta].sort((a, b) => b[1] - a[1])[0];
    if (mejor) return mejor[0].replace(/^(www|m|amp)\./, "");
  }
  const xml = await bajar(`https://www.bing.com/search?q=${encodeURIComponent(nombre)}&format=rss&setlang=es&cc=MX`, 8000);
  for (const m of xml.matchAll(/<link>([^<]+)<\/link>/gi)) { const d = dominioDe(m[1]); if (d && !NO_SON.test(d) && coincide(d, nombre)) return d; }
  return "";
}

// RLR · agrega un medio a partir de lo que la persona escribió: nombre, sitio o dirección completa
export async function agregarMedio(env, quien, texto, tope = TOPE_MEDIOS) {
  const t = String(texto || "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (t.length < 2) return { error: "nombre" };
  const db = env.DB, ya = await mediosDe(env, quien);
  if (ya.filter((x) => !DE_TOP.has(x.dominio)).length >= tope) return { error: "tope" };

  const pareceSitio = /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t);
  const p = plano(t);
  let m = MEDIOS.find((x) => plano(x.n) === p) || MEDIOS.find((x) => pareceSitio && dominioDe(x.u) === dominioDe(t));
  let fila;
  if (m) fila = { dominio: dominioDe(m.u).replace(/^(feeds?|rss)\./, ""), nombre: m.n, feed: m.u };
  else {
    const dominio = pareceSitio ? dominioDe(t) : await sitioDe(t);
    if (!dominio || NO_SON.test(dominio)) return { error: "no-encontrado" };
    const f = await feedDe(dominio);
    if (pareceSitio && !f.vivo && !f.feed) return { error: "no-encontrado" };   // la dirección no existe (si vino del buscador, sí existe: se busca dentro de él)
    fila = { dominio, nombre: (pareceSitio ? f.nombre : t) || f.nombre || dominio, feed: f.feed };
  }
  if (ya.some((x) => x.dominio === fila.dominio)) return { ok: true, medio: fila, repetido: true };
  await db.prepare("INSERT OR IGNORE INTO medios_propios (quien, dominio, nombre, feed, creado) VALUES (?, ?, ?, ?, ?)").bind(quien, fila.dominio, fila.nombre.slice(0, 60), fila.feed, Date.now()).run();
  return { ok: true, medio: fila };
}

export const quitarMedio = (env, quien, dominio) => env.DB.prepare("DELETE FROM medios_propios WHERE quien = ? AND dominio = ?").bind(quien, String(dominio || "").slice(0, 120)).run();

// RLR · los 30 de la bienvenida: con su logotipo, para ponerles palomita. Todos son medios que la casa ya revisa;
// el dominio es el que firma sus noticias. (sin feed, se busca dentro de su sitio)
export const TOP30 = [
  ["eluniversal.com.mx", "El Universal", "https://www.eluniversal.com.mx/arc/outboundfeeds/rss/?outputType=xml"],
  ["elsiglodetorreon.com.mx", "El Siglo de Torreón", "https://www.elsiglodetorreon.com.mx/index.xml"],
  ["elpais.com", "El País", "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/mexico/portada"],
  ["elfinanciero.com.mx", "El Financiero", "https://www.elfinanciero.com.mx/arc/outboundfeeds/rss/?outputType=xml"],
  ["eleconomista.com.mx", "El Economista", "https://www.eleconomista.com.mx/rss/ultimas-noticias"],
  ["bbc.com", "BBC Mundo", "https://feeds.bbci.co.uk/mundo/rss.xml"],
  ["nytimes.com", "The New York Times", "https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml"],
  ["expansion.mx", "Expansión", "https://expansion.mx/rss"],
  ["infobae.com", "Infobae", "https://www.infobae.com/arc/outboundfeeds/rss/category/mexico/?outputType=xml"],
  ["jornada.com.mx", "La Jornada", "https://www.jornada.com.mx/rss/edicion.xml"],
  ["xataka.com", "Xataka", "https://www.xataka.com/feedburner.xml"],
  ["nationalgeographic.com.es", "National Geographic", "https://www.nationalgeographic.com.es/feeds/rss.xml"],
  ["heraldodemexico.com.mx", "El Heraldo de México", "https://heraldodemexico.com.mx/rss/feed.html?r=4"],
  ["vanguardia.com.mx", "Vanguardia", ""],
  ["informador.mx", "El Informador", "https://www.informador.mx/rss/ultimas-noticias.xml"],
  ["razon.com.mx", "La Razón", "https://www.razon.com.mx/arc/outboundfeeds/rss/?outputType=xml"],
  ["dw.com", "DW Español", "https://rss.dw.com/rdf/rss-sp-all"],
  ["france24.com", "France 24", "https://www.france24.com/es/rss"],
  ["wired.com", "WIRED", "https://es.wired.com/feed/rss"],
  ["criptonoticias.com", "CriptoNoticias", "https://www.criptonoticias.com/feed/"],
  ["techcrunch.com", "TechCrunch", "https://techcrunch.com/feed/"],
  ["theverge.com", "The Verge", "https://www.theverge.com/rss/index.xml"],
  ["nature.com", "Nature", "https://www.nature.com/nature.rss"],
  ["espinof.com", "Espinof", "https://www.espinof.com/feedburner.xml"],
  ["motorpasion.com", "Motorpasión", "https://www.motorpasion.com/feedburner.xml"],
  ["aljazeera.com", "Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml"],
  ["cbsnews.com", "CBS News", "https://www.cbsnews.com/latest/rss/world"],
  ["abcnews.com", "ABC News", "https://abcnews.go.com/abcnews/internationalheadlines"],
  ["npr.org", "NPR", "https://feeds.npr.org/1001/rss.xml"],
  ["lemonde.fr", "Le Monde", "https://www.lemonde.fr/en/international/rss_full.xml"],
].map(([dominio, nombre, feed]) => ({ dominio, nombre, feed }));
const DE_TOP = new Set(TOP30.map((m) => m.dominio));

// Las palomitas, todas de una vez: se ponen las marcadas y se quitan las desmarcadas. Lo que agregó a mano no se toca
export async function elegirMedios(env, quien, dominios) {
  if (!Array.isArray(dominios)) return;   // sin lista no se toca nada (una lista vacía sí quita todas las palomitas)
  const van = new Set((Array.isArray(dominios) ? dominios : []).map(String).filter((d) => DE_TOP.has(d))), db = env.DB, ahora = Date.now();
  await db.batch(TOP30.map((m, i) => (van.has(m.dominio)
    ? db.prepare("INSERT OR IGNORE INTO medios_propios (quien, dominio, nombre, feed, creado) VALUES (?, ?, ?, ?, ?)").bind(quien, m.dominio, m.nombre, m.feed, ahora + i)
    : db.prepare("DELETE FROM medios_propios WHERE quien = ? AND dominio = ?").bind(quien, m.dominio))));
}

// ¿Esta noticia viene de uno de sus medios?
export const esDeSusMedios = (dominios, d) => !!d && dominios.some((x) => d === x || d.endsWith("." + x));
