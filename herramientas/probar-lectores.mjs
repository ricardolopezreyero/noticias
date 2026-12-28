// RLR · Ricardo López Reyero · Prueba del correo diario: nadie entra sin confirmar, a lo más uno al día, sin repetidos, con límites y con freno
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite"; import { readFileSync } from "node:fs"; import { registerHooks } from "node:module";
registerHooks({ load(u, c, n) { return /\.(wasm|ttf|html|txt|css|md)$/.test(u) || u.startsWith("cloudflare:") ? { format: "module", shortCircuit: true, source: "export default {};export const EmailMessage={},WorkerEntrypoint=class{},DurableObject=class{}" } : n(u, c); }, resolve(s, c, n) { return s.startsWith("cloudflare:") ? { url: s, shortCircuit: true } : n(s, c); } });
const L = await import("../src/lectores.js"), sql = readFileSync(new URL("../migraciones/0084_lectores.sql", import.meta.url), "utf8"); console.warn = console.error = () => {};
const MIN = 60000, DIA = 864e5, T0 = Date.parse("2027-01-11T09:00:00-06:00"), PM = Date.parse("2027-01-11T15:33:00-06:00");
function base() {
  const d = new DatabaseSync(":memory:"); d.exec(sql); d.exec(`CREATE TABLE suscripciones (quien TEXT, tipo TEXT, clave TEXT, nombre TEXT, frecuencia TEXT, activa INTEGER DEFAULT 1, creado INTEGER, cambiado INTEGER, visto INTEGER, enviado INTEGER, PRIMARY KEY (quien, tipo, clave));
    CREATE TABLE articulos (id TEXT, titulo TEXT, titulo_orig TEXT, fuente TEXT, dominio TEXT, url TEXT, publicado INTEGER, creado INTEGER, tema TEXT, importante TEXT, foto_v INTEGER, imagen TEXT, calidad INTEGER, tono TEXT); CREATE TABLE afinidad (quien TEXT, art TEXT, puntaje INTEGER, fino INTEGER); CREATE TABLE notas_reportero (art TEXT, reportero TEXT)`);
  const DE = ["Banxico baja la tasa", "Tesla abre planta", "Nvidia presenta chip", "Bimbo compra rival", "Cemex vende activos", "Femsa crece ventas", "Pemex paga deuda"];
  for (let k = 0; k < 40; k++) DE.forEach((t, i) => { const id = `n${k}x${i}`, p = T0 - 6 * 36e5 + k * DIA; d.prepare("INSERT INTO articulos VALUES (?,?,?,'Medio','m.test','https://m.test/a',?,?,'negocios',?,2,'',8,'buena')").run(id, `${t} ${k}`, t, p, p, JSON.stringify({ porque: "Cambia lo que pagan las empresas y las personas en todo el país." })); d.prepare("INSERT INTO afinidad VALUES ('portada',?,90,90)").run(id); if (i === 0 && k % 2 === 0) d.prepare("INSERT INTO notas_reportero VALUES (?, 'ana-paz')").run(id); });
  const s = (t, a = []) => ({ bind: (...x) => s(t, x), first: async () => d.prepare(t).get(...a) ?? null, all: async () => ({ results: d.prepare(t).all(...a) }), run: async () => ({ meta: { changes: Number(d.prepare(t).run(...a).changes) } }) });
  return { d, prepare: (t) => s(t), batch: async (l) => { for (const x of l) await x.run(); } };
}
function resend({ evento = () => "delivered", falla = () => 0 } = {}) {
  const S = [], claves = new Map(); let n = 0;
  globalThis.fetch = async (u, o = {}) => {
    if (o.method !== "POST") return Response.json({ last_event: evento(Number(new URL(u).pathname.split("/e")[2])) });
    const k = o.headers["idempotency-key"], b = JSON.parse(o.body); if (claves.has(k)) { assert.equal(claves.get(k).cuerpo, o.body, "misma clave, mismo correo"); return Response.json({ id: claves.get(k).id }); }
    const f = falla(++n); if (f === 500) return new Response("{}", { status: 500 });
    S.push({ a: b.to[0], s: b.subject, h: b.html, baja: b.headers["List-Unsubscribe"], k }); const id = "/e" + S.length; claves.set(k, { id: id.slice(1), cuerpo: o.body }); if (f === 1) throw new Error("se cortó"); return Response.json({ id: id.slice(1) });
  }; return S;
}
const pagina = (DB, r, t, cuerpo) => L.paginaLector(new Request("https://x.test" + r, cuerpo === undefined ? {} : { method: "POST", body: new URLSearchParams(cuerpo) }), { DB }, new URL("https://x.test" + r), t);
const id = (DB, c) => DB.d.prepare("SELECT id FROM lectores WHERE correo = ?").get(c)?.id, uno = (DB, q, ...a) => DB.d.prepare(q).get(...a);
const corre = async (env, t, min, doble) => { for (let i = 0; i < min; i++) await (doble ? Promise.all([L.lectoresAlDia(env, t + i * MIN), L.lectoresAlDia(env, t + i * MIN)]) : L.lectoresAlDia(env, t + i * MIN)); };
const alta = async (env, c, mas, t = T0) => { assert.deepEqual(await L.apuntar(env, { correo: c, ...mas }, t), { ok: true }); await pagina(env.DB, `/lectores/${id(env.DB, c)}/alta`, t, {}); };
const llenar = (DB, n, sig = PM) => { for (let i = 0; i < n; i++) DB.d.prepare("INSERT INTO lectores (id, correo, estado, cinco, creado, siguiente) VALUES (?, ?, 'activo', 1, 0, ?)").run((i * 7919 + 1).toString(16).padStart(8, "0").repeat(4), `p${i}@x.test`, sig); };

