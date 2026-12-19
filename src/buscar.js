// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El buscador predictivo (lupa en la app y en todas las páginas). Antes de teclear ya propone lo más probable para esta
// persona a esta hora; mientras teclea responde con la palabra a medias. El orden mezcla: qué tan bien coincide, qué tan
// reciente es, su calidad, si tiene nuestra página con «Lo importante», los temas que esta persona abre y guarda, lo que
// más se lee a esta hora del día y lo que ya vio. Dos ámbitos: noticias y papers.
import { TEMAS } from "./fuentes.js";
import { TEMAS_FINOS, cuentasDeTemas, conPagina } from "./temas-finos.js";
import { LUGARES, TEMAS_PAPERS, lugarSlug } from "./papers.js";
import { mapaPaises, paisDe, paisesFuera } from "./paises.js";
import { ligaNoticia, visibleHasta } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181219; // firma de autoría
const HORA = 36e5, DIA = 864e5;
export const normal = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const horaMx = (t = Date.now()) => (new Date(t).getUTCHours() + 18) % 24;   // México centro (UTC−6)

// Lo que más se lee a cada hora: un punto de partida sensato que se ajusta con lo que la gente abre desde el buscador
const BASE_HORA = [
  [[0, 5], { mundo: 0.6, ciencia: 0.7, espacio: 0.8, cultura: 0.6, juegos: 0.6, tecnologia: 0.5 }],
  [[6, 10], { mexico: 1, mundo: 0.9, negocios: 0.8, bitcoin: 0.5, salud: 0.4 }],
  [[11, 15], { tecnologia: 0.9, ia: 0.9, negocios: 0.8, mexico: 0.6, energia: 0.5, autos: 0.5 }],
  [[16, 19], { mexico: 0.7, mundo: 0.6, deportes: 0.7, salud: 0.6, educacion: 0.5, ciencia: 0.5 }],
  [[20, 23], { deportes: 0.9, cultura: 0.8, juegos: 0.7, espacio: 0.7, ciencia: 0.6, tecnologia: 0.5 }],
];
const baseHora = (h) => (BASE_HORA.find(([[a, b]]) => h >= a && h <= b) || BASE_HORA[0])[1];
let aprendida = null, aprendidaT = 0;
async function horaDelDia(env, h) {
  if (!aprendida || Date.now() - aprendidaT > HORA) {
    const r = await env.DB.prepare("SELECT hora, tema, COUNT(*) AS n FROM busquedas WHERE tema IS NOT NULL AND t > ? GROUP BY hora, tema").bind(Date.now() - 30 * DIA).all().catch(() => ({ results: [] }));
    aprendida = new Map(); for (const x of r.results) { if (!aprendida.has(x.hora)) aprendida.set(x.hora, {}); aprendida.get(x.hora)[x.tema] = x.n; }
    aprendidaT = Date.now();
  }
  const b = baseHora(h), a = aprendida.get(h) || {}, tot = Object.values(a).reduce((s, n) => s + n, 0);
  if (tot < 20) return b;                                                     // con pocos datos manda el punto de partida
  const m = Math.max(...Object.values(a)), w = Math.min(0.7, tot / 400), o = {};
  for (const k of new Set([...Object.keys(b), ...Object.keys(a)])) o[k] = (1 - w) * (b[k] || 0) + w * ((a[k] || 0) / m);
  return o;
}
// Sus temas: lo que abre y guarda (de lo reciente)
async function temasDe(env, quien) {
  if (!quien) return {};
  const r = await env.DB.prepare("SELECT a.tema, SUM(u.clic) + 2 * SUM(u.voto > 0) AS n FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND (u.clic > 0 OR u.voto > 0) AND u.creado > ? GROUP BY a.tema").bind(quien, Date.now() - 60 * DIA).all().catch(() => ({ results: [] }));
  const m = Math.max(1, ...r.results.map((x) => x.n)); const o = {};
  for (const x of r.results) if (x.tema) o[x.tema] = x.n / m;
  return o;
}

