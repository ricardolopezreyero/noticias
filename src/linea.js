// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La línea del tiempo: noticias, papers y unicornios, uno tras otro, desde el más viejo hasta hoy.
// /linea-del-tiempo (la página: publico/linea-del-tiempo.html) pide primero el mapa (cuántas fichas hay en cada año, mes y día) y después
// solo los tramos que se están viendo. Cada tramo trae lo que más pesó de ese año, mes o día, sin repetir la misma historia.
// /linea-del-tiempo/<año> es la misma historia en una lista, para leerla o para los buscadores.
// ─────────────────────────────────────────────────────────────────────────────
import { clavesDe, parecidas } from "./puntaje.js";
import { pagina, ligaNoticia, nombreMedio, esc, visibleHasta } from "./sitios.js";
const VISIBLES = "estado = 'listo'";

const _RLR = "Ricardo López Reyero", BASE = "https://noticias.capitaltorreon.com";
// Cuántas fichas caben, por año, por mes y por día: [noticias, papers, unicornios]
export const TOPES = { a: [36, 12, 14], m: [30, 10, 12], d: [40, 12, 10] };
const LARGO = { a: 4, m: 7, d: 10 }, CALIDAD = 5;
const DIA_MX = (c) => `date(${c} / 1000, 'unixepoch', '-6 hours')`;
const filas = (q) => q.all().then((r) => r.results);
const json = (o, seg) => new Response(JSON.stringify(o), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${seg}` } });
const hoy = () => new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10);

async function guardado(url, clave, seg, ctx, hacer) {
  const k = new Request(url.origin + "/__linea/" + clave), ya = await caches.default.match(k); if (ya) return ya;
  const r = json(await hacer(), seg); ctx.waitUntil(caches.default.put(k, r.clone())); return r;
}

// Los días que tienen algo y cuánto: { "2024-09-14": [noticias, papers, unicornios] }
async function mapa(env) {
  const db = env.DB, [n, p, u] = await Promise.all([
    filas(db.prepare(`SELECT ${DIA_MX("publicado")} AS d, COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL AND calidad >= ${CALIDAD} AND publicado < ? GROUP BY 1`).bind(Date.now() + 36e5)),
    filas(db.prepare(`SELECT fecha AS d, COUNT(*) AS n FROM papers WHERE ${VISIBLES} AND dia <= ? AND length(fecha) = 10 AND fecha <= ? GROUP BY 1`).bind(visibleHasta(), hoy())),
    filas(db.prepare("SELECT fecha AS d, COUNT(*) AS n FROM unicornios WHERE estado = 'listo' AND fecha IS NOT NULL AND fecha <= ? GROUP BY 1").bind(hoy()))]);
  const por = {}; [n, p, u].forEach((l, i) => l.forEach((x) => { if (!/^\d{4}/.test(x.d || "")) return; const d = (x.d + "-01-01").slice(0, 10); (por[d] ||= [0, 0, 0])[i] += x.n; }));
  return { dias: Object.entries(por).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([d, c]) => [d, ...c]), topes: TOPES };
}

// Lo que más pesó, sin repetir la misma historia y sin que un solo mes se lleve todo el año
function escoger(l, n, porTrozo) {
  const van = [], ks = [], cta = {};
  for (const x of l) {
    if (van.length >= n) break; const k = clavesDe(x.titulo), t = porTrozo ? x.d.slice(0, porTrozo) : "";
    if (porTrozo && (cta[t] || 0) >= Math.ceil(n / 12) + 1) continue;
    if (ks.some((y) => parecidas(k, y))) continue;
    ks.push(k); van.push(x); cta[t] = (cta[t] || 0) + 1;
  }
  return van;
}

export async function tramo(env, nivel, p) {
  const db = env.DB, [tn, tp, tu] = TOPES[nivel], de = (p + "-01-01").slice(0, 10), fin = nivel === "a" ? `${+p + 1}-01-01` : nivel === "m" ? new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7), 1)).toISOString().slice(0, 10) : new Date(Date.parse(p) + 864e5).toISOString().slice(0, 10);
  const t0 = Date.parse(de + "T06:00:00Z"), t1 = Math.min(Date.parse(fin + "T06:00:00Z"), Date.now() + 36e5), hasta = fin > hoy() ? new Date(Date.parse(hoy()) + 864e5).toISOString().slice(0, 10) : fin;
  const N = `SELECT a.id, a.titulo, a.titulo_orig, a.fuente, a.dominio, a.tema, a.calidad, a.publicado, a.foto_c AS fc, (a.imagen IS NOT NULL AND a.imagen <> '') AS foto, ${DIA_MX("a.publicado")} AS d FROM articulos a WHERE a.titulo IS NOT NULL AND a.calidad >= ${CALIDAD} AND a.publicado >= ?`;
  // Un año se arma con lo mejor de cada mes: así ninguno se queda sin contar
  const cortes = nivel === "a" ? Array.from({ length: 12 }, (_, i) => [Date.UTC(+p, i, 1, 6), Date.UTC(+p, i + 1, 1, 6)]).filter(([a]) => a < Date.now()) : [[t0, t1]];
  const porDia = `SELECT id, titulo, titulo_orig, fuente, dominio, tema, calidad, publicado, fc, foto, d, r FROM (SELECT x.*, ROW_NUMBER() OVER (PARTITION BY d ORDER BY calidad DESC, foto DESC, id) AS r FROM (${N} AND a.publicado < ?) x) WHERE r <= 6`;
  const [ns, ps, us] = await Promise.all([
    nivel === "m" ? filas(db.prepare(porDia).bind(t0, t1)) : db.batch(cortes.map(([a, b]) => db.prepare(N + " AND a.publicado < ? ORDER BY a.calidad DESC, foto DESC, a.importante IS NOT NULL DESC, a.id LIMIT ?").bind(a, Math.min(b, t1), nivel === "a" ? 12 : tn * 4))).then((r) => r.flatMap((x) => x.results)),
    filas(db.prepare(`SELECT id, titulo, titulo_orig, revista AS fuente, area AS tema, fecha AS d, (imagen IS NOT NULL) AS foto FROM papers WHERE ${VISIBLES} AND dia <= ? AND length(fecha) = 10 AND fecha >= ? AND fecha < ? ORDER BY imagen IS NOT NULL DESC, COALESCE(puntos, 0) DESC LIMIT ?`).bind(visibleHasta(), de, hasta, tp)),
    filas(db.prepare("SELECT id, empresa, frase, sector, pais, usd, fecha AS d, fotos FROM unicornios WHERE estado = 'listo' AND substr(fecha || '-01-01', 1, 10) >= ? AND substr(fecha || '-01-01', 1, 10) < ? ORDER BY COALESCE(usd, 0) DESC LIMIT ?").bind(de, hasta, tu))]);
  // En un mes, primero una de cada día y luego las mejores que queden
  ns.sort((a, b) => (nivel === "m" ? (b.r === 1) - (a.r === 1) : 0) || b.calidad - a.calidad || b.foto - a.foto || (a.id < b.id ? -1 : 1));
  const f0 = (s) => { try { return JSON.parse(s || "[]")[0]; } catch { return null; } };
  const out = [
    ...escoger(ns, tn, nivel === "a" ? 7 : 0).map((x) => ({ k: "n", d: x.d, h: x.publicado, t: x.titulo, f: nombreMedio(x.fuente, x.dominio), m: x.tema, i: x.foto ? "/foto/" + x.id : "", c: x.fc || "", u: ligaNoticia(x) })),
    ...ps.map((x) => ({ k: "p", d: x.d, h: Date.parse(x.d + "T18:00:00Z"), t: x.titulo || x.titulo_orig, f: x.fuente || "", m: x.tema || "", i: x.foto ? "/papers/img/" + x.id : "", c: "", u: "/papers/" + x.id })),
    ...us.map((x) => { const f = f0(x.fotos), d = (x.d + "-01-01").slice(0, 10); return { k: "u", d, h: Date.parse(d + "T18:00:00Z"), t: `${x.empresa} se vuelve unicornio`, r: x.frase || "", f: [x.sector, x.pais].filter(Boolean).join(" · "), $: Math.round((x.usd || 0) / 1e6), i: f ? `/unicornios/img/${x.id}-${f.k || 0}.jpg?v=${f.v || 1}` : "", c: f?.c || "", u: "/unicornios/" + x.id }; }),
  ];
  return out.sort((a, b) => a.h - b.h || (a.k < b.k ? -1 : 1)).map(({ h, ...x }) => x);
}

// /api/linea/mapa · /api/linea/<a|m|d>/<periodo>
export async function apiLinea(env, ctx, url) {
  const m = url.pathname.match(/^\/api\/linea\/(mapa|([amd])\/(\d{4}(?:-\d{2}){0,2}))$/); if (!m || (m[2] && m[3].length !== LARGO[m[2]]) || (m[3] && Number.isNaN(Date.parse((m[3] + "-01-01").slice(0, 10))))) return json({ error: "no existe" }, 60);
  if (m[1] === "mapa") return guardado(url, "mapa?v=4", 1200, ctx, () => mapa(env));
  const reciente = hoy().startsWith(m[3]) || (Date.now() - Date.parse((m[3] + "-01-01").slice(0, 10))) < 3 * 864e5;
  return guardado(url, `${m[2]}/${m[3]}?v=4`, reciente ? 600 : 21600, ctx, async () => ({ l: await tramo(env, m[2], m[3]) }));
}

// ── La misma historia en una lista: /linea-del-tiempo/lista y /linea-del-tiempo/<año> ──
const NOMBRE = { n: "Noticia", p: "Paper", u: "Unicornio" }, MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
export async function sitioLinea(env, ctx, url, claro) {
  const m = url.pathname.match(/^\/linea-del-tiempo\/(lista|\d{4})\/?$/); if (!m) return null;
  const dias = (await apiLinea(env, ctx, new URL(url.origin + "/api/linea/mapa")).then((r) => r.json())).dias, cta = {}; for (const [d, n, p, u] of dias) { const c = (cta[d.slice(0, 4)] ||= [0, 0, 0]); c[0] += n; c[1] += p; c[2] += u; }
  const anios = Object.keys(cta).sort().reverse(), cifra = (n) => n.toLocaleString("es-MX"); let cuerpo, titulo, descripcion, canonica;
  const nav = (este) => `<nav class="s-chips" aria-label="Años">${anios.map((a) => `<a class="s-chip${a === este ? " on" : ""}" href="/linea-del-tiempo/${a}"${a === este ? ' aria-current="page"' : ""}>${a}</a>`).join("")}</nav>`;
  if (m[1] === "lista") {
    titulo = "Línea del tiempo, año por año"; canonica = BASE + "/linea-del-tiempo/lista"; descripcion = "Lo más relevante que ha pasado en el mundo, año por año: noticias, estudios científicos y empresas que se volvieron unicornio.";
    cuerpo = `<h1>${titulo}</h1><p class="s-entrada">${descripcion}</p><p><a class="boton principal" href="/linea-del-tiempo">Verla como línea</a></p><ul class="s-lista-anios">${anios.map((a) => `<li><a href="/linea-del-tiempo/${a}"><b>${a}</b> · ${[[cta[a][0], "noticias"], [cta[a][1], "papers"], [cta[a][2], "unicornios"]].filter(([n]) => n).map(([n, x]) => cifra(n) + " " + x).join(" · ")}</a></li>`).join("")}</ul>`;
  } else {
    const a = m[1]; if (!cta[a]) return null;
    const l = (await apiLinea(env, ctx, new URL(`${url.origin}/api/linea/a/${a}`)).then((r) => r.json())).l || []; titulo = `${a}: lo que pasó en el año`; canonica = `${BASE}/linea-del-tiempo/${a}`; descripcion = `Lo más relevante de ${a}, mes por mes: noticias del mundo, estudios científicos y empresas que se volvieron unicornio.`;
    const meses = [...new Set(l.map((x) => x.d.slice(0, 7)))];
    cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/linea-del-tiempo">Línea del tiempo</a><i>›</i><a href="/linea-del-tiempo/lista">Años</a><i>›</i><span>${a}</span></nav><h1>${esc(titulo)}</h1><p class="s-entrada">${esc(descripcion)}</p><p><a class="boton principal" href="/linea-del-tiempo#${a}-01-01">Verlo en la línea del tiempo</a></p>${meses.map((k) => `<section class="s-bloque"><h2 class="s-h2">${MES[+k.slice(5) - 1][0].toUpperCase() + MES[+k.slice(5) - 1].slice(1)} de ${a}</h2><ul>${l.filter((x) => x.d.startsWith(k)).map((x) => `<li><a href="${esc(x.u)}">${esc(x.t)}</a> <small>${NOMBRE[x.k]}${x.f ? " · " + esc(x.f) : ""} · ${+x.d.slice(8)} de ${MES[+x.d.slice(5, 7) - 1]}</small></li>`).join("")}</ul></section>`).join("")}${nav(a)}`;
  }
  return new Response(pagina({ titulo: titulo + " · Noticias", descripcion, canonica, claro, cuerpo, migas: [["Línea del tiempo", BASE + "/linea-del-tiempo"]] }), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=1800" } });
}
// Los años que tienen con qué llenar su página (para el mapa del sitio)
export const aniosLinea = (env) => mapa(env).then((m) => { const c = {}; for (const [d, n, p, u] of m.dias) c[d.slice(0, 4)] = (c[d.slice(0, 4)] || 0) + n + p + u; return Object.keys(c).filter((a) => c[a] >= 12).sort().reverse(); }).catch(() => []);
