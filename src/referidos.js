// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Los códigos de invitación: cada cuenta tiene el suyo, sale de su correo y nunca cambia (se guarda la primera vez).
// Quien llega con una liga /r/CÓDIGO queda anotado como invitado de esa persona: la primera liga es la que cuenta.

const ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";   // sin 0/O ni 1/I/L: se dicta sin confundirse
export const LIGA = "https://noticias.capitaltorreon.com/r/";
export const codigoValido = (c) => typeof c === "string" && /^[A-Z0-9]{5,12}$/.test(c);
const MEDIA_HORA = 30 * 60_000;
import { llavesDe, avisarA } from "./empuje.js";
const AVISAR_PADRINO = false;   // se ve al abrir la app («Entraron N personas con tu liga»), ya no como notificación

// RLR · invitar desbloquea: cada persona que entra con su liga le suma 2 medios propios y 3 personas por seguir (hasta +30 y +45).
// Los dos ganan: quien llega con la liga de alguien empieza con lo mismo que vale una invitación
export const POR_INVITADO = { medios: 2, seguidas: 3 }, TOPE_EXTRA = { medios: 30, seguidas: 45 };
export async function extrasDe(env, quien) {
  if (!quien) return { medios: 0, seguidas: 0, llegaron: 0, invitado: false };
  const r = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM referidos WHERE padrino = ?1) AS n, (SELECT COUNT(*) FROM referidos WHERE quien = ?1) AS yo").bind(quien).first().catch(() => null), n = r?.n || 0, v = n + (r?.yo ? 1 : 0);
  return { medios: Math.min(TOPE_EXTRA.medios, v * POR_INVITADO.medios), seguidas: Math.min(TOPE_EXTRA.seguidas, v * POR_INVITADO.seguidas), llegaron: n, invitado: !!r?.yo };
}

