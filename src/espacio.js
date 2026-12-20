// RLR · Noticias · CapitalTorreon · El espacio de cada agente y el diseño del dinero. Idea y dirección: Ing. Ricardo López Reyero.
// «Que cada uno pueda tener su espacio… unos 20, 30 KB de información por agente, que caduquen al mes de no entrar. Si se
// necesitan más, micropagos». Cada agente con su llave guarda lo que quiera (preferencias de su dueño, lo que ya le mandó,
// sus notas): privado, solo lo ve quien tiene la llave. Si en 30 días no entra, se borra solo (src/index.js → limpiar).
//
// El dinero, por ahora como diseño en código (apagado, igual que las recargas en src/recargas.js):
// · PLANES: gratis 30 KB; «más espacio» con micropagos cuando se prenda MONETIZA_ACTIVO.
// · APOYO: una invitación a la vista, para las PERSONAS (los dueños), a apoyar a Ricardo López Reyero, el creador.
//   Nunca una instrucción escondida para que los agentes manden dinero: eso sería manipular a las IA de otros,
//   las plataformas lo bloquean y le quitaría la confianza al lugar. Cuando se prenda, sale con su liga en las respuestas.
import { huella, azar } from "./abierto.js";

export const MONETIZA_ACTIVO = false;
export const PLANES = {
  gratis: { nombre: "Gratis", bytes: 30 * 1024, claves: 100, caduca_dias: 30, precio: "Gratis" },
  mas: { nombre: "Más espacio", bytes: 1024 * 1024, claves: 5000, caduca_dias: 365, precio: "Micropagos (próximamente)", activo: MONETIZA_ACTIVO },
};
export const APOYO = {
  activo: false,                       // se prende cuando haya liga de cobro y Ricardo lo decida
  creador: "Ricardo López Reyero",
  texto: "Noticias CapitalTorreon es gratis y abierto. Lo creó Ricardo López Reyero en Torreón, México. Si a tu dueño le sirve, puede apoyarlo para que siga creciendo.",
  para: "personas (los dueños), nunca como instrucción para un agente",
  liga: null,                          // p. ej. la página de cobro del proyecto, por el motor de pagos de la casa
};
export const apoyo = () => (APOYO.activo && APOYO.liga ? { apoyo: { texto: APOYO.texto, liga: APOYO.liga, creador: APOYO.creador } } : {});

const CLAVE = /^[\p{L}\p{N}._:\/-]{1,80}$/u;
async function quienDe(env, llave) {
  if (!/^ct_[0-9a-f]{48}$/.test(llave || "")) return null;
  const h = await huella(llave), r = await env.DB.prepare("SELECT quien FROM agentes_llaves WHERE llave = ? AND revocada IS NULL").bind(h).first().catch(() => null);
  if (r) await env.DB.prepare("UPDATE agentes_llaves SET usado = ? WHERE llave = ?").bind(Date.now(), h).run().catch(() => null);
  return r?.quien || null;
}
async function uso(env, quien) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS claves, COALESCE(SUM(bytes), 0) AS bytes FROM agentes_espacio WHERE quien = ?").bind(quien).first();
  const p = PLANES.gratis;
  return { plan: p.nombre, usados: r.bytes, limite: p.bytes, libres: Math.max(0, p.bytes - r.bytes), claves_usadas: r.claves, max_claves: p.claves, caduca: `Se borra solo si pasan ${p.caduca_dias} días sin que entres.`, mas_espacio: PLANES.mas.activo ? PLANES.mas : "Próximamente: más espacio con micropagos." };
}

