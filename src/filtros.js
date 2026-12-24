// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Los filtros. Un solo motor para todas las listas del sitio.
// CLASES: qué se le puede preguntar a cada clase de ficha (una noticia tiene humor y medio; un unicornio, valor y país).
// LISTAS: cada lista del sitio, de dónde sale y qué preguntas ahí sobran (en la página de un medio no se pregunta el medio).
// Para agregar una lista: su renglón aquí y caja("clave", id, cuantas, html) en su página. El botón, la ventana, los conteos y la
// liga para compartir salen solos. Para agregar una pregunta: su renglón en la clase. herramientas/probar-filtros.mjs prueba todo.
// ─────────────────────────────────────────────────────────────────────────────
import { noticia, fichaFeed, cartaPaper, filaPaper, filaArchivo, tarjetaRonda, notasDeRondas, fondosDeRondas, nombreMedio, consultaFts, visibleHasta, COLUMNAS, LISTOS, TEMAS_NOMBRE, ROL } from "./sitios.js";
import { cartaUni, COLS, flag } from "./unicornios_sitio.js";
import { SECTORES_UNI } from "./unicornios.js";
import { TEMAS_PAPERS, LUGAR, LUGARES } from "./papers.js";
import { TEMAS_FINOS, consultaTema } from "./temas-finos.js";
import { renglones, slugSector } from "./cruces.js";
import { NOMBRE_PAIS, bandera, nombresPais } from "./paises.js";
import { COLOR_TEMA } from "./tarjeta.js";

const _RLR = "Ricardo López Reyero";
const DIA = 864e5, MX = 6 * 36e5, POR = 24, j = JSON.stringify;
const dia = (t) => new Date(t - MX).toISOString().slice(0, 10), haceDias = (n) => dia(Date.now() - n * DIA);
const haceUnAnio = () => { const h = new Date(Date.now() - MX); return Date.UTC(h.getUTCFullYear() - 1, h.getUTCMonth(), 1); };   // desde el día 1, para que ese mes no salga a medias
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const RAPIDO = { hoy: "Hoy", "7d": "Últimos 7 días", "30d": "Últimos 30 días", "12m": "Último año", "5a": "Últimos 5 años" }, DIAS = { "7d": 7, "30d": 30, "12m": 365, "5a": 1826 };

// ── Las preguntas ── col: una columna · cruza: algo que la ficha puede tener varias veces · marca: sí o no · tiempo · orden
const col = (k, t, c, o = {}) => ({ k, t, tipo: "col", col: "b." + c, ...o });
const cruza = (k, t, une, c, o = {}) => ({ k, t, tipo: "cruza", une, col: c, ...o });
const marca = (k, t, ops) => ({ k, t, tipo: "marca", ops });
const tiempo = (t, rapidos, meses, ms) => ({ k: "cuando", t, tipo: "tiempo", uno: true, rapidos, meses, ms });
const orden = (ops) => ({ k: "orden", t: "Primero", tipo: "orden", uno: true, ops });
const conPais = (v) => NOMBRE_PAIS[v] ? `${bandera(v)} ${NOMBRE_PAIS[v]}`.trim() : "", suPais = (v) => `${flag(v)} ${v}`.trim();
const EDAD = { "0-2": "Hasta 2 años", "3-5": "De 3 a 5 años", "6-10": "De 6 a 10 años", 11: "Más de 10 años" }, VALOR = { 1: "De 1,000 a 2,000 millones", 2: "De 2,000 a 5,000 millones", 5: "De 5,000 a 10,000 millones", 10: "Más de 10,000 millones" };
const fijo = (o) => ({ ops: Object.keys(o), nombre: (v) => o[v] });

