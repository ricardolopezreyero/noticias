// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Las recargas: las primeras 33 son gratis; después, un solo precio: 33 recargas por $99 MXN.
// Se compran en juegos de 1, 2, 3, 4, 5 o 10 y se suman al saldo apenas se confirma el pago (una sola vez por compra).
// El pago va por Cobro SuperLeads (Orkesta Pay, el motor de pagos de la casa): aquí nunca se toca una tarjeta.

export const GRATIS = 33, POR_JUEGO = 33, PRECIO = 99, JUEGOS = [1, 2, 3, 4, 5, 10];
// RLR · por ahora el cobro está apagado: las recargas son libres (se siguen contando) y la compra dice «Próximamente».
// Para encenderlo, basta con poner true: el saldo, la compra y Cobro ya están listos.
export const COBRO_ACTIVO = false;
const RETORNO = "https://noticias.capitaltorreon.com/";

export async function saldoDe(env, quien) {
  const r = quien ? await env.DB.prepare("SELECT usadas, compradas FROM saldos WHERE quien = ?").bind(quien).first().catch(() => null) : null;
  const usadas = r?.usadas || 0, compradas = r?.compradas || 0;
  return { quedan: Math.max(0, GRATIS + compradas - usadas), usadas, compradas, gratis: GRATIS, porJuego: POR_JUEGO, precio: PRECIO, juegos: JUEGOS, libre: !COBRO_ACTIVO };
}

// Gasta una recarga solo si alcanza (el UPDATE es el candado: dos toques a la vez no gastan dos)
export async function gastarRecarga(env, quien) {
  const ahora = Date.now();
  await env.DB.prepare("INSERT OR IGNORE INTO saldos (quien, usadas, compradas, cambiado) VALUES (?, 0, 0, ?)").bind(quien, ahora).run();
  // Con el cobro apagado se cuenta igual (es dato), pero sin tope
  if (!COBRO_ACTIVO) { await env.DB.prepare("UPDATE saldos SET usadas = usadas + 1, cambiado = ? WHERE quien = ?").bind(ahora, quien).run(); return true; }
  const r = await env.DB.prepare(`UPDATE saldos SET usadas = usadas + 1, cambiado = ? WHERE quien = ? AND usadas < ${GRATIS} + compradas`).bind(ahora, quien).run();
  return r.meta.changes === 1;
}
export const devolverRecarga = (env, quien) => env.DB.prepare("UPDATE saldos SET usadas = MAX(0, usadas - 1), cambiado = ? WHERE quien = ?").bind(Date.now(), quien).run();

const idNuevo = () => [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(16).padStart(2, "0")).join("");

