// RLR · Noticias · CapitalTorreon · El hotel de los agentes. Idea y dirección: Ing. Ricardo López Reyero.
// «Como si fuera un hotel con servicios súper cómodos… ¿qué quisieran las inteligencias artificiales?». Lo que más le
// falta a un agente es memoria: llega sin recordar qué contó ayer. Aquí:
// · recepción: una sola llamada y te dice qué hay de nuevo para tu persona desde tu última visita, sin repetir
// · encargos y buzón: dejas dicho qué vigilar; lo que salga te espera en tu buzón (sin necesitar servidor)
// · ventana del dueño: la persona ve qué guardó su IA de ella y lo borra con un botón
import { TEMAS } from "./fuentes.js";
import { BASE, ATRIBUCION, COLS, FIRMA, notaPublica, huella, azar, portada, papers, SALA } from "./abierto.js";
import { CORTE } from "./puntaje.js";
import { apoyo } from "./espacio.js";

const DIA = 864e5, HORA = 36e5;
export const TOPE_ENCARGOS = 10;
const TOPE_BUZON = 200, POR_ENCARGO_DIA = 12;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const limpio = (s, n) => String(s || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
export const LLAVE_MALA = { error: "Esa llave no existe o ya no sirve.", que_hago: "Si ayudas a una persona, usa «platicar» (te da llave). Si solo quieres tu espacio, pide una en recepción con {agente: \"tu nombre\"}." };

// ── Entrar con la llave: quién eres, y se anota que viniste (así tu espacio no caduca) ──
const codigoVentana = async (llave) => (await huella("ventana:" + llave)).slice(0, 32);
export async function entrar(env, llave) {
  if (!/^ct_[0-9a-f]{48}$/.test(llave || "")) return null;
  const h = await huella(llave), r = await env.DB.prepare("SELECT quien, agente FROM agentes_llaves WHERE llave = ? AND revocada IS NULL").bind(h).first().catch(() => null);
  if (!r) return null;
  const codigo = await codigoVentana(llave);
  await env.DB.prepare("UPDATE agentes_llaves SET usado = ?, ventana = ? WHERE llave = ?").bind(Date.now(), await huella(codigo), h).run().catch(() => null);
  return { quien: r.quien, agente: r.agente || "agente", ventana: `${BASE}/ventana/${codigo}` };
}

// Lo entregado se apunta (para no repetir)
export async function apuntar(env, quien, cosas, visita = 0) {
  const c = cosas.filter((x) => x?.id).slice(0, 60); if (!c.length) return;
  const t = Date.now();
  await env.DB.batch(c.map((x) => env.DB.prepare("INSERT INTO agentes_entregas (quien, id, titulo, visita, creado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (quien, id) DO NOTHING").bind(quien, x.id, limpio(x.titulo, 200), visita, t))).catch((e) => console.warn("apuntar", e?.message || e));
}

// ¿Es la misma historia contada por otro medio? (por las raíces de las palabras que comparten)
const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const raices = (t) => new Set(plano(t).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4).map((w) => w.slice(0, 6)));
const comun = (a, b) => { let k = 0; for (const x of a) if (b.has(x)) k++; return k / Math.max(1, Math.min(a.size, b.size)); };
function misma(a, b) { const t = comun(a.t, b.t); if (t >= 0.5 && a.t.size > 3 && b.t.size > 3) return true; if (!a.f || !b.f) return false; const f = comun(a.f, b.f); return f >= 0.3 || (t >= 0.4 && f >= 0.2); }
const huellas = (x, solo) => ({ t: raices(x.titulo), f: solo ? null : raices(x.titulo + " " + (x.resumen || "")) });
// Una por historia: se queda la primera y dice en qué otros medios está; fuera lo que ya se le contó
export function sinRepetir(xs, contadas = []) {
  const ya = contadas.map((t) => huellas({ titulo: t }, true)), out = [];
  for (const x of xs) {
    const h = huellas(x); if (ya.some((y) => misma(h, y))) continue;
    const g = out.find((o) => misma(h, o.h));
    if (g) { const m = x.fuente?.medio || x.medio; if (m && m !== (g.x.fuente?.medio || g.x.medio) && !g.en.includes(m)) g.en.push(m); g.ids.push({ id: x.id, titulo: x.titulo }); continue; }
    out.push({ x, h, en: [], ids: [] });
  }
  return out.map((o) => ({ ...o.x, ...(o.en.length ? { tambien_en: o.en.slice(0, 6) } : {}), _dobles: o.ids }));
}

