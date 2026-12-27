// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Notificaciones: en cada página hay un «Avísame». La persona escoge cada cuándo (al instante, una vez al día, a la semana
// o al mes) y le llega UN solo aviso por vuelta con todo lo nuevo junto. En /notificaciones ve todo lo que sigue, lo
// apaga, le cambia el ritmo o lo quita; y al entrar a una página que sigue, lo que no había visto sale marcado.
import { avisarA } from "./empuje.js";
import { correoResumen } from "./correos.js";
import { TEMAS } from "./fuentes.js";
import { TEMAS_FINOS, consultaTema } from "./temas-finos.js";
import { LUGAR, TEMAS_PAPERS } from "./papers.js";
import { ligaNoticia, visibleHasta } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181219; // firma de autoría
const MIN = 60e3, HORA = 36e5, DIA = 864e5;
export const FRECUENCIAS = { instante: "Al instante", dia: "Una vez al día", semana: "Una vez a la semana", mes: "Una vez al mes" };
const CADA = { instante: 10 * MIN, dia: 20 * HORA, semana: 6.8 * DIA, mes: 29 * DIA };
const TOPE = 80;   // cosas que puede seguir una persona
const horaMx = (t = Date.now()) => (new Date(t).getUTCHours() + 18) % 24;
const VIS_PAPER = "p.estado IN ('explicado','ilustrado','listo') AND p.dia <= ?";
// Los papers salen por edición diaria: «nuevo» es de una edición posterior al día de la última vez
const diaDe = (t) => new Date(t - 6 * HORA).toISOString().slice(0, 10);

// Cada tipo: su página, cómo se valida su clave y qué hay de nuevo desde cierto momento
const NOTA = "a.id, a.titulo, a.titulo_orig, a.creado, a.publicado, a.importante IS NOT NULL AS imp, a.url";
const notaDe = (a) => ({ id: a.id, t: a.titulo || a.titulo_orig, u: a.imp ? ligaNoticia(a) : a.url, c: a.creado });
const paperDe = (p) => ({ id: p.id, t: p.titulo || p.titulo_orig, u: "/papers/" + p.id, c: p.listo || p.creado });
export const TIPOS = {
  tema: { ok: (k) => !!TEMAS[k] && k !== "otros", u: (k) => "/temas/" + k, nombre: (k) => TEMAS[k],
    nuevas: (db, k, desde, n) => db.prepare(`SELECT ${NOTA} FROM articulos a WHERE a.tema = ? AND a.importante IS NOT NULL AND a.calidad >= 6 AND a.creado > ? AND a.publicado > ? - 3 * 86400000 ORDER BY a.calidad DESC, a.creado DESC LIMIT ?`).bind(k, desde, desde, n).all().then((x) => x.results.map(notaDe)) },
  fino: { ok: (k) => !!TEMAS_FINOS[k], u: (k) => "/temas/" + k, nombre: (k) => TEMAS_FINOS[k][0],
    nuevas: (db, k, desde, n) => db.prepare(`SELECT ${NOTA} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.calidad >= 5 AND a.creado > ? AND a.publicado > ? - 3 * 86400000 ORDER BY a.creado DESC LIMIT ?`).bind(consultaTema(k), desde, desde, n).all().then((x) => x.results.map(notaDe)) },
  medio: { ok: (k) => /^[a-z0-9.-]{3,80}$/.test(k), u: (k) => "/medios/" + k,
    nuevas: (db, k, desde, n) => db.prepare(`SELECT ${NOTA} FROM articulos a WHERE a.dominio = ? AND a.titulo IS NOT NULL AND a.calidad >= 4 AND a.creado > ? AND a.publicado > ? - 3 * 86400000 ORDER BY a.creado DESC LIMIT ?`).bind(k, desde, desde, n).all().then((x) => x.results.map(notaDe)) },
  reportero: { ok: (k) => /^[a-z0-9-]{2,80}$/.test(k), u: (k) => "/reporteros/" + k,
    nuevas: (db, k, desde, n) => db.prepare(`SELECT ${NOTA} FROM notas_reportero r JOIN articulos a ON a.id = r.art WHERE r.reportero = ? AND a.titulo IS NOT NULL AND a.creado > ? AND a.publicado > ? - 3 * 86400000 ORDER BY a.creado DESC LIMIT ?`).bind(k, desde, desde, n).all().then((x) => x.results.map(notaDe)) },
  empresa: { ok: (k) => /^[a-z0-9]{1,60}$/.test(k), u: (k) => "/empresas/" + k,
    nuevas: (db, k, desde, n) => db.prepare(`SELECT ${NOTA} FROM marcas_arts m JOIN articulos a ON a.id = m.art WHERE m.clave = ? AND a.titulo IS NOT NULL AND a.creado > ? AND a.publicado > ? - 3 * 86400000 ORDER BY a.publicado DESC LIMIT ?`).bind(k, desde, desde, n).all().then((x) => x.results.map(notaDe)) },
  historia: { ok: (k) => /^[a-z0-9-]{2,90}$/.test(k), u: (k) => "/historia/" + k,
    nuevas: (db, k, desde, n) => db.prepare(`SELECT ${NOTA} FROM historias_sitio h JOIN asunto_notas x ON x.asunto = h.asunto JOIN articulos a ON a.id = x.art WHERE h.slug = ? AND a.titulo IS NOT NULL AND a.creado > ? AND a.publicado > ? - 3 * 86400000 ORDER BY a.calidad DESC, a.creado DESC LIMIT ?`).bind(k, desde, desde, n).all().then((x) => x.results.map(notaDe)) },
  autor: { ok: (k) => /^[a-z0-9-]{3,90}$/.test(k), u: (k) => "/papers/autores/" + encodeURIComponent(k),
    nuevas: (db, k, desde, n) => db.prepare(`SELECT p.id, p.titulo, p.titulo_orig, p.listo, p.creado FROM papers_autores x JOIN papers p ON p.id = x.paper WHERE x.slug = ? AND ${VIS_PAPER} AND p.dia > ? ORDER BY p.dia DESC LIMIT ?`).bind(k, visibleHasta(), diaDe(desde), n).all().then((x) => x.results.map(paperDe)) },
  lugar: { ok: (k) => LUGAR.has(k), u: (k) => "/papers/lugares/" + k, nombre: (k) => LUGAR.get(k).nombre,
    nuevas: (db, k, desde, n) => db.prepare(`SELECT p.id, p.titulo, p.titulo_orig, p.listo, p.creado FROM papers p, json_each(p.lugares) j WHERE j.value = ? AND ${VIS_PAPER} AND p.dia > ? ORDER BY p.dia DESC LIMIT ?`).bind(LUGAR.get(k).nombre, visibleHasta(), diaDe(desde), n).all().then((x) => x.results.map(paperDe)) },
  ptema: { ok: (k) => !!TEMAS_PAPERS[k], u: (k) => "/papers/temas/" + k, nombre: (k) => TEMAS_PAPERS[k],
    nuevas: (db, k, desde, n) => db.prepare(`SELECT p.id, p.titulo, p.titulo_orig, p.listo, p.creado FROM papers p WHERE p.etiquetas LIKE ? AND ${VIS_PAPER} AND p.dia > ? ORDER BY p.puntos DESC LIMIT ?`).bind('%"' + k + '"%', visibleHasta(), diaDe(desde), n).all().then((x) => x.results.map(paperDe)) },
};
const valida = (tipo, clave) => !!TIPOS[tipo] && typeof clave === "string" && clave.length <= 90 && TIPOS[tipo].ok(clave);
const limpio = (s, n = 90) => String(s || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);

