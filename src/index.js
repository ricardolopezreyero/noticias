// RLR · Ricardo López Reyero · Noticias CapitalTorreon · noticias.capitaltorreon.com
// La puerta: entrega el feed de cada persona, recibe sus gustos y manda a su buscador por noticias.
import { verificarPase } from "./verificar.js";
import { Buscador, importanteDe, UMBRAL, PORTADA } from "./buscador.js";
import { TEMAS } from "./fuentes.js";
import { perfilDe, GUSTOS_DE_CASA, PERFIL_DE_CASA } from "./ia.js";

export { Buscador };

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const DIA = 864e5, HORA = 36e5;
const BUSQUEDAS_AL_DIA = { cuenta: 40, equipo: 8 };

const json = (datos, estado = 200) => new Response(JSON.stringify(datos), { status: estado, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const marcas = (n) => Array(n).fill("?").join(",");
const esId = (x) => typeof x === "string" && /^[0-9a-f]{18}$/.test(x);

// RLR · quién pide: su cuenta de la casa si entró, o este equipo si no
async function quienEs(req, env, url) {
  const aut = req.headers.get("authorization") || "";
  if (aut.startsWith("Bearer ")) {
    const pase = aut.slice(7);
    if (env.LOCAL === "1" && pase.startsWith("prueba:")) return { id: "g:" + pase.slice(7, 40), cuenta: true };
    const c = await verificarPase(pase, url.hostname).catch(() => null);
    if (c?.sub) return { id: "g:" + c.sub, cuenta: true };
  }
  const equipo = req.headers.get("x-equipo") || "";
  if (/^[a-z0-9-]{16,40}$/i.test(equipo)) return { id: "e:" + equipo.toLowerCase(), cuenta: false };
  return { id: "", cuenta: false };
}

const personaDe = (env, id) => (id ? env.DB.prepare("SELECT gustos, perfil FROM personas WHERE quien = ?").bind(id).first() : null);
const buscadorDe = (env, id) => env.BUSCADOR.get(env.BUSCADOR.idFromName(id));
function perfilGuardado(p) { try { const o = JSON.parse(p?.perfil || "null"); return o && (o.temas?.length || o.consultas?.length) ? o : null; } catch { return null; } }

// RLR · el feed: lo que mejor le queda a la persona, fresco, variado y con lo ya visto hasta abajo
// RLR · dos titulares cuentan lo mismo si comparten sus palabras de peso
const HUECAS = new Set("para como esta este estos estas desde hasta entre sobre tras ante pero porque cuando donde quien cual cuyo tiene tienen sera seran podria podrian puede pueden hace hacen hizo logra logran lanza lanzan anuncia anuncian presenta presentan nuevo nueva nuevos nuevas primer primera gran mayor menor mejor mundo empresa empresas millones dolares años tecnologia segun tambien solo cada todo toda todos todas otro otra otros otras ahora antes despues durante contra hacia unos unas ellos ellas".split(" "));
function clavesDe(t) {
  const s = new Set();
  for (const p of String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/)) if ((p.length >= 4 || /^\d{2,}$/.test(p)) && !HUECAS.has(p)) s.add(p);
  return s;
}
function parecidas(a, b) {
  if (!a || !b || a.size < 3 || b.size < 3) return false;
  let n = 0; for (const p of a) if (b.has(p)) n++;
  return n >= 3 && n / Math.min(a.size, b.size) >= 0.4;
}

async function armarFeed(env, quien, propio, o) {
  const db = env.DB;
  const cond = ["a.titulo IS NOT NULL", "a.calidad >= 3", "COALESCE(u.voto, 0) >= 0"], args = [quien.id || "nadie"];
  if (o.guardadas) cond.push("u.voto = 1");
  else { cond.push("a.publicado > ?", "(u.puntaje IS NOT NULL OR p.puntaje IS NOT NULL)"); args.push(o.t0 - 4 * DIA); }
  if (o.tono) { cond.push("a.tono = ?"); args.push(o.tono); }
  if (o.temas.length) { cond.push(`a.tema IN (${marcas(o.temas.length)})`); args.push(...o.temas); }
  const peso = propio ? 0.55 : 1;
  const r = await db.prepare(`SELECT a.id, a.titulo, a.tema, a.publicado, a.dominio, a.calidad, a.tono, (a.imagen IS NOT NULL AND a.imagen <> '') AS foto,
      u.puntaje AS pu, p.puntaje AS pp, COALESCE(u.visto, 0) AS visto, COALESCE(u.voto, 0) AS voto
    FROM articulos a
    LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ?
    LEFT JOIN afinidad p ON p.art = a.id AND p.quien = '${PORTADA}'
    WHERE ${cond.join(" AND ")}
    ORDER BY COALESCE(u.puntaje, p.puntaje * ${peso}, 0) DESC, a.publicado DESC LIMIT 700`).bind(...args).all();

  const corte = o.guardadas ? 0 : o.tono === "mala" ? 0 : UMBRAL - 8;
  const lista = [];
  for (const x of r.results) {
    let base = x.pu ?? (x.pp ?? 0) * peso;
    if (o.tono === "mala") base = 30 + x.calidad * 5 + base * 0.3;
    if (base < corte) continue;
    const horas = Math.max(0, (o.t0 - x.publicado) / HORA);
    let s = base * (0.4 + 0.6 * Math.exp(-horas / 28)) + (x.foto ? 6 : -9) + x.calidad * 1.2;
    if (!o.tono) s *= x.tono === "buena" ? 1 : x.tono === "mala" ? 0.72 : 0.9;
    if (o.guardadas) s = x.publicado / DIA;
    else if (x.visto || x.voto > 0) s *= 0.35;
    lista.push({ id: x.id, s, d: x.dominio, tm: x.tema, k: clavesDe(x.titulo), visto: x.visto, voto: x.voto });
  }
  lista.sort((a, b) => b.s - a.s);
  // Que no salgan tres seguidas del mismo medio ni del mismo tema, ni la misma noticia contada dos veces de corrido
  const orden = [], resto = lista.slice();
  while (resto.length && orden.length < o.desde + o.n + 1) {
    let k = 0;
    if (!o.guardadas) {
      const ultimos = orden.slice(-3).map((x) => x.d), cerca = orden.slice(-14);
      const repite = (x) => cerca.some((y) => parecidas(x.k, y.k));
      const mira = resto.slice(0, 24);
      const cuenta = {}; if (o.temas.length !== 1) for (const y of orden.slice(-3)) cuenta[y.tm] = (cuenta[y.tm] || 0) + 1;
      k = mira.findIndex((x) => !ultimos.includes(x.d) && (cuenta[x.tm] || 0) < 2 && !repite(x));
      if (k < 0) k = mira.findIndex((x) => !ultimos.includes(x.d) && !repite(x));
      if (k < 0) k = mira.findIndex((x) => !repite(x));
      if (k < 0) k = 0;
    }
    orden.push(resto.splice(k, 1)[0]);
  }
  const pagina = orden.slice(o.desde, o.desde + o.n);
  if (!pagina.length) return { fichas: [], sigue: false };
  const det = await db.prepare(`SELECT id, url, titulo, resumen, fuente, dominio, publicado, tema, tono, (imagen IS NOT NULL AND imagen <> '') AS foto, (importante IS NOT NULL) AS lista FROM articulos WHERE id IN (${marcas(pagina.length)})`).bind(...pagina.map((x) => x.id)).all();
  const porId = new Map(det.results.map((x) => [x.id, x]));
  const fichas = pagina.map((x) => {
    const a = porId.get(x.id); if (!a) return null;
    return { id: a.id, t: a.titulo, r: a.resumen || "", f: a.fuente || a.dominio, u: a.url, p: a.publicado, tema: a.tema, tono: a.tono, foto: a.foto ? 1 : 0, lista: a.lista ? 1 : 0, voto: x.voto, visto: x.visto ? 1 : 0 };
  }).filter(Boolean);
  return { fichas, sigue: orden.length > o.desde + o.n };
}

async function gastarBusqueda(env, quien) {
  const dia = new Date().toISOString().slice(0, 10), tope = quien.cuenta ? BUSQUEDAS_AL_DIA.cuenta : BUSQUEDAS_AL_DIA.equipo;
  const hoy = await env.DB.prepare("SELECT n FROM cuotas WHERE quien = ? AND dia = ?").bind(quien.id, dia).first();
  if ((hoy?.n || 0) >= tope) return false;
  await env.DB.prepare("INSERT INTO cuotas (quien, dia, n) VALUES (?, ?, 1) ON CONFLICT (quien, dia) DO UPDATE SET n = n + 1").bind(quien.id, dia).run();
  return true;
}

async function lanzar(env, quien, forzar = false) {
  const stub = buscadorDe(env, quien.id);
  if (!forzar) { const e = await stub.estado(); if (e.activa) return e; }
  if (!(await gastarBusqueda(env, quien))) return { activa: false, tope: true };
  const persona = await personaDe(env, quien.id);
  return stub.iniciar({ quien: quien.id, gustos: persona?.gustos || GUSTOS_DE_CASA, perfil: perfilGuardado(persona) || PERFIL_DE_CASA, segundos: 300, forzar });
}

async function limpiar(env) {
  const viejo = Date.now() - 10 * DIA;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM afinidad WHERE voto <> 1 AND art IN (SELECT id FROM articulos WHERE publicado < ?)").bind(viejo),
    env.DB.prepare("DELETE FROM articulos WHERE publicado < ? AND id NOT IN (SELECT art FROM afinidad WHERE voto = 1)").bind(viejo),
    env.DB.prepare("DELETE FROM cuotas WHERE dia < ?").bind(new Date(viejo).toISOString().slice(0, 10)),
  ]);
}

