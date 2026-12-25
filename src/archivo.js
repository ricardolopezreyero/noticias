// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · El archivo: lo más relevante que ha pasado en el mundo, día por día, desde 2004.
// De dónde sale: el registro diario de sucesos de Wikipedia (Portal:Current events, CC BY-SA 4.0). Personas de todo el mundo ya
// escogieron ahí lo importante de cada día y pusieron la liga al medio que lo contó: no hay ruido que quitar ni sitios que visitar.
// Cómo se hace barato: una sola consulta trae 50 días; una sola pregunta al editor titula, resume, califica y etiqueta 30 sucesos, en
// las horas en que cobra la mitad. Todo corre solo en la fila de la fábrica (src/fabrica.js) hasta llegar al primer día.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON, horaCara } from "./ia.js";
import { TEMAS } from "./fuentes.js";
import { ETIQUETAS } from "./etiquetas.js";
import { idDe, claveTitulo } from "./rss.js";

const _RLR = "Ricardo López Reyero";
const DIA = 864e5, PRIMERO = "2004-03-01", ULTIMO = "2026-12-20", POR_CONSULTA = 50, CONSULTAS = 1, POR_PREGUNTA = 30;
const MESES = "January February March April May June July August September October November December".split(" ");
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const recorta = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const tituloDe = (dia) => { const [a, m, d] = dia.split("-").map(Number); return `Portal:Current events/${a} ${MESES[m - 1]} ${d}`; };
export const esArchivo = (origen) => /^archivo:/.test(origen || "");
export const ligaDelDia = (origen) => "https://en.wikipedia.org/wiki/" + encodeURI(tituloDe(String(origen).slice(8, 18)).replace(/ /g, "_"));

// ── De la página del día a sus sucesos ───────────────────────────────────────
const NO_LIGAR = /(^|\.)(news\.google\.com|wikipedia\.org|wikinews\.org|twitter\.com|x\.com|facebook\.com|youtube\.com|youtu\.be|t\.co)$/i;
export function limpiar(s) {
  s = s.replace(/<!--[\s\S]*?-->/g, " ").replace(/<ref[^>]*\/>/g, " ").replace(/<ref[\s\S]*?<\/ref>/g, " ");
  for (let i = 0; i < 3; i++) s = s.replace(/\{\{[^{}]*\}\}/g, " ");
  return s.replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, " ").replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, "$1").replace(/\[\[([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/[^\]]*\]/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/<[^>]+>/g, " ").replace(/'{2,}/g, "")
    .replace(/&(nbsp|ndash|mdash|amp|quot|#39|thinsp);/g, (_, x) => ({ nbsp: " ", ndash: "–", mdash: "—", amp: "&", quot: '"', "#39": "'", thinsp: " " })[x]).replace(/\s+/g, " ").replace(/\s+([.,;:)])/g, "$1").trim();
}
function ligaDe(linea) {
  for (const m of linea.matchAll(/\[(https?:\/\/[^\s\]]+)\s*([^\]]*)\]/g)) {
    // Si la liga pasa por un archivo de páginas viejas, se liga a la original
    let u = m[1].replace(/^https?:\/\/web\.archive\.org\/web\/\d+\w*\/(?=https?:)/, "");
    let x; try { x = new URL(u); } catch { continue; }
    if (NO_LIGAR.test(x.hostname) || x.pathname.length < 2) continue;
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|cid$|fbclid|gclid|smid$|ref$)/i.test(k)) x.searchParams.delete(k);
    const nombre = limpiar(m[2]).replace(/^\(+|\)+$/g, "").replace(/^(AP|AFP|Reuters|UPI) (?:via|\/) (.+)$/i, "$2").trim();
    return { u: x.toString(), d: x.hostname.replace(/^www\d?\./, ""), f: recorta(nombre, 50) };
  }
  return null;
}
export function sucesos(dia, wiki) {
  const out = [], arriba = []; let seccion = "";
  for (const l of String(wiki || "").replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    const s = l.match(/^(?:;|'''|=+)\s*(.+?)\s*(?:'''|=+|:)?\s*$/); if (s && !/^\*/.test(l)) { seccion = limpiar(s[1]).slice(0, 60); arriba.length = 0; continue; }
    const m = l.match(/^(\*+):?\s*(.*)$/); if (!m) continue;
    const n = m[1].length, t = limpiar(m[2]); arriba.length = Math.min(arriba.length, n - 1);
    const g = ligaDe(m[2]);
    if (!g) { arriba[n - 1] = t.replace(/:$/, "").slice(0, 90); continue; }
    if (t.length < 25) continue;
    out.push({ ...g, t: t.slice(0, 600), c: [seccion, ...arriba].filter(Boolean).join(" › ").slice(0, 200), dia });
  }
  return out;
}