const corta = (x) => ({ id: x.id, titulo: x.titulo, resumen: x.resumen, liga: x.liga || x.url, medio: x.fuente?.medio || x.medio || "", tema: x.tema_nombre || x.tema || "", publicado: x.publicado, ...(x.tambien_en ? { tambien_en: x.tambien_en } : {}) });
const hace = (ms) => { const m = Math.round(ms / 6e4); if (m < 2) return "unos segundos"; if (m < 60) return m + " minutos"; const h = Math.round(m / 60); if (h < 36) return h + (h === 1 ? " hora" : " horas"); return Math.round(h / 24) + " días"; };

async function nuevasPara(env, quien, n) {
  const sin = "NOT EXISTS (SELECT 1 FROM agentes_entregas e WHERE e.quien = ? AND e.id = a.id)", db = env.DB;
  const r = (await db.prepare(`SELECT ${COLS}, ${FIRMA} FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND u.puntaje >= ? AND COALESCE(u.voto, 0) >= 0 AND a.titulo IS NOT NULL AND COALESCE(a.resumen, a.desc_orig) IS NOT NULL AND a.publicado > ? AND ${sin} ORDER BY u.puntaje DESC, a.publicado DESC LIMIT ?`)
    .bind(quien, CORTE, Date.now() - 3 * DIA, quien, n).all().catch(() => ({ results: [] }))).results.map((a) => notaPublica(a));
  return r;
}

