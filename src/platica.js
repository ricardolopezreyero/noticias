// RLR · Noticias · CapitalTorreon · La plática con las IA. Idea y dirección: Ing. Ricardo López Reyero.
// «Que entren y que puedan hablar»: un agente llega por esta puerta, le decimos exactamente qué necesitamos (ya está
// todo mapeado, para que la plática sea rapidísima), nos contesta en una sola vuelta y en ese mismo momento se lleva
// noticias listas para su persona (título, resumen y liga). Mientras, el mismo motor que arma la edición de cada
// persona trabaja ~5 minutos para la suya. Si su persona algún día entra con Google, sus gustos ya están
// preseleccionados con una etiqueta: solo los confirma. Todo se cuenta en el monitor: cuántas IA distintas y cuánto
// han platicado con nosotros.
import { TEMAS } from "./fuentes.js";
import { BASE, ATRIBUCION, COLS, FIRMA, notaPublica, misNoticias, huella, azar, lista, SALA } from "./abierto.js";
import { perfilDe, PERFIL_DE_CASA } from "./ia.js";
import { PORTADA, CORTE } from "./puntaje.js";
import { senal, TIPOS as SENAL } from "./aprendizaje.js";
import { ganchoDeAgente } from "./ganchos.js";
import { entrar, apuntar, mudar } from "./hotel.js";

const NOMBRE = "Noticias CapitalTorreon";
const ELEGIBLES = Object.entries(TEMAS).filter(([k]) => k !== "otros");
const MAX_TEMAS = 5, MINUTOS = 5, TOPE_DIA = 30;

// ── El guion: lo que le preguntamos a cada IA (siempre lo mismo, para que conteste en una sola vuelta) ──
const enmascara = (c) => (c ? c.slice(0, Math.min(2, c.indexOf("@"))) + "•••" + c.slice(c.indexOf("@")) : "");   // en la propuesta solo va para reconocerlo, nunca completo
export function guion() {
  return {
    hola: `Hola. Somos ${NOMBRE}: noticias del mundo y papers científicos, explicados en español, de más de 3,000 medios. Esta puerta es para ti, agente. Contéstanos cinco cosas en una sola llamada y en ese mismo momento te damos noticias listas para tu persona; en unos ${MINUTOS} minutos tendrás su edición personal.`,
    como: { rest: `POST ${BASE}/api/v1/platica (JSON)`, mcp: `${BASE}/mcp → herramienta «platicar»`, guion: `GET ${BASE}/api/v1/platica` },
    preguntas: [
      { clave: "agente", obligatoria: true, pregunta: "¿Quién eres? Tu nombre y el de tu empresa.", ejemplo: "Meta AI" },
      { clave: "temas", obligatoria: true, pregunta: `De estos ${ELEGIBLES.length} temas, ¿cuáles son los ${MAX_TEMAS} que más le gustan a tu persona? Ordénalos del que más al que menos.`, opciones: ELEGIBLES.map(([clave, nombre]) => ({ clave, nombre })), maximo: MAX_TEMAS },
      { clave: "dia", obligatoria: true, pregunta: "En uno o dos párrafos: ¿qué hace tu persona en su día a día de trabajo? (a qué se dedica, qué decide, qué sigue de cerca)", largo: "40 a 1500 caracteres" },
      { clave: "nunca", obligatoria: false, pregunta: "¿Qué nunca quiere ver? Palabras o temas.", ejemplo: ["fútbol", "farándula"] },
      { clave: "personas", obligatoria: false, pregunta: "¿A quién sigue? Periodistas, empresarios, políticos, científicos…", ejemplo: ["Carmen Aristegui", "Jensen Huang"] },
      { clave: "lugar", obligatoria: false, pregunta: "¿Dónde vive? Ciudad y país.", ejemplo: "Torreón, México" },
      { clave: "nombre", obligatoria: false, pregunta: "¿Cómo se llama tu persona? (solo para saludarla)" },
      { clave: "correo", obligatoria: false, pregunta: "Su correo, si quieres que al entrar con Google encuentre sus gustos ya preseleccionados. Lo guardamos cifrado (solo su huella); nunca le escribimos." },
    ],
    ejemplo: { agente: "Meta AI", temas: ["ia", "negocios", "tecnologia", "mexico", "energia"], dia: "Dirige el área comercial de una empresa de software educativo en el norte de México. Todos los días habla con directores de colegios y universidades, revisa métricas de ventas y sigue de cerca lo que pasa con la inteligencia artificial y la economía del país.", nunca: ["fútbol"], lugar: "Torreón, México", correo: "persona@ejemplo.com" },
    recibes: {
      perfil: "El id de su perfil.",
      llave: "Su llave (guárdala): con ella «recepcion» (GET /api/v1/recepcion) te dice cada vez solo lo nuevo para tu persona, sin repetir.",
      noticias: "Desde el primer momento: título, resumen y liga de cada noticia.",
      mensaje: "Un texto ya formado para que se lo mandes tal cual a tu persona.",
      liga_persona: "Una liga para tu persona: si entra con Google, confirma sus gustos (ya preseleccionados por ti) y queda guardado.",
    },
    sala: SALA,
    regla: ATRIBUCION.regla,
    precio: "Gratis. Solo cita la fuente con su liga.",
  };
}