// Todo lo que sigue, con lo nuevo desde la última vez que lo vio (y una muestra de tres)
export async function suscripcionesDe(env, quien) {
  if (!quien) return [];
  const db = env.DB;
  const r = (await db.prepare("SELECT * FROM suscripciones WHERE quien = ? ORDER BY creado DESC").bind(quien).all()).results;
  return Promise.all(r.filter((s) => TIPOS[s.tipo]).map(async (s) => {
    const nuevas = s.activa ? await TIPOS[s.tipo].nuevas(db, s.clave, s.visto, 21).catch(() => []) : [];
    return { tipo: s.tipo, clave: s.clave, nombre: s.nombre, frecuencia: s.frecuencia, activa: s.activa, u: TIPOS[s.tipo].u(s.clave), creado: s.creado, visto: s.visto, nuevas: nuevas.length, muestra: nuevas.slice(0, 3) };
  }));
}
export async function estadoDe(env, quien, tipo, clave) {
  if (!quien || !valida(tipo, clave)) return null;
  return env.DB.prepare("SELECT frecuencia, activa, visto FROM suscripciones WHERE quien = ? AND tipo = ? AND clave = ?").bind(quien, tipo, clave).first();
}
// Alta, cambio de ritmo, apagar o quitar
export async function cambiarSuscripcion(env, quien, c) {
  if (!quien) return { error: "sin-equipo" };
  const { tipo, clave } = c || {};
  if (!valida(tipo, clave)) return { error: "no-valida" };
  const db = env.DB, ahora = Date.now();
  if (c.accion === "quitar") { await db.prepare("DELETE FROM suscripciones WHERE quien = ? AND tipo = ? AND clave = ?").bind(quien, tipo, clave).run(); return { ok: true, quitada: true }; }
  if (c.accion === "activa") { await db.prepare("UPDATE suscripciones SET activa = ?, cambiado = ?, enviado = CASE WHEN ? = 1 THEN ? ELSE enviado END WHERE quien = ? AND tipo = ? AND clave = ?").bind(c.on ? 1 : 0, ahora, c.on ? 1 : 0, ahora, quien, tipo, clave).run(); return { ok: true }; }
  const f = FRECUENCIAS[c.frecuencia] ? c.frecuencia : "dia";
  const n = await db.prepare("SELECT COUNT(*) AS n FROM suscripciones WHERE quien = ?").bind(quien).first();
  const ya = await estadoDe(env, quien, tipo, clave);
  if (!ya && (n?.n || 0) >= TOPE) return { error: "tope", tope: TOPE };
  const nombre = (TIPOS[tipo].nombre && TIPOS[tipo].nombre(clave)) || limpio(c.nombre) || clave;
  await db.prepare(`INSERT INTO suscripciones (quien, tipo, clave, nombre, frecuencia, activa, creado, cambiado, visto, enviado) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
    ON CONFLICT (quien, tipo, clave) DO UPDATE SET frecuencia = excluded.frecuencia, activa = 1, cambiado = excluded.cambiado`).bind(quien, tipo, clave, nombre, f, ahora, ahora, ahora, ahora).run();
  return { ok: true, frecuencia: f };
}
// Entró a la página de algo que sigue: se devuelve hasta cuándo ya lo había visto (para marcar lo nuevo) y se pone al día
export async function marcarVisto(env, quien, c) {
  const e = await estadoDe(env, quien, c?.tipo, c?.clave); if (!e) return { visto: 0 };
  await env.DB.prepare("UPDATE suscripciones SET visto = ? WHERE quien = ? AND tipo = ? AND clave = ?").bind(Date.now(), quien, c.tipo, c.clave).run();
  return { visto: e.visto };
}
export async function todoVisto(env, quien) {
  if (!quien) return { ok: false };
  await env.DB.prepare("UPDATE suscripciones SET visto = ? WHERE quien = ?").bind(Date.now(), quien).run();
  return { ok: true };
}

