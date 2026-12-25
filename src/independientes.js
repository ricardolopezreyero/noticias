// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Descubrir medios chicos e independientes que hacen bien las cosas: de cada candidato se busca su feed, se traen sus
// notas recientes y el editor de la casa califica cada una con la misma regla de siempre (0 a 10). Las notas quedan en
// el almacén (las de 6 para arriba pueden entrar a una tanda) y el medio queda con su promedio para decidir si entra.
import { bajar, busqueda } from "./fuentes.js";
import { leerFeed, idDe, claveTitulo } from "./rss.js";
import { feedDe } from "./medios.js";
import { calificar, GUSTOS_DE_CASA, horaCara, pedirJSON } from "./ia.js";

const POR_VUELTA = 40, NOTAS = 15, DIAS = 120, CANDADO = 10 * 60e3;
// RLR · China y Asia (grupo «asia»): la meta es juntar unas mil notas buenas de tecnología, robots, fábricas e IA desde
// su mirada; por eso de cada medio se toman más notas por lectura, se relee más seguido y su tanda va aparte.
const ASIA = { notas: 40, releer: 3 * 3600e3 };
const TEMAS_ASIA = new Set(["tecnologia", "ia", "ciencia", "espacio", "energia", "autos", "negocios"]);
const esAsia = (c) => c.grupo === "asia";
const marcas = (n) => Array(n).fill("?").join(",");

