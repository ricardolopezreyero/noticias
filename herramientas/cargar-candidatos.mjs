// RLR · Ricardo López Reyero · carga una lista de medios candidatos (JSON) a medios_candidatos, sin repetir los del catálogo.
// Cada candidato puede traer "grupo": "asia" (China y Asia); si no, es de los independientes.
// Uso: node herramientas/cargar-candidatos.mjs lista.json > /tmp/candidatos.sql  (y luego wrangler d1 execute --file)
import { readFileSync } from "node:fs";
import { MEDIOS } from "../src/fuentes.js";

const dominio = (u) => { try { return new URL(/^https?:\/\//i.test(u) ? u : "https://" + u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
const ya = new Set(MEDIOS.map((m) => dominio(m.u)));
const TEMAS = new Set(["tecnologia", "ia", "ciencia", "espacio", "negocios", "bitcoin", "mexico", "mundo", "salud", "energia", "educacion", "deportes", "cultura", "autos", "juegos", "otros"]);
const q = (s) => s == null || s === "" ? "NULL" : "'" + String(s).replace(/'/g, "''").slice(0, 300) + "'";
const lista = JSON.parse(readFileSync(process.argv[2], "utf8")), ahora = Date.now(), vistos = new Set();
let n = 0;
for (const c of lista) {
  const d = dominio(c.home || c.feed); if (!d || ya.has(d) || vistos.has(d)) continue;
  if (c.feed && ya.has(dominio(c.feed))) continue;
  vistos.add(d); n++;
  console.log(`INSERT OR IGNORE INTO medios_candidatos (dominio, nombre, home, feed, pais, idioma, tema, tipo, porque, grupo, creado) VALUES (${q(d)}, ${q(c.n)}, ${q(c.home)}, ${q(c.feed)}, ${q(String(c.pais || "").toUpperCase())}, ${q(c.i || "es")}, ${q(TEMAS.has(c.t) ? c.t : "otros")}, ${q(c.tipo === "independiente" ? "independiente" : "medio")}, ${q(c.porque)}, ${q(c.grupo === "asia" ? "asia" : "independientes")}, ${ahora});`);
}
console.error(n, "candidatos nuevos");