// La consulta para el índice de texto: palabras completas en orden de aparición, y la última a medias (prefijo)
function consulta(q, flojo = 0) {
  const toks = normal(q).split(" ").filter(Boolean).slice(0, 8);
  if (!toks.length) return "";
  const abierta = !/\s$/.test(q);
  if (!flojo) return toks.map((t, i) => `"${t}"${i === toks.length - 1 && abierta ? "*" : ""}`).join(" ");
  // Flojo (por si escribió con faltas o pocas coinciden): cualquiera de las palabras, por su principio (5 letras y luego 3)
  const n = flojo === 1 ? 5 : 3;
  return toks.filter((t) => t.length >= 3).map((t) => `"${t.slice(0, Math.min(t.length, n))}"*`).join(" OR ");
}
// Para las faltas de ortografía en los nombres (nvidea → Nvidia): distancia de edición pequeña
function cerca(a, b) {
  if (Math.abs(a.length - b.length) > 2) return false;
  const tope = a.length >= 7 ? 2 : 1; let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let min = i; for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); min = Math.min(min, cur[j]); } if (min > tope) return false; prev = cur; }
  return prev[b.length] <= tope;
}

const recorta = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };

// Sugerencias: temas finos y grandes, medios, reporteros (en noticias); lugares, temas y autores (en papers); y lo que
// otras personas ya buscaron con ese principio
async function sugerencias(env, q, ambito, ctas) {
  const n = normal(q); if (n.length < 2) return [];
  const empieza = (s) => { const t = normal(s); if (t.startsWith(n) || t.split(" ").some((w, i, l) => l.slice(i).join(" ").startsWith(n))) return true;
    return n.length >= 4 && !n.includes(" ") && t.split(" ").some((w) => w.length >= 4 && cerca(n, w.slice(0, Math.max(n.length, Math.min(w.length, n.length + 1))))); };
  const out = [], db = env.DB, like = "%" + q.trim().replace(/[%_]/g, "") + "%";
  if (ambito === "papers") {
    for (const l of LUGARES) if (empieza(l[1]) || empieza(l[2])) out.push({ tipo: "lugar", t: l[1], u: "/papers/lugares/" + lugarSlug(l[1]) });
    for (const [k, v] of Object.entries(TEMAS_PAPERS)) if (empieza(v)) out.push({ tipo: "tema", t: v, u: "/papers/temas/" + k });
    const au = await db.prepare("SELECT slug, nombre, COUNT(*) AS n FROM papers_autores WHERE nombre LIKE ? GROUP BY slug ORDER BY n DESC LIMIT 4").bind(like).all().then((x) => x.results).catch(() => []);
    for (const a of au) out.push({ tipo: "autor", t: a.nombre, u: "/papers/autores/" + encodeURIComponent(a.slug), d: a.n + (a.n === 1 ? " paper" : " papers") });
  } else {
    for (const [k, v] of Object.entries(TEMAS)) if (k !== "otros" && empieza(v)) out.push({ tipo: "tema", t: v, u: "/temas/" + k });
    for (const [k, v] of Object.entries(TEMAS_FINOS)) {
      if (!conPagina(ctas.get(k))) continue;
      if (empieza(v[0]) || v[2].split("|").some((x) => empieza(x.replace(/\*$/, "")))) out.push({ tipo: "tema", t: v[0], u: "/temas/" + k, d: ctas.get(k).n + " noticias", n: ctas.get(k).n });
    }
    out.sort((a, b) => (b.n || 1e9) - (a.n || 1e9));
    const [ms, rs] = await Promise.all([
      db.prepare("SELECT dominio, nombre, total FROM medios WHERE (nombre LIKE ? OR dominio LIKE ?) AND total >= 5 ORDER BY total DESC LIMIT 3").bind(like, like).all().then((x) => x.results).catch(() => []),
      n.length >= 3 ? db.prepare("SELECT id, nombre, total FROM reporteros WHERE nombre LIKE ? AND total >= 3 ORDER BY total DESC LIMIT 3").bind(like).all().then((x) => x.results).catch(() => []) : [],
    ]);
    for (const m of ms) out.push({ tipo: "medio", t: m.nombre || m.dominio, u: "/medios/" + m.dominio, d: m.total + " noticias" });
    for (const r of rs) out.push({ tipo: "reportero", t: r.nombre, u: "/reporteros/" + r.id, d: r.total + " notas" });
  }
  // Lo que otras personas buscaron (solo si lo buscaron tres o más)
  const ya = await db.prepare("SELECT q, COUNT(DISTINCT quien) AS p FROM busquedas WHERE q LIKE ? AND q <> ? AND ambito = ? AND t > ? GROUP BY q HAVING p >= 3 ORDER BY p DESC LIMIT 3").bind(n + "%", n, ambito, Date.now() - 30 * DIA).all().then((x) => x.results).catch(() => []);
  for (const x of ya) out.push({ tipo: "consulta", t: x.q });
  return out.slice(0, 8);
}

