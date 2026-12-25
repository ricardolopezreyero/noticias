// RLR · Ricardo López Reyero · prueba del orden: corre antes de cada publicación (npm run desplegar) y la detiene si el orden dejó de aprender.
// Arma la base vacía, le pone noticias de todos los temas y suelta lectores simulados que solo leen (ni un corazón): cada quien debe acabar
// viendo primero lo suyo, distinto de los demás, sin quedarse encerrado en un tema y con lo ya visto en su lugar.
// Uso: node herramientas/probar-algoritmo.mjs [-v]
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const raiz = fileURLToPath(new URL("..", import.meta.url)), tmp = mkdtempSync(join(tmpdir(), "orden-")), mal = [], ver = process.argv.includes("-v");
const que = (ok, t) => { if (!ok) mal.push(t); if (ver) console.log((ok ? "  bien · " : "  MAL  · ") + t); };
const entrada = join(tmp, "e.js"), salida = join(tmp, "s.mjs"), cw = join(tmp, "cw.js");
writeFileSync(cw, "export class DurableObject{};export class WorkerEntrypoint{};export class WorkflowEntrypoint{};export const env={};");
writeFileSync(entrada, `import "${raiz}src/sitios.js";import W from "${raiz}src/index.js";export {W};export * as L from "${raiz}src/lectura.js";export * as P from "${raiz}src/puntaje.js";export {tramo,escoger,mesesLista,TOPES,POR_TONO} from "${raiz}src/linea.js";export {claridad} from "${raiz}src/claridad.js";export {tablero} from "${raiz}src/uso.js";export {modeloDe} from "${raiz}src/aprendizaje.js";export {importancia, sinRepetir, apiLienzo} from "${raiz}src/lienzo.js";`);
await build({ entryPoints: [entrada], bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], outfile: salida, logLevel: "error", loader: { ".ttf": "empty", ".wasm": "empty", ".html": "text", ".txt": "text" }, alias: { "cloudflare:workers": cw }, external: ["node:*"] });
const { W, L, P, claridad, tablero, modeloDe, importancia, sinRepetir, apiLienzo, tramo, escoger, mesesLista, POR_TONO } = await import(salida);

const db0 = new DatabaseSync(":memory:"); db0.exec("PRAGMA foreign_keys = OFF");
for (const f of readdirSync(raiz + "migraciones").filter((x) => x.endsWith(".sql")).sort()) db0.exec(readFileSync(raiz + "migraciones/" + f, "utf8"));
const args = (sql, v) => /\?\d/.test(sql) ? [Object.fromEntries(v.map((x, i) => [String(i + 1), x]).filter(([k]) => new RegExp("\\?" + k + "(?!\\d)").test(sql)).map(([k, x]) => ["?" + k, x]))] : v.map((x) => (x === undefined ? null : x));
const corre = (sql, v) => db0.prepare(sql).all(...args(sql, v)).map((r) => ({ ...r }));
const listo = (sql, v = []) => ({ bind: (...x) => listo(sql, x), all: async () => ({ results: corre(sql, v) }), first: async () => corre(sql, v)[0] || null, run: async () => { corre(sql, v); return { meta: {} }; } });
const nada = async () => ({ activa: false, restante: 0 });
const env = { LOCAL: "1", DB: { prepare: (s) => listo(s), batch: async (xs) => { const r = []; for (const x of xs) r.push(await x.all()); return r; } }, FABRICA: { sendBatch: async () => {}, send: async () => {} }, FOTOS: { get: async () => null, put: async () => {}, head: async () => null }, BUSCADOR: { idFromName: (x) => x, get: () => ({ estado: nada, iniciar: nada, detener: nada }) }, ASSETS: { fetch: async () => new Response("") } };
const pendientes = [], ctx = { waitUntil: (p) => pendientes.push(Promise.resolve(p).catch(() => {})), passThroughOnException() {} };
const calla = console.warn, errores = []; console.warn = (...x) => { const t = x.join(" "); if (/lectura|acomodar|claridad|no such|syntax/i.test(t)) errores.push(t); }; const callaE = console.error; console.error = console.warn;
globalThis.fetch = async () => new Response("", { status: 599 });
async function api(quien, ruta, datos, extra = {}) {
  const h = { authorization: "Bearer prueba:" + quien, "content-type": "application/json", "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1", "x-equipo": "equipo-de-prueba-" + quien, ...extra };
  const req = new Request("http://localhost:8811/api/" + ruta, datos === undefined ? { headers: h } : { method: "POST", headers: h, body: JSON.stringify(datos) });
  Object.defineProperty(req, "cf", { value: { country: "MX", city: "Torreón", asOrganization: extra.red || "Telmex" } });
  const r = await W.fetch(req, env, ctx); await Promise.all(pendientes.splice(0));
  return r.json();
}

