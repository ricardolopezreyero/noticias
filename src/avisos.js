// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El resumen: hasta dos avisos al día (10:00 y 20:00 si no eligió otras horas; cada uno se apaga por separado), UNO por vuelta: la noticia que más le importa
// según sus corazones y su feed. Nada más llega fuera de esas dos horas (ni personas al instante, ni rachas, ni invitaciones).
import { avisarA } from "./empuje.js";
import { avisoDeNoticia, cuerpoDe } from "./redaccion.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const HORA = 36e5;
export const DE_CASA = { resumen: 1, personas: 1, hora1: 600, hora2: 1200, on1: 1, on2: 1, zona: "America/Monterrey" };
const VENTANA = 120;   // minutos después de la hora en que todavía se manda (por si el reloj se saltó una vuelta)

export const zonaValida = (z) => { try { new Intl.DateTimeFormat("en", { timeZone: z }); return typeof z === "string" && z.length < 64; } catch { return false; } };
export const minutos = (x, d) => { const n = Math.round(Number(x)); return Number.isFinite(n) && n >= 0 && n < 1440 ? n : d; };

// Qué día y qué minuto del día es para la persona, en su zona
export function relojDe(zona, t) {
  const p = {};
  for (const x of new Intl.DateTimeFormat("en-CA", { timeZone: zona, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t))) p[x.type] = x.value;
  return { dia: `${p.year}-${p.month}-${p.day}`, min: (Number(p.hour) % 24) * 60 + Number(p.minute) };
}

export async function avisosDe(env, quien) {
  const a = quien ? await env.DB.prepare("SELECT resumen, personas, hora1, hora2, on1, on2, zona FROM avisos WHERE quien = ?").bind(quien).first() : null;
  const n = quien ? await env.DB.prepare("SELECT COUNT(*) AS n FROM dispositivos WHERE quien = ?").bind(quien).first() : null;
  return { ...(a || DE_CASA), equipos: n?.n || 0 };
}

// RLR · guardar cómo quiere sus avisos. Si mueve una hora a una que hoy ya pasó, ese aviso empieza mañana.
export async function guardarAvisos(env, quien, c) {
  const db = env.DB, ahora = Date.now();
  const antes = await db.prepare("SELECT * FROM avisos WHERE quien = ?").bind(quien).first();
  // RLR · cada aviso se prende y se apaga por separado; «resumen» queda en 0 solo si los dos están apagados
  const prende = (n) => (c["on" + n] != null ? (c["on" + n] ? 1 : 0) : c.resumen === 0 ? 0 : antes && antes.resumen ? antes["on" + n] ?? 1 : c.resumen || !antes ? 1 : 0);
  const on1 = prende(1), on2 = prende(2);
  const v = {
    on1, on2, resumen: on1 || on2 ? 1 : 0, personas: c.personas == null ? (antes?.personas ?? 1) : c.personas ? 1 : 0,
    hora1: minutos(c.hora1, antes?.hora1 ?? DE_CASA.hora1), hora2: minutos(c.hora2, antes?.hora2 ?? DE_CASA.hora2), zona: zonaValida(c.zona) ? c.zona : antes?.zona || DE_CASA.zona,
  };
  const r = relojDe(v.zona, ahora);
  const dia = (n) => (antes && antes["hora" + n] === v["hora" + n] && antes.zona === v.zona && (!v["on" + n] || (antes.resumen && (antes["on" + n] ?? 1))) ? antes["dia" + n] : r.min >= v["hora" + n] ? r.dia : null);
  await db.prepare("INSERT INTO avisos (quien, resumen, personas, hora1, hora2, zona, dia1, dia2, on1, on2, cambiado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (quien) DO UPDATE SET resumen = excluded.resumen, personas = excluded.personas, hora1 = excluded.hora1, hora2 = excluded.hora2, zona = excluded.zona, dia1 = excluded.dia1, dia2 = excluded.dia2, on1 = excluded.on1, on2 = excluded.on2, cambiado = excluded.cambiado")
    .bind(quien, v.resumen, v.personas, v.hora1, v.hora2, v.zona, dia(1), dia(2), on1, on2, ahora).run();
  return v;
}

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

