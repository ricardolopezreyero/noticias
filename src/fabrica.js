// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La fábrica: papers y noticias de cientos en cientos, a la vez.
// Antes todo pasaba por el reloj (cada 5 minutos, 10 a la vez). Ahora una orden («500 papers», «300 noticias») se
// surte de una vez y cada pieza entra a una fila (Cloudflare Queues) como un mensaje. La fila reparte los mensajes
// entre muchos trabajadores que corren al mismo tiempo (hasta 250, de 2 en 2), y cada trabajador hace la pieza
// completa de principio a fin: el paper se explica, se ilustra y se reescribe todo, sus partes en paralelo; la noticia
// queda con su resumen, su foto, su galería y su firma.
// Lo que manda la velocidad es cuántos trabajadores y cuántas piezas por trabajador: FILA en wrangler.jsonc.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON, editorSinSaldo } from "./ia.js";
import { reinterpretar, ilustrar, partes, llaveTexto, SIS_REESCRIBE, SIS2, guardarPaper, deCrossref, SEL_CR, completarResumenes, esMx, pedir, NO_ES, AREAS } from "./papers.js";
import { completar } from "./completa.js";
import { interpretar } from "./interpretaciones.js";

const _RLR = "Ricardo López Reyero";
const PARTES_A_LA_VEZ = 12;          // las partes de un paper que se reescriben al mismo tiempo
const recorta = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const marcas = (n) => Array(n).fill("?").join(",");
const trozos = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, k) => xs.slice(k * n, k * n + n));

// Hace fn sobre cada elemento, con un máximo de «n» al mismo tiempo; devuelve los resultados en orden
async function aLaVez(xs, n, fn) {
  const out = new Array(xs.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, xs.length) }, async () => { while (i < xs.length) { const k = i++; out[k] = await fn(xs[k], k).catch(() => null); } }));
  return out;
}

// ── Las órdenes ──────────────────────────────────────────────────────────────
// Una orden pide N papers y/o N noticias. Se surte (se escogen las piezas), se mete a la fila y se cuenta lo hecho.
export async function ordenar(env, { papers = 0, notas = 0, fotos = 0, quien = "" } = {}) {
  papers = Math.max(0, Math.min(2000, Math.round(Number(papers) || 0)));
  notas = Math.max(0, Math.min(5000, Math.round(Number(notas) || 0)));
  fotos = Math.max(0, Math.min(20000, Math.round(Number(fotos) || 0)));
  if (!papers && !notas && !fotos) return { error: "pide papers, notas o fotos" };
  const r = await env.DB.prepare("INSERT INTO fabrica_ordenes (papers, notas, fotos, quien, creada) VALUES (?, ?, ?, ?, ?) RETURNING id").bind(papers, notas, fotos, String(quien).slice(0, 80), Date.now()).first();
  return { id: r.id, papers, notas, fotos };
}

// Toma las órdenes que nadie ha empezado (la llama la página al ordenar y el reloj por si acaso)
export async function arrancarOrdenes(env) {
  const r = await env.DB.prepare("UPDATE fabrica_ordenes SET empezada = ? WHERE empezada IS NULL RETURNING *").bind(Date.now()).all().catch(() => ({ results: [] }));
  for (const o of r.results) await surtir(env, o).catch(async (e) => {
    console.error("fábrica: surtir", o.id, e?.message || e);
    await env.DB.prepare("UPDATE fabrica_ordenes SET nota = ? WHERE id = ?").bind("falló al surtir: " + String(e?.message || e).slice(0, 200), o.id).run();
  });
  return r.results.length;
}

async function surtir(env, o) {
  const [ps, ns, fs, is] = await Promise.all([o.papers ? surtirPapers(env, o.papers) : [], o.notas ? surtirNotas(env, o.notas) : [], o.fotos ? surtirFotos(env, o.fotos) : [], o.interpreta ? surtirInterpreta(env, o.interpreta) : []]);
  const msjs = [...ps.map((c) => ({ k: "paper", c, o: o.id })), ...[...ns, ...fs].map((id) => ({ k: "nota", id, o: o.id })), ...is.map((id) => ({ k: "interpreta", id, o: o.id }))];
  await env.DB.prepare("UPDATE fabrica_ordenes SET surtida = ?, en_fila = ? WHERE id = ?").bind(Date.now(), msjs.length, o.id).run();
  // A la fila de 100 en 100 (el tope de un envío)
  await Promise.all(trozos(msjs, 100).map((g) => env.FABRICA.sendBatch(g.map((body) => ({ body })))));
  if (!msjs.length) await env.DB.prepare("UPDATE fabrica_ordenes SET terminada = ?, nota = 'no había qué surtir' WHERE id = ?").bind(Date.now(), o.id).run();
  console.log("fábrica: orden", o.id, "papers", ps.length, "notas", ns.length, "fotos", fs.length);
}

