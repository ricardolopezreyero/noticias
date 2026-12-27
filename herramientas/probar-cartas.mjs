// RLR · Ricardo López Reyero · Prueba de las cartas: las dos fechas, el recordatorio solo a quien no abrió, sin repetidos y con freno
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite"; import { readFileSync } from "node:fs"; import { registerHooks } from "node:module";
import { salidaDe, lotes, motivoDeFreno } from "../src/cartas_ritmo.js";
registerHooks({ load(u, c, n) { return /\.(wasm|ttf|html|txt|css|md)$/.test(u) || u.startsWith("cloudflare:") ? { format: "module", shortCircuit: true, source: "export default {};export const EmailMessage={},WorkerEntrypoint=class{},DurableObject=class{}" } : n(u, c); }, resolve(s, c, n) { return s.startsWith("cloudflare:") ? { url: s, shortCircuit: true } : n(s, c); } });
const C = await import("../src/cartas.js"), sql = (f) => readFileSync(new URL("../migraciones/" + f, import.meta.url), "utf8"); console.warn = () => {};
assert.equal(salidaDe("2027-01-03", 932), 0); assert.equal(salidaDe("2027-01-03", 933), 1); assert.equal(salidaDe("2027-01-09", 933), 2); assert.equal(salidaDe("2027-01-04", 933), 0); assert.equal(salidaDe("2027-01-03", 1200), 0); assert.equal(lotes(933), 1);
assert.equal(motivoDeFreno({ salieron: 100, rebotes: 5 }), ""); assert.ok(motivoDeFreno({ salieron: 100, rebotes: 6 })); assert.ok(motivoDeFreno({ salieron: 900, quejas: 2 }));

const T0 = Date.parse("2027-01-03T15:33:00-06:00"), T1 = Date.parse("2027-01-09T15:33:00-06:00"), hex = (i) => i.toString(16).padStart(32, "0"), N = 650;
function base() {
  const d = new DatabaseSync(":memory:"); d.exec(sql("0081_cartas.sql")); d.exec(sql("0082_cartas_dos_salidas.sql")); d.exec("UPDATE cartas_freno SET responder = 'r@prueba.test'");
  const q = d.prepare("INSERT INTO cartas (id, grupo, correo, idioma, asunto, cuerpo, turno, creado, titulo, boton, liga, asunto2, titulo2, cuerpo2) VALUES (?, 'g', ?, 'es', 'A', 'uno', ?, 0, 'T', 'B', 'https://x.test/p', 'A2', 'T2', 'dos')"); for (let i = 1; i <= N; i++) q.run(hex(i), `c${i}@x.test`, i);
  const s = (t, a = []) => ({ t, a, bind: (...x) => s(t, x), first: async () => d.prepare(t).get(...a) ?? null, all: async () => ({ results: d.prepare(t).all(...a) }), run: async () => ({ meta: { changes: Number(d.prepare(t).run(...a).changes) } }) });
  return { d, prepare: s, batch: async (l) => { for (const x of l) await x.run(); } };
}
// Un Resend de mentira, con su memoria de claves (una clave repetida no manda otra vez)
function resend({ evento = () => "delivered", falla = () => 0, mala } = {}) {
  const salidas = [], claves = new Map(), lista = []; let n = 0;
  globalThis.fetch = async (u, o = {}) => {
    if (o.method !== "POST") { const p = new URL(u).pathname.split("/")[2]; if (p) return Response.json({ last_event: lista.find((x) => x.id === p)?.last_event }); const tras = new URL(u).searchParams.get("after"), i = tras ? lista.findIndex((x) => x.id === tras) + 1 : 0; return Response.json({ data: lista.slice(i, i + 100), has_more: i + 100 < lista.length }); }
    const k = o.headers["idempotency-key"], b = [JSON.parse(o.body)].flat(), f = falla(++n); assert.ok(b.length <= 100);
    if (claves.has(k)) return Response.json(claves.get(k)); if (f === 500) return new Response("{}", { status: 500 });
    if (mala && b.some((x) => x.to[0] === mala)) return new Response("{}", { status: 422 });
    const r = b.map((x) => { const id = "e" + (salidas.length + 1); salidas.push({ a: x.to[0], s: x.subject }); lista.unshift({ id, last_event: evento(salidas.length) }); return { id }; }), j = u.endsWith("/batch") ? { data: r } : r[0]; claves.set(k, j);
    if (f === 1) throw new Error("se cortó después de mandar"); return Response.json(j);
  }; return salidas;
}
const corre = async (env, t, min = 40, doble) => { for (let i = -3; i < min; i++) { const x = t + i * 60000; await (doble ? Promise.all([C.cartasAlDia(env, x), C.cartasAlDia(env, x)]) : C.cartasAlDia(env, x)); } };
const cuenta = (DB, w) => DB.d.prepare("SELECT COUNT(*) n FROM cartas WHERE " + w).get().n, pagina = (DB, i, r, m = "GET") => C.paginaCarta(new Request(`https://x.test/cartas/${hex(i)}${r}`, { method: m }), { DB }, new URL(`https://x.test/cartas/${hex(i)}${r}`), async () => new Response("png"));