// RLR · las tres de este momento: lo que mejor puntaje tiene para la persona, que no ha visto ni se le ha avisado
export async function tresDe(env, fila, armarFeed, ahora) {
  let perfil = null; try { perfil = JSON.parse(fila.perfil || "null"); } catch {}
  const r = await armarFeed(env, { id: fila.quien, cuenta: true }, !!fila.gustos, perfil, { tono: "", temas: [], t0: ahora, desde: 0, n: 40, guardadas: false, porDia: true });
  const ya = new Set((await env.DB.prepare("SELECT art FROM avisadas WHERE quien = ? AND creado > ?").bind(fila.quien, ahora - 96 * HORA).all()).results.map((x) => x.art));
  const libres = r.fichas.filter((f) => !f.visto && !ya.has(f.id));
  const frescas = libres.filter((f) => f.p > ahora - 30 * HORA).sort((a, b) => b.pts - a.pts || b.p - a.p);
  const tres = [];
  for (const f of frescas) { if (tres.length < 3 && !tres.some((x) => x.por && x.por === f.por)) tres.push(f); }   // tres asuntos distintos si se puede
  for (const f of frescas.concat(libres)) { if (tres.length < 3 && !tres.includes(f)) tres.push(f); }
  return tres;
}

// Lo nuevo de las personas que sigue y que no se le avisó al momento (si eligió recibirlas en sus ciclos)
async function dePersonas(env, quien, ahora) {
  return (await env.DB.prepare(`SELECT DISTINCT a.id, s.nombre, (a.imagen IS NOT NULL AND a.imagen <> '') AS foto FROM seguidas s JOIN menciones m ON m.clave = s.clave AND m.vale = 1 JOIN articulos a ON a.id = m.art
    LEFT JOIN afinidad u ON u.art = a.id AND u.quien = s.quien
    WHERE s.quien = ? AND s.aviso = 1 AND a.publicado > ? AND m.creado > ? AND COALESCE(u.visto, 0) = 0 AND COALESCE(u.clic, 0) = 0
      AND NOT EXISTS (SELECT 1 FROM avisadas v WHERE v.quien = s.quien AND v.art = a.id)
    ORDER BY a.publicado DESC LIMIT 2`).bind(quien, ahora - 30 * HORA, ahora - 30 * HORA).all()).results;
}

// Sus corazones: de qué temas y medios son las que marcó (las 300 más recientes), para subir lo que se les parece
async function corazonesDe(env, quien) {
  const r = (await env.DB.prepare("SELECT tema, dominio FROM senales WHERE quien = ? AND tipo = 1 ORDER BY creado DESC LIMIT 300").bind(quien).all().catch(() => ({ results: [] }))).results;
  const tema = {}, medio = {};
  for (const x of r) { if (x.tema) tema[x.tema] = (tema[x.tema] || 0) + 1; if (x.dominio) medio[x.dominio] = (medio[x.dominio] || 0) + 1; }
  return { n: r.length, tema, medio };
}

