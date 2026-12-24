// RLR · Ricardo López Reyero · prueba de los filtros: corre antes de cada publicación y la detiene si algo quedó suelto.
// Arma la base con las migraciones, le pone unas cuantas noticias, papers y empresas inventadas, y a cada lista le hace todas sus
// preguntas: lo que dice cada respuesta («ciencia 3») tiene que ser justo lo que sale al tocarla. Uso: npm run filtros
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const raiz = fileURLToPath(new URL("..", import.meta.url)), tmp = mkdtempSync(join(tmpdir(), "filtros-")), mal = [], falla = (t) => mal.push(t);
const entrada = join(tmp, "e.js"), salida = join(tmp, "s.mjs"), cw = join(tmp, "cw.js");
writeFileSync(cw, "export class DurableObject{};export class WorkerEntrypoint{};export class WorkflowEntrypoint{};export const env={};");
writeFileSync(entrada, `import "${raiz}src/sitios.js";export * as F from "${raiz}src/filtros.js";`);
await build({ entryPoints: [entrada], bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], outfile: salida, logLevel: "error", loader: { ".ttf": "binary", ".wasm": "binary", ".html": "text", ".txt": "text" }, alias: { "cloudflare:workers": cw } });
const { F } = await import(salida);

const db0 = new DatabaseSync(":memory:"); db0.exec("PRAGMA foreign_keys = OFF");
for (const f of readdirSync(raiz + "migraciones").filter((x) => x.endsWith(".sql")).sort()) try { db0.exec(readFileSync(raiz + "migraciones/" + f, "utf8")); } catch { /* las revisa probar-cruces */ }
let consultas = 0;
const args = (sql, v) => /\?\d/.test(sql) ? [Object.fromEntries(v.map((x, i) => ["?" + (i + 1), x]).filter(([k]) => new RegExp("\\" + k + "(?!\\d)").test(sql)))] : v;
const listo = (sql, v = []) => ({ bind: (...x) => listo(sql, x), all: async () => { consultas++; return { results: db0.prepare(sql).all(...args(sql, v)).map((r) => ({ ...r })) }; }, first: async () => { consultas++; const r = db0.prepare(sql).get(...args(sql, v)); return r ? { ...r } : null; } });
const env = { DB: { prepare: (s) => listo(s) } };
const exige = new Map(), forzosas = (t) => exige.get(t) || exige.set(t, db0.prepare(`PRAGMA table_info(${t})`).all().filter((c) => c.notnull && c.dflt_value == null)).get(t);
const mete = (t, o) => { for (const c of forzosas(t)) if (!(c.name in o)) o[c.name] = /INT|REAL/i.test(c.type) ? 1 : ""; const k = Object.keys(o); db0.prepare(`INSERT INTO ${t} (${k.join(",")}) VALUES (${k.map(() => "?").join(",")})`).run(...Object.values(o)); };

