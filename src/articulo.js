// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// De la página de una noticia saca la foto, la descripción y el texto que se le da al editor.
import { entidades, limpio } from "./rss.js";

function meta(html, nombres) {
  for (const n of nombres) {
    const a = html.match(new RegExp("<meta\\b[^>]*?(?:property|name)\\s*=\\s*[\"']" + n + "[\"'][^>]*?content\\s*=\\s*[\"']([^\"']+)[\"']", "i"))
      || html.match(new RegExp("<meta\\b[^>]*?content\\s*=\\s*[\"']([^\"']+)[\"'][^>]*?(?:property|name)\\s*=\\s*[\"']" + n + "[\"']", "i"));
    if (a && a[1].trim()) return entidades(a[1].trim());
  }
  return "";
}

export function absoluta(u, base) {
  try { const x = new URL(u, base); return /^https?:$/.test(x.protocol) ? x.toString() : ""; } catch { return ""; }
}

// RLR · la foto de portada que el propio medio eligió para su nota
export function fotoDe(html, base) {
  const cabeza = html.slice(0, 400_000);
  const u = meta(cabeza, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]);
  if (!u || /\b(logo|favicon|default|placeholder|sprite)\b/i.test(u.split("?")[0].split("/").pop() || "")) return "";
  return absoluta(u, base);
}

