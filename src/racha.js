// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Lo que hace volver, sin trampas: la racha de días informado, el número de noticias nuevas en el ícono
// y un solo recordatorio al día, a la hora en que esa persona suele leer y solo si hay algo que valga la pena.
import { PORTADA, CORTE } from "./puntaje.js";
import { llavesDe, avisarA } from "./empuje.js";
const RECORDAR = false;   // Ricardo, 8-dic-2026: «solamente dos avisos al día»

const DIA = 864e5;
const fechaValida = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
const sumaDias = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * DIA).toISOString().slice(0, 10);
const hoyEn = (zona, t = Date.now()) => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t)); } catch { return new Date(t - 6 * 3600e3).toISOString().slice(0, 10); } };
const minutoEn = (zona, t = Date.now()) => { try { const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: zona, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(t)).split(":").map(Number); return h * 60 + m; } catch { return 0; } };

export async function rachaDe(env, quien, hoy) {
  const r = quien ? await env.DB.prepare("SELECT dias, mejor, total, dia FROM rachas WHERE quien = ?").bind(quien).first().catch(() => null) : null;
  if (!r) return { dias: 0, mejor: 0, total: 0, hoy: false };
  // Si el último día que contó fue antes de ayer, la racha ya se rompió (se muestra en cero hasta que vuelva a contar)
  const vigente = !hoy || !r.dia || r.dia >= sumaDias(hoy, -1);
  return { dias: vigente ? r.dias : 0, mejor: r.mejor, total: r.total, hoy: !!hoy && r.dia === hoy };
}

// Un día que contó: si fue el siguiente al último, la racha sube; si se saltó días, empieza de nuevo en 1
export async function marcarDia(env, quien, dia) {
  if (!quien || !fechaValida(dia)) return null;
  const ahora = Date.now(), cerca = [-1, 0, 1].map((n) => new Date(ahora + n * DIA).toISOString().slice(0, 10));
  if (!cerca.some((x) => Math.abs(Date.parse(x) - Date.parse(dia)) <= DIA)) return null;   // un día que no puede ser «hoy» en ninguna zona
  const db = env.DB, r = await db.prepare("SELECT dias, mejor, total, dia FROM rachas WHERE quien = ?").bind(quien).first();
  if (r?.dia === dia) return { dias: r.dias, mejor: r.mejor, total: r.total, hoy: true, nuevo: false };
  if (r?.dia && r.dia > dia) return { dias: r.dias, mejor: r.mejor, total: r.total, hoy: false, nuevo: false };
  const dias = r?.dia === sumaDias(dia, -1) ? r.dias + 1 : 1, mejor = Math.max(dias, r?.mejor || 0), total = (r?.total || 0) + 1;
  await db.prepare("INSERT INTO rachas (quien, dias, mejor, total, dia, cambiado) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (quien) DO UPDATE SET dias = excluded.dias, mejor = excluded.mejor, total = excluded.total, dia = excluded.dia, cambiado = excluded.cambiado")
    .bind(quien, dias, mejor, total, dia, ahora).run();
  return { dias, mejor, total, hoy: true, nuevo: true };
}

// Al entrar con su cuenta: se queda la racha más larga entre la del equipo y la de la cuenta
export function adoptarRacha(db, cuenta, equipo) {
  return [
    db.prepare(`INSERT INTO rachas (quien, dias, mejor, total, dia, aviso, cambiado) SELECT ?, dias, mejor, total, dia, aviso, cambiado FROM rachas WHERE quien = ?
      ON CONFLICT (quien) DO UPDATE SET dias = CASE WHEN excluded.dia > rachas.dia OR rachas.dia IS NULL THEN excluded.dias ELSE rachas.dias END,
        dia = MAX(COALESCE(rachas.dia, ''), COALESCE(excluded.dia, '')), mejor = MAX(rachas.mejor, excluded.mejor), total = rachas.total + excluded.total`).bind(cuenta, equipo),
    db.prepare("DELETE FROM rachas WHERE quien = ?").bind(equipo),
  ];
}

// La última vez que abrió la app, y qué cuenta usa este equipo (para el número del ícono, que se pide sin sesión)
export async function presente(env, quien, equipo) {
  if (!quien?.id) return;
  const ahora = Date.now(), db = env.DB, o = [db.prepare("INSERT INTO presencia (quien, visto) VALUES (?, ?) ON CONFLICT (quien) DO UPDATE SET visto = excluded.visto").bind(quien.id, ahora)];
  if (quien.cuenta && /^[a-z0-9-]{16,40}$/i.test(equipo || "")) o.push(db.prepare("INSERT INTO equipo_cuenta (equipo, quien, cambiado) VALUES (?, ?, ?) ON CONFLICT (equipo) DO UPDATE SET quien = excluded.quien, cambiado = excluded.cambiado").bind(equipo.toLowerCase(), quien.id, ahora));
  await db.batch(o);
}

