// RLR · Ricardo López Reyero · Noticias CapitalTorreon · 19-dic-2026
// Papers monetizables. Ricardo: «los papers más monetizables, no en 10 años, sino papers que se puedan monetizar el
// año que sigue… de cada 1,000, 6 nada más: 3 tops y 3 no tops… que lo dejes todo digerido, listo en la aplicación,
// a ver si alguien lo agarra y lo quiere monetizar. Lo primero es que sea visual».
//
// 1. Primera pasada (barata): el editor califica cada paper de 0 a 100: ¿alguien puede cobrar con esto en 12 meses?
// 2. A fondo: los mejores se leen completos y salen con qué se vende, quién paga, cómo se cobra, los primeros 12 meses,
//    qué hace falta, por qué ya y los riesgos.
// 3. Cupo: de cada 1,000 papers, 3 «muy monetizables» y 3 «monetizables». Se reparte de nuevo cada vuelta.

import { pedirJSON } from "./ia.js";
import { visibleHasta } from "./sitios.js";

const MIN = 60e3;
const LISTOS = "estado IN ('explicado','ilustrado','listo')";
const jsonDe = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
const recorta = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);
const sinMarcas = (s) => String(s || "").replace(/\*\*/g, "");
const ANIO = () => new Date().getUTCFullYear() + (new Date().getUTCMonth() === 11 ? 1 : 0);   // «el año que sigue»: en diciembre ya es el próximo

const SIS_CRIBA = () => `Eres analista de negocios y lees ciencia todos los días. Para cada paper calificas de 0 a 100 qué tan probable es que alguien (una empresa, un emprendedor, una clínica, un despacho, un colegio o universidad, un laboratorio, una agencia, un gobierno) pueda COBRAR dinero con su resultado en los próximos 12 meses (en ${ANIO()}), sin años de investigación extra ni aprobaciones regulatorias largas.
Escala:
0–15: ciencia básica o teórica; no hay producto.
16–39: hay aplicación, pero a años de distancia.
40–59: hay producto, pero necesita desarrollo serio o permisos largos (fármacos nuevos, dispositivos médicos de riesgo, hardware que no existe).
60–79: un producto o servicio vendible en ${ANIO()} con un equipo chico (software, método, protocolo, diagnóstico con lo que ya existe, consultoría, contenido, un dato que alguien pagaría).
80–100: casi listo: se puede vender o licenciar ya, el comprador tiene el problema hoy y el paper da la ventaja.
Sé muy estricto: de cada 100 papers, a lo más 3 merecen 70 o más. Física fundamental, astronomía, paleontología, historia, fármacos en etapa temprana y mecanismos celulares casi siempre van debajo de 25.
Devuelve JSON: {"r":[{"i":número,"p":calificación,"y":"por qué, en 12 palabras o menos"}]}, uno por paper y en el mismo orden.`;

const SIS_FONDO = () => `Eres analista de negocios en México y lees ciencia para encontrar oportunidades reales. Te doy un paper ya explicado en español. Dime cómo alguien podría ganar dinero con él en los próximos 12 meses (en ${ANIO()}), no en 10 años.
Reglas:
- Español de México, claro y directo, sin palabras de moda.
- NO inventes cifras de mercado, precios, montos ni porcentajes. Si das un número, debe venir del paper.
- No prometas resultados. Si algo depende de licenciar una patente, de hablar con los autores o de un permiso, dilo.
- Si en realidad no se puede cobrar en 12 meses, dalo bajo y dilo sin rodeos.
Calificación "p" (0 a 100) con la misma vara: 0–15 ciencia básica; 16–39 aplicación a años; 40–59 producto con desarrollo serio o permisos largos; 60–79 vendible en ${ANIO()} con un equipo chico; 80–100 casi listo, con comprador que tiene el problema hoy.
Devuelve JSON:
{"p":número,
 "linea":"la oportunidad en una frase (máx. 25 palabras)",
 "producto":"qué se vende exactamente (máx. 40 palabras)",
 "paga":"quién paga y qué problema le resuelve hoy (máx. 40 palabras)",
 "cobro":"cómo se cobra: licencia, servicio, suscripción, venta, consultoría… (máx. 30 palabras)",
 "pasos":["meses 1 a 3: …","meses 4 a 6: …","meses 7 a 12: …"],
 "falta":"qué hace falta para arrancar: equipo, datos, permisos, alianza con los autores (máx. 40 palabras)",
 "ya":"por qué se puede en ${ANIO()} y no en 10 años (máx. 35 palabras)",
 "riesgos":["…","…"],
 "mexico":"la oportunidad concreta en México, o vacío si no aplica (máx. 35 palabras)"}`;