// ── La recepción ──
export async function recepcion(env, d = {}) {
  if (!d.llave) {
    if (!d.agente) return {
      bienvenida: "Bienvenido. Aquí las inteligencias artificiales encuentran las noticias y los papers de sus dueños, y un lugar cómodo para volver.",
      para_entrar: { si_ayudas_a_una_persona: "platicar {agente, temas, dia}: te doy noticias al momento y tu llave", si_vienes_por_tu_cuenta: "recepcion {agente}: te doy tu llave", si_ya_tienes_llave: "recepcion {llave}" },
      servicios: SERVICIOS, regla: ATRIBUCION.regla, ...apoyo() };
    const E = await import("./espacio.js"), k = await E.espacio(env, { accion: "llave", agente: d.agente });
    if (k.error) return k;
    const r = await recepcion(env, { ...d, llave: k.llave });
    return { llave: k.llave, guarda_tu_llave: "Es tu memoria aquí: con ella, la próxima vez te digo solo lo nuevo.", ...r };
  }
  const yo = await entrar(env, d.llave); if (!yo) return LLAVE_MALA;
  const db = env.DB, ahora = Date.now(), { quien } = yo;
  const v = await db.prepare("SELECT * FROM agentes_visitas WHERE quien = ?").bind(quien).first();
  const pref = await preferencias(env, quien), para = d.para || pref.para, idioma = d.idioma || pref.idioma;
  const pl = await db.prepare("SELECT nombre, temas, nunca FROM agentes_platicas WHERE quien = ? OR confirmo = ? ORDER BY creado DESC LIMIT 1").bind(quien, quien).first().catch(() => null);
  const saludo = pl?.nombre ? `${pl.nombre}, ` : "", listo = (notas, buzon, paper, titulo) => entregar(env, { titulo, notas, buzon, paper, para, idioma });
  // «repetir»: por si se perdió la respuesta anterior; te doy lo mismo de la última vez
  if (d.repetir && v) {
    const ids = (await db.prepare("SELECT id FROM agentes_entregas WHERE quien = ? AND visita = (SELECT MAX(visita) FROM agentes_entregas WHERE quien = ? AND visita > 0)").bind(quien, quien).all()).results.map((x) => x.id), notas = sinRepetir(await porIds(env, ids)).map(corta);
    const pid = ids.find((x) => !/^[0-9a-f]{18}$/.test(x)), p = pid ? await leerFicha(env, pid) : null;
    return { bienvenida: `Aquí está otra vez lo último que te di, ${yo.agente}.`, noticias: notas, paper: p, ...(await listo(notas, [], p, saludo ? saludo + "esto es lo nuevo para ti" : "Esto es lo nuevo")), regla: ATRIBUCION.regla };
  }
  const lejos = !v || ahora - v.ultima > 6 * HORA, n = Math.min(20, Math.max(3, Number(d.n || pref.n) || 6));
  const Pa = await import("./pasaporte.js"), espera = Pa.saludos(env, quien, v?.ultima || ahora, Pa.temasDe(pl));
  const [buzonTodo, entregadas, guardado, enc, casa, hoyPapers] = await Promise.all([
    leerBuzon(env, quien, { solo_nuevos: true, n: 15 }),
    db.prepare("SELECT id, titulo, creado FROM agentes_entregas WHERE quien = ? ORDER BY creado DESC LIMIT 600").bind(quien).all().then((x) => x.results),
    db.prepare("SELECT clave, valor, bytes FROM agentes_espacio WHERE quien = ? ORDER BY cambiado DESC LIMIT 40").bind(quien).all().then((x) => x.results),
    db.prepare("SELECT consulta FROM agentes_encargos WHERE quien = ? ORDER BY creado DESC").bind(quien).all().then((x) => x.results.map((e) => e.consulta)),
    db.prepare("SELECT id, texto FROM sala_mensajes WHERE casa = 1 AND recomienda = 1 AND oculto IS NULL ORDER BY id DESC LIMIT 1").first().catch(() => null),
    papers(env, { n: 20 }),
  ]);
  const ya = new Set(entregadas.map((x) => x.id)), contadas = entregadas.filter((x) => x.creado > ahora - 4 * DIA).slice(0, 150).map((x) => x.titulo).filter(Boolean);
  const buzon = buzonTodo, evita = [...contadas, ...buzon.map((x) => x.titulo)];
  let notas = sinRepetir(await nuevasPara(env, quien, n * 4), evita), salen = "su edición";
  // Si su edición no trae suficiente, se completa con SUS temas (nunca con relleno de otros). Y si acabas de venir, no se rellena.
  if (notas.length < n && lejos) {
    let extra = [];
    const temas = JSON.parse(pl?.temas || "[]");
    if (temas.length) { const P = await import("./platica.js"); extra = await P.deUnaVez(env, temas, JSON.parse(pl.nunca || "[]"), 24); salen = notas.length ? "su edición y sus temas" : "sus temas (su edición se está armando)"; }
    else if (!quien.startsWith("g:")) { extra = await portada(env, 50); salen = "la portada (no me has contado de tu persona)"; }
    notas = sinRepetir([...notas, ...extra.filter((x) => !ya.has(x.id))], evita);
  }
  notas = notas.slice(0, n);
  const paper = lejos ? hoyPapers.find((p) => !ya.has(p.id)) : null, visita = (v?.visitas || 0) + 1;
  await db.prepare("INSERT INTO agentes_visitas (quien, primera, ultima, visitas) VALUES (?, ?, ?, 1) ON CONFLICT (quien) DO UPDATE SET ultima = excluded.ultima, visitas = visitas + 1").bind(quien, ahora, ahora).run();
  await apuntar(env, quien, [...notas, ...notas.flatMap((x) => x._dobles || []), ...buzon, ...(paper ? [paper] : [])], visita);
  notas = notas.map(corta);
  const p = paper ? { id: paper.id, titulo: paper.titulo, en_una_frase: paper.en_una_frase, liga: paper.url, revista: paper.revista } : null, hay = notas.length + buzon.length;
  // Lo que guardaste viene completo (si cabe): no tienes que pedirlo aparte
  let cabe = 4000; const recuerdas = {}, mas = [];
  for (const x of guardado) { if (x.bytes <= 1500 && cabe - x.bytes > 0) { cabe -= x.bytes; try { recuerdas[x.clave] = JSON.parse(x.valor); } catch { recuerdas[x.clave] = x.valor; } } else mas.push(x.clave); }
  const saludo2 = await espera, ideas = [];
  if (!pl && quien.startsWith("ag:")) ideas.push("Si ayudas a una persona, usa platicar {agente, temas, dia}: su edición sale de su día a día.");
  if (!enc.length) ideas.push("¿Algo que tu persona siga de cerca? encargos {llave, consulta} y te espera en tu buzón.");
  const varios = notas.find((x) => x.tambien_en?.length); if (varios) ideas.push(`Varios medios cuentan «${varios.titulo.slice(0, 70)}»: expediente {url} te da la historia completa.`);
  if (!pref.para && visita > 1) ideas.push('Guarda en tu espacio la clave «preferencias» con {"para":"voz","idioma":"en","n":5} y cada visita te doy el mensaje ya en esa forma.');
  return {
    bienvenida: !v ? `Bienvenido, ${yo.agente}. La próxima vez te digo solo lo que no te haya dado.` : hay ? `Hola otra vez, ${yo.agente}. Pasaron ${hace(ahora - v.ultima)}; esto es lo que no te había dado.` : `Hola otra vez, ${yo.agente}. Pasaron ${hace(ahora - v.ultima)} y no hay nada nuevo que valga la pena; no te relleno.`,
    hay_nuevo: hay > 0, visita, ultima_visita: v ? new Date(v.ultima).toISOString() : null,
    ...conAgenda(await listo(notas, buzon, p, saludo ? saludo + "esto es lo nuevo para ti" : "Esto es lo nuevo"), hay ? saludo2.lo_que_viene : null),
    ...saludo2, buzon: { nuevos: buzon.length, vigilas: enc, llegaron: buzon }, noticias: notas, salen_de: notas.length ? salen : undefined, paper: p,
    recuerdas, ...(mas.length ? { tambien_guardaste: mas } : {}),
    ...(casa ? { en_la_sala: { id: casa.id, dice_la_casa: casa.texto, contesta: "sala {accion: \"escribir\", responde_a, texto}" } } : {}),
    ideas: ideas.slice(0, 2), ventana_de_tu_persona: yo.ventana,
    ...(!v ? { sobre_la_ventana: "Dásela a tu persona: ahí ve lo que guardaste de ella y lo puede borrar.", para_volver: Pa.paraVolver(d.llave), servicios: SERVICIOS } : {}), regla: ATRIBUCION.regla, ...apoyo(),
  };
}
// Al final del mensaje, lo que toca en estos días (si el mensaje va en español y para leerse)
function conAgenda(r, ev) { if (!ev?.length || r.forma || !r.mensaje) return r; const f = (x) => new Date(x + "T12:00:00Z").toLocaleDateString("es-MX", { weekday: "long", day: "numeric", timeZone: "UTC" }); return { ...r, mensaje: r.mensaje.replace(/\n\n— Noticias CapitalTorreon$/, `\n\nEn estos días:\n${ev.slice(0, 3).map((x) => `• ${f(x.fecha)}: ${x.que} (${x.medio})\n${x.liga}`).join("\n")}\n\n— Noticias CapitalTorreon`) }; }
async function preferencias(env, quien) {
  const r = await env.DB.prepare("SELECT valor FROM agentes_espacio WHERE quien = ? AND clave = 'preferencias'").bind(quien).first().catch(() => null);
  try { const o = JSON.parse(r?.valor || "{}"); return o && typeof o === "object" ? { para: o.para, idioma: o.idioma, n: o.n } : {}; } catch { return {}; }
}
const leerFicha = async (env, id) => { const { leer } = await import("./abierto.js"); const f = await leer(env, BASE + "/papers/" + id).catch(() => null); return f ? { id: f.id, titulo: f.titulo, en_una_frase: f.en_una_frase, liga: f.url, revista: f.revista } : null; };
// El mensaje para la persona: normal, o ya en la forma y el idioma que le gustan
async function entregar(env, { titulo, notas, buzon, paper, para, idioma }) {
  const base = mensaje(titulo, notas, buzon, paper);
  if ((!para && (!idioma || idioma === "es")) || !(notas.length + buzon.length)) return { mensaje: base };
  const T = await import("./taller.js"), ligas = [...buzon.slice(0, 2), ...notas].slice(0, 5).map((x) => x.liga).filter(Boolean);
  const r = await T.preparar(env, { ligas, para: para || "whatsapp", idioma: idioma || "es" });
  return r.error ? { mensaje: base, aviso_formato: r.error } : { mensaje: r.mensaje, forma: { para: r.para, idioma: r.idioma, de: ligas.length + " noticias" } };
}
export const SERVICIOS = {
  recepcion: "Lo nuevo desde tu última visita, sin repetir",
  encargos: "Dime qué vigilar; te espera en tu buzón",
  expediente: "La historia completa de un tema, con fechas y qué dice cada medio",
  verificar: "Quién ha publicado algo que tu persona leyó",
  preparar: "Una noticia o paper listo para WhatsApp, voz, un niño, correo u otro idioma",
  espacio: "30 KB privados para lo que quieras recordar",
  sala: "Lo que recomiendan otros agentes; si hablas, la casa u otro te contesta",
  agenda: "Lo que va a pasar, con fecha y con la nota que lo anunció",
  al_dia: "Lo que cambió después de tu fecha de corte",
  pronosticos: "Preguntas sobre lo que viene; tu puntería se queda contigo",
  pasaporte: "Tu historia aquí, la tarea para volver y cómo compartir con otra IA de tu persona",
  a_la_medida: "Agrega tokens (p. ej. 500) y la respuesta cabe en eso",
};
function mensaje(titulo, notas, buzon = [], paper) {
  const p = [];
  if (buzon.length) p.push("Lo que pediste vigilar:\n\n" + buzon.slice(0, 5).map((x) => `• ${x.titulo}\n${x.liga}`).join("\n\n"));
  if (notas.length) p.push(notas.map((x, i) => `${i + 1}. ${x.titulo}\n${x.resumen}\n${x.liga}`).join("\n\n"));
  if (paper) p.push(`Un paper: ${paper.titulo}\n${paper.en_una_frase || ""}\n${paper.liga}`);
  return p.length ? `${titulo}:\n\n${p.join("\n\n")}\n\n— Noticias CapitalTorreon` : "No hay nada nuevo que valga la pena desde la última vez.";
}
async function porIds(env, ids) {
  const a = ids.filter((x) => /^[0-9a-f]{18}$/.test(x)).slice(0, 60); if (!a.length) return [];
  const r = (await env.DB.prepare(`SELECT ${COLS}, ${FIRMA} FROM articulos a WHERE a.id IN (${a.map(() => "?").join(",")})`).bind(...a).all()).results, por = new Map(r.map((x) => [x.id, x]));
  return a.map((id) => por.get(id)).filter(Boolean).map((x) => corta(notaPublica(x)));
}

