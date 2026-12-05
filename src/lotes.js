// RLR · los lotes: cada recarga que pide la persona es su propio lote. Se ven las últimas tres (más la que va corriendo)
// y cada una guarda lo suyo: al volver a una, salen las mismas noticias.
export const A_LA_VISTA = 3;

// Al lanzar (o unirse a) una recarga, su lote queda abierto con el número que sigue
export async function abrirLote(env, quien, inicio, total) {
  if (!quien || !inicio) return;
  const db = env.DB, ya = await db.prepare("SELECT n FROM lotes WHERE quien = ? AND inicio = ?").bind(quien, inicio).first();
  if (ya) return;
  const u = await db.prepare("SELECT MAX(n) AS n FROM lotes WHERE quien = ?").bind(quien).first();
  await db.prepare("INSERT OR IGNORE INTO lotes (quien, n, inicio, fin, creado) VALUES (?, ?, ?, ?, ?)").bind(quien, (u?.n || 0) + 1, inicio, inicio + (total || 300) * 1000, Date.now()).run();
}

// Si la detuvo, su lote cierra ya
export const cerrarLote = (env, quien) => env.DB.prepare("UPDATE lotes SET fin = ? WHERE quien = ? AND ids IS NULL AND fin > ?").bind(Date.now(), quien, Date.now()).run();

const lista = (l) => { try { return JSON.parse(l.ids || "[]"); } catch { return []; } };

// Los lotes a la vista. El que ya terminó y sigue abierto se congela aquí: `miembros(previos)` arma sus noticias
export async function lotesDe(env, quien, miembros) {
  if (!quien) return [];
  const db = env.DB, ahora = Date.now();
  const r = (await db.prepare("SELECT n, inicio, fin, ids, total, nuevas FROM lotes WHERE quien = ? ORDER BY n DESC LIMIT ?").bind(quien, A_LA_VISTA + 5).all()).results;
  for (const l of [...r].reverse()) {                     // de la más vieja a la más nueva: cada una se arma sin lo que ya salió en las anteriores
    if (l.ids != null || ahora < l.fin - 5000) continue;
    const previos = r.filter((x) => x.n < l.n && x.ids != null);
    const m = await miembros(previos.map(lista));
    l.ids = JSON.stringify(m.ids); l.total = m.ids.length; l.nuevas = m.nuevas;
    await db.prepare("UPDATE lotes SET ids = ?, total = ?, nuevas = ? WHERE quien = ? AND n = ? AND ids IS NULL").bind(l.ids, l.total, l.nuevas, quien, l.n).run();
  }
  return r;
}

// Lo que el cliente necesita: las últimas tres congeladas y la que va corriendo
export function vistaLotes(r) {
  const vivo = r.find((l) => l.ids == null), hechos = r.filter((l) => l.ids != null).slice(0, A_LA_VISTA);
  return hechos.reverse().concat(vivo ? [vivo] : []).map((l) => ({ n: l.n, inicio: l.inicio, fin: l.fin, total: l.total, nuevas: l.nuevas, vivo: l.ids == null }));
}

// Para armar el feed de un lote: si está congelado, sus noticias; si va corriendo, todo lo que no salió en las anteriores
export function filtroDeLote(r, n) {
  const l = r.find((x) => x.n === n);
  if (!l) return null;
  if (l.ids != null) return { en: lista(l), clave: "L" + n };
  return { fuera: [...new Set(r.filter((x) => x.n < n && x.ids != null).flatMap(lista))], clave: "V" + n };
}

export const limpiarLotes = (env) => env.DB.prepare("DELETE FROM lotes WHERE n <= (SELECT MAX(m.n) FROM lotes m WHERE m.quien = lotes.quien) - 8");
