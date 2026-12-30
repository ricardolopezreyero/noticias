// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Dos piezas para compartir:
//   /og/estudio/<paper>/<autor>.png   la lámina de un estudio con el nombre de quien lo firma (solo autores que de verdad lo firman)
//   /sello/<dominio>.svg              el sello para los medios que citamos, con sus noticias contadas al día
// ─────────────────────────────────────────────────────────────────────────────
import { svgEstudio, servirTarjeta } from "./tarjeta.js";
import { cifra, esc } from "./sitios.js";

const _RLR = "Ricardo López Reyero";

export async function laminaEstudio(req, env, ctx, url) {
  const m = decodeURIComponent(url.pathname).match(/^\/og\/estudio\/([a-z0-9-]{3,120})\/([\p{L}\p{N}-]{2,90})\.png$/u); if (!m) return null;
  const p = await env.DB.prepare("SELECT p.titulo, p.titulo_orig, p.revista, a.nombre, (SELECT COUNT(*) FROM papers_autores x WHERE x.paper = p.id) AS n, p.n_autores FROM papers p JOIN papers_autores a ON a.paper = p.id AND a.slug = ? WHERE p.id = ? AND p.estado = 'listo'").bind(m[2], m[1]).first();
  if (!p) return null;
  const otros = Math.max(p.n_autores || 0, p.n || 1) - 1;
  return servirTarjeta(env, ctx, req, `e/${m[1]}-${m[2]}`, async () => svgEstudio({ titulo: p.titulo || p.titulo_orig, nombre: p.nombre, revista: p.revista, mas: otros > 0 ? `y ${cifra(otros)} ${otros === 1 ? "autor más" : "autores más"}` : "" }));
}

// La lámina de una carta (src/cartas.js): con su nombre y su motivo. «imagen» es una lámina que ya existe (/og/…) o lo que dice la suya
export async function laminaCarta(req, env, ctx, c, otra) {
  if (c.imagen?.startsWith("/og/")) { const u = new URL(c.imagen, req.url); return u.pathname.startsWith("/og/estudio/") ? laminaEstudio(req, env, ctx, u) : otra(u); }
  const d = JSON.parse(c.imagen || "null"); return d && servirTarjeta(env, ctx, req, `c/${c.id}`, async () => svgEstudio({ titulo: d.t, nombre: d.n, mas: d.m || "", etiqueta: d.e || "", pie: d.p || "" }));
}

export async function sello(env, url) {
  const [, de = "", crudo = ""] = url.pathname.match(/^\/sello\/(?:(reportero|autor)\/)?([^/]{2,300})\.svg$/) || []; let d; try { d = decodeURIComponent(crudo); } catch { return null; }
  const leer = () => env.DB.prepare(de === "reportero" ? "SELECT r.nombre, (SELECT COUNT(*) FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = r.id AND a.titulo IS NOT NULL) AS total FROM reporteros r WHERE r.id = ?" : de ? "SELECT MIN(a.nombre) AS nombre, COUNT(*) AS total FROM papers_autores a JOIN papers p ON p.id = a.paper WHERE a.slug = ? AND p.estado IN ('explicado','ilustrado','listo') HAVING COUNT(*) > 0" : "SELECT nombre, total FROM medios WHERE dominio = ? AND total >= 3").bind(d).first(), m = await leer().catch(() => new Promise((ok) => setTimeout(ok, 400)).then(leer)); if (!m) return null;
  const T = `font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif"`, n = de === "autor" ? `${cifra(m.total)} ${m.total === 1 ? "estudio explicado" : "estudios explicados"}` : `${cifra(m.total)} ${m.total === 1 ? "noticia citada" : "noticias citadas"}`;
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" width="248" height="60" viewBox="0 0 248 60" role="img" aria-label="${esc(m.nombre)}: ${n} en Noticias CapitalTorreon"><rect x=".5" y=".5" width="247" height="59" rx="13.5" fill="#111318" stroke="#2b2f39"/><g transform="translate(12 12) scale(.5625)"><rect x="8" y="8" width="48" height="27" rx="7" fill="#f7931a"/><rect x="8" y="41" width="48" height="6" rx="3" fill="#f2f3f5"/><rect x="8" y="51" width="30" height="6" rx="3" fill="#5b6170"/></g><text x="58" y="27" ${T} font-size="15" font-weight="700" fill="#f2f3f5">${n}</text><text x="58" y="45" ${T} font-size="12" fill="#b3b8c4">Noticias CapitalTorreon</text></svg>`,
    { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=43200", "access-control-allow-origin": "*", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'" } });
}
