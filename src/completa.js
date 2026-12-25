// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Toda noticia que se le enseña a alguien queda completa: lo importante con sus negritas, su foto en la mejor calidad,
// la galería y la firma del reportero. Se hace una sola vez, en el momento en que se expone, y se guarda para siempre:
// la siguiente persona que la vea (en su feed, en la página del medio o en la del reportero) ya la encuentra lista.
import { DurableObject } from "cloudflare:workers";
import { importanteDe } from "./buscador.js";
import { marcarUna } from "./claves.js";
import { mejorarFotos } from "./fotos.js";
import { repasarFirmas } from "./reporteros.js";
import { vozDe, nuevasHoy } from "./voz.js";
import { horaCara } from "./ia.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const POR_VUELTA = 30, INTENTOS = 3, CANDADO = 6 * 60_000, FILA_MAXIMA = 400;
// Narraciones que se hacen solas al exponer, por día. En 0, la voz se hace cuando alguien le pica «Escuchar»
// (y de ahí queda guardada). Cada narración gasta unos 1,150 caracteres del plan de voz.
export const NARRAR_AL_EXPONER = 0;

const marcas = (n) => Array(n).fill("?").join(",");
const esId = (x) => typeof x === "string" && /^[0-9a-f]{18}$/.test(x);

// Qué le falta a una noticia (vacío = completa)
function faltaA(a) {
  const f = [];
  let o = null; try { o = JSON.parse(a.importante || "null"); } catch {}
  if (!o || Array.isArray(o)) f.push("importante"); else if (!Array.isArray(o.claves)) f.push("negritas");
  if (a.foto_v == null) f.push("foto");
  const conFoto = !!a.imagen && !/(^|\.)news\.google\.com$/i.test(a.dominio || "");
  if (conFoto && a.fotos == null) f.push("galeria");
  if (a.autor_rev == null) f.push("firma");
  return f;
}

const almacen = (env) => env.ALMACEN.get(env.ALMACEN.idFromName("almacen"));

// Se llama al servir tarjetas: las que no están completas entran a la fila y el almacén empieza a completarlas en ese momento
export async function exponer(env, ids) {
  ids = [...new Set((ids || []).filter(esId))].slice(0, 40);
  if (!ids.length) return 0;
  const db = env.DB;
  const r = await db.prepare(`SELECT id FROM articulos WHERE id IN (${marcas(ids.length)}) AND lista IS NULL AND titulo IS NOT NULL`).bind(...ids).all();
  const faltan = ids.filter((id) => r.results.some((x) => x.id === id));   // en el orden en que salen en pantalla
  if (!faltan.length) return 0;
  const fila = await db.prepare("SELECT COUNT(*) AS n FROM por_completar WHERE t > ?").bind(DE_TANDA).first();
  if ((fila?.n || 0) >= FILA_MAXIMA) return 0;   // la fila tiene tope: nadie puede hacerla crecer sin fin (las de las tandas van aparte)
  // La que va más arriba en pantalla se completa primero
  const ahora = Date.now();
  await db.batch(faltan.map((id, i) => db.prepare("INSERT OR IGNORE INTO por_completar (art, t) VALUES (?, ?)").bind(id, ahora - i)));
  await almacen(env).avisar();
  return faltan.length;
}

// El reloj también lo despierta cada vuelta, por las que se quedaron esperando otro intento
export const despertarAlmacen = (env) => almacen(env).avisar();

// Las siguientes de la fila (las más recientes primero)
async function completarPendientes(env, n = POR_VUELTA) {
  const r = await env.DB.prepare("SELECT art FROM por_completar WHERE tomada IS NULL OR tomada < ? ORDER BY t DESC LIMIT ?").bind(Date.now() - CANDADO, n).all();
  return completar(env, r.results.map((x) => x.art));
}