// RLR · cuántas noticias nuevas para esta persona desde la última vez que abrió (lo que pasa su corte y no ha visto)
export async function nuevasDe(env, quienId, desde) {
  const db = env.DB;
  const propio = !!(await db.prepare("SELECT 1 FROM personas WHERE quien = ? AND gustos IS NOT NULL AND gustos <> ''").bind(quienId).first().catch(() => null));
  const t = desde || (await db.prepare("SELECT visto FROM presencia WHERE quien = ?").bind(quienId).first().catch(() => null))?.visto || Date.now() - DIA;
  const r = await db.prepare(`SELECT COUNT(*) AS n FROM (SELECT a.id FROM articulos a
      JOIN afinidad s ON s.art = a.id AND s.quien = ?
      LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ?
      WHERE a.creado > ? AND a.titulo IS NOT NULL AND a.calidad >= 3 AND COALESCE(s.fino, s.puntaje) >= ? AND COALESCE(u.visto, 0) = 0 AND COALESCE(u.voto, 0) >= 0 LIMIT 99)`)
    .bind(propio ? quienId : PORTADA, quienId, Math.max(t, Date.now() - 4 * DIA), CORTE).first().catch(() => null);
  return r?.n || 0;
}
// Para el ícono, pedido en segundo plano: el equipo dice quién es (la cuenta solo si la casa ya la vio con sesión en ese equipo)
export async function nuevasDeEquipo(env, equipo) {
  if (!/^[a-z0-9-]{16,40}$/i.test(equipo || "")) return 0;
  const m = await env.DB.prepare("SELECT quien FROM equipo_cuenta WHERE equipo = ?").bind(equipo.toLowerCase()).first().catch(() => null);
  return nuevasDe(env, m?.quien || "e:" + equipo.toLowerCase());
}

// RLR · el recordatorio de la racha: uno al día como máximo, a la hora en que suele leer (la que más se repite en sus visitas),
// solo si lleva al menos 2 días, hoy no ha leído, hay al menos 5 noticias nuevas para él, no es de noche
// y no choca con su resumen (90 minutos antes o después)
export async function recordarRachas(env, t = Date.now()) {
  if (!RECORDAR) return 0;   // los únicos avisos son los dos del resumen
  const db = env.DB, ayer = new Date(t - DIA).toISOString().slice(0, 10), haceDos = new Date(t - 2 * DIA).toISOString().slice(0, 10);
  const r = await db.prepare(`SELECT r.quien, r.dias, r.dia, r.aviso, v.zona, v.hora1, v.hora2, v.on1, v.on2, v.resumen
      FROM rachas r JOIN avisos v ON v.quien = r.quien
      WHERE r.dias >= 2 AND r.dia >= ? AND EXISTS (SELECT 1 FROM dispositivos d WHERE d.quien = r.quien) LIMIT 400`).bind(haceDos).all().catch(() => ({ results: [] }));
  if (!r.results.length) return 0;
  const horaUtc = new Date(t).getUTCHours();
  let llaves = null, n = 0;
  for (const x of r.results) {
    const hoy = hoyEn(x.zona, t), min = minutoEn(x.zona, t);
    if (x.dia === hoy || x.aviso === hoy) continue;                    // ya leyó hoy o ya se le recordó
    if (x.dia < sumaDias(hoy, -1)) continue;                            // la racha ya se rompió: no se persigue a nadie
    if (min < 8 * 60 || min >= 21 * 60 + 30) continue;                  // de noche, nunca
    if (x.resumen && [x.on1 === 0 ? null : x.hora1, x.on2 === 0 ? null : x.hora2].some((h) => h != null && Math.abs(h - min) < 90)) continue;
    // Su hora: la que más se repite en sus visitas de las últimas tres semanas (en UTC); si aún no hay, las 7 de la tarde de su zona
    const h = await db.prepare("SELECT CAST(strftime('%H', inicio / 1000, 'unixepoch') AS INTEGER) AS h, COUNT(*) AS n FROM uso_visitas WHERE quien = ? AND inicio > ? GROUP BY 1 ORDER BY 2 DESC LIMIT 1").bind(x.quien, t - 21 * DIA).first().catch(() => null);
    const suHora = h && h.n >= 3 ? h.h === horaUtc : Math.floor(min / 60) === 19;
    // Si su hora ya pasó y no vino, se intenta a las 8 de la noche como última oportunidad del día
    const ultima = Math.floor(min / 60) === 20 && !(h && h.h === horaUtc);
    if (!suHora && !ultima) continue;
    const nuevas = await nuevasDe(env, x.quien);
    if (nuevas < 5) continue;
    llaves = llaves || (await llavesDe(env));
    await db.prepare("UPDATE rachas SET aviso = ? WHERE quien = ?").bind(hoy, x.quien).run();
    await avisarA(env, llaves, x.quien, { t: `Llevas ${x.dias} días seguidos al día`, b: `Hoy hay ${nuevas >= 99 ? "más de 90" : nuevas} noticias nuevas para ti. Con una que leas, tu racha sigue.`, u: "/?racha=1", e: "racha" }).catch(() => {});
    n++;
  }
  return n;
}