async function foto(req, env, ctx, url) {
  const id = url.pathname.slice(6);
  if (!esId(id)) return new Response(null, { status: 404 });
  const llave = new Request(url.origin + "/foto/" + id), cache = caches.default;
  const guardada = await cache.match(llave);
  if (guardada) return guardada;
  const nada = () => new Response(null, { status: 404, headers: { "cache-control": "public, max-age=600" } });
  const a = await env.DB.prepare("SELECT imagen FROM articulos WHERE id = ?").bind(id).first();
  if (!a?.imagen) return nada();
  let u;
  try { u = new URL(a.imagen); } catch { return nada(); }
  if (!/^https?:$/.test(u.protocol)) return nada();
  u.protocol = "https:";
  if (/(^|\.)bing\.(com|net)$/i.test(u.hostname) && u.pathname === "/th") { u.searchParams.set("w", "800"); u.searchParams.set("h", "500"); u.searchParams.set("c", "14"); u.searchParams.set("rs", "2"); }
  let r;
  try { r = await fetch(u.toString(), { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" }, cf: { cacheTtl: 86400, cacheEverything: true } }); } catch { return nada(); }
  const tipo = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!r.ok || !/^image\/(jpeg|png|webp|avif|gif)$/.test(tipo) || Number(r.headers.get("content-length") || 0) > 8_000_000) return nada();
  const salida = new Response(r.body, { headers: { "content-type": tipo, "cache-control": "public, max-age=604800, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  ctx.waitUntil(cache.put(llave, salida.clone()));
  return salida;
}

async function api(req, env, ctx, url) {
  const ruta = url.pathname.slice(5), metodo = req.method, db = env.DB;
  const quien = await quienEs(req, env, url);
  const cuerpo = metodo === "POST" ? await req.json().catch(() => ({})) : {};

  if (ruta === "yo" && metodo === "GET") {
    const persona = await personaDe(env, quien.id), perfil = perfilGuardado(persona);
    return json({ cuenta: quien.cuenta, propio: !!persona?.gustos, gustos: persona?.gustos || "", resumen: perfil?.resumen || PERFIL_DE_CASA.resumen, temas: TEMAS });
  }

  if (ruta === "feed" && metodo === "GET") {
    const q = url.searchParams;
    const tono = ["buena", "mala"].includes(q.get("tono")) ? q.get("tono") : "";
    const temas = (q.get("temas") || "").split(",").filter((t) => TEMAS[t]).slice(0, 16);
    const t0 = Math.min(Date.now(), Number(q.get("t0")) || Date.now());
    const persona = await personaDe(env, quien.id);
    const r = await armarFeed(env, quien, !!persona?.gustos, { tono, temas, t0, desde: Math.max(0, Math.min(600, Number(q.get("desde")) || 0)), n: 12, guardadas: q.get("guardadas") === "1" });
    return json({ ...r, t0 });
  }

  if (ruta === "busqueda" && metodo === "GET") {
    if (!quien.id) return json({ activa: false });
    return json(await buscadorDe(env, quien.id).estado());
  }

  if (ruta.startsWith("nota/") && metodo === "GET") {
    const id = ruta.slice(5);
    if (!esId(id)) return json({ error: "no" }, 404);
    const r = await importanteDe(env, id);
    return r ? json(r) : json({ error: "sin" }, 503);
  }

  if (ruta === "prueba-editor" && env.LOCAL === "1") {
    const { calificar } = await import("./ia.js");
    return json(await calificar(env, "", null, [{ fuente: "Prueba", titulo_orig: "Scientists develop battery that charges in five minutes", desc_orig: "A new lithium-sulfur design keeps 90% capacity after 1,000 cycles." }, { fuente: "Prueba", titulo_orig: "Ofertas Prime: Amazon remata televisores", desc_orig: "" }]));
  }

  if (metodo !== "POST") return json({ error: "no" }, 404);
  if (!quien.id) return json({ error: "sin-equipo" }, 400);

  if (ruta === "recargar") return json(await lanzar(env, quien));
  if (ruta === "detener") return json(await buscadorDe(env, quien.id).detener());

  if (ruta === "gustos") {
    const texto = String(cuerpo.gustos || "").replace(/\s+/g, " ").trim().slice(0, 900), ahora = Date.now();
    if (!texto) await db.prepare("DELETE FROM personas WHERE quien = ?").bind(quien.id).run();
    else {
      const perfil = (await perfilDe(env, texto)) || { temas: PERFIL_DE_CASA.temas, consultas: texto.split(/[,.;\n]+/).map((x) => x.trim()).filter((x) => x.length > 3 && x.length < 60).slice(0, 8).map((q) => ({ q, i: "es" })), resumen: "" };
      await db.prepare("INSERT INTO personas (quien, gustos, perfil, creado, cambiado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (quien) DO UPDATE SET gustos = excluded.gustos, perfil = excluded.perfil, cambiado = excluded.cambiado").bind(quien.id, texto, JSON.stringify(perfil), ahora, ahora).run();
    }
    // Los gustos cambiaron: lo calificado con los de antes ya no vale (lo visto y lo votado se queda)
    await db.batch([
      db.prepare("DELETE FROM afinidad WHERE quien = ? AND voto = 0 AND visto = 0").bind(quien.id),
      db.prepare("UPDATE afinidad SET puntaje = 0 WHERE quien = ? AND voto = 0 AND visto = 1").bind(quien.id),
    ]);
    const busqueda = await lanzar(env, quien, true);
    const persona = await personaDe(env, quien.id);
    return json({ propio: !!persona?.gustos, gustos: persona?.gustos || "", resumen: perfilGuardado(persona)?.resumen || PERFIL_DE_CASA.resumen, busqueda });
  }

  if (ruta === "vistas") {
    const ids = (Array.isArray(cuerpo.ids) ? cuerpo.ids : []).filter(esId).slice(0, 40), ahora = Date.now();
    if (ids.length) await db.batch(ids.flatMap((id) => [
      db.prepare("UPDATE afinidad SET visto = 1 WHERE quien = ? AND art = ?").bind(quien.id, id),
      db.prepare(`INSERT OR IGNORE INTO afinidad (quien, art, puntaje, creado, visto) SELECT ?, art, puntaje, ?, 1 FROM afinidad WHERE quien = '${PORTADA}' AND art = ?`).bind(quien.id, ahora, id),
    ]));
    return json({ ok: true });
  }

  if (ruta === "voto") {
    const id = cuerpo.id, v = cuerpo.voto === 1 ? 1 : cuerpo.voto === -1 ? -1 : 0, ahora = Date.now();
    if (!esId(id)) return json({ error: "no" }, 400);
    await db.batch([
      db.prepare(`INSERT OR IGNORE INTO afinidad (quien, art, puntaje, creado, visto) SELECT ?, id, COALESCE((SELECT puntaje FROM afinidad WHERE quien = '${PORTADA}' AND art = articulos.id), 60), ?, 1 FROM articulos WHERE id = ?`).bind(quien.id, ahora, id),
      db.prepare("UPDATE afinidad SET voto = ?, visto = 1, creado = ? WHERE quien = ? AND art = ?").bind(v, ahora, quien.id, id),
    ]);
    return json({ ok: true, voto: v });
  }

  // Al entrar con su cuenta, lo que ya había armado en este equipo se va con ella
  if (ruta === "adoptar") {
    const equipo = String(cuerpo.equipo || "").toLowerCase();
    if (!quien.cuenta || !/^[a-z0-9-]{16,40}$/.test(equipo)) return json({ ok: false });
    const de = "e:" + equipo, ya = await personaDe(env, quien.id), ahora = Date.now();
    const ordenes = [db.prepare("INSERT OR IGNORE INTO afinidad (quien, art, puntaje, creado, visto, voto) SELECT ?, art, puntaje, creado, visto, voto FROM afinidad WHERE quien = ?").bind(quien.id, de)];
    if (!ya?.gustos) ordenes.push(db.prepare("INSERT OR IGNORE INTO personas (quien, gustos, perfil, creado, cambiado) SELECT ?, gustos, perfil, ?, ? FROM personas WHERE quien = ?").bind(quien.id, ahora, ahora, de));
    await db.batch(ordenes);
    return json({ ok: true });
  }

  return json({ error: "no" }, 404);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith("/api/")) return await api(req, env, ctx, url);
      if (url.pathname.startsWith("/foto/")) return await foto(req, env, ctx, url);
    } catch (e) {
      console.error("noticias", url.pathname, e?.message || e);
      return json({ error: "fallo" }, 500);
    }
    return env.ASSETS.fetch(req);
  },

  // RLR · la portada de la casa se pone al día sola
  async scheduled(evento, env, ctx) {
    ctx.waitUntil((async () => {
      await buscadorDe(env, PORTADA).iniciar({ quien: PORTADA, gustos: GUSTOS_DE_CASA, perfil: PERFIL_DE_CASA, segundos: 120 });
      const d = new Date(evento.scheduledTime);
      if (d.getUTCHours() === 10 && d.getUTCMinutes() < 30) await limpiar(env);
    })());
  },
};
