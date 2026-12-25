// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Las miniaturas: la foto de cada noticia, paper y unicornio en 96×64 (cerca de 1 KB).
// Con ellas el lienzo enseña miles de fotos a la vez sin bajar miles de archivos. Se hacen una sola vez, aquí mismo, y se quedan en la base.
// k = la noticia (18 letras) · «p:» + paper · «u:» + unicornio. Una fila sin foto (b nulo) es que ya se intentó.
// ─────────────────────────────────────────────────────────────────────────────
import { aPixeles, recorta, aJpgChico } from "./compartida.js";
import { traer, llaveMejorada } from "./fotos.js";
import { fotoDe } from "./articulo.js";
import { bajar } from "./fuentes.js";
import { LEER_NO } from "./unicornios_archivo.js";
import { llaveImagen } from "./papers.js";
import { llaveUni } from "./unicornios.js";

const _RLR = "Ricardo López Reyero";
export const MW = 96, MH = 64;
const POR_MENSAJE = 10, POR_MINUTO = 500;
const NO_LEE = /(^|\.)(reuters\.com|nytimes\.com|apnews\.com|news\.google\.com|bing\.com|msn\.com)$/i;   // no contestan a lectores automáticos o no son el medio: solo se ligan
const medio = (p) => { let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < p.data.length; i += 16) { r += p.data[i]; g += p.data[i + 1]; b += p.data[i + 2]; n++; } return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n); };
// Huella de 8×4 grises: la misma imagen en dos noticias distintas es el logotipo del medio, no la foto de la noticia
const huella = (p) => { const q = recorta(p, 8, 4, 50, 50).data; let s = ""; for (let i = 0; i < q.length; i += 4) s += ((q[i] + q[i + 1] * 2 + q[i + 2]) >> 6).toString(16); return s; };

async function bytesDe(env, k, a) {
  if (k.startsWith("p:")) { const o = await env.FOTOS.get(llaveImagen(k.slice(2))); return o ? new Uint8Array(await o.arrayBuffer()) : null; }
  if (k.startsWith("u:")) { const o = await env.FOTOS.get(a.llave); return o ? new Uint8Array(await o.arrayBuffer()) : null; }
  if (a.foto_v >= 2) { const o = await env.FOTOS.get(llaveMejorada(k)); if (o) return new Uint8Array(await o.arrayBuffer()); }
  const b = a.imagen ? await traer(a.imagen, 8000, 6_000_000) : null; return b ? new Uint8Array(b) : null;
}

async function una(env, k, a, busca) {
  const db = env.DB; let imagen = a.imagen;
  if (busca && !imagen) {
    const h = new URL(a.url).hostname; if (LEER_NO.test(h) || NO_LEE.test(h)) return null;
    imagen = fotoDe(await bajar(a.url, 8000, 500_000), a.url); if (!imagen) return null;
  }
  const b = await bytesDe(env, k, { ...a, imagen }); if (!b) return null;
  const p = await aPixeles(env, b); if (p.width < 90 || p.height < 60) return null;
  const [cx, cy] = /^\d+,\d+$/.test(a.foto_c || "") ? a.foto_c.split(",").map(Number) : [50, 35], m = recorta(p, MW, MH, cx, cy), h = huella(p);
  if (busca) {
    if (p.width < 300 || p.width / p.height > 3.2) return null;
    const otra = (await db.prepare("SELECT k FROM minis WHERE h = ? AND k <> ? LIMIT 3").bind(h, k).all()).results;
    if (otra.length) { await db.batch(otra.flatMap((x) => [db.prepare("UPDATE minis SET b = NULL, c = NULL WHERE k = ? AND EXISTS (SELECT 1 FROM articulos WHERE id = minis.k AND origen LIKE 'archivo:%')").bind(x.k), db.prepare("UPDATE articulos SET imagen = NULL WHERE id = ? AND origen LIKE 'archivo:%'").bind(x.k)])); return { h }; }
    await db.prepare("UPDATE articulos SET imagen = ? WHERE id = ? AND imagen IS NULL").bind(imagen, k).run();
  }
  return { b: await aJpgChico(m, 58), c: medio(m), h };
}

