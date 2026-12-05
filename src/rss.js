// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Lee RSS y Atom sin dependencias y entrega fichas parejas: { url, titulo, desc, imagen, fuente, publicado }.

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", iexcl: "¡", iquest: "¿", laquo: "«", raquo: "»", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", uuml: "ü", Uuml: "Ü", euro: "€", copy: "©", reg: "®", deg: "°" };

export function entidades(s) {
  if (!s) return "";
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, c) => {
    if (c[0] === "#") { const n = c[1] === "x" || c[1] === "X" ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10); try { return n > 0 ? String.fromCodePoint(n) : ""; } catch { return ""; } }
    return ENT[c] ?? m;
  });
}

const sinCdata = (s) => (s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");

// RLR · texto limpio: sin etiquetas, sin entidades, sin espacios de más
export function limpio(s, tope = 0) {
  let t = sinCdata(s);
  t = entidades(t).replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");
  t = entidades(t).replace(/\s+/g, " ").trim();
  if (tope && t.length > tope) t = t.slice(0, tope - 1).replace(/\s+\S*$/, "") + "…";
  return t;
}

function etiqueta(bloque, nombre) {
  const m = bloque.match(new RegExp("<" + nombre + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + nombre + ">", "i"));
  return m ? m[1] : "";
}
function atributo(bloque, nombre, attr) {
  const m = bloque.match(new RegExp("<" + nombre + "\\b[^>]*?\\b" + attr + "\\s*=\\s*[\"']([^\"']+)[\"']", "i"));
  return m ? entidades(m[1]) : "";
}

function imagenDe(b) {
  // media:content / media:thumbnail / enclosure de imagen / primera <img> del contenido
  const medios = [...b.matchAll(/<media:(?:content|thumbnail)\b([^>]*)>/gi)].map((m) => m[1]);
  let mejor = "", ancho = -1;
  for (const a of medios) {
    const u = (a.match(/\burl\s*=\s*["']([^"']+)["']/i) || [])[1]; if (!u) continue;
    const tipo = (a.match(/\b(?:type|medium)\s*=\s*["']([^"']+)["']/i) || [])[1] || "";
    if (/video|audio/i.test(tipo)) continue;
    const w = parseInt((a.match(/\bwidth\s*=\s*["'](\d+)/i) || [])[1] || "0", 10);
    if (w > ancho) { ancho = w; mejor = entidades(u); }
  }
  if (mejor) return mejor;
  const enc = b.match(/<enclosure\b[^>]*>/i);
  if (enc && /type\s*=\s*["']image/i.test(enc[0])) { const u = (enc[0].match(/\burl\s*=\s*["']([^"']+)["']/i) || [])[1]; if (u) return entidades(u); }
  const bing = etiqueta(b, "News:Image"); if (bing) return entidades(sinCdata(bing)).trim();
  const cuerpo = entidades(sinCdata(etiqueta(b, "content:encoded") || etiqueta(b, "description") || etiqueta(b, "content") || etiqueta(b, "summary")));
  for (const m of cuerpo.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
    const u = m[1]; if (/\b(width|height)\s*=\s*["']?1["']?\b/i.test(m[0]) || /pixel|feedburner|doubleclick|stats\.|gravatar|emoji|\.gif(\?|$)/i.test(u)) continue;
    return entidades(u);
  }
  return "";
}

export function urlLimpia(u) {
  try {
    let x = new URL(u.trim());
    if (/(^|\.)bing\.com$/i.test(x.hostname) && x.searchParams.get("url")) x = new URL(x.searchParams.get("url"));
    if (!/^https?:$/.test(x.protocol)) return "";
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ocid|cmpid|ref$|ref_|at_|ns_|xtor|mc_|smid|partner|cid$|ICID|traffic_source)/i.test(k)) x.searchParams.delete(k);
    x.hash = ""; x.protocol = "https:";
    return x.toString();
  } catch { return ""; }
}

// RLR · una ficha por noticia, venga de RSS o de Atom
export function leerFeed(xml, fuente = {}) {
  const fichas = [];
  if (!xml || xml.length < 40) return fichas;
  const esAtom = /<feed\b[^>]*>/i.test(xml) && !/<rss\b/i.test(xml);
  const bloques = xml.match(esAtom ? /<entry\b[\s\S]*?<\/entry>/gi : /<item\b[\s\S]*?<\/item>/gi) || [];
  for (const b of bloques.slice(0, 60)) {
    let liga = "";
    if (esAtom) {
      const alt = b.match(/<link\b(?=[^>]*\brel\s*=\s*["']alternate["'])[^>]*\bhref\s*=\s*["']([^"']+)["']/i) || b.match(/<link\b[^>]*\bhref\s*=\s*["']([^"']+)["']/i);
      liga = alt ? entidades(alt[1]) : "";
    } else {
      liga = limpio(etiqueta(b, "link")) || (/isPermaLink\s*=\s*["']false/i.test(b) ? "" : limpio(etiqueta(b, "guid")));
    }
    const url = urlLimpia(liga); if (!url) continue;
    const titulo = limpio(etiqueta(b, "title"), 240); if (titulo.length < 12) continue;
    const desc = limpio(etiqueta(b, "description") || etiqueta(b, "summary") || etiqueta(b, "content:encoded") || etiqueta(b, "content"), 420);
    const fecha = limpio(etiqueta(b, "pubDate") || etiqueta(b, "published") || etiqueta(b, "updated") || etiqueta(b, "dc:date"));
    const t = fecha ? Date.parse(fecha) : NaN;
    let dominio = ""; try { dominio = new URL(url).hostname.replace(/^www\./, ""); } catch {}
    const origen = limpio(etiqueta(b, "News:Source") || etiqueta(b, "source")).replace(/\s+on MSN$/i, "");
    fichas.push({
      url, titulo, desc: desc === titulo ? "" : desc,
      imagen: imagenDe(b),
      fuente: (fuente.buscador ? origen : fuente.n) || origen || dominio,
      dominio, idioma: fuente.i || "", tema: fuente.t || "",
      publicado: Number.isFinite(t) ? Math.min(t, Date.now()) : 0,
    });
  }
  return fichas;
}

// Llave para reconocer la misma noticia publicada dos veces
export function claveTitulo(t) {
  return (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 70);
}

export async function idDe(url) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(url));
  return [...new Uint8Array(h)].slice(0, 9).map((b) => b.toString(16).padStart(2, "0")).join("");
}