// RLR · UN aviso por vuelta: la de máxima relevancia. Si salió algo de una persona que sigue, esa va; si no, la de mejor
// puntaje para él, con un empujón para lo que se parece a lo que marcó con corazón. Tocarlo abre la app con esa y las
// dos que siguen hasta arriba.
export async function mandarResumen(env, llaves, fila, armarFeed, ahora, min, marcar = true) {
  let perfil = null; try { perfil = JSON.parse(fila.perfil || "null"); } catch {}
  const [r, personas, cor, ya] = await Promise.all([
    armarFeed(env, { id: fila.quien, cuenta: true }, !!fila.gustos, perfil, { tono: "", temas: [], t0: ahora, desde: 0, n: 40, guardadas: false, porDia: true }),
    dePersonas(env, fila.quien, ahora).catch(() => []),
    corazonesDe(env, fila.quien),
    env.DB.prepare("SELECT art FROM avisadas WHERE quien = ? AND creado > ?").bind(fila.quien, ahora - 96 * HORA).all().then((x) => new Set(x.results.map((y) => y.art))),
  ]);
  const nuevas = (h) => r.fichas.filter((f) => !f.visto && !ya.has(f.id) && f.p > ahora - h * HORA);
  let libres = nuevas(30); if (!libres.length) libres = nuevas(72);   // si hoy no salió nada para él, lo mejor de estos días
  const valor = (f) => (f.pts || 0) + (cor.n ? 14 * ((cor.tema[f.tema] || 0) / cor.n) + 10 * ((cor.medio[f.d] || 0) / cor.n) : 0);
  const orden = libres.map((f) => ({ f, v: valor(f) })).sort((a, b) => b.v - a.v || b.f.p - a.f.p).map((x) => x.f);
  const p = personas[0];
  const mejor = p ? { id: p.id, persona: p.nombre, foto: p.foto } : orden[0] ? { id: orden[0].id, foto: orden[0].foto } : null;
  if (!mejor) return { enviados: 0, noticias: 0 };
  const x = await avisoDeNoticia(env, mejor.id, mejor.persona || "").catch(() => null);
  if (!x) return { enviados: 0, noticias: 0 };
  const siguen = orden.filter((f) => f.id !== mejor.id).slice(0, 2).map((f) => f.id);
  const mas = Math.max(0, orden.length - (p ? 0 : 1));
  const b = cuerpoDe(x) + (mas >= 2 ? (mas > 20 ? " · Y más de 20 para ti en tu feed." : ` · Y ${mas} más para ti en tu feed.`) : "");
  const r2 = await avisarA(env, llaves, fila.quien, { t: x.t, b, u: "/?hoy=" + [mejor.id, ...siguen].join("."), e: "resumen", i: mejor.foto ? "/foto/" + mejor.id : "" }, { vigencia: 6 * 3600 });
  if (marcar && r2.enviados) await env.DB.prepare("INSERT OR IGNORE INTO avisadas (quien, art, creado) VALUES (?, ?, ?)").bind(fila.quien, mejor.id, ahora).run();
  return { enviados: r2.enviados || 0, equipos: r2.equipos || 0, estados: r2.estados || [], noticias: 1, titulo: x.t, cuerpo: b, liga: "/?hoy=" + [mejor.id, ...siguen].join(".") };
}

// RLR · la vuelta del reloj: a quién le toca su resumen ahora, y a quién hay que salir a buscarle noticias media hora antes
export async function resumenes(env, llaves, armarFeed, prepararA, ahora = Date.now()) {
  const db = env.DB;
  const filas = (await db.prepare("SELECT a.quien, a.hora1, a.hora2, a.zona, a.dia1, a.dia2, a.on1, a.on2, p.gustos, p.perfil FROM avisos a LEFT JOIN personas p ON p.quien = a.quien WHERE a.resumen = 1 AND EXISTS (SELECT 1 FROM dispositivos d WHERE d.quien = a.quien) LIMIT 400").all()).results;
  const hechos = [];
  for (const f of filas) {
    let r; try { r = relojDe(f.zona, ahora); } catch { continue; }
    for (const n of [1, 2]) {
      if (f["on" + n] === 0) continue;                       // este lo apagó
      const hora = f["hora" + n], paso = (r.min - hora + 1440) % 1440, falta = (hora - r.min + 1440) % 1440;
      if (falta > 25 && falta <= 30 && f.gustos) { await prepararA(f).catch(() => {}); continue; }
      if (paso >= VENTANA) continue;
      const dia = r.min >= hora ? r.dia : relojDe(f.zona, ahora - 24 * HORA).dia;   // el aviso de las 23:50 que sale a las 00:00 es de ayer
      if (f["dia" + n] === dia) continue;
      await db.prepare(`UPDATE avisos SET dia${n} = ? WHERE quien = ?`).bind(dia, f.quien).run();
      hechos.push(await mandarResumen(env, llaves, f, armarFeed, ahora, hora).catch((e) => ({ error: String(e?.message || e).slice(0, 160) })));
      if (hechos.length >= 60) return hechos;
    }
  }
  return hechos;
}