// Diez por mensaje, de dos en dos: así nunca se junta mucha memoria
export async function trabajoMinis(env, ks, busca) {
  const db = env.DB, ahora = Date.now(), arts = ks.filter((k) => !k.includes(":")), unis = ks.filter((k) => k.startsWith("u:")), por = new Map();
  if (arts.length) for (const x of (await db.prepare("SELECT id, url, imagen, foto_v, foto_c FROM articulos WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(arts)).all()).results) por.set(x.id, x);
  if (unis.length) for (const x of (await db.prepare("SELECT id, fotos FROM unicornios WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(unis.map((k) => k.slice(2)))).all()).results) { let f = null; try { f = JSON.parse(x.fotos || "[]")[0]; } catch {} if (f) por.set("u:" + x.id, { llave: llaveUni(x.id, f.k || 0), foto_c: f.c }); }
  for (const k of ks) if (k.startsWith("p:")) por.set(k, {});
  const cola = ks.slice(), guarda = [];
  await Promise.all([0, 1].map(async () => { while (cola.length) { const k = cola.shift(), a = por.get(k); const r = a ? await una(env, k, a, busca).catch((e) => { console.warn("mini", k, String(e?.message || e).slice(0, 120)); return null; }) : null;
    guarda.push(db.prepare("INSERT OR REPLACE INTO minis (k, b, c, h, t) VALUES (?, ?, ?, ?, ?)").bind(k, r?.b ? r.b : null, r?.b ? r.c : null, r?.h || null, ahora)); } }));
  await db.batch(guarda); return true;
}

// Cada minuto: las nuevas de estos días y, hacia atrás, las que faltan
export async function surtirMinis(env, cuantas = POR_MINUTO) {
  const db = env.DB, ahora = Date.now(), con = "a.titulo IS NOT NULL AND a.calidad >= 5 AND a.imagen IS NOT NULL AND a.imagen <> ''";
  const corte = Number((await db.prepare("SELECT v FROM marcas WHERE k = 'minis'").first())?.v || ahora);
  const nuevas = (await db.prepare(`SELECT a.id AS k FROM articulos a WHERE ${con} AND a.creado > ? AND NOT EXISTS (SELECT 1 FROM minis m WHERE m.k = a.id) ORDER BY a.creado DESC LIMIT 200`).bind(ahora - 36e5 * 3).all()).results.map((x) => x.k);
  const viejas = corte > 0 ? (await db.prepare(`SELECT a.id AS k, a.publicado AS t FROM articulos a WHERE ${con} AND a.publicado < ? AND COALESCE(a.origen, '') NOT LIKE 'archivo:%' ORDER BY a.publicado DESC LIMIT ?`).bind(corte, cuantas).all()).results : [];
  const [ps, us] = await Promise.all([
    db.prepare("SELECT 'p:' || id AS k FROM papers p WHERE estado = 'listo' AND imagen IS NOT NULL AND NOT EXISTS (SELECT 1 FROM minis m WHERE m.k = 'p:' || p.id) LIMIT 60").all(),
    db.prepare("SELECT 'u:' || id AS k FROM unicornios u WHERE estado = 'listo' AND length(fotos) > 5 AND NOT EXISTS (SELECT 1 FROM minis m WHERE m.k = 'u:' || u.id) LIMIT 60").all()]);
  let ks = [...new Set([...nuevas, ...viejas.map((x) => x.k), ...ps.results.map((x) => x.k), ...us.results.map((x) => x.k)])]; if (!ks.length) return 0;
  // Se apartan con una fila vacía, para que la siguiente vuelta no las vuelva a pedir
  // (las viejas no lo necesitan: ya las cuida el corte de fecha)
  const conCorte = new Set(viejas.map((x) => x.k)), apartar = ks.filter((k) => !conCorte.has(k)), puestas = new Set(conCorte); for (let i = 0; i < apartar.length; i += 40) { const g = apartar.slice(i, i + 40); (await db.batch(g.map((k) => db.prepare("INSERT OR IGNORE INTO minis (k, t) VALUES (?, ?)").bind(k, ahora)))).forEach((r, j) => r.meta.changes && puestas.add(g[j])); }
  if (viejas.length) await db.prepare("INSERT OR REPLACE INTO marcas (k, v) VALUES ('minis', ?)").bind(String(viejas[viejas.length - 1].t)).run(); else if (corte > 0) await db.prepare("INSERT OR REPLACE INTO marcas (k, v) VALUES ('minis', '0')").run();
  ks = ks.filter((k) => puestas.has(k)); const ms = []; for (let i = 0; i < ks.length; i += POR_MENSAJE) ms.push({ body: { k: "mini", ids: ks.slice(i, i + POR_MENSAJE) } });
  for (let i = 0; i < ms.length; i += 100) await env.FABRICA.sendBatch(ms.slice(i, i + 100));
  return ks.length;
}
