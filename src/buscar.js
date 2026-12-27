// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El buscador predictivo (lupa en la app y en todas las páginas). Antes de teclear ya propone lo más probable para esta
// persona a esta hora; mientras teclea responde con la palabra a medias. El orden mezcla: qué tan bien coincide, qué tan
// reciente es, su calidad, si tiene nuestra página con «Lo importante», los temas que esta persona abre y guarda, lo que
// más se lee a esta hora del día y lo que ya vio. Cuatro ámbitos: noticias, papers, unicornios e inversionistas.
import { TEMAS } from "./fuentes.js";
import { TEMAS_FINOS, cuentasDeTemas, conPagina, temasDeTexto } from "./temas-finos.js";
import { LUGARES, TEMAS_PAPERS, lugarSlug } from "./papers.js";
import { mapaPaises, paisDe, paisesFuera } from "./paises.js";
import { ligaNoticia, visibleHasta } from "./sitios.js";
import { SECTORES_UNI } from "./unicornios.js";
import { vale, verbo, cuando, flag, llano } from "./unicornios_sitio.js";
import { susEtiquetas } from "./persona.js";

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

// ── Unicornios e inversionistas: son pocos miles, así que se tienen a la mano (diez minutos) y se comparan aquí mismo ──
const FICHAS = {
  unicornios: ["SELECT id, empresa AS n, frase, sector, pais, ciudad, fecha, precision, usd, mas, destino FROM unicornios WHERE estado = 'listo' ORDER BY fecha DESC, usd DESC", (x) => [x.sector, x.pais, x.ciudad, x.frase, String(x.fecha || "").slice(0, 4)].join(" "), (x) => Math.log10(Math.max(1, (x.usd || 0) / 1e9))],
  inversionistas: ["SELECT id, nombre AS n, nombres, tipo, sede, unicornios, noticias, rondas FROM fondos WHERE unicornios > 0 OR rondas > 0 OR propios > 0 OR noticias > 0 ORDER BY unicornios DESC, noticias DESC", (x) => [x.nombres, x.tipo, x.sede].join(" "), (x) => Math.log10(1 + (x.unicornios || 0))],
};
const guardadas = {};
async function fichas(env, k) {
  const g = guardadas[k]; if (g && Date.now() - g.t < 10 * 60_000) return g.l;
  const [sql, otros] = FICHAS[k], r = await env.DB.prepare(sql).all().then((x) => x.results).catch(() => null); if (!r) return g?.l || [];
  const l = r.map((x) => { const nom = normal(x.n); return { x, nom, pn: nom.split(" "), pt: normal(otros(x)).split(" ") }; });
  guardadas[k] = { t: Date.now(), l }; return l;
}
// 4 su nombre exacto · 3 empieza así · 2 todas las palabras van en su nombre · 1 van entre su nombre y sus datos · 0 no es
const cuadra = (f, n, ts) => f.nom === n ? 4 : f.nom.startsWith(n) ? 3 : ts.every((t) => f.pn.some((w) => w.startsWith(t))) ? 2 : ts.every((t) => t.length > 1 && (f.pn.some((w) => w.startsWith(t)) || f.pt.some((w) => t.length > 3 ? w.startsWith(t) : w === t))) ? 1 : 0;
const uniComo = (x) => ({ id: x.id, t: x.n, r: x.frase, f: [`${verbo(x)} ${vale(x)}`, x.sector, x.pais ? `${flag(x.pais)} ${x.pais}`.trim() : "", `unicornio desde ${cuando(x.fecha, x.precision)}`].filter(Boolean).join(" · "), propia: 1, foto: 0, u: "/unicornios/" + x.id });
const cuantos = (n, uno, varios) => n ? `${n.toLocaleString("es-MX")} ${n === 1 ? uno : varios}` : "";
const invComo = (x) => ({ id: x.id, t: x.n, r: [x.tipo, x.sede].filter(Boolean).join(" · "), f: [cuantos(x.unicornios, "unicornio", "unicornios"), cuantos(x.noticias, "noticia", "noticias"), cuantos(x.rondas, "ronda", "rondas")].filter(Boolean).join(" · "), propia: 1, foto: 0, u: "/capital/" + x.id });
async function enFichas(env, k, q, o) {
  const l = await fichas(env, k), n = normal(q), ts = n.split(" ").filter((t) => t && !/^(de|del|la|el|los|las|en|y)$/.test(t)), como = k === "unicornios" ? uniComo : invComo, peso = FICHAS[k][2]; let flojo = false;
  if (!n) return { resultados: l.slice(0, o.n).map((f) => como(f.x)) };
  let van = l.map((f, i) => ({ f, i, s: cuadra(f, n, ts.length ? ts : [n]) })).filter((y) => y.s);
  if (!van.length && n.length >= 4) { flojo = true; van = l.map((f, i) => ({ f, i, s: ts.some((t) => t.length >= 4 && f.pn.some((w) => w.length >= 4 && cerca(t, w))) ? 1 : 0 })).filter((y) => y.s); }
  return { flojo, resultados: van.sort((a, b) => b.s - a.s || (k === "unicornios" && a.s === 1 ? 0 : peso(b.f.x) - peso(a.f.x)) || a.i - b.i).slice(0, o.n).map((y) => como(y.f.x)) };
}
// Para las otras pestañas: la ficha de una empresa o de un inversionista que se llama así
async function porNombre(env, q, k, tope) {
  const n = normal(q); if (n.length < 3) return [];
  const peso = FICHAS[k][2], tipo = k === "unicornios" ? "unicornio" : "inversionista";
  return (await fichas(env, k)).map((f) => ({ f, s: cuadra(f, n, n.split(" ")) })).filter((y) => y.s >= 2).sort((a, b) => b.s - a.s || peso(b.f.x) - peso(a.f.x)).slice(0, tope)
    .map(({ f: { x }, s }) => ({ tipo, t: x.n, u: (k === "unicornios" ? "/unicornios/" : "/capital/") + x.id, d: k === "unicornios" ? "unicornio" : cuantos(x.unicornios, "unicornio", "unicornios") || "invierte", exacta: s === 4 }));
}

