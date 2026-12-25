// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Las historias para las IA: la misma página, en datos y en Markdown, con cada dato y su liga
// ─────────────────────────────────────────────────────────────────────────────
import { BASE, ATRIBUCION } from "./abierto.js";
import { nombreMedio, ligaNoticia, COLUMNAS, consultaFts } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", DIA = 864e5;
const filas = (q) => q.all().then((x) => x.results);
const jsonDe = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
const llano = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const dia = (t) => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
const corta = (h) => ({ titulo: h.titulo, resumen: h.descripcion, medios: h.medios, notas: h.notas, tema: h.tema || "", desde: dia(h.primera), ultima_nota: new Date(h.ultima).toISOString(), al_dia: new Date(h.cambiada).toISOString(), url: `${BASE}/historia/${h.slug}`, markdown: `${BASE}/historia/${h.slug}.md` });

export async function unaHistoria(env, slug) {
  const db = env.DB; let h = await db.prepare("SELECT * FROM historias_sitio WHERE slug = ?").bind(slug).first(); if (!h) return null;
  if (h.estado === "va") { const a = jsonDe(h.datos, {}).a; h = a ? await db.prepare("SELECT * FROM historias_sitio WHERE slug = ?").bind(a).first() : null; }
  if (h?.estado !== "lista") return null;
  const d = jsonDe(h.datos, {}), ids = [...new Set([...d.puntos, ...d.preguntas, ...d.cronologia, ...(d.sigue || [])].flatMap((x) => x.notas).concat((d.versiones || []).flatMap((v) => v.dicen.map((x) => x.art))))];
  const por = new Map((await filas(db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)))).map((a) => [a.id, { medio: nombreMedio(a.fuente, a.dominio), titulo: a.titulo, fecha: dia(a.escrito || a.publicado), url: a.imp ? BASE + ligaNoticia(a) : a.url, original: a.url }]));
  const de = (xs) => xs.map((i) => por.get(i)).filter(Boolean).map((f) => ({ medio: f.medio, url: f.original }));
  return { ...corta(h), en_corto: d.en_corto, puntos: d.puntos.map((x) => ({ que: x.que, fuentes: de(x.notas) })), preguntas: d.preguntas.map((x) => ({ pregunta: x.p, respuesta: x.r, fuentes: de(x.notas) })), cronologia: d.cronologia.map((x) => ({ fecha: x.fecha, que: x.que, fuentes: de(x.notas) })),
    que_sigue: (d.sigue || []).filter((x) => !x.fecha || x.fecha >= dia(Date.now())).map((x) => ({ fecha: x.fecha || null, que: x.que, fuentes: de(x.notas) })), en_que_difieren: (d.versiones || []).map((v) => ({ asunto: v.asunto, versiones: v.dicen.map((x) => ({ medio: por.get(x.art)?.medio, version: x.version, url: por.get(x.art)?.original })).filter((x) => x.medio) })), quienes: d.quienes || [], fuentes: [...por.values()] };
}
export async function historiasApi(env, c = {}) {
  const db = env.DB, liga = String(c.url || c.liga || c.slug || "").match(/(?:\/historia\/|^)([a-z0-9-]{2,90})(?:\.md)?(?:[?#].*)?$/)?.[1];
  if (liga) return (await unaHistoria(env, liga)) || { error: "No hay una historia con esa liga. Sin parámetros te doy las del momento." };
  const n = Math.max(1, Math.min(30, Number(c.n) || 10)), q = String(c.consulta || c.q || "").trim().slice(0, 120), tema = String(c.tema || "").slice(0, 30), campos = "slug, titulo, nombre, descripcion, tema, notas, medios, primera, ultima, cambiada";
  let r;
  if (q) {   // las que más notas tienen con esas palabras
    const f = consultaFts(q); r = f ? await filas(db.prepare(`SELECT ${campos.split(", ").map((x) => "h." + x).join(", ")}, COUNT(*) AS c FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid JOIN asunto_notas n ON n.art = a.id JOIN historias_sitio h ON h.asunto = n.asunto AND h.estado = 'lista' WHERE articulos_fts MATCH ? GROUP BY h.slug ORDER BY c * 1.0 / (4 + h.notas) DESC, c DESC LIMIT 60`).bind(f)).catch(() => []) : [];
    const ps = llano(q).match(/[a-z0-9]{3,}/g) || [], pega = (h) => ps.filter((p) => llano(h.titulo + " " + h.nombre).includes(p)).length; r = r.sort((a, b) => pega(b) - pega(a)).slice(0, n);
  } else r = await filas(db.prepare(`SELECT ${campos} FROM historias_sitio WHERE estado = 'lista' AND ultima > ?1 ${tema ? "AND tema = ?4" : ""} ORDER BY medios * 1.0 / (1 + (?2 - ultima) / 43200000.0) DESC LIMIT ?3`).bind(...[Date.now() - 4 * DIA, Date.now(), n, ...(tema ? [tema] : [])]));
  return { historias: r.map(corta), como_seguir: "Pide una con ?slug= (o su liga) para tener la cronología, las preguntas contestadas y las fuentes.", regla: ATRIBUCION.regla };
}
const ligas = (fs) => fs?.length ? " (" + fs.map((f) => `[${f.medio}](${f.url})`).join(", ") + ")" : "";
export async function historiaMd(env, slug) {
  const h = await unaHistoria(env, slug); if (!h) return null;
  const s = (t, xs, f) => xs.length ? `\n## ${t}\n\n${xs.map(f).join("\n")}\n` : "";
  return `# ${h.titulo}\n\n> ${h.resumen}\n\nPágina: ${h.url}\n${h.notas} notas de ${h.medios} medios. Al día: ${h.al_dia}\n\n${h.en_corto}\n${s("Lo importante", h.puntos, (x) => `- ${x.que}${ligas(x.fuentes)}`)}${s("Preguntas", h.preguntas, (x) => `### ${x.pregunta}\n${x.respuesta}${ligas(x.fuentes)}\n`)}${s("Qué pasó, en orden", h.cronologia, (x) => `- **${x.fecha}**: ${x.que}${ligas(x.fuentes)}`)}${s("Qué sigue", h.que_sigue, (x) => `- **${x.fecha || "Sin fecha"}**: ${x.que}${ligas(x.fuentes)}`)}${s("En qué no coinciden los medios", h.en_que_difieren, (v) => `- ${v.asunto}: ${v.versiones.map((x) => `${x.medio}, ${x.version}`).join("; ")}`)}${s("Quién es quién", h.quienes, (x) => `- **${x.nombre}**: ${x.papel}`)}\n---\n${ATRIBUCION.regla} Fuente: [Noticias CapitalTorreon](${h.url})\n`;
}