// Unas cuantas de cada una, repartidas en todas las respuestas
const HOY = Date.now(), D = 864e5, dia = (n) => new Date(HOY - n * D).toISOString().slice(0, 10), de = (l, i) => l[i % l.length], j = JSON.stringify;
const medios = [["uno.com", "Uno", "US"], ["dos.mx", "Dos · Ciencia", "MX"], ["tres.es", "Tres", "ES"]];
medios.forEach(([dominio, nombre, pais]) => { mete("medios", { dominio, nombre, pais, cambiado: 1 }); });
for (const g of ["independientes", "asia"]) medios.forEach(([d, n], i) => { if ((g === "asia") === (i === 1)) mete("medios_candidatos", { dominio: d, nombre: n, aceptado: 1, grupo: g }); });
mete("reporteros", { id: "ana", nombre: "Ana Ruiz", total: 9, creado: 1, cambiado: 1 }); mete("reporteros", { id: "luis", nombre: "Luis Mora", total: 9, creado: 1, cambiado: 1 });
mete("fondos", { id: "accel", llave: "accel", nombre: "Accel" }); mete("fondos", { id: "yc", llave: "yc", nombre: "Y Combinator (YC)" });
mete("unicornios", { id: "openai", llave: "openai", empresa: "OpenAI", estado: "listo", fecha: "2019-07-22", usd: 1e9, pais: "Estados Unidos", sector: "IA", fundada: 2015, creado: 1, frase: "Hace IA" });
for (let i = 0; i < 60; i++) {
  const id = String(i).padStart(18, "a"), m = de(medios, i), t = HOY - [0.01, 3, 12, 45, 200, 500, 900][i % 7] * D;
  mete("articulos", { id, url: "https://x.com/" + i, titulo_orig: "t", titulo: `México y OpenAI: nota ${i}${i % 4 ? "" : " volcán"}`, resumen: "r", dominio: m[0], fuente: m[1], tema: de(["ia", "ciencia", "mexico", "deportes"], i), tono: de(["buena", "mala", "neutra", ""], i), calidad: i % 10, publicado: Math.round(t), creado: HOY, importante: i % 3 ? j({ puntos: ["a"] }) : null });
  db0.prepare("INSERT INTO articulos_fts (rowid, titulo, resumen, fuente) SELECT rowid, titulo, resumen, fuente FROM articulos WHERE id = ? AND NOT EXISTS (SELECT 1 FROM articulos_fts WHERE rowid = articulos.rowid AND articulos_fts MATCH 'nota')").run(id);
  mete("notas_reportero", { art: id, reportero: de(["ana", "luis"], i), dominio: m[0] }); if (i % 5 === 0) mete("notas_reportero", { art: id, reportero: de(["luis", "ana"], i), dominio: m[0] });
  mete("fondo_noticias", { fondo: "accel", art: id, t }); mete("unicornio_noticias", { uni: "openai", art: id, t }); mete("lugar_noticias", { lugar: "harvard", art: id, t }); mete("paper_noticias", { paper: "p0", art: id, t: Math.round(t) }); mete("asunto_notas", { art: id, asunto: 1, t: Math.round(t) }); mete("etiquetas", { art: id, etiqueta: "robots" });
  const lug = i % 2 ? ["Harvard", "UNAM"] : ["Harvard"], areas = ["Física", "Química", "Biología"];
  mete("papers", { id: "p" + i, openalex: "W" + i, doi: "10.1/" + i, dia: dia(i % 9 + 2), orden: 1, titulo_orig: "Cells " + i, titulo: "Células " + i, revista: de(["Nature", "Science", "Cell, Reports"], i), fecha: dia(i * 13), area: de(areas, i), lugares: j(lug), etiquetas: j(["ia"]), estado: "listo", canal: i % 3 ? "mexico" : "top", mexico: i % 2, trozos: i % 4 ? 0 : 3, puntos: i, dinero_nivel: i % 6 ? 0 : 1, creado: 1 });
  db0.prepare("INSERT OR IGNORE INTO papers_fts (rowid, titulo, titulo_orig, autores, revista, claves) SELECT rowid, titulo, titulo_orig, autores, revista, claves FROM papers WHERE id = ?").run("p" + i);
  for (const t2 of i % 2 ? ["ia", "genetica"] : ["ia"]) mete("papers_tema", { tema: t2, id: "p" + i, dia: dia(3) });
  mete("papers_autores", { paper: "p" + i, slug: "ana-ruiz", nombre: "Ana Ruiz", orden: 0 }); if (i) mete("papers_citas", { paper: "p0", n: i, doi: "10.1/" + i }); mete("papers_citas", { paper: "p" + i, n: 99, doi: "10.1/0" });
  mete("papers_archivo", { clave: "doi:" + i, doi: "10.1/" + i, titulo: "Cells " + i, revista: de(["Nature", "Science"], i), fecha: dia(i * 13), dia: dia(3), lugares: j(lug), paper: i % 3 ? null : "p" + i, creado: 1 }); mete("papers_lugar", { lugar: "harvard", clave: "doi:" + i, dia: dia(3) });
  mete("unicornios", { id: "u" + i, llave: "u" + i, empresa: "Empresa " + i, frase: "Hace cosas de energía", estado: "listo", fecha: i % 5 ? dia(i * 40) : "2019-07-22", usd: de([1e9, 3e9, 6e9, 2e10], i), pais: de(["México", "México y Chile", "Estados Unidos"], i), sector: de(["IA", "Salud y biotecnología", "Espacio y defensa"], i), fundada: de([2017, 2012, 1990, null], i), destino: de(["", "bolsa", "adquirida", "cerro"], i), creado: 1 });
  mete("unicornio_fondos", { unicornio: "u" + i, fondo: "accel", lidera: i % 4 ? 0 : 1 }); if (i % 2) mete("unicornio_fondos", { unicornio: "u" + i, fondo: "yc", lidera: 0 });
  mete("rondas", { id: i + 1, tipo: "ronda", empresa: "Empresa " + i, llave: "u" + i, pais: de(["México", "Estados Unidos"], i), sector: de(["IA", "Energía"], i), etapa: de(["Semilla", "Serie A", "Sin decir"], i), usd: i * 1e6, fecha: dia(i * 9) }); mete("ronda_fondos", { ronda: i + 1, fondo: "accel", lidera: i % 3 });
}