// ── 1 · Las cuentas sueltas ──────────────────────────────────────────────────
const c = L.calificar, w = L.pesoDeLectura;
const toda = c({ ms: 45e3, avance: 100, palabras: 150 }), volando = c({ ms: 2500, avance: 100, palabras: 150 }), media = c({ ms: 16e3, avance: 55, palabras: 150 });
que(toda.completa === 1 && toda.calif >= 95, "leerla toda con calma es lectura completa");
que(volando.completa === 0 && volando.calif < 25, "bajar hasta el final en dos segundos no es leer");
que(media.calif > volando.calif && media.calif < toda.calif, "a medias vale a medias");
que(w({ ...toda, ms: 45e3, veces: 1 }) >= P.PESO[1], "leerla completa vale lo que un corazón");
que(w({ calif: 5, ms: 1500, veces: 1 }) < 0, "cerrarla luego luego resta");
que(P.pesoMirada(12e3, 3e3) > 0 && P.pesoMirada(1100, 3e3) < P.PESO[0] && P.pesoMirada(3e5, 3e3) === 0, "la tarjeta donde se detuvo suma, la que pasó volando resta y el teléfono olvidado no cuenta");
for (const [x, debe] of [[{ ref: "www.google.com" }, "google"], [{ ref: "chatgpt.com" }, "ia:chatgpt"], [{ utm: "chatgpt.com" }, "ia:chatgpt"], [{ ref: "t.co" }, "red:x"], [{ ref: "l.facebook.com" }, "red:facebook"], [{ ref: "www.bing.com" }, "bing"], [{ codigo: "wa" }, "red:whatsapp"], [{ codigo: "ABC" }, "invitacion"], [{ donde: "app", origen: "aviso-resumen" }, "aviso"], [{ utm: "correo" }, "correo"], [{ donde: "app", origen: "app" }, "icono"], [{}, "directa"], [{ ref: "news.google.com" }, "google-noticias"], [{ ref: "elsiglodetorreon.com.mx" }, "sitio:elsiglodetorreon.com.mx"], [{ ref: "noticias.capitaltorreon.com" }, "interna"], [{ ua: "Mozilla Instagram 300" }, "red:instagram"]])
  que(L.canal(x) === debe, `origen ${JSON.stringify(x)} → ${debe} (dio ${L.canal(x)})`);
que(L.esCentroDeDatos("Amazon.com") && L.esCentroDeDatos("Google LLC") && !L.esCentroDeDatos("Uninet S.A. de C.V.") && !L.esCentroDeDatos("Cloudflare, Inc."), "distingue un centro de datos de una casa");