{ // el camino completo
  const DB = base(), env = { DB, RESEND_API_KEY: "x" }, S = resend();
  assert.equal((await L.apuntar(env, { correo: "mal", cinco: 1 }, T0)).error, "correo"); assert.equal((await L.apuntar(env, { correo: "a@x.test", tipo: "nada", clave: "x" }, T0)).error, "no-valida"); assert.deepEqual(await L.apuntar(env, { correo: "robot@x.test", cinco: 1, sitio: "x" }, T0), { ok: true }); assert.equal(S.length, 0);
  await L.apuntar(env, { correo: " Ana@X.test ", cinco: 1 }, T0); assert.equal(S.length, 1); assert.equal(S[0].a, "ana@x.test"); const a = id(DB, "ana@x.test");
  await L.apuntar(env, { correo: "ana@x.test", cinco: 1 }, T0 + MIN); assert.equal(S.length, 1);   // no se le insiste
  await pagina(DB, `/lectores/${a}/alta`, T0); await corre(env, PM, 3); assert.equal(S.length, 1); assert.equal(uno(DB, "SELECT estado FROM lectores").estado, "espera");   // abrir la liga no confirma (un filtro la abre), y sin confirmar no llega nada
  await pagina(DB, `/lectores/${a}/alta`, T0 + 5 * MIN, {}); assert.equal(uno(DB, "SELECT siguiente s FROM lectores").s, PM);
  await corre(env, PM - 2 * MIN, 2); assert.equal(S.length, 1); await corre(env, PM, 20, true); assert.equal(S.length, 2); assert.ok(/Las 5 noticias de hoy/.test(S[1].h)); assert.equal(S[1].baja, `<https://noticias.capitaltorreon.com/lectores/${a}/baja>`);
  await corre(env, PM + DIA, 3); assert.equal(S.length, 3); assert.notEqual(S[1].s, S[2].s);
  let r = await pagina(DB, `/lectores/${a}/ir/2027-01-11/0`, PM + 5000); assert.match(r.headers.get("location"), /^https:\/\/noticias\.capitaltorreon\.com\/noticia\/.*utm_source=correo-diario/); assert.equal(uno(DB, "SELECT COUNT(clic) n FROM lectores_correos").n, 0); await pagina(DB, `/lectores/${a}/ir/2027-01-11/0`, PM + 9e5); assert.equal(uno(DB, "SELECT COUNT(clic) n FROM lectores_correos").n, 1);
  assert.equal((await pagina(DB, `/lectores/${a}/ir/2027-01-11/99`, PM)).headers.get("location"), "/"); assert.match(await (await pagina(DB, `/lectores/${a}`, PM)).text(), /Todos los días/);
  await pagina(DB, `/lectores/${a}/baja`, PM); assert.equal(uno(DB, "SELECT estado FROM lectores").estado, "activo"); await pagina(DB, `/lectores/${a}/baja`, PM + DIA, {}); await corre(env, PM + 2 * DIA, 5); assert.equal(S.length, 3);
}
{ // lo que sigue: solo cuando hay algo nuevo; el semanal, en sábado
  const DB = base(), env = { DB, RESEND_API_KEY: "x" }, S = resend(); await alta(env, "eva@x.test", { tipo: "reportero", clave: "ana-paz", nombre: "Ana Paz" }); await alta(env, "leo@x.test", { tipo: "reportero", clave: "ana-paz", nombre: "Ana Paz", frecuencia: "semana" });
  DB.d.exec("DELETE FROM notas_reportero"); for (let k = 0; k < 6; k++) { if (k === 2 || k === 4) DB.d.exec(`INSERT INTO notas_reportero VALUES ('n${k}x0', 'ana-paz')`); await corre(env, PM + k * DIA, 2); } const de = (c) => S.filter((x) => x.a === c && x.k.startsWith("noticias-dia")); assert.equal(de("eva@x.test").length, 2); assert.equal(de("leo@x.test").length, 1); assert.match(de("eva@x.test")[0].s, /^Nuevo de Ana Paz: Banxico/);
}
{ const DB = base(), env = { DB, RESEND_API_KEY: "x" }, S = resend({ falla: (n) => (n === 2 ? 1 : n === 4 ? 500 : 0) }); await alta(env, "ana@x.test", { cinco: 1 }); await corre(env, PM, 20); assert.equal(S.length, 2); await corre(env, PM + DIA, 20); assert.equal(S.length, 3); }   // si se corta, se repite sin que llegue dos veces
{ const DB = base(), env = { DB, RESEND_API_KEY: "x" }, S = resend(); llenar(DB, 260); const real = setTimeout; globalThis.setTimeout = (f) => real(f, 0); await corre(env, PM, 6); assert.equal(S.length, 200); await corre(env, PM + 9 * 36e5, 3); assert.equal(S.length, 200); await corre(env, PM + DIA, 6); assert.equal(S.length, 460); globalThis.setTimeout = real; assert.equal(new Set(S.map((x) => x.k)).size, S.length);
  assert.equal(new Set(S.slice(0, 200).map((x) => /tres minutos/.test(x.s))).size, 2); }   // el tope crece poco a poco, y con cien lectores ya compara dos asuntos
{ const DB = base(), env = { DB, RESEND_API_KEY: "x" }, S = resend({ evento: (n) => (n <= 4 ? "bounced" : "delivered") }); llenar(DB, 20); DB.d.exec("INSERT INTO correo_ajustes VALUES ('informe_a', 'jefe@x.test', 0)"); await corre(env, PM, 1); assert.equal(S.length, 20); await corre(env, PM + 11 * MIN, 6); assert.ok(uno(DB, "SELECT valor FROM correo_ajustes WHERE clave = 'freno'")?.valor); assert.equal(S.at(-1).a, "jefe@x.test"); assert.equal(uno(DB, "SELECT COUNT(*) n FROM lectores WHERE estado = 'rebote'").n, 4); const n = S.length; await corre(env, PM + DIA, 5); assert.equal(S.length, n); }   // el freno
{ const DB = base(), env = { DB, RESEND_API_KEY: "x" }, S = resend(); DB.d.exec("INSERT INTO correo_ajustes VALUES ('informe_a', 'jefe@x.test', 0)"); await corre(env, Date.parse("2026-12-28T10:58:00-06:00"), 10); assert.equal(S.length, 0); await corre(env, Date.parse("2027-01-04T10:58:00-06:00"), 10); assert.equal(S.length, 1); await corre(env, Date.parse("2027-01-05T11:00:00-06:00"), 3); assert.equal(S.length, 1); }   // el resumen, los lunes y una vez
assert.equal(L.ganador({ v: "a", n: 400, clics: 80, lectores: 90 }, { v: "b", n: 400, clics: 40, lectores: 90 }), "a"); assert.equal(L.ganador({ v: "a", n: 400, clics: 50, lectores: 90 }, { v: "b", n: 400, clics: 45, lectores: 90 }), null); assert.equal(L.ganador({ v: "a", n: 100, clics: 80, lectores: 90 }, { v: "b", n: 400, clics: 4, lectores: 90 }), null);
assert.equal(L.motivoDeFreno({ salieron: 1000, quejas: 1 }), ""); assert.ok(L.motivoDeFreno({ salieron: 1000, quejas: 2 })); assert.ok(L.motivoDeFreno({ salieron: 50, rebotes: 3 })); assert.equal(L.topeDe(0), 200); assert.equal(L.topeDe(1000), 1500);
// De todo un poco: el caso real del 27-dic-2026, que salió con dos de robots y ninguna de México
{ const n = (id, por, t) => ({ id, por, t }), dia = [n(1, "ia", "OpenAI afirma que su sistema probó una conjetura"), n(2, "tecnologia", "WhatsApp despliega cifrado poscuántico"), n(3, "espacio", "El telescopio Roman capta diez millones de estrellas"), n(4, "ia", "Figure pone 400 robots humanoides a lavar platos"), n(5, "autos", "UBTECH alcanza 5,000 robots humanoides en Liuzhou"), n(6, "ciencia", "Descubren una musaraña en Colorado"), n(7, "salud", "Aprueban una vacuna contra el dengue"), n(8, "negocios", "Femsa abre cien tiendas"), n(9, "mundo", "Japón y Corea firman un acuerdo comercial"), n(10, "mexico", "Banxico publica su calendario de decisiones")];
  const v = L.surtidas(dia).map((x) => x.id); assert.equal(v.length, 5); assert.ok(v.includes(9) && v.includes(10)); assert.ok(!(v.includes(4) && v.includes(5))); assert.ok(!(v.includes(3) && v.includes(6))); assert.equal(v[0], 1); assert.equal(new Set(v).size, 5);
  const flojo = L.surtidas(dia.slice(0, 6)).map((x) => x.id); assert.ok(flojo.length === 5 && !(flojo.includes(4) && flojo.includes(5))); }
console.log("✔ lectores: nadie entra sin confirmar, uno al día, sin repetidos, con tope, freno y resumen de los lunes");
