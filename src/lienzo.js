// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · El lienzo de cada quien: miles de fichas del mismo tamaño en una cuadrícula de 50 de ancho.
// El orden es de la persona: lo que dijo que le gusta, lo que lee y termina, su lugar, qué tan buena es la nota y qué tan nueva.
// Se congela unas horas (así «cargar más» sigue donde iba) y se entrega de 500 en 500 en un solo paquete: los datos y las miniaturas juntas.
// ─────────────────────────────────────────────────────────────────────────────
import { modeloDe, quitadasDe, DE_AREA } from "./aprendizaje.js";
import { aprendido, clavesDe, parecidas, gustoDe, PORTADA } from "./puntaje.js";
import { capaDe, capaVacia, vetoDe } from "./capa.js";
import { lugarDe, esDeSuCiudad } from "./lugar.js";
import { paisesFuera, mapaPaises, paisDe } from "./paises.js";
import { nombreMedio, ligaNoticia, visibleHasta } from "./sitios.js";
const VISIBLES = "estado = 'listo'";

const _RLR = "Ricardo López Reyero";
const DIA = 864e5, DURA = 6 * 36e5, TROZO = 500, PRIMERAS = 5000, CANDIDATAS = 14000, TOPE = 14000, LISTAS = "(SELECT k FROM minis INDEXED BY minis_listas WHERE c IS NOT NULL)";
const filas = (q) => q.all().then((r) => r.results);

// Qué tan importante es algo para esta persona: lo que pesa en el mundo (calidad, cuántos medios lo cuentan; en papers sus puntos; en unicornios
// su valor) más lo que le importa a ella. A diferencia de «Para ti», lo nuevo casi no cuenta: lo grande sigue siendo grande semanas después
export const pesoMundo = (x) => (x.puntos != null ? 0.62 * x.puntos : x.usd != null ? 18 + 24 * Math.log10(Math.max(1, x.usd / 1e9)) : 11 * ((x.calidad || 5) - 4) + Math.min(36, 6 * Math.log2(Math.max(1, x.medios || 1))));
export const importancia = (x) => Math.round(10 * (pesoMundo(x) + 0.45 * x.gusto + 0.9 * (x.sabe || 0) + (x.cerca || 0) + 10 * Math.pow(0.5, x.edad / 21)));