// La foto que el medio declara como la de la nota en sus datos (cuando no la puso en las etiquetas de compartir)
export function fotoDeclarada(html, base) {
  const m = html.match(/"(?:thumbnailUrl|primaryImageOfPage)"\s*:\s*(?:\{[^{}]*?"url"\s*:\s*)?"(https?:[^"]+)"/);
  return m ? absoluta(m[1].replace(/\\\//g, "/"), base) : "";
}

// RLR · las fotos que el medio puso dentro de la nota, en el orden en que aparecen.
// Con cuidado: más vale ninguna que una ajena (anuncios, logos, caras de autores, miniaturas de otras notas).
const NO_CLASE = /(^|[^a-z])(logo|icon|avatar|author|autor|byline|sprite|banner|promo|callout|card|thumb|thumbnail|related|relacionad[ao]s?|newsletter|emoji|gravatar|pixel|badge|placeholder|spinner|loader|ad|ads|advert|publicidad|sponsor|patrocinad[ao]|widget|profile|perfil|firma|teaser|recirc|outbrain|taboola)s?([^a-z]|$)/i;
const NO_ARCHIVO = /(^|[^a-z])(logo|icon|avatar|sprite|placeholder|spinner|pixel|blank|spacer|gravatar|emoji|favicon|default)s?([^a-z]|$)/i;
const attr = (t, n) => { const m = t.match(new RegExp("\\s" + n + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i")); return m ? entidades(m[1] ?? m[2] ?? m[3] ?? "").trim() : ""; };
// De un srcset, la más chica que ya se ve bien (1200 o más); si ninguna llega, la más grande
function deSrcset(v) {
  const c = v.split(/,\s+/).map((x) => { const p = x.trim().split(/\s+/); return { u: p[0], w: /w$/.test(p[1] || "") ? parseInt(p[1], 10) : /x$/.test(p[1] || "") ? parseFloat(p[1]) * 800 : 0 }; }).filter((x) => x.u && !/^data:/i.test(x.u));
  if (!c.length) return null;
  const bien = c.filter((x) => x.w >= 1200).sort((a, b) => a.w - b.w)[0];
  return bien || c.sort((a, b) => b.w - a.w)[0];
}
// Todas las imágenes de una página que es de la propia empresa (portada de sus videos y fondos incluidos). Quien llama revisa cuáles valen la pena
export function imagenesDe(html, base) {
  const h = String(html || "").replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " "), out = new Set();
  const pon = (x) => { const u = x && !/^data:/i.test(x) && absoluta(x, base), a = u && (u.split("?")[0].split("/").pop() || ""); if (u && !/\.(svg|gif|ico|mp4|webm|css|js)$/i.test(a) && !NO_ARCHIVO.test(a)) out.add(u); };
  for (const m of h.matchAll(/<(?:img|source|video)\b[^>]*>|url\((?:&quot;|["'])?(https?:[^"')&]+|\/[^"')&]+)/gi)) {
    if (m[1]) { if (/\.(jpe?g|png|webp|avif)/i.test(m[1])) pon(m[1]); continue; }
    const t = m[0], w = parseInt(attr(t, "width"), 10) || 0, al = parseInt(attr(t, "height"), 10) || 0; if ((w && w < 400) || (al && al < 220)) continue;
    const set = deSrcset(attr(t, "data-srcset") || attr(t, "srcset") || "");
    pon(attr(t, "poster") || (set && set.u) || attr(t, "data-src") || (/^<img/i.test(t) ? attr(t, "src") : ""));
  }
  return [...out];
}

export function fotosDe(html, base) {
  let h = html.replace(/<(script|style|svg|nav|header|footer|aside|form|iframe|button|template)\b[\s\S]*?<\/\1>/gi, " ");
  // Dónde está la nota: su <article> (el más largo, con párrafos), luego <main>, luego lo que sigue al titular
  let zona = "", firme = false;
  for (const m of h.matchAll(/<article\b[\s\S]*?<\/article>/gi)) if (m[0].length > zona.length && m[0].length > 1500 && (m[0].match(/<p\b/gi) || []).length >= 2) { zona = m[0]; firme = true; }
  if (!zona) { const m = h.match(/<main\b[\s\S]*<\/main>/i); if (m) zona = m[0]; }
  if (!zona) { const k = h.search(/<h1\b/i); if (k >= 0) zona = h.slice(k); }
  if (!zona) return [];
  // Hasta dónde llega el texto: lo que viene después del último párrafo largo suelen ser «otras notas»
  let fin = -1;
  for (const m of zona.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) if (m[1].replace(/<[^>]+>/g, "").trim().length >= 100) fin = m.index;
  const out = [];
  for (const m of zona.matchAll(/<img\b[^>]*>/gi)) {
    if (out.length >= 12 || m.index > fin) break;
    const t = m[0];
    const clase = attr(t, "class") + " " + attr(t, "id") + " " + attr(t, "data-test") + " " + attr(t, "itemprop");
    if (NO_CLASE.test(clase)) continue;
    const w = parseInt(attr(t, "width"), 10) || 0, al = parseInt(attr(t, "height"), 10) || 0;
    if ((w && w < 400) || (al && al < 220)) continue;
    const set = deSrcset(attr(t, "data-srcset") || attr(t, "srcset") || "");
    const crudo = (set && set.u) || attr(t, "data-src") || attr(t, "data-lazy-src") || attr(t, "data-original") || attr(t, "src");
    if (!crudo || /^data:/i.test(crudo)) continue;
    const u = absoluta(crudo, base); if (!u) continue;
    const archivo = u.split("?")[0].split("/").pop() || "";
    if (/\.(svg|gif|ico)$/i.test(archivo) || NO_ARCHIVO.test(archivo) || /doubleclick|googlesyndication|adservice|scorecardresearch|gravatar\.com/i.test(u)) continue;
    // Dentro de una liga a otra página = miniatura de otra nota. (Una liga a la propia foto en grande sí vale.)
    const corte = zona.slice(Math.max(0, m.index - 6000), m.index);
    const ultima = (re) => { let k = -1; for (const x of corte.matchAll(re)) k = x.index; return k; };
    const abreA = ultima(/<a[\s>]/gi), cierraA = corte.lastIndexOf("</a>");
    if (abreA > cierraA) { const href = attr(corte.slice(abreA, corte.indexOf(">", abreA) + 1 || undefined), "href"); if (!/\.(jpe?g|png|webp|avif)(\?|#|$)/i.test(href)) continue; }
    const dentro = (e) => ultima(new RegExp("<" + e + "[\\s>]", "gi")) > corte.lastIndexOf("</" + e + ">");
    // Fuera de un <article> claro solo se aceptan las que el medio marcó como foto de la nota
    if (!firme && !dentro("figure") && !dentro("picture") && !dentro("p") && !/\bwp-image-\d+\b/.test(clase)) continue;
    out.push({ u, w: (set && set.w) || w, alt: attr(t, "alt") || "" });
  }
  return out;
}

export function descripcionDe(html) {
  return limpio(meta(html.slice(0, 400_000), ["og:description", "description", "twitter:description"]), 420);
}

// El cuerpo de la nota: primero lo que el medio declara, luego los párrafos del artículo
export function textoDe(html) {
  const ld = html.match(/"articleBody"\s*:\s*"((?:[^"\\]|\\.){400,})"/);
  if (ld) { try { const t = limpio(JSON.parse('"' + ld[1] + '"')); if (t.length > 400) return t.slice(0, 9000); } catch {} }
  let h = html.replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|figure|iframe|button)\b[\s\S]*?<\/\1>/gi, " ");
  const art = h.match(/<article\b[\s\S]*?<\/article>/i) || h.match(/<main\b[\s\S]*?<\/main>/i);
  if (art && art[0].length > 1500) h = art[0];
  const parrafos = [];
  let largo = 0;
  for (const m of h.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const t = limpio(m[1]);
    if (t.length < 70 || /cookies|suscr[ií]b|newsletter|all rights reserved|derechos reservados|sign up|inicia sesi[oó]n|pol[ií]tica de privacidad/i.test(t)) continue;
    parrafos.push(t); largo += t.length;
    if (largo > 9000) break;
  }
  return parrafos.join("\n");
}