// ── 2 · Las noticias: 16 temas, 40 medios, unas buenas y otras no tanto ──────
let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647, uno = (l) => l[Math.floor(azar() * l.length)];
const FINO = { tecnologia: ["celulares-gadgets", "software"], ia: ["ia-modelos", "empresas"], ciencia: ["fisica", "biologia"], espacio: ["nasa", "cohetes"], negocios: ["empresas", "startups"], bitcoin: ["criptomonedas", "mercados"], mexico: ["gobierno-mexico", "seguridad"], mundo: ["guerras-conflictos", "estados-unidos"], salud: ["nutricion", "medicina"], energia: ["solar", "petroleo"], educacion: ["universidades", "becas"], deportes: ["futbol", "beisbol"], cultura: ["cine", "musica"], autos: ["electricos", "f1"] };
const TEMAS = Object.keys(FINO), SIL = "ba ce di fo gu la me ni po ru sa te vi zo ka lu".split(" "), palabra = () => uno(SIL) + uno(SIL) + uno(SIL) + uno(SIL), ahora = Date.now(), notas = new Map();
const mete = db0.prepare("INSERT INTO articulos (id, url, titulo, titulo_orig, resumen, fuente, dominio, tema, pais, calidad, tono, publicado, creado, imagen, importante, etiquetas) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"), afin = db0.prepare("INSERT INTO afinidad (quien, art, puntaje, fino, creado) VALUES (?, ?, ?, ?, ?)");
const PORTADA = db0.prepare("SELECT 1").get() && P.PORTADA;
for (let i = 0; i < 900; i++) {
  const id = (i + 0x100000).toString(16).padStart(18, "a"), tema = TEMAS[i % TEMAS.length], t = Array.from({ length: 7 }, palabra).join(" "), cal = 6 + Math.floor(azar() * 4), ets = [uno(FINO[tema])];
  mete.run(id, "https://medio" + (i % 40) + ".com/" + i, t, t, "Resumen de " + t, "Medio " + (i % 40), "medio" + (i % 40) + ".com", tema, uno(["MX", "US", "ES"]), cal, uno(["buena", "neutra"]), ahora - Math.floor(azar() * 40 * 36e5), ahora, "https://f.com/" + i + ".jpg", '{"puntos":["a"]}', ets.join(","));
  afin.run(PORTADA, id, 72 + Math.floor(azar() * 14), null, ahora); notas.set(id, { tema, ets, cal });
}

// ── 3 · Cuatro lectores que solo leen: ni un corazón ─────────────────────────
const GENTE = { salvador: ["salud", "ciencia"], delia: ["deportes", "autos"], bruno: ["bitcoin", "negocios"], irma: ["cultura", "educacion"] };
const suyas = (q, l) => l.filter((f) => GENTE[q].includes(f.tema)).length / Math.max(1, l.length);
const lee = (id, toda) => ({ t: "noticia", id, ms: toda ? 42e3 : 1800, a: toda ? 100 : 20, w: 140, n: 1 });
const antes = {}, despues = {}, listas = {};
for (const q of Object.keys(GENTE)) {
  antes[q] = suyas(q, (await api(q, "feed?desde=0&t0=" + Date.now() + "&cuantas=30")).fichas);
  // Un rato de uso: ve 48 tarjetas; lo suyo lo lee completo (tres de cada cuatro veces), lo demás lo pasa rápido y a veces lo abre y lo cierra
  const v = ("visita" + q + "xxxxxxxxxxxx").slice(0, 20), t0 = Date.now(); let pos = 0;
  for (let desde = 0; desde < 48; desde += 12) {
    const r = await api(q, `feed?desde=${desde}&t0=${t0}`), e = [], l = [];
    await api(q, "vistas", { ids: r.fichas.map((f) => f.id) });
    for (const f of r.fichas) { const gusta = GENTE[q].includes(f.tema); e.push([Date.now(), "vio", f.t, f.id, gusta ? 6000 : 1500, pos++]); if (gusta ? azar() < 0.75 : azar() < 0.08) l.push(lee(f.id, gusta)); }
    await api(q, "uso", { v, d: { origen: "app" }, s: { visible: 6e4, leidas: l.length, clics: 3 }, e, l, n: desde ? 0 : 1 });
  }
  listas[q] = (await api(q, "feed?desde=0&t0=" + (Date.now() + 1) + "&cuantas=30")).fichas; despues[q] = suyas(q, listas[q]);
  if (ver) console.log(`  ${q}: lo suyo en las primeras 30 pasó de ${Math.round(antes[q] * 100)} % a ${Math.round(despues[q] * 100)} %`);
  que(despues[q] >= Math.max(0.36, antes[q] * 1.8), `${q}: con puro leer, lo suyo sube (de ${Math.round(antes[q] * 100)} % a ${Math.round(despues[q] * 100)} %)`);
  que(despues[q] <= 0.85 && new Set(listas[q].map((f) => f.tema)).size >= 6, `${q}: no se queda encerrado (${new Set(listas[q].map((f) => f.tema)).size} temas en 30)`);
  let seg = 1, max = 1; for (let i = 1; i < listas[q].length; i++) { seg = listas[q][i].tema === listas[q][i - 1].tema ? seg + 1 : 1; max = Math.max(max, seg); } que(max <= 3, `${q}: nunca más de tres seguidas de lo mismo (${max})`);
  que(!listas[q].slice(0, 24).some((f) => f.visto), `${q}: lo ya visto no vuelve arriba`);
}
const ids = Object.values(listas).map((l) => new Set(l.map((f) => f.id)));
for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const n = [...ids[i]].filter((x) => ids[j].has(x)).length; que(n <= 12, `dos personas distintas, dos listas distintas (comparten ${n} de 30)`); }
que(Object.values(listas).some((l) => l.some((f) => f.desc)), "aparece algo para descubrir");
const guardadas = db0.prepare("SELECT COUNT(*) AS n, SUM(completa) AS c FROM lecturas").get(); que(guardadas.n > 20 && guardadas.c > 15, `las lecturas se guardan (${guardadas.n}, ${guardadas.c} completas)`);
que(db0.prepare("SELECT COUNT(*) AS n FROM senales WHERE tipo = 1").get().n === 0, "sin un solo corazón");