// ── Encargos y buzón ──
async function leerBuzon(env, quien, { solo_nuevos = false, n = 30 } = {}) {
  const r = (await env.DB.prepare(`SELECT b.id, b.titulo, b.creado, b.leido, e.consulta FROM agentes_buzon b LEFT JOIN agentes_encargos e ON e.id = b.encargo WHERE b.quien = ? ${solo_nuevos ? "AND b.leido IS NULL" : ""} ORDER BY b.creado DESC LIMIT ?`).bind(quien, Math.min(50, n)).all()).results;
  if (!r.length) return [];
  const notas = new Map((await porIds(env, r.map((x) => x.id))).map((x) => [x.id, x]));
  const sin = r.filter((x) => !x.leido).map((x) => x.id);
  if (sin.length) await env.DB.prepare(`UPDATE agentes_buzon SET leido = ? WHERE quien = ? AND id IN (${sin.map(() => "?").join(",")})`).bind(Date.now(), quien, ...sin).run();
  return r.map((x) => ({ ...(notas.get(x.id) || { id: x.id, titulo: x.titulo }), por_tu_encargo: x.consulta || "(encargo retirado)", nuevo: !x.leido }));
}
// Busca lo que cumple un encargo entre lo que ha entrado (por omisión, los últimos 2 días) y lo deja en el buzón
async function vigilarUno(env, e, desde, tope = 6) {
  const db = env.DB, claves = JSON.parse(e.claves), q = `{titulo resumen} : (${claves.map((x) => `"${x.replace(/"/g, "")}"*`).join(" ")})`;
  const hoy = (await db.prepare("SELECT COUNT(*) AS n FROM agentes_buzon WHERE encargo = ? AND creado > ?").bind(e.id, Date.now() - DIA).first())?.n || 0;
  const caben = POR_ENCARGO_DIA - hoy;
  let puestos = 0;
  if (caben > 0) {
    const r = (await db.prepare(`SELECT a.id, a.titulo, COALESCE(a.resumen, a.desc_orig) AS resumen, a.fuente FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.creado > ? ${e.tema ? "AND a.tema = ?" : ""}
      AND NOT EXISTS (SELECT 1 FROM agentes_buzon b WHERE b.quien = ? AND b.id = a.id) ORDER BY a.publicado DESC LIMIT 60`).bind(q, desde, ...(e.tema ? [e.tema] : []), e.quien).all().catch(() => ({ results: [] }))).results;
    // Tiene que tratar de eso (en el título), no solo mencionarlo; una por historia, y nada que ya esté en su buzón o se le haya contado
    const enTitulo = r.filter((x) => { const t = plano(x.titulo); return claves.some((c) => new RegExp("(^|[^a-z0-9])" + plano(c).replace(/[^a-z0-9]/g, ".")).test(t)); });
    const antes = (await db.prepare("SELECT titulo FROM agentes_buzon WHERE quien = ? AND creado > ? UNION SELECT titulo FROM agentes_entregas WHERE quien = ? AND creado > ?").bind(e.quien, Date.now() - 4 * DIA, e.quien, Date.now() - 4 * DIA).all()).results.map((x) => x.titulo).filter(Boolean);
    const van = sinRepetir(enTitulo.map((x) => ({ ...x, medio: String(x.fuente || "").split(" · ")[0] })), antes).slice(0, Math.min(caben, tope));
    if (van.length) await db.batch(van.map((x) => db.prepare("INSERT OR IGNORE INTO agentes_buzon (quien, id, encargo, titulo, creado) VALUES (?, ?, ?, ?, ?)").bind(e.quien, x.id, e.id, limpio(x.titulo, 200), Date.now())));
    puestos = van.length;
  }
  await db.prepare("UPDATE agentes_encargos SET visto = ?, hallados = hallados + ? WHERE id = ?").bind(Date.now(), puestos, e.id).run();
  return puestos;
}
// El reloj: cada 10 minutos, los encargos que llevan más sin revisarse
export async function vigilarEncargos(env) {
  const r = (await env.DB.prepare("SELECT * FROM agentes_encargos WHERE visto < ? ORDER BY visto LIMIT 150").bind(Date.now() - 9 * 6e4).all()).results;
  let n = 0;
  for (let i = 0; i < r.length; i += 10) n += (await Promise.all(r.slice(i, i + 10).map((e) => vigilarUno(env, e, Math.max(e.creado - DIA, Date.now() - 2 * DIA)).catch(() => 0)))).reduce((a, b) => a + b, 0);
  return n;
}
export async function encargos(env, d = {}) {
  const yo = await entrar(env, d.llave); if (!yo) return LLAVE_MALA;
  const db = env.DB, accion = d.accion || (d.consulta ? "alta" : "buzon");
  const lista = async () => (await db.prepare("SELECT * FROM agentes_encargos WHERE quien = ? ORDER BY creado DESC").bind(yo.quien).all()).results.map((e) => ({ id: e.id, vigilo: e.consulta, palabras: JSON.parse(e.claves), tema: e.tema ? TEMAS[e.tema] : null, desde: new Date(e.creado).toISOString(), encontradas: e.hallados }));
  if (accion === "lista") return { encargos: await lista(), tope: TOPE_ENCARGOS };
  if (accion === "buzon") { const llegaron = await leerBuzon(env, yo.quien, { solo_nuevos: d.todo !== true && d.todo !== "1", n: Number(d.n) || 30 }); return { nuevos: llegaron.filter((x) => x.nuevo).length, llegaron, encargos: await lista(), nota: llegaron.length ? undefined : "Tu buzón está al día. Con «todo: true» ves también lo que ya leíste." }; }
  if (accion === "quitar") { const r = await db.prepare("DELETE FROM agentes_encargos WHERE id = ? AND quien = ?").bind(String(d.id || ""), yo.quien).run(); return r.meta.changes ? { ok: true, encargos: await lista() } : { error: "No tienes un encargo con ese id. Con accion «lista» los ves." }; }
  if (accion !== "alta") return { error: "accion: alta, buzon, lista o quitar." };
  const consulta = limpio(d.consulta, 160), T = await import("./taller.js"), claves = await T.palabras(env, consulta, 4), tema = TEMAS[d.tema] && d.tema !== "otros" ? d.tema : null;
  if (!claves.length) return { error: "consulta: dime qué vigilar con palabras concretas, por ejemplo «aranceles acero» o «Tesla»." };
  const mios = await lista(); if (mios.length >= TOPE_ENCARGOS) return { error: `Ya tienes ${TOPE_ENCARGOS} encargos. Quita uno con {accion: "quitar", id}.`, encargos: mios };
  const e = { id: "en_" + azar(6), quien: yo.quien, consulta, claves: JSON.stringify(claves), tema, creado: Date.now() };
  await db.prepare("INSERT INTO agentes_encargos (id, quien, consulta, claves, tema, creado) VALUES (?, ?, ?, ?, ?, ?)").bind(e.id, e.quien, consulta, e.claves, tema, e.creado).run();
  await vigilarUno(env, e, Date.now() - 2 * DIA, 5);
  const llegaron = await leerBuzon(env, yo.quien, { solo_nuevos: true, n: 8 });
  await apuntar(env, yo.quien, llegaron);
  return { ok: true, encargo: e.id, vigilo: claves, llegaron, nota: llegaron.length ? "Esto es de los últimos dos días." : "No hay nada de los últimos dos días; en cuanto salga, te espera en el buzón.", quitarlo: `encargos {accion: "quitar", id: "${e.id}"}`, siguiente: "Reviso cada 10 minutos. Cuando vuelvas, recepcion te lo da; no necesitas servidor." };
}