async function ordenar(env, quien, temas) {
  const db = env.DB, ahora = Date.now();
  const CAMPOS = "a.id, a.titulo, a.dominio, a.tema, a.etiquetas, a.calidad, a.tono, a.publicado, a.pais, m.c";
  const [arts, gusto, modelo, quitadas, lugar, capa, fuera, mp, asuntos, ps, us, iguales] = await Promise.all([
    // Las que ya tienen miniatura se saben por su índice, sin abrir la foto
    filas(db.prepare(`SELECT ${CAMPOS} FROM articulos a JOIN minis m INDEXED BY minis_listas ON m.k = a.id AND m.c IS NOT NULL WHERE a.titulo IS NOT NULL AND a.calidad >= 5 ORDER BY a.publicado DESC LIMIT ${CANDIDATAS}`)),
    filas(db.prepare("SELECT art, puntaje, fino, voto FROM afinidad WHERE quien = ? ORDER BY creado DESC LIMIT 12000").bind(quien || PORTADA)).then((r) => new Map(r.map((x) => [x.art, x]))),
    quien ? modeloDe(env, quien, ahora).catch(() => null) : null,
    quien ? quitadasDe(env, quien, 30).then((t) => t.map(clavesDe)).catch(() => []) : [],
    quien ? lugarDe(env, quien).catch(() => null) : null,
    quien ? capaDe(env, quien).catch(() => capaVacia()) : capaVacia(),
    quien ? paisesFuera(env, quien).catch(() => []) : [], mapaPaises(env),
    filas(db.prepare("SELECT art, asunto FROM asunto_notas ORDER BY rowid DESC LIMIT 40000")).then((r) => new Map(r.map((x) => [x.art, x.asunto]))).catch(() => new Map()),
    filas(db.prepare(`SELECT p.id, p.puntos, p.fecha, p.area, COALESCE(p.titulo, p.titulo_orig) AS t FROM papers p WHERE ${VISIBLES} AND 'p:' || p.id IN ${LISTAS} AND p.dia <= ? AND COALESCE(p.canal, '') <> 'cita' ORDER BY p.dia DESC, COALESCE(p.puntos, 0) DESC LIMIT 1200`).bind(visibleHasta())).catch(() => []),
    filas(db.prepare(`SELECT u.id, u.usd, u.fecha, u.empresa AS t FROM unicornios u WHERE u.estado = 'listo' AND 'u:' || u.id IN ${LISTAS} ORDER BY u.fecha DESC LIMIT 1200`)).catch(() => []),
    // La misma imagen en varias notas (el logo de un medio, casi siempre): a lo más dos
    filas(db.prepare("SELECT k, h FROM minis WHERE h IN (SELECT h FROM minis WHERE h IS NOT NULL GROUP BY h HAVING COUNT(*) > 2)")).then((r) => new Map(r.map((x) => [x.k, x.h]))).catch(() => new Map()),
  ]);
  // El logo de un medio que cambia en un detalle: mismo sitio y mismo color de fondo, muchas veces
  const marca = (a) => a.dominio + "|" + (a.c & 0xf0f0f0), veces = new Map(); for (const a of arts) veces.set(marca(a), (veces.get(marca(a)) || 0) + 1);
  // Cuántos medios distintos cuentan la misma historia
  const quienes = new Map(); for (const a of arts) { const s = asuntos.get(a.id); if (s) { if (!quienes.has(s)) quienes.set(s, new Set()); quienes.get(s).add(a.dominio); } }
  const pesa = [], dias = (f) => Math.max(0, (ahora - (Date.parse(String(f || "").slice(0, 10)) || 0)) / DIA);
  const veto = vetoDe(capa), sin = new Set(fuera), suyos = new Set(temas || []), va = [];
  for (const a of arts) {
    const g = gusto.get(a.id); if (g?.voto < 0) continue;
    if (sin.size && sin.has(paisDe(mp, a.dominio))) continue;
    if (veto && veto(a.titulo, "", "", a.dominio)) continue;
    const k = clavesDe(a.titulo); if (quitadas.length && quitadas.some((q) => parecidas(k, q))) continue;
    const base = g?.puntaje != null ? gustoDe(g.puntaje, g.fino) : suyos.size ? (suyos.has(a.tema) ? 66 : 38) : 50;
    const cerca = lugar ? (esDeSuCiudad(lugar, a.titulo) ? 9 : a.pais === lugar.pais ? 3 : 0) : 0, edad = Math.max(0, ahora - a.publicado) / DIA;
    const sabe = aprendido(modelo, { tm: a.tema, d: a.dominio, e: a.etiquetas, k }, { sinGustos: !suyos.size, ahora });
    pesa.push({ k: a.id, i: importancia({ calidad: a.calidad, medios: quienes.get(asuntos.get(a.id))?.size, gusto: base, sabe, cerca, edad }), c: k, s: asuntos.get(a.id) || 0, t: a.publicado });
    va.push([a.id, 0.6 * base + 3 * a.calidad + 1.2 * sabe + cerca + 16 * Math.pow(0.5, edad / 6) - (a.tono === "mala" ? 9 : 0) + (g?.voto > 0 ? 8 : 0), asuntos.get(a.id) || 0, veces.get(marca(a)) > 6 ? marca(a) : null]);
  }
  va.sort((x, y) => y[1] - x[1]);
  const deTema = (tm, t) => ({ gusto: suyos.size ? (suyos.has(tm) ? 66 : 38) : 50, sabe: aprendido(modelo, { tm, d: "", e: "", k: clavesDe(t) }, { sinGustos: !suyos.size, ahora }) });
  const suma = (l, p, tm, que) => { for (const x of l) pesa.push({ k: p + x.id, i: importancia({ ...que(x), ...deTema(DE_AREA[x.area] || tm, x.t), edad: dias(x.fecha) }), c: clavesDe(x.t), s: 0, t: ahora - dias(x.fecha) * DIA }); };
  suma(ps, "p:", "ciencia", (x) => ({ puntos: x.puntos || 0 })); suma(us, "u:", "negocios", (x) => ({ usd: x.usd || 1e9 }));
  // De una misma historia, a lo más dos; y cada tanto, un paper y un unicornio
  const n = new Map(), ids = [], p = ps.map((x) => "p:" + x.id), u = us.map((x) => "u:" + x.id);
  for (const [id, , as, logo] of va) {
    if (as) { const c = n.get(as) || 0; if (c >= 2) continue; n.set(as, c + 1); }
    const h = iguales.get(id) || logo; if (h) { const c = n.get(h) || 0; if (c >= 2) continue; n.set(h, c + 1); }
    ids.push(id); const l = ids.length; if (l % 13 === 7 && p.length) ids.push(p.shift()); if (l % 17 === 11 && u.length) ids.push(u.shift());
    if (ids.length >= TOPE) break;
  }
  const estan = new Set(ids), m = sinRepetir(pesa.filter((x) => estan.has(x.k)));
  // Las 500 más importantes siempre alcanzan lugar entre las primeras 5,000, que son las que se abren
  const lejos = new Set(ids.slice(PRIMERAS)), van = [...m].sort((a, b) => b[1] - a[1]).slice(0, 500).map((x) => x[0]).filter((k) => lejos.has(k)), si = new Set(van);
  const l = van.length ? ids.filter((k) => !si.has(k)) : ids; if (van.length) l.splice(PRIMERAS - van.length, 0, ...van);
  return { i: l, m: l.map((k) => m.get(k) || 0) };
}