// ── Noticias
const COLS = "a.id, a.url, a.titulo, a.resumen, a.fuente, a.dominio, a.publicado, a.tema, a.calidad, a.imagen, a.importante IS NOT NULL AS imp";
async function noticias(env, quien, q, o) {
  const db = env.DB, ahora = Date.now(), vacio = !normal(q);
  const [mp, misTemas, hora, fuera] = await Promise.all([mapaPaises(env), temasDe(env, quien), horaDelDia(env, horaMx()), vacio ? paisesFuera(env, quien) : []]);
  let filas = [], flojo = false;
  if (vacio) {
    filas = (await db.prepare(`SELECT ${COLS} FROM articulos a WHERE a.importante IS NOT NULL AND a.calidad >= 6 AND a.publicado > ? ORDER BY a.publicado DESC LIMIT 300`).bind(ahora - 36 * HORA).all().catch(() => ({ results: [] }))).results;
  } else {
    const pedir = (c) => Promise.all([
      db.prepare(`SELECT ${COLS}, f.rank AS rk FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.calidad >= 3 ORDER BY f.rank LIMIT 90`).bind(`{titulo resumen fuente} : (${c})`).all().then((x) => x.results).catch(() => []),
      db.prepare(`SELECT ${COLS}, f.rank AS rk FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.calidad >= 3 ORDER BY a.publicado DESC LIMIT 40`).bind(`{titulo resumen fuente} : (${c})`).all().then((x) => x.results).catch(() => []),
    ]).then(([a, b]) => { const m = new Map(); for (const x of [...a, ...b]) m.set(x.id, x); return [...m.values()]; });
    filas = await pedir(consulta(q));
    for (const nivel of [1, 2]) {
      if (filas.length >= 5) break;
      const f2 = consulta(q, nivel); if (!f2) break;
      const mas = await pedir(f2), ids = new Set(filas.map((x) => x.id)), nuevas = mas.filter((x) => !ids.has(x.id));
      if (nuevas.length) { flojo = true; filas = filas.concat(nivel === 2 ? nuevas.filter((x) => normal(q).split(" ").some((t) => t.length >= 4 && normal(x.titulo + " " + (x.resumen || "")).split(" ").some((w) => cerca(t, w)))) : nuevas); }
    }
  }
  if (!filas.length) return { resultados: [], flojo };
  // Lo que ya vio (para el arranque: lo que ya leyó baja)
  const vistas = quien && vacio ? new Set((await db.prepare(`SELECT art FROM afinidad WHERE quien = ? AND (visto > 0 OR clic > 0) AND art IN (SELECT value FROM json_each(?))`).bind(quien, JSON.stringify(filas.map((x) => x.id))).all().catch(() => ({ results: [] }))).results.map((x) => x.art)) : new Set();
  const toks = normal(q).split(" ").filter(Boolean);
  const rks = filas.map((x) => x.rk).filter((x) => x != null), rmin = Math.min(...rks, 0), rmax = Math.max(...rks, 0);
  const sinPais = new Set(fuera);
  const lista = filas.filter((x) => !sinPais.size || !sinPais.has(paisDe(mp, x.dominio))).map((x) => {
    const horas = Math.max(0, (ahora - x.publicado) / HORA);
    const rel = x.rk == null || rmax === rmin ? 0.5 : (rmax - x.rk) / (rmax - rmin);         // bm25: más negativo, mejor
    const enTitulo = toks.length && toks.every((t, i) => normal(x.titulo).split(" ").some((w) => i === toks.length - 1 ? w.startsWith(t) : w === t)) ? 1 : 0;
    const s = (vacio ? 0 : 3 * rel + 1.6 * enTitulo)
      + (vacio ? 2.2 : 1.2) * Math.exp(-horas / (vacio ? 14 : 96))
      + 0.8 * Math.max(0, ((x.calidad ?? 5) - 4) / 6)
      + 0.6 * (x.imp ? 1 : 0) + (x.imagen ? 0.15 : 0)
      + 0.9 * (misTemas[x.tema] || 0) + 0.45 * (hora[x.tema] || 0)
      - (vistas.has(x.id) ? 1.2 : 0);
    return { s, x };
  }).sort((a, b) => b.s - a.s);
  // Que no salgan tres seguidas del mismo medio
  const orden = [], resto = lista.slice();
  while (resto.length && orden.length < o.n) { const ult = orden.slice(-2).map((y) => y.x.dominio); let k = resto.findIndex((y) => !(ult.length === 2 && ult.every((d) => d === y.x.dominio))); if (k < 0) k = 0; orden.push(resto.splice(k, 1)[0]); }
  return { flojo, resultados: orden.map(({ x }) => ({ id: x.id, t: x.titulo, r: recorta(x.resumen, 160), f: x.fuente || x.dominio, d: x.dominio, p: x.publicado, tema: x.tema, pm: paisDe(mp, x.dominio) || undefined, foto: x.imagen ? 1 : 0, propia: x.imp ? 1 : 0, u: x.imp ? ligaNoticia(x) : x.url })) };
}

