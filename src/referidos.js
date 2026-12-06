// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Los códigos de invitación: cada cuenta tiene el suyo, sale de su correo y nunca cambia (se guarda la primera vez).
// Quien llega con una liga /r/CÓDIGO queda anotado como invitado de esa persona: la primera liga es la que cuenta.

const ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";   // sin 0/O ni 1/I/L: se dicta sin confundirse
export const LIGA = "https://noticias.capitaltorreon.com/r/";
export const codigoValido = (c) => typeof c === "string" && /^[A-Z0-9]{5,12}$/.test(c);
const MEDIA_HORA = 30 * 60_000;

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
  const db = env.DB, ya = await db.prepare("SELECT codigo, creado FROM codigos WHERE quien = ?").bind(quien.id).first();
  if (ya) return ya;
  const { pre, cola } = await partes(quien.correo);
  for (let k = 3; k <= 7; k++) {
    await db.prepare("INSERT OR IGNORE INTO codigos (codigo, quien, creado) VALUES (?, ?, ?)").bind(pre + cola.slice(0, k), quien.id, Date.now()).run();
    const r = await db.prepare("SELECT codigo, creado FROM codigos WHERE quien = ?").bind(quien.id).first();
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
  await db.prepare("INSERT OR IGNORE INTO referidos (quien, codigo, padrino, llego, cuenta) VALUES (?, ?, ?, ?, ?)").bind(quien.id, codigo, p.quien, ahora, quien.cuenta ? ahora : null).run();
  return p.quien;
}

// Al entrar con su cuenta, la invitación del equipo pasa a la cuenta, salvo que la cuenta ya existiera antes de la liga
export async function adoptarReferido(env, cuenta, equipo) {
  const db = env.DB, r = await db.prepare("SELECT * FROM referidos WHERE quien = ?").bind(equipo).first();
  if (!r) return;
  const ya = await db.prepare("SELECT 1 FROM referidos WHERE quien = ?").bind(cuenta).first();
  if (!ya && r.padrino !== cuenta && !(await cuentaVieja(db, cuenta, r.llego - 60_000)))
    await db.prepare("INSERT OR IGNORE INTO referidos (quien, codigo, padrino, llego, cuenta) VALUES (?, ?, ?, ?, ?)").bind(cuenta, r.codigo, r.padrino, r.llego, Date.now()).run();
  await db.prepare("DELETE FROM referidos WHERE quien = ?").bind(equipo).run();
}

// Lo que ve cada quien en «Invitar»: su código, su liga, cuántos llegaron con ella y quién lo invitó a él
export async function invitacionDe(env, quien) {
  const db = env.DB;
  const [c, n, de] = await Promise.all([
    codigoDe(env, quien).catch(() => null),
    db.prepare("SELECT COUNT(*) AS llegaron, COUNT(cuenta) AS cuentas FROM referidos WHERE padrino = ?").bind(quien.id).first().catch(() => null),
    db.prepare("SELECT r.padrino, (SELECT nombre FROM uso_visitas WHERE quien = r.padrino AND nombre IS NOT NULL ORDER BY inicio DESC LIMIT 1) AS nombre FROM referidos r WHERE r.quien = ?").bind(quien.id).first().catch(() => null),
  ]);
  const nombre = String(de?.nombre || "").trim().split(/\s+/)[0] || "";
  return { codigo: c?.codigo || "", liga: c ? LIGA + c.codigo : "", llegaron: n?.llegaron || 0, cuentas: n?.cuentas || 0, invitado: !!de, invitadoPor: nombre };
}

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