// RLR · abre la compra y su liga de pago. Para comprar hay que entrar con su cuenta: así sus recargas la siguen a todos sus equipos.
export async function comprar(env, quien, juegos) {
  if (!COBRO_ACTIVO) return { ok: false, proximamente: true, error: "La compra de recargas llega muy pronto. Por ahora, recarga cuanto quieras." };
  const n = Number(juegos);
  if (!JUEGOS.includes(n)) return { ok: false, error: "Elige 1, 2, 3, 4, 5 o 10 juegos de 33 recargas." };
  if (!quien.cuenta || !quien.correo) return { ok: false, entrar: true, error: "Entra con tu cuenta para comprar." };
  const id = idNuevo(), recargas = n * POR_JUEGO, monto = n * PRECIO, ahora = Date.now();
  await env.DB.prepare("INSERT INTO compras (id, quien, correo, paquetes, recargas, monto, creado) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, quien.id, quien.correo, n, recargas, monto, ahora).run();
  // En local no hay Cobro: la compra de prueba se paga sola al volver
  if (!env.COBRO || env.LOCAL === "1") {
    if (env.LOCAL !== "1") return { ok: false, error: "El pago no está disponible por ahora. Intenta más tarde." };
    await env.DB.prepare("UPDATE compras SET cobro = 'prueba', liga = ? WHERE id = ?").bind("/?compra=" + id + "&estado=pagado", id).run();
    return { ok: true, id, url: "/?compra=" + id + "&estado=pagado", recargas, monto };
  }
  const r = await env.COBRO.crearLiga({
    concepto: `${recargas} recargas · Noticias CapitalTorreon`,
    descripcion: `${n === 1 ? "Un juego" : n + " juegos"} de ${POR_JUEGO} recargas a $${PRECIO} MXN cada uno.`,
    monto, moneda: "mxn", origen: "pagina", producto: "noticias-recargas", referencia: "noticias:" + id,
    retorno: RETORNO + "?compra=" + id, cliente: { correo: quien.correo, nombre: quien.nombre || undefined },
  }).catch((e) => ({ ok: false, errores: [String(e?.message || e)] }));
  if (!r?.ok) {
    await env.DB.prepare("UPDATE compras SET estado = 'fallida' WHERE id = ?").bind(id).run();
    console.warn("compra", (r?.errores || []).join(" · "));
    return { ok: false, error: "No se pudo abrir el pago. Intenta otra vez en un momento." };
  }
  await env.DB.prepare("UPDATE compras SET cobro = ?, liga = ? WHERE id = ?").bind(r.id, r.liga, id).run();
  return { ok: true, id, url: r.liga + "/pagar", recargas, monto };
}

// RLR · ¿ya se pagó? Se le pregunta a Cobro (nunca se le cree a un aviso) y se suma una sola vez
export async function confirmarCompra(env, id) {
  const c = await env.DB.prepare("SELECT * FROM compras WHERE id = ?").bind(String(id || "")).first();
  if (!c) return null;
  if (c.estado !== "pendiente") return c;
  let pagada = false;
  if (c.cobro === "prueba") pagada = env.LOCAL === "1";
  else if (c.cobro && env.COBRO) { const e = await env.COBRO.estado("noticias:" + c.id).catch(() => null); pagada = e?.estado === "pagado"; if (e?.estado === "cancelado") await env.DB.prepare("UPDATE compras SET estado = 'cancelada' WHERE id = ? AND estado = 'pendiente'").bind(c.id).run(); }
  if (!pagada) return c;
  const ahora = Date.now();
  const r = await env.DB.prepare("UPDATE compras SET estado = 'pagada', pagada_en = ? WHERE id = ? AND estado = 'pendiente'").bind(ahora, c.id).run();
  if (r.meta.changes === 1) await env.DB.prepare("INSERT INTO saldos (quien, usadas, compradas, cambiado) VALUES (?, 0, ?, ?) ON CONFLICT (quien) DO UPDATE SET compradas = compradas + excluded.compradas, cambiado = excluded.cambiado").bind(c.quien, c.recargas, ahora).run();
  return { ...c, estado: "pagada", pagada_en: ahora, recienSumada: r.meta.changes === 1 };
}

// Si el aviso de Cobro se pierde, el reloj de la casa revisa las compras abiertas de los últimos tres días
export async function conciliar(env) {
  const r = await env.DB.prepare("SELECT id FROM compras WHERE estado = 'pendiente' AND cobro IS NOT NULL AND creado > ? ORDER BY creado DESC LIMIT 25").bind(Date.now() - 3 * 864e5).all().catch(() => ({ results: [] }));
  for (const x of r.results) await confirmarCompra(env, x.id).catch(() => {});
}

// Al entrar con su cuenta, lo usado y lo comprado en este equipo se va con ella (las 33 gratis son una sola vez)
export function adoptarSaldo(db, cuenta, equipo) {
  return [
    db.prepare("INSERT INTO saldos (quien, usadas, compradas, cambiado) SELECT ?, usadas, compradas, ? FROM saldos WHERE quien = ? ON CONFLICT (quien) DO UPDATE SET usadas = usadas + excluded.usadas, compradas = compradas + excluded.compradas, cambiado = excluded.cambiado").bind(cuenta, Date.now(), equipo),
    db.prepare("DELETE FROM saldos WHERE quien = ?").bind(equipo),
    db.prepare("UPDATE compras SET quien = ? WHERE quien = ?").bind(cuenta, equipo),
  ];
}