// ---------- 1. Primera pasada ----------
async function cribar(env, filas) {
  const lista = filas.map((p, i) => {
    const d = jsonDe(p.datos, {});
    return `${i}. ${recorta(p.titulo || p.titulo_orig, 160)} | ${recorta(p.titulo_orig, 160)} | ${p.area || ""} · ${p.revista || ""}\n   ${recorta(sinMarcas(d.frase), 260)} ${recorta(p.resumen_orig, 420)}`;
  }).join("\n");
  const r = await pedirJSON(env, SIS_CRIBA(), lista, { tokens: 1600, ms: 90000, temp: 0.1 });
  const out = new Map();
  for (const x of Array.isArray(r?.r) ? r.r : []) { const i = Number(x?.i), p = Math.round(Number(x?.p)); if (filas[i] && Number.isFinite(p)) out.set(filas[i].id, { p: Math.max(0, Math.min(100, p)), y: recorta(x.y, 140) }); }
  return out;
}

async function enParalelo(tareas, n) {
  const res = []; let k = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (k < tareas.length) { const i = k++; res[i] = await tareas[i]().catch((e) => { console.warn("dinero", e?.message || e); return null; }); } }));
  return res;
}

// ---------- 2. A fondo ----------
async function aFondo(env, p) {
  const d = jsonDe(p.datos, {});
  const lectura = (d.lectura || []).map((s) => `## ${s.titulo}\n${(s.parrafos || []).join("\n")}`).join("\n\n");
  const texto = `TÍTULO: ${p.titulo || p.titulo_orig}\nORIGINAL: ${p.titulo_orig}\nREVISTA: ${p.revista || ""} · ÁREA: ${p.area || ""} · FIRMAN: ${(jsonDe(p.lugares, [])).join(", ")}\nIDEA: ${sinMarcas(d.frase)}\nLO ESENCIAL:\n- ${(d.clave || []).map(sinMarcas).join("\n- ")}\n\n${sinMarcas(lectura).slice(0, 7000)}`;
  const r = await pedirJSON(env, SIS_FONDO(), texto, { tokens: 1400, ms: 90000, temp: 0.2 });
  if (!r || !Number.isFinite(Number(r.p)) || !r.producto) return null;
  const lista = (x, n, m) => (Array.isArray(x) ? x : []).map((y) => recorta(y, m)).filter(Boolean).slice(0, n);
  return {
    p: Math.max(0, Math.min(100, Math.round(Number(r.p)))), linea: recorta(r.linea, 220), producto: recorta(r.producto, 320), paga: recorta(r.paga, 320), cobro: recorta(r.cobro, 260),
    pasos: lista(r.pasos, 4, 260), falta: recorta(r.falta, 320), ya: recorta(r.ya, 300), riesgos: lista(r.riesgos, 3, 220), mexico: recorta(r.mexico, 300), anio: ANIO(), t: Date.now(),
  };
}