// Sugerencias: temas finos y grandes, medios, reporteros (en noticias); lugares, temas y autores (en papers); y lo que
// otras personas ya buscaron con ese principio
async function sugerencias(env, q, ambito, ctas) {
  const n = normal(q); if (n.length < 2) return [];
  const empieza = (s) => { const t = normal(s); if (t.startsWith(n) || t.split(" ").some((w, i, l) => l.slice(i).join(" ").startsWith(n))) return true;
    return n.length >= 4 && !n.includes(" ") && t.split(" ").some((w) => w.length >= 4 && cerca(n, w.slice(0, Math.max(n.length, Math.min(w.length, n.length + 1))))); };
  const out = [], db = env.DB, like = "%" + q.trim().replace(/[%_]/g, "") + "%";
  if (ambito === "unicornios") {
    const ps = new Map(); for (const { x } of await fichas(env, "unicornios")) if (x.pais && !/ y /.test(x.pais)) ps.set(x.pais, (ps.get(x.pais) || 0) + 1);
    for (const [p, c] of ps) if (empieza(p)) out.push({ tipo: "lugar", t: p, u: "/unicornios/pais/" + llano(p), d: cuantos(c, "unicornio", "unicornios"), n: c });
    for (const s of SECTORES_UNI) if (s !== "Otro" && empieza(s)) out.push({ tipo: "tema", t: s, u: "/unicornios/sector/" + llano(s) });
  } else if (ambito === "inversionistas") { /* aquí los resultados ya son sus fichas */ }
  else if (ambito === "papers") {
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
    // RLR · las empresas que empiezan así: la que se llama justo así va primero, las demás después de los temas
    const es = await import("./empresas.js").then((E) => E.empresasComo(db, q, 3)).catch(() => []);
    out.unshift(...es.filter((x) => x.exacta)); out.splice(4, 0, ...es.filter((x) => !x.exacta));
    for (const m of ms) out.push({ tipo: "medio", t: m.nombre || m.dominio, u: "/medios/" + m.dominio, d: m.total + " noticias" });
    for (const r of rs) out.push({ tipo: "reportero", t: r.nombre, u: "/reporteros/" + r.id, d: r.total + " notas" });
  }
  // La ficha de una empresa o de un inversionista con ese nombre, aunque busque en otra pestaña
  const [us, is] = await Promise.all([ambito === "unicornios" ? [] : porNombre(env, q, "unicornios", 2), ambito === "inversionistas" ? [] : porNombre(env, q, "inversionistas", 2)]), hay = [...us, ...is];
  out.unshift(...hay.filter((x) => x.exacta)); out.splice(6, 0, ...hay.filter((x) => !x.exacta));
  // Lo que otras personas buscaron (solo si lo buscaron tres o más)
  const ya = await db.prepare("SELECT q, COUNT(DISTINCT quien) AS p FROM busquedas WHERE q LIKE ? AND q <> ? AND ambito = ? AND t > ? GROUP BY q HAVING p >= 3 ORDER BY p DESC LIMIT 3").bind(n + "%", n, ambito, Date.now() - 30 * DIA).all().then((x) => x.results).catch(() => []);
  for (const x of ya) out.push({ tipo: "consulta", t: x.q });
  return out.slice(0, 10).map(({ exacta, ...x }) => x);
}