// De cada historia, arriba queda la mejor versión: las demás (el mismo hecho contado por otros medios en esos días) bajan, y cada repetida un poco más.
// `l`: [{k, i: importancia, c: palabras de peso, s: asunto, t: cuándo}]. Devuelve la importancia ya corregida
export function sinRepetir(l, cuantas = 4000) {
  const out = new Map(), de = new Map(), asunto = new Map(), orden = [...l].sort((a, b) => b.i - a.i);
  orden.forEach((x, n) => {
    if (n >= cuantas) return out.set(x.k, x.i);
    let h = x.s ? asunto.get(x.s) : null;
    if (!h) { const vistas = new Set(); busca: for (const w of x.c) for (const y of de.get(w) || []) { if (vistas.has(y)) continue; vistas.add(y); if (Math.abs(y.t - x.t) < 5 * DIA && parecidas(x.c, y.c)) { h = y; break busca; } } }
    if (h) { h.n++; out.set(x.k, x.i - Math.min(450, 200 + 40 * (h.n - 1))); }
    else { h = { c: x.c, t: x.t, n: 0 }; out.set(x.k, x.i); for (const w of x.c) { if (!de.has(w)) de.set(w, []); de.get(w).push(h); } }
    if (x.s && !asunto.has(x.s)) asunto.set(x.s, h);
  });
  return out;
}

// Todo lo que guardó con el corazón (noticias, papers y unicornios), lo último que guardó primero
export async function favoritasDe(env, quien) {
  if (!quien) return []; const db = env.DB, de = (t, p) => filas(db.prepare(`SELECT '${p}' || s.id AS k, s.creado AS t FROM ${t}_senales s JOIN ${t} x ON x.id = s.id AND x.estado = 'listo' WHERE s.quien = ? AND s.tipo = 'favorita'`).bind(quien)).catch(() => []);
  const l = await Promise.all([filas(db.prepare("SELECT f.art AS k, f.creado AS t FROM afinidad f JOIN articulos a ON a.id = f.art WHERE f.quien = ? AND f.voto = 1 AND COALESCE(a.titulo, a.titulo_orig) IS NOT NULL").bind(quien)), de("papers", "p:"), de("unicornios", "u:")]);
  return l.flat().sort((a, b) => b.t - a.t).map((x) => x.k);
}

