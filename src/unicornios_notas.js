// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Qué noticias hablan de cada unicornio.
// Un nombre igual no basta: «Science», «Plus» o «Clara» también son empresas. Primero se buscan las notas donde aparece el
// nombre tal cual se escribe y después el editor lee cada una y dice si de verdad habla de esa empresa. Solo esas se ligan.
// Una empresa nueva se busca una vez en todo el almacén; una noticia nueva se compara con todas las empresas.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON } from "./ia.js";

const _RLR = "Ricardo López Reyero";
const POR = 20, A_LA_VEZ = 6, LETRA = /[\p{L}\p{N}]/u;
const trozos = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, k) => xs.slice(k * n, k * n + n));

const JUEZ = `Te paso parejas numeradas de una EMPRESA y una NOTA de prensa donde aparece su nombre. Di en cuáles la nota de verdad habla de ESA empresa. Contesta SOLO JSON: {"si":[números]}.
Entra si la nota cuenta algo de esa empresa, de sus productos, de su gente o de su negocio, aunque también hable de otras.
No entra:
- si el nombre es otra cosa: una palabra común, una persona, un lugar, una revista (Science), un producto de otra empresa (Gemini es de Google), otra empresa con el mismo nombre o de otro giro;
- si es una empresa recién nacida que se llama igual: las de la lista ya valen o valieron más de mil millones de dólares; una que apenas levanta unos millones, vale mucho menos o acaba de fundarse es OTRA, salvo que la nota cuente sus inicios;
- si solo se le nombra de paso: donde alguien publicó un mensaje («en WhatsApp», «en Facebook»), un ejemplo suelto o la fuente de un dato.
Compara siempre el giro y el país de la empresa con lo que cuenta la nota. Si no se puede saber, no entra. Si ninguna entra: {"si":[]}.`;

// Los nombres con que sale en las notas: el suyo, el que tenía antes y, si termina en «AI», también sin eso
export function nombresDe(empresa) {
  const n = String(empresa || "").replace(/\s*\(.*?\)/g, "").trim(), antes = String(empresa || "").match(/\((?:antes )?([A-Z][\w. ]{3,30})\)/)?.[1], corto = n.replace(/ AI$/, "");
  return [...new Set([n, antes, corto.length > 4 ? corto : ""])].filter((x) => x && x.length > 1 && /^[\p{L}\p{N}]/u.test(x));
}
function diccionarioDe(us) {
  const m = new Map();
  for (const u of us) for (const n of nombresDe(u.empresa)) { const k = n.match(/^[\p{L}\p{N}]+/u)[0]; if (!m.has(k)) m.set(k, []); m.get(k).push({ u, n }); }
  return m;
}
// Tal cual se escribe, con sus mayúsculas, y como palabra completa
export function nombradas(dic, texto) {
  const van = new Set();
  for (const m of texto.matchAll(/[\p{L}\p{N}]+/gu)) for (const { u, n } of dic.get(m[0]) || []) if (texto.startsWith(n, m.index) && !LETRA.test(texto[m.index + n.length] || "")) van.add(u);
  return van;
}
const textoDe = (a) => `${a.titulo} . ${a.resumen || ""}`;

async function juzgar(env, pares) {
  const txt = pares.map(({ u, a }, i) => `#${i + 1}\nEMPRESA: ${u.empresa} · ${u.frase || u.sector || ""}${u.pais ? ` · ${u.pais}` : ""}\nNOTA: ${a.titulo}${a.resumen ? ` — ${String(a.resumen).slice(0, 320)}` : ""}`).join("\n\n");
  for (let k = 0; k < 2; k++) {
    const r = await pedirJSON(env, JUEZ, txt, { tokens: 400, ms: 60000, temp: 0 });
    if (Array.isArray(r?.si)) return [...new Set(r.si.map(Number))].map((i) => pares[i - 1]).filter(Boolean);
  }
  return null;
}
// Revisa las parejas de 20 en 20 y guarda las que sí. Si ninguna tanda contestó, se avisa para volver a intentar
async function ligar(env, pares) {
  const db = env.DB, grupos = trozos(pares, POR); let i = 0, ligas = 0, fallas = 0;
  await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, grupos.length) }, async () => {
    while (i < grupos.length) {
      const si = await juzgar(env, grupos[i++]).catch(() => null); if (!si) { fallas++; continue; }
      for (const g of trozos(si, 90)) await db.batch(g.map(({ u, a }) => db.prepare("INSERT OR IGNORE INTO unicornio_noticias (uni, art, t) VALUES (?, ?, ?)").bind(u.id, a.id, a.t)));
      ligas += si.length;
    }
  }));
  return { parejas: pares.length, ligas, fallas, tandas: grupos.length };
}