{ // todo bien: el 3 a todos; abren, tocan, se dan de baja; el 9 solo a los demás, y nunca una tercera
  const DB = base(), env = { DB, RESEND_API_KEY: "x" }, S = resend({ evento: (n) => (n === 7 ? "bounced" : "delivered") });
  await corre(env, T0, 1); assert.equal(S.length, 100); await corre(env, T0 + 60000 * 3, 20); assert.equal(S.length, N); assert.equal(new Set(S.map((x) => x.a)).size, N); assert.equal(cuenta(DB, "estado = 'rebote'"), 1);
  DB.d.exec(`UPDATE cartas SET salio = ${Date.now() - 1000} WHERE turno = 20`); await pagina(DB, 20, "/lamina-1.png"); assert.equal(cuenta(DB, "abierta IS NOT NULL"), 0);   // recién salida: es un filtro, no una persona
  DB.d.exec(`UPDATE cartas SET salio = ${Date.now() - 9e5} WHERE turno IN (20, 21, 22)`);
  assert.equal((await pagina(DB, 20, "/lamina-1.png")).headers.get("cache-control"), "private, no-store"); const v = await pagina(DB, 21, "/ver"); assert.equal(v.headers.get("location"), "https://x.test/p"); assert.equal(cuenta(DB, "abierta IS NOT NULL"), 2); assert.equal(cuenta(DB, "clic IS NOT NULL"), 1);
  await pagina(DB, 22, ""); assert.equal(cuenta(DB, "estado = 'baja'"), 0); await pagina(DB, 22, "", "POST"); assert.equal(cuenta(DB, "estado = 'baja'"), 1);
  await corre(env, T0 + 864e5); await corre(env, T1 - 864e5); assert.equal(S.length, N);
  await corre(env, T1); const dos = S.slice(N); assert.equal(dos.length, N - 4); assert.ok(dos.every((x) => x.s === "A2" && !["c7@x.test", "c20@x.test", "c21@x.test", "c22@x.test"].includes(x.a))); assert.equal(new Set(dos.map((x) => x.a)).size, dos.length);
  await corre(env, T1 + 864e5); assert.equal(S.length, 2 * N - 4);
}
{ const DB = base(), S = resend(); await corre({ DB, RESEND_API_KEY: "x" }, T0, 20, true); assert.equal(S.length, N); assert.equal(new Set(S.map((x) => x.a)).size, N); }   // dos relojes a la vez
{ const DB = base(), S = resend({ falla: (n) => (n % 3 === 0 ? 1 : n % 4 === 0 ? 500 : 0) }); globalThis.fetch = ((f) => (...a) => f(...a))(globalThis.fetch); await corre({ DB, RESEND_API_KEY: "x" }, T0, 40); assert.equal(S.length, N); assert.equal(new Set(S.map((x) => x.a)).size, N); assert.equal(cuenta(DB, "estado = 'saliendo'"), 0); }   // se corta a medias
{ const DB = base(), S = resend({ mala: "c50@x.test" }); await corre({ DB, RESEND_API_KEY: "x" }, T0, 20); assert.equal(S.length, N - 1); assert.equal(cuenta(DB, "estado = 'fallo'"), 1); }   // una dirección mala no tumba a las otras
{ const DB = base(), S = resend({ evento: (n) => (n % 8 === 0 ? "bounced" : "delivered") }); await corre({ DB, RESEND_API_KEY: "x" }, T0, 20); assert.ok(S.length <= 300, "freno " + S.length); assert.ok(DB.d.prepare("SELECT motivo FROM cartas_freno").get().motivo); }
{ const DB = base(), S = resend(); DB.d.exec("UPDATE cartas SET grupo = 'prueba' WHERE turno <= 2"); await corre({ DB, RESEND_API_KEY: "x" }, T0 - 5 * 864e5, 10); assert.equal(S.length, 4); }   // las de prueba salen en el momento, con su recordatorio
console.log("✔ cartas: 3 y 9 de enero a las 3:33, recordatorio solo a quien no abrió, sin repetidos y con freno");
