// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La claridad: qué hace de verdad la gente aquí. Qué leen completo y qué cierran, de dónde llega quien sí lee,
// hasta dónde bajan, dónde tocan, dónde se atoran, por dónde pasan y qué tan bien acierta el orden. Solo para el tablero privado.
// Se arma con uso_visitas, uso_eventos y lecturas; no guarda pantallas ni lo que alguien escribe.
// ─────────────────────────────────────────────────────────────────────────────
import { TEMAS } from "./fuentes.js";
import { nombreMedio } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE"; // firma de autoría
const DIA = 864e5, LOCAL = -6 * 3600, LEYO = 3500;   // menos de tres segundos y medio no es leer: es asomarse
// Con pocos lectores el puntaje se queda cerca de la mitad: una sola lectura perfecta no hace a una nota la mejor
const parejo = (n, c) => Math.round((n * c + 4 * 45) / (n + 4));

export async function claridad(env, dias = 30, todos = false) {
  const db = env.DB, ahora = Date.now(), largo = Math.max(1, Math.min(400, dias)) * DIA, desde = ahora - largo;
  const G = todos ? "" : "AND ajena = 0", GL = todos ? "" : "AND l.quien NOT IN (SELECT quien FROM uso_visitas WHERE ajena > 0 AND quien IS NOT NULL)", GE = todos ? "" : "AND v.ajena = 0";
  const l = async (sql, ...a) => (await db.prepare(sql).bind(...a).all()).results, uno = (sql, ...a) => db.prepare(sql).bind(...a).first();
  const cuenta = (a, b) => uno(`SELECT COUNT(*) AS n, COUNT(DISTINCT quien) AS personas, SUM(completa) AS completas, SUM(ms) AS ms, AVG(calif) AS calif, AVG(avance) AS avance, SUM(compartio) AS compartio, SUM(fuente) AS fuente FROM lecturas l WHERE l.ultima > ? AND l.ultima <= ? AND l.ms >= ${LEYO} ${GL}`, a, b);
  const [total, antes, notas, temas, vistas, canales, baja, atoros, donde, puntos, orden, dia, pasos, tercera] = await Promise.all([
    cuenta(desde, ahora), cuenta(desde - largo, desde),
    l(`SELECT l.tipo, l.id, COUNT(*) AS n, SUM(l.ms >= ${LEYO}) AS leyeron, SUM(l.completa) AS completas, AVG(l.ms) AS ms, AVG(l.avance) AS avance, AVG(l.calif) AS calif, SUM(l.compartio) AS compartio, SUM(l.fuente) AS fuente, MAX(l.tema) AS tema,
      COALESCE(MAX(a.titulo), MAX(h.titulo), MAX(p.titulo), MAX(u.empresa)) AS titulo, MAX(a.fuente) AS medio, MAX(a.dominio) AS dominio
      FROM lecturas l LEFT JOIN articulos a ON l.tipo = 'noticia' AND a.id = l.id LEFT JOIN historias_sitio h ON l.tipo = 'historia' AND h.slug = l.id LEFT JOIN papers p ON l.tipo = 'paper' AND p.id = l.id LEFT JOIN unicornios u ON l.tipo = 'unicornio' AND u.id = l.id
      WHERE l.ultima > ? ${GL} GROUP BY l.tipo, l.id ORDER BY SUM(l.calif) DESC LIMIT 400`, desde),
    l(`SELECT l.tema AS k, COUNT(*) AS n, SUM(l.completa) AS completas, AVG(l.ms) AS ms, AVG(l.calif) AS calif, COUNT(DISTINCT l.quien) AS personas FROM lecturas l WHERE l.tipo = 'noticia' AND l.ultima > ? AND l.tema <> '' ${GL} GROUP BY 1`, desde),
    l(`SELECT a.tema AS k, COUNT(*) AS n FROM uso_eventos e JOIN uso_visitas v ON v.id = e.visita JOIN articulos a ON a.id = e.art WHERE e.tipo = 'vio' AND e.t > ? ${GE} GROUP BY 1`, desde),
    l(`SELECT COALESCE(llego, 'sin-dato') AS k, COUNT(*) AS visitas, COUNT(DISTINCT COALESCE(correo, 'e:' || equipo)) AS personas, SUM(leidas > 0 OR abiertas > 0 OR lector > 0) AS leyeron, SUM(leidas) AS leidas, AVG(visible_ms) AS ms, SUM(visible_ms < 5000 AND clics = 0) AS rebote, SUM(COALESCE(donde, 'app') = 'sitio') AS sitio
      FROM uso_visitas WHERE inicio > ? ${G} GROUP BY 1 ORDER BY visitas DESC LIMIT 24`, desde),
    l(`SELECT l.tipo || CASE WHEN l.tipo = 'noticia' THEN ':' || COALESCE(l.donde, 'app') ELSE '' END AS k, COUNT(*) AS n, SUM(l.avance >= 25) AS a25, SUM(l.avance >= 50) AS a50, SUM(l.avance >= 75) AS a75, SUM(l.avance >= 95) AS a95, SUM(l.completa) AS completas FROM lecturas l WHERE l.ultima > ? ${GL} GROUP BY 1 ORDER BY n DESC`, desde),
    l(`SELECT e.tipo AS tipo, e.que AS k, COUNT(*) AS n, COUNT(DISTINCT e.visita) AS visitas, MAX(e.t) AS ultima, MAX(COALESCE(v.donde, 'app')) AS donde FROM uso_eventos e JOIN uso_visitas v ON v.id = e.visita WHERE e.tipo IN ('vacio', 'furia', 'regreso', 'error') AND e.t > ? ${GE} GROUP BY 1, 2 ORDER BY (e.tipo = 'error') DESC, (e.tipo = 'furia') DESC, n DESC LIMIT 40`, desde),
    uno(`SELECT SUM(COALESCE(donde, 'app') = 'app') AS app, SUM(donde = 'sitio') AS sitio, COUNT(*) AS n FROM uso_visitas WHERE inicio > ? ${G}`, desde),
    l(`SELECT CASE WHEN v.tipo = 'telefono' THEN 'telefono' ELSE 'computadora' END AS eq, COALESCE(v.donde, 'app') AS donde, MIN(11, CAST(json_extract(e.extra, '$.x') / 8.334 AS INTEGER)) AS x, MIN(15, CAST(json_extract(e.extra, '$.y') / 6.25 AS INTEGER)) AS y, COUNT(*) AS n, SUM(e.tipo = 'vacio') AS vacios
      FROM uso_eventos e JOIN uso_visitas v ON v.id = e.visita WHERE e.tipo IN ('clic', 'vacio') AND e.t > ? AND json_valid(e.extra) AND json_type(e.extra, '$.x') IS NOT NULL ${GE} GROUP BY 1, 2, 3, 4`, desde),
    // El orden: de las tarjetas que ven en cada tramo de la lista, cuántas leen o abren
    l(`WITH v AS (SELECT DISTINCT v.quien AS quien, e.art AS art, CAST(COALESCE(CASE WHEN json_valid(e.extra) AND json_type(e.extra) = 'object' THEN json_extract(e.extra, '$.p') ELSE e.extra END, -1) AS INTEGER) AS pos, CASE WHEN json_valid(e.extra) AND json_type(e.extra) = 'object' THEN COALESCE(json_extract(e.extra, '$.d'), 0) ELSE 0 END AS d
        FROM uso_eventos e JOIN uso_visitas v ON v.id = e.visita WHERE e.tipo = 'vio' AND e.t > ? AND v.quien IS NOT NULL ${GE})
      SELECT CASE WHEN v.d = 1 THEN 'd' WHEN v.pos < 0 THEN 'x' WHEN v.pos < 10 THEN '1' WHEN v.pos < 20 THEN '2' WHEN v.pos < 40 THEN '3' ELSE '4' END AS k, COUNT(*) AS vistas, SUM(EXISTS (SELECT 1 FROM senales s WHERE s.quien = v.quien AND s.art = v.art AND (s.tipo IN (1, 2, 4) OR (s.tipo = 3 AND s.peso >= 1)))) AS leidas, SUM(EXISTS (SELECT 1 FROM senales s WHERE s.quien = v.quien AND s.art = v.art AND s.tipo = -1)) AS quitadas FROM v GROUP BY 1`, desde),
    l(`SELECT date(l.ultima / 1000 + ${LOCAL}, 'unixepoch') AS dia, COUNT(*) AS n, SUM(l.completa) AS completas, SUM(l.ms) AS ms FROM lecturas l WHERE l.ultima > ? AND l.ms >= ${LEYO} ${GL} GROUP BY 1 ORDER BY 1`, desde),
    l(`SELECT v.id, v.inicio, v.visible_ms, v.llego, v.tipo, v.ciudad, v.pais, v.entrada, v.salida, v.paginas, v.leidas, COALESCE(v.donde, 'app') AS donde, COALESCE(v.correo, 'e:' || v.equipo) AS k, v.nombre,
      (SELECT json_group_array(json_array(x.tipo, x.que, x.valor)) FROM (SELECT tipo, que, valor FROM uso_eventos e WHERE e.visita = v.id AND e.tipo IN ('pagina', 'leyo', 'abrir', 'favorita', 'quitar', 'compartir', 'buscar', 'filtro', 'seccion', 'gustos', 'sigue', 'furia', 'regreso', 'error') ORDER BY e.t LIMIT 14) x) AS pasos
      FROM uso_visitas v WHERE v.inicio > ? ${G.replace("ajena", "v.ajena")} AND v.visible_ms >= 5000 ORDER BY v.inicio DESC LIMIT 24`, desde),
    uno("SELECT COUNT(*) AS n, SUM(ajena = 1) AS robots, SUM(ajena = 2) AS casa FROM uso_visitas WHERE inicio > ?", desde),
  ]);
  const vio = new Map(vistas.map((x) => [x.k, x.n]));
  const fichas = notas.filter((x) => x.titulo).map((x) => ({ tipo: x.tipo, id: x.id, titulo: x.titulo, medio: x.dominio ? nombreMedio(x.medio, x.dominio) : "", tema: TEMAS[x.tema] || "", n: x.n, leyeron: x.leyeron, completas: x.completas, ms: Math.round(x.ms), avance: Math.round(x.avance), calif: Math.round(x.calif), puntaje: parejo(x.n, x.calif), compartio: x.compartio, fuente: x.fuente }));
  return {
    total, antes, donde, quienes: tercera, dia,
    mejores: fichas.filter((x) => x.leyeron > 0).sort((a, b) => b.puntaje - a.puntaje || b.n - a.n).slice(0, 25),
    cierran: fichas.filter((x) => x.n >= 2 && x.calif < 25).sort((a, b) => a.calif - b.calif || b.n - a.n).slice(0, 10),
    temas: temas.map((x) => ({ k: x.k, nombre: TEMAS[x.k] || x.k, vistas: vio.get(x.k) || 0, n: x.n, completas: x.completas, ms: Math.round(x.ms), calif: Math.round(x.calif), personas: x.personas })).concat([...vio].filter(([k]) => TEMAS[k] && !temas.some((t) => t.k === k)).map(([k, n]) => ({ k, nombre: TEMAS[k], vistas: n, n: 0, completas: 0, ms: 0, calif: 0, personas: 0 }))).sort((a, b) => b.n - a.n || b.vistas - a.vistas),
    canales, baja, atoros, puntos, orden, pasos: pasos.map((x) => ({ ...x, pasos: (() => { try { return JSON.parse(x.pasos || "[]"); } catch { return []; } })() })),
  };
}
