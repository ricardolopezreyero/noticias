// RLR · Ricardo López Reyero · Todo lo que se revisa antes de publicar, al mismo tiempo: la sintaxis de cada archivo y las cuatro pruebas.
// Si algo falla, sale con error y no se publica nada.
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
const corre = (args, nombre) => new Promise((ok) => { const p = spawn(process.execPath, args); let t = ""; p.stdout.on("data", (d) => (t += d)); p.stderr.on("data", (d) => (t += d)); p.on("close", (c) => ok({ c, t: t.trim(), nombre })); });
const js = [...readdirSync("src").filter((f) => f.endsWith(".js")).map((f) => "src/" + f), ...readdirSync("publico").filter((f) => f.endsWith(".js")).map((f) => "publico/" + f)], rs = [];
const pruebas = Promise.all(["cruces", "filtros", "algoritmo", "webhooks", "cartas", "lectores", "aperturas", "gente", "pie"].map((x) => corre(["--no-warnings", `herramientas/probar-${x}.mjs`], x)));
for (let i = 0; i < js.length; i += 12) rs.push(...await Promise.all(js.slice(i, i + 12).map((f) => corre(["--check", f], f))));
const todo = [...rs, ...await pruebas], mal = todo.filter((r) => r.c);
todo.slice(rs.length).forEach((r) => console.log(r.t)); if (mal.length) { mal.forEach((r) => console.error("✘ " + r.nombre + "\n" + r.t.slice(-1500))); process.exit(1); }
console.log(`✔ sintaxis: ${js.length} archivos`);