// ── Surtir papers: lo mejor del archivo que todavía no se ha explicado ────────
// Todo lo que se revisa cada mañana queda en papers_archivo; aquí se vuelven a pedir sus datos a Crossref (40 por
// consulta, todas a la vez), el editor los califica de 40 en 40 (todas las tandas a la vez) y entran los mejores.
async function surtirPapers(env0, n) {
  const env = Object.assign(Object.create(env0), { sinSuplente: true }), db = env.DB;
  const libres = (await db.prepare("SELECT clave, doi, dia, puntos FROM papers_archivo WHERE paper IS NULL AND doi IS NOT NULL ORDER BY COALESCE(puntos, -1) DESC, dia DESC LIMIT ?").bind(Math.min(3000, Math.ceil(n * 1.6))).all()).results;
  if (!libres.length) return [];
  const diaDe = new Map(libres.map((x) => [x.doi.toLowerCase(), x]));
  const pedidos = await aLaVez(trozos(libres, 40), 6, async (g) => { const u = `https://api.crossref.org/works?filter=${g.map((x) => "doi:" + encodeURIComponent(x.doi)).join(",")}&rows=40&select=${SEL_CR}`; for (let k = 0; k < 3; k++) { const j = await pedir(u, 45000); if (j) return j; } return null; });
  const cands = [];
  console.log("fábrica: crossref", pedidos.filter(Boolean).length, "de", pedidos.length);
  for (const j of pedidos) for (const x of j?.message?.items || []) { const c = deCrossref(x); if (c && !NO_ES.test(c.titulo) && diaDe.has(c.doi)) cands.push(c); }
  await completarResumenes(cands, 3000, 40);
  const buenos = cands.filter((c) => c.resumen.length >= 200);
  // El editor califica (los que ya traían puntos del día no se vuelven a calificar)
  const calif = new Map(), sin = [];
  for (const c of buenos) { const a = diaDe.get(c.doi); if (a.puntos != null) calif.set(c, { puntos: a.puntos }); else sin.push(c); }
  // De 20 en 20 (la respuesta cabe completa) y, si una tanda falla, otra vez
  await aLaVez(trozos(sin, 20), 60, async (g) => {
    const txt = g.map((c, i) => `#${i} · ${c.revista} · firman: ${c.lugares.join(", ")}\nTÍTULO: ${recorta(c.titulo, 240)}\nRESUMEN: ${recorta(c.resumen, 1100)}`).join("\n\n");
    let r = null;
    for (let k = 0; k < 3 && !(r?.papers?.length); k++) r = await pedirJSON(env, SIS2, txt, { tokens: 7000, ms: 180000 });
    for (const x of r?.papers || []) if (Number.isInteger(x.i) && g[x.i] && Number.isFinite(Number(x.puntos))) calif.set(g[x.i], { ...x, puntos: Math.max(0, Math.min(100, Math.round(Number(x.puntos)))) });
  });
  const orden = [...calif.entries()].sort((a, b) => b[1].puntos - a[1].puntos).slice(0, n);
  const ahora = Date.now(), sts = [];
  for (const [c, f] of orden) {
    sts.push(...guardarPaper(env, c, { dia: diaDe.get(c.doi).dia, orden: 0, puntos: f.puntos, canal: esMx(c) ? "mx" : "mundo", titulo: f.titulo, area: AREAS.includes(f.area) ? f.area : undefined, porque: f.porque }, ahora));
  }
  for (const [c, f] of calif) sts.push(db.prepare("UPDATE papers_archivo SET puntos = ? WHERE clave = ?").bind(f.puntos, c.clave));
  for (const g of trozos(sts, 80)) await db.batch(g);
  return orden.map(([c]) => c.clave);
}

