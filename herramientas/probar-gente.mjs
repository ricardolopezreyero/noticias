// RLR · Ricardo López Reyero · Prueba de la lista de cada persona: se junta sola, no mezcla homónimos, no publica a particulares y su página sale completa
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite"; import { readFileSync } from "node:fs"; import { registerHooks } from "node:module";
registerHooks({ load(u, c, n) { return /\.(wasm|ttf|html|txt|css|md)$/.test(u) || u.startsWith("cloudflare:") ? { format: "module", shortCircuit: true, source: "export default {};export const EmailMessage={},WorkerEntrypoint=class{},DurableObject=class{}" } : n(u, c); }, resolve(e, c, n) { return e.startsWith("cloudflare:") ? { url: e, shortCircuit: true } : n(e, c); } });
const G = await import("../src/gente.js"), P = await import("../src/personas.js"), sql = readFileSync(new URL("../migraciones/0086_gente.sql", import.meta.url), "utf8"); console.warn = () => {};
const d = new DatabaseSync(":memory:");
d.exec(`CREATE TABLE articulos (id TEXT PRIMARY KEY, url TEXT, titulo_orig TEXT, desc_orig TEXT, imagen TEXT, fuente TEXT, dominio TEXT, idioma TEXT, tema_medio TEXT, publicado INTEGER, creado INTEGER, clave TEXT, titulo TEXT, resumen TEXT, tema TEXT, tono TEXT, calidad INTEGER, pais TEXT, origen TEXT, autor_rev INTEGER, etiquetas TEXT);
CREATE VIRTUAL TABLE articulos_fts USING fts5(titulo_orig, desc_orig, titulo, resumen, content='articulos', tokenize="unicode61 remove_diacritics 2");
CREATE TABLE menciones (clave TEXT, art TEXT, vale INTEGER, historia TEXT, creado INTEGER, PRIMARY KEY (clave, art)); CREATE TABLE seguidas (quien TEXT, clave TEXT, nombre TEXT, creado INTEGER, PRIMARY KEY (quien, clave)); CREATE TABLE vigiladas (clave TEXT PRIMARY KEY, nombre TEXT, revisada INTEGER, sembrada INTEGER);
CREATE TABLE etiquetas (art TEXT, etiqueta TEXT, orden INTEGER, PRIMARY KEY (art, etiqueta)); CREATE TABLE marcas (k TEXT PRIMARY KEY, v TEXT); CREATE TABLE cruces_paginas (u TEXT PRIMARY KEY, e TEXT, creada INTEGER, avisada INTEGER); CREATE TABLE afinidad (quien TEXT, art TEXT, voto INTEGER, visto INTEGER, clic INTEGER)`); d.exec(sql);
// Aquí, como en la base de verdad, los parámetros ?1 se pueden repetir
const s = (t, a = []) => { const corre = (m) => { const q = d.prepare(t); if (/\?\d/.test(t)) { const n = Math.max(...[...t.matchAll(/\?(\d+)/g)].map((x) => +x[1]), a.length); return q[m](...Array.from({ length: n }, (_, i) => a[i] ?? null)); } return q[m](...a); }; return { bind: (...x) => s(t, x), first: async () => corre("get") ?? null, all: async () => ({ results: corre("all") }), run: async () => ({ meta: { changes: Number(corre("run").changes) } }) }; };
const env = { DB: { prepare: (t) => s(t), batch: async (l) => { const r = []; for (const x of l) r.push(await x.run()); return r; } }, DEEPSEEK_API_KEY: "x", sinSuplente: true }, uno = (q, ...a) => d.prepare(q).get(...a), DIA = 864e5;
const T = Date.parse("2026-12-29T18:00:00Z"), ver = (r) => G.sitioGente(env, new URL("https://x.test" + r), false), f = (dias) => new Date(T - dias * DIA).toISOString().slice(0, 19);

// Medios de mentira: un comunicado repetido, un homónimo, una nota que solo la nombra en el texto y una donde no sale
const wp = { "www.zocalo.com.mx": [["a1", 3, "Manolo Jiménez inaugura un hospital de 90 camas en Piedras Negras", "El gobernador entregó la obra."], ["a2", 40, "Avanza la obra del periférico", "Lo dijo el gobernador.", "El gobernador Manolo Jiménez Salinas recorrió la obra."], ["a3", 41, "Manolo gana la liga de barrio", "El futbolista celebró."]],
  "elheraldodesaltillo.mx": [["b1", 3, "Manolo Jiménez inaugura un hospital de 90 camas en Piedras Negras", "Entregó la obra."], ["b2", 70, "Manolo Jiménez, chef de Sevilla, abre restaurante", "Cocina andaluza."]], "noticiasnrt.com": Array.from({ length: 9 }, (_, i) => ["c" + i, 100 + i * 20, `Manolo Jiménez anuncia la obra número ${i + 1}`, "Será en Saltillo."]) };
