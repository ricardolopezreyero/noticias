// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Lo que cada persona enseña con el uso: el corazón, lo que abre y la tachita. Se guarda para siempre con su titular,
// mueve el orden de su feed y, en cada recarga, se vuelve frases para buscarle más de lo que le gustó.
import { aprender, PORTADA } from "./puntaje.js";
import { aprenderDe } from "./ia.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
export const TIPOS = { corazon: 1, clic: 2, quitada: -1 };

// RLR · anotar (o borrar, si la deshizo) una señal
export async function senal(env, quien, art, tipo, si = true) {
  if (!quien || quien === PORTADA) return;
  const db = env.DB;
  if (!si) return db.prepare("DELETE FROM senales WHERE quien = ? AND art = ? AND tipo = ?").bind(quien, art, tipo).run();
  return db.prepare(`INSERT INTO senales (quien, art, tipo, titulo, tema, dominio, creado) SELECT ?, id, ?, COALESCE(titulo, titulo_orig), COALESCE(tema, ''), COALESCE(dominio, ''), ? FROM articulos WHERE id = ?
    ON CONFLICT (quien, art, tipo) DO UPDATE SET creado = excluded.creado`).bind(quien, tipo, Date.now(), art).run();
}

// El modelo de la persona: sus señales de siempre (las 900 más recientes) y lo que dejó pasar estos días
export async function modeloDe(env, quien, ahora = Date.now()) {
  if (!quien) return null;
  const db = env.DB;
  const [s, pasadas] = await Promise.all([
    db.prepare("SELECT tipo, titulo, tema, dominio, creado FROM senales WHERE quien = ? ORDER BY creado DESC LIMIT 900").bind(quien).all(),
    db.prepare("SELECT 0 AS tipo, a.titulo, a.tema, a.dominio, u.creado FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND u.visto = 1 AND u.voto = 0 AND u.clic = 0 AND a.titulo IS NOT NULL ORDER BY u.creado DESC LIMIT 300").bind(quien).all(),
  ]);
  return aprender(s.results.concat(pasadas.results), ahora);
}

// Lo que se quitó con la tachita estos días: la misma noticia contada por otro medio tampoco vuelve
export async function quitadasDe(env, quien, dias = 7) {
  if (!quien) return [];
  return (await env.DB.prepare("SELECT titulo FROM senales WHERE quien = ? AND tipo = -1 AND creado > ? ORDER BY creado DESC LIMIT 120").bind(quien, Date.now() - dias * 864e5).all()).results.map((x) => x.titulo);
}

export async function cuentasDe(env, quien) {
  const r = await env.DB.prepare("SELECT tipo, COUNT(*) AS n FROM senales WHERE quien = ? GROUP BY tipo").bind(quien || "nadie").all();
  const c = { favoritas: 0, abiertas: 0, quitadas: 0 };
  for (const x of r.results) { if (x.tipo === 1) c.favoritas = x.n; else if (x.tipo === 2) c.abiertas = x.n; else if (x.tipo === -1) c.quitadas = x.n; }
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
  const [ya, total] = await Promise.all([aprendizajeDe(env, quien), db.prepare("SELECT COUNT(*) AS n FROM senales WHERE quien = ? AND tipo IN (1, 2, -1)").bind(quien).first()]);
  const n = total?.n || 0;
  if (n < 3) return ya;
  if (ya && (n - (ya.senales || 0) < 3) && ahora - (ya.cambiado || 0) < 864e5) return ya;
  if (ya && n === ya.senales) return ya;
  const r = await db.prepare("SELECT tipo, titulo FROM senales WHERE quien = ? ORDER BY creado DESC LIMIT 120").bind(quien).all();
  const votos = { si: [], abrio: [], no: [] };
  for (const x of r.results) (x.tipo === 1 ? votos.si : x.tipo === 2 ? votos.abrio : votos.no).push(x.titulo);
  votos.si = votos.si.slice(0, 25); votos.abrio = votos.abrio.slice(0, 20); votos.no = votos.no.slice(0, 20);
  const nuevo = await aprenderDe(env, gustos, votos).catch(() => null);
  if (!nuevo) return ya;
  await db.prepare("INSERT INTO aprendizaje (quien, datos, senales, cambiado) VALUES (?, ?, ?, ?) ON CONFLICT (quien) DO UPDATE SET datos = excluded.datos, senales = excluded.senales, cambiado = excluded.cambiado").bind(quien, JSON.stringify(nuevo), n, ahora).run();
  return { ...nuevo, senales: n, cambiado: ahora };
}