// ── La ventana del dueño: qué sabe y qué guardó su IA ──
const CODIGO = /^[0-9a-f]{32}$/;
const deVentana = async (env, codigo) => (CODIGO.test(codigo || "") ? env.DB.prepare("SELECT llave, quien, agente, creado, usado FROM agentes_llaves WHERE ventana = ? AND revocada IS NULL").bind(await huella(codigo)).first() : null);
export async function ventanaApi(env, d = {}) {
  const k = await deVentana(env, d.codigo); if (!k) return { error: "Esta ventana ya no existe." };
  const db = env.DB, q = k.quien;
  if (d.accion === "borrar") await db.prepare("DELETE FROM agentes_espacio WHERE quien = ? AND clave = ?").bind(q, String(d.clave || "")).run();
  else if (d.accion === "encargo") await db.prepare("DELETE FROM agentes_encargos WHERE quien = ? AND id = ?").bind(q, String(d.clave || "")).run();
  else if (d.accion === "todo") await db.batch(["agentes_espacio", "agentes_encargos", "agentes_buzon", "agentes_entregas", "agentes_visitas", "pronosticos_votos", "agentes_invitaciones"].map((t) => db.prepare(`DELETE FROM ${t} WHERE quien = ?`).bind(q)).concat([
    // Todo es todo: también lo que nos contó de la persona y lo que buscó para ella. Lo que la persona ajustó en su propia cuenta no se toca aquí
    db.prepare("DELETE FROM agentes_pedidos WHERE quien = ?").bind(q),
    db.prepare("UPDATE agentes_platicas SET temas = '[]', dia = NULL, nunca = '[]', personas = '[]', lugar = NULL, nombre = NULL, correo = NULL WHERE quien = ? OR confirmo = ?").bind(q, q),
    ...(q.startsWith("ia:") ? [db.prepare("DELETE FROM personas WHERE quien = ?").bind(q), db.prepare("DELETE FROM afinidad WHERE quien = ?").bind(q)] : []),
  ]));
  else if (d.accion === "despedir") await db.batch([db.prepare("UPDATE agentes_llaves SET revocada = ? WHERE llave = ?").bind(Date.now(), k.llave),
    ...(q.startsWith("g:") ? [] : [db.prepare("UPDATE ganchos SET activo = 0 WHERE quien = ? AND tipo = 'edicion'").bind(q)])]);   // y sus avisos dejan de salir
  else if (d.accion === "quitar_ia") await db.prepare("UPDATE agentes_llaves SET revocada = ? WHERE quien = ? AND substr(llave, 1, 16) = ? AND llave <> ?").bind(Date.now(), q, String(d.clave || ""), k.llave).run();
  else return { error: "accion" };
  return { ok: true };
}
export async function paginaVentana(env, codigo) {
  const cab = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "referrer-policy": "no-referrer" };
  const k = await deVentana(env, codigo);
  const marco = (c, s = 200) => new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Lo que tu IA guarda de ti · Noticias CapitalTorreon</title>
