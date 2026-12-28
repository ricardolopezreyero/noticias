// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Los lectores: quien se apunta con solo su correo, sin cuenta. Lo confirma desde su buzón y le llega
// a lo más un correo al día: lo nuevo de lo que sigue y, si las pidió, las 5 noticias del día. Se quita con un toque.
// Solo se le escribe a quien se apuntó. Se frena solo, aprende qué asunto y qué hora sirven más, y los lunes manda un resumen.
// ─────────────────────────────────────────────────────────────────────────────
import { relojDe } from "./avisos.js";
import { ligaNoticia } from "./sitios.js";
import { PORTADA } from "./puntaje.js";
import { chocan, notaCorreo, final, SISTEMA_DIA } from "./semanal.js";
import { TIPOS, cambiarSuscripcion } from "./suscripciones.js";
import { SITIO, esc, molde, tabla, p, porqueDe, zonaBuena, enviarCorreo, paginaCorreos } from "./correos.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", ZONA = "America/Monterrey", MIN = 60000, HORA = 36e5, DIA = 864e5;
export const TARDE = 15 * 60 + 33, MANANA = 11 * 60, CINCO = 5;
const TOPE_ALTAS = 300, PISO = 200, SABADO = 6;
const API = "https://api.resend.com/emails/";
const quienDe = (id) => "c:" + id;
const nuevoId = () => crypto.randomUUID().replace(/-/g, "");
export const correoValido = (c) => typeof c === "string" && c.length <= 160 && /^[^\s@<>"'(),;:\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(c);
const diaSemana = (dia) => new Date(dia + "T12:00:00Z").getUTCDay();

// La próxima vez que en su zona sean las «hora» (aunque esa noche cambie el horario)
export function proxima(zona, hora, ahora) {
  const base = Math.floor(ahora / MIN) * MIN, min = relojDe(zona, base).min, t = base + (min < hora ? hora - min : 1440 - min + hora) * MIN;
  return t + (hora - relojDe(zona, t).min) * MIN;
}

// ── Lo que ha aprendido ──────────────────────────────────────────────────────
// Dos asuntos y dos horas. Con menos de cien lectores no se prueba nada: todos a las 3:33
const PRUEBAS = { asunto: ["a", "b"], hora: [String(TARDE), String(MANANA)] }, LETRAS = { asunto: [0, 8], hora: [8, 16] };
export function escoger(clave, id, ajustes, activos, ahora = Date.now()) {
  const [a, b] = PRUEBAS[clave], g = ajustes[clave]; if (g && ahora - g.t < 90 * DIA && PRUEBAS[clave].includes(g.valor)) return g.valor;
  return activos < 100 ? a : parseInt(id.slice(...LETRAS[clave]), 16) % 2 ? b : a;
}
// Gana solo si hay suficientes correos y lectores, y la diferencia no puede ser casualidad
export function ganador(x, y) {
  if (Math.min(x.n, y.n) < 300 || Math.min(x.lectores, y.lectores) < 40) return null;
  const q = (x.clics + y.clics) / (x.n + y.n), e = Math.sqrt(q * (1 - q) * (1 / x.n + 1 / y.n)), z = e ? (x.clics / x.n - y.clics / y.n) / e : 0;
  return Math.abs(z) < 2.58 ? null : z > 0 ? x.v : y.v;
}
const ajustesDe = async (db) => Object.fromEntries((await db.prepare("SELECT clave, valor, t FROM correo_ajustes").all()).results.map((x) => [x.clave, x]));
const poner = (db, clave, valor, t) => db.prepare("INSERT INTO correo_ajustes (clave, valor, t) VALUES (?, ?, ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor, t = excluded.t").bind(clave, String(valor), t).run();
async function aprender(db, ajustes, ahora) {
  const van = [];
  for (const clave of Object.keys(PRUEBAS)) {
    if (ajustes[clave] && ahora - ajustes[clave].t < 90 * DIA) continue;
    const r = (await db.prepare(`SELECT CAST(${clave} AS TEXT) AS v, COUNT(*) AS n, COUNT(clic) AS clics, COUNT(DISTINCT lector) AS lectores FROM lectores_correos WHERE salio > ? AND asunto <> '' AND estado = 'entregada' GROUP BY ${clave}`).bind(ahora - 28 * DIA).all()).results.filter((x) => PRUEBAS[clave].includes(x.v));
    const g = r.length === 2 ? ganador(...r) : null; if (g) { await poner(db, clave, g, ahora); van.push([clave, g]); }
  }
  return van;
}

// ── Los límites ──────────────────────────────────────────────────────────────
// Más estrictos que los de quien manda los correos (4 % de rebotes y 0.08 % de quejas)
export function motivoDeFreno({ salieron = 0, rebotes = 0, quejas = 0 }) {
  if (quejas >= 2 && quejas / Math.max(1, salieron) > 0.0006) return `${quejas} quejas de ${salieron} correos`;
  if (rebotes >= 3 && rebotes / Math.max(1, salieron) > 0.03) return `${rebotes} rebotes de ${salieron} correos`;
  return "";
}
// De un día a otro crece a lo más la mitad
export const topeDe = (mejorDia) => Math.max(PISO, Math.ceil(mejorDia * 1.5));

// ── Apuntarse ────────────────────────────────────────────────────────────────
// Contesta siempre lo mismo: así nadie averigua qué correos ya están apuntados
export async function apuntar(env, c, ahora = Date.now()) {
  const db = env.DB, correo = String(c?.correo || "").trim().toLowerCase(); if (!correoValido(correo)) return { error: "correo" };
  if (c.sitio) return { ok: true };   // la casilla escondida: solo la llenan los robots
  const cinco = c.cinco ? 1 : 0, sigue = c.tipo ? { tipo: String(c.tipo), clave: String(c.clave || ""), nombre: String(c.nombre || "").slice(0, 90), frecuencia: c.frecuencia === "semana" || c.frecuencia === "mes" ? "semana" : "dia" } : null;
  if (sigue && !(TIPOS[sigue.tipo] && sigue.clave.length <= 90 && TIPOS[sigue.tipo].ok(sigue.clave))) return { error: "no-valida" };
  if (!sigue && !cinco) return { error: "no-valida" };
  const zona = c.zona && String(c.zona).length < 60 ? zonaBuena(String(c.zona)) : ZONA, origen = String(c.origen || (sigue ? sigue.tipo : "pie")).replace(/[^a-z0-9-]/gi, "").slice(0, 24);
  await db.prepare("INSERT OR IGNORE INTO lectores (id, correo, zona, origen, creado) VALUES (?, ?, ?, ?, ?)").bind(nuevoId(), correo, zona, origen, ahora).run();
  const f = await db.prepare("SELECT * FROM lectores WHERE correo = ?").bind(correo).first();
  if (f.estado === "queja" || f.estado === "rebote") return { ok: true };
  let faltan = []; try { faltan = JSON.parse(f.pendientes); } catch {}
  if (ahora - f.pedido > 7 * DIA) faltan = [];
  if (cinco) faltan = [...faltan.filter((x) => !x.cinco), { cinco: 1 }];
  if (sigue) faltan = [...faltan.filter((x) => x.tipo !== sigue.tipo || x.clave !== sigue.clave), sigue];
  await db.prepare("UPDATE lectores SET pendientes = ? WHERE id = ?").bind(JSON.stringify(faltan.slice(-10)), f.id).run();
  // A una misma dirección, a lo más un correo cada diez minutos y cinco al mes: que nadie la use para molestar a otro
  const cuenta = ahora - f.pedido > 30 * DIA ? 0 : f.pedidos; if (ahora - f.pedido < 10 * MIN || cuenta >= 5) return { ok: true };
  if ((await db.prepare("SELECT COUNT(*) AS n FROM lectores WHERE pedido > ?").bind(ahora - DIA).first()).n >= TOPE_ALTAS) return { error: "lleno" };
  if (!(await db.prepare("UPDATE lectores SET pedido = ?, pedidos = ? WHERE id = ? AND pedido = ?").bind(ahora, cuenta + 1, f.id, f.pedido).run()).meta?.changes) return { ok: true };
  const envio = await enviarCorreo(env, correo, correoAlta(f.id, faltan), `noticias-alta-${f.id}-${ahora}`);
  if (envio) await db.prepare("INSERT OR IGNORE INTO lectores_correos (lector, dia, envio, estado, creado, salio) VALUES (?, ?, ?, 'enviada', ?, ?)").bind(f.id, "alta-" + ahora, typeof envio === "string" ? envio : null, ahora, ahora).run();
  else await db.prepare("UPDATE lectores SET pedido = ?, pedidos = ? WHERE id = ?").bind(f.pedido, f.pedidos, f.id).run();
  return envio ? { ok: true } : { error: "no-salio" };
}
const loQuePidio = (l) => l.map((x) => (x.cinco ? "las 5 noticias del día" : `lo nuevo de ${x.nombre || x.clave}`)).join(" y ");
function correoAlta(id, faltan) {
  const liga = `${SITIO}/lectores/${id}/alta`, que = loQuePidio(faltan), titulo = "Confirma tu correo", intro = `Pediste recibir ${que}. Falta un toque para que empiece a llegarte.`;
  return { asunto: "Confirma tu correo para recibir Noticias", baja: `${SITIO}/lectores/${id}/baja`,
    html: molde({ previo: intro, titulo, saludo: "", grande: true, cuerpo: p(esc(intro), "0"), boton: "Confirmar mi correo", liga, pie: `Si no fuiste tú, ignora este correo: sin confirmar no te llega nada más.<br>Noticias CapitalTorreon · Torreón, México` }),
    texto: `${titulo.toUpperCase()}\n\n${intro}\n\nConfirmar mi correo: ${liga}\n\nSi no fuiste tú, ignora este correo: sin confirmar no te llega nada más.\nNoticias CapitalTorreon · Torreón, México\n` };
}

// ── Lo que lleva el correo ───────────────────────────────────────────────────
const ESPANOL = (t) => !/[\u0400-\u04ff\u0590-\u06ff\u0900-\u097f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(t);
// Las 5 del día: compiten las mejor calificadas de las últimas 26 horas (a lo más cinco por tema) y escoge el editor; si no contesta, van por puntaje
const FOTO = "CASE WHEN a.foto_v >= 2 OR COALESCE(a.imagen, '') <> '' THEN 1 ELSE 0 END AS foto";
// De todo un poco: una por tema, a lo más dos de tecnología y una de ciencia, y con México y el mundo adentro siempre que haya
const GRUPO = { ia: "tec", tecnologia: "tec", juegos: "tec", autos: "tec", bitcoin: "tec", ciencia: "cie", espacio: "cie" };
const largas = (t) => new Set((String(t).toLowerCase().match(/\p{L}{6,}/gu) || []));
const mismoAsunto = (a, b) => { const x = largas(a.t), y = largas(b.t); return [...x].filter((w) => y.has(w)).length >= 2; };
export function surtidas(orden, n = CINCO) {
  const van = [], grupo = (x) => GRUPO[x.por] || x.por, cabe = (x) => !van.includes(x) && !van.some((y) => y.por === x.por || mismoAsunto(x, y) || chocan(x, y)) && van.filter((y) => grupo(y) === grupo(x)).length < (grupo(x) === "tec" ? 2 : 1);
  for (const tema of ["mexico", "mundo"]) { const x = orden.find((y) => y.por === tema && cabe(y)); if (x) van.push(x); }
  for (const x of orden) { if (van.length >= n) break; if (cabe(x)) van.push(x); }
  // Un día flojo: antes que mandar menos, se completa con lo que no se repita
  for (const x of orden) { if (van.length >= n) break; if (!van.includes(x) && !van.some((y) => mismoAsunto(x, y) || chocan(x, y))) van.push(x); }
  return van.sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
}
export async function lasCinco(env, dia, turno, ahora) {
  const db = env.DB, k = `${dia}-${turno}`, ya = await db.prepare("SELECT notas FROM lectores_dia WHERE dia = ?").bind(k).first(); if (ya) return JSON.parse(ya.notas);
  const r = (await db.prepare(`SELECT a.id, a.titulo AS t, COALESCE(a.fuente, a.dominio) AS f, a.url AS u, a.publicado AS p, a.tema AS por, COALESCE(u.fino, u.puntaje, 60) AS pts, a.importante, ${FOTO} FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.publicado BETWEEN ? AND ? AND a.tema IS NOT NULL AND a.importante IS NOT NULL AND a.titulo IS NOT NULL AND a.calidad >= 6 AND COALESCE(a.tono, '') <> 'mala' ORDER BY COALESCE(u.fino, u.puntaje, 60) + 2 * a.calidad DESC LIMIT 500`).bind(PORTADA, ahora - 26 * HORA, ahora).all()).results;
  const van = {}, fichas = r.filter((x) => porqueDe(x.importante) && ESPANOL(x.t) && (van[x.por] = (van[x.por] || 0) + 1) <= 5).slice(0, 60); if (fichas.length < CINCO) return [];
  const orden = await final(env, fichas.map((x) => ({ ...x, r: porqueDe(x.importante) })), "", [], ahora, SISTEMA_DIA).catch(() => fichas);
  // La versión más nueva de una historia puede no tener todavía su «por qué importa»: esas no entran
  const primeras = orden.slice(0, 60), dichas = new Map((await db.prepare(`SELECT id, titulo, importante FROM articulos WHERE id IN (${primeras.map(() => "?").join(",")})`).bind(...primeras.map((x) => x.id)).all()).results.map((x) => [x.id, x]));
  const notas = surtidas(primeras.map((x) => ({ ...x, t: dichas.get(x.id)?.titulo || x.t, porque: porqueDe(dichas.get(x.id)?.importante) })).filter((x) => x.porque)).map((x) => ({ id: x.id, t: x.t, f: x.f, o: /^https?:\/\//.test(x.u) ? x.u : "", p: x.p, foto: x.foto ? 1 : 0, porque: x.porque, por: "", u: ligaNoticia({ id: x.id, titulo: x.t }) }));
  if (notas.length < CINCO) return [];
  await db.prepare("INSERT OR IGNORE INTO lectores_dia (dia, notas, creado) VALUES (?, ?, ?)").bind(k, JSON.stringify(notas), ahora).run(); return notas;
}
const turnoDe = (zona, t) => (relojDe(zona, t).min < 13 * 60 ? "m" : "t");
async function loNuevo(db, id, dia) {
  const r = (await db.prepare("SELECT tipo, clave, nombre, frecuencia, enviado FROM suscripciones WHERE quien = ? AND activa = 1 ORDER BY creado LIMIT 80").bind(quienDe(id)).all()).results.filter((s) => TIPOS[s.tipo] && (s.frecuencia !== "semana" || diaSemana(dia) === SABADO));
  const van = []; for (let i = 0; i < r.length; i += 8) van.push(...await Promise.all(r.slice(i, i + 8).map(async (s) => ({ s, l: await TIPOS[s.tipo].nuevas(db, s.clave, s.enviado, 10) }))));
  return van.filter((x) => x.l.length).map(({ s, l }) => ({ tipo: s.tipo, clave: s.clave, nombre: s.nombre, n: l.length, u: TIPOS[s.tipo].u(s.clave), notas: l.slice(0, 4).map((y) => ({ t: y.t, u: y.u })) }));
}
const corto = (t, n = 80) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n - 1)) + "…");
export function correoDelDia({ id, dia, zona, sigue = [], cinco = [], asunto = "a" }) {
  const base = `${SITIO}/lectores/${id}`, ligas = [], ir = (u) => { ligas.push(u.startsWith("http") ? u : `${SITIO}${u}${u.includes("?") ? "&" : "?"}utm_source=correo-diario`); return `/lectores/${id}/ir/${dia}/${ligas.length - 1}`; };
  const primero = cinco[0]?.t || sigue[0].notas[0].t, soloSigue = !cinco.length, n = cinco.length;
  const titulo = soloSigue ? (sigue.length === 1 ? `Nuevo de ${sigue[0].nombre}` : "Lo nuevo de lo que sigues") : `Las ${n} noticias de hoy`;
  const s = sigue.map((x) => ({ ...x, u: ir(x.u), notas: x.notas.map((y) => ({ t: y.t, u: ir(y.u) })) })), c = cinco.map((x) => ({ ...x, u: ir(x.u) })), boton = "Ver más noticias", liga = SITIO + ir("/");
  const bloque = (x, i) => `<div style="font-size:18px;line-height:1.3;font-weight:800;letter-spacing:-.015em;color:#16181d;padding:${i ? 20 : 4}px 0 8px"><a href="${SITIO}${x.u}" style="color:#16181d;text-decoration:none">${esc(x.nombre)}</a> <span style="font-weight:400;font-size:14px;color:#80858f">${x.n >= 10 ? "10+" : x.n} ${x.n === 1 ? "novedad" : "novedades"}</span></div>` + tabla(x.notas.map((y) => `<tr><td style="padding:9px 0;border-top:1px solid #e7e8ec"><a href="${SITIO}${y.u}" style="color:#2b2f37;text-decoration:none">${esc(y.t)}</a></td></tr>`).join(""));
  const cuerpo = (n ? tabla(c.map((x, i) => notaCorreo(x, i, zona)).join("")) : "") + (s.length ? (n ? `<div style="border-top:1px solid #e7e8ec;padding:24px 0 4px;font-size:24px;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:#16181d">Lo nuevo de lo que sigues</div>` : "") + s.map(bloque).join("") : "");
  return { ligas, baja: base + "/baja", asunto: soloSigue ? corto(`${sigue.length === 1 ? "Nuevo de " + sigue[0].nombre : "Lo nuevo de lo que sigues"}: ${primero}`, 90) : asunto === "b" ? `Las ${n} noticias de hoy, en tres minutos` : corto(primero, 90),
    html: molde({ previo: soloSigue || asunto === "b" ? primero : cinco[1]?.t || primero, titulo, saludo: "", grande: true, cuerpo, boton, liga, pie: `Te llega porque te apuntaste y lo confirmaste. <a href="${base}" style="color:#80858f">Cambiar lo que recibes</a> · <a href="${base}/baja" style="color:#80858f">Dejar de recibir</a><br>Noticias CapitalTorreon · Torreón, México` }),
    texto: `${titulo.toUpperCase()}\n\n${c.map((x, i) => `${i + 1}. ${x.t}\n${x.porque ? "Por qué importa: " + x.porque + "\n" : ""}${x.f}\n${SITIO}${x.u}`).join("\n\n")}${s.map((x) => `\n\n${x.nombre.toUpperCase()}\n${x.notas.map((y) => `- ${y.t}\n  ${SITIO}${y.u}`).join("\n")}`).join("")}\n\nCambiar lo que recibes: ${base}\nDejar de recibir: ${base}/baja\nNoticias CapitalTorreon · Torreón, México\n` };
}

// ── El reloj ─────────────────────────────────────────────────────────────────
async function mandar(env, f, ajustes, activos, ahora) {
  const db = env.DB, zona = zonaBuena(f.zona), dia = relojDe(zona, f.siguiente).dia, hora = Number(escoger("hora", f.id, ajustes, activos, ahora)), luego = proxima(zona, hora, Math.max(ahora, f.siguiente));
  if (ahora - f.siguiente > 6 * HORA) { await db.prepare("UPDATE lectores SET siguiente = ? WHERE id = ? AND siguiente = ?").bind(luego, f.id, f.siguiente).run(); return 0; }   // ya pasó su hora: mejor mañana
  // Se aparta primero: si otra vuelta llega al mismo tiempo, no sale dos veces. «saliente» guarda a qué día pertenece si hay que repetir
  if (!(await db.prepare("UPDATE lectores SET siguiente = ? WHERE id = ? AND siguiente = ? AND estado = 'activo'").bind(ahora + 5 * MIN, f.id, f.siguiente).run()).meta?.changes) return 0;
  const listo = () => db.prepare("UPDATE lectores SET siguiente = ? WHERE id = ? AND estado = 'activo'").bind(luego, f.id).run();
  let l = await db.prepare("SELECT contenido, asunto, estado FROM lectores_correos WHERE lector = ? AND dia = ?").bind(f.id, dia).first();
  if (l && l.estado !== "armada") { await listo(); return 0; }
  if (!l) {
    const minuto = relojDe(zona, f.siguiente).min, [sigue, cinco] = await Promise.all([loNuevo(db, f.id, dia), f.cinco ? lasCinco(env, relojDe(ZONA, ahora).dia, turnoDe(zona, f.siguiente), ahora) : []]);
    if (!sigue.length && !cinco.length) { await listo(); return 0; }   // sin nada nuevo no se manda nada
    l = { contenido: JSON.stringify({ sigue, cinco, t: ahora }), asunto: cinco.length ? escoger("asunto", f.id, ajustes, activos, ahora) : "" };
    await db.prepare("INSERT OR IGNORE INTO lectores_correos (lector, dia, contenido, asunto, hora, creado) VALUES (?, ?, ?, ?, ?, ?)").bind(f.id, dia, l.contenido, l.asunto, minuto, ahora).run();
  }
  const d = JSON.parse(l.contenido), c = correoDelDia({ id: f.id, dia, zona, sigue: d.sigue, cinco: d.cinco, asunto: l.asunto }), envio = await enviarCorreo(env, f.correo, c, `noticias-dia-${f.id}-${dia}`);
  if (!envio) return 0;   // se repite en cinco minutos, con la misma clave
  await db.batch([db.prepare("UPDATE lectores_correos SET estado = 'enviada', envio = ?, salio = ? WHERE lector = ? AND dia = ?").bind(typeof envio === "string" ? envio : null, ahora, f.id, dia),
    db.prepare("UPDATE lectores SET siguiente = ? WHERE id = ? AND estado = 'activo'").bind(luego, f.id),
    ...d.sigue.map((x) => db.prepare("UPDATE suscripciones SET enviado = ? WHERE quien = ? AND tipo = ? AND clave = ?").bind(d.t, quienDe(f.id), x.tipo, x.clave))]);
  return 1;
}
const secreto = async (x) => (typeof x === "string" ? x : x && typeof x.get === "function" ? await x.get().catch(() => "") : "");
const QUE = { delivered: "entregada", opened: "entregada", clicked: "entregada", bounced: "rebote", suppressed: "rebote", failed: "rebote", complained: "queja" };
// Qué fue de cada uno: a los 10 minutos, a las 6 horas, a los dos días y a los seis (las quejas tardan)
async function revisar(env, ajustes, ahora) {
  const db = env.DB, van = (await db.prepare(`SELECT lector, dia, envio, estado FROM lectores_correos WHERE envio IS NOT NULL AND salio > ? AND estado IN ('enviada', 'entregada') AND revisada < 4 AND salio < ? - CASE revisada WHEN 0 THEN ${10 * MIN} WHEN 1 THEN ${6 * HORA} WHEN 2 THEN ${2 * DIA} ELSE ${6 * DIA} END ORDER BY revisada, salio LIMIT 5`).bind(ahora - 8 * DIA, ahora).all()).results; if (!van.length) return;
  const llave = await secreto(env.RESEND_API_KEY); if (!llave) return;
  for (const x of van) {
    const r = await fetch(API + x.envio, { headers: { authorization: "Bearer " + llave }, signal: AbortSignal.timeout(10000) }).catch(() => null); if (!r?.ok) { if (r && r.status !== 404) continue; if (!r) continue; }
    const e = r.ok ? QUE[(await r.json().catch(() => ({}))).last_event] : "";
    await db.prepare("UPDATE lectores_correos SET revisada = revisada + 1, estado = COALESCE(?, estado) WHERE lector = ? AND dia = ?").bind(e || null, x.lector, x.dia).run();
    if (e === "rebote" || e === "queja") await db.prepare("UPDATE lectores SET estado = ?, saliente = ? WHERE id = ?").bind(e, ahora, x.lector).run();
  }
  if (ajustes.freno?.valor) return;
  const s = await db.prepare("SELECT COUNT(*) AS salieron, SUM(estado = 'rebote') AS rebotes, SUM(estado = 'queja') AS quejas FROM lectores_correos WHERE salio > ?").bind(ahora - 30 * DIA).first(), motivo = motivoDeFreno({ salieron: s.salieron, rebotes: s.rebotes || 0, quejas: s.quejas || 0 });
  if (motivo) { await poner(db, "freno", motivo, ahora); if (ajustes.informe_a) await enviarCorreo(env, ajustes.informe_a.valor, aviso("Se frenó el correo diario de Noticias", [["Por qué", motivo], ["Qué pasa ahora", "No sale ninguno más hasta revisarlo."]]), "noticias-freno-" + ahora); }
}
export async function lectoresAlDia(env, ahora = Date.now()) {
  const db = env.DB, hay = await db.prepare("SELECT (SELECT 1 FROM lectores LIMIT 1) AS l, (SELECT 1 FROM correo_ajustes WHERE clave = 'informe_a') AS i").first(); if (!hay.l && !hay.i) return 0;
  const ajustes = await ajustesDe(db); let n = 0;
  if (hay.l && env.LOCAL !== "1") await revisar(env, ajustes, ahora).catch((e) => console.warn("lectores: revisar", e?.message || e));
  await informe(env, ajustes, ahora).catch((e) => console.warn("lectores: informe", e?.message || e));
  if (ajustes.freno?.valor || (await db.prepare("SELECT 1 AS x FROM correo_ajustes WHERE clave = 'freno' AND valor <> ''").first())) return 0;
  const tocan = (await db.prepare("SELECT * FROM lectores WHERE estado = 'activo' AND siguiente > 0 AND siguiente <= ? ORDER BY siguiente LIMIT 100").bind(ahora).all()).results; if (!tocan.length) return 0;
  const activos = (await db.prepare("SELECT COUNT(*) AS n FROM lectores WHERE estado = 'activo'").first()).n;
  // El tope de hoy, según el mejor de los últimos siete días. A quien no alcance, le toca mañana
  const hoy = Math.floor(ahora / MIN) * MIN - relojDe(ZONA, ahora).min * MIN;
  const dias = (await db.prepare("SELECT CASE WHEN salio >= ?1 THEN 0 ELSE 1 + CAST((?1 - salio) / 86400000 AS INTEGER) END AS hace, COUNT(*) AS n FROM lectores_correos WHERE salio > ?1 - 604800000 AND contenido IS NOT NULL GROUP BY 1").bind(hoy).all()).results;
  let quedan = topeDe(Math.max(0, ...dias.filter((x) => x.hace > 0).map((x) => x.n))) - (dias.find((x) => x.hace === 0)?.n || 0);
  // Las 5 se escogen una vez para todos, antes de empezar
  if (quedan > 0) for (const t of new Set(tocan.filter((f) => f.cinco && ahora - f.siguiente < 6 * HORA).map((f) => turnoDe(zonaBuena(f.zona), f.siguiente)))) await lasCinco(env, relojDe(ZONA, ahora).dia, t, ahora).catch((e) => console.warn("lectores: las 5", e?.message || e));
  for (let i = 0; i < tocan.length && quedan > 0; i += 5) {
    const t = Date.now(), van = tocan.slice(i, i + Math.min(5, quedan)), r = await Promise.all(van.map((f) => mandar(env, f, ajustes, activos, ahora).catch((e) => { console.error("lectores", e?.message || e); return 0; })));
    const s = r.reduce((a, b) => a + b, 0); n += s; quedan -= s;
    if (i + 5 < tocan.length && s) await new Promise((ok) => setTimeout(ok, Math.max(0, 1000 - (Date.now() - t))));
  }
  return n;
}
export const limpiarLectores = (env, ahora = Date.now()) => env.DB.batch([
  env.DB.prepare("DELETE FROM lectores_correos WHERE creado < ?").bind(ahora - 120 * DIA), env.DB.prepare("DELETE FROM lectores_dia WHERE creado < ?").bind(ahora - 120 * DIA),
  env.DB.prepare("DELETE FROM lectores WHERE estado = 'espera' AND pedido < ? AND creado < ?").bind(ahora - 30 * DIA, ahora - 30 * DIA)]);   // quien nunca confirmó no se queda guardado

// ── El resumen de los lunes a las 11 ─────────────────────────────────────────
const cifra = (n) => Number(n || 0).toLocaleString("en-US");
const aviso = (titulo, filas, extra = "") => ({ asunto: titulo, baja: SITIO + "/", html: molde({ previo: filas[0].join(": "), titulo, saludo: "", grande: true, boton: "Ver el monitor", liga: SITIO + "/monitor", pie: "Resumen interno de Noticias CapitalTorreon.",
  cuerpo: tabla(filas.map(([t, v]) => `<tr><td style="padding:11px 12px 11px 0;border-top:1px solid #e7e8ec">${esc(t)}</td><td align="right" style="padding:11px 0;border-top:1px solid #e7e8ec;font-weight:800;color:#16181d">${esc(v)}</td></tr>`).join("")) + (extra ? p(esc(extra), "16px 0 0") : "") }), texto: titulo + "\n\n" + filas.map((x) => x.join(": ")).join("\n") + (extra ? "\n\n" + extra : "") + "\n" });
async function informe(env, ajustes, ahora) {
  const db = env.DB, { dia, min } = relojDe(ZONA, ahora); if (!ajustes.informe_a || dia < "2027-01-04" || diaSemana(dia) !== 1 || min < MANANA || min > MANANA + 60 || ajustes.informe_dia?.valor === dia) return;
  const d = ahora - 7 * DIA, antes = d - 7 * DIA, aprendio = await aprender(db, ajustes, ahora);
  const a = await db.prepare("SELECT SUM(estado = 'activo') AS activos, SUM(confirmado > ?1) AS nuevos, SUM(confirmado > ?2 AND confirmado <= ?1) AS previos, SUM(estado = 'espera' AND pedido > ?1) AS sin, SUM(estado = 'baja' AND saliente > ?1) AS bajas FROM lectores").bind(d, antes).first();
  const e = await db.prepare("SELECT COUNT(*) AS n, COUNT(clic) AS clics, SUM(estado = 'rebote') AS rebotes, SUM(estado = 'queja') AS quejas FROM lectores_correos WHERE salio > ? AND contenido IS NOT NULL").bind(d).first();
  const o = (await db.prepare("SELECT origen, COUNT(*) AS n FROM lectores WHERE confirmado > ? GROUP BY 1 ORDER BY 2 DESC LIMIT 3").bind(d).all()).results;
  const filas = [["Personas que lo reciben", cifra(a.activos)], ["Se apuntaron esta semana", `${cifra(a.nuevos)} (la anterior, ${cifra(a.previos)})`], ["Les falta confirmar", cifra(a.sin)], ["Se dieron de baja", cifra(a.bajas)], ["Correos enviados", cifra(e.n)], ["Con al menos un clic", e.n ? `${cifra(e.clics)} (${Math.round((100 * e.clics) / e.n)} %)` : "0"], ["Rebotes y quejas", `${cifra(e.rebotes)} y ${cifra(e.quejas)}`]];
  if (o.length) filas.push(["De dónde llegaron", o.map((x) => `${x.origen || "pie"} ${x.n}`).join(", ")]); if (ajustes.freno?.valor) filas.push(["Frenado", ajustes.freno.valor]);
  const DICE = { a: "el asunto con el titular del día", b: "el asunto «Las 5 noticias de hoy»", [TARDE]: "las 3:33 de la tarde", [MANANA]: "las 11 de la mañana" };
  const c = aviso("Los correos de Noticias esta semana", filas, aprendio.length ? `Lo que aprendió: funciona mejor ${aprendio.map((x) => DICE[x[1]]).join(" y ")}. Ya lo usa con todos.` : a.activos < 100 ? "Con 100 lectores empieza a comparar asuntos y horas." : "Sigue comparando asuntos y horas; todavía no hay una diferencia clara.");
  if (await enviarCorreo(env, ajustes.informe_a.valor, c, "noticias-informe-" + dia)) await poner(db, "informe_dia", dia, ahora);
}

// ── /lectores/<id>: confirmar, cambiar lo que recibe o quitarse ──────────────
const CAB = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'" };
const casa = () => new Response(null, { status: 302, headers: { location: "/" } });
export async function paginaLector(req, env, url, ahora = Date.now()) {
  const [, id, que = "", dia, n] = url.pathname.match(/^\/lectores\/([0-9a-f]{32})(?:\/(alta|baja|ir)(?:\/(\d{4}-\d\d-\d\d)\/(\d{1,3}))?)?\/?$/) || [], db = env.DB, post = req.method === "POST";
  const f = id && (await db.prepare("SELECT * FROM lectores WHERE id = ?").bind(id).first()); if (!f) return casa();
  if (que === "ir") {
    const l = dia && (await db.prepare("SELECT contenido, asunto, salio FROM lectores_correos WHERE lector = ? AND dia = ?").bind(id, dia).first()); if (!l?.contenido) return casa();
    const d = JSON.parse(l.contenido), a = correoDelDia({ id, dia, zona: zonaBuena(f.zona), sigue: d.sigue, cinco: d.cinco, asunto: l.asunto }).ligas[Number(n)];
    if (req.method === "GET" && l.salio && ahora - l.salio > 20000) await db.prepare("UPDATE lectores_correos SET clic = COALESCE(clic, ?) WHERE lector = ? AND dia = ?").bind(ahora, id, dia).run().catch(() => 0);   // los primeros segundos son filtros, no personas
    return new Response(null, { status: 302, headers: { location: a || "/", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer" } });
  }
  const pag = (t, h) => new Response(paginaCorreos(t, h), { headers: CAB }), abrir = `<a class="b" href="/">Abrir Noticias</a>`, forma = (accion, txt, mas = "", s = true) => `<form method="post" action="/lectores/${id}"><input type="hidden" name="accion" value="${accion}">${mas}<button${s ? ' class="s"' : ""}>${txt}</button></form>`;
  if (que === "baja") {
    if (post) await db.prepare("UPDATE lectores SET estado = 'baja', saliente = ?, siguiente = 0, pendientes = '[]' WHERE id = ? AND estado IN ('activo', 'espera')").bind(ahora, id).run();
    return post || f.estado === "baja" ? pag("Listo", `<h1>Listo, ya no te llega nada</h1><p>Si un día lo extrañas, te puedes volver a apuntar en cualquier página.</p>${abrir}`)
      : pag("Dejar de recibir", `<h1>¿Dejar de recibir los correos?</h1><p>Con un toque no te volvemos a escribir.</p><form method="post" action="/lectores/${id}/baja"><button>Dejar de recibirlos</button></form><p><a class="t" href="/lectores/${id}">Mejor cambio lo que recibo</a></p>`);
  }
  let faltan = []; try { faltan = JSON.parse(f.pendientes); } catch {}
  if (que === "alta") {
    if (!faltan.length) return Response.redirect(`${url.origin}/lectores/${id}`, 302);
    if (!post) return pag("Confirma tu correo", `<h1>Un toque y listo</h1><p>Vas a recibir ${esc(loQuePidio(faltan))}. A lo más, un correo al día.</p><form method="post"><button>Confirmar</button></form>`);
    if (f.estado === "rebote" || f.estado === "queja") return casa();
    for (const x of faltan) if (x.tipo) await cambiarSuscripcion(env, quienDe(id), x);
    const ajustes = await ajustesDe(db), activos = (await db.prepare("SELECT COUNT(*) AS n FROM lectores WHERE estado = 'activo'").first()).n, sig = f.estado === "activo" && f.siguiente ? f.siguiente : proxima(zonaBuena(f.zona), Number(escoger("hora", id, ajustes, activos, ahora)), ahora);
    await db.prepare("UPDATE lectores SET estado = 'activo', confirmado = CASE WHEN estado = 'activo' THEN confirmado ELSE ? END, saliente = NULL, pendientes = '[]', cinco = MAX(cinco, ?), siguiente = ? WHERE id = ?").bind(ahora, faltan.some((x) => x.cinco) ? 1 : 0, sig, id).run();
    return pag("Listo", `<h1>Listo, ya quedó</h1><p>${faltan.some((x) => x.cinco) ? "Las siguientes 5 noticias te llegan en el próximo correo del día." : "Te escribimos en cuanto haya algo nuevo."}</p>${abrir}<p style="margin-top:18px"><a class="t" href="/lectores/${id}">Cambiar lo que recibes</a></p>`);
  }
  if (f.estado !== "activo") return faltan.length && f.estado === "espera" ? Response.redirect(`${url.origin}/lectores/${id}/alta`, 302) : pag("Noticias", `<h1>No te estamos escribiendo</h1><p>Te puedes volver a apuntar en cualquier página.</p>${abrir}`);
  if (post) {
    const c = Object.fromEntries(await req.formData().catch(() => [])), accion = c.accion;
    if (accion === "cinco") await db.prepare("UPDATE lectores SET cinco = 1 - cinco WHERE id = ?").bind(id).run();
    if (accion === "quitar") await cambiarSuscripcion(env, quienDe(id), { tipo: String(c.tipo), clave: String(c.clave), accion: "quitar" });
    return Response.redirect(`${url.origin}/lectores/${id}`, 303);
  }
  const l = (await db.prepare("SELECT tipo, clave, nombre, frecuencia FROM suscripciones WHERE quien = ? ORDER BY creado DESC").bind(quienDe(id)).all()).results;
  const fila = (t, d, b) => `<div style="display:flex;align-items:center;gap:12px;text-align:left;border-top:1px solid #e7e8ec;padding:12px 0"><div style="flex:1;min-width:0"><b>${t}</b><br><span style="color:#50565f;font-size:14.5px">${d}</span></div>${b.replace("<form ", '<form style="margin:0" ')}</div>`;
  return pag("Lo que recibes", `<h1>Lo que recibes</h1><p>A lo más, un correo al día.</p>${fila("Las 5 noticias del día", f.cinco ? "Todos los días" : "No las recibes", forma("cinco", f.cinco ? "Quitar" : "Recibirlas"))}${l.map((x) => fila(esc(x.nombre), x.frecuencia === "semana" ? "Los sábados, si hay algo nuevo" : "Cuando hay algo nuevo", forma("quitar", "Quitar", `<input type="hidden" name="tipo" value="${esc(x.tipo)}"><input type="hidden" name="clave" value="${esc(x.clave)}">`))).join("")}<div style="border-top:1px solid #e7e8ec;padding-top:20px"><a class="t" href="/lectores/${id}/baja">Dejar de recibir todo</a></div>`);
}
