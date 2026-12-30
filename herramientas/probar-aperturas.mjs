// RLR · Ricardo López Reyero · Prueba de las empresas nuevas de Torreón: la página, el CSV y la vigilancia (nada sin fuente, sin repetidos, cada año aparte)
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite"; import { readFileSync } from "node:fs"; import { registerHooks } from "node:module";
registerHooks({ load(u, c, n) { return /\.(wasm|ttf|html|txt|css|md)$/.test(u) || u.startsWith("cloudflare:") ? { format: "module", shortCircuit: true, source: "export default {};export const EmailMessage={},WorkerEntrypoint=class{},DurableObject=class{}" } : n(u, c); }, resolve(e, c, n) { return e.startsWith("cloudflare:") ? { url: e, shortCircuit: true } : n(e, c); } });
const A = await import("../src/aperturas.js"), sql = readFileSync(new URL("../migraciones/0085_aperturas.sql", import.meta.url), "utf8"); console.warn = () => {};
const d = new DatabaseSync(":memory:"); d.exec(sql);
const s = (t, a = []) => ({ bind: (...x) => s(t, x), first: async () => d.prepare(t).get(...a) ?? null, all: async () => ({ results: d.prepare(t).all(...a) }), run: async () => d.prepare(t).run(...a) });
const env = { DB: { prepare: (t) => s(t), batch: async (l) => { for (const x of l) await x.run(); } }, DEEPSEEK_API_KEY: "x", sinSuplente: true }, uno = (q, ...a) => d.prepare(q).get(...a);
const ver = (r) => A.sitioAperturas(env, new URL("https://x.test" + r), false);

// La página y el CSV
let h = await (await ver("/empresas-nuevas-torreon")).text(), N = uno("SELECT COUNT(*) n FROM aperturas").n;
assert.equal(h.match(/class="ap-una"/g).length, N); assert.ok(h.includes('rel="canonical" href="https://noticias.capitaltorreon.com/empresas-nuevas-torreon/2026"'));
assert.equal(await ver("/empresas-nuevas-torreon/2031"), null); assert.equal(await ver("/empresas-nuevas-torreonx"), null);
const c = await ver("/empresas-nuevas-torreon/2026.csv"), t = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await c.arrayBuffer());
assert.ok(t.startsWith("\ufeffZona,Municipio,Fecha")); assert.match(c.headers.get("content-disposition"), /empresas-nuevas-torreon-2026\.csv/); assert.equal(t.trim().split("\r\n").length, N + 1);
assert.ok(A.hojaCsv([{ empresa: "=HYPERLINK(1)" }]).includes("'=HYPERLINK"));
for (const x of d.prepare("SELECT * FROM aperturas").all()) { assert.ok(A.MUNICIPIOS.includes(x.municipio), x.id); assert.ok(x.titular.length < 110 && x.resumen && x.donde && /^https/.test(x.liga), x.id); assert.ok(!/escuela/i.test(x.titular + x.resumen + x.donde), x.id); }

