// RLR · Ricardo López Reyero · prueba de los cruces: corre antes de cada publicación (npm run desplegar) y la detiene si algo quedó suelto.
// Arma la base vacía con las migraciones y camina cada puente en los dos sentidos: si una consulta nombra una tabla o columna que no
// existe, o una entidad no tiene lo suyo, aquí sale. Uso: node herramientas/probar-cruces.mjs
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const raiz = fileURLToPath(new URL("..", import.meta.url)), tmp = mkdtempSync(join(tmpdir(), "cruces-")), mal = [], falla = (t) => mal.push(t);
const entrada = join(tmp, "e.js"), salida = join(tmp, "s.mjs"), cw = join(tmp, "cw.js");
writeFileSync(cw, "export class DurableObject{};export class WorkerEntrypoint{};export class WorkflowEntrypoint{};export const env={};");
writeFileSync(entrada, `import "${raiz}src/sitios.js";export * as M from "${raiz}src/cruces_mapa.js";export * as C from "${raiz}src/cruces.js";export * as R from "${raiz}src/cruces_motor.js";export * as S from "${raiz}src/cruces_sitio.js";export{SECTORES_UNI}from"${raiz}src/unicornios.js";export{TEMAS_PAPERS}from"${raiz}src/papers.js";export{TEMAS_FINOS}from"${raiz}src/temas-finos.js";export{TEMAS}from"${raiz}src/fuentes.js";export{ccDe}from"${raiz}src/paises.js";`);
await build({ entryPoints: [entrada], bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], outfile: salida, logLevel: "error", loader: { ".ttf": "binary", ".wasm": "binary", ".html": "text", ".txt": "text" }, alias: { "cloudflare:workers": cw } });
const { M, C, R, S, SECTORES_UNI, TEMAS_PAPERS, TEMAS_FINOS, TEMAS, ccDe } = await import(salida);

// La base vacía, con lo que dicen las migraciones
const db0 = new DatabaseSync(":memory:"); db0.exec("PRAGMA foreign_keys = OFF");
for (const f of readdirSync(raiz + "migraciones").filter((x) => x.endsWith(".sql")).sort()) try { db0.exec(readFileSync(raiz + "migraciones/" + f, "utf8")); } catch (e) { falla(`migración ${f}: ${e.message}`); }
let consultas = 0;
const listo = (sql, v = []) => ({ bind: (...x) => listo(sql, x), all: async () => { consultas++; return { results: corre(sql, v).map((r) => ({ ...r })) }; }, first: async () => { consultas++; return corre(sql, v)[0] || null; }, run: async () => { consultas++; const x = db0.prepare(sql).run(...args(sql, v)); return { meta: { changes: Number(x.changes) } }; } });
const args = (sql, v) => /\?\d/.test(sql) ? [Object.fromEntries(v.map((x, i) => [String(i + 1), x]).filter(([k]) => sql.includes("?" + k)).map(([k, x]) => ["?" + k, x]))] : v;
const corre = (sql, v) => db0.prepare(sql).all(...args(sql, v));
const env = { DB: { prepare: (s) => listo(s), batch: async (xs) => Promise.all(xs.map((x) => x.run())) }, FABRICA: { sendBatch: async () => {} } };

// 1 · Cada entidad y cada puente, completos
const E = Object.keys(M.ENTIDADES), usadas = new Set(), claves = new Set();
for (const k of E) { const e = M.ENTIDADES[k]; for (const c of ["uno", "varios", "que", "dir", "n", "nombres"]) if (!e[c]) falla(`entidad ${k}: le falta «${c}»`); if (!("paginas" in e) && !["noticia", "historia", "paper", "unicornio", "ronda"].includes(k)) falla(`entidad ${k}: no dice cuáles son sus páginas`); }
for (const p of M.PUENTES) {
  if (claves.has(p.k)) falla(`puente ${p.k}: repetido`); claves.add(p.k); usadas.add(p.de); usadas.add(p.a);
  for (const x of [p.de, p.a, ...(p.por ? [p.por] : [])]) if (!M.ENTIDADES[x]) falla(`puente ${p.k}: no existe la entidad «${x}»`);
  if (!M.TIPOS[p.tipo]) falla(`puente ${p.k}: tipo desconocido`); if (!p.que || (p.de !== p.a && !p.vuelve)) falla(`puente ${p.k}: falta describirlo`);
  if (p.tipo === "directo" && (!p.tabla || !p.cabos)) falla(`puente ${p.k}: es directo y no dice su tabla o sus cabos`); if (p.tipo === "diagonal" && !p.por) falla(`puente ${p.k}: es diagonal y no dice por dónde pasa`);
  if (!p.ida || (p.de !== p.a && !p.vuelta)) falla(`puente ${p.k}: le falta un sentido`);
}
for (const k of E) if (!usadas.has(k)) falla(`entidad ${k}: ningún puente la toca`);