const CLASES = {
  noticia: {
    unidad: ["noticia", "noticias"], une: "LEFT JOIN medios m ON m.dominio = a.dominio", busca: (n) => `b.r IN (SELECT rowid FROM articulos_fts WHERE articulos_fts MATCH ${n})`, palabra: consultaFts,
    cols: "a.rowid AS r, a.id, COALESCE(a.tema, 'otros') AS tema, a.dominio, COALESCE(NULLIF(a.tono, ''), 'neutra') AS tono, COALESCE(a.escrito, a.publicado) AS t, COALESCE(a.calidad, 0) * 2 + (a.importante IS NOT NULL) AS peso, m.pais",
    grupos: [
      tiempo("De cuándo", ["hoy", "7d", "30d"], true, true),
      col("humor", "Humor", "tono", fijo({ buena: "Buenas", neutra: "Neutrales", mala: "Malas" })),
      col("tema", "Tema", "tema", { nombre: (v) => TEMAS_NOMBRE[v], color: (v) => COLOR_TEMA[v] }),
      col("medio", "Medio", "dominio", { sql: "(SELECT nombre FROM medios z WHERE z.dominio = v)", nombre: (v, n) => nombreMedio(n, v) }),
      cruza("firma", "Quién la escribió", "JOIN notas_reportero x ON x.art = b.id", "x.reportero", { sql: "(SELECT nombre FROM reporteros z WHERE z.id = v)", nombre: (v, n) => n }),
      col("pais", "País del medio", "pais", { nombre: conPais }),
      orden({ nuevas: ["Las más nuevas", "t DESC"], importantes: ["Las más importantes", "peso DESC, t DESC"], viejas: ["Las más viejas", "t"] }),
    ],
    trae: (db, ids) => db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.id IN (SELECT value FROM json_each(?))`).bind(ids),
  },
  paper: {
    unidad: ["paper", "papers"], une: "", busca: (n) => `b.r IN (SELECT rowid FROM papers_fts WHERE papers_fts MATCH ${n})`, palabra: consultaFts,
    cols: "p.rowid AS r, p.id, p.area, p.revista, p.fecha AS t, COALESCE(p.puntos, 0) AS peso, p.lugares, p.mexico = 1 AS mx, p.canal = 'top' AS arriba, p.trozos > 0 AND p.estado = 'listo' AS completo, p.dinero_nivel > 0 AS dinero",
    grupos: [
      tiempo("Cuándo se publicó", ["30d", "12m"], true),
      col("area", "Área", "area", { nombre: (v) => v }),
      cruza("tema", "Tema", "JOIN papers_tema x ON x.id = b.id", "x.tema", { nombre: (v) => TEMAS_PAPERS[v] }),
      cruza("lugar", "Universidad o centro", "JOIN json_each(b.lugares) x", "x.value", { nombre: (v) => v }),
      marca("marca", "Que sea", { mx: "🇲🇽 Ciencia de México", arriba: "Del top 100 del día", completo: "Completo en español", dinero: "Monetizable" }),
      col("revista", "Revista", "revista", { nombre: (v) => v }),
      orden({ nuevos: ["Los más nuevos", "t DESC, peso DESC"], importantes: ["Los más importantes", "peso DESC, t DESC"], viejos: ["Los más viejos", "t"] }),
    ],
    trae: (db, ids) => db.prepare("SELECT * FROM papers WHERE id IN (SELECT value FROM json_each(?))").bind(ids),
  },
  unicornio: {
    unidad: ["empresa", "empresas"], une: "", busca: (n) => `(b.empresa LIKE '%' || ${n} || '%' OR b.frase LIKE '%' || ${n} || '%' OR b.ciudad LIKE '%' || ${n} || '%')`, palabra: (q) => q.replace(/[%_]/g, ""),
    cols: `u.rowid AS r, u.id, u.empresa, u.frase, u.ciudad, u.sector, u.fecha AS t, COALESCE(u.usd, 0) AS peso, '["' || REPLACE(REPLACE(COALESCE(u.pais, ''), '"', ''), ' y ', '","') || '"]' AS paises, COALESCE(NULLIF(u.destino, ''), 'privada') AS destino,
      CASE WHEN u.usd >= 1e10 THEN '10' WHEN u.usd >= 5e9 THEN '5' WHEN u.usd >= 2e9 THEN '2' ELSE '1' END AS valor, CASE WHEN COALESCE(u.fundada, 0) < 1800 THEN '' WHEN substr(u.fecha, 1, 4) - u.fundada <= 2 THEN '0-2' WHEN substr(u.fecha, 1, 4) - u.fundada <= 5 THEN '3-5' WHEN substr(u.fecha, 1, 4) - u.fundada <= 10 THEN '6-10' ELSE '11' END AS edad`,
    extra: "0 AS cabeza",
    grupos: [
      col("sector", "Tema", "sector", { nombre: (v) => v }),
      cruza("pais", "País", "JOIN json_each(b.paises) x", "x.value", { nombre: suPais }),
      tiempo("Cuándo llegó a unicornio", ["12m", "5a"], false),
      col("valor", "Cuánto valía, en dólares", "valor", fijo(VALOR)),
      col("edad", "Su edad cuando llegó", "edad", fijo(EDAD)),
      col("hoy", "Qué fue de ella", "destino", fijo({ privada: "Sigue privada", bolsa: "Salió a bolsa", adquirida: "La compraron", cerro: "Cerró" })),
      marca("marca", "Su papel", { cabeza: "Encabezó la ronda" }),
      cruza("fondo", "Quién invirtió", "JOIN unicornio_fondos x ON x.unicornio = b.id", "x.fondo", { sql: "(SELECT nombre FROM fondos z WHERE z.id = v)", nombre: (v, n) => String(n || "").replace(/ \(.*?\)$/, "") }),
      orden({ nuevos: ["Las más nuevas", "t DESC, peso DESC"], valiosas: ["Las más valiosas", "peso DESC, t DESC"], viejos: ["Las más antiguas", "t"] }),
    ],
    trae: (db, ids) => db.prepare(`SELECT ${COLS} FROM unicornios WHERE id IN (SELECT value FROM json_each(?))`).bind(ids),
  },
  ronda: {
    unidad: ["ronda", "rondas"], une: "", busca: (n) => `b.empresa LIKE '%' || ${n} || '%'`, palabra: (q) => q.replace(/[%_]/g, ""),
    cols: "r.id AS r, r.id, r.empresa, r.fecha AS t, r.sector, NULLIF(r.etapa, 'Sin decir') AS etapa, r.pais, CAST(rf.lidera AS TEXT) AS rol, r.usd AS peso",
    grupos: [
      tiempo("De cuándo", ["7d", "30d"], true),
      col("rol", "Su papel", "rol", fijo({ 1: ROL[1], 0: ROL[0], 2: ROL[2] })),
      col("etapa", "Etapa", "etapa", { nombre: (v) => v }),
      col("sector", "Tema", "sector", { nombre: (v) => v }),
      col("pais", "País", "pais", { nombre: suPais }),
      orden({ nuevas: ["Las más nuevas", "t DESC, peso DESC"], grandes: ["Las más grandes", "peso DESC, t DESC"], viejas: ["Las más viejas", "t"] }),
    ],
    trae: (db, ids, id) => db.prepare("SELECT r.*, rf.lidera AS rol FROM ronda_fondos rf CROSS JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = ?2 AND r.id IN (SELECT value FROM json_each(?1))").bind(ids, id),
  },
  archivo: {
    unidad: ["paper", "papers"], une: "", busca: (n) => `(b.titulo LIKE '%' || ${n} || '%' OR b.revista LIKE '%' || ${n} || '%')`, palabra: (q) => q.replace(/[%_]/g, ""),
    cols: "a.rowid AS r, a.clave AS id, a.titulo, a.revista, a.fecha AS t, a.lugares, COALESCE(a.puntos, 0) AS peso, a.paper IS NOT NULL AS aqui",
    grupos: [
      tiempo("Cuándo se publicó", ["30d", "12m"], true),
      marca("marca", "Que esté", { aqui: "Explicado en español" }),
      cruza("lugar", "Universidad o centro", "JOIN json_each(b.lugares) x", "x.value", { nombre: (v) => v }),
      col("revista", "Revista", "revista", { nombre: (v) => v }),
      orden({ nuevos: ["Los más nuevos", "t DESC, peso DESC"], importantes: ["Los más importantes", "peso DESC, t DESC"], viejos: ["Los más viejos", "t"] }),
    ],
    trae: (db, ids) => db.prepare("SELECT *, clave AS id FROM papers_archivo WHERE clave IN (SELECT value FROM json_each(?))").bind(ids),
  },
};

// ── Cómo se ve cada una (igual que en su lista) ── marco: la caja donde van
const LISTA = ["div", "s-lista"], REJA = ["div", "p-lista u-rejilla"], FEED = ["div", "feed feed-sitio"], cada = (f) => (xs) => xs.map(f).join("");
const V = {
  tarjeta: { marco: LISTA, pinta: cada((a) => noticia(a, true)) }, propia: { marco: LISTA, pinta: cada((a) => noticia(a, false, false, true)) }, feed: { marco: FEED, pinta: cada(fichaFeed) },
  renglon: { marco: ["ul", "x-lista"], pinta: (xs) => renglones(xs).replace(/^<ul class="x-lista">|<\/ul>$/g, "") },
  paper: { marco: REJA, pinta: cada((p) => cartaPaper(p, true)) }, fila: { marco: ["ol", "p-filas"], pinta: cada(filaPaper) }, archivo: { marco: ["ul", "p-archivo"], pinta: cada(filaArchivo) }, uni: { marco: REJA, pinta: cada((u) => cartaUni(u, true)) },
};
const TEC = "('tecnologia', 'ia', 'ciencia', 'espacio', 'energia', 'autos')";
const conTope = (id) => [id, visibleHasta()];

// ── Las listas ── de y donde: de dónde sale · v: lo que va en ?1, ?2… (vacío = no existe) · sin: preguntas que ahí sobran
const nota = (de, donde, ve, o = {}) => ({ clase: "noticia", de, donde: `${donde} AND a.titulo IS NOT NULL`, ve, ...o });
const pap = (de, donde, ve, o = {}) => ({ clase: "paper", de, donde: `${donde}${donde ? " AND " : ""}${LISTOS.replace("estado", "p.estado")} AND p.dia <= ?2`, v: conTope, ve, ...o });
const uni = (de, donde, o = {}) => ({ clase: "unicornio", de, donde: `${donde} AND u.estado = 'listo'`, ve: V.uni, ...o });
const FTS = "articulos_fts f JOIN articulos a ON a.rowid = f.rowid";
const grupo = (extra) => nota("articulos a", `a.fuente IN (SELECT nombre FROM medios_candidatos WHERE aceptado = 1 AND grupo = ?1) AND a.calidad >= 6${extra}`, V.tarjeta, { v: (id) => ["independientes", "asia"].includes(id) && [id] });
export const LISTAS = {
  medio: nota("articulos a", "a.dominio = ?1", V.propia, { sin: "medio pais" }),
  tema: nota("articulos a", "a.tema = ?1", V.tarjeta, { sin: "tema", v: (id) => TEMAS_NOMBRE[id] && [id] }),
  fino: nota(FTS, "articulos_fts MATCH ?1 AND a.calidad >= 4", V.tarjeta, { v: (id) => TEMAS_FINOS[id] && [consultaTema(id)] }),
  etiqueta: nota("etiquetas e JOIN articulos a ON a.id = e.art", "e.etiqueta = ?1", V.tarjeta),
  reportero: nota("notas_reportero n JOIN articulos a ON a.id = n.art", "n.reportero = ?1", V.feed, { sin: "firma pais" }),
  fondo: nota("fondo_noticias n CROSS JOIN articulos a ON a.id = n.art", "n.fondo = ?1", V.feed),
  empresa: nota("unicornio_noticias n CROSS JOIN articulos a ON a.id = n.art", "n.uni = ?1", V.tarjeta),
  empresa_corta: nota("unicornio_noticias n CROSS JOIN articulos a ON a.id = n.art", "n.uni = ?1", V.renglon),
  lugar: nota("lugar_noticias n CROSS JOIN articulos a ON a.id = n.art", "n.lugar = ?1", V.renglon),
  estudio: nota("paper_noticias n CROSS JOIN articulos a ON a.id = n.art", "n.paper = ?1", V.renglon),
  historia: nota("asunto_notas n CROSS JOIN articulos a ON a.id = n.art", "n.asunto = (SELECT asunto FROM asunto_notas WHERE art = ?1) AND a.id <> ?1", V.renglon, { sin: "tema" }),
  pais: nota(FTS, "articulos_fts MATCH ?1 AND a.importante IS NOT NULL AND a.calidad >= 5", V.renglon, { v: (id) => NOMBRE_PAIS[id] && [buscaPais(id)] }),
  tema_corto: nota("articulos a", "a.tema = ?1", V.renglon, { sin: "tema", v: (id) => TEMAS_NOMBRE[id] && [id] }),
  fino_corto: nota(FTS, "articulos_fts MATCH ?1 AND a.calidad >= 4", V.renglon, { v: (id) => TEMAS_FINOS[id] && [consultaTema(id)] }),
  independientes: grupo(""), asia_tec: grupo(` AND a.tema IN ${TEC}`), asia_mas: grupo(` AND COALESCE(a.tema, '') NOT IN ${TEC}`),
  busca: nota(FTS, "articulos_fts MATCH ?1", V.tarjeta, { sin: "q", v: (id) => consultaFts(id) && [consultaFts(id)] }),

  universidad: pap("papers p, json_each(p.lugares) l", "l.value = ?1", V.paper, { v: (id) => LUGAR.get(id) && conTope(LUGAR.get(id).nombre), menos: (id) => LUGAR.get(id)?.nombre }),
  autor: pap("papers_autores a JOIN papers p ON p.id = a.paper", "a.slug = ?1", V.paper),
  mexico: pap("papers p", "p.mexico = 1 AND ?1 <> ''", V.paper, { sinMarca: "mx" }),
  dinero: pap("papers p", "p.dinero_nivel > 0 AND ?1 <> ''", V.paper, { sinMarca: "dinero" }),
  ptema: pap("papers_tema q JOIN papers p ON p.id = q.id", "q.tema = ?1", V.fila, { v: (id) => TEMAS_PAPERS[id] && conTope(id), menos: (id) => id }),
  ptemas: pap("papers p", "p.id IN (SELECT id FROM papers_tema WHERE tema IN (SELECT value FROM json_each(?1)))", V.paper, { v: (id) => conTope(j(id.split(",").filter((t) => TEMAS_PAPERS[t]))) }),
  apoya: pap("papers p", "p.doi IN (SELECT doi FROM papers_citas WHERE paper = ?1)", V.paper),
  citan: pap("papers p", "p.id IN (SELECT paper FROM papers_citas WHERE doi = (SELECT doi FROM papers WHERE id = ?1))", V.paper),
  firman: pap("papers p", "p.id <> ?1 AND p.id IN (SELECT y.paper FROM papers_autores x JOIN papers_autores y ON y.slug = x.slug WHERE x.paper = ?1)", V.paper),
  ppais: pap("papers p", "EXISTS (SELECT 1 FROM json_each(p.lugares) l WHERE l.value IN (SELECT value FROM json_each(?1)))", V.fila, { v: (id) => NOMBRE_PAIS[id] && conTope(j(LUGARES.filter((l) => l[4].toUpperCase() === id).map((l) => l[1]))), sinMarca: "mx" }),
  pbusca: pap("papers_fts f JOIN papers p ON p.rowid = f.rowid", "papers_fts MATCH ?1", V.fila, { sin: "q", v: (id) => consultaFts(id) && conTope(consultaFts(id)) }),

  invirtio: uni("unicornio_fondos y CROSS JOIN unicornios u ON u.id = y.unicornio", "y.fondo = ?1", { extra: "y.lidera > 0 AS cabeza", menos: (id) => id }),
  unipais: uni("unicornios u", "EXISTS (SELECT 1 FROM json_each(?1) z WHERE ' y ' || u.pais || ' y ' LIKE '% y ' || z.value || ' y %')", { v: (id) => NOMBRE_PAIS[id] && [j(nombresPais(id))] }),
  unianio: uni("unicornios u", "substr(u.fecha, 1, 4) = ?1", { v: (id) => /^\d{4}$/.test(id) && [id], sin: "cuando" }),
  unisector: uni("unicornios u", "u.sector = ?1", { v: (id) => { const s = SECTORES_UNI.find((x) => slugSector(x) === id); return s && [s]; }, sin: "sector" }),
  unicos: uni("unicornios u", "u.id <> ?1"),
  ubusca: uni("unicornios u", "(u.empresa LIKE '%' || ?1 || '%' OR u.frase LIKE '%' || ?1 || '%' OR u.pais LIKE ?1 || '%' OR u.ciudad LIKE ?1 || '%')", { v: (id) => id.length > 1 && [id.replace(/[%_]/g, "")], sin: "q" }),

  rondas: { clase: "ronda", de: "ronda_fondos rf CROSS JOIN rondas r ON r.id = rf.ronda", donde: "rf.fondo = ?1", ve: { marco: LISTA, pinta: null } },
  archivo: { clase: "archivo", de: "papers_archivo a", donde: "?1 <> ''", ve: V.archivo },
  archivo_lugar: { clase: "archivo", de: "papers_lugar w JOIN papers_archivo a ON a.clave = w.clave", donde: "w.lugar = ?1 AND a.paper IS NULL", ve: V.archivo, menos: (id) => LUGAR.get(id)?.nombre, sin: "marca" },
};
export const buscaPais = (cc) => `titulo : (${nombresPais(cc).map((n) => `"${n.replace(/[^\p{L}\p{N} ]/gu, " ").trim()}"`).join(" OR ")})`;

// ── El motor ──
// Lo que pide la liga, ya limpio: solo las preguntas de esa clase y con respuestas que caben
function loQuePide(gs, q) {
  const f = {};
  for (const g of gs) {
    let v = String(q.get(g.k) || "").split(g.tipo === "col" && g.k === "revista" ? "|" : ",").map((x) => x.trim().slice(0, 130)).filter(Boolean).slice(0, 20); if (g.uno) v = v.slice(0, 1);
    if (g.tipo === "tiempo") v = v.filter((x) => RAPIDO[x] || /^(19|20)\d\d(-(0[1-9]|1[0-2]))?$/.test(x));
    else if (g.tipo === "marca" || g.tipo === "orden") v = v.filter((x) => Object.hasOwn(g.ops, x));
    else if (g.ops) v = v.filter((x) => g.ops.includes(x));
    if (v.length) f[g.k] = v;
  }
  return f;
}
function rango(g, x) {   // de cuándo a cuándo, en la forma en que esa clase guarda sus fechas
  const [a, m] = x.split("-").map(Number);
  if (g.ms) { if (x === "hoy") return `b.t >= ${Date.parse(dia(Date.now())) + MX}`; if (DIAS[x]) return `b.t >= ${Date.now() - DIAS[x] * DIA}`; return `b.t >= ${Date.UTC(a, (m || 1) - 1, 1) + MX} AND b.t < ${m ? Date.UTC(a, m, 1) + MX : Date.UTC(a + 1, 0, 1) + MX}`; }
  return DIAS[x] ? `b.t >= '${haceDias(DIAS[x])}'` : `b.t >= '${x}' AND b.t < '${m ? `${a}-${String(m).padStart(2, "0")}-99` : a + 1}'`;
}
export async function filtrar(env, url) {
  const db = env.DB, de = url.searchParams.get("de") || "", id = String(url.searchParams.get("id") || "").trim().slice(0, 160), L = Object.hasOwn(LISTAS, de) && LISTAS[de], v0 = L && id && (L.v ? L.v(id) : [id]);
  if (!v0) return null;
  const C = CLASES[L.clase], sobra = new Set((L.sin || "").split(" ")), solo = url.searchParams.get("solo") === "1", p = Math.max(1, Math.min(200, Number(url.searchParams.get("p")) || 1));
  const gs = C.grupos.filter((g) => !sobra.has(g.k)), f = loQuePide(gs, url.searchParams), q = sobra.has("q") ? "" : C.palabra(String(url.searchParams.get("q") || "").trim().slice(0, 80));
  const v = [...v0], pon = (x) => `?${v.push(x)}`, w = {};
  if (q) w.q = C.busca(pon(q));
  for (const g of gs) {
    const x = f[g.k]; if (!x || g.tipo === "orden") continue;
    if (g.tipo === "tiempo") w[g.k] = rango(g, x[0]); else if (g.tipo === "marca") w[g.k] = x.map((y) => `b.${y} = 1`).join(" AND ");
    else { const n = pon(j(x)), en = `IN (SELECT value FROM json_each(${n}))`; w[g.k] = g.tipo === "col" ? `${g.col} ${en}` : `EXISTS (SELECT 1 FROM ${g.une.slice(5).replace(" ON ", " WHERE ")}${g.une.includes(" ON ") ? " AND " : " WHERE "}${g.col} ${en})`; }
  }
  const todo = (menos) => Object.entries(w).filter(([k]) => k !== menos).map(([, x]) => `(${x})`).join(" AND ") || "1", trozos = [`(SELECT COUNT(*) FROM b WHERE ${todo()}) AS total`];
  const o = gs.find((g) => g.tipo === "orden"), por = o.ops[f.orden?.[0]] || Object.values(o.ops)[0], arreglo = (dentro, n = "") => `(SELECT json_group_array(json_array(v, n${n ? ", " + n : ""})) FROM (${dentro}))`;
  if (!solo) trozos.push(`(SELECT json_group_array(id) FROM (SELECT id FROM b WHERE ${todo()} ORDER BY ${por[1]}, id LIMIT ${POR} OFFSET ${(p - 1) * POR})) AS ids`);
  // Cada pregunta cuenta sus respuestas con todo lo demás ya puesto: así se ve cuántas quedan antes de tocarla
  if (p === 1) for (const g of gs) {
    if (g.tipo === "col") trozos.push(`${arreglo(`SELECT ${g.col} AS v, COUNT(*) AS n FROM b WHERE ${todo(g.k)} AND ${g.col} <> '' GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 90`, g.sql)} AS g_${g.k}`);
    if (g.tipo === "cruza") trozos.push(`${arreglo(`SELECT ${g.col} AS v, COUNT(DISTINCT b.id) AS n FROM b ${g.une} WHERE ${todo(g.k)} AND ${g.col} <> '' GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 90`, g.sql)} AS g_${g.k}`);
    if (g.tipo === "marca") trozos.push(`(SELECT json_array(${Object.keys(g.ops).map((k) => `json_array('${k}', SUM(b.${k} = 1))`).join(", ")}) FROM b WHERE ${todo()}) AS g_${g.k}`);
    if (g.tipo === "tiempo") {
      const t = todo(g.k), de0 = (n) => g.ms ? `strftime('${n === 7 ? "%Y-%m" : "%Y"}', t / 1000 - 21600, 'unixepoch')` : `substr(t, 1, ${n})`;
      trozos.push(`(SELECT json_array(${g.rapidos.map((k) => `json_array('${k}', SUM(${rango(g, k)}))`).join(", ")}) FROM b WHERE ${t}) AS g_cuando`, `${arreglo(`SELECT ${de0(4)} AS v, COUNT(*) AS n FROM b WHERE ${t} AND t IS NOT NULL GROUP BY 1 ORDER BY 1 DESC LIMIT 60`)} AS g_anio`);
      if (g.meses) trozos.push(`${arreglo(`SELECT ${de0(7)} AS v, COUNT(*) AS n FROM b WHERE ${t} AND t >= ${g.ms ? haceUnAnio() + MX : `'${dia(haceUnAnio() + MX)}'`} GROUP BY 1 ORDER BY 1 DESC LIMIT 13`)} AS g_mes`);
    }
  }
  const r = await db.prepare(`WITH b AS MATERIALIZED (SELECT ${C.cols}${C.extra ? ", " + (L.extra || C.extra) : ""} FROM ${L.de} ${C.une} WHERE ${L.donde}) SELECT ${trozos.join(", ")}`).bind(...v).first();
  const lee = (k) => { try { return JSON.parse(r[k] || "[]"); } catch { return []; } }, menos = L.menos ? L.menos(id) : "";
  const sale = { total: r.total, unidad: C.unidad, puestos: Object.keys(w).length + (f.orden && f.orden[0] !== Object.keys(o.ops)[0] ? 1 : 0) };
  if (p === 1) sale.grupos = gs.map((g) => {
    const con = (l, nombre) => { const ya = new Set(l.map((x) => String(x[0]))); return [...l, ...(f[g.k] || []).filter((x) => !ya.has(x)).map((x) => [x, 0, null])].map(([x, n, m]) => [String(x), nombre(String(x), m), n || 0]).filter((x) => x[1] && x[0] !== menos); };
    const base = { k: g.k, t: g.t, ...(g.uno ? { uno: 1 } : {}) };
    if (g.tipo === "orden") return { ...base, ops: Object.entries(g.ops).map(([k, x]) => [k, x[0]]) };
    if (g.tipo === "marca") { const l = con(lee("g_" + g.k), (x) => g.ops[x]).filter((x) => x[0] !== L.sinMarca && (x[2] || f[g.k]?.includes(x[0]))); return { ...base, ops: l }; }
    if (g.tipo === "tiempo") { const rap = lee("g_cuando"), mes = g.meses ? lee("g_mes") : [], an = lee("g_anio"), l = [...rap, ...(mes.length > 1 ? mes : []), ...(an.length > 1 ? an : [])]; return { ...base, ops: con(l, (x) => RAPIDO[x] || (x.length === 7 ? `${MESES[Number(x.slice(5)) - 1]} ${x.slice(0, 4)}` : x)) }; }
    let l = con(lee("g_" + g.k), g.nombre); if (g.ops) l = l.sort((a, b) => g.ops.indexOf(a[0]) - g.ops.indexOf(b[0]));
    return { ...base, ...(g.k === "revista" ? { sep: "|" } : {}), ops: g.color ? l.map((x) => [...x, g.color(x[0]) || ""]) : l };
  }).filter((g) => g.ops.length > 1 || (g.ops.length && (f[g.k] || g.k === "marca")));
  if (solo) return sale;
  const ids = lee("ids"), filas = ids.length ? (await C.trae(db, j(ids), id).all()).results : [], m = new Map(filas.map((x) => [x.id, x])), van = ids.map((x) => m.get(x)).filter(Boolean);
  sale.mas = p * POR < r.total; sale.marco = L.ve.marco;
  if (L.clase === "ronda") {
    const [fz, nz, us] = await Promise.all([fondosDeRondas(db, ids), notasDeRondas(db, ids), import("./cruces_sitio.js").then((S) => S.unisDeRondas(db, ids))]);
    sale.html = van.map((x) => tarjetaRonda({ ...x, uni: us.get(x.id) || "" }, fz.get(x.id), nz.get(x.id), x.rol, id)).join("");
  } else sale.html = L.ve.pinta(van);
  return sale;
}
export async function rutaFiltro(env, url) {
  const r = await filtrar(env, url), h = { "content-type": "application/json; charset=utf-8", "x-robots-tag": "noindex" };
  return r ? new Response(j(r), { headers: { ...h, "cache-control": "public, max-age=120" } }) : new Response('{"error":"No hay esa lista"}', { status: 404, headers: h });
}