// ── 4 · En el momento: la página que sigue ya viene acomodada, y lo entregado no se mueve ─────────────────────────────
{
  const una = await api("nuevo", "feed?desde=0&t0=0"), t0 = una.t0, lista = JSON.parse(db0.prepare("SELECT ids FROM cortes WHERE quien = 'g:nuevo' ORDER BY creado DESC").get().ids).map((x) => x[0]);
  const deportes = [...notas].filter(([id, n]) => n.tema === "deportes" && !una.fichas.some((f) => f.id === id)).slice(0, 5).map(([id]) => id);
  await new Promise((ok) => setTimeout(ok, 3));
  const cual = lista.slice(12), medio = (l) => { const k = l.map((id, i) => (notas.get(id).tema === "deportes" ? i : -1)).filter((x) => x >= 0); return k.reduce((a, b) => a + b, 0) / k.length; };
  const r = await api("nuevo", "acomodar", { l: deportes.map((id) => lee(id, true)), ids: cual.slice(0, 60), antes: lista.slice(9, 12), desde: ahora });
  que(r.orden && r.orden.length === 60 && new Set(r.orden).size === 60 && medio(r.orden) < medio(cual.slice(0, 60)) - 3, `acaba de leer cinco de deportes: lo que sigue de deportes sube (del lugar ${Math.round(medio(cual.slice(0, 60)))} al ${Math.round(r.orden ? medio(r.orden) : 0)})`);
  await api("nuevo", `feed?desde=12&t0=${t0}`);
  const luego = JSON.parse(db0.prepare("SELECT ids FROM cortes WHERE quien = 'g:nuevo' ORDER BY creado DESC").get().ids).map((x) => x[0]);
  que(luego.slice(0, 12).join() === lista.slice(0, 12).join(), "lo que ya se entregó no se mueve"); que(luego.slice().sort().join() === lista.slice().sort().join(), "no se pierde ni se repite ninguna"); que(luego.join() !== lista.join(), "la página que sigue ya viene acomodada");
}