// ── Surtir noticias: las mejores (calidad 6 o más) que todavía no tienen su resumen propio ────
async function surtirNotas(env, n) {
  const db = env.DB;
  const r = await db.prepare(`SELECT id FROM (SELECT id, calidad, creado, ROW_NUMBER() OVER (PARTITION BY dominio ORDER BY calidad DESC, creado DESC) AS k
    FROM articulos WHERE titulo IS NOT NULL AND importante IS NULL AND lista IS NULL AND calidad >= 6 AND COALESCE(origen, '') NOT LIKE 'archivo:%') WHERE k <= 1000 ORDER BY calidad DESC, creado DESC LIMIT ?`).bind(n).all();
  const ids = r.results.map((x) => x.id);
  // Entran a la fila del almacén con hora vieja (así lo que alguien está viendo en vivo sigue yendo primero)
  for (const g of trozos(ids, 90)) await db.batch(g.map((id, i) => db.prepare("INSERT OR IGNORE INTO por_completar (art, t) VALUES (?, ?)").bind(id, 1000 + i)));
  return ids;
}

// ── Surtir fotos: las noticias que quedaron «a medias» sin su foto mejorada vuelven a la fila para completarse ────
async function surtirFotos(env, n) {
  const db = env.DB;
  const ids = (await db.prepare("SELECT id FROM articulos WHERE lista < 0 AND foto_v IS NULL ORDER BY calidad DESC, creado DESC LIMIT ?").bind(n).all()).results.map((x) => x.id);
  for (const g of trozos(ids, 90)) await db.batch([db.prepare(`UPDATE articulos SET lista = NULL WHERE id IN (${marcas(g.length)})`).bind(...g), ...g.map((id, i) => db.prepare("INSERT OR IGNORE INTO por_completar (art, t) VALUES (?, ?)").bind(id, 500 + i))]);
  return ids;
}

// ── Surtir interpretaciones: los N primeros de la última edición de papers ────
async function surtirInterpreta(env, n) {
  return (await env.DB.prepare("SELECT id FROM papers WHERE canal = 'top' AND imagen IS NOT NULL AND dia = (SELECT MAX(dia) FROM papers_dias WHERE estado = 'listo') ORDER BY orden LIMIT ?").bind(n).all()).results.map((x) => x.id);
}

// ── El trabajador: una pieza completa, de principio a fin ─────────────────────
async function hacerPaper(env, clave) {
  const db = env.DB;
  for (let vuelta = 0; vuelta < 12; vuelta++) {
    const p = await db.prepare("SELECT * FROM papers WHERE openalex = ?").bind(clave).first();
    if (!p) return "no existe";
    if (p.estado === "listo") return "listo";
    if ((p.intentos || 0) >= 6) return "se rindió";
    if (await editorSinSaldo(env)) return "a medias";   // no es el paper, es el saldo: no gasta intentos
    // Candado: el reloj no toma este paper mientras la fábrica lo trabaja
    await db.prepare("UPDATE papers SET tomado = ? WHERE id = ?").bind(Date.now(), p.id).run();
    let ok = false;
    try { ok = p.estado === "elegido" ? await reinterpretar(env, p) : p.estado === "explicado" ? await ilustrar(env, p) : await reescribirTodo(env, p); }
    catch (e) { console.error("fábrica:", p.id, p.estado, e?.message || e); }
    await db.prepare("UPDATE papers SET tomado = 0" + (ok ? "" : ", intentos = intentos + 1") + " WHERE openalex = ?").bind(clave).run();
    if (!ok) await new Promise((r) => setTimeout(r, 5000 + Math.random() * 15000));   // un respiro antes de reintentar
  }
  return "a medias";
}

// El paper completo reescrito: todas sus partes al mismo tiempo (12 a la vez), en lugar de 3 por vuelta del reloj
async function reescribirTodo(env, p) {
  const o = await env.FOTOS.get(llaveTexto(p.id)).catch(() => null);
  if (!o) { await env.DB.prepare("UPDATE papers SET estado = 'listo', listo = ? WHERE id = ?").bind(Date.now(), p.id).run(); return true; }
  const lista = partes(await o.text()), resto = lista.slice(p.hecho || 0);
  const una = (trozo) => pedirJSON(env, SIS_REESCRIBE, trozo, { tokens: 8000, ms: 150000, temp: 0.2 })
    .then((r) => (r?.bloques || []).filter((b) => b && b.x).map((b) => ({ t: b.t === "h" ? "h" : "p", x: String(b.x).slice(0, 6000) })));
  const hechas = await aLaVez(resto, PARTES_A_LA_VEZ, una);
  // Las que fallaron, una segunda vez; si vuelven a fallar, queda el aviso de que esa parte está en el original
  const fallas = hechas.map((b, k) => (b && b.length ? -1 : k)).filter((k) => k >= 0);
  const otra = await aLaVez(fallas, PARTES_A_LA_VEZ, (k) => una(resto[k]));
  if (fallas.length && await editorSinSaldo(env)) return false;   // se acabó el saldo a la mitad: no se da por terminado con huecos
  fallas.forEach((k, i) => { hechas[k] = otra[i] && otra[i].length ? otra[i] : [{ t: "p", x: "[Esta parte no se pudo reescribir; está en el original.]" }]; });
  const antes = JSON.parse(p.traduccion || "[]");
  await env.DB.prepare("UPDATE papers SET traduccion = ?, hecho = ?, trozos = ?, intentos = 0, estado = 'listo', listo = ? WHERE id = ?")
    .bind(JSON.stringify(antes.concat(hechas.flat())), lista.length, lista.length, Date.now(), p.id).run();
  return true;
}