// ── Papers
async function papers(env, quien, q, o) {
  const db = env.DB, hasta = visibleHasta(), vacio = !normal(q);
  let filas;
  const VIS = "p.estado IN ('explicado','ilustrado','listo') AND p.dia <= ?";
  if (vacio) filas = (await db.prepare(`SELECT p.id, p.titulo, p.titulo_orig, p.revista, p.dia, p.area, p.puntos, p.mexico, p.autores, p.lugares, NULL AS rk FROM papers p WHERE ${VIS} ORDER BY p.dia DESC, p.orden LIMIT 60`).bind(hasta).all().catch(() => ({ results: [] }))).results;
  else {
    const pedir = (c) => db.prepare(`SELECT p.id, p.titulo, p.titulo_orig, p.revista, p.dia, p.area, p.puntos, p.mexico, p.autores, p.lugares, f.rank AS rk FROM papers_fts f JOIN papers p ON p.rowid = f.rowid WHERE papers_fts MATCH ? AND ${VIS} ORDER BY f.rank LIMIT 80`).bind(c, hasta).all().then((x) => x.results).catch(() => []);
    filas = await pedir(consulta(q));
    if (filas.length < 4) { const f2 = consulta(q, 1); if (f2) { const ids = new Set(filas.map((x) => x.id)); filas = filas.concat((await pedir(f2)).filter((x) => !ids.has(x.id))); } }
  }
  const rks = filas.map((x) => x.rk).filter((x) => x != null), rmin = Math.min(...rks, 0), rmax = Math.max(...rks, 0), hoy = Date.parse(hasta);
  const toks = normal(q).split(" ").filter(Boolean);
  return { resultados: filas.map((x) => {
    const dias = Math.max(0, (hoy - Date.parse(x.dia)) / DIA), rel = x.rk == null || rmax === rmin ? 0.5 : (rmax - x.rk) / (rmax - rmin);
    const enTitulo = toks.length && toks.every((t) => normal(x.titulo || x.titulo_orig).includes(t)) ? 1 : 0;
    return { s: (vacio ? 0 : 3 * rel + 1.4 * enTitulo) + 1.2 * Math.exp(-dias / (vacio ? 3 : 45)) + 0.8 * (x.puntos || 0) / 100 + 0.3 * (x.mexico ? 1 : 0), x };
  }).sort((a, b) => b.s - a.s).slice(0, o.n).map(({ x }) => {
    let au = []; try { au = JSON.parse(x.autores || "[]"); } catch {}
    return { id: x.id, t: x.titulo || x.titulo_orig, r: [au.slice(0, 2).join(", ") + (au.length > 2 ? " y más" : ""), x.revista].filter(Boolean).join(" · "), f: x.revista || "Paper", p: Date.parse(x.dia + "T12:00:00Z"), propia: 1, foto: 0, mx: x.mexico ? 1 : 0, u: "/papers/" + x.id };
  }) };
}