const ID = { medio: "uno.com", tema: "ia", tema_corto: "ia", fino: "openai", fino_corto: "openai", etiqueta: "robots", reportero: "ana", fondo: "accel", empresa: "openai", empresa_corta: "openai", lugar: "harvard", estudio: "p0", historia: "0".padStart(18, "a"), pais: "MX", independientes: "independientes", asia_tec: "asia", asia_mas: "asia", busca: "nota", universidad: "harvard", autor: "ana-ruiz", mexico: "mx", dinero: "si", ptema: "ia", ptemas: "ia,genetica", apoya: "p0", citan: "p0", firman: "p0", ppais: "MX", pbusca: "células", invirtio: "accel", unipais: "MX", unianio: "2019", unisector: "ia", unicos: "u0", ubusca: "energía", rondas: "accel", archivo: "todo", archivo_lugar: "harvard" };
const pide = async (de2, o = {}) => F.filtrar(env, new URL("https://x/filtro?" + new URLSearchParams({ de: de2, id: ID[de2], ...o })));
const er = console.error, w = console.warn, avisos = []; console.error = console.warn = (...x) => avisos.push(x.join(" "));
let preguntas = 0, respuestas = 0;
for (const de2 of Object.keys(F.LISTAS)) {
  if (!ID[de2]) { falla(`${de2}: falta su ejemplo en esta prueba`); continue; }
  try {
    const r = await pide(de2); if (!r) { falla(`${de2}: no reconoce «${ID[de2]}»`); continue; }
    if (!r.total) { falla(`${de2}: no sale nada`); continue; }
    if (!r.html.includes("<")) falla(`${de2}: no pinta sus fichas`); if (r.mas !== r.total > 24) falla(`${de2}: «Ver más» no cuadra`);
    if (r.mas) { const r2 = await pide(de2, { p: 2 }); if (!r2.html || r2.html === r.html) falla(`${de2}: la segunda vuelta repite`); }
    if (r.grupos.length < 2) falla(`${de2}: casi no tiene qué preguntar`);
    for (const g of r.grupos) { preguntas++; const vistos = new Set();
      for (const [v, t, n] of g.ops) { respuestas++; if (!t || /undefined|null/.test(t)) falla(`${de2} · ${g.k} · ${v}: sin nombre`); if (vistos.has(v)) falla(`${de2} · ${g.k} · ${v}: repetida`); vistos.add(v);
        const x = await pide(de2, { [g.k]: v }); if (!x) { falla(`${de2} · ${g.k} · ${v}: no contesta`); continue; } if (n != null && x.total !== n) falla(`${de2} · ${g.k} · ${v}: dice ${n} y salen ${x.total}`); if (g.k === "orden" && x.total !== r.total) falla(`${de2} · orden ${v}: cambia cuántas hay`);
        const y = await pide(de2, { [g.k]: v, solo: 1 }); if (y.html != null || y.total !== x.total) falla(`${de2} · ${g.k} · ${v}: la cuenta rápida no cuadra`); }
      // Dos respuestas de la misma pregunta suman (o se cruzan, si son marcas); con otra pregunta encima, los números siguen siendo ciertos
      if (!g.uno && g.ops.length > 1) { const [a, b] = g.ops, s = g.sep || ",", x = await pide(de2, { [g.k]: a[0] + s + b[0] }); if (g.k !== "marca" && (x.total < Math.max(a[2], b[2]) || x.total > a[2] + b[2])) falla(`${de2} · ${g.k}: dos juntas dan ${x.total}`);
        for (const h of (await pide(de2, { [g.k]: a[0], solo: 1 })).grupos.filter((z) => z.k !== g.k && z.k !== "orden")) for (const [v, , n] of h.ops.slice(0, 3)) { const z = await pide(de2, { [g.k]: a[0], [h.k]: v, solo: 1 }); if (z.total !== n) falla(`${de2} · ${g.k}+${h.k} · ${v}: dice ${n} y salen ${z.total}`); } } }
    const sin = (F.LISTAS[de2].sin || "").split(" "); if (!sin.includes("q")) { const q = await pide(de2, { q: "zzzz" }); if (q.total) falla(`${de2}: buscar «zzzz» encuentra ${q.total}`); }
    const raro = await pide(de2, { tema: "' OR 1=1 --", cuando: "1; DROP", marca: "x", orden: "nada", hoy: "constructor" }); if (!raro) falla(`${de2}: truena con basura en la liga`);
  } catch (e) { falla(`${de2}: ${e.message}`); }
}
for (const [de2, id] of [["nada", "x"], ["tema", "inventado"], ["pais", "ZZ"], ["constructor", "x"], ["medio", ""]]) if (await F.filtrar(env, new URL("https://x/filtro?" + new URLSearchParams({ de: de2, id })))) falla(`«${de2}» con «${id}» no debería contestar`);
console.error = er; console.warn = w; for (const a of new Set(avisos)) falla("avisó: " + a);

// Que cada botón puesto en una página tenga su lista, y cada lista su botón
const src = readdirSync(raiz + "src").filter((x) => x.endsWith(".js") && !x.startsWith("filtros")).map((x) => readFileSync(raiz + "src/" + x, "utf8")).join("\n");
for (const de2 of Object.keys(F.LISTAS)) if (!src.includes(`"${de2}"`)) falla(`${de2}: ninguna página la usa`);
for (const [, de2] of src.matchAll(/(?:caja|boton)\("([a-z_]+)"/g)) if (!F.LISTAS[de2]) falla(`una página pide «${de2}» y no existe`);

rmSync(tmp, { recursive: true, force: true });
if (mal.length) { console.error(`✘ filtros: ${mal.length} por arreglar\n- ` + mal.slice(0, 40).join("\n- ")); process.exit(1); }
console.log(`✔ filtros: ${Object.keys(F.LISTAS).length} listas, ${preguntas} preguntas y ${respuestas} respuestas; ${consultas} consultas probadas`);