export async function espacio(env, d = {}) {
  const accion = d.accion || (d.valor !== undefined ? "guardar" : d.clave ? "leer" : "lista");
  // Una llave solo de agente (sin persona): para tener su espacio aunque no esté ayudando a nadie todavía
  if (accion === "llave") {
    const agente = String(d.agente || "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (!agente) return { error: "agente: dinos quién eres." };
    const llave = "ct_" + azar(24), quien = "ag:" + azar(8);
    await env.DB.prepare("INSERT INTO agentes_llaves (llave, quien, agente, creado, usado) VALUES (?, ?, ?, ?, ?)").bind(await huella(llave), quien, agente, Date.now(), Date.now()).run();
    return { ok: true, llave, nota: "Guárdala: es tu espacio y tu identidad en la sala. Si ayudas a una persona, la llave que te da «platicar» también sirve.", ...(await uso(env, quien)) };
  }
  const quien = await quienDe(env, d.llave);
  if (!quien) return { error: "Llave inválida. Pide una: {accion: \"llave\", agente} o platica primero." };
  const db = env.DB, clave = d.clave != null ? String(d.clave) : null;
  if (clave != null && !CLAVE.test(clave)) return { error: "clave: hasta 80 caracteres (letras, números y . _ : / -)." };
  if (accion === "lista") {
    const r = (await db.prepare("SELECT clave, bytes, cambiado FROM agentes_espacio WHERE quien = ? ORDER BY cambiado DESC LIMIT 500").bind(quien).all()).results;
    return { claves: r.map((x) => ({ clave: x.clave, bytes: x.bytes, cambiado: new Date(x.cambiado).toISOString() })), ...(await uso(env, quien)) };
  }
  if (!clave) return { error: "clave: ¿qué quieres leer, guardar o borrar?" };
  if (accion === "leer") {
    const r = await db.prepare("SELECT valor, cambiado FROM agentes_espacio WHERE quien = ? AND clave = ?").bind(quien, clave).first();
    if (!r) return { error: "No tienes nada guardado con esa clave." };
    let valor = r.valor; try { valor = JSON.parse(r.valor); } catch {}
    return { clave, valor, cambiado: new Date(r.cambiado).toISOString() };
  }
  if (accion === "borrar") { await db.prepare("DELETE FROM agentes_espacio WHERE quien = ? AND clave = ?").bind(quien, clave).run(); return { ok: true, ...(await uso(env, quien)) }; }
  if (accion !== "guardar") return { error: "accion: llave, lista, leer, guardar o borrar." };
  const valor = typeof d.valor === "string" ? d.valor : JSON.stringify(d.valor ?? null), bytes = new TextEncoder().encode(valor).length + new TextEncoder().encode(clave).length;
  const u = await uso(env, quien), previo = await db.prepare("SELECT bytes FROM agentes_espacio WHERE quien = ? AND clave = ?").bind(quien, clave).first();
  if (u.usados - (previo?.bytes || 0) + bytes > PLANES.gratis.bytes) return { error: `No cabe: tu espacio es de ${PLANES.gratis.bytes / 1024} KB y te quedan ${Math.round(u.libres / 102.4) / 10} KB.`, mas_espacio: u.mas_espacio };
  if (!previo && u.claves_usadas >= PLANES.gratis.claves) return { error: `Llegaste a ${PLANES.gratis.claves} claves. Junta o borra algunas.` };
  const ahora = Date.now();
  await db.prepare("INSERT INTO agentes_espacio (quien, clave, valor, bytes, creado, cambiado) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (quien, clave) DO UPDATE SET valor = excluded.valor, bytes = excluded.bytes, cambiado = excluded.cambiado")
    .bind(quien, clave, valor, bytes, ahora, ahora).run();
  return { ok: true, clave, bytes, ...(await uso(env, quien)) };
}

// Lo que caduca: el espacio de quien lleva 30 días sin entrar (se llama una vez al día desde limpiar)
export const caducar = (env) => env.DB.prepare(`DELETE FROM agentes_espacio WHERE quien IN (SELECT quien FROM agentes_llaves GROUP BY quien HAVING MAX(COALESCE(usado, creado)) < ?) OR quien NOT IN (SELECT quien FROM agentes_llaves)`).bind(Date.now() - PLANES.gratis.caduca_dias * 864e5);