// RLR · el almacén trabaja aparte de la página: completa la fila de seis en seis, sin el límite de tiempo de una visita,
// y sigue hasta dejarla vacía
export class Almacen extends DurableObject {
  async avisar() { if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 50); }
  async alarm() {
    try { await completarPendientes(this.env); } catch (e) { console.warn("almacén:", e?.message || e); }
    // Sigue mientras haya alguna lista para trabajar; las que esperan otro intento (foto, firma) se retoman justo al vencer su candado
    const ahora = Date.now();
    const q = await this.env.DB.prepare("SELECT SUM(tomada IS NULL OR tomada < ?) AS listas, MIN(tomada) AS prox FROM por_completar").bind(ahora - CANDADO).first().catch(() => null);
    if (q?.listas) { await this.ctx.storage.setAlarm(ahora + 200); return; }
    if (q?.prox) await this.ctx.storage.setAlarm(q.prox + CANDADO + 1000);
    // Fila vacía: si DeepSeek cobra la mitad, entra lo siguiente de las tandas
    if (!horaCara()) { const n = await alimentarTanda(this.env, false).catch((e) => { console.warn("tandas:", e?.message || e); return 0; }); if (n) await this.ctx.storage.setAlarm(Date.now() + 200); }
  }
}

export async function completar(env, ids) {
  if (!ids.length) return 0;
  const db = env.DB, ahora = Date.now();
  // Candado: dos vueltas (o dos personas viendo lo mismo) no trabajan la misma noticia a la vez
  const t = await db.prepare(`UPDATE por_completar SET tomada = ?, intentos = intentos + 1 WHERE art IN (${marcas(ids.length)}) AND (tomada IS NULL OR tomada < ?) RETURNING art`).bind(ahora, ...ids, ahora - CANDADO).all();
  const mias = t.results.map((x) => x.art);
  if (!mias.length) return 0;
  // 1 · Lo importante (ya trae sus negritas); a las redactadas antes de las negritas, se les ponen
  await Promise.all(mias.map(async (id) => {
    const r = await importanteDe(env, id).catch(() => null);
    if (r && !Array.isArray(r.claves)) await marcarUna(env, id).catch(() => null);
  }));
  // 2 · La foto con su galería y la firma del reportero
  await Promise.allSettled([mejorarFotos(env, mias.length, mias), repasarFirmas(env, mias.length, mias)]);
  // 3 · La voz, si hay presupuesto del día para narrar sin que nadie lo pida
  if (NARRAR_AL_EXPONER > 0) {
    let quedan = NARRAR_AL_EXPONER - (await nuevasHoy(env));
    for (const id of mias) { if (quedan <= 0) break; const v = await vozDe(env, id, async () => true).catch(() => null); if (v && !v.error) quedan--; }
  }
  // 4 · ¿Quedó completa? Se marca y sale de la fila. Si tras varios intentos le sigue faltando algo, queda con lo que se pudo.
  const r = await db.prepare(`SELECT a.id, a.importante, a.foto_v, a.fotos, a.imagen, a.dominio, a.autor_rev, p.intentos FROM articulos a JOIN por_completar p ON p.art = a.id WHERE a.id IN (${marcas(mias.length)})`).bind(...mias).all();
  const ordenes = []; let completas = 0;
  for (const a of r.results) {
    const falta = faltaA(a);
    if (!falta.length) { completas++; ordenes.push(db.prepare("UPDATE articulos SET lista = ? WHERE id = ?").bind(Date.now(), a.id), db.prepare("DELETE FROM por_completar WHERE art = ?").bind(a.id)); }
    else if (a.intentos >= INTENTOS) { console.warn("completa: quedó sin", falta.join(", "), a.id); ordenes.push(db.prepare("UPDATE articulos SET lista = ? WHERE id = ?").bind(-Date.now(), a.id), db.prepare("DELETE FROM por_completar WHERE art = ?").bind(a.id)); }
    // Le falta algo: se queda apartada y se intenta otra vez en unos minutos
  }
  if (ordenes.length) await db.batch(ordenes);
  return completas;
}