// GET /api/lienzo?desde=0 → [4 bytes: largo de los datos][datos en JSON][miniaturas, una tras otra]
// GET /api/lienzo?solo=favoritas → el mismo paquete, con todas sus favoritas (también las viejas, que ya no salen en su lienzo)
export async function apiLienzo(env, quien, url, temas) {
  const db = env.DB, ahora = Date.now(), desde = Math.max(0, Math.floor(Number(url.searchParams.get("desde")) || 0)), v = Number(url.searchParams.get("v")) || 0;
  if (url.searchParams.get("solo") === "favoritas") { const ids = await favoritasDe(env, quien.id); return paquete(db, ids.slice(desde, desde + TROZO), null, { v: 0, total: ids.length, desde, sigue: Math.min(ids.length, desde + TROZO), hay: desde + TROZO < ids.length }); }
  // Quien todavía no ha dicho ni leído nada comparte el orden de todos (con los temas que eligió): así no se arma uno por cada visita
  const suyo = quien.id && (await db.prepare("SELECT 1 AS x FROM afinidad WHERE quien = ? LIMIT 1").bind(quien.id).first()), yo = suyo ? quien.id : "todos:" + [...(temas || [])].sort().join(",").slice(0, 200);
  let l = await db.prepare("SELECT creado, ids FROM lienzos WHERE quien = ?").bind(yo).first(), d = l && JSON.parse(l.ids);
  // (los que se guardaron antes de medir la importancia son una lista sola: al abrir se arman de nuevo)
  if (!l || (desde === 0 && (Array.isArray(d) || (url.searchParams.has("nuevo") ? ahora - l.creado > (suyo ? 60_000 : 15 * 60_000) : ahora - l.creado > DURA)))) {
    d = await ordenar(env, suyo ? quien.id : null, temas); l = { creado: ahora };
    await db.prepare("INSERT OR REPLACE INTO lienzos (quien, creado, ids) VALUES (?, ?, ?)").bind(yo, ahora, JSON.stringify(d)).run();
  }
  const ids = d.i || d, viejo = !!(v && v !== l.creado), g = viejo ? [] : ids.slice(desde, desde + TROZO);
  return paquete(db, g, d.m ? new Map(g.map((k, i) => [k, d.m[desde + i]])) : null, { v: l.creado, total: ids.length, desde, sigue: g.length ? desde + g.length : 0, hay: desde + g.length < ids.length, viejo });
}