async function dias(lista) {
  const p = new URLSearchParams({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", format: "json", formatversion: "2", maxlag: "5", titles: lista.map(tituloDe).join("|") });
  const r = await fetch("https://en.wikipedia.org/w/api.php", { method: "POST", body: p, headers: { "user-agent": "lector-de-archivo/1.0", "content-type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(30000) });
  const j = r.ok ? await r.json() : null; if (!j?.query?.pages) throw new Error("archivo: sin respuesta " + r.status + " " + (j?.error?.code || ""));
  const por = new Map(j.query.pages.map((x) => [x.title, x.revisions?.[0]?.slots?.main?.content || ""]));
  return lista.map((d) => [d, por.get(tituloDe(d)) || ""]);
}

// ── Cada minuto: los siguientes 100 días hacia atrás entran a la fila ─────────
export async function surtirArchivo(env, { forzar = false, consultas = CONSULTAS } = {}) {
  const db = env.DB, ahora = Date.now();
  // La marca «archivo_orden»: «ya» corre una vuelta aunque sea hora pico; «alto» lo detiene
  const orden = (await db.prepare("SELECT v FROM marcas WHERE k = 'archivo_orden'").first())?.v; if (orden === "alto") return null;
  if (orden === "ya") { await db.prepare("DELETE FROM marcas WHERE k = 'archivo_orden'").run(); consultas = 1; }
  else if (!forzar && horaCara()) return null;   // en horas pico el editor cobra el doble: se espera
  // Un candado: si la vuelta anterior todavía trabaja, esta no empieza
  const c = await db.prepare("INSERT INTO marcas (k, v) VALUES ('archivo', ?1) ON CONFLICT (k) DO UPDATE SET v = ?1 WHERE CAST(v AS INTEGER) < ?2").bind(String(ahora), ahora - 50_000).run(); if (!c.meta.changes) return null;
  let total = 0, van = 0;
  for (let k = 0; k < consultas; k++) {
    const atras = (await db.prepare("SELECT MIN(dia) AS d FROM archivo_dias").first())?.d, desde = atras ? Date.parse(atras) - DIA : Date.parse(ULTIMO);
    const lista = Array.from({ length: POR_CONSULTA }, (_, i) => iso(desde - i * DIA)).filter((d) => d >= PRIMERO); if (!lista.length) break;
    const trae = (await dias(lista)).map(([d, w]) => [d, sucesos(d, w)]), ev = trae.flatMap(([, l]) => l), msjs = [];
    for (let i = 0; i < ev.length; i += POR_PREGUNTA) msjs.push({ body: { k: "archivo", ev: ev.slice(i, i + POR_PREGUNTA) } });
    for (let i = 0; i < msjs.length; i += 10) await env.FABRICA.sendBatch(msjs.slice(i, i + 10));
    await db.batch(trae.map(([d, l]) => db.prepare("INSERT OR REPLACE INTO archivo_dias (dia, n, t) VALUES (?, ?, ?)").bind(d, l.length, ahora)));
    total += ev.length; van += lista.length;
  }
  return van ? { dias: van, sucesos: total } : null;
}

// ── El trabajador: 30 sucesos en una sola pregunta ───────────────────────────
const SISTEMA = `Eres el editor de un archivo histórico de noticias en español de México. Recibes SUCESOS numerados en inglés, cada uno con su fecha y su contexto. Devuelve SOLO un objeto JSON con esta forma: {"n":[[0,"titular","resumen","tema","tono",5,"MX","etiqueta,etiqueta"]]}: un arreglo por suceso, en el mismo orden y sin saltarte ninguno.
- número del suceso.
- titular: una oración completa con sujeto y verbo que diga quién hizo qué; de 45 a 95 caracteres, clara y sin sensacionalismo, en presente. Sin el nombre del medio ni la fecha.
- resumen: una frase de 80 a 170 caracteres con lo que el titular no dice: el dato, la cifra con su unidad, el lugar o el contexto. Usa SOLO lo que dice el suceso: no agregues nada que sepas por tu cuenta. Si no hay más que decir, "".
- tema: uno solo de: ${Object.keys(TEMAS).join(", ")}. Guerras, política y desastres fuera de México van en mundo; lo de México, en mexico.
- tono: "buena" (avance, logro, acuerdo de paz, rescate), "mala" (tragedia, crimen, guerra, crisis) o "neutra".
- calidad de 0 a 10 por lo que pesó en la historia: 3 a 4 lo menor o local; 5 a 6 lo importante para un país; 7 a 8 lo que se recuerda en varios países; 9 lo que marcó ese año; 10 solo lo que cambió la historia.
- país: código de dos letras de donde ocurre, o "" si es global.
- etiquetas: de 1 a 3, la principal primero, SOLO de esta lista: ${Object.entries(ETIQUETAS).map(([k, [n]]) => `${k} (${n})`).join("; ")}.`;

async function preguntar(env, ev) {
  const lista = ev.map((x, i) => `${i}. [${x.dia} · ${x.c}] ${x.t}`).join("\n");
  const o = await pedirJSON(env, SISTEMA, "SUCESOS:\n" + lista, { tokens: 300 + ev.length * 150, ms: 110_000, temp: 0.1 });
  const por = new Map((Array.isArray(o?.n) ? o.n : []).filter((x) => Array.isArray(x) && Number.isInteger(x[0]) && typeof x[1] === "string" && x[1].length > 12).map((x) => [x[0], x]));
  return ev.map((_, i) => por.get(i) || null);
}

export async function trabajoArchivo(env, ev) {
  const db = env.DB, ids = await Promise.all(ev.map((x) => idDe(x.u)));
  const ya = new Set((await db.prepare("SELECT id FROM articulos WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all()).results.map((x) => x.id)), vistos = new Set();
  let faltan = ev.map((x, i) => ({ ...x, id: ids[i] })).filter((x) => !ya.has(x.id) && !vistos.has(x.id) && vistos.add(x.id)); if (!faltan.length) return true;
  const buenas = [];
  for (let v = 0; v < 2 && faltan.length; v++) { const r = await preguntar(env, faltan), quedan = []; faltan.forEach((x, i) => (r[i] ? buenas.push([x, r[i]]) : quedan.push(x))); faltan = quedan; }
  if (!buenas.length) return false;
  const ahora = Date.now(), qs = [], conFoto = [];
  for (const [x, [, t, r, tema, tono, cal, pais, ets]] of buenas) {
    const c = Math.max(0, Math.min(10, Math.round(Number(cal)) || 4)), es = [...new Set(String(ets || "").split(",").map((e) => e.trim()).filter((e) => ETIQUETAS[e]))].slice(0, 3);
    // El mediodía de México de ese día. La firma no se busca (autor_rev = 2) y la foto solo en lo que de verdad pesó
    qs.push(db.prepare(`INSERT OR IGNORE INTO articulos (id, url, titulo_orig, desc_orig, imagen, fuente, dominio, idioma, tema_medio, publicado, creado, clave, titulo, resumen, tema, tono, calidad, pais, origen, autor_rev, fotos, etiquetas)
      VALUES (?, ?, ?, ?, NULL, ?, ?, 'en', '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2, '[]', ?)`).bind(x.id, x.u, recorta(x.t, 220), x.t, x.f || x.d, x.d, Date.parse(x.dia + "T18:00:00Z"), ahora, claveTitulo(t), recorta(t, 120), recorta(r, 200) || null, TEMAS[tema] ? tema : "otros", ["buena", "mala"].includes(tono) ? tono : "neutra", c, /^[A-Z]{2}$/.test(String(pais || "").toUpperCase()) ? String(pais).toUpperCase() : null, "archivo:" + x.dia, es.join(",")));
    es.forEach((e, k) => qs.push(db.prepare("INSERT OR IGNORE INTO etiquetas (art, etiqueta, orden) VALUES (?, ?, ?)").bind(x.id, e, k)));
    if (c >= 7) conFoto.push(x.id);
  }
  for (let i = 0; i < qs.length; i += 90) await db.batch(qs.slice(i, i + 90));
  if (conFoto.length) await env.FABRICA.send({ k: "mini", ids: conFoto, busca: 1 }).catch(() => null);
  return true;
}