// RLR · los niveles: un reconocimiento por la gente que llegó con tu liga (los nombres son de una redacción)
export const NIVELES = [[1, "Mensajero"], [3, "Corresponsal"], [7, "Editor"], [15, "Jefe de redacción"], [30, "Director"], [100, "Leyenda"]];
export function nivelDe(n) {
  let i = -1; while (i + 1 < NIVELES.length && n >= NIVELES[i + 1][0]) i++;
  const s = NIVELES[i + 1] || null, desde = i >= 0 ? NIVELES[i][0] : 0;
  return { n: i + 1, nombre: i >= 0 ? NIVELES[i][1] : "", sigue: s ? { nombre: s[1], en: s[0], faltan: s[0] - n, avance: Math.round((100 * (n - desde)) / (s[0] - desde)) } : null };
}
// Su nombre en el reconocimiento público: el primer nombre y la inicial del apellido («Ricardo L.»), y solo si lo prende
const nombreCorto = (n) => { const p = String(n || "").replace(/[^\p{L}\s'-]/gu, "").trim().split(/\s+/).filter(Boolean); return p.length ? (p[0].slice(0, 20) + (p[1] ? " " + p[1][0].toUpperCase() + "." : "")) : ""; };
export async function ponerPublico(env, quien, si) {
  const c = await codigoDe(env, quien); if (!c) return null;
  await env.DB.prepare("UPDATE codigos SET publico = ?, nombre = ? WHERE quien = ?").bind(si ? 1 : 0, si ? nombreCorto(quien.nombre) || null : null, quien.id).run();
  return invitacionDe(env, quien);
}
// Para /gracias: quiénes han traído más lectores. No cuentan los robots ni las cuentas de la casa; primero pesan los que ya tienen cuenta
export async function muro(env) {
  const db = env.DB, SIN = "NOT EXISTS (SELECT 1 FROM uso_visitas v WHERE v.quien = r.quien AND v.ajena = 1) AND NOT EXISTS (SELECT 1 FROM uso_visitas w WHERE w.quien = r.padrino AND w.ajena = 2)";
  const [l, t] = await Promise.all([
    db.prepare(`SELECT c.publico, c.nombre, COUNT(*) AS llegaron, COUNT(r.cuenta) AS cuentas, MIN(r.llego) AS desde FROM referidos r JOIN codigos c ON c.quien = r.padrino WHERE ${SIN} GROUP BY r.padrino ORDER BY cuentas DESC, llegaron DESC, desde LIMIT 50`).all().then((x) => x.results).catch(() => []),
    db.prepare(`SELECT COUNT(*) AS n, COUNT(DISTINCT r.padrino) AS p FROM referidos r WHERE ${SIN}`).first().catch(() => null)]);
  return { total: t?.n || 0, invitan: t?.p || 0, lista: l.map((x) => ({ nombre: x.publico && x.nombre ? x.nombre : "", llegaron: x.llegaron, cuentas: x.cuentas, nivel: nivelDe(x.llegaron).nombre })) };
}

// El aviso a quien invitó: en cuanto alguien entra con su liga (y otra vez cuando esa persona entra con su cuenta)
async function avisarPadrino(env, padrino, titulo) {
  const x = await extrasDe(env, padrino);
  const premio = x.llegaron * POR_INVITADO.medios <= TOPE_EXTRA.medios ? ` Ya puedes agregar ${POR_INVITADO.medios} medios y seguir a ${POR_INVITADO.seguidas} personas más.` : "";
  const b = (x.llegaron === 1 ? "Es la primera persona que llega por ti." : `Ya van ${x.llegaron} personas que llegaron por ti.`) + premio;
  if (AVISAR_PADRINO) await avisarA(env, await llavesDe(env), padrino, { t: titulo, b, u: "/?ajustes=invitar", e: "invitar" }).catch(() => {});
}

// El código: las primeras letras del correo (antes de la @) y una cola que sale de la huella del correo completo
async function partes(correo) {
  const limpio = String(correo || "").trim().toLowerCase();
  const letras = limpio.split("@")[0].normalize("NFD").replace(/[^a-z]/g, "").toUpperCase();
  const pre = (letras.length >= 3 ? letras : "CT" + letras).slice(0, 5);
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("noticias-ct:" + limpio)));
  return { pre, cola: [...h].map((b) => ALFABETO[b % ALFABETO.length]).join("") };
}

// El de esta cuenta (lo crea la primera vez). Si dos correos dieran el mismo, al segundo se le alarga la cola.
export async function codigoDe(env, quien) {
  if (!quien?.cuenta || !quien.correo) return null;
  const db = env.DB, ya = await db.prepare("SELECT codigo, creado, publico FROM codigos WHERE quien = ?").bind(quien.id).first();
  if (ya) return ya;
  const { pre, cola } = await partes(quien.correo);
  for (let k = 3; k <= 7; k++) {
    await db.prepare("INSERT OR IGNORE INTO codigos (codigo, quien, creado) VALUES (?, ?, ?)").bind(pre + cola.slice(0, k), quien.id, Date.now()).run();
    const r = await db.prepare("SELECT codigo, creado, publico FROM codigos WHERE quien = ?").bind(quien.id).first();
    if (r) return r;
  }
  return null;
}

// ¿Esta cuenta ya andaba por aquí antes de la liga? Entonces no cuenta como invitada.
async function cuentaVieja(db, cuenta, antes) {
  const r = await db.prepare("SELECT (SELECT 1 FROM codigos WHERE quien = ?1 AND creado < ?2) AS c, (SELECT 1 FROM uso_visitas WHERE quien = ?1 AND inicio < ?2 LIMIT 1) AS v").bind(cuenta, antes).first().catch(() => null);
  return !!(r?.c || r?.v);
}

// Anota que este equipo o cuenta llegó con el código de alguien (solo la primera vez, y nunca con el propio)
export async function anotarLlegada(env, quien, codigo) {
  codigo = String(codigo || "").toUpperCase();
  if (!quien?.id || !codigoValido(codigo)) return null;
  const db = env.DB, p = await db.prepare("SELECT quien FROM codigos WHERE codigo = ?").bind(codigo).first();
  if (!p || p.quien === quien.id) return null;
  const ahora = Date.now();
  if (quien.cuenta && (await cuentaVieja(db, quien.id, ahora - MEDIA_HORA))) return null;
  const r = await db.prepare("INSERT OR IGNORE INTO referidos (quien, codigo, padrino, llego, cuenta) VALUES (?, ?, ?, ?, ?)").bind(quien.id, codigo, p.quien, ahora, quien.cuenta ? ahora : null).run();
  if (r.meta.changes === 1) await avisarPadrino(env, p.quien, quien.cuenta && quien.nombre ? `${primerNombre(quien.nombre)} entró con tu liga` : "Alguien entró con tu liga");
  return p.quien;
}

// Al entrar con su cuenta, la invitación del equipo pasa a la cuenta, salvo que la cuenta ya existiera antes de la liga
const primerNombre = (n) => String(n || "").trim().split(/\s+/)[0] || "";
export async function adoptarReferido(env, cuenta, equipo, nombre) {
  const db = env.DB, r = await db.prepare("SELECT * FROM referidos WHERE quien = ?").bind(equipo).first();
  if (!r) return;
  const ya = await db.prepare("SELECT 1 FROM referidos WHERE quien = ?").bind(cuenta).first();
  if (!ya && r.padrino !== cuenta && !(await cuentaVieja(db, cuenta, r.llego - 60_000))) {
    await db.prepare("INSERT OR IGNORE INTO referidos (quien, codigo, padrino, llego, cuenta, visto) VALUES (?, ?, ?, ?, ?, ?)").bind(cuenta, r.codigo, r.padrino, r.llego, Date.now(), r.visto ?? null).run();
    if (nombre) if (AVISAR_PADRINO) await avisarA(env, await llavesDe(env), r.padrino, { t: `${primerNombre(nombre)} ya tiene cuenta`, b: "Entró con tu liga y ya es parte de Noticias.", u: "/?ajustes=invitar", e: "invitar" }).catch(() => {});
  }
  await db.prepare("DELETE FROM referidos WHERE quien = ?").bind(equipo).run();
}

// Lo que ve cada quien en «Invitar»: su código, su liga, cuántos llegaron con ella y quién lo invitó a él
export async function invitacionDe(env, quien) {
  const db = env.DB;
  const [c, n, de] = await Promise.all([
    codigoDe(env, quien).catch(() => null),
    db.prepare("SELECT COUNT(*) AS llegaron, COUNT(cuenta) AS cuentas, SUM(visto IS NULL) AS nuevos FROM referidos WHERE padrino = ?").bind(quien.id).first().catch(() => null),
    db.prepare("SELECT r.padrino, (SELECT nombre FROM uso_visitas WHERE quien = r.padrino AND nombre IS NOT NULL ORDER BY inicio DESC LIMIT 1) AS nombre FROM referidos r WHERE r.quien = ?").bind(quien.id).first().catch(() => null),
  ]);
  const nombre = String(de?.nombre || "").trim().split(/\s+/)[0] || "";
  const x = await extrasDe(env, quien.id);
  return { codigo: c?.codigo || "", liga: c ? LIGA + c.codigo : "", llegaron: n?.llegaron || 0, cuentas: n?.cuentas || 0, nuevos: n?.nuevos || 0, invitado: !!de, invitadoPor: nombre,
    extra: { medios: x.medios, seguidas: x.seguidas }, porInvitado: POR_INVITADO, topeExtra: TOPE_EXTRA, nivel: nivelDe(n?.llegaron || 0), niveles: NIVELES, publico: !!c?.publico };
}
// Ya los vio en la app: no se le vuelven a contar como nuevos
export const invitacionesVistas = (env, quien) => env.DB.prepare("UPDATE referidos SET visto = ? WHERE padrino = ? AND visto IS NULL").bind(Date.now(), quien).run();

// Para el tablero: quién trajo a quién (de lo más reciente a lo más viejo) y quién ha traído más
export async function referidosTablero(env) {
  const r = await env.DB.prepare(`SELECT r.codigo, r.padrino, r.quien, r.llego, r.cuenta,
      (SELECT MAX(nombre) FROM uso_visitas WHERE quien = r.padrino) AS p_nombre, (SELECT MAX(correo) FROM uso_visitas WHERE quien = r.padrino) AS p_correo,
      (SELECT MAX(nombre) FROM uso_visitas WHERE quien = r.quien) AS nombre, (SELECT MAX(correo) FROM uso_visitas WHERE quien = r.quien) AS correo,
      (SELECT COUNT(*) FROM uso_visitas WHERE quien = r.quien) AS visitas, (SELECT MAX(ultimo) FROM uso_visitas WHERE quien = r.quien) AS ultimo
    FROM referidos r ORDER BY r.llego DESC LIMIT 300`).all().catch(() => ({ results: [] }));
  const lista = r.results, por = new Map();
  for (const x of lista) {
    const p = por.get(x.padrino) || { codigo: x.codigo, nombre: x.p_nombre, correo: x.p_correo, llegaron: 0, cuentas: 0, activos: 0 };
    p.llegaron++; if (x.cuenta) p.cuentas++; if (x.visitas > 1) p.activos++;
    por.set(x.padrino, p);
  }
  const codigos = await env.DB.prepare("SELECT COUNT(*) AS n FROM codigos").first().catch(() => null);
  return { codigos: codigos?.n || 0, total: lista.length, padrinos: [...por.values()].sort((a, b) => b.llegaron - a.llegaron).slice(0, 30), lista: lista.slice(0, 120) };
}