// RLR · Las tandas: noticias del almacén escogidas para escribirles su resumen propio de una vez (para SEO). El reloj
// las pasa a la fila de 100 en 100, solo fuera de las horas pico de DeepSeek, y con una hora vieja para que lo que
// alguien está viendo ahorita siempre vaya primero.
const TANDA_A_LA_VEZ = 100, DE_TANDA = 2_000_000;   // las de las tandas entran con t chico (1,000,000 − su lugar)
export async function alimentarTanda(env, despertar = true) {
  const db = env.DB;
  // Cuentan solo las que nadie ha empezado: las que esperan otro intento (foto o firma) no frenan la tanda
  // Lo que frena es lo que falta escribir: las que ya tienen su resumen y solo esperan otro intento (foto, firma) no cuentan
  const fila = await db.prepare(`SELECT SUM(p.tomada IS NULL) AS libres, SUM(a.importante IS NULL) AS sin_resumen, COUNT(*) AS n FROM por_completar p JOIN articulos a ON a.id = p.art WHERE p.t < ?`).bind(DE_TANDA).first();
  if ((fila?.libres || 0) >= 40 || (fila?.sin_resumen || 0) >= 60 || (fila?.n || 0) >= 1500) return 0;
  const r = await db.prepare("SELECT art, orden FROM tandas WHERE puesta IS NULL ORDER BY orden LIMIT ?").bind(TANDA_A_LA_VEZ).all();
  // RLR · toda noticia buena del día (calidad 6 o más) se termina: cuando ya no hay tandas, entran las que falten
  if (!r.results.length) {
    const n = await db.prepare(`INSERT OR IGNORE INTO tandas (art, nombre, orden) SELECT id, 'del día', 50000 + ROW_NUMBER() OVER (ORDER BY calidad DESC, publicado DESC) FROM articulos
      WHERE calidad >= 6 AND titulo IS NOT NULL AND lista IS NULL AND creado > ? AND COALESCE(origen, '') NOT LIKE 'archivo:%' AND id NOT IN (SELECT art FROM tandas) AND id NOT IN (SELECT art FROM por_completar) ORDER BY calidad DESC LIMIT 300`).bind(Date.now() - 5 * 864e5).run().catch(() => null);
    if (!n?.meta?.changes) return 0;
    r.results = (await db.prepare("SELECT art, orden FROM tandas WHERE puesta IS NULL ORDER BY orden LIMIT ?").bind(TANDA_A_LA_VEZ).all()).results;
  }
  const ahora = Date.now();
  await db.batch([...r.results.map((x) => db.prepare("INSERT OR IGNORE INTO por_completar (art, t) VALUES (?, ?)").bind(x.art, 1_000_000 - x.orden)),
    // D1 acepta máximo 100 valores por consulta: se marcan de 90 en 90
    ...Array.from({ length: Math.ceil(r.results.length / 90) }, (_, k) => r.results.slice(k * 90, k * 90 + 90)).map((g) => db.prepare(`UPDATE tandas SET puesta = ? WHERE art IN (${marcas(g.length)})`).bind(ahora, ...g.map((x) => x.art)))]);
  if (despertar) await almacen(env).avisar();
  return r.results.length;
}
export async function estadoTandas(env) {
  return (await env.DB.prepare(`SELECT t.nombre, COUNT(*) AS total, SUM(t.puesta IS NOT NULL) AS puestas, SUM(a.importante IS NOT NULL) AS con_resumen, SUM(a.lista > 0) AS completas, SUM(a.lista < 0) AS a_medias
    FROM tandas t JOIN articulos a ON a.id = t.art GROUP BY t.nombre`).all().catch(() => ({ results: [] }))).results;
}

// Para el tablero: cuántas hay completas, cuántas quedaron a medias y cuántas esperan
export async function estadoAlmacen(env) {
  const [a, f] = await Promise.all([
    env.DB.prepare("SELECT COUNT(titulo) AS redactadas, SUM(lista > 0) AS completas, SUM(lista < 0) AS incompletas FROM articulos").first(),
    env.DB.prepare("SELECT (SELECT COUNT(*) FROM por_completar) AS n, (SELECT COUNT(*) FROM voces WHERE estado = 1) AS voces").first(),
  ]);
  return { redactadas: a?.redactadas || 0, completas: a?.completas || 0, incompletas: a?.incompletas || 0, enFila: f?.n || 0, narradas: f?.voces || 0 };
}