let editor, pide = [];
globalThis.fetch = async (u, o) => {
  u = String(u); if (o?.body) { const m = JSON.parse(o.body).messages; return Response.json({ choices: [{ message: { content: JSON.stringify(editor(m[0].content, m[1].content)) } }], usage: {} }); }
  const x = new URL(u); pide.push(x.hostname); if (!x.pathname.startsWith("/wp-json")) return new Response("", { status: 404 });
  const q = x.searchParams.get("search"), l = q === "Manolo Jiménez" ? wp[x.hostname] || [] : q === "Ana Pérez Gil" && x.hostname === "www.zocalo.com.mx" ? [["z1", 5, "Ana Pérez Gil gana concurso", "Vive en Torreón."]] : [];
  return Response.json(l.map(([k, dias, t, e, c]) => ({ link: `https://${x.hostname}/${k}`, date_gmt: f(dias), title: { rendered: t }, excerpt: { rendered: `<p>${e}</p>` }, content: { rendered: `<p>${c || e}</p>` } })), { headers: { "x-wp-total": String(l.length) } });
};
const M = "manolo jimenez salinas"; await P.seguir(env, { id: "u1" }, "Manolo Jiménez", 25);
assert.equal(uno("SELECT nombre FROM seguidas WHERE quien = 'u1'").nombre, "Manolo Jiménez Salinas", "la forma corta lleva a su nombre correcto"); assert.equal(uno("SELECT clave FROM seguidas").clave, M);
await G.jalar(env, T); assert.equal(uno("SELECT COUNT(*) n FROM menciones WHERE clave = ? AND vale = 1", M).n, 13); assert.equal(uno("SELECT COUNT(*) n FROM articulos WHERE url LIKE '%/a3'").n, 0, "un tal Manolo no es él");
assert.equal(uno("SELECT m.peso FROM menciones m JOIN articulos a ON a.id = m.art WHERE a.url LIKE '%/a2'").peso, 1); assert.ok(uno("SELECT creado, publicado FROM articulos WHERE url LIKE '%/c8'").creado < T - 200 * DIA, "lo viejo no entra como nuevo");
// El editor: a uno le inventa una cifra (se queda el titular del medio) y dice cuál es otra persona
editor = (sis, txt) => ({ n: [...txt.matchAll(/^(\d+)\. \[[^\]]+\] (.*?) — /gm)].map(([, i, t]) => [+i, /número 3/.test(t) ? "Manolo Jiménez anuncia 500 obras más" : "Titular nuestro: " + t, "Resumen nuestro.", "mexico", "neutra", "politica", /chef/.test(t) ? 0 : 1]) });
assert.equal(await G.redactar(env), 12, "el comunicado repetido se redacta una sola vez"); assert.equal(uno("SELECT COUNT(*) n FROM gente_cola").n, 0);
assert.equal(uno("SELECT m.vale FROM menciones m JOIN articulos a ON a.id = m.art WHERE a.url LIKE '%/b2'").vale, 0); assert.ok(!/500/.test(uno("SELECT titulo FROM articulos WHERE url LIKE '%/c2'").titulo)); assert.equal(uno("SELECT MAX(calidad) c FROM articulos").c, 4, "no compiten con las noticias del día");
await G.contar(env, T); assert.equal(uno("SELECT notas FROM gente WHERE clave = ?", M).notas, 12); assert.ok(uno("SELECT 1 FROM cruces_paginas WHERE u = '/personas/manolo-jimenez-salinas'"));
// Si su nombre no viene en el extracto, el editor no la puede quitar ni ponerle su nombre
d.exec("UPDATE articulos SET titulo = NULL WHERE url LIKE '%/a2'"); await G.encolar(env.DB, M, [uno("SELECT id FROM articulos WHERE url LIKE '%/a2'").id]).run();
{ const antes = editor; let vio = ""; editor = (sis, txt) => { vio = txt; return { n: [[0, "Manolo Jiménez inaugura una obra que nadie contó", "Resumen.", "mexico", "neutra", "politica", 0]] }; }; await G.redactar(env); editor = antes; const a = uno("SELECT m.vale, a.titulo, a.titulo_orig FROM menciones m JOIN articulos a ON a.id = m.art WHERE a.url LIKE '%/a2'"); assert.match(vio, /\(sin su nombre\)/); assert.equal(a.vale, 1, "la mención de paso se queda"); assert.equal(a.titulo, a.titulo_orig, "no se le atribuye lo que la nota no dice"); }
// Su página
let h = await (await ver("/personas/manolo-jimenez-salinas")).text(); assert.ok(h.includes('rel="canonical" href="https://noticias.capitaltorreon.com/personas/manolo-jimenez-salinas"') && h.includes("index,follow")); assert.equal(h.match(/<li class="ap-una g-una"/g).length, 11); assert.match(h, /También en <a[^>]*>(El Heraldo|Periódico)/); assert.ok(!h.includes("chef") && !h.includes("u1"));
h = await (await ver("/personas/manolo-jimenez-salinas/2026-12")).text(); assert.ok(h.includes("diciembre de 2026") && h.includes("noindex"), "un mes con una sola nota no pide indexarse"); assert.equal((await ver("/personas/manolo-jimenez-salinas/2019-01")).status, 302); assert.equal((await ver("/personas/manolo-jimenez")).headers.get("location"), "https://x.test/personas/manolo-jimenez-salinas");
h = await (await ver("/personas/manolo-jimenez-salinas?en=titular")).text(); assert.equal(h.match(/<li class="ap-una g-una"/g).length, 10, "solo donde sale en el titular"); assert.ok(h.includes("noindex"));
// Los homónimos: el nombre corto que muchos comparten no decide a quién sigue alguien, y «Juan Carlos» no es «Carlos»
{ const g = { formas: ["carlos villarreal"], cortos: [], ajenas: ["juan carlos villarreal"] }; assert.equal(G.pesoEn(g, { titulo: "Habla Juan Carlos Villarreal" }), 0); assert.equal(G.pesoEn(g, { titulo: "Carlos Villarreal y Juan Carlos Villarreal se reúnen" }), 3); }
// Lo que ya estaba en casa también se pesa por su titular
{ const id = uno("SELECT a.id FROM articulos a JOIN menciones m ON m.art = a.id WHERE a.url LIKE '%/a1'").id; d.exec(`UPDATE menciones SET peso = 2 WHERE art = '${id}'`); assert.equal(await G.repesar(env.DB, { clave: M, formas: ["manolo jimenez"], cortos: ["manolo"] }), 1); assert.equal(uno("SELECT peso FROM menciones WHERE art = ?", id).peso, 3); }
// La gráfica: cada mes con su nombre, su cuenta y su liga a la lista
h = await (await ver("/personas/manolo-jimenez-salinas")).text(); assert.match(h, /<a class="gb-mes[^"]*" href="\/personas\/manolo-jimenez-salinas\/2026-12#notas" data-d="Diciembre de 2026: \d+ noticias?, \d+ con su nombre en el titular"/); assert.ok(h.includes('id="notas"') && h.includes('<b class="gb-anio">2026</b>'));
const mapa = await G.mapaGente(env); assert.ok(mapa.includes("/personas/manolo-jimenez-salinas<")); assert.ok((await (await ver("/personas")).text()).includes("Gobernador de Coahuila"));
// Un particular: su lista existe para quien la sigue, pero no tiene página ni aunque el editor se equivoque
await P.seguir(env, { id: "u1" }, "Ana Pérez Gil", 25); await G.jalar(env, T); editor = () => ({ nombre: "Ana Pérez Gil", formas: ["ana perez gil"], cargo: "", bio: "", una: true, publica: true }); await G.conocer(env, T); await G.contar(env, T);
assert.deepEqual({ ...uno("SELECT publica, slug, notas FROM gente WHERE clave = 'ana perez gil'") }, { publica: 0, slug: null, notas: 1 }); assert.equal(await ver("/personas/ana-perez-gil"), null); assert.ok(!(await (await ver("/personas")).text()).includes("Ana Pérez")); assert.ok(!(await G.mapaGente(env)).includes("ana-perez"));
assert.equal(G.esPublica({ publica: true, una: true }, 8, 3), true); assert.equal(G.esPublica({ publica: false, una: true }, 900, 9), false); assert.equal(G.esPublica({ publica: true, una: false }, 900, 9), false);
assert.equal(G.conAcentos("torres cofino", "Marcelo Torres Cofiño"), "Torres Cofiño");
// Su campana, y el tablero
await P.avisarDe(env, "u1", M, 0); const l = await P.seguidasDe(env, "u1"), m = l.find((x) => x.clave === M); assert.deepEqual([m.aviso, m.slug, m.notas], [0, "manolo-jimenez-salinas", 12]); assert.equal(l.find((x) => x.clave !== M).slug, null);
assert.ok(!pide.some((x) => /vanguardia|elsiglo/.test(x)));
console.log("✔ la lista de cada persona: se junta, no mezcla homónimos y no publica a particulares");