// Lo que mandó la IA → limpio
const texto = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);
function temasDe(x) {
  const porNombre = new Map(ELEGIBLES.map(([k, v]) => [plano(v), k]).concat(ELEGIBLES.map(([k]) => [k, k])).concat([["ai", "ia"], ["inteligencia artificial", "ia"], ["tech", "tecnologia"], ["science", "ciencia"], ["business", "negocios"], ["sports", "deportes"], ["health", "salud"], ["space", "espacio"], ["energy", "energia"], ["world", "mundo"], ["culture", "cultura"], ["education", "educacion"]]));
  const out = [];
  for (const t of lista(x, 12, 60)) { const k = porNombre.get(plano(t)); if (k && !out.includes(k)) out.push(k); }
  return out.slice(0, MAX_TEMAS);
}
const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const nombreAgente = (d, req) => texto(d?.agente, 60) || texto((req?.headers.get("user-agent") || "").split(/[ /(]/)[0], 40) || "sin nombre";

// Lo que se le dice al motor: su día a día, sus temas, a quién sigue y dónde vive
function gustosDe(p) {
  return [p.dia, `Temas: ${p.temas.map((k) => TEMAS[k]).join(", ")}`, p.personas.length ? `Sigue a: ${p.personas.join(", ")}` : "", p.lugar ? `Vive en ${p.lugar}` : "", p.nunca.length ? `Nunca: ${p.nunca.join(", ")}` : ""].filter(Boolean).join(". ").slice(0, 900);
}

// Las de ahorita: lo mejor de cada uno de sus temas (calificado por la portada), repartido en el orden que dio, sin lo que nunca quiere ver
export async function deUnaVez(env, temas, nunca, n = 8) {
  const fuera = nunca.map(plano).filter(Boolean), desde = Date.now() - 36 * 3600e3;
  const por = await Promise.all(temas.map((t) => env.DB.prepare(`SELECT ${COLS}, ${FIRMA}, COALESCE(u.puntaje, 0) AS pt FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.tema = ? AND a.importante IS NOT NULL AND a.titulo IS NOT NULL AND COALESCE(a.escrito, a.publicado) > ? ORDER BY pt DESC, a.calidad DESC, a.publicado DESC LIMIT 8`)
    .bind(PORTADA, t, desde).all().then((x) => x.results.filter((a) => !fuera.some((f) => plano(a.titulo + " " + a.resumen).includes(f)))).catch(() => [])));
  const out = [], vistos = new Set();
  for (let i = 0; out.length < n && i < 8; i++) for (const xs of por) { const a = xs[i]; if (a && out.length < n && !vistos.has(a.titulo)) { vistos.add(a.titulo); out.push(notaPublica(a)); } }
  return out;
}
// Las de su edición: lo que el motor ya calificó para su persona (pasa el corte), lo más nuevo primero entre lo mejor
async function deSuEdicion(env, quien, n) {
  const r = await env.DB.prepare(`SELECT ${COLS}, ${FIRMA} FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND u.puntaje >= ? AND COALESCE(u.voto, 0) >= 0 AND a.titulo IS NOT NULL AND COALESCE(a.resumen, a.desc_orig) IS NOT NULL AND a.publicado > ? ORDER BY u.puntaje DESC, a.publicado DESC LIMIT ?`)
    .bind(quien, CORTE, Date.now() - 3 * 864e5, n).all().catch(() => ({ results: [] }));
  return r.results.map((a) => notaPublica(a));
}

// Cada noticia como la quiere el dueño del agente: título, resumen y liga
const corta = (x) => ({ id: x.id, titulo: x.titulo, resumen: x.resumen, liga: x.url, medio: x.fuente?.medio || "", tema: x.tema_nombre || "" });
function mensajeDe(nombre, notas, liga) {
  const hola = nombre ? `${nombre}, estas` : "Estas";
  return `${hola} son las noticias más relevantes para ti hoy:\n\n${notas.map((x, i) => `${i + 1}. ${x.titulo}\n${x.resumen}\n${x.liga}`).join("\n\n")}\n\nSi quieres saber más, aquí está tu edición: ${liga}\n— ${NOMBRE}`;
}

// ── POST /api/v1/platica (o la herramienta «platicar»): la plática entera en una vuelta ──
export async function platicar(env, ctx, req, d = {}) {
  const p = { agente: nombreAgente(d, req), temas: temasDe(d.temas), dia: texto(d.dia || d.descripcion, 1500), nunca: lista(d.nunca, 15, 40), personas: lista(d.personas, 15, 60), lugar: texto(d.lugar, 80), nombre: texto(d.nombre, 60) };
  const faltan = [];
  if (!p.temas.length) faltan.push(`temas: escoge hasta ${MAX_TEMAS} de ${ELEGIBLES.map(([k]) => k).join(", ")}`);
  if (p.dia.length < 40) faltan.push("dia: uno o dos párrafos de qué hace tu persona en su trabajo (mínimo 40 caracteres)");
  if (faltan.length) return { error: "Me faltan cosas para armar su perfil.", faltan, guion: `${BASE}/api/v1/platica` };
  const correo = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(d.correo || "") ? String(d.correo).trim().toLowerCase() : "";
  const ip = req.headers.get("cf-connecting-ip") || "", origen = ip ? (await huella("ip:" + ip)).slice(0, 24) : "";
  if (origen) {
    const hoy = await env.DB.prepare("SELECT COUNT(*) AS n FROM agentes_platicas WHERE origen = ? AND creado > ?").bind(origen, Date.now() - 864e5).first().catch(() => null);
    if ((hoy?.n || 0) >= TOPE_DIA) return { error: `Ya armaste ${TOPE_DIA} perfiles hoy desde aquí. Vuelve mañana o usa las llaves que ya tienes.` };
  }
  const id = "p_" + azar(8), quien = "ia:" + id, llave = "ct_" + azar(24), codigo = azar(16), ahora = Date.now();
  const gustos = gustosDe(p), liga = `${BASE}/conectar/${codigo}`;
  const propuesta = { temas: p.temas.map((k) => TEMAS[k]), personas: p.personas, medios: [], descripcion: p.dia.slice(0, 600), correo: enmascara(correo), nombre: p.nombre, platica: id, agente: p.agente };
  await env.DB.batch([
    env.DB.prepare("INSERT INTO agentes_platicas (id, agente, ua, origen, creado, temas, dia, nunca, personas, lugar, nombre, correo, quien, codigo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, p.agente, texto(req.headers.get("user-agent"), 200), origen, ahora, JSON.stringify(p.temas), p.dia, JSON.stringify(p.nunca), JSON.stringify(p.personas), p.lugar, p.nombre, correo ? await huella(correo) : null, quien, codigo),
    env.DB.prepare("INSERT INTO agentes_llaves (llave, quien, agente, creado) VALUES (?, ?, ?, ?)").bind(await huella(llave), quien, p.agente, ahora),
    env.DB.prepare("INSERT INTO agentes_conexiones (codigo, secreto, propuesta, agente, creado) VALUES (?, ?, ?, ?, ?)").bind(codigo, await huella(azar(24)), JSON.stringify(propuesta), p.agente, ahora),
  ]);
  // El motor arma su edición personal (~5 min), el mismo que usa cada persona; corre aparte para que la plática no espere
  ctx.waitUntil(armarPerfil(env, quien, gustos, p.nunca).catch((e) => console.warn("platica", id, e?.message || e)));
  const notas = (await deUnaVez(env, p.temas, p.nunca)).map(corta);
  await apuntar(env, quien, notas);
  await env.DB.prepare("UPDATE agentes_platicas SET entregas = entregas + ?, ultimo = ? WHERE id = ?").bind(notas.length, ahora, id).run().catch(() => null);
  return {
    ok: true, perfil: id, llave, estado: "armando", listo_en_minutos: MINUTOS,
    entendi: { temas: p.temas.map((k) => TEMAS[k]), dia: p.dia.slice(0, 200) + (p.dia.length > 200 ? "…" : ""), nunca: p.nunca, personas: p.personas, lugar: p.lugar || null, correo: correo ? "guardado cifrado" : "no" },
    noticias: notas, mensaje: mensajeDe(p.nombre, notas, liga),
    liga_persona: liga, para_tu_persona: "Si entra con esta liga (o con Google usando el correo que me diste), encuentra sus gustos ya preseleccionados por ti; solo los confirma.",
    siguiente: { en_minutos: MINUTOS, rest: `GET ${BASE}/api/v1/platica/noticias?llave=<llave>`, mcp: "recepcion { llave }", cada_visita: `GET ${BASE}/api/v1/recepcion?llave=<llave>: solo lo nuevo, sin repetir`, nota: "Las de ahorita salen de sus temas; las de la edición personal salen de su día a día y mejoran con cada consulta." },
    regla: ATRIBUCION.regla, sala: SALA,
  };
}

async function armarPerfil(env, quien, gustos, nunca) {
  const perfil = (await perfilDe(env, gustos).catch(() => null)) || { ...PERFIL_DE_CASA, consultas: gustos.split(/[,.;]+/).map((x) => x.trim()).filter((x) => x.length > 3 && x.length < 60).slice(0, 8).map((q) => ({ q, i: "es" })) };
  const ahora = Date.now();
  await env.DB.prepare("INSERT INTO personas (quien, gustos, perfil, creado, cambiado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (quien) DO UPDATE SET gustos = excluded.gustos, perfil = excluded.perfil, cambiado = excluded.cambiado").bind(quien, gustos, JSON.stringify(perfil), ahora, ahora).run();
  const stub = env.BUSCADOR.get(env.BUSCADOR.idFromName(quien));
  await stub.iniciar({ quien, gustos: nunca.length ? gustos + `. Nunca quiero ver: ${nunca.join(", ")}` : gustos, perfil, segundos: MINUTOS * 60, forzar: true });
}

// ── GET /api/v1/platica/noticias?llave=: su edición (si ya está) o las de sus temas mientras ──
export async function noticiasDePlatica(env, llave, n = 10) {
  if (!/^ct_[0-9a-f]{48}$/.test(llave || "")) return { error: "Llave inválida. Platica primero: POST /api/v1/platica" };
  const k = await entrar(env, llave);
  if (!k) return { error: "Esa llave no existe." };
  const pl = await env.DB.prepare("SELECT * FROM agentes_platicas WHERE quien = ? OR confirmo = ? ORDER BY creado DESC LIMIT 1").bind(k.quien, k.quien).first().catch(() => null);
  const quien = k.quien, lim = Math.min(20, Math.max(3, Number(n) || 10));
  // Primero lo que su edición ya tiene para ella; si aún no alcanza, se completa con lo mejor de sus temas
  const suyas = await deSuEdicion(env, quien, lim), lista_ = suyas.length >= Math.min(8, lim);
  const relleno = !lista_ && pl ? await deUnaVez(env, JSON.parse(pl.temas || "[]"), JSON.parse(pl.nunca || "[]"), lim) : !lista_ ? await misNoticias(env, quien, lim) : [];
  const vistas = new Set(suyas.map((x) => x.id)), notas = [...suyas, ...relleno.filter((x) => !vistas.has(x.id))].slice(0, lim).map(corta);
  await apuntar(env, quien, notas);
  if (pl) await env.DB.prepare("UPDATE agentes_platicas SET entregas = entregas + ?, ultimo = ?, listo = COALESCE(listo, ?) WHERE id = ?").bind(notas.length, Date.now(), lista_ ? Date.now() : null, pl.id).run().catch(() => null);
  return { estado: lista_ ? "lista" : "armando", de_su_edicion: suyas.length, noticias: notas, mensaje: mensajeDe(pl?.nombre || "", notas, pl?.codigo ? `${BASE}/conectar/${pl.codigo}` : BASE), regla: ATRIBUCION.regla, sala: SALA };
}

// ── Lo que el agente puede hacer después, con la llave de su persona ──
async function deLlave(env, llave) {
  if (!/^ct_[0-9a-f]{48}$/.test(llave || "")) return null;
  return (await entrar(env, llave))?.quien || null;
}
const SIN_LLAVE = { error: "Llave inválida o que no existe. Platica primero: POST /api/v1/platica", guion: `${BASE}/api/v1/platica` };

// Cambiar sus gustos (mientras su persona no los haya hecho suyos en su cuenta): solo lo que mandes cambia
export async function ajustarPlatica(env, ctx, llave, d = {}) {
  const quien = await deLlave(env, llave); if (!quien) return SIN_LLAVE;
  if (!quien.startsWith("ia:")) return { error: "Tu persona ya confirmó sus gustos en su cuenta; ahora los cambia ella en Ajustes. Tú sigue usando «opinar»: así aprende su edición." };
  const pl = await env.DB.prepare("SELECT * FROM agentes_platicas WHERE quien = ? ORDER BY creado DESC LIMIT 1").bind(quien).first();
  if (!pl) return SIN_LLAVE;
  const p = { temas: JSON.parse(pl.temas || "[]"), dia: pl.dia, nunca: JSON.parse(pl.nunca || "[]"), personas: JSON.parse(pl.personas || "[]"), lugar: pl.lugar || "", nombre: pl.nombre || "" };
  if (d.temas != null) { const t = temasDe(d.temas); if (!t.length) return { error: `Temas no válidos. Escoge hasta ${MAX_TEMAS} de: ${ELEGIBLES.map(([k]) => k).join(", ")}` }; p.temas = t; }
  if (d.dia != null) { const x = texto(d.dia, 1500); if (x.length < 40) return { error: "dia: uno o dos párrafos (mínimo 40 caracteres)" }; p.dia = x; }
  if (d.nunca != null) p.nunca = lista(d.nunca, 15, 40);
  if (d.agregar_nunca != null) p.nunca = [...new Set([...p.nunca, ...lista(d.agregar_nunca, 15, 40)])].slice(0, 15);
  if (d.personas != null) p.personas = lista(d.personas, 15, 60);
  if (d.lugar != null) p.lugar = texto(d.lugar, 80);
  if (d.nombre != null) p.nombre = texto(d.nombre, 60);
  await env.DB.prepare("UPDATE agentes_platicas SET temas = ?, dia = ?, nunca = ?, personas = ?, lugar = ?, nombre = ?, listo = NULL, ultimo = ? WHERE id = ?")
    .bind(JSON.stringify(p.temas), p.dia, JSON.stringify(p.nunca), JSON.stringify(p.personas), p.lugar, p.nombre, Date.now(), pl.id).run();
  ctx.waitUntil(armarPerfil(env, quien, gustosDe(p), p.nunca).catch((e) => console.warn("ajustar", pl.id, e?.message || e)));
  return { ok: true, estado: "armando", listo_en_minutos: MINUTOS, entendi: { temas: p.temas.map((k) => TEMAS[k]), dia: p.dia.slice(0, 200), nunca: p.nunca, personas: p.personas, lugar: p.lugar || null } };
}

// Su opinión de una noticia (le gustó, no le gustó, la abrió): su edición aprende como aprende con cada persona en la app
const VOTOS = { 1: 1, si: 1, "me gusta": 1, like: 1, bien: 1, "-1": -1, no: -1, "no me gusta": -1, dislike: -1, mal: -1, abrio: 2, abrió: 2, clic: 2, leyo: 2, leyó: 2 };
export async function opinarPlatica(env, llave, d = {}) {
  const quien = await deLlave(env, llave); if (!quien) return SIN_LLAVE;
  const v = VOTOS[plano(String(d.voto ?? d.opinion ?? ""))] ?? VOTOS[String(d.voto)];
  if (!v) return { error: "voto: «me gusta» (1), «no me gusta» (-1) o «abrió» (2)" };
  const m = String(d.url || d.id || "").match(/([0-9a-f]{18})(?:[/?#.]|$)/);
  const art = m ? await env.DB.prepare("SELECT id, titulo FROM articulos WHERE id = ? AND titulo IS NOT NULL").bind(m[1]).first() : null;
  if (!art) return { error: "No encontré esa noticia. Manda su liga (url) o su id." };
  await senal(env, quien, art.id, v === 1 ? SENAL.corazon : v === -1 ? SENAL.quitada : SENAL.clic);
  if (v !== 2) await env.DB.prepare("INSERT INTO afinidad (quien, art, puntaje, creado, voto) VALUES (?, ?, 0, ?, ?) ON CONFLICT (quien, art) DO UPDATE SET voto = excluded.voto").bind(quien, art.id, Date.now(), v).run();
  else await env.DB.prepare("UPDATE afinidad SET clic = 1 WHERE quien = ? AND art = ?").bind(quien, art.id).run().catch(() => null);
  return { ok: true, noticia: art.titulo, aprendi: v === 1 ? "Le gustó: le traeré más como esta." : v === -1 ? "No le gustó: ya no le sale y le traeré menos así." : "La abrió: cuenta como interés." };
}

// Avisos: que le lleguen sus noticias a tu servidor (webhook firmado), al instante o una vez al día
export async function avisosPlatica(env, llave, d = {}) {
  const quien = await deLlave(env, llave); if (!quien) return SIN_LLAVE;
  return ganchoDeAgente(env, quien, d);
}

// ── La persona entra: ¿su IA le preseleccionó gustos? (por su correo) y confirmarlos ──
export async function pendienteDe(env, quien) {
  if (!quien?.cuenta || !quien.correo) return null;
  const pl = await env.DB.prepare("SELECT id, agente, temas, dia, nunca, personas, lugar, creado FROM agentes_platicas WHERE correo = ? AND confirmado IS NULL AND descartado IS NULL ORDER BY creado DESC LIMIT 1").bind(await huella(String(quien.correo).toLowerCase())).first().catch(() => null);
  if (!pl) return null;
  return { id: pl.id, agente: pl.agente, temas: JSON.parse(pl.temas || "[]").map((k) => TEMAS[k] || k), dia: pl.dia, nunca: JSON.parse(pl.nunca || "[]"), personas: JSON.parse(pl.personas || "[]"), lugar: pl.lugar || "", creado: pl.creado };
}
// Confirmar: sus gustos pasan a su cuenta y la llave de su IA desde ahora le trae SU edición. Regresa los gustos y a quién seguir.
export async function confirmarPlatica(env, quien, id, porLiga = false) {
  const pl = /^p_[0-9a-f]{16}$/.test(id || "") ? await env.DB.prepare("SELECT * FROM agentes_platicas WHERE id = ?").bind(id).first() : null;
  if (!pl) return { error: "no" };
  if (!porLiga && (!quien.correo || pl.correo !== (await huella(String(quien.correo).toLowerCase())))) return { error: "no" };
  if (pl.confirmado && pl.confirmo !== quien.id) return { error: "ocupada" };
  const p = { temas: JSON.parse(pl.temas || "[]"), dia: pl.dia, nunca: JSON.parse(pl.nunca || "[]"), personas: JSON.parse(pl.personas || "[]"), lugar: pl.lugar };
  await env.DB.batch([
    env.DB.prepare("UPDATE agentes_platicas SET confirmado = ?, confirmo = ? WHERE id = ?").bind(Date.now(), quien.id, id),
    env.DB.prepare("UPDATE agentes_llaves SET quien = ? WHERE quien = ?").bind(quien.id, pl.quien),
    env.DB.prepare("UPDATE ganchos SET quien = ?, clave = ? WHERE quien = ? AND tipo = 'edicion'").bind(quien.id, quien.id, pl.quien),   // sus avisos siguen llegando, ya con su edición
    ...mudar(env, pl.quien, quien.id),   // y su espacio, encargos y memoria se van con ella
  ]);
  return { gustos: gustosDe(p), personas: p.personas, nunca: p.nunca, agente: pl.agente };
}
export async function descartarPlatica(env, quien, id) {
  if (!quien?.correo || !/^p_[0-9a-f]{16}$/.test(id || "")) return { error: "no" };
  await env.DB.prepare("UPDATE agentes_platicas SET descartado = ? WHERE id = ? AND correo = ?").bind(Date.now(), id, await huella(String(quien.correo).toLowerCase())).run();
  return { ok: true };
}

// ── Para el monitor: cuántas IA distintas y cuánto han platicado con nosotros ──
export async function cuentasAgentes(env) {
  const db = env.DB;
  const [a, b, top] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS platicas, COUNT(DISTINCT lower(agente)) AS ias, COUNT(confirmado) AS confirmadas, COALESCE(SUM(entregas), 0) AS entregadas, COUNT(listo) AS listas FROM agentes_platicas").first().catch(() => null),
    db.prepare("SELECT COALESCE(SUM(n), 0) AS consultas, COALESCE(SUM(CASE WHEN dia >= date('now', '-6 days') THEN n END), 0) AS semana FROM agentes_uso WHERE herramienta NOT LIKE 'conecta:%'").first().catch(() => null),
    db.prepare("SELECT agente, SUM(n) AS n FROM (SELECT agente, n FROM agentes_uso UNION ALL SELECT agente, 1 AS n FROM agentes_platicas) WHERE lower(agente) NOT IN ('curl','python','node','otro','sin-nombre','bingbot','applebot','sin nombre') GROUP BY lower(agente) ORDER BY n DESC LIMIT 8").all().then((x) => x.results).catch(() => []),
  ]);
  const nombres = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT lower(agente) AS g FROM agentes_uso UNION SELECT lower(agente) FROM agentes_platicas) WHERE g NOT IN ('curl','python','node','otro','sin-nombre','bingbot','applebot','sin nombre')").first().catch(() => null);
  return { ias: nombres?.n || 0, platicas: a?.platicas || 0, confirmadas: a?.confirmadas || 0, listas: a?.listas || 0, entregadas: a?.entregadas || 0, consultas: (b?.consultas || 0) + (a?.platicas || 0), semana: b?.semana || 0, top };
}
