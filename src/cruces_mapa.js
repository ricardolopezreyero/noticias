// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Cruces: el mapa de todo lo que hay en el sitio y de todo lo que lo une.
// Aquí vive la lista completa: las ENTIDADES (lo que tiene página o une a otras) y los PUENTES (cómo se llega de una a otra, en los
// dos sentidos). De este archivo salen la página /cruces, /api/v1/cruces, los mapas para buscadores, los avisos de páginas nuevas
// y la revisión de cada noche. Para agregar una entidad o un puente se escribe aquí y lo demás lo toma solo (guía: CRUCES.md).
//   directo    se guarda en una tabla y alguien lo va llenando
//   calculado  sale de los datos en el momento; no hay nada que mantener
//   escrito    equivalencias puestas a mano en cruces.js
//   diagonal   une dos cosas pasando por una tercera
// ─────────────────────────────────────────────────────────────────────────────
import { ligaNoticia, visibleHasta, LISTOS, TEMAS_NOMBRE, nombreMedio, usdM } from "./sitios.js";
import { TEMAS_FINOS, cuentasDeTemas, conPagina, consultaTema } from "./temas-finos.js";
import { TEMAS_PAPERS, LUGARES, LUGAR, lugarSlug } from "./papers.js";
import { SECTORES_UNI } from "./unicornios.js";
import { NOMBRE_PAIS, ccDe, ccDeSlug, nombresPais, slugPais } from "./paises.js";
import { X, deP, deS, slugSector, temasDePaper, temasDeSector, papersDeSector, sectoresDePaper } from "./cruces.js";

