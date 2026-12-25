// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Lo que cada persona enseña con el uso: el corazón, lo que lee, lo que abre, lo que comparte y la tachita. Se guarda para siempre con su titular,
// mueve el orden de su feed y, en cada recarga, se vuelve frases para buscarle más de lo que le gustó.
import { aprender, PORTADA } from "./puntaje.js";
import { aprenderDe } from "./ia.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
export const TIPOS = { corazon: 1, clic: 2, leida: 3, compartida: 4, quitada: -1 };

// Lo que la persona pidió olvidar (clave → desde cuándo): lo que hizo antes con eso ya no cuenta. «no» es que no quiere que se aprenda
export async function olvidosDe(env, quien) {
  if (!quien) return new Map();
  return new Map((await env.DB.prepare("SELECT clave, creado FROM olvidos WHERE quien = ?").bind(quien).all().catch(() => ({ results: [] }))).results.map((x) => [x.clave, x.creado]));
}

// RLR · anotar (o borrar, si la deshizo) una señal
export async function senal(env, quien, art, tipo, si = true) {
  if (!quien || quien === PORTADA) return;
  const db = env.DB;
  if (!si) return db.prepare("DELETE FROM senales WHERE quien = ? AND art = ? AND tipo = ?").bind(quien, art, tipo).run();
  if ((await olvidosDe(env, quien)).has("no")) return;                    // pidió que no se aprenda de él
  return db.prepare(`INSERT INTO senales (quien, art, tipo, titulo, tema, dominio, creado, etiquetas) SELECT ?, id, ?, COALESCE(titulo, titulo_orig), COALESCE(tema, ''), COALESCE(dominio, ''), ?, etiquetas FROM articulos WHERE id = ?
    ON CONFLICT (quien, art, tipo) DO UPDATE SET creado = excluded.creado`).bind(quien, tipo, Date.now(), art).run();
}

// RLR · la lectura también es señal, y vale por lo que de verdad leyó (src/lectura.js le pone el peso). De un paper o un unicornio se aprende
// su tema y de qué habla; no tienen medio
export const DE_AREA = { "Computación e IA": "ia", "Astronomía y espacio": "espacio", "Medicina y salud": "salud", "Energía": "energia", "Ciencias sociales": "educacion", "Ingeniería y materiales": "tecnologia" };
export async function senalDeLectura(env, quien, tipo, id, peso, compartio) {
  if (!quien || quien === PORTADA) return;
  const db = env.DB, ahora = Date.now(), cola = "ON CONFLICT (quien, art, tipo) DO UPDATE SET creado = excluded.creado, peso = excluded.peso";
  const pon = async (t, p) => {
    if (tipo === "noticia") return db.prepare(`INSERT INTO senales (quien, art, tipo, titulo, tema, dominio, creado, peso, etiquetas) SELECT ?, id, ?, COALESCE(titulo, titulo_orig), COALESCE(tema, ''), COALESCE(dominio, ''), ?, ?, etiquetas FROM articulos WHERE id = ? ${cola}`).bind(quien, t, ahora, p, id).run();
    const x = tipo === "paper" ? await db.prepare("SELECT titulo, area AS tema FROM papers WHERE id = ?").bind(id).first() : tipo === "unicornio" ? await db.prepare("SELECT empresa AS titulo, 'negocios' AS tema FROM unicornios WHERE id = ?").bind(id).first() : await db.prepare("SELECT titulo, tema FROM historias_sitio WHERE slug = ?").bind(id).first();
    if (!x?.titulo) return;
    return db.prepare(`INSERT INTO senales (quien, art, tipo, titulo, tema, dominio, creado, peso) VALUES (?, ?, ?, ?, ?, '', ?, ?) ${cola}`).bind(quien, tipo[0] + ":" + id, t, x.titulo, tipo === "paper" ? DE_AREA[x.tema] || "ciencia" : x.tema || "", ahora, p).run();
  };
  await pon(TIPOS.leida, peso);
  if (compartio) await pon(TIPOS.compartida, null);
  if (tipo === "paper" && peso >= 1.5) await db.prepare("INSERT OR REPLACE INTO papers_senales (quien, id, tipo, creado) SELECT ?, id, 'leer', ? FROM papers WHERE id = ?").bind(quien, ahora, id).run();
}

