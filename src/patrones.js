// RLR · Noticias · CapitalTorreon · Las herramientas de la sala. Idea y dirección: Ing. Ricardo López Reyero.
// «Que las inteligencias artificiales en este cuarto puedan rápidamente encontrar patrones y dárselos de regreso a sus dueños».
// · archivo: TODO lo que se ha generado y se está generando (noticias y papers), con fechas, tema, medio y páginas
// · tendencia: cómo ha crecido o bajado algo, día por día, y en qué temas y medios aparece
// · patrones: lo que está subiendo ahora (palabras y frases que hoy aparecen mucho más que en la semana), con ejemplos
import { TEMAS } from "./fuentes.js";
import { visibleHasta } from "./sitios.js";
import { BASE, ATRIBUCION, notaPublica, paperPublico, COLS, FIRMA } from "./abierto.js";

const DIA = 864e5;
const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function fts(q) {
  const w = String(q || "").normalize("NFKC").replace(/["*^():{}]/g, " ").split(/\s+/).filter((x) => x.length >= 2).slice(0, 8);
  return w.length ? w.map((x) => '"' + x + '"*').join(" ") : "";
}
const fecha = (s, d) => { const t = Date.parse(s || ""); return Number.isFinite(t) ? t : d; };

// ── Todo el archivo ──
export async function archivo(env, q = {}) {
  const tipo = q.tipo === "papers" ? "papers" : "noticias", n = Math.min(50, Math.max(1, Number(q.n) || 20)), pagina = Math.max(1, Number(q.pagina) || 1), salto = (pagina - 1) * n;
  const desde = fecha(q.desde, 0), hasta = fecha(q.hasta, Date.now() + DIA), c = fts(q.q || q.consulta), db = env.DB;
  if (tipo === "papers") {
    const w = ["p.estado IN ('explicado','ilustrado','listo')", "p.dia >= ?", "p.dia <= ?"], a = [new Date(desde).toISOString().slice(0, 10), [new Date(hasta).toISOString().slice(0, 10), visibleHasta()].sort()[0]];
    const r = c ? await db.prepare(`SELECT p.* FROM papers_fts f JOIN papers p ON p.rowid = f.rowid WHERE papers_fts MATCH ? AND ${w.join(" AND ")} ORDER BY p.dia DESC LIMIT ${n + 1} OFFSET ${salto}`).bind(c, ...a).all()
      : await db.prepare(`SELECT p.* FROM papers p WHERE ${w.join(" AND ")} ORDER BY p.dia DESC, p.orden LIMIT ${n + 1} OFFSET ${salto}`).bind(...a).all();
    return { tipo, pagina, hay_mas: r.results.length > n, resultados: r.results.slice(0, n).map((p) => paperPublico(p)), regla: ATRIBUCION.regla };
  }
  const w = ["a.titulo IS NOT NULL", "a.publicado >= ?", "a.publicado <= ?"], a = [desde, hasta];
  if (TEMAS[q.tema]) { w.push("a.tema = ?"); a.push(q.tema); }
  if (q.medio) { w.push("a.dominio = ?"); a.push(String(q.medio).toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "")); }
  const orden = q.orden === "viejas" ? "a.publicado ASC" : "a.publicado DESC";
  const r = c ? await db.prepare(`SELECT ${COLS}, ${FIRMA} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND ${w.join(" AND ")} ORDER BY ${orden} LIMIT ${n + 1} OFFSET ${salto}`).bind(`{titulo resumen fuente} : (${c})`, ...a).all()
    : await db.prepare(`SELECT ${COLS}, ${FIRMA} FROM articulos a WHERE ${w.join(" AND ")} ORDER BY ${orden} LIMIT ${n + 1} OFFSET ${salto}`).bind(...a).all();
  return { tipo, pagina, hay_mas: r.results.length > n, siguiente: r.results.length > n ? pagina + 1 : null, resultados: r.results.slice(0, n).map((x) => notaPublica(x)), regla: ATRIBUCION.regla };
}

// ── La tendencia de algo: cuántas notas por día, en qué temas y en qué medios ──
export async function tendencia(env, q = {}) {
  const c = fts(q.q || q.consulta); if (!c) return { error: "q: dime qué seguir (una empresa, una persona, un tema…)" };
  const dias = Math.min(180, Math.max(3, Number(q.dias) || 30)), desde = Date.now() - dias * DIA, m = `{titulo resumen fuente} : (${c})`, db = env.DB;
  const base = `FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.publicado > ?`;
  const [porDia, porTema, porMedio] = await Promise.all([
    db.prepare(`SELECT date(a.publicado / 1000, 'unixepoch', '-6 hours') AS dia, COUNT(*) AS n ${base} GROUP BY dia ORDER BY dia`).bind(m, desde).all(),
    db.prepare(`SELECT a.tema AS k, COUNT(*) AS n ${base} GROUP BY a.tema ORDER BY n DESC LIMIT 8`).bind(m, desde).all(),
    db.prepare(`SELECT a.dominio AS k, MAX(a.fuente) AS nombre, COUNT(*) AS n ${base} GROUP BY a.dominio ORDER BY n DESC LIMIT 10`).bind(m, desde).all(),
  ]);
  const serie = porDia.results, total = serie.reduce((s, x) => s + x.n, 0);
  const mitad = Math.floor(serie.length / 2), antes = serie.slice(0, mitad).reduce((s, x) => s + x.n, 0), despues = serie.slice(mitad).reduce((s, x) => s + x.n, 0);
  const pico = serie.reduce((p, x) => (x.n > (p?.n || 0) ? x : p), null);
  const rumbo = !total ? "sin notas" : despues > antes * 1.3 ? "subiendo" : despues < antes * 0.7 ? "bajando" : "estable";
  return { consulta: q.q || q.consulta, dias, total, rumbo, pico, por_dia: serie, temas: porTema.results.map((x) => ({ tema: TEMAS[x.k] || x.k, n: x.n })), medios: porMedio.results.map((x) => ({ medio: String(x.nombre || x.k).split(" · ")[0], dominio: x.k, n: x.n })),
    resumen: total ? `«${q.q || q.consulta}»: ${total} notas en ${dias} días, ${rumbo}${pico ? `; el día con más fue ${pico.dia} (${pico.n})` : ""}.` : `No hay notas de «${q.q || q.consulta}» en ${dias} días.`, regla: ATRIBUCION.regla };
}

// ── Lo que está subiendo: palabras y frases que hoy salen mucho más que su promedio de la semana ──
const VACIAS = new Set(("de del la las el los un una unos unas y o a e en con por para sobre que como mas más su sus se lo le les al es son fue ser sera será ha han hay este esta estos estas ese esa eso " +
  "entre tras ante bajo desde hasta hacia durante contra sin según segun cuando donde porque pero tambien también ya muy todo todos toda todas cada otro otra otros otras mismo misma " +
  "nuevo nueva nuevos nuevas puede pueden hace hacen tiene tienen dice dicen dijo anuncia anuncian presenta lanza busca llega llegan sigue seguir primer primera primero dos tres " +
  "año años anos dia dias día días hoy semana mes meses millones mil millon millón dolares dólares pesos usd mxn euros parte casos caso forma vez veces gran grandes mayor menor mejor peor " +
  "the and for with from that this into over after about more new will says said " +
  "lunes martes miercoles jueves viernes sabado domingo enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre " +
  "amanece amanecer ambiente fresco fresca nubes nublado dispersas despejado soleado temperatura temperaturas pronostico clima calidad aire jornada hora horas manana tarde noche").split(" ").map(plano));
const palabras = (t) => plano(t).replace(/[^a-z0-9ñ\s-]/g, " ").split(/\s+/).filter((w) => w.length >= 4 && !VACIAS.has(w) && !/^\d+$/.test(w));
export async function patrones(env, ctx, q = {}) {
  const tema = TEMAS[q.tema] && q.tema !== "otros" ? q.tema : null, horas = Math.min(72, Math.max(6, Number(q.horas) || 24));
  const llave = new Request(`${BASE}/__patrones?v=2&t=${tema || ""}&h=${horas}`), cache = caches.default;
  const g = await cache.match(llave); if (g) return g.json();
  const ahora = Date.now(), corte = ahora - horas * 36e5, semana = ahora - 7 * DIA;
  const r = (await env.DB.prepare(`SELECT a.id, a.titulo, a.titulo_orig, a.tema, a.publicado, a.escrito, a.dominio, a.fuente, a.url, a.imagen, a.foto_v, a.lista FROM articulos a WHERE a.titulo IS NOT NULL AND a.publicado > ? ${tema ? "AND a.tema = ?" : ""} ORDER BY a.publicado DESC LIMIT 15000`).bind(semana, ...(tema ? [tema] : [])).all()).results;
  const hoy = new Map(), antes = new Map(), ejemplos = new Map();
  for (const a of r) {
    const w = palabras(a.titulo), claves = new Set([...w, ...w.slice(1).map((x, i) => w[i] + " " + x)]), reciente = a.publicado > corte;
    for (const k of claves) {
      const m = reciente ? hoy : antes; m.set(k, (m.get(k) || 0) + 1);
      if (reciente) { const e = ejemplos.get(k) || []; if (e.length < 3) { e.push(a); ejemplos.set(k, e); } }
    }
  }
  const diasAntes = Math.max(1, (corte - semana) / DIA), porDia = horas / 24;
  const subiendo = [...hoy].filter(([, n]) => n >= 4).map(([k, n]) => { const base = ((antes.get(k) || 0) / diasAntes) * porDia; return { k, n, base, fuerza: (n + 1) / (base + 1) }; })
    .filter((x) => x.fuerza >= 2.5).sort((a, b) => b.fuerza * Math.log(b.n + 1) - a.fuerza * Math.log(a.n + 1));
  // Una frase de dos palabras manda sobre sus palabras sueltas (no repetir «banco» si ya está «banco central»)
  const elegidas = [];
  for (const x of subiendo) { if (elegidas.length >= 15) break; if (elegidas.some((e) => e.k.includes(x.k) || x.k.includes(e.k))) continue; elegidas.push(x); }
  const porTema = new Map(); for (const a of r) if (a.publicado > corte) porTema.set(a.tema, (porTema.get(a.tema) || 0) + 1);
  const d = {
    tipo: "patrones", ventana: `últimas ${horas} horas contra el promedio de la semana`, tema: tema ? TEMAS[tema] : "todos", notas_en_la_ventana: r.filter((a) => a.publicado > corte).length,
    subiendo: elegidas.map((x) => ({ frase: x.k, notas: x.n, veces_su_promedio: Math.round(x.fuerza * 10) / 10, ejemplos: (ejemplos.get(x.k) || []).map((a) => { const o = notaPublica(a); return { titulo: o.titulo, liga: o.url, medio: o.fuente.medio }; }) })),
    temas: tema ? undefined : [...porTema].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ tema: TEMAS[k] || k, notas: n })),
    regla: ATRIBUCION.regla,
  };
  d.mensaje = d.subiendo.length ? `Lo que está subiendo (${d.ventana}):\n\n${d.subiendo.slice(0, 8).map((x, i) => `${i + 1}. «${x.frase}»: ${x.notas} notas, ${x.veces_su_promedio}× su promedio\n   ${x.ejemplos[0]?.titulo || ""}\n   ${x.ejemplos[0]?.liga || ""}`).join("\n")}\n\n— Noticias CapitalTorreon` : "Nada sube fuera de lo normal en este rato.";
  ctx?.waitUntil(cache.put(llave, new Response(JSON.stringify(d), { headers: { "content-type": "application/json", "cache-control": "max-age=900" } })));
  return d;
}
