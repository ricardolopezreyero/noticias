// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Las ideas centrales de cada noticia (lo que va en negrita): cómo viajan a la tarjeta y cómo se les ponen a las ya redactadas.
import { CORTE } from "./puntaje.js";
import { ideasCentrales } from "./ia.js";

const DIA = 864e5;
// La columna que viaja con cada ficha (las claves viven dentro de «importante»)
export const CLAVES_SQL = "CASE WHEN a.importante IS NOT NULL AND json_valid(a.importante) AND json_type(a.importante) = 'object' THEN json_extract(a.importante, '$.claves') END AS claves";
// A la tarjeta solo van las que caen en su propio texto
export function clavesEn(json, texto) {
  if (!json || !texto) return undefined;
  try { const l = JSON.parse(json).filter((c) => typeof c === "string" && texto.includes(c)); return l.length ? l : undefined; } catch { return undefined; }
}

export async function marcarUna(env, id) {
  const a = await env.DB.prepare("SELECT id, titulo, resumen, importante FROM articulos WHERE id = ?").bind(id).first();
  let o; try { o = JSON.parse(a?.importante || "null"); } catch { return null; }
  if (!o || Array.isArray(o) || !Array.isArray(o.puntos) || !o.puntos.length || Array.isArray(o.claves)) return o?.claves || null;
  const claves = await ideasCentrales(env, { titulo: a.titulo, resumen: a.resumen || "", puntos: o.puntos, porque: o.porque || "" }).catch(() => null);
  if (!claves) return null;   // el editor no contestó: se intenta en otra vuelta
  o.claves = claves;
  await env.DB.prepare("UPDATE articulos SET importante = ? WHERE id = ?").bind(JSON.stringify(o), id).run();
  return claves;
}

// Cada vuelta del reloj: unas cuantas de las que están saliendo en el feed y aún no tienen sus negritas (las más nuevas primero)
export async function marcarClaves(env, n = 20) {
  const r = await env.DB.prepare(`SELECT a.id FROM articulos a
      WHERE a.importante IS NOT NULL AND json_valid(a.importante) AND json_type(a.importante) = 'object' AND json_extract(a.importante, '$.claves') IS NULL
        AND a.titulo IS NOT NULL AND a.creado > ?
        AND EXISTS (SELECT 1 FROM afinidad s WHERE s.art = a.id AND COALESCE(s.fino, s.puntaje) >= ?)
      ORDER BY a.creado DESC LIMIT ?`).bind(Date.now() - 3 * DIA, CORTE, n).all();
  let hechas = 0;
  for (let i = 0; i < r.results.length; i += 10) hechas += (await Promise.all(r.results.slice(i, i + 10).map((a) => marcarUna(env, a.id).catch(() => null)))).filter(Boolean).length;
  return hechas;
}