const COLS = "a.id, a.titulo, a.resumen, COALESCE(a.escrito, a.publicado) AS t";
const EMPRESAS = "SELECT id, empresa, frase, sector, pais FROM unicornios WHERE estado = 'listo'";

// Una empresa contra todo el almacén (la fábrica)
export async function buscarNotasDe(env, id) {
  const db = env.DB, u = await db.prepare(EMPRESAS + " AND id = ?").bind(id).first(); if (!u) return true;
  const dic = diccionarioDe([u]), van = new Map();
  for (const n of nombresDe(u.empresa)) {
    const q = (n.match(/[\p{L}\p{N}]+/gu) || []).join(" ");
    const r = (await db.prepare(`SELECT ${COLS} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL ORDER BY f.rowid DESC LIMIT 6000`).bind(`{titulo resumen} : "${q}"`).all()).results;
    for (const a of r) if (nombradas(dic, textoDe(a)).size) van.set(a.id, a);
  }
  const x = await ligar(env, [...van.values()].map((a) => ({ u, a })));
  if (x.fallas) throw new Error(`${id}: ${x.fallas} de ${x.tandas} tandas sin respuesta`);
  await db.prepare("UPDATE unicornios SET notas_rev = ? WHERE id = ?").bind(Date.now(), id).run();
  return true;
}

// El reloj: las empresas que nadie ha buscado van a la fábrica, y las noticias nuevas se comparan con todas las empresas
export async function notasDeUnicornios(env, minuto) {
  const db = env.DB, ahora = Date.now();
  const r = (await db.prepare("UPDATE unicornios SET notas_rev = ? WHERE id IN (SELECT id FROM unicornios WHERE estado = 'listo' AND (notas_rev IS NULL OR (notas_rev < 0 AND notas_rev > ?)) LIMIT 400) RETURNING id").bind(-ahora, -(ahora - 20 * 60_000)).all()).results;
  for (const g of trozos(r, 100)) await env.FABRICA.sendBatch(g.map((x) => ({ body: { k: "uninotas", id: x.id } })));
  if (minuto % 5 !== 3) return null;
  const m = await db.prepare("SELECT v FROM fondos_marca WHERE k = 'unicornios'").first(); if (!m) return null;
  const hasta = (await db.prepare("SELECT MAX(rowid) AS n FROM (SELECT rowid FROM articulos WHERE rowid > ? AND creado < ? ORDER BY rowid LIMIT 600)").bind(m.v, ahora - 30 * 60_000).first())?.n || 0; if (hasta <= m.v) return null;
  const [us, as] = await Promise.all([db.prepare(EMPRESAS).all(), db.prepare(`SELECT ${COLS} FROM articulos a WHERE a.rowid > ? AND a.rowid <= ? AND a.titulo IS NOT NULL`).bind(m.v, hasta).all()]);
  const dic = diccionarioDe(us.results), pares = as.results.flatMap((a) => [...nombradas(dic, textoDe(a))].map((u) => ({ u, a })));
  const x = pares.length ? await ligar(env, pares) : { parejas: 0, ligas: 0, fallas: 0, tandas: 0 };
  if (x.fallas && x.fallas === x.tandas) return x;   // el editor no contestó: la próxima vuelta lo intenta con las mismas
  await db.prepare("UPDATE fondos_marca SET v = ? WHERE k = 'unicornios'").bind(hasta).run();
  return { notas: as.results.length, ...x };
}