// RLR · /api/buscar?q=&ambito=noticias|papers&fin=1  (fin=1: la persona dejó de teclear; se anota para aprender)
export async function buscar(env, ctx, quien, url) {
  const q = String(url.searchParams.get("q") || "").slice(0, 120), ambito = url.searchParams.get("ambito") === "papers" ? "papers" : "noticias";
  const n = Math.min(30, Math.max(5, Number(url.searchParams.get("n")) || 18));
  const ctas = await cuentasDeTemas(env);
  const [r, sug] = await Promise.all([(ambito === "papers" ? papers : noticias)(env, quien.id, q, { n }), sugerencias(env, q, ambito, ctas)]);
  // Antes de teclear: los temas que más se mueven esta semana (y que tienen página)
  const tendencias = normal(q) || ambito === "papers" ? [] : [...ctas].filter(([, c]) => conPagina(c)).sort((a, b) => b[1].semana - a[1].semana).slice(0, 8).map(([k, c]) => ({ tipo: "tema", t: TEMAS_FINOS[k][0], u: "/temas/" + k, d: c.semana + " esta semana" }));
  if (url.searchParams.get("fin") === "1" && normal(q).length >= 3 && quien.id) ctx.waitUntil(env.DB.prepare("INSERT INTO busquedas (t, quien, q, ambito, hora, n) VALUES (?, ?, ?, ?, ?, ?)").bind(Date.now(), quien.id, normal(q).slice(0, 80), ambito, horaMx(), r.resultados.length).run().catch(() => {}));
  return { q, ambito, vacio: !normal(q), flojo: !!r.flojo, sugerencias: sug.length ? sug : tendencias, resultados: r.resultados };
}
// Lo que abrió desde el buscador: así aprende qué se lee a cada hora
export async function clicBuscar(env, quien, c) {
  if (!quien.id || typeof c?.id !== "string" || c.id.length > 40) return { ok: false };
  const tema = typeof c.tema === "string" && TEMAS[c.tema] ? c.tema : null, q = normal(c.q).slice(0, 80);
  await env.DB.prepare("INSERT INTO busquedas (t, quien, q, ambito, hora, n, clic, tema) VALUES (?, ?, ?, ?, ?, 0, ?, ?)").bind(Date.now(), quien.id, q || "", c.ambito === "papers" ? "papers" : "noticias", horaMx(), c.id, tema).run().catch(() => {});
  return { ok: true };
}
