// RLR · Ricardo López Reyero · Atender a quien contesta una carta: buscarlo, darlo de baja, quitar su página o corregir un dato.
//   node herramientas/atender.mjs resumen
//   node herramientas/atender.mjs quien <correo>                       su carta (y las de su mismo dominio)
//   node herramientas/atender.mjs baja <correo>                        no se le vuelve a escribir
//   node herramientas/atender.mjs ver <paper|unicornio|reportero|medio> <id>
//   node herramientas/atender.mjs corregir <tipo> <id> <cambios.json>  {"campo": "valor nuevo"}; guarda antes cómo estaba
//   node herramientas/atender.mjs quitar <reportero|paper> <id>        guarda antes cómo estaba
//   node herramientas/atender.mjs regresar <respaldo.json>             deshace lo último
// Siempre toca una sola fila. Los respaldos viven fuera del repositorio.
import { execFileSync } from "node:child_process"; import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { homedir, tmpdir } from "node:os"; import { join } from "node:path";
const CASA = join(homedir(), ".noticias/respaldos"), q = (v) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`), di = (x) => console.log(typeof x === "string" ? x : JSON.stringify(x, null, 1));
const T = {
  paper: { tabla: "papers", llave: "id", ve: "id, titulo, titulo_orig, revista, fecha, autores, doi, estado, datos, traduccion", cambia: ["titulo", "datos", "traduccion", "revista", "fecha"], liga: "/papers/" },
  unicornio: { tabla: "unicornios", llave: "id", ve: "id, empresa, estado, fecha, usd, mas, monto, etapa, pais, ciudad, sector, fundada, frase, resumen, datos, sitio, fuentes", cambia: ["empresa", "fecha", "usd", "mas", "monto", "etapa", "pais", "ciudad", "sector", "fundada", "frase", "resumen", "datos", "sitio", "fuentes"], liga: "/unicornios/" },
  reportero: { tabla: "reporteros", llave: "id", ve: "id, nombre, foto, bio, perfil, x, linkedin, total, medios", cambia: ["nombre", "foto", "bio", "perfil", "x", "linkedin"], liga: "/reporteros/" },
  medio: { tabla: "medios", llave: "dominio", ve: "dominio, nombre, idioma, pais, total", cambia: ["nombre", "pais"], liga: "/medios/" },
};
const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN; delete env.CLOUDFLARE_ACCOUNT_ID;
function sql(texto) {   // por archivo si es largo: un estudio completo no cabe en la línea de comandos
  const f = join(tmpdir(), `atender-${process.pid}.sql`), largo = texto.length > 60000; if (largo) writeFileSync(f, texto);
  const s = execFileSync("npx", ["wrangler", "d1", "execute", "noticias-db", "--remote", "--json", ...(largo ? ["--file", f] : ["--command", texto])], { env, encoding: "utf8", maxBuffer: 64e6, stdio: ["ignore", "pipe", "ignore"] }), r = JSON.parse(s.slice(s.indexOf("[")));
  return r[0].results || [];
}
const guarda = (x) => { mkdirSync(CASA, { recursive: true }); const f = join(CASA, `${new Date().toISOString().replace(/[:.]/g, "-")}-${x.tipo}-${x.id}.json`); writeFileSync(f, JSON.stringify(x)); di("respaldo: " + f); };
const [, , que, a, b, c] = process.argv, fila = (t, id) => { const k = T[t]; if (!k) throw new Error("tipo: " + Object.keys(T).join(", ")); const r = sql(`SELECT ${k.ve} FROM ${k.tabla} WHERE ${k.llave} = ${q(id)}`)[0]; if (!r) throw new Error("no existe " + id); return r; };

if (que === "resumen") {
  di(sql("SELECT grupo, COUNT(*) AS cartas, COUNT(salio) AS salieron, COUNT(salio2) AS recordatorio, COUNT(abierta) AS abiertas, COUNT(clic) AS tocaron, SUM(estado = 'rebote') AS rebotes, SUM(estado = 'queja') AS quejas, SUM(estado = 'baja') AS bajas, SUM(estado = 'fallo') AS fallos FROM cartas GROUP BY 1 ORDER BY 2 DESC")); di(sql("SELECT motivo AS freno FROM cartas_freno"));
} else if (que === "quien") {
  const m = String(a || "").toLowerCase(), d = m.split("@")[1]; if (!d) throw new Error("falta el correo");
  di(sql(`SELECT id, grupo, correo, nombre, idioma, asunto, liga, estado, salio, salio2, abierta, clic FROM cartas WHERE correo = ${q(m)} OR (correo LIKE ${q("%@" + d)} AND ${q(d)} NOT IN ('gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'me.com')) ORDER BY correo = ${q(m)} DESC LIMIT 8`));
} else if (que === "baja") {
  const m = String(a || "").toLowerCase(); sql(`UPDATE cartas SET estado = 'baja' WHERE correo = ${q(m)}`); di(sql(`SELECT correo, estado FROM cartas WHERE correo = ${q(m)}`));
} else if (que === "ver") di(fila(a, b));
else if (que === "corregir") {
  const k = T[a], era = fila(a, b), n = JSON.parse(readFileSync(c, "utf8")), cs = Object.keys(n); if (!cs.length || cs.some((x) => !k.cambia.includes(x))) throw new Error("solo se puede cambiar: " + k.cambia.join(", "));
  for (const x of ["datos", "traduccion", "fuentes"]) if (n[x] !== undefined) { if (typeof n[x] !== "string") n[x] = JSON.stringify(n[x]); const v = JSON.parse(n[x]), w = era[x] && JSON.parse(era[x]); if (w && !Array.isArray(w)) { const faltan = Object.keys(w).filter((y) => !(y in v)); if (faltan.length) throw new Error(`a «${x}» le faltan: ${faltan.join(", ")}`); } }
  guarda({ tipo: a, id: b, que: "corregir", era: Object.fromEntries(cs.map((x) => [x, era[x]])) }); sql(`UPDATE ${k.tabla} SET ${cs.map((x) => `${x} = ${q(n[x])}`).join(", ")} WHERE ${k.llave} = ${q(b)}`); di("corregido: https://noticias.capitaltorreon.com" + k.liga + b);
} else if (que === "quitar" && a === "reportero") {
  fila(a, b); const era = sql(`SELECT * FROM reporteros WHERE id = ${q(b)}`)[0], notas = sql(`SELECT * FROM notas_reportero WHERE reportero = ${q(b)}`); guarda({ tipo: a, id: b, que: "quitar", era, notas });
  sql(`INSERT OR IGNORE INTO retirados (tipo, id, t) VALUES ('reportero', ${q(b)}, ${Date.now()})`); sql(`DELETE FROM notas_reportero WHERE reportero = ${q(b)}`); sql(`DELETE FROM reporteros WHERE id = ${q(b)}`); di(`quitada la página de ${era.nombre} (${notas.length} notas ya no llevan su liga)`);
} else if (que === "quitar" && a === "paper") {
  const e = fila(a, b); guarda({ tipo: a, id: b, que: "quitar", era: { estado: e.estado, intentos: sql(`SELECT intentos FROM papers WHERE id = ${q(b)}`)[0].intentos } }); sql(`UPDATE papers SET estado = 'retirado', intentos = 9 WHERE id = ${q(b)}`); di("quitado: " + e.titulo);
} else if (que === "regresar") {
  const r = JSON.parse(readFileSync(a, "utf8")), k = T[r.tipo];
  if (r.notas) { const mete = (t, x) => `INSERT OR IGNORE INTO ${t} (${Object.keys(x).join(", ")}) VALUES (${Object.values(x).map(q).join(", ")})`; sql(`DELETE FROM retirados WHERE tipo = 'reportero' AND id = ${q(r.id)}`); sql([mete("reporteros", r.era), ...r.notas.map((x) => mete("notas_reportero", x))].join(";\n") + ";"); }
  else sql(`UPDATE ${k.tabla} SET ${Object.entries(r.era).map(([x, v]) => `${x} = ${q(v)}`).join(", ")} WHERE ${k.llave} = ${q(r.id)}`);
  di("regresado: " + r.id);
} else di("resumen · quien <correo> · baja <correo> · ver <tipo> <id> · corregir <tipo> <id> <cambios.json> · quitar <reportero|paper> <id> · regresar <respaldo.json>");