// ── 5 · La edición del día: las mismas 100, lo visto quieto y lo que falta acomodado ─────────────────────────────────
{
  const q = "salvador", dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date()), cien = [...notas.keys()].slice(300, 400);
  db0.prepare("INSERT INTO lotes (quien, n, dia, ids, inicio, fin, creado) VALUES (?, 1, ?, ?, ?, ?, ?)").run("g:edicion", dia, JSON.stringify(cien), Date.now() - 4000, Date.now() - 3000, Date.now() - 4000);
  const pide = async () => (await api("edicion", `feed?desde=0&t0=${Date.now()}&lote=1&cuantas=30`)).fichas.map((f) => f.id), a = await pide();
  await api("edicion", "vistas", { ids: a.slice(0, 6) });
  await api("edicion", "acomodar", { l: [...notas].filter(([, n]) => n.tema === "bitcoin").slice(0, 5).map(([id]) => lee(id, true)), ids: [] });
  const b = await pide(), lugar = (l, t) => { const k = l.map((id, i) => (notas.get(id).tema === t ? i : -1)).filter((x) => x >= 0); return k.length ? k[0] : 99; };
  que(a.length === 30, `la edición sale (${a.length})`); que(b.slice(0, 6).join() === a.slice(0, 6).join(), "en la edición, lo que ya vio no se mueve"); que(b.every((id) => cien.includes(id)), "la edición no cambia de noticias"); que(b.join() !== a.join() && b.slice(6).filter((id) => notas.get(id).tema === "bitcoin").length >= a.slice(6).filter((id) => notas.get(id).tema === "bitcoin").length && lugar(b.slice(6), "bitcoin") <= lugar(a.slice(6), "bitcoin"), "lo que falta de la edición se acomoda con lo que leyó");
  void q;
}

// ── 6 · «Sigue con esto», lo que se aprende y poder olvidarlo ────────────────
{
  const nota = [...notas].find(([, n]) => n.tema === "cultura")[0], s = await api("salvador", "para-ti?tipo=noticia&id=" + nota), n = await api("recienllegado", "para-ti?tipo=noticia&id=" + nota);
  que(s.notas.length === 3 && new Set(s.notas.map((x) => x.id)).size === 3 && !s.notas.some((x) => x.id === nota), "al terminar una nota hay tres para seguir"); que(s.conoce && s.notas.filter((x) => GENTE.salvador.includes(notas.get(x.id).tema)).length >= 1, "a quien ya conoce le ofrece lo suyo"); que(!n.conoce && n.notas.some((x) => notas.get(x.id).tema === "cultura"), "a quien apenas llega, algo parecido a lo que acaba de leer");
  const r = await api("delia", "retrato"); que(r.mas.temas.slice(0, 2).every((x) => GENTE.delia.includes(x.k.slice(2))), `sabe qué le gusta a delia (${r.mas.temas.map((x) => x.nombre).slice(0, 3).join(", ")})`); que(r.completas > 0 && r.ms > 0, "cuenta sus lecturas y su tiempo");
  const o = await api("delia", "retrato", { olvida: "t:deportes" }); que(!o.mas.temas.some((x) => x.k === "t:deportes"), "si pide olvidar un tema, se olvida");
  const m0 = db0.prepare("SELECT COUNT(*) AS n FROM lecturas WHERE quien = 'g:bruno'").get().n; await api("bruno", "retrato", { aprende: false }); await api("bruno", "uso", { v: "visitabrunonoaprende", d: {}, s: {}, e: [], l: [lee([...notas.keys()][500], true)] });
  que(db0.prepare("SELECT COUNT(*) AS n FROM lecturas WHERE quien = 'g:bruno'").get().n === m0 && (await modeloDe(env, "g:bruno")) === null, "si lo apaga, no se guarda ni se usa nada");
  await api("irma", "retrato", { olvida: "todo" }); que(db0.prepare("SELECT (SELECT COUNT(*) FROM lecturas WHERE quien = 'g:irma') + (SELECT COUNT(*) FROM senales WHERE quien = 'g:irma') AS n").get().n === 0, "borrar todo borra todo");
}