async function evaluarUno(env, c, relectura = false) {
  const db = env.DB;
  let feed = c.feed, xml = feed ? await bajar(feed, 12000, 3_000_000) : "";
  let notas = leerFeed(xml, { n: c.nombre, t: c.tema, i: c.idioma });
  if (!notas.length) {
    let base = c.dominio; try { const u = new URL(c.home || "https://" + c.dominio); base = u.hostname + u.pathname.replace(/\/+$/, ""); } catch {}
    const f = await feedDe(base).catch(() => null);
    if (f?.feed) { feed = f.feed; xml = await bajar(feed, 12000, 3_000_000); notas = leerFeed(xml, { n: c.nombre, t: c.tema, i: c.idioma }); }
  }
  // Sin RSS propio: sus notas recientes desde el buscador de noticias (solo las que son de su sitio)
  if (!notas.length) {
    const b = busqueda(`site:${c.dominio}`, c.idioma === "es" ? "es" : "en", esAsia(c) ? c.pais : "");
    notas = leerFeed(await bajar(b.u, 12000, 2_000_000), { n: c.nombre, t: c.tema, i: c.idioma }).filter((n) => n.dominio === c.dominio || n.dominio.endsWith("." + c.dominio)).map((n) => ({ ...n, fuente: c.nombre }));
    if (notas.length) feed = b.u;
  }
  if (!notas.length) return db.prepare(`UPDATE medios_candidatos SET ${relectura ? "" : "estado = 'sin_feed', "}feed = COALESCE(?, feed), revisado = ?, tomado = 0 WHERE dominio = ?`).bind(feed || null, Date.now(), c.dominio).run();
  const ahora = Date.now();
  const recientes = notas.filter((n) => n.publicado && ahora - n.publicado < DIAS * 864e5).sort((a, b) => b.publicado - a.publicado);
  const toma = recientes.slice(0, esAsia(c) ? ASIA.notas : NOTAS);
  if (!toma.length) return db.prepare(`UPDATE medios_candidatos SET ${relectura ? "" : "estado = 'sin_notas', "}feed = ?, notas = ?, recientes = 0, revisado = ?, tomado = 0 WHERE dominio = ?`).bind(feed, notas.length, ahora, c.dominio).run();
  // Al almacén, como cualquier nota que llega (sin duplicar lo que ya está)
  for (const n of toma) { n.id = await idDe(n.url); n.clave = claveTitulo(n.titulo); }
  const ya = new Map((await db.prepare(`SELECT id, titulo, calidad FROM articulos WHERE id IN (${marcas(toma.length)})`).bind(...toma.map((n) => n.id)).all()).results.map((x) => [x.id, x]));
  const alta = db.prepare("INSERT OR IGNORE INTO articulos (id, url, titulo_orig, desc_orig, imagen, fuente, dominio, idioma, tema_medio, publicado, creado, clave, origen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const nuevas = toma.filter((n) => !ya.has(n.id));
  if (nuevas.length) await db.batch(nuevas.map((n) => alta.bind(n.id, n.url, n.titulo, n.desc || "", n.imagen || "", c.nombre, n.dominio, c.idioma || "", c.tema || "", n.publicado, ahora, n.clave, esAsia(c) ? "asia" : "independientes")));
  // El editor de la casa califica las que no tienen ficha
  const sinFicha = toma.filter((n) => !ya.get(n.id)?.titulo);
  const cal = new Map(toma.filter((n) => ya.get(n.id)?.titulo).map((n) => [n.id, ya.get(n.id).calidad ?? 5]));
  if (sinFicha.length) {
    const fichas = sinFicha.map((n) => ({ fuente: c.nombre, dominio: n.dominio, titulo_orig: n.titulo, desc_orig: n.desc, tema_medio: c.tema }));
    const r = await calificar(env, GUSTOS_DE_CASA, null, fichas, []).catch(() => null);
    if (!r) return db.prepare("UPDATE medios_candidatos SET intentos = intentos + 1, tomado = 0 WHERE dominio = ?").bind(c.dominio).run();
    const ficha = db.prepare("UPDATE articulos SET titulo = ?, resumen = ?, tema = ?, tono = ?, calidad = ?, pais = ? WHERE id = ? AND titulo IS NULL");
    const ords = [];
    await enEspanol(env, r);   // lo de China, Japón o Corea que el editor dejó en su idioma se traduce aquí, antes de publicarse
    sinFicha.forEach((n, i) => { const x = r[i]; if (!x) return; ords.push(ficha.bind(x.titulo, x.resumen, x.tema, x.tono, x.calidad, x.pais, n.id)); cal.set(n.id, x.calidad); n.t2 = x.titulo; n.tema2 = x.tema; });
    if (ords.length) await db.batch(ords);
  }
  const cs = toma.filter((n) => cal.has(n.id)).map((n) => ({ c: cal.get(n.id), t: n.t2 || ya.get(n.id)?.titulo || n.titulo }));
  const temaDe = new Map(sinFicha.map((n) => [n.id, n.tema2]));
  const prom = cs.length ? cs.reduce((s, x) => s + x.c, 0) / cs.length : 0;
  const n6 = cs.filter((x) => x.c >= 6).length, n7 = cs.filter((x) => x.c >= 7).length;
  // La misma vara que los medios que ya tenemos (su mediana: 43 % de sus notas con 6 o más, promedio 5.2):
  // entra si al menos 40 % de lo reciente es de 6 para arriba, con mínimo tres notas así, y su promedio es de 5 o más
  // En la relectura de un medio ya aceptado, su lugar no se mueve: solo se ponen al día sus números
  const aceptado = relectura ? c.aceptado : cs.length >= 3 && n6 >= 3 && n6 >= 0.4 * cs.length && prom >= 5 ? 1 : 0;
  // Lo suyo de 6 para arriba entra a la tanda de independientes, al frente de la fila (su resumen propio, en horario barato)
  if (aceptado) {
    const buenas = toma.filter((n) => (cal.get(n.id) ?? 0) >= 6);
    // En la de Asia, lo de tecnología, robots, IA, ciencia y energía va primero
    const orden = (n) => 10 - cal.get(n.id) + (esAsia(c) && !TEMAS_ASIA.has(temaDe.get(n.id) || c.tema) ? 2 : 0);
    if (buenas.length) await db.batch(buenas.map((n) => db.prepare("INSERT OR IGNORE INTO tandas (art, nombre, orden) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM articulos WHERE id = ? AND importante IS NULL)").bind(n.id, esAsia(c) ? "asia" : "independientes", orden(n), n.id)));
  }
  await db.prepare("UPDATE medios_candidatos SET estado = 'evaluado', feed = ?, notas = ?, recientes = ?, prom = ?, n6 = ?, n7 = ?, ejemplos = ?, aceptado = ?, revisado = ?, tomado = 0 WHERE dominio = ?")
    .bind(feed, notas.length, recientes.length, Math.round(prom * 10) / 10, n6, n7, JSON.stringify(cs.sort((a, b) => b.c - a.c).slice(0, 6).map((x) => [x.c, x.t])), aceptado, Date.now(), c.dominio).run();
}

// Los ya aceptados se releen cada seis horas: lo nuevo que publicaron entra al almacén con su calidad
const RELEER = 6 * 3600e3;
export async function leerIndependientes(env) {
  if (horaCara()) return 0;
  const ahora = Date.now();
  const r = await env.DB.prepare("SELECT * FROM medios_candidatos WHERE aceptado = 1 AND revisado < (CASE WHEN grupo = 'asia' THEN ? ELSE ? END) AND tomado < ? ORDER BY revisado LIMIT ?").bind(ahora - ASIA.releer, ahora - RELEER, ahora - CANDADO, POR_VUELTA).all().catch(() => ({ results: [] }));
  if (!r.results.length) return 0;
  await env.DB.prepare(`UPDATE medios_candidatos SET tomado = ? WHERE dominio IN (${marcas(r.results.length)})`).bind(ahora, ...r.results.map((c) => c.dominio)).run();
  for (const x of await Promise.allSettled(r.results.map((c) => evaluarUno(env, c, true)))) if (x.status === "rejected") console.warn("independientes:", x.reason?.message || x.reason);
  return r.results.length;
}

// El reloj: de seis en seis, solo cuando DeepSeek cobra la mitad
export async function evaluarCandidatos(env) {
  if (horaCara()) return 0;
  const ahora = Date.now();
  const r = await env.DB.prepare("SELECT * FROM medios_candidatos WHERE estado = 'pendiente' AND intentos < 3 AND tomado < ? LIMIT ?").bind(ahora - CANDADO, POR_VUELTA).all().catch(() => ({ results: [] }));
  if (!r.results.length) return 0;
  await env.DB.prepare(`UPDATE medios_candidatos SET tomado = ? WHERE dominio IN (${marcas(r.results.length)})`).bind(ahora, ...r.results.map((c) => c.dominio)).run();
  const s = await Promise.allSettled(r.results.map((c) => evaluarUno(env, c)));
  for (const x of s) if (x.status === "rejected") console.warn("independientes:", x.reason?.message || x.reason);
  return r.results.length;
}

// RLR · en español siempre: si un título o resumen trae chino, japonés o coreano, se traduce; si no se puede, no se publica
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const SIS_ES = "Traduce al español de México, claro y periodístico, cada título y resumen de noticia (vienen en chino, japonés o coreano). Conserva cifras y datos. NUNCA dejes caracteres chinos, japoneses ni coreanos: cada empresa, marca, producto o persona va con su nombre conocido en inglés o, si no lo tiene, en pinyin o romanización (火山引擎 = Volcano Engine, 豆包 = Doubao, 小米 = Xiaomi, 江淮汽车 = JAC Motors, 尊界 = Maextro, 奥链 = Aolian). Aunque el texto ya esté casi todo en español, devuélvelo completo y sin esos caracteres. Título de máximo 110 caracteres, sin punto final; resumen de 1 o 2 frases. Responde solo JSON: {\"n\": [{\"t\": \"título\", \"r\": \"resumen\"}, ...]} en el mismo orden.";
async function enEspanol(env, fichas) {
  const malas = (fichas || []).map((x, i) => [x, i]).filter(([x]) => x && (CJK.test(x.titulo || "") || CJK.test(x.resumen || "")));
  if (!malas.length) return 0;
  const o = await pedirJSON(env, SIS_ES, malas.map(([x], k) => `${k + 1}. ${x.titulo}\n${x.resumen || ""}`).join("\n\n"), { tokens: 120 + malas.length * 160, ms: 60000 }).catch(() => null);
  malas.forEach(([x], k) => {
    const y = o?.n?.[k];
    if (y?.t && !CJK.test(y.t) && !CJK.test(y.r || "")) { x.titulo = String(y.t).slice(0, 140); x.resumen = String(y.r || "").slice(0, 600); }
    else fichas[fichas.indexOf(x)] = null;   // sin traducción no sale
  });
  return malas.length;
}
// Las que ya estaban guardadas en otro idioma (20 por vuelta, fuera de horas caras)
export async function retraducir(env) {
  const db = env.DB;
  const r = (await db.prepare("SELECT id, titulo, resumen FROM articulos WHERE publicado > ? AND (titulo GLOB '*[一-鿿]*' OR resumen GLOB '*[一-鿿]*' OR titulo GLOB '*[ぁ-ヿ]*' OR titulo GLOB '*[가-힯]*') LIMIT 20").bind(Date.now() - 12 * 864e5).all().catch(() => ({ results: [] }))).results;
  if (!r.length) return 0;
  const fichas = r.map((x) => ({ titulo: x.titulo, resumen: x.resumen }));
  await enEspanol(env, fichas);
  const ords = [];
  r.forEach((x, i) => { const f = fichas[i]; if (f) ords.push(db.prepare("UPDATE articulos SET titulo = ?, resumen = ? WHERE id = ?").bind(f.titulo, f.resumen, x.id)); });
  if (ords.length) await db.batch(ords);
  return ords.length;
}