const _RLR = "Ricardo López Reyero";
const filas = (q) => q.all().then((x) => x.results);
const de = (obj, liga) => async (db, ids) => new Map(ids.filter((k) => obj(k)).map((k) => [k, { nombre: obj(k), liga: liga + k }]));
const porSql = (sql, arma) => async (db, ids) => new Map((await filas(db.prepare(sql).bind(JSON.stringify(ids)))).map((r) => [String(r.id), arma(r)]));
const EN = "IN (SELECT value FROM json_each(?))";
const SECTOR = new Map(SECTORES_UNI.filter((s) => s !== "Otro").map((s) => [slugSector(s), s]));
const mx = (x) => String(x || "").replace(/'/g, "");
const PAPER = () => `p.${LISTOS} AND p.dia <= '${mx(visibleHasta())}'`;   // solo los que ya salieron
const nombreTema = (k) => TEMAS_NOMBRE[k] || TEMAS_FINOS[k]?.[0] || "";
export const VALE_FONDO = "(unicornios + rondas + MIN(noticias, 5) >= 2 OR descripcion <> '')";

// uno, varios, que: cómo se llama y qué es · dir: dónde está la lista · n: cuántas hay · nombres: de su id a su nombre y su página
// paginas: las que ya merecen estar en los buscadores (null: las avisa buscadores.js una por una, o no tiene página propia)
export const ENTIDADES = {
  noticia: { uno: "Noticia", varios: "Noticias", dir: "/", que: "Una nota de un medio, con su resumen y lo importante en español.", n: "SELECT COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL",
    nombres: porSql(`SELECT id, titulo, titulo_orig, dominio, fuente, publicado, escrito, url, importante IS NOT NULL AS imp FROM articulos WHERE id ${EN}`, (r) => ({ nombre: r.titulo || r.titulo_orig, liga: ligaNoticia(r), medio: nombreMedio(r.fuente, r.dominio), t: r.escrito || r.publicado })) },
  historia: { uno: "Historia", varios: "Historias", dir: "/historias", que: "Lo que muchos medios contaron por separado, junto: qué pasó, en orden, en qué no coinciden y qué sigue.", n: "SELECT COUNT(*) AS n FROM historias_sitio WHERE estado = 'lista'",
    nombres: porSql(`SELECT slug AS id, titulo AS nombre FROM historias_sitio WHERE slug ${EN} AND estado = 'lista'`, (r) => ({ nombre: r.nombre, liga: "/historia/" + r.id })) },
  medio: { uno: "Medio", varios: "Medios", dir: "/medios", que: "Un periódico, revista, sitio o boletín, con todas sus notas.", n: "SELECT COUNT(*) AS n FROM medios WHERE total > 0",
    nombres: porSql(`SELECT dominio AS id, nombre FROM medios WHERE dominio ${EN}`, (r) => ({ nombre: nombreMedio(r.nombre, r.id), liga: "/medios/" + r.id })),
    paginas: "SELECT '/medios/' || dominio AS u FROM medios WHERE total >= 8 AND dominio GLOB '*.*' AND dominio NOT GLOB '*[^a-z0-9.-]*' AND dominio NOT IN ('news.google.com', 'bing.com', 'www.bing.com', 'msn.com')" },
  reportero: { uno: "Reportero", varios: "Reporteros", dir: "/reporteros", que: "Quien firma las notas, con todo lo que ha escrito en cualquier medio.", n: "SELECT COUNT(*) AS n FROM reporteros WHERE total > 0",
    nombres: porSql(`SELECT id, nombre FROM reporteros WHERE id ${EN}`, (r) => ({ nombre: r.nombre, liga: "/reporteros/" + r.id })),
    paginas: "SELECT id, nombre, '/reporteros/' || id AS u FROM reporteros WHERE total >= 4 OR (total >= 2 AND bio IS NOT NULL)", soloPersonas: true },
  tema: { uno: "Tema", varios: "Temas", dir: "/temas", que: "Un asunto que se sigue día a día, de lo general (IA, salud) a lo fino (chips, Banxico).", n: () => Object.keys(TEMAS_NOMBRE).length - 1 + Object.keys(TEMAS_FINOS).length,
    nombres: de(nombreTema, "/temas/"),
    paginas: async (env) => { const c = await cuentasDeTemas(env); return [...Object.keys(TEMAS_NOMBRE).filter((k) => k !== "otros"), ...Object.keys(TEMAS_FINOS).filter((k) => conPagina(c.get(k)))].map((k) => "/temas/" + k); } },
  paper: { uno: "Paper", varios: "Papers", dir: "/papers", que: "Un estudio científico explicado en español, con su cita y la liga al original.", n: () => `SELECT COUNT(*) AS n FROM papers p WHERE ${PAPER()}`,
    nombres: porSql(`SELECT id, COALESCE(titulo, titulo_orig) AS nombre FROM papers p WHERE id ${EN} AND p.${LISTOS}`, (r) => ({ nombre: r.nombre, liga: "/papers/" + r.id })) },
  tpaper: { uno: "Tema de papers", varios: "Temas de papers", dir: "/papers/temas", que: "Un campo de la ciencia, con todos sus papers.", n: () => Object.keys(TEMAS_PAPERS).length,
    nombres: de((k) => TEMAS_PAPERS[k], "/papers/temas/"), paginas: async () => Object.keys(TEMAS_PAPERS).map((k) => "/papers/temas/" + k) },
  lugar: { uno: "Universidad o centro", varios: "Universidades y centros", dir: "/papers/lugares", que: "Dónde se hace la investigación: sus papers y las noticias donde sale.", n: () => LUGARES.length,
    nombres: de((k) => LUGAR.get(k)?.nombre, "/papers/lugares/"), paginas: async () => LUGARES.map((l) => "/papers/lugares/" + lugarSlug(l[1])) },
  autor: { uno: "Autor", varios: "Autores", dir: "/papers/autores", que: "Quien firma un paper, con todos los suyos y con quién los firma.", n: "SELECT COUNT(DISTINCT slug) AS n FROM papers_autores",
    nombres: porSql(`SELECT slug AS id, MIN(nombre) AS nombre FROM papers_autores WHERE slug ${EN} GROUP BY slug`, (r) => ({ nombre: r.nombre, liga: "/papers/autores/" + encodeURIComponent(r.id) })),
    paginas: () => `SELECT '/papers/autores/' || a.slug AS u FROM papers_autores a JOIN papers p ON p.id = a.paper AND ${PAPER()} WHERE a.slug NOT GLOB '*[^a-z0-9-]*' GROUP BY a.slug HAVING COUNT(*) >= 3` },
  unicornio: { uno: "Unicornio", varios: "Unicornios", dir: "/unicornios", que: "Una empresa que llegó a valer mil millones de dólares, como era cuando llegó.", n: "SELECT COUNT(*) AS n FROM unicornios WHERE estado = 'listo'",
    nombres: porSql(`SELECT id, empresa AS nombre FROM unicornios WHERE id ${EN} AND estado = 'listo'`, (r) => ({ nombre: r.nombre, liga: "/unicornios/" + r.id })) },
  sector: { uno: "Sector", varios: "Sectores", dir: "/unicornios#sectores", que: "A qué se dedica cada unicornio: IA, salud, fintech…", n: () => SECTOR.size,
    nombres: de((k) => SECTOR.get(k), "/unicornios/sector/"), paginas: async () => [...SECTOR.keys()].map((k) => "/unicornios/sector/" + k), base: (id) => SECTOR.get(id) || "", id: (v) => [slugSector(v)] },
  pais: { uno: "País", varios: "Países", dir: "/paises", que: "Todo lo de un país junto: sus unicornios, quién invierte ahí, sus medios y sus universidades.", n: () => Object.keys(NOMBRE_PAIS).length,
    nombres: async (db, ids) => new Map(ids.filter(ccDeSlug).map((s) => [s, { nombre: NOMBRE_PAIS[ccDeSlug(s)], liga: "/paises/" + slugPais(ccDeSlug(s)) }])),
    paginas: async (env) => (await (await import("./cruces_sitio.js")).paisesConPagina(env)).map((x) => "/paises/" + x.slug), base: (id) => JSON.stringify(nombresPais(ccDeSlug(id))),
    id: (v) => String(v || "").split(" y ").map((x) => /^[A-Z]{2}$/.test(x) ? x : ccDe(x)).filter((c) => NOMBRE_PAIS[c]).map(slugPais) },
  anio: { uno: "Año", varios: "Años", dir: "/unicornios#anios", que: "El año en que cada empresa llegó a los mil millones.", n: "SELECT COUNT(DISTINCT substr(fecha, 1, 4)) AS n FROM unicornios WHERE estado = 'listo'",
    nombres: de((k) => /^(19|20)\d\d$/.test(k) ? k : "", "/unicornios/anio/"), paginas: "SELECT DISTINCT '/unicornios/anio/' || substr(fecha, 1, 4) AS u FROM unicornios WHERE estado = 'listo' AND fecha GLOB '[12][0-9][0-9][0-9]*'" },
  fondo: { uno: "Inversionista", varios: "Inversionistas", dir: "/capital", que: "Un fondo, una empresa o una persona que pone dinero: en qué, con quién y dónde sale.", n: "SELECT COUNT(*) AS n FROM fondos WHERE unicornios + rondas + propios + noticias > 0",
    nombres: porSql(`SELECT id, nombre FROM fondos WHERE id ${EN}`, (r) => ({ nombre: r.nombre, liga: "/capital/" + r.id })), paginas: `SELECT '/capital/' || id AS u FROM fondos WHERE ${VALE_FONDO}` },
  ronda: { uno: "Ronda", varios: "Rondas de inversión", dir: "/capital#c-rec", que: "Una empresa que levantó dinero: cuánto, con quién y qué medios lo publicaron. Sale en la página de cada quien.", n: "SELECT COUNT(*) AS n FROM rondas",
    nombres: porSql(`SELECT id, empresa, usd, fecha FROM rondas WHERE id ${EN}`, (r) => ({ nombre: `${r.empresa}, ${r.usd ? usdM(r.usd) : "sin monto"} (${r.fecha})`, liga: "" })) },
};

// Los países con que se nombra a uno, y las tablas donde se escribe distinto
const DE_PAIS = "EXISTS (SELECT 1 FROM json_each(?1) j WHERE ' y ' || u.pais || ' y ' LIKE '% y ' || j.value || ' y %')";
const SEDE = "EXISTS (SELECT 1 FROM json_each(?1) j WHERE f.sede = j.value OR f.sede LIKE '%, ' || j.value)";
// Una ronda es de un unicornio si se llama igual y además una nota de la ronda ya se comprobó que habla de él, o es una ronda grande.
// El puro nombre no basta: hay empresas recién nacidas que se llaman igual
export const RONDA_UNI = "u.llave = r.llave AND u.estado = 'listo' AND r.tipo = 'ronda' AND (r.valuacion_usd >= 5e8 OR r.usd >= 1.5e8 OR EXISTS (SELECT 1 FROM ronda_notas rn JOIN unicornio_noticias un ON un.art = rn.art AND un.uni = u.id WHERE rn.ronda = r.id))";
const simple = (tabla, a, b, orden = "") => [`SELECT ${b} AS id, 1 AS n FROM ${tabla} WHERE ${a} = ?1 ${orden}`, `SELECT ${a} AS id, 1 AS n FROM ${tabla} WHERE ${b} = ?1 ${orden}`];
const cods = (f) => async (db, id) => [...new Set(f(id))].filter(Boolean).map((x) => ({ id: x, n: 1 }));
const RECIENTE = 90 * 864e5;   // las diagonales de noticias cuentan lo de tres meses: no pesan más con los años

// k: su nombre corto · de → a · que: qué dice en cada sentido · ida / vuelta: cómo se camina (?1 es el id de donde se parte)
// tabla y cabos: dónde se guarda y a qué apunta cada lado; con eso se cuentan y se revisan las ligas rotas
export const PUENTES = [
  { k: "misma-historia", de: "noticia", a: "noticia", tipo: "directo", que: "La misma historia, contada por otros medios.", vuelve: "", tabla: "asunto_notas", cabos: { art: "articulos.id", asunto: "asuntos.id" },
    ida: "SELECT n.art AS id, 1 AS n FROM asunto_notas n WHERE n.asunto = (SELECT asunto FROM asunto_notas WHERE art = ?1) AND n.art <> ?1" },
  { k: "historia-completa", de: "noticia", a: "historia", tipo: "directo", que: "La historia completa, con lo que contaron todos.", vuelve: "Todas las notas de esa historia, de cada medio.", tabla: "historias_sitio", cabos: { asunto: "asuntos.id" }, cuenta: "SELECT COUNT(*) AS n FROM historias_sitio h JOIN asunto_notas n ON n.asunto = h.asunto WHERE h.estado = 'lista'",
    ida: "SELECT h.slug AS id, h.notas AS n FROM asunto_notas n JOIN historias_sitio h ON h.asunto = n.asunto AND h.estado = 'lista' WHERE n.art = ?1", vuelta: "SELECT n.art AS id, 1 AS n FROM historias_sitio h JOIN asunto_notas n ON n.asunto = h.asunto JOIN articulos a ON a.id = n.art AND a.titulo IS NOT NULL WHERE h.slug = ?1 ORDER BY a.publicado DESC" },
  { k: "medio", de: "noticia", a: "medio", tipo: "calculado", que: "El medio que la publicó.", vuelve: "Todas las notas de ese medio.", cuenta: "SELECT COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL AND dominio <> ''",
    ida: "SELECT dominio AS id, 1 AS n FROM articulos WHERE id = ?1", vuelta: "SELECT id, 1 AS n FROM articulos WHERE dominio = ?1 AND titulo IS NOT NULL ORDER BY publicado DESC" },
  { k: "firma", de: "noticia", a: "reportero", tipo: "directo", que: "Quién la firma.", vuelve: "Todo lo que ha escrito, en todos los medios.", tabla: "notas_reportero", cabos: { art: "articulos.id", reportero: "reporteros.id" },
    ida: "SELECT reportero AS id, 1 AS n FROM notas_reportero WHERE art = ?1 ORDER BY orden", vuelta: "SELECT n.art AS id, 1 AS n FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = ?1 ORDER BY a.publicado DESC" },
  { k: "tema", de: "noticia", a: "tema", tipo: "calculado", que: "De qué trata.", vuelve: "Sus noticias, de la más nueva a la más vieja.", cuenta: "SELECT COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL AND tema IS NOT NULL",
    ida: "SELECT tema AS id, 1 AS n FROM articulos WHERE id = ?1 AND tema <> 'otros'", vuelta: (db, id, n) => TEMAS_FINOS[id]
      ? filas(db.prepare(`SELECT a.id, 1 AS n FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.calidad >= 4 ORDER BY a.publicado DESC LIMIT ${n}`).bind(consultaTema(id)))
      : filas(db.prepare(`SELECT id, 1 AS n FROM articulos WHERE tema = ? AND titulo IS NOT NULL ORDER BY publicado DESC LIMIT ${n}`).bind(id)) },
  { k: "unicornio-en-nota", de: "noticia", a: "unicornio", tipo: "directo", que: "Los unicornios de los que habla. El nombre igual no basta: se lee la nota.", vuelve: "Todas las noticias que hablan de esa empresa.", tabla: "unicornio_noticias", cabos: { uni: "unicornios.id", art: "articulos.id" },
    ida: "SELECT uni AS id, 1 AS n FROM unicornio_noticias WHERE art = ?1", vuelta: "SELECT art AS id, 1 AS n FROM unicornio_noticias WHERE uni = ?1 ORDER BY t DESC" },
  { k: "fondo-en-nota", de: "noticia", a: "fondo", tipo: "directo", que: "Los inversionistas que nombra.", vuelve: "Las noticias donde sale.", tabla: "fondo_noticias", cabos: { fondo: "fondos.id", art: "articulos.id" },
    ida: "SELECT fondo AS id, 1 AS n FROM fondo_noticias WHERE art = ?1", vuelta: "SELECT art AS id, 1 AS n FROM fondo_noticias WHERE fondo = ?1 ORDER BY t DESC" },
  { k: "lugar-en-nota", de: "noticia", a: "lugar", tipo: "directo", que: "Las universidades y centros que nombra.", vuelve: "Las noticias donde sale.", tabla: "lugar_noticias", cabos: { art: "articulos.id" },
    ida: "SELECT lugar AS id, 1 AS n FROM lugar_noticias WHERE art = ?1", vuelta: "SELECT art AS id, 1 AS n FROM lugar_noticias WHERE lugar = ?1 ORDER BY t DESC" },
  { k: "estudio-en-nota", de: "noticia", a: "paper", tipo: "directo", que: "El estudio del que habla, explicado en español.", vuelve: "Las noticias que cuentan ese mismo estudio.", tabla: "paper_noticias", cabos: { paper: "papers.id", art: "articulos.id" },
    ida: "SELECT paper AS id, 1 AS n FROM paper_noticias WHERE art = ?1", vuelta: "SELECT art AS id, 1 AS n FROM paper_noticias WHERE paper = ?1 ORDER BY t DESC" },
  { k: "ronda-en-nota", de: "noticia", a: "ronda", tipo: "directo", que: "La ronda de inversión que publicó.", vuelve: "Los medios que la publicaron.", tabla: "ronda_notas", cabos: { ronda: "rondas.id", art: "articulos.id" },
    ida: "SELECT DISTINCT ronda AS id, 1 AS n FROM ronda_notas WHERE art = ?1", vuelta: "SELECT DISTINCT art AS id, 1 AS n FROM ronda_notas WHERE ronda = ?1" },
  { k: "medio-pais", de: "medio", a: "pais", tipo: "calculado", que: "Desde qué país escribe.", vuelve: "Los medios de ese país.", cuenta: "SELECT COUNT(*) AS n FROM medios WHERE pais <> ''",
    ida: "SELECT pais AS id, 1 AS n FROM medios WHERE dominio = ?1", vuelta: (db, id, n) => filas(db.prepare(`SELECT dominio AS id, total AS n FROM medios WHERE pais = ? ORDER BY total DESC LIMIT ${n}`).bind(ccDeSlug(id))) },
  { k: "paper-tema", de: "paper", a: "tpaper", tipo: "directo", que: "De qué campo es.", vuelve: "Sus papers.", tabla: "papers_tema", cabos: { id: "papers.id" }, ida: "SELECT tema AS id, 1 AS n FROM papers_tema WHERE id = ?1", vuelta: "SELECT id, 1 AS n FROM papers_tema WHERE tema = ?1 ORDER BY dia DESC" },
  { k: "paper-autor", de: "paper", a: "autor", tipo: "directo", que: "Quién lo firma.", vuelve: "Todos sus papers.", tabla: "papers_autores", cabos: { paper: "papers.id" }, ida: "SELECT slug AS id, 1 AS n FROM papers_autores WHERE paper = ?1 ORDER BY orden", vuelta: "SELECT paper AS id, 1 AS n FROM papers_autores WHERE slug = ?1" },
  { k: "paper-lugar", de: "paper", a: "lugar", tipo: "calculado", que: "Dónde se hizo.", vuelve: "Sus papers, explicados.", cuenta: () => `SELECT COUNT(*) AS n FROM papers p, json_each(p.lugares) j WHERE ${PAPER()}`,
    ida: (db, id) => filas(db.prepare("SELECT j.value AS v FROM papers p, json_each(p.lugares) j WHERE p.id = ?").bind(id)).then((r) => r.map((x) => ({ id: lugarSlug(x.v), n: 1 })).filter((x) => LUGAR.has(x.id))),
    vuelta: (db, id, n) => filas(db.prepare(`SELECT p.id, 1 AS n FROM papers p, json_each(p.lugares) j WHERE j.value = ? AND ${PAPER()} ORDER BY p.fecha DESC LIMIT ${n}`).bind(LUGAR.get(id)?.nombre || "")) },
  { k: "paper-cita", de: "paper", a: "paper", tipo: "directo", que: "Los papers en los que se apoya y los que se apoyan en él.", vuelve: "", tabla: "papers_citas", cabos: { paper: "papers.id" }, cuenta: "SELECT COUNT(*) AS n FROM papers_citas c JOIN papers p ON p.doi = c.doi",
    ida: "SELECT x.id, 1 AS n FROM papers_citas c JOIN papers x ON x.doi = c.doi WHERE c.paper = ?1 UNION SELECT c.paper, 1 FROM papers_citas c WHERE c.doi = (SELECT doi FROM papers WHERE id = ?1 AND doi <> '')" },
  { k: "uni-sector", de: "unicornio", a: "sector", tipo: "calculado", que: "A qué se dedica.", vuelve: "Los unicornios de ese sector.", cuenta: "SELECT COUNT(*) AS n FROM unicornios WHERE estado = 'listo' AND sector <> 'Otro'",
    ida: "SELECT sector AS id, 1 AS n FROM unicornios WHERE id = ?1 AND sector <> 'Otro'", vuelta: "SELECT id, 1 AS n FROM unicornios WHERE sector = ?1 AND estado = 'listo' ORDER BY fecha DESC" },
  { k: "uni-pais", de: "unicornio", a: "pais", tipo: "calculado", que: "De dónde es.", vuelve: "Los unicornios de ese país.", cuenta: "SELECT COUNT(*) AS n FROM unicornios WHERE estado = 'listo' AND pais <> ''",
    ida: "SELECT pais AS id, 1 AS n FROM unicornios WHERE id = ?1", vuelta: `SELECT u.id, 1 AS n FROM unicornios u WHERE u.estado = 'listo' AND ${DE_PAIS} ORDER BY u.usd DESC` },
  { k: "uni-anio", de: "unicornio", a: "anio", tipo: "calculado", que: "Cuándo llegó a los mil millones.", vuelve: "Los que llegaron ese año.", cuenta: "SELECT COUNT(*) AS n FROM unicornios WHERE estado = 'listo' AND fecha <> ''",
    ida: "SELECT substr(fecha, 1, 4) AS id, 1 AS n FROM unicornios WHERE id = ?1", vuelta: "SELECT id, 1 AS n FROM unicornios WHERE estado = 'listo' AND fecha >= ?1 AND fecha < CAST(CAST(?1 AS INTEGER) + 1 AS TEXT) ORDER BY usd DESC" },
  { k: "uni-fondo", de: "unicornio", a: "fondo", tipo: "directo", que: "Quién le puso dinero.", vuelve: "Los unicornios donde invirtió.", tabla: "unicornio_fondos", cabos: { unicornio: "unicornios.id", fondo: "fondos.id" },
    ida: "SELECT fondo AS id, 1 AS n FROM unicornio_fondos WHERE unicornio = ?1 ORDER BY lidera DESC", vuelta: "SELECT x.unicornio AS id, 1 AS n FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' WHERE x.fondo = ?1 ORDER BY u.usd DESC" },
  { k: "uni-ronda", de: "unicornio", a: "ronda", tipo: "calculado", que: "Sus rondas recientes en las noticias.", vuelve: "La ficha de la empresa que levantó el dinero.", cuenta: `SELECT COUNT(*) AS n FROM rondas r JOIN unicornios u ON ${RONDA_UNI}`,
    ida: `SELECT r.id, 1 AS n FROM unicornios u JOIN rondas r ON ${RONDA_UNI} WHERE u.id = ?1 ORDER BY r.fecha DESC`, vuelta: `SELECT u.id, 1 AS n FROM rondas r JOIN unicornios u ON ${RONDA_UNI} WHERE r.id = ?1` },
  { k: "fondo-ronda", de: "fondo", a: "ronda", tipo: "directo", que: "Las rondas donde entró.", vuelve: "Quién puso el dinero.", tabla: "ronda_fondos", cabos: { ronda: "rondas.id", fondo: "fondos.id" },
    ida: "SELECT x.ronda AS id, 1 AS n FROM ronda_fondos x JOIN rondas r ON r.id = x.ronda WHERE x.fondo = ?1 ORDER BY r.fecha DESC", vuelta: "SELECT fondo AS id, 1 AS n FROM ronda_fondos WHERE ronda = ?1 ORDER BY lidera DESC" },
  { k: "fondo-pais", de: "fondo", a: "pais", tipo: "calculado", que: "Dónde tiene su sede.", vuelve: "Los inversionistas con sede ahí.", cuenta: "SELECT COUNT(*) AS n FROM fondos WHERE sede LIKE '%, %'",
    ida: (db, id) => filas(db.prepare("SELECT sede FROM fondos WHERE id = ?").bind(id)).then((r) => r.map((x) => ({ id: String(x.sede || "").split(", ").pop(), n: 1 }))), vuelta: `SELECT f.id, f.unicornios AS n FROM fondos f WHERE ${SEDE} AND f.unicornios > 0 ORDER BY f.unicornios DESC` },
  { k: "lugar-pais", de: "lugar", a: "pais", tipo: "calculado", que: "En qué país está.", vuelve: "Sus universidades y centros.", cuenta: async () => LUGARES.length,
    ida: cods((id) => [String(LUGAR.get(id)?.pais || "").toUpperCase()]), vuelta: cods((id) => LUGARES.filter((l) => l[4].toUpperCase() === ccDeSlug(id)).map((l) => lugarSlug(l[1]))) },

  { k: "tema-tpaper", de: "tema", a: "tpaper", tipo: "escrito", que: "Lo que la ciencia dice de ese tema.", vuelve: "Lo que se publica de ese campo en las noticias.", cuenta: async () => Object.values(X).reduce((n, x) => n + deP(x).length, 0), ida: cods((id) => deP(X[id])), vuelta: cods(temasDePaper) },
  { k: "tema-sector", de: "tema", a: "sector", tipo: "escrito", que: "Las empresas de ese tema.", vuelve: "Las noticias de ese sector.", cuenta: async () => Object.values(X).reduce((n, x) => n + deS(x).length, 0), ida: cods((id) => deS(X[id]).map(slugSector)), vuelta: cods((id) => temasDeSector(SECTOR.get(id))) },
  { k: "tema-pais", de: "tema", a: "pais", tipo: "escrito", que: "El país del que habla.", vuelve: "Las noticias de ese país.", cuenta: async () => Object.values(X).filter((x) => x.pais).length, ida: cods((id) => [X[id]?.pais]), vuelta: cods((id) => Object.keys(X).filter((k) => ccDe(X[k].pais) === ccDeSlug(id))) },
  { k: "tema-ficha", de: "tema", a: "unicornio", tipo: "escrito", que: "La ficha de la empresa de la que trata.", vuelve: "El tema que la sigue.", cuenta: async () => Object.values(X).filter((x) => x.e).length, ida: cods((id) => [X[id]?.e]), vuelta: cods((id) => Object.keys(X).filter((k) => X[k].e === id)) },
  { k: "tpaper-sector", de: "tpaper", a: "sector", tipo: "diagonal", por: "tema", que: "Las empresas que trabajan en ese campo.", vuelve: "La ciencia detrás de ese sector.", ida: cods((id) => sectoresDePaper(id).map(slugSector)), vuelta: cods((id) => papersDeSector(SECTOR.get(id))) },

  { k: "uni-uni", de: "unicornio", a: "unicornio", tipo: "diagonal", por: "fondo", que: "Las empresas con las que comparte más inversionistas.", vuelve: "",
    ida: "SELECT b.unicornio AS id, COUNT(*) AS n FROM unicornio_fondos a JOIN unicornio_fondos b ON b.fondo = a.fondo AND b.unicornio <> ?1 JOIN unicornios u ON u.id = b.unicornio AND u.estado = 'listo' WHERE a.unicornio = ?1 GROUP BY 1 HAVING n >= 3 ORDER BY n DESC, u.usd DESC" },
  { k: "fondo-fondo", de: "fondo", a: "fondo", tipo: "diagonal", por: "unicornio", que: "Con quién coincide más.", vuelve: "", ida: "SELECT b.fondo AS id, COUNT(*) AS n FROM unicornio_fondos a JOIN unicornio_fondos b ON b.unicornio = a.unicornio AND b.fondo <> ?1 WHERE a.fondo = ?1 GROUP BY 1 HAVING n > 1 ORDER BY n DESC" },
  { k: "fondo-sector", de: "fondo", a: "sector", tipo: "diagonal", por: "unicornio", que: "En qué invierte.", vuelve: "Quién invierte más en ese sector.",
    ida: "SELECT u.sector AS id, COUNT(*) AS n FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' AND u.sector <> 'Otro' WHERE x.fondo = ?1 GROUP BY 1 ORDER BY n DESC", vuelta: "SELECT x.fondo AS id, COUNT(*) AS n FROM unicornios u JOIN unicornio_fondos x ON x.unicornio = u.id WHERE u.sector = ?1 AND u.estado = 'listo' GROUP BY 1 HAVING n > 1 ORDER BY n DESC" },
  { k: "fondo-invierte-pais", de: "fondo", a: "pais", tipo: "diagonal", por: "unicornio", que: "En qué países invierte.", vuelve: "Quién invierte más en las empresas de ese país.",
    ida: "SELECT u.pais AS id, COUNT(*) AS n FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' WHERE x.fondo = ?1 GROUP BY 1 ORDER BY n DESC", vuelta: `SELECT x.fondo AS id, COUNT(*) AS n FROM unicornios u JOIN unicornio_fondos x ON x.unicornio = u.id WHERE u.estado = 'listo' AND ${DE_PAIS} GROUP BY 1 HAVING n > 1 ORDER BY n DESC` },
  { k: "medio-uni", de: "medio", a: "unicornio", tipo: "diagonal", por: "noticia", que: "De qué empresas escribe más.", vuelve: "Qué medios la siguen más.",
    ida: () => `SELECT n.uni AS id, COUNT(*) AS n FROM articulos a JOIN unicornio_noticias n ON n.art = a.id WHERE a.dominio = ?1 AND a.publicado > ${Date.now() - RECIENTE} GROUP BY 1 ORDER BY n DESC`, vuelta: "SELECT a.dominio AS id, COUNT(*) AS n FROM unicornio_noticias n JOIN articulos a ON a.id = n.art WHERE n.uni = ?1 GROUP BY 1 ORDER BY n DESC" },
  { k: "reportero-uni", de: "reportero", a: "unicornio", tipo: "diagonal", por: "noticia", que: "De qué empresas escribe más.", vuelve: "Quién escribe más de ella.",
    ida: "SELECT n.uni AS id, COUNT(*) AS n FROM notas_reportero r JOIN unicornio_noticias n ON n.art = r.art WHERE r.reportero = ?1 GROUP BY 1 ORDER BY n DESC", vuelta: "SELECT r.reportero AS id, COUNT(*) AS n FROM unicornio_noticias n JOIN notas_reportero r ON r.art = n.art WHERE n.uni = ?1 GROUP BY 1 ORDER BY n DESC" },
  { k: "reportero-medio", de: "reportero", a: "medio", tipo: "diagonal", por: "noticia", que: "En qué medios escribe.", vuelve: "Quién escribe más ahí.",
    ida: "SELECT dominio AS id, COUNT(*) AS n FROM notas_reportero WHERE reportero = ?1 GROUP BY 1 ORDER BY n DESC", vuelta: "SELECT r.reportero AS id, COUNT(*) AS n FROM articulos a JOIN notas_reportero r ON r.art = a.id WHERE a.dominio = ?1 GROUP BY 1 ORDER BY n DESC" },
  { k: "tema-uni", de: "tema", a: "unicornio", tipo: "diagonal", por: "noticia", que: "Las empresas que más salen en sus noticias.", vuelve: "De qué temas son sus noticias.",
    ida: (db, id, n) => TEMAS_FINOS[id]
      ? filas(db.prepare(`SELECT n.uni AS id, COUNT(*) AS n FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid JOIN unicornio_noticias n ON n.art = a.id WHERE articulos_fts MATCH ? AND a.calidad >= 4 AND a.publicado > ? GROUP BY 1 ORDER BY n DESC LIMIT ${n}`).bind(consultaTema(id), Date.now() - RECIENTE))
      : filas(db.prepare(`SELECT n.uni AS id, COUNT(*) AS n FROM unicornio_noticias n JOIN articulos a ON a.id = n.art WHERE n.t > ? AND a.tema = ? GROUP BY 1 ORDER BY n DESC LIMIT ${n}`).bind(Date.now() - 30 * 864e5, id)),
    vuelta: "SELECT a.tema AS id, COUNT(*) AS n FROM unicornio_noticias n JOIN articulos a ON a.id = n.art WHERE n.uni = ?1 AND a.tema <> 'otros' GROUP BY 1 ORDER BY n DESC" },
  { k: "historia-tema", de: "historia", a: "tema", tipo: "calculado", que: "De qué trata.", vuelve: "Sus historias más recientes.", cuenta: "SELECT COUNT(*) AS n FROM historias_sitio WHERE estado = 'lista' AND tema IS NOT NULL",
    ida: "SELECT tema AS id, 1 AS n FROM historias_sitio WHERE slug = ?1 AND tema <> 'otros'", vuelta: "SELECT slug AS id, notas AS n FROM historias_sitio WHERE tema = ?1 AND estado = 'lista' ORDER BY ultima DESC" },
  { k: "historia-uni", de: "historia", a: "unicornio", tipo: "diagonal", por: "noticia", que: "Las empresas que más salen en ella.", vuelve: "Las historias donde sale esa empresa.",
    ida: "SELECT u.uni AS id, COUNT(*) AS n FROM historias_sitio h JOIN asunto_notas n ON n.asunto = h.asunto JOIN unicornio_noticias u ON u.art = n.art WHERE h.slug = ?1 GROUP BY 1 HAVING n > 1 ORDER BY n DESC", vuelta: "SELECT h.slug AS id, COUNT(*) AS n FROM unicornio_noticias u JOIN asunto_notas n ON n.art = u.art JOIN historias_sitio h ON h.asunto = n.asunto AND h.estado = 'lista' WHERE u.uni = ?1 GROUP BY 1 HAVING n > 1 ORDER BY MAX(u.t) DESC" },
  { k: "autor-autor", de: "autor", a: "autor", tipo: "diagonal", por: "paper", que: "Con quién firma.", vuelve: "", ida: "SELECT b.slug AS id, COUNT(*) AS n FROM papers_autores a JOIN papers_autores b ON b.paper = a.paper AND b.slug <> ?1 WHERE a.slug = ?1 GROUP BY 1 ORDER BY n DESC" },
  { k: "autor-lugar", de: "autor", a: "lugar", tipo: "diagonal", por: "paper", que: "Las instituciones de sus papers.", vuelve: "Quiénes más firman sus papers.",
    ida: (db, id) => filas(db.prepare("SELECT j.value AS v, COUNT(*) AS n FROM papers_autores a JOIN papers p ON p.id = a.paper, json_each(p.lugares) j WHERE a.slug = ? GROUP BY 1 ORDER BY n DESC").bind(id)).then((r) => r.map((x) => ({ id: lugarSlug(x.v), n: x.n }))),
    vuelta: (db, id, n) => filas(db.prepare(`SELECT a.slug AS id, COUNT(*) AS n FROM papers p, json_each(p.lugares) j JOIN papers_autores a ON a.paper = p.id WHERE j.value = ? AND ${PAPER()} GROUP BY 1 HAVING n >= 2 ORDER BY n DESC LIMIT ${n}`).bind(LUGAR.get(id)?.nombre || "")) },
  { k: "lugar-tpaper", de: "lugar", a: "tpaper", tipo: "diagonal", por: "paper", que: "En qué campos investiga más.", vuelve: "Quién investiga más en ese campo.",
    ida: (db, id, n) => filas(db.prepare(`SELECT t.tema AS id, COUNT(*) AS n FROM papers p, json_each(p.lugares) j JOIN papers_tema t ON t.id = p.id WHERE j.value = ? AND ${PAPER()} GROUP BY 1 ORDER BY n DESC LIMIT ${n}`).bind(LUGAR.get(id)?.nombre || "")),
    vuelta: (db, id, n) => filas(db.prepare(`SELECT j.value AS v, COUNT(*) AS n FROM papers_tema t JOIN papers p ON p.id = t.id AND ${PAPER()}, json_each(p.lugares) j WHERE t.tema = ? GROUP BY 1 ORDER BY n DESC LIMIT ${n}`).bind(id)).then((r) => r.map((x) => ({ id: lugarSlug(x.v), n: x.n }))) },
];
export const TIPOS = { directo: "guardado", calculado: "al momento", escrito: "equivalencia", diagonal: "diagonal" };
export const puente = (k) => PUENTES.find((p) => p.k === k);

// Caminar un puente: de una cosa a sus vecinas, ya con nombre y liga. alReves: en el otro sentido
export async function caminar(db, p, id, n = 12, alReves = false) {
  if (typeof p === "string") p = puente(p);
  const sal = alReves ? p.vuelta : p.ida, E = ENTIDADES[alReves ? p.a : p.de], Z = ENTIDADES[alReves ? p.de : p.a]; if (!sal) return [];
  const sql = typeof sal === "string" ? sal : sal.length ? null : sal();
  const r = sql ? await filas(db.prepare(`${sql} LIMIT ${n}`).bind(E.base ? E.base(id) : id)) : await sal(db, id, n);
  const van = new Map(); for (const x of r) for (const z of Z.id && !(await Z.nombres(db, [String(x.id)])).size ? Z.id(x.id) : [String(x.id)]) van.set(z, (van.get(z) || 0) + x.n);
  if (!van.size) return [];
  const nom = await Z.nombres(db, [...van.keys()]);
  return [...van].filter(([z]) => nom.has(z)).map(([z, c]) => ({ id: z, n: c, ...nom.get(z) }));
}
// Todo lo que toca a una cosa, puente por puente: lo que contesta /api/v1/cruces?de=unicornio&id=openai
export async function vecinos(db, de, id, n = 8) {
  const e = ENTIDADES[de]; if (!e) return null;
  const yo = (await e.nombres(db, [id])).get(id); if (!yo) return null;
  const van = PUENTES.flatMap((p) => [...(p.de === de ? [[p, false]] : []), ...(p.a === de && p.vuelta ? [[p, true]] : [])]);
  const r = await Promise.all(van.map(([p, rev]) => caminar(db, p, id, n, rev).catch((x) => { console.warn("cruces:", p.k, x?.message); return []; }).then((xs) => ({ puente: p.k, a: rev ? p.de : p.a, que: rev ? p.vuelve : p.que, tipo: p.tipo, son: xs }))));
  return { yo, puentes: r.filter((x) => x.son.length) };
}
