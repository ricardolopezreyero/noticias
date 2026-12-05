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