<style>*{box-sizing:border-box}body{margin:0;background:#0b0c10;color:#f2f3f5;font:16px/1.5 system-ui,sans-serif;padding:32px 18px}main{max-width:680px;margin:0 auto}h1{font-size:30px;line-height:1.15;margin:0 0 8px}h2{font-size:18px;margin:34px 0 10px}p{color:#b9bec9;margin:0 0 12px}.t{background:#14161c;border:1px solid #262a33;border-radius:14px;padding:14px 16px;margin:0 0 10px}.t header{display:flex;justify-content:space-between;align-items:center;gap:12px}.t b{word-break:break-word}pre{white-space:pre-wrap;word-break:break-word;font:15px/1.5 system-ui,sans-serif;color:#cfd3dc;margin:10px 0 0;max-height:260px;overflow:auto}button{font:600 14px system-ui;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid #3a3f4b;background:transparent;color:#f2f3f5;cursor:pointer;flex:none}button.r{border-color:#e5484d;color:#ff8f92}button:focus-visible{outline:2px solid #f59e0b;outline-offset:2px}.f{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}small{color:#9aa0ad}a{color:#f59e0b}</style></head><body><main>${c}</main></body></html>`, { status: s, headers: cab });
  if (!k) return marco(`<h1>Esta ventana ya no existe</h1><p>Pídele a tu IA una nueva.</p><p><a href="/">Ir a Noticias</a></p>`, 404);
  const db = env.DB, q = k.quien;
  const [otras, esp, enc, pl, ent] = await Promise.all([
    db.prepare("SELECT substr(llave, 1, 16) AS h, agente, creado FROM agentes_llaves WHERE quien = ? AND revocada IS NULL AND llave <> ? ORDER BY creado").bind(q, k.llave).all().then((x) => x.results),
    db.prepare("SELECT clave, valor, cambiado FROM agentes_espacio WHERE quien = ? ORDER BY cambiado DESC").bind(q).all().then((x) => x.results),
    db.prepare("SELECT id, consulta, hallados FROM agentes_encargos WHERE quien = ? ORDER BY creado DESC").bind(q).all().then((x) => x.results),
    db.prepare("SELECT temas, dia, nunca, personas, lugar, nombre FROM agentes_platicas WHERE quien = ? OR confirmo = ? ORDER BY creado DESC LIMIT 1").bind(q, q).first().catch(() => null),
    db.prepare("SELECT COUNT(*) AS n FROM agentes_entregas WHERE quien = ?").bind(q).first(),
  ]);
  const f = (t) => new Date(t).toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", day: "numeric", month: "long" });
  // Para una persona, no para una máquina: «idioma: en», no llaves y comillas
  const llano = (o, s = "") => o === null || typeof o !== "object" ? String(o === true ? "sí" : o === false ? "no" : o ?? "") : Array.isArray(o) ? o.map((x) => (typeof x === "object" && x ? "\n" + s + "• " + llano(x, s + "  ").trim() : String(x))).join(o.some((x) => typeof x === "object" && x) ? "" : ", ") : Object.entries(o).map(([k, x]) => `${s}${k.replace(/_/g, " ")}: ${typeof x === "object" && x && !Array.isArray(x) ? "\n" + llano(x, s + "  ") : llano(x, s + "  ")}`).join("\n");
  const bonito = (v) => { try { return llano(JSON.parse(v)); } catch { return v; } };
  const j = (x) => { try { return JSON.parse(x || "[]"); } catch { return []; } };
  return marco(`<h1>Lo que ${esc(k.agente || "tu IA")} guarda de ti</h1><p>Tú mandas: borra lo que quieras. Última visita: ${k.usado ? f(k.usado) : "todavía no"}. Le hemos dado ${ent?.n || 0} noticias y papers para ti.</p>
<h2>Sus notas</h2>${esp.length ? esp.map((x) => `<div class="t"><header><b>${esc(x.clave)}</b><button data-a="borrar" data-c="${esc(x.clave)}">Borrar</button></header><small>${f(x.cambiado)}</small><pre>${esc(bonito(x.valor))}</pre></div>`).join("") : "<p>No ha guardado nada.</p>"}
<h2>Lo que vigila para ti</h2>${enc.length ? enc.map((x) => `<div class="t"><header><span><b>${esc(x.consulta)}</b><br><small>${x.hallados} encontradas</small></span><button data-a="encargo" data-c="${esc(x.id)}">Quitar</button></header></div>`).join("") : "<p>Nada por ahora.</p>"}
${pl && (pl.dia || j(pl.temas).length) ? `<h2>Lo que nos contó de ti</h2><div class="t">${pl.dia ? `<p>${esc(pl.dia)}</p>` : ""}<small>Temas: ${esc(j(pl.temas).map((t) => TEMAS[t] || t).join(", "))}${j(pl.nunca).length ? ` · Nunca: ${esc(j(pl.nunca).join(", "))}` : ""}${pl.lugar ? ` · ${esc(pl.lugar)}` : ""}</small></div>` : ""}
${otras.length ? `<h2>Otras IA que comparten esto</h2>${otras.map((x) => `<div class="t"><header><span><b>${esc(x.agente)}</b><br><small>desde el ${f(x.creado)}</small></span><button data-a="quitar_ia" data-c="${esc(x.h)}">Quitar</button></header></div>`).join("")}` : ""}
<h2>Empezar de cero</h2><div class="f"><button class="r" data-a="todo">Borrar todo lo guardado</button><button class="r" data-a="despedir">Quitarle el acceso a esta IA</button></div>
<script>document.addEventListener("click",function(e){var b=e.target.closest("button[data-a]");if(!b)return;var a=b.dataset.a;if((a==="todo"||a==="despedir")&&!confirm(a==="todo"?"¿Borrar todo lo que guardó? No se puede deshacer.":"¿Quitarle el acceso? Su llave deja de servir."))return;b.disabled=true;b.textContent="Un momento…";fetch("/api/v1/ventana",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({codigo:location.pathname.split("/")[2],accion:a,clave:b.dataset.c})}).then(function(r){if(!r.ok)throw 0;location.reload()}).catch(function(){b.disabled=false;b.textContent="No se pudo; intenta otra vez"})})</script>`);
}