// La vigilancia, con un editor de mentira
let sacar, revisar; globalThis.fetch = async (u, o) => { const m = JSON.parse(o.body).messages; return Response.json({ choices: [{ message: { content: JSON.stringify(/Revisas la lista/.test(m[0].content) ? revisar(m[1].content) : sacar(m[1].content)) } }], usage: {} }); };
const T = Date.parse("2027-01-18T14:40:00Z"), nota = (url, titulo, texto, publicado = T) => ({ url, titulo, texto, medio: "Medio", publicado }), si = (misma = "") => () => ({ casos: [1, 2, 3].map((n) => ({ n, va: true, misma })) });
const caso = (x) => ({ n: 1, empresa: "Tacos Zeta", estado: "Abierta", municipio: "Torreón", giro: "Restaurantes", titular: "Tacos Zeta abre en la Colón", resumen: "La taquería abrió con 20 empleos en la calzada Colón.", donde: "Taquería, calzada Colón", empleos: "20", inversion: "", abre: "", fecha: "2027-01-17", tipo_fecha: "apertura", frase: "Tacos Zeta abrió el 17 de enero", ...x });
const zeta = nota("https://m.test/1", "Abre taquería en Torreón", "Tacos Zeta abrió el 17 de enero en la calzada Colón con 20 empleos.");
sacar = () => ({ empresas: [caso()] }); revisar = si();
let r = await A.vigilarAperturas(env, { ahora: T, notas: [zeta] }); assert.equal(r.nuevas.length, 1); assert.equal(uno("SELECT anio FROM aperturas WHERE id = 'tacos-zeta-2027'").anio, 2027);
assert.ok((await (await ver("/empresas-nuevas-torreon")).text()).includes("Torreón 2026:"), "con una sola empresa, enero sigue enseñando 2026");
assert.ok((await (await ver("/empresas-nuevas-torreon/2027")).text()).includes("Tacos Zeta"));
// Lo que inventa el editor no entra: cifra, frase o empresa que la nota no trae
for (const x of [{ resumen: "La taquería abrió con 500 empleos en la Colón." }, { frase: "Una frase que nadie escribió aquí" }, { empresa: "Otra Marca" }, { municipio: "Saltillo" }]) assert.equal(A.revisa(caso(x), zeta), null);
assert.equal(A.revisa(caso({ empleos: "900", fecha: "2027-01-03" }), zeta).empleos, ""); assert.equal(A.revisa(caso({ fecha: "2027-01-03" }), zeta).tipo_fecha, "nota");
// Anunciada en 2026 que abre en 2027: entra al año nuevo y la vieja lo dice; contarlo otra vez no la repite
const cap = (u) => nota(u, "Capeltic abre en la Ibero Torreón", "Capeltic abrió hoy su cafetería en la Ibero Torreón."); sacar = () => ({ empresas: [caso({ empresa: "Capeltic", titular: "Capeltic abre en la Ibero", resumen: "La cafetería ya atiende en la Ibero Torreón.", donde: "Cafetería, Ibero Torreón", empleos: "", fecha: "", tipo_fecha: "nota", frase: "Capeltic abrió hoy su cafetería" })] }); revisar = si("capeltic-2026");
r = await A.vigilarAperturas(env, { ahora: T, notas: [cap("https://m.test/2")] }); assert.equal(r.nuevas[0].id, "capeltic-2027"); assert.match(uno("SELECT abre FROM aperturas WHERE id = 'capeltic-2026'").abre, /^Ya abrió, el 18 de enero de 2027/);
r = await A.vigilarAperturas(env, { ahora: T, notas: [cap("https://m.test/3")] }); assert.equal(r.nuevas.length, 0);
// Anunciada que abre el mismo año: cambia en su lugar
const T6 = Date.parse("2026-12-30T14:40:00Z"); sacar = () => ({ empresas: [caso({ empresa: "Rex-Land Adventure", titular: "Rex-Land abre sus puertas", resumen: "El restaurante de dinosaurios ya abrió en Almanara.", donde: "Restaurante, Almanara", empleos: "", fecha: "", tipo_fecha: "nota", frase: "Rex-Land abrió en Almanara" })] }); revisar = si("rex-land-adventure-2026");
r = await A.vigilarAperturas(env, { ahora: T6, notas: [nota("https://m.test/4", "Rex-Land abre", "Rex-Land abrió en Almanara, Torreón.", T6)] }); assert.deepEqual([r.nuevas.length, uno("SELECT estado FROM aperturas WHERE id = 'rex-land-adventure-2026'").estado], [0, "Abierta"]);
// Si el editor no contesta, la nota se queda para la siguiente vuelta; si el segundo lector dice que no, no entra
sacar = () => ({}); await A.vigilarAperturas(env, { ahora: T, notas: [nota("https://m.test/5", "x", "Torreón")] }); assert.equal(uno("SELECT 1 FROM aperturas_vistas WHERE url = 'https://m.test/5'"), undefined);
sacar = () => ({ empresas: [caso({ empresa: "Zeta Dos" })] }); revisar = () => ({ casos: [{ n: 1, va: false }] }); r = await A.vigilarAperturas(env, { ahora: T, notas: [nota("https://m.test/6", "Zeta Dos en Torreón", zeta.texto)] }); assert.equal(r.nuevas.length, 0);
assert.equal(await A.aperturasAlDia(env, new Date("2027-01-18T14:41:00Z")), null);
console.log(`✔ empresas nuevas de Torreón: ${N} de 2026, CSV y vigilancia`);
