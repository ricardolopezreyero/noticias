// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La línea del tiempo: noticias, papers y unicornios, uno tras otro, desde el más viejo hasta hoy.
// /linea-del-tiempo (la página: publico/linea-del-tiempo.html) pide primero el mapa (cuántas fichas hay en cada año, mes y día) y después
// solo los tramos que se están viendo. Cada tramo trae lo que más pesó de ese año, mes o día, sin repetir la misma historia.
// /linea-del-tiempo/<año> es la misma historia en una lista, para leerla o para los buscadores.
// ─────────────────────────────────────────────────────────────────────────────
import { clavesDe, parecidas } from "./puntaje.js";
import { ligaFicha, hayLibre } from "./fichas.js";
import { pagina, ligaNoticia, nombreMedio, esc, visibleHasta } from "./sitios.js";
const VISIBLES = "estado = 'listo'";

const _RLR = "Ricardo López Reyero", BASE = "https://noticias.capitaltorreon.com";
// Cuántas fichas caben, por año, por mes y por día: [noticias, papers, unicornios]. La página enseña esas noticias por cada renglón de fotos
export const TOPES = { a: [36, 12, 14], m: [30, 10, 12], d: [40, 12, 10] };
// Y cuántas noticias viajan de cada carita (buena, neutral, mala): así, con una sola prendida, la línea sigue llena
export const POR_TONO = { a: 72, m: 45, d: 40 };
export const TONOS = { buena: "b", neutra: "n", mala: "m" };
const TONO = "COALESCE(NULLIF(a.tono, ''), 'neutra')";
// Tener foto vale dos puntos de calidad: así las pocas que de verdad no tienen ninguna quedan al final
const PESO = "calidad + 2 * foto", peso = (x) => x.calidad + 2 * x.foto;
const LARGO = { a: 4, m: 7, d: 10 }, CALIDAD = 5;
const DIA_MX = (c) => `date(${c} / 1000, 'unixepoch', '-6 hours')`;
const filas = (q) => q.all().then((r) => r.results);
const json = (o, seg) => new Response(JSON.stringify(o), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${seg}` } });
const hoy = () => new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10);

async function guardado(url, clave, seg, ctx, hacer) {
  const k = new Request(url.origin + "/__linea/" + clave), ya = await caches.default.match(k); if (ya) return ya;
  // La base a veces está ocupada un instante: se intenta otra vez antes de dejar el hueco
  const r = json(await hacer().catch(async (e) => { console.warn("línea", clave, String(e?.message || e).slice(0, 160)); await new Promise((ok) => setTimeout(ok, 500)); return hacer(); }), seg); ctx.waitUntil(caches.default.put(k, r.clone())); return r;
}

// Los días que tienen algo y cuánto: ["2024-09-14", noticias, papers, unicornios, buenas, neutrales, malas]
async function mapa(env) {
  const db = env.DB, [n, p, u] = await Promise.all([
    filas(db.prepare(`SELECT ${DIA_MX("a.publicado")} AS d, COUNT(*) AS n, SUM(${TONO} = 'buena') AS b, SUM(${TONO} = 'mala') AS m FROM articulos a WHERE titulo IS NOT NULL AND calidad >= ${CALIDAD} AND publicado < ? GROUP BY 1`).bind(Date.now() + 36e5)),
    filas(db.prepare(`SELECT fecha AS d, COUNT(*) AS n FROM papers WHERE ${VISIBLES} AND dia <= ? AND length(fecha) = 10 AND fecha <= ? GROUP BY 1`).bind(visibleHasta(), hoy())),
    filas(db.prepare("SELECT fecha AS d, COUNT(*) AS n FROM unicornios WHERE estado = 'listo' AND fecha IS NOT NULL AND fecha <= ? GROUP BY 1").bind(hoy()))]);
  const por = {}; [n, p, u].forEach((l, i) => l.forEach((x) => { if (!/^\d{4}/.test(x.d || "")) return; const d = (x.d + "-01-01").slice(0, 10); const c = (por[d] ||= [0, 0, 0, 0, 0, 0]); c[i] += x.n; if (!i) { c[3] += x.b; c[4] += x.n - x.b - x.m; c[5] += x.m; } }));
  return { dias: Object.entries(por).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([d, c]) => [d, ...c]), topes: TOPES, porTono: POR_TONO };
}

// Lo que más pesó, sin repetir la misma historia, con lugar para cada carita y sin que un solo mes se lleve todo el año
export function escoger(l, n, porTrozo) {
  const van = [], ks = [], cta = {}, tope = porTrozo ? Math.ceil(n / 12) + 1 : n;
  for (const x of l) {
    const t = x.tono + (porTrozo ? x.d.slice(0, porTrozo) : ""); if ((cta[x.tono] || 0) >= n || (porTrozo && (cta[t] || 0) >= tope)) continue;
    const k = clavesDe(x.titulo); if (ks.some((y) => parecidas(k, y))) continue;
    ks.push(k); van.push(x); cta[x.tono] = (cta[x.tono] || 0) + 1; if (porTrozo) cta[t] = (cta[t] || 0) + 1;
  }
  return van;
}

export async function tramo(env, nivel, p) {
  const db = env.DB, [, tp, tu] = TOPES[nivel], tn = POR_TONO[nivel], de = (p + "-01-01").slice(0, 10), fin = nivel === "a" ? `${+p + 1}-01-01` : nivel === "m" ? new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7), 1)).toISOString().slice(0, 10) : new Date(Date.parse(p) + 864e5).toISOString().slice(0, 10);
  const t0 = Date.parse(de + "T06:00:00Z"), t1 = Math.min(Date.parse(fin + "T06:00:00Z"), Date.now() + 36e5), hasta = fin > hoy() ? new Date(Date.parse(hoy()) + 864e5).toISOString().slice(0, 10) : fin;
  const N = `SELECT a.id, a.titulo, a.titulo_orig, a.fuente, a.dominio, a.tema, a.calidad, a.publicado, a.foto_c AS fc, ${TONO} AS tono, a.foto_v AS fv, (a.imagen IS NOT NULL AND a.imagen <> '' OR ${hayLibre()}) AS foto, ${DIA_MX("a.publicado")} AS d FROM articulos a INDEXED BY articulos_por_asunto WHERE a.titulo IS NOT NULL AND a.calidad >= 4 AND a.publicado >= ?`;
  // Un año se arma con lo mejor de cada mes: así ninguno se queda sin contar
  const cortes = nivel === "a" ? Array.from({ length: 12 }, (_, i) => [Date.UTC(+p, i, 1, 6), Date.UTC(+p, i + 1, 1, 6)]).filter(([a]) => a < Date.now()) : [[t0, t1]];
  // Las mejores de cada carita: por día en un mes, por mes en un año
  // Desde diciembre de 2026 entran decenas de miles al mes: de esos meses solo se revisan las de más peso, para no leer la base entera
  const piso = (desde) => (nivel !== "d" && desde >= Date.UTC(2026, 11, 1) ? 7 : CALIDAD);
  const mejores = (cada, cuantas, desde) => `SELECT id, titulo, titulo_orig, fuente, dominio, tema, calidad, publicado, fc, fv, foto, tono, d, r FROM (SELECT x.*, ROW_NUMBER() OVER (PARTITION BY ${cada} ORDER BY ${PESO} DESC, id) AS r FROM (${N} AND a.publicado < ? AND a.calidad >= ${piso(desde)}) x) WHERE r <= ${cuantas}`;
  const [ns, ps, us] = await Promise.all([
    nivel === "m" ? filas(db.prepare(mejores("d, tono", 4, t0)).bind(t0, t1)) : db.batch(cortes.map(([a, b]) => db.prepare(mejores("tono", nivel === "a" ? 14 : tn * 2, a)).bind(a, Math.min(b, t1)))).then((r) => r.flatMap((x) => x.results)),
    // En un año, a lo más dos papers por mes: si no, los de estas semanas se quedan con todos los lugares
    filas(db.prepare(`SELECT id, titulo, titulo_orig, fuente, tema, d, foto FROM (SELECT id, titulo, titulo_orig, revista AS fuente, area AS tema, fecha AS d, (imagen IS NOT NULL) AS foto, COALESCE(puntos, 0) AS puntos, ROW_NUMBER() OVER (PARTITION BY substr(fecha, 1, 7) ORDER BY imagen IS NOT NULL DESC, COALESCE(puntos, 0) DESC, id) AS r FROM papers WHERE ${VISIBLES} AND dia <= ? AND length(fecha) = 10 AND fecha >= ? AND fecha < ?) WHERE r <= ${nivel === "a" ? 2 : 99} ORDER BY foto DESC, puntos DESC LIMIT ?`).bind(visibleHasta(), de, hasta, tp)),
    filas(db.prepare("SELECT id, empresa, frase, sector, pais, usd, fecha AS d, fotos FROM unicornios WHERE estado = 'listo' AND substr(fecha || '-01-01', 1, 10) >= ? AND substr(fecha || '-01-01', 1, 10) < ? ORDER BY COALESCE(usd, 0) DESC LIMIT ?").bind(de, hasta, tu))]);
  // En un mes, primero una de cada día y luego las mejores que queden
  ns.sort((a, b) => (nivel === "m" ? (b.r === 1) - (a.r === 1) : 0) || peso(b) - peso(a) || (a.id < b.id ? -1 : 1));
  const f0 = (s) => { try { return JSON.parse(s || "[]")[0]; } catch { return null; } };
  const out = [
    ...escoger(ns, tn, nivel === "a" ? 7 : 0).map((x, o) => ({ k: "n", o, e: TONOS[x.tono] || "n", d: x.d, h: x.publicado, t: x.titulo, f: nombreMedio(x.fuente, x.dominio), m: x.tema, i: x.foto ? ligaFicha(x.id, x.fv) : "", c: x.fc || "", u: ligaNoticia(x) })),
    ...ps.map((x) => ({ k: "p", d: x.d, h: Date.parse(x.d + "T18:00:00Z"), t: x.titulo || x.titulo_orig, f: x.fuente || "", m: x.tema || "", i: x.foto ? ligaFicha("p:" + x.id, 1) : "", c: "", u: "/papers/" + x.id })),
    ...us.map((x) => { const f = f0(x.fotos), d = (x.d + "-01-01").slice(0, 10); return { k: "u", d, h: Date.parse(d + "T18:00:00Z"), t: `${x.empresa} se vuelve unicornio`, r: x.frase || "", f: [x.sector, x.pais].filter(Boolean).join(" · "), $: Math.round((x.usd || 0) / 1e6), i: f ? ligaFicha("u:" + x.id, `${f.k || 0}-${f.v || 1}`) : "", c: f?.c || "", u: "/unicornios/" + x.id }; }),
  ];
  return out.sort((a, b) => a.h - b.h || (a.k < b.k ? -1 : 1)).map(({ h, ...x }) => x);
}

// /api/linea/mapa · /api/linea/<a|m|d>/<periodo>
export async function apiLinea(env, ctx, url) {
  const m = url.pathname.match(/^\/api\/linea\/(mapa|([amd])\/(\d{4}(?:-\d{2}){0,2}))$/); if (!m || (m[2] && m[3].length !== LARGO[m[2]]) || (m[3] && Number.isNaN(Date.parse((m[3] + "-01-01").slice(0, 10))))) return json({ error: "no existe" }, 60);
  if (m[1] === "mapa") return guardado(url, "mapa?v=5", 3600, ctx, () => mapa(env));
  const reciente = hoy().startsWith(m[3]) || (Date.now() - Date.parse((m[3] + "-01-01").slice(0, 10))) < 3 * 864e5;
  return guardado(url, `${m[2]}/${m[3]}?v=8`, reciente ? 600 : 21600, ctx, async () => ({ l: await tramo(env, m[2], m[3]) }));
}

// ── La misma historia para leerla de arriba abajo: /linea-del-tiempo/lista (este año) y /linea-del-tiempo/<año> ──
const NOMBRE = { n: "Noticia", p: "Paper", u: "Unicornio" }, MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
const cifra = (n) => n.toLocaleString("es-MX"), Mayus = (t) => t[0].toUpperCase() + t.slice(1);
const usd = (n) => (n >= 1e5 ? cifra(Math.round(n / 1000)) + " mil MDD" : cifra(n) + " MDD");
const CARA = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9.8v.4M15 9.8v.4"/><path d="${d}"/></svg>`;
const FILTROS = `<div class="lt-filtros" id="lt-filtros" hidden><div class="lt-chips" role="group" aria-label="Qué se ve">${[["n", "Noticias"], ["p", "Papers"], ["u", "Unicornios"]].map(([k, t]) => `<button type="button" data-tipo="${k}" aria-pressed="true">${t}</button>`).join("")}</div><div class="lt-caras" id="caritas" role="group" aria-label="Noticias buenas, neutrales o malas">${[["b", "Buenas", "M8 14.2c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2"], ["n", "Neutrales", "M8.5 15.2h7"], ["m", "Malas", "M8 16.4c1-1.5 2.4-2.2 4-2.2s3 .7 4 2.2"]].map(([k, t, d]) => `<button type="button" data-cara="${k}" aria-pressed="true" title="${t}" aria-label="${t}">${CARA(d)}</button>`).join("")}</div></div>`;
// Antes de que se pinte nada ya se sabe qué tiene prendido la persona (mundo.js): así no brinca
const ANTES_JS = `<script src="/mundo.js?v=2"></script><script>try{var v=Mundo.vista("linea"),t=/^[npu]{1,3}$/.test(v.tipos||"")?v.tipos:"npu",c=Mundo.caras();document.documentElement.dataset.sin=["n","p","u"].filter(function(k){return t.indexOf(k)<0}).map(function(k){return "t"+k}).concat(["b","n","m"].filter(function(k){return c.indexOf(k)<0}).map(function(k){return "c"+k})).join(" ")}catch(e){}</script>`;
// Una ficha: la que más pesó del mes va grande
function renglon(x, grande) {
  const centro = /^\d{1,3},\d{1,3}$/.test(x.c || "") ? ` style="object-position:${x.c.replace(",", "% ")}%"` : "";
  const cora = x.k === "n" ? x.u.slice(-18) : x.k + ":" + x.u.split("/").pop();   // con qué nombre se guarda (publico/mundo.js)
  return `<div class="lt-f ${x.k}${grande ? " grande" : ""}${x.i ? "" : " lisa"}" data-k="${x.k}"${x.e ? ` data-e="${x.e}"` : ""} data-o="${x.o ?? 99}">${x.i ? `<span class="lt-foto"><img src="${esc(x.i)}" alt="" loading="lazy" decoding="async"${centro} onerror="var t=this;t.n=(t.n||0)+1;if(t.n<3)setTimeout(function(){t.src=t.src.split('?')[0]+'?r='+t.n},1200*t.n);else{t.closest('.lt-f').classList.add('lisa');t.parentNode.remove()}"></span>` : ""}<span class="lt-tx"><small><b>${NOMBRE[x.k]}</b> · ${+x.d.slice(8)} de ${MES[+x.d.slice(5, 7) - 1]}${x.f ? " · " + esc(x.f) : ""}</small><strong><a class="lt-lig" href="${esc(x.u)}">${esc(x.t)}</a></strong>${x.r ? `<em>${esc(x.r)}</em>` : ""}${x.$ ? `<span class="lt-usd">Vale ${usd(x.$)}</span>` : ""}</span><button type="button" class="lt-cora" data-cora="${esc(cora)}" aria-pressed="false" title="Guardar en favoritas" aria-label="Guardar en favoritas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button></div>`;
}
// Los meses de un año, del último al primero
export function mesesLista(l, a) {
  return [...new Set(l.map((x) => x.d.slice(0, 7)))].sort().reverse().map((k) => {
    const suyas = l.filter((x) => x.d.startsWith(k)).reverse(), jefa = suyas.filter((x) => x.i && x.k === "n").sort((p, q) => p.o - q.o)[0] || suyas.find((x) => x.i), m = Mayus(MES[+k.slice(5) - 1]);
    return `<section class="lt-mes" id="m${k}"><h2><b>${m}</b> <span>${a}</span></h2><div class="lt-l">${jefa ? renglon(jefa, true) : ""}${suyas.filter((x) => x !== jefa).map((x) => renglon(x)).join("")}</div></section>`;
  }).join("");
}
export async function sitioLinea(env, ctx, url, claro) {
  const m = url.pathname.match(/^\/linea-del-tiempo\/(lista|\d{4})\/?$/); if (!m) return null;
  const dias = (await apiLinea(env, ctx, new URL(url.origin + "/api/linea/mapa")).then((r) => r.json())).dias, cta = {}; for (const [d, n, p, u] of dias) { const c = (cta[d.slice(0, 4)] ||= [0, 0, 0]); c[0] += n; c[1] += p; c[2] += u; }
  const anios = Object.keys(cta).sort().reverse(), lista = m[1] === "lista", a = lista ? anios[0] : m[1]; if (!cta[a]) return null;
  const l = (await apiLinea(env, ctx, new URL(`${url.origin}/api/linea/a/${a}`)).then((r) => r.json())).l || [], sigue = anios[anios.indexOf(a) + 1];
  const titulo = lista ? "Línea del tiempo, para leerla" : `${a}: lo que pasó en el año`, canonica = `${BASE}/linea-del-tiempo/${m[1]}`;
  const descripcion = lista ? "Lo más relevante que ha pasado en el mundo, de hoy hacia atrás: noticias, estudios científicos y empresas que se volvieron unicornio." : `Lo más relevante de ${a}, mes por mes: noticias del mundo, estudios científicos y empresas que se volvieron unicornio.`;
  // Cada año, su barrita: qué tanto hay y de qué (la altura crece despacio, para que también se vean los que tienen poco)
  const R = (n) => Math.pow(n, 0.36), tope = Math.max(...anios.map((x) => cta[x].reduce((s, n) => s + R(n), 0)));
  const nav = `<nav class="lt-anios" id="lt-anios" aria-label="Años">${[...anios].reverse().map((x) => `<a href="/linea-del-tiempo/${x}" data-a="${x}"${x === a ? ' class="on" aria-current="page"' : ""} title="${[[cta[x][0], "noticias"], [cta[x][1], "papers"], [cta[x][2], "unicornios"]].filter(([n]) => n).map(([n, t]) => cifra(n) + " " + t).join(" · ")}"><i>${["u", "p", "n"].map((k, i) => { const n = cta[x][2 - i]; return n ? `<u class="${k}" style="height:${Math.max(3, (R(n) / tope) * 46).toFixed(1)}px"></u>` : ""; }).join("")}</i>${x}</a>`).join("")}</nav>`;
  const cuerpo = `${ANTES_JS}<div class="lt" id="lt" data-anio="${a}">
  <header class="lt-cab"><div><h1>${lista ? "Línea del tiempo" : a}</h1><p>${lista ? "Lo más relevante que ha pasado, de hoy hacia atrás." : "Lo más relevante del año, mes por mes."}</p></div><a class="boton principal" href="/linea-del-tiempo${lista ? "" : `#${a}-01-01`}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18M7 12V6M12 12v6M17 12V6"/></svg>Verla en movimiento</a></header>
  ${nav}${FILTROS}
  <div class="lt-cuerpo" id="lt-cuerpo">${mesesLista(l, a)}</div>
  <p class="lt-nada" id="lt-nada" hidden>Con esos filtros no hay nada en ${a}.</p>
  ${sigue ? `<a class="lt-sigue" id="lt-sigue" href="/linea-del-tiempo/${sigue}">Sigue ${sigue}</a>` : ""}
</div><script src="/linea-lista.js?v=2" defer></script>`;
  return new Response(pagina({ titulo: titulo + " · Noticias", descripcion, canonica, claro, cuerpo, gustos: "noticias_ajustes,noticias_vistas", cabeza: '<link rel="stylesheet" href="/linea-lista.css?v=2">', migas: lista ? [["Línea del tiempo", BASE + "/linea-del-tiempo"]] : [["Línea del tiempo", BASE + "/linea-del-tiempo"], [a, canonica]] }), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=1800" } });
}
// Los años que tienen con qué llenar su página (para el mapa del sitio)
export const aniosLinea = (env) => mapa(env).then((m) => { const c = {}; for (const [d, n, p, u] of m.dias) c[d.slice(0, 4)] = (c[d.slice(0, 4)] || 0) + n + p + u; return Object.keys(c).filter((a) => c[a] >= 12).sort().reverse(); }).catch(() => []);