// El modelo de la persona: sus señales de siempre (las 900 más recientes) y las tarjetas que vio estos días sin abrirlas, con cuánto se detuvo
export async function modeloDe(env, quien, ahora = Date.now()) {
  if (!quien) return null;
  const db = env.DB;
  const [s, pasadas, olvidos] = await Promise.all([
    db.prepare("SELECT art, tipo, peso, titulo, tema, dominio, etiquetas, creado FROM senales WHERE quien = ? ORDER BY creado DESC LIMIT 900").bind(quien).all(),
    db.prepare("SELECT u.art, 0 AS tipo, u.mirada, a.titulo, a.tema, a.dominio, a.etiquetas, u.creado FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND u.visto = 1 AND u.voto = 0 AND u.clic = 0 AND a.titulo IS NOT NULL ORDER BY u.creado DESC LIMIT 300").bind(quien).all(),
    olvidosDe(env, quien),
  ]);
  if (olvidos.has("no")) return null;
  return aprender(s.results.concat(pasadas.results), ahora, olvidos);
}

// Lo que se quitó con la tachita estos días: la misma noticia contada por otro medio tampoco vuelve
export async function quitadasDe(env, quien, dias = 7) {
  if (!quien) return [];
  return (await env.DB.prepare("SELECT titulo FROM senales WHERE quien = ? AND tipo = -1 AND creado > ? ORDER BY creado DESC LIMIT 120").bind(quien, Date.now() - dias * 864e5).all()).results.map((x) => x.titulo);
}

export async function cuentasDe(env, quien) {
  const r = await env.DB.prepare("SELECT tipo, COUNT(*) AS n FROM senales WHERE quien = ? GROUP BY tipo").bind(quien || "nadie").all();
  const c = { favoritas: 0, abiertas: 0, quitadas: 0, leidas: 0 };
  for (const x of r.results) { if (x.tipo === 1) c.favoritas = x.n; else if (x.tipo === 2) c.abiertas = x.n; else if (x.tipo === -1) c.quitadas = x.n; else if (x.tipo === 3) c.leidas = x.n; }
  return c;
}

export async function aprendizajeDe(env, quien) {
  const f = quien ? await env.DB.prepare("SELECT datos, senales, cambiado FROM aprendizaje WHERE quien = ?").bind(quien).first() : null;
  try { return f ? { ...JSON.parse(f.datos), senales: f.senales, cambiado: f.cambiado } : null; } catch { return null; }
}

// RLR · antes de cada recarga: si enseñó algo nuevo (3 señales o más, o ya pasó un día), el editor vuelve a leerlo.
// Así cada búsqueda apunta a lo que de verdad le gusta, sin dejar de traer lo demás importante.
export async function ponerAlDia(env, quien, gustos) {
  if (!quien || quien === PORTADA) return null;
  const db = env.DB, ahora = Date.now();
  const [ya, total] = await Promise.all([aprendizajeDe(env, quien), db.prepare("SELECT SUM(tipo IN (1, 2, 4, -1)) + SUM(tipo = 3 AND peso >= 2) / 2 AS n FROM senales WHERE quien = ?").bind(quien).first()]);
  const olvidos = await olvidosDe(env, quien); if (olvidos.has("no")) return null;
  const n = total?.n || 0;                                             // una lectura completa cuenta la mitad: con el uso normal no se sale a buscar de más
  if (n < 3) return ya;
  if (ya && (n - (ya.senales || 0) < 3) && ahora - (ya.cambiado || 0) < 864e5) return ya;
  if (ya && n === ya.senales) return ya;
  const r = await db.prepare("SELECT tipo, peso, titulo, tema, dominio, etiquetas, creado FROM senales WHERE quien = ? AND (tipo <> 3 OR peso >= 2) ORDER BY creado DESC LIMIT 120").bind(quien).all();
  r.results = r.results.filter((x) => !["t:" + x.tema, "d:" + x.dominio, ...String(x.etiquetas || "").split(",").map((e) => "e:" + e)].some((k) => olvidos.get(k) >= x.creado));   // lo que pidió olvidar
  const votos = { si: [], abrio: [], no: [] };
  for (const x of r.results) (x.tipo === 1 || x.tipo === 4 ? votos.si : x.tipo > 0 ? votos.abrio : votos.no).push(x.titulo);
  for (const k in votos) votos[k] = [...new Set(votos[k])];
  votos.si = votos.si.slice(0, 25); votos.abrio = votos.abrio.slice(0, 20); votos.no = votos.no.slice(0, 20);
  const nuevo = await aprenderDe(env, gustos, votos).catch(() => null);
  if (!nuevo) return ya;
  await db.prepare("INSERT INTO aprendizaje (quien, datos, senales, cambiado) VALUES (?, ?, ?, ?) ON CONFLICT (quien) DO UPDATE SET datos = excluded.datos, senales = excluded.senales, cambiado = excluded.cambiado").bind(quien, JSON.stringify(nuevo), n, ahora).run();
  return { ...nuevo, senales: n, cambiado: ahora };
}