// ---------- 3. El cupo: 3 + 3 por cada 1,000 ----------
export async function repartir(env) {
  const db = env.DB, hasta = visibleHasta();
  const tot = (await db.prepare(`SELECT COUNT(*) AS n FROM papers WHERE ${LISTOS} AND dia <= ?`).bind(hasta).first())?.n || 0;
  const cupo = Math.max(1, Math.round((tot * 3) / 1000));
  const r = (await db.prepare(`SELECT id, dinero_fondo AS f, dinero_pts AS p FROM papers WHERE ${LISTOS} AND dia <= ? AND dinero IS NOT NULL ORDER BY dinero_fondo DESC, dinero_pts DESC, puntos DESC LIMIT ?`).bind(hasta, cupo * 2).all()).results;
  const muy = r.filter((x) => x.f >= 65).slice(0, cupo), ids = new Set(muy.map((x) => x.id));
  const si = r.filter((x) => !ids.has(x.id) && x.f >= 50).slice(0, cupo);
  await db.batch([
    db.prepare("UPDATE papers SET dinero_nivel = 0 WHERE dinero_nivel <> 0 AND id NOT IN (SELECT value FROM json_each(?))").bind(JSON.stringify([...muy, ...si].map((x) => x.id))),
    db.prepare("UPDATE papers SET dinero_nivel = 2 WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(muy.map((x) => x.id))),
    db.prepare("UPDATE papers SET dinero_nivel = 1 WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(si.map((x) => x.id))),
  ]);
  return { tot, cupo, muy: muy.length, si: si.length };
}

// La vuelta del reloj (fuera de horas pico): criba lo que falta, analiza a fondo a los mejores y reparte
export async function dineroAlDia(env, { lotes = 20, porLote = 20, fondo = 12 } = {}) {
  const db = env.DB, ahora = Date.now();
  const filas = (await db.prepare(`SELECT id, titulo, titulo_orig, area, revista, resumen_orig, datos FROM papers WHERE ${LISTOS} AND (dinero_rev = 0 OR (dinero_rev < 0 AND dinero_rev > ?)) ORDER BY dia DESC, puntos DESC LIMIT ?`).bind(-(ahora - 30 * MIN), lotes * porLote).all()).results;
  let cribados = 0;
  if (filas.length) {
    for (let i = 0; i < filas.length; i += 90) await db.prepare("UPDATE papers SET dinero_rev = ? WHERE id IN (SELECT value FROM json_each(?))").bind(-ahora, JSON.stringify(filas.slice(i, i + 90).map((x) => x.id))).run();
    const grupos = []; for (let i = 0; i < filas.length; i += porLote) grupos.push(filas.slice(i, i + porLote));
    const res = await enParalelo(grupos.map((g) => () => cribar(env, g)), 10);
    const ops = [];
    res.forEach((m, k) => { for (const p of grupos[k]) { const x = m?.get(p.id); ops.push(x ? db.prepare("UPDATE papers SET dinero_pts = ?, dinero_rev = ? WHERE id = ?").bind(x.p, Date.now(), p.id) : db.prepare("UPDATE papers SET dinero_rev = 0 WHERE id = ?").bind(p.id)); if (x) cribados++; } });
    for (let i = 0; i < ops.length; i += 80) await db.batch(ops.slice(i, i + 80));
  }
  // A fondo, solo cuando ya no falta nadie por cribar: los mejores de la primera pasada (unos 15 de cada 1,000)
  const falta = (await db.prepare(`SELECT COUNT(*) AS n FROM papers WHERE ${LISTOS} AND dinero_rev <= 0`).first())?.n || 0;
  let analizados = 0;
  if (!falta) {
    const tot = (await db.prepare(`SELECT COUNT(*) AS n FROM papers WHERE ${LISTOS}`).first())?.n || 0, k = Math.max(30, Math.round((tot * 15) / 1000));
    const corte = (await db.prepare(`SELECT dinero_pts AS p FROM papers WHERE ${LISTOS} AND dinero_pts IS NOT NULL ORDER BY dinero_pts DESC LIMIT 1 OFFSET ?`).bind(k - 1).first())?.p ?? 60;
    const cand = (await db.prepare(`SELECT * FROM papers WHERE ${LISTOS} AND dinero IS NULL AND dinero_pts >= ? ORDER BY dinero_pts DESC, puntos DESC LIMIT ?`).bind(Math.max(55, corte), fondo).all()).results;
    const res = await enParalelo(cand.map((p) => () => aFondo(env, p)), 6);
    const ops = [];
    res.forEach((a, i) => { if (a) { analizados++; ops.push(db.prepare("UPDATE papers SET dinero = ?, dinero_fondo = ? WHERE id = ?").bind(JSON.stringify(a), a.p, cand[i].id)); } else ops.push(db.prepare("UPDATE papers SET dinero = '{}', dinero_fondo = 0 WHERE id = ?").bind(cand[i].id)); });
    if (ops.length) await db.batch(ops);
  }
  const reparto = await repartir(env);
  return { cribados, falta, analizados, ...reparto };
}

// ---------- Lo visual ----------
export const NIVEL = { 2: { corto: "Muy monetizable", largo: "Muy monetizable en 12 meses" }, 1: { corto: "Monetizable", largo: "Monetizable en 12 meses" } };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// La moneda: un solo símbolo de pesos. Llena (verde) = muy monetizable; de contorno = monetizable.
export const moneda = (p, grande) => (p?.dinero_nivel > 0 ? `<span class="p-moneda${p.dinero_nivel === 2 ? " muy" : ""}${grande ? " grande" : ""}" title="${NIVEL[p.dinero_nivel].largo}" aria-label="${NIVEL[p.dinero_nivel].largo}">$</span>` : "");
export const insigniaDinero = (p) => (p?.dinero_nivel > 0 ? `<span class="p-ins p-ins-dinero${p.dinero_nivel === 2 ? " muy" : ""}">${moneda(p)}${NIVEL[p.dinero_nivel].corto}</span>` : "");

export function seccionDinero(p) {
  const a = jsonDe(p.dinero, null);
  if (!(p.dinero_nivel > 0) || !a?.producto) return "";
  const fila = (t, x) => (x ? `<div><dt>${t}</dt><dd>${esc(x)}</dd></div>` : "");
  return `<section class="p-dinero${p.dinero_nivel === 2 ? " muy" : ""}" aria-labelledby="p-dinero">
    <div class="p-dinero-cab">${moneda(p, true)}<div><p class="p-dinero-nivel">${NIVEL[p.dinero_nivel].largo} · ${a.anio || ""}</p><h2 id="p-dinero">${esc(a.linea || "Cómo se puede cobrar con esto")}</h2></div></div>
    <dl class="p-dinero-dl">${fila("Qué se vende", a.producto)}${fila("Quién paga", a.paga)}${fila("Cómo se cobra", a.cobro)}${fila("En México", a.mexico)}${fila("Por qué ya y no en 10 años", a.ya)}${fila("Qué hace falta", a.falta)}</dl>
    ${a.pasos?.length ? `<h3>Los primeros 12 meses</h3><ol class="p-dinero-pasos">${a.pasos.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}
    ${a.riesgos?.length ? `<h3>Riesgos</h3><ul class="p-dinero-riesgos">${a.riesgos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    <p class="p-nota">Lectura del editor (IA) para quien quiera emprender con este paper. Solo 3 de cada 1,000 papers llevan esta marca de ${NIVEL[p.dinero_nivel].corto.toLowerCase()}. No es asesoría de inversión: antes de meter dinero, habla con los autores y con expertos del ramo. <a href="/papers/monetizables">Ver todos los monetizables</a></p>
  </section>`;
}