// ── 7 · Quién cuenta: ni robots ni datos de más ──────────────────────────────
{
  await api("robotin", "uso", { v: "visitarobotinxxxxxxxx", d: {}, s: {}, e: [], l: [lee([...notas.keys()][10], true)] }, { red: "Amazon.com" });
  que(db0.prepare("SELECT ajena FROM uso_visitas WHERE id = 'visitarobotinxxxxxxxx'").get().ajena === 1 && !db0.prepare("SELECT 1 FROM lecturas WHERE quien = 'g:robotin'").get(), "un robot de centro de datos no enseña ni cuenta como lector");
  await api("sitiera", "uso", { v: "visitasitioxxxxxxxxxx", donde: "sitio", n: 1, d: { referido: "www.google.com", entrada: "/noticia/x" }, s: { visible: 3e4, paginas: 2, leidas: 1, clics: 2 }, e: [[Date.now(), "clic", "noticia · Compartir", null, null, { x: 40, y: 30 }], [Date.now(), "pagina", "/noticia/x", null, 3e4, { b: 80 }], [Date.now(), "furia", "boton", null, 4, { x: 40, y: 30 }]], l: [lee([...notas.keys()][11], true)] }, { "cf-connecting-ip": "203.0.113.9" });
  const s = db0.prepare("SELECT * FROM uso_visitas WHERE id = 'visitasitioxxxxxxxxxx'").get(); que(s && s.ip === null && s.correo === null && s.lat === null && s.llego === "google" && s.donde === "sitio", "de las páginas públicas no se guarda IP, correo ni punto en el mapa, y sí de dónde llegó");
  const t = await claridad(env, 7), g = await tablero(env, 7);
  if (ver) console.log("  claridad:", JSON.stringify({ n: t.total.n, mejores: t.mejores.length, temas: t.temas.length, canales: t.canales.map((x) => x.k), orden: t.orden, baja: t.baja.length, atoros: t.atoros, puntos: t.puntos.length, pasos: t.pasos.length }));
  que(t.total.n > 20 && t.mejores.length && t.temas.length > 5 && t.canales.some((x) => x.k === "google") && t.orden.length && t.baja.length && t.atoros.some((x) => x.tipo === "furia") && t.puntos.length && t.pasos.length, "el tablero sabe qué se lee, de dónde llegan, dónde se atoran y cómo va el orden"); que(g.total.visitas > 0 && (await tablero(env, 7, "", true)).total.visitas > g.total.visitas, "sin robots cuenta menos que con ellos");
}