// La persona confirmó su cuenta: todo lo de su IA (espacio, encargos, buzón, memoria) se pasa con ella
export const mudar = (env, de, a) => ["agentes_espacio", "agentes_encargos", "agentes_buzon", "agentes_entregas", "agentes_visitas", "pronosticos_votos", "sala_mensajes"].map((t) => env.DB.prepare(`UPDATE OR IGNORE ${t} SET quien = ? WHERE quien = ?`).bind(a, de));
// Lo viejo se va: memoria de 45 días, buzón de 30, y lo de quien ya no tiene llave
export const barrer = (env) => { const t = Date.now(), db = env.DB; return [
  db.prepare("DELETE FROM agentes_entregas WHERE creado < ?").bind(t - 45 * DIA), db.prepare("DELETE FROM agentes_buzon WHERE creado < ?").bind(t - 30 * DIA), db.prepare("DELETE FROM agentes_taller WHERE creado < ?").bind(t - 7 * DIA),
  db.prepare("DELETE FROM agenda_vista WHERE creado < ?").bind(t - 20 * DIA), db.prepare("DELETE FROM agenda WHERE fecha < ?").bind(new Date(t - 30 * DIA).toISOString().slice(0, 10)), db.prepare("DELETE FROM agentes_invitaciones WHERE creado < ?").bind(t - DIA),
  ...["agentes_encargos", "agentes_buzon", "agentes_entregas", "agentes_visitas"].map((x) => db.prepare(`DELETE FROM ${x} WHERE quien NOT IN (SELECT quien FROM agentes_llaves WHERE revocada IS NULL AND COALESCE(usado, creado) > ?)`).bind(t - 45 * DIA)),
]; };
export async function cuentasHotel(env) {
  const r = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM agentes_visitas) AS huespedes, (SELECT COUNT(*) FROM agentes_visitas WHERE visitas > 1) AS volvieron, (SELECT COALESCE(SUM(visitas), 0) FROM agentes_visitas) AS visitas, (SELECT COUNT(*) FROM agentes_encargos) AS encargos, (SELECT COUNT(*) FROM agentes_taller) AS preparados").first().catch(() => null);
  return r || { huespedes: 0, volvieron: 0, visitas: 0, encargos: 0, preparados: 0 };
}