// 2 · Las consultas, sobre la base vacía
const ej = { noticia: "0123456789abcdef01", historia: "vuelo-16-de-starship", medio: "nytimes.com", reportero: "ana", tema: "ia", paper: "x", tpaper: "ia", lugar: "unam", autor: "ana", unicornio: "openai", sector: "ia", pais: "mexico", anio: "2026", fondo: "accel", ronda: "1" };
for (const p of M.PUENTES) for (const rev of p.vuelta ? [false, true] : [false]) for (const id of (rev ? p.a : p.de) === "tema" ? ["ia", "openai"] : [ej[rev ? p.a : p.de]]) await M.caminar(env.DB, p, id, 5, rev).catch((e) => falla(`puente ${p.k} (${rev ? "vuelta" : "ida"}): ${e.message}`));
for (const k of E) await M.ENTIDADES[k].nombres(env.DB, [ej[k]]).catch((e) => falla(`entidad ${k}, nombres: ${e.message}`));
for (const p of M.PUENTES) for (const [c, a] of Object.entries(p.cabos || {})) { const [t, col] = a.split("."); try { db0.prepare(`SELECT 1 FROM ${p.tabla} WHERE NOT EXISTS (SELECT 1 FROM ${t} z WHERE z.${col} = ${p.tabla}.${c})`).all(); } catch (e) { falla(`puente ${p.k}, cabo ${c}: ${e.message}`); } }
const avisos = [], w = console.warn, er = console.error, lg = console.log; console.warn = console.error = (...x) => avisos.push(x.join(" ")); console.log = () => {};
for (const [t, f] of [["apuntar páginas", () => R.apuntarPaginas(env)], ["revisión de la noche", () => R.revisarCruces(env)], ["/cruces", () => S.paginaCruces(env, false)], ["/paises", () => S.rutaPaises(env, new URL("https://x/paises"), false)], ["/paises/japon", () => S.rutaPaises(env, new URL("https://x/paises/japon"), false)], ["api", () => S.apiCruces(env, new URLSearchParams("de=pais&id=mexico"))]]) await f().catch((e) => falla(`${t}: ${e.message}`));
for (let m = 0; m < 60; m += 1) await R.crucesAlDia(env, new Date(Date.UTC(2026, 0, 1, 9, m))).catch((e) => falla(`reloj, minuto ${m}: ${e.message}`));
Object.assign(console, { warn: w, error: er, log: lg }); for (const a of new Set(avisos)) falla("avisó: " + a);

// 3 · Las equivalencias escritas a mano: que apunten a algo que existe y que nada quede suelto
const ps = new Set(), ss = new Set();
for (const [k, x] of Object.entries(C.X)) { if (!TEMAS[k] && !TEMAS_FINOS[k]) falla(`equivalencia «${k}»: no es un tema`); for (const p of C.deP(x)) { ps.add(p); if (!TEMAS_PAPERS[p]) falla(`equivalencia «${k}»: no existe el tema de papers «${p}»`); } for (const s of C.deS(x)) { ss.add(s); if (!SECTORES_UNI.includes(s)) falla(`equivalencia «${k}»: no existe el sector «${s}»`); } if (x.pais && !ccDe(x.pais)) falla(`equivalencia «${k}»: no existe el país «${x.pais}»`); }
for (const s of SECTORES_UNI) if (s !== "Otro" && !ss.has(s)) falla(`el sector «${s}» no tiene tema de noticias`);
const sueltos = Object.keys(TEMAS_PAPERS).filter((t) => !ps.has(t));

// 4 · Que reconozca a cada universidad y no se confunda
const L = (t, dominio) => R.lugaresEn({ titulo: t, dominio }, new Map([["elpais.com", "ES"], ["jornada.com.mx", "MX"]])).join(",");
for (const [t, d, debe] of [["La UAM firma 35 acuerdos con los estudiantes", "jornada.com.mx", "uam"], ["La UAM de Madrid abre un máster", "elpais.com", ""], ["Investigadores de Harvard crean un material", "x.com", "harvard"], ["Lo publicó Harvard Business Review", "x.com", ""], ["Un equipo de la Universidad de Tsinghua", "x.com", ""], ["Un investigador de Tsinghua", "x.com", "tsinghua"], ["Sun Yat-sen fundó la república", "x.com", ""], ["Académicos de la UNAM en México", "x.com", "unam"]]) { const r = L(t, d); if (t.includes("Universidad de Tsinghua") ? r !== "tsinghua" : r !== debe) falla(`universidades: «${t}» dio «${r}» y debía dar «${debe || "ninguna"}»`); }

rmSync(tmp, { recursive: true, force: true });
if (mal.length) { console.error(`✘ cruces: ${mal.length} por arreglar\n- ` + mal.join("\n- ")); process.exit(1); }
console.log(`✔ cruces: ${E.length} entidades, ${M.PUENTES.length} puentes, ${consultas} consultas probadas${sueltos.length ? ` · sin tema de noticias: ${sueltos.join(", ")}` : ""}`);