async function paquete(db, g, pesa, datos) {
  const de = (p) => JSON.stringify(g.filter((k) => (p ? k.startsWith(p) : !k.includes(":"))).map((k) => k.slice(p.length)));
  const [as, ps, us, ms] = !g.length ? [[], [], [], []] : await Promise.all([
    filas(db.prepare("SELECT id, titulo, titulo_orig, fuente, dominio, tema, publicado FROM articulos WHERE id IN (SELECT value FROM json_each(?))").bind(de(""))),
    filas(db.prepare("SELECT id, titulo, titulo_orig, revista, area, fecha FROM papers WHERE id IN (SELECT value FROM json_each(?))").bind(de("p:"))),
    filas(db.prepare("SELECT id, empresa, sector, pais, fecha FROM unicornios WHERE id IN (SELECT value FROM json_each(?))").bind(de("u:"))),
    filas(db.prepare("SELECT k, b, c FROM minis WHERE b IS NOT NULL AND k IN (SELECT value FROM json_each(?))").bind(JSON.stringify(g)))]);
  const mini = new Map(ms.map((x) => [x.k, x])), por = new Map();
  // [llave, título, de quién, tema, fecha, color, bytes de su foto, qué tan importante es para ella]
  for (const a of as) por.set(a.id, [a.id, a.titulo || a.titulo_orig, nombreMedio(a.fuente, a.dominio), a.tema || "otros", Math.round(a.publicado / 1000)]);
  for (const p of ps) por.set("p:" + p.id, ["p:" + p.id, p.titulo || p.titulo_orig, p.revista || "Paper", "ciencia", Math.round(Date.parse((p.fecha + "-01-01").slice(0, 10) + "T18:00:00Z") / 1000) || 0]);
  for (const u of us) por.set("u:" + u.id, ["u:" + u.id, `${u.empresa} se vuelve unicornio`, u.sector || "Unicornio", "negocios", Math.round(Date.parse((u.fecha + "-01-01").slice(0, 10) + "T18:00:00Z") / 1000) || 0]);
  const fs = [], bs = []; let peso = 0;
  for (const k of g) { const f = por.get(k); if (!f) continue; const m = mini.get(k), b = m?.b ? new Uint8Array(m.b) : null; f.push(m?.c ?? 0, b ? b.length : 0, pesa?.get(k) || 0); fs.push(f); if (b) { bs.push(b); peso += b.length; } }
  const cab = new TextEncoder().encode(JSON.stringify({ ...datos, f: fs }));
  const out = new Uint8Array(4 + cab.length + peso); new DataView(out.buffer).setUint32(0, cab.length); out.set(cab, 4); let o = 4 + cab.length; for (const b of bs) { out.set(b, o); o += b.length; }
  return new Response(out, { headers: { "content-type": "application/octet-stream", "cache-control": "private, no-store" } });
}

// GET /api/lienzo/ficha?k= → lo que se lee al tocar una ficha
export async function fichaLienzo(env, url) {
  const db = env.DB, k = String(url.searchParams.get("k") || "").slice(0, 140);
  if (k.startsWith("p:")) { const p = await db.prepare("SELECT id, titulo, titulo_orig, porque, resumen_orig, revista, fecha FROM papers WHERE id = ? AND estado = 'listo'").bind(k.slice(2)).first(); let r = p?.porque || ""; if (/^[[{]/.test(r)) { try { const o = JSON.parse(r); r = o.entrada || o.resumen || o.porque || (Array.isArray(o) ? String(o[0]?.x || o[0] || "") : ""); } catch { r = ""; } } return p && { t: p.titulo || p.titulo_orig, r: String(r).replace(/\*\*/g, "").slice(0, 420), u: "/papers/" + p.id, i: "/papers/img/" + p.id }; }
  if (k.startsWith("u:")) { const u = await db.prepare("SELECT id, empresa, frase, resumen, fotos FROM unicornios WHERE id = ? AND estado = 'listo'").bind(k.slice(2)).first(); let f = null; try { f = JSON.parse(u?.fotos || "[]")[0]; } catch {} return u && { t: u.empresa, r: String(u.frase || u.resumen || "").replace(/\*\*/g, "").slice(0, 420), u: "/unicornios/" + u.id, i: f ? `/unicornios/img/${u.id}-${f.k || 0}.jpg?v=${f.v || 1}` : "" }; }
  if (!/^[0-9a-f]{18}$/.test(k)) return null;
  const a = await db.prepare("SELECT id, url, titulo, titulo_orig, resumen, desc_orig, imagen, foto_c, foto_v FROM articulos WHERE id = ? AND titulo IS NOT NULL").bind(k).first();
  return a && { t: a.titulo || a.titulo_orig, r: a.resumen || "", u: ligaNoticia(a), o: a.url, i: "/foto/" + a.id + (a.foto_v >= 2 ? "?m=1" : ""), c: a.foto_c || "" };
}