// ── El lienzo: importancia y favoritas ───────────────────────────────────────
{
  const de = { calidad: 7, medios: 1, gusto: 50, sabe: 0, cerca: 0, edad: 1 }, i = (x) => importancia({ ...de, ...x });
  que(i({ medios: 30 }) > i({}) && i({ calidad: 9 }) > i({ calidad: 6 }) && i({ gusto: 90 }) > i({ gusto: 20 }) && i({ sabe: 15 }) > i({ sabe: -15 }), "importancia: más medios, mejor nota y más de lo suyo suben");
  que(i({ medios: 30, calidad: 9, edad: 20 }) > i({ medios: 1, calidad: 6, edad: 0 }), "importancia: algo grande de hace 20 días va antes que algo chico de hoy");
  const hoy = Date.now(), nota = (k, v, t, d = 0) => ({ k, i: v, c: P.clavesDe(t), s: 0, t: hoy - d * 864e5 });
  const r = sinRepetir([nota("a", 1000, "SpaceX recupera por primera vez ambas etapas de Starship"), nota("b", 990, "SpaceX atrapa la nave Starship y su propulsor"), nota("c", 900, "México alcanza un récord histórico en exportaciones de autos"), nota("d", 980, "SpaceX prueba los motores de Starship en Texas", 30)]);
  que(r.get("a") === 1000 && r.get("c") === 900 && r.get("b") < r.get("c") && r.get("d") === 980, "importancia: la misma historia contada otra vez baja; otra de hace un mes no");
  const alta = db0.prepare("INSERT INTO articulos (id, url, titulo_orig, titulo, tema, calidad, publicado, creado) VALUES (?, ?, ?, ?, 'ia', ?, ?, ?)"), fav = db0.prepare("INSERT OR REPLACE INTO afinidad (quien, art, puntaje, creado, visto, voto) VALUES ('lienzo-prueba', ?, 60, ?, 1, ?)");
  ["f1", "f2", "f3"].forEach((k, n) => { alta.run("lz" + k, "https://x.mx/" + k, k, "Favorita " + k, 3, hoy - 9e10, hoy); fav.run("lz" + k, hoy + n, k === "f3" ? 0 : 1); });
  const b = await (await apiLienzo(env, { id: "lienzo-prueba" }, new URL("http://x/api/lienzo?solo=favoritas"), [])).arrayBuffer(), d = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, new DataView(b).getUint32(0))));
  que(d.f.map((x) => x[0]).join() === "lzf2,lzf1" && d.total === 2 && !d.hay, "favoritas: llegan todas, también las viejas y sin foto, la última guardada primero");
}
// ── La línea del tiempo: las caritas y la lista ──────────────────────────────
{
  const letras = (n) => { let t = ""; for (let v = (n * 7919 + 104729) % 308915776, i = 0; i < 6; i++, v = Math.floor(v / 26) + n * 31) t += String.fromCharCode(97 + (v % 26)); return t; };
  const l = Array.from({ length: 90 }, (_, n) => ({ titulo: [1, 2, 3, 4].map((k) => letras(n * 4 + k)).join(" "), tono: ["mala", "mala", "buena"][n % 3], d: "2024-03-0" + (1 + (n % 9)) })), r = escoger(l, 20, 0);
  que(r.filter((x) => x.tono === "buena").length === 20 && r.filter((x) => x.tono === "mala").length === 20, "caritas: aunque haya más malas, las buenas tienen su lugar completo");
  const alta = db0.prepare("INSERT INTO articulos (id, url, titulo_orig, titulo, tema, calidad, tono, publicado, creado) VALUES (?, ?, ?, ?, 'ia', ?, ?, ?, ?)"), t0 = Date.UTC(2011, 4, 3, 18);
  ["buena", "mala", "", "buena"].forEach((tono, n) => alta.run("li" + n, "https://x.mx/li" + n, "o", `Suceso${n} ocurre${n * 3} lugar${n * 5}`, n === 3 ? 4 : 8, tono, t0 + n * 864e5, t0));
  for (const [nivel, k] of [["a", "2011"], ["m", "2011-05"], ["d", "2011-05-03"]]) { const x = await tramo(env, nivel, k); que(x.length === (nivel === "d" ? 1 : 3) && x[0].e === "b" && x.every((f) => f.k !== "n" || Number.isInteger(f.o)) && (nivel === "d" || x.map((f) => f.e).join("") === "bmn"), `línea ${nivel}: cada noticia trae su carita y su lugar, y no entran las de poca calidad (${JSON.stringify(x.map((f) => f.e))})`); }
  const h = mesesLista([{ k: "n", o: 1, e: "m", d: "2011-05-02", t: "Dos <b>", i: "/foto/b", u: "/n/b" }, { k: "n", o: 0, e: "b", d: "2011-05-01", t: "Uno", i: "/foto/a", u: "/n/a" }, { k: "p", d: "2011-06-01", t: "Tres", u: "/papers/c" }], "2011");
  que(h.indexOf("Junio") < h.indexOf("Mayo") && /lt-f n grande[^>]*>(?:(?!lt-f ).)*href="\/n\/a"/s.test(h) && /data-cora=/.test(h) && !h.includes("Dos <b>"), "lista: del último mes al primero, la que más pesó en grande y sin código suelto");
}
console.warn = calla; console.error = callaE; for (const e of new Set(errores)) mal.push("avisó: " + e);
rmSync(tmp, { recursive: true, force: true });
if (mal.length) { console.error(`✘ orden: ${mal.length} por arreglar\n- ` + mal.join("\n- ")); process.exit(1); }
const p = (o) => Math.round((Object.values(o).reduce((a, b) => a + b, 0) / 4) * 100);
console.log(`✔ orden: cuatro lectores que solo leen; lo suyo en las primeras 30 pasó de ${p(antes)} % a ${p(despues)} %`);
