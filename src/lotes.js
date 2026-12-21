// RLR · los lotes: cada edición del día es su propio lote (antes, cada recarga). Se ven las últimas tres (más la que se está armando)
// y cada una guarda lo suyo, en su orden: al volver a una, salen las mismas noticias.
export const A_LA_VISTA = 3;
export const EDICION = 100;      // noticias por edición, como máximo: las que pasan el corte, ni una de relleno

// Al lanzar (o unirse a) una recarga, su lote queda abierto con el número que sigue
export async function abrirLote(env, quien, inicio, total, dia = null) {
  if (!quien || !inicio) return;
  const db = env.DB, ya = await db.prepare("SELECT n FROM lotes WHERE quien = ? AND inicio = ?").bind(quien, inicio).first();
  if (ya) { if (dia) await db.prepare("UPDATE lotes SET dia = ? WHERE quien = ? AND n = ? AND dia IS NULL").bind(dia, quien, ya.n).run(); return; }
  const u = await db.prepare("SELECT MAX(n) AS n FROM lotes WHERE quien = ?").bind(quien).first();
  await db.prepare("INSERT OR IGNORE INTO lotes (quien, n, inicio, fin, creado, dia) VALUES (?, ?, ?, ?, ?, ?)").bind(quien, (u?.n || 0) + 1, inicio, inicio + (total || 300) * 1000, Date.now(), dia).run();
}

// ¿Ya tiene su edición de este día (armada o armándose)?
export const edicionDe = (env, quien, dia) => env.DB.prepare("SELECT n, ids IS NULL AS vivo FROM lotes WHERE quien = ? AND dia = ?").bind(quien, dia).first();

// Si la detuvo, su lote cierra ya
export const cerrarLote = (env, quien) => env.DB.prepare("UPDATE lotes SET fin = ? WHERE quien = ? AND ids IS NULL AND fin > ?").bind(Date.now(), quien, Date.now()).run();

const lista = (l) => { try { return JSON.parse(l.ids || "[]"); } catch { return []; } };

// Los lotes a la vista. El que ya terminó y sigue abierto se congela aquí: `miembros(previos)` arma sus noticias
export async function lotesDe(env, quien, miembros) {
  if (!quien) return [];
  const db = env.DB, ahora = Date.now();
  const r = (await db.prepare("SELECT n, inicio, fin, ids, total, nuevas, dia FROM lotes WHERE quien = ? ORDER BY n DESC LIMIT ?").bind(quien, A_LA_VISTA + 5).all()).results;
  for (const l of [...r].reverse()) {                     // de la más vieja a la más nueva: cada una se arma sin lo que ya salió en las anteriores
    if (l.ids != null || ahora < l.fin - 5000) continue;
    // Una edición deja fuera solo lo de las ediciones anteriores; una recarga vieja, lo de todos los lotes anteriores
    const previos = r.filter((x) => x.n < l.n && x.ids != null && (!l.dia || x.dia));
    const m = await miembros(previos.map(lista), l.dia);
    l.ids = JSON.stringify(m.ids); l.total = m.ids.length; l.nuevas = m.nuevas;
    await db.prepare("UPDATE lotes SET ids = ?, total = ?, nuevas = ? WHERE quien = ? AND n = ? AND ids IS NULL").bind(l.ids, l.total, l.nuevas, quien, l.n).run();
  }
  return r;
}

// Lo que el cliente necesita: las últimas tres congeladas y la que va corriendo
export function vistaLotes(r) {
  const vivo = r.find((l) => l.ids == null), hechos = r.filter((l) => l.ids != null).slice(0, A_LA_VISTA);
  return hechos.reverse().concat(vivo ? [vivo] : []).map((l) => ({ n: l.n, inicio: l.inicio, fin: l.fin, total: l.total, nuevas: l.nuevas, vivo: l.ids == null, dia: l.dia || "" }));
}

// Para armar el feed de un lote: si está congelado, sus noticias; si va corriendo, todo lo que no salió en las anteriores
export function filtroDeLote(r, n) {
  const l = r.find((x) => x.n === n);
  if (!l) return null;
  if (l.ids != null) return { en: lista(l), clave: "L" + n, fijo: !!l.dia, fin: l.fin };   // la edición sale en el orden en que se escogió
  return { fuera: [...new Set(r.filter((x) => x.n < n && x.ids != null).flatMap(lista))], clave: "V" + n };
}

export const limpiarLotes = (env) => env.DB.prepare("DELETE FROM lotes WHERE n <= (SELECT MAX(m.n) FROM lotes m WHERE m.quien = lotes.quien) - 8");