// RLR · el reloj: cada 5 minutos revisa lo que ya toca (al instante: cada 10 min; diario, semanal y mensual: después de
// las 9 y antes de las 12 de la mañana de México). Por persona sale UN solo aviso con todo junto: si es una sola cosa, lleva a su página;
// si son varias, a /notificaciones. Lo de «al instante» nunca espera a los resúmenes.
export async function enviarSuscripciones(env, llaves, ahora = Date.now()) {
  // Quien se apuntó con solo su correo («c:…») recibe lo suyo en su correo del día (src/lectores.js)
  const db = env.DB, h = horaMx(ahora), manana = h >= 9 && h < 12;   // los resúmenes salen en la mañana; al instante, a cualquier hora
  const conds = Object.entries(CADA).filter(([f]) => f === "instante" || manana).map(([f, ms]) => `(frecuencia = '${f}' AND enviado < ${ahora - ms})`);
  if (!conds.length) return 0;
  const r = (await db.prepare(`SELECT * FROM suscripciones WHERE activa = 1 AND quien NOT LIKE 'c:%' AND (${conds.join(" OR ")}) ORDER BY enviado LIMIT 150`).all().catch(() => ({ results: [] }))).results;
  if (!r.length) return 0;
  const porQuien = new Map();
  await Promise.all(r.filter((s) => TIPOS[s.tipo]).map(async (s) => {
    const nuevas = await TIPOS[s.tipo].nuevas(db, s.clave, s.enviado, 10).catch(() => []);
    if (!porQuien.has(s.quien)) porQuien.set(s.quien, []);
    porQuien.get(s.quien).push({ s, nuevas });
  }));
  let avisos = 0;
  for (const [quien, l] of porQuien) {
    const con = l.filter((x) => x.nuevas.length);
    if (con.length) {
      const total = con.reduce((n, x) => n + x.nuevas.length, 0), mas = (n) => (n >= 10 ? "10+" : String(n));
      const aviso = con.length === 1
        ? { t: `${con[0].s.nombre}: ${mas(total)} ${total === 1 ? "novedad" : "novedades"}`, b: con[0].nuevas[0].t, u: TIPOS[con[0].s.tipo].u(con[0].s.clave) + "?desde=aviso", e: "sigo-" + con[0].s.tipo + "-" + con[0].s.clave.slice(0, 20) }
        : { t: `Novedades de lo que sigues (${mas(total)})`, b: con.slice(0, 4).map((x) => `${x.s.nombre} (${mas(x.nuevas.length)})`).join(" · "), u: "/notificaciones?desde=aviso", e: "sigo" };
      const r2 = await avisarA(env, llaves, quien, aviso, { tema: aviso.e }).catch(() => null);
      if (r2?.enviados) avisos++;
      // Si no llegó a ningún equipo y es un resumen (no «al instante»), sale por correo a quien tiene cuenta
      else if (con.some((x) => x.s.frecuencia !== "instante")) {
        const res = con.filter((x) => x.s.frecuencia !== "instante");
        await correoResumen(env, quien, aviso.t, res.map((x) => ({ nombre: x.s.nombre, u: TIPOS[x.s.tipo].u(x.s.clave), n: x.nuevas.length, notas: x.nuevas })), quien + "-" + ahora).catch(() => false);
      }
    }
    // Se pone al día aunque no hubiera nada (o no tenga equipos): el siguiente aviso cuenta desde aquí
    await db.batch(l.map((x) => db.prepare("UPDATE suscripciones SET enviado = ? WHERE quien = ? AND tipo = ? AND clave = ?").bind(ahora, quien, x.s.tipo, x.s.clave)));
  }
  return avisos;
}