// La fila entrega los mensajes de 2 en 2 a cada trabajador; cada uno se hace completo y se marca (o se reintenta)
export async function trabajar(lote, env0) {
  const gasto = { llamadas: 0, entrada: 0, cache: 0, salida: 0, suplente: 0, usd: 0 }, env = Object.assign(Object.create(env0), { gasto, sinSuplente: true });
  const cuenta = new Map();
  await Promise.all(lote.messages.map(async (m) => {
    const b = m.body || {};
    try {
      let ok = false;
      if (b.k === "uni") ok = await (await import("./unicornios_archivo.js")).trabajoUni(env, b.id);
      else if (b.k === "uninotas") ok = await (await import("./unicornios_notas.js")).buscarNotasDe(env, b.id);
      else if (b.k === "cruce") ok = await (await import("./cruces_motor.js")).trabajoCruce(env, b.e, b.ids);
      else if (b.k === "archivo") ok = await (await import("./archivo.js")).trabajoArchivo(env, b.ev);
      else if (b.k === "marca") ok = await (await import("./marcas.js")).trabajoMarcas(env, b.ids);
      else if (b.k === "criba") ok = await (await import("./marcas.js")).trabajoCriba(env, b.ids);
      else if (b.k === "liga") ok = await (await import("./marcas.js")).resolverReporte(env, b.id);
      else if (b.k === "mini") ok = await (await import("./minis.js")).trabajoMinis(env, b.ids, !!b.busca);
      else if (b.k === "paper") ok = ["listo", "no existe", "se rindió"].includes(await hacerPaper(env, b.c));
      else if (b.k === "nota") { await completar(env, [b.id]); ok = true; }
      else if (b.k === "interpreta") ok = (await interpretar(env, b.id)) !== "a medias";
      if (ok || m.attempts >= 3) { m.ack(); if (b.o) cuenta.set(b.o, (cuenta.get(b.o) || 0) + 1); }
      else m.retry({ delaySeconds: 30 });
    } catch (e) { console.error("fábrica: trabajo", b.k, e?.message || e); m.attempts >= 3 ? m.ack() : m.retry({ delaySeconds: 30 }); }
  }));
  const sts = [...cuenta].map(([o, n]) => env0.DB.prepare("UPDATE fabrica_ordenes SET hechas = hechas + ?, terminada = CASE WHEN hechas + ? >= en_fila THEN ? ELSE terminada END WHERE id = ?").bind(n, n, Date.now(), o));
  if (gasto.llamadas) sts.push(env0.DB.prepare(`INSERT INTO gasto_etiquetas (dia, notas, llamadas, entrada, cache, salida, usd) VALUES ('fabrica ' || date('now', '-6 hours'), ?, ?, ?, ?, ?, ?)
    ON CONFLICT(dia) DO UPDATE SET notas = notas + excluded.notas, llamadas = llamadas + excluded.llamadas, entrada = entrada + excluded.entrada, cache = cache + excluded.cache, salida = salida + excluded.salida, usd = usd + excluded.usd`)
    .bind(lote.messages.length, gasto.llamadas, gasto.entrada, gasto.cache, gasto.salida, gasto.usd));
  if (sts.length) await env0.DB.batch(sts).catch((e) => console.warn("fábrica: cuenta", e?.message || e));
}

// Para el monitor y para quien ordena: cómo van las órdenes
export async function estadoFabrica(env) {
  const r = await env.DB.prepare("SELECT * FROM fabrica_ordenes ORDER BY id DESC LIMIT 10").all().catch(() => ({ results: [] }));
  return r.results.map((o) => ({ ...o, minutos: o.empezada ? Math.round(((o.terminada || Date.now()) - o.empezada) / 6000) / 10 : null }));
}