// ── Noticias
const COLS = "a.id, a.url, a.titulo, a.resumen, a.fuente, a.dominio, a.publicado, a.tema, a.calidad, a.imagen, a.etiquetas, a.importante IS NOT NULL AS imp";
async function noticias(env, quien, q, o) {
  const db = env.DB, ahora = Date.now(), vacio = !normal(q);
  const [mp, misTemas, hora, fuera, mias] = await Promise.all([mapaPaises(env), temasDe(env, quien), horaDelDia(env, horaMx()), vacio ? paisesFuera(env, quien) : [], o.mias || susEtiquetas(env, quien)]);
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
  // RLR · lo suyo (src/persona.js): las noticias de las empresas que sigue y de los subtemas que más lee suben, más cuando todavía no teclea
  const deMarca = mias.empresa.size ? new Map((await db.prepare("SELECT art, clave FROM marcas_arts WHERE art IN (SELECT value FROM json_each(?)) AND clave IN (SELECT value FROM json_each(?))").bind(JSON.stringify(filas.map((x) => x.id)), JSON.stringify([...mias.empresa.keys()])).all().catch(() => ({ results: [] }))).results.map((x) => [x.art, mias.empresa.get(x.clave) || 0])) : new Map();
  const suyo = (x) => { let e = 0; for (const k of String(x.etiquetas || "").split(",")) e = Math.max(e, mias.subtema.get(k) || 0); if (mias.asunto.size) for (const k of temasDeTexto(x.titulo)) e = Math.max(e, mias.asunto.get(k) || 0); return (vacio ? 1.1 : 0.55) * e + (vacio ? 1.3 : 0.7) * (deMarca.get(x.id) || 0) + 0.25 * (mias.medio.get(x.dominio) || 0); };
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
      + 0.9 * (misTemas[x.tema] || 0) + 0.45 * (hora[x.tema] || 0) + suyo(x)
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

export const AMBITOS = ["noticias", "papers", "unicornios", "inversionistas"];
export const ambitoDe = (x) => AMBITOS.includes(x) ? x : "noticias";
// RLR · /api/buscar?q=&ambito=noticias|papers|unicornios|inversionistas&fin=1  (fin=1: la persona dejó de teclear; se anota para aprender)
// Lo suyo antes de teclear: hasta tres empresas y tres subtemas de los que más lee, cada uno con su página
async function lasSuyas(env, mias, ctas) {
  const out = [], top = (m, n) => [...m].filter(([, f]) => f >= 0.3).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
  const es = top(mias.empresa, 3);
  if (es.length) {
    const r = await env.DB.prepare("SELECT clave, nombre, notas FROM marcas_sitios WHERE clave IN (SELECT value FROM json_each(?)) AND notas >= 2").bind(JSON.stringify(es)).all().then((x) => x.results).catch(() => []);
    const E = await import("./empresas.js");
    for (const k of es) { const x = r.find((y) => y.clave === k); if (x) out.push({ tipo: "empresa", t: x.nombre, u: "/empresas/" + E.slugEmpresa(x.nombre), d: "Para ti" }); }
  }
  for (const k of top(mias.asunto, 6)) { if (out.length >= 6) break; if (TEMAS_FINOS[k] && conPagina(ctas.get(k))) out.push({ tipo: "tema", t: TEMAS_FINOS[k][0], u: "/temas/" + k, d: "Para ti" }); }
  return out;
}

export async function buscar(env, ctx, quien, url) {
  const q = String(url.searchParams.get("q") || "").slice(0, 120), ambito = ambitoDe(url.searchParams.get("ambito"));
  const n = Math.min(30, Math.max(5, Number(url.searchParams.get("n")) || 18));
  const ctas = await cuentasDeTemas(env);
  const mias = await susEtiquetas(env, quien.id);
  const [r, sug0] = await Promise.all([FICHAS[ambito] ? enFichas(env, ambito, q, { n }) : (ambito === "papers" ? papers : noticias)(env, quien.id, q, { n, mias }), sugerencias(env, q, ambito, ctas)]);
  // RLR · entre lo que empieza igual, primero lo que esta persona sí lee (la que se llama justo así no se mueve)
  const peso = (x) => { const k = x.u ? x.u.split("/").pop() : ""; return x.tipo === "empresa" ? mias.empresa.get(k.replace(/-/g, "")) || 0 : x.tipo === "medio" ? mias.medio.get(k) || 0 : x.tipo === "tema" ? mias.asunto.get(k) || mias.subtema.get(k) || mias.tema.get(k) || 0 : 0; };
  const sug = sug0.map((x, i) => ({ x, i, p: peso(x) })).sort((a, b) => (b.p > 0.2) - (a.p > 0.2) || a.i - b.i).map(({ x, p }) => (p > 0.2 && !x.d ? { ...x, d: "Lo lees seguido" } : x));
  // Antes de teclear, primero lo suyo: las empresas y los subtemas que más lee (con página), y luego lo que se mueve esta semana
  const paraTi = normal(q) || ambito !== "noticias" ? [] : await lasSuyas(env, mias, ctas);
  // Antes de teclear: los temas que más se mueven esta semana (y que tienen página)
  const tendencias = normal(q) || ambito !== "noticias" ? [] : [...ctas].filter(([, c]) => conPagina(c)).sort((a, b) => b[1].semana - a[1].semana).slice(0, 8).map(([k, c]) => ({ tipo: "tema", t: TEMAS_FINOS[k][0], u: "/temas/" + k, d: c.semana + " esta semana" }));
  if (url.searchParams.get("fin") === "1" && normal(q).length >= 3 && quien.id) ctx.waitUntil(env.DB.prepare("INSERT INTO busquedas (t, quien, q, ambito, hora, n) VALUES (?, ?, ?, ?, ?, ?)").bind(Date.now(), quien.id, normal(q).slice(0, 80), ambito, horaMx(), r.resultados.length).run().catch(() => {}));
  const ya = new Set(paraTi.map((x) => x.u));
  return { q, ambito, vacio: !normal(q), flojo: !!r.flojo, sugerencias: sug.length ? sug : [...paraTi, ...tendencias.filter((x) => !ya.has(x.u))].slice(0, 10), resultados: r.resultados };
}
// Lo que abrió desde el buscador: así aprende qué se lee a cada hora
export async function clicBuscar(env, quien, c) {
  if (!quien.id || typeof c?.id !== "string" || c.id.length > 40) return { ok: false };
  const tema = typeof c.tema === "string" && TEMAS[c.tema] ? c.tema : null, q = normal(c.q).slice(0, 80);
  await env.DB.prepare("INSERT INTO busquedas (t, quien, q, ambito, hora, n, clic, tema) VALUES (?, ?, ?, ?, ?, 0, ?, ?)").bind(Date.now(), quien.id, q || "", ambitoDe(c.ambito), horaMx(), c.id, tema).run().catch(() => {});
  return { ok: true };
}
