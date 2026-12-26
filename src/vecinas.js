// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Las ligas entre páginas: que ninguna noticia buena se quede suelta.
// 1 · Vecinas: cada noticia liga a las que hablan de lo mismo, y cada una recibe ligas de otras (antes, las seis más nuevas de cada
//     medio y de cada tema se llevaban casi todas y una de cada cinco no recibía ninguna).
// 2 · Los días: /dia (el calendario), /dia/2026-12-24 (ese día, por temas) y /dia/2026-12-24/ciencia (todas las de ese tema ese día).
// ─────────────────────────────────────────────────────────────────────────────
import { pagina, esc, cifra, cabeceras, INDEXAR, NO_INDEXAR, BASE, COLUMNAS, TEMAS_NOMBRE, ligaNoticia, sinAcentosTx, urlXml, conjunto } from "./sitios.js";
import { renglones } from "./cruces.js";
import { SI_INDEXA } from "./indexa.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const DIA = 864e5, HORA = 36e5, MX = 6 * HORA;   // el día, con la hora del centro de México
export const DIA_MIN = 12, TEMA_MIN = 8;         // con menos noticias la página existe, pero no sale en buscadores
const filas = (q) => q.all().then((x) => x.results).catch((e) => { console.warn("vecinas:", e?.message); return []; });
const firmes = (q) => q.all().then((x) => x.results);   // si la base tropieza, la página avisa (hay copia y otro intento) en vez de salir vacía o mandar a otro lado
export const diaDe = (t) => new Date(t - MX).toISOString().slice(0, 10);
const desde = (d) => Date.parse(d + "T00:00:00Z") + MX;
const suma = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * DIA).toISOString().slice(0, 10);
const enLetras = (d, o = { day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", ...o }).format(new Date(d + "T12:00:00Z"));
const temaDe = (t) => (TEMAS_NOMBRE[t] ? t : "otros");

// ── 1 · Vecinas ──────────────────────────────────────────────────────────────
const COMUNES = new Set("para como sobre entre desde hasta tras contra ante segun esta este estos estas pero porque cuando donde tambien mas menos nuevo nueva nuevos nuevas anos dias millones miles dolares primer primera puede podria sera sido tiene tienen hace hacer dice sin con que los las del una uno por mil usd inteligencia artificial quien todo toda todos todas otro otra otros solo cada muy fue son han hay ser sus alerta anuncia lanza busca".split(" "));
export const palabrasDe = (s) => (sinAcentosTx(s).match(/[a-z0-9]{3,}/g) || []).filter((w) => !COMUNES.has(w) && !/^\d{1,3}$/.test(w));
// Las que más dicen de qué se trata: primero los nombres propios (con mayúscula, fuera de la primera palabra), después las más largas
export function busquedaDe(titulo, resumen = "") {
  const pro = new Set((String(titulo).replace(/^\S+/, "").match(/\p{Lu}[\p{L}\p{N}-]{2,}/gu) || []).flatMap(palabrasDe)), t = [...new Set(palabrasDe(titulo))];
  const orden = [...t.filter((w) => pro.has(w)), ...t.filter((w) => !pro.has(w)).sort((a, b) => b.length - a.length)];
  for (const w of palabrasDe(resumen)) if (orden.length < 6 && w.length > 5 && !orden.includes(w)) orden.push(w);
  return orden.slice(0, 8);
}
// Qué tanto se parecen dos noticias, de 0 a 1: las palabras que comparten entre las que tienen (las del título cuentan doble)
export function parecido(a, b) {
  const bolsa = (x) => { const m = new Map(); for (const w of palabrasDe(x.titulo)) m.set(w, 2); for (const w of palabrasDe(x.resumen)) if (!m.has(w)) m.set(w, 1); return m; };
  const A = bolsa(a), B = bolsa(b); let c = 0, na = 0, nb = 0;
  for (const [w, x] of A) { na += x * x; if (B.has(w)) c += x * B.get(w); } for (const x of B.values()) nb += x * x;
  return na && nb ? c / Math.sqrt(na * nb) : 0;
}
export const vecinasDe = (db, id) => filas(db.prepare(`SELECT ${COLUMNAS} FROM vecinas v JOIN articulos a ON a.id = v.otra WHERE v.art = ? AND a.titulo IS NOT NULL ORDER BY v.peso DESC LIMIT 8`).bind(id));
export const bloqueVecinas = (vs) => !vs.length ? "" : `<section class="s-bloque" aria-labelledby="s-vec"><h2 class="s-h2" id="s-vec">Noticias relacionadas</h2>${renglones(vs)}</section>`;

// Las que quedaron listas desde la última vuelta: se les buscan sus parecidas y se ligan en los dos sentidos
export async function vecinasAlDia(env, cuantas = 30) {
  const db = env.DB, u = (await db.prepare("SELECT t FROM avisos_buscadores WHERE que = 'vecinas'").first().catch(() => null))?.t || Date.now() - 6 * HORA;
  const nuevas = await filas(db.prepare(`SELECT a.id, a.titulo, a.resumen, a.dominio, a.publicado, ABS(a.lista) AS lista, (SELECT asunto FROM asunto_notas WHERE art = a.id) AS asunto FROM articulos a WHERE ABS(a.lista) > ? AND a.importante IS NOT NULL AND a.titulo IS NOT NULL AND ${SI_INDEXA} ORDER BY ABS(a.lista) LIMIT ?`).bind(u, cuantas));
  if (!nuevas.length) return 0;
  const tope = (await db.prepare("SELECT MAX(rowid) AS r FROM articulos").first())?.r || 0, sts = [];
  for (const a of nuevas) {
    const ps = busquedaDe(a.titulo, a.resumen); if (ps.length < 2) continue;
    const c = await filas(db.prepare(`SELECT a.id, a.titulo, a.resumen, a.dominio, (SELECT asunto FROM asunto_notas WHERE art = a.id) AS asunto, (SELECT COUNT(*) FROM vecinas v WHERE v.art = a.id) AS tiene
      FROM (SELECT rowid AS r FROM articulos_fts WHERE articulos_fts MATCH ? AND rowid > ? ORDER BY rank LIMIT 600) f JOIN articulos a ON a.rowid = f.r WHERE a.id <> ? AND a.importante IS NOT NULL AND ${SI_INDEXA}`).bind(ps.map((w) => `"${w}"`).join(" OR "), Math.max(0, tope - 60000), a.id));
    const medios = new Map(); let casi = 0, n = 0;
    for (const x of c.map((x) => ({ ...x, s: parecido(a, x) })).sort((x, y) => y.s - x.s)) {
      if (n >= 6 || x.s < 0.16) break;
      if (x.s > 0.8 || (a.asunto && a.asunto === x.asunto) || (x.s > 0.5 && casi >= 2) || (medios.get(x.dominio) || 0) >= 2) continue;   // la misma historia ya sale en «otros medios»
      if (x.s > 0.5) casi++; medios.set(x.dominio, (medios.get(x.dominio) || 0) + 1); n++;
      sts.push(db.prepare("INSERT OR IGNORE INTO vecinas (art, otra, peso) VALUES (?, ?, ?)").bind(a.id, x.id, Math.round(x.s * 1000)));
      if (x.tiene < 12) sts.push(db.prepare("INSERT OR IGNORE INTO vecinas (art, otra, peso) VALUES (?, ?, ?)").bind(x.id, a.id, Math.round(x.s * 1000)));   // y la otra también la liga a ella
    }
  }
  sts.push(db.prepare("INSERT INTO avisos_buscadores (que, t) VALUES ('vecinas', ?) ON CONFLICT(que) DO UPDATE SET t = excluded.t").bind(nuevas.at(-1).lista));
  for (let i = 0; i < sts.length; i += 80) await db.batch(sts.slice(i, i + 80));
  return nuevas.length;
}

// ── 2 · Los días ─────────────────────────────────────────────────────────────
// El día es el que se lee en la nota: cuándo se escribió (si el medio lo dice) o cuándo se publicó. Entre las dos casi nunca hay más de un día
const CUANDO = "a.publicado >= ? AND a.publicado < ? AND COALESCE(a.escrito, a.publicado) >= ? AND COALESCE(a.escrito, a.publicado) < ?";
const delDia = (d) => { const a = desde(d), b = desde(suma(d, 1)); return [a - 2 * DIA, b + 2 * DIA, a, b]; };
const BUENAS = `a.titulo IS NOT NULL AND a.importante IS NOT NULL AND ${SI_INDEXA}`;
// Se cuentan hoy y ayer en cada vuelta, y un día viejo más por turno (una noticia puede ganar o perder su lugar después)
export async function diasAlDia(env, dias) {
  const db = env.DB, hoy = diaDe(Date.now());
  if (!dias) { const v = await db.prepare("SELECT dia FROM dias_sitio GROUP BY dia ORDER BY MIN(t) LIMIT 1").first().catch(() => null); dias = [...new Set([hoy, suma(hoy, -1), v?.dia].filter(Boolean))]; }
  for (const d of dias) {
    const r = await db.prepare(`SELECT COALESCE(a.tema, 'otros') AS tema, COUNT(*) AS n FROM articulos a WHERE ${CUANDO} AND ${BUENAS} GROUP BY 1`).bind(...delDia(d)).all();
    const por = {}; for (const x of r.results) por[temaDe(x.tema)] = (por[temaDe(x.tema)] || 0) + x.n;
    const total = Object.values(por).reduce((a, b) => a + b, 0), us = [...(total >= DIA_MIN ? ["/dia/" + d] : []), ...Object.entries(por).filter(([, n]) => n >= TEMA_MIN).map(([t]) => `/dia/${d}/${t}`)];
    await db.batch([db.prepare("DELETE FROM dias_sitio WHERE dia = ?").bind(d), ...(total ? Object.entries(por) : [["otros", 0]]).map(([t, n]) => db.prepare("INSERT INTO dias_sitio (dia, tema, n, t) VALUES (?, ?, ?, ?)").bind(d, t, n, Date.now())),
      ...(us.length ? [db.prepare("INSERT OR IGNORE INTO cruces_paginas (u, e, creada) SELECT value, 'dia', ? FROM json_each(?)").bind(Date.now(), JSON.stringify(us))] : [])]);   // las que ya merecen página se avisan a los buscadores
  }
  return dias.length;
}
const cuentasDia = (db, d) => filas(db.prepare("SELECT tema, n FROM dias_sitio WHERE dia = ? AND n > 0 ORDER BY n DESC").bind(d));
// La liga de una noticia a las demás de su tema ese día (o al día entero, si su tema tuvo pocas)
export async function ligaDia(db, a) {
  const d = diaDe(a.escrito || a.publicado), c = await cuentasDia(db, d), t = temaDe(a.tema), n = c.find((x) => x.tema === t)?.n || 0, tot = c.reduce((s, x) => s + x.n, 0);
  return n >= TEMA_MIN ? { u: `/dia/${d}/${t}`, tx: `${TEMAS_NOMBRE[t]} del ${enLetras(d, { day: "numeric", month: "long" })}: ${cifra(n)} noticias` } : tot >= DIA_MIN ? { u: "/dia/" + d, tx: `Las ${cifra(tot)} noticias del ${enLetras(d, { day: "numeric", month: "long" })}` } : null;
}

export async function rutaDia(env, url, claro) {
  const m = url.pathname.match(/^\/dia(?:\/(\d{4}-\d\d-\d\d)(?:\/([a-z-]+))?)?\/?$/), db = env.DB;
  if (!m) return null;
  if (!m[1]) return calendario(db, claro);
  const d = m[1], tema = m[2] || "";
  if (Number.isNaN(Date.parse(d)) || d < "2004-01-01" || d > diaDe(Date.now()) || (tema && !TEMAS_NOMBRE[tema])) return null;
  const [r, vecinos] = await Promise.all([
    firmes(db.prepare(`SELECT ${COLUMNAS}, a.calidad FROM articulos a WHERE ${CUANDO} AND ${BUENAS} ORDER BY a.calidad DESC, a.publicado DESC LIMIT 1500`).bind(...delDia(d))),
    filas(db.prepare("SELECT * FROM (SELECT dia, SUM(n) AS n FROM dias_sitio WHERE dia < ?1 GROUP BY dia HAVING SUM(n) >= ?2 ORDER BY dia DESC LIMIT 1) UNION ALL SELECT * FROM (SELECT dia, SUM(n) AS n FROM dias_sitio WHERE dia > ?1 GROUP BY dia HAVING SUM(n) >= ?2 ORDER BY dia LIMIT 1)").bind(d, DIA_MIN)),
  ]);
  if (!r.length) return null;
  const por = new Map(); for (const a of r) { const t = temaDe(a.tema); if (!por.has(t)) por.set(t, []); por.get(t).push(a); }
  const orden = [...por].sort((a, b) => b[1].length - a[1].length), van = tema ? por.get(tema) || [] : r, dicho = enLetras(d), corto = enLetras(d, { day: "numeric", month: "long" });
  if (!van.length) return null;
  const nombre = tema ? TEMAS_NOMBRE[tema] : "", h1 = tema ? `${nombre}: noticias del ${dicho}` : `Noticias del ${dicho}`, medios = new Set(van.map((a) => a.dominio)).size, ruta = "/dia/" + d + (tema ? "/" + tema : "");
  const chips = `<nav class="s-chips" aria-label="Temas del día"><a class="s-chip${tema ? "" : " on"}" href="/dia/${d}">Todo el día <small>${cifra(r.length)}</small></a>${orden.map(([t, x]) => `<a class="s-chip${t === tema ? " on" : ""}" href="/dia/${d}/${t}">${esc(TEMAS_NOMBRE[t])} <small>${cifra(x.length)}</small></a>`).join("")}</nav>`;
  const saltos = `<nav class="s-chips" aria-label="Otros días">${vecinos.map((x) => `<a class="s-chip" href="/dia/${x.dia}${tema ? "/" + tema : ""}">${x.dia < d ? "← " : ""}${esc(enLetras(x.dia, { day: "numeric", month: "long" }))}${x.dia > d ? " →" : ""}</a>`).join("")}<a class="s-chip" href="/dia">Todos los días</a>${tema ? `<a class="s-chip" href="/temas/${tema}">Lo último de ${esc(nombre)}</a>` : ""}</nav>`;
  const cuerpo = `<section class="s-hero"><h1>${esc(h1)}</h1><p>${cifra(van.length)} noticias de ${cifra(medios)} ${medios === 1 ? "medio" : "medios"}, resumidas en español. Las más importantes van primero.</p></section>
  ${chips}
  ${tema ? `<section class="s-bloque" aria-label="${esc(h1)}">${renglones(van)}</section>`
    : orden.map(([t, x]) => `<section class="s-bloque" aria-labelledby="d-${t}"><h2 class="s-h2" id="d-${t}">${esc(TEMAS_NOMBRE[t])}</h2>${renglones(x.slice(0, 8))}${x.length > 8 ? `<a class="boton s-mas" href="/dia/${d}/${t}">Las ${cifra(x.length)} de ${esc(TEMAS_NOMBRE[t])} del ${esc(corto)}</a>` : ""}</section>`).join("")}
  ${saltos}`;
  const top = van.slice(0, 2).map((a) => a.titulo.replace(/\.$/, ""));
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: h1, url: BASE + ruta, inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" }, mainEntity: { "@type": "ItemList", numberOfItems: van.length, itemListElement: van.slice(0, 30).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: BASE + ligaNoticia(a), name: a.titulo })) } };
  return new Response(pagina({ titulo: `${h1} · Noticias CapitalTorreon`, descripcion: `${cifra(van.length)} noticias${tema ? " de " + nombre.toLowerCase() : ""} del ${corto}, resumidas en español: ${top.join("; ")}.`, canonica: BASE + ruta, robots: van.length >= (tema ? TEMA_MIN : DIA_MIN) ? INDEXAR : NO_INDEXAR,
    migas: [["Por día", BASE + "/dia"], [dicho, BASE + "/dia/" + d], ...(tema ? [[nombre, BASE + ruta]] : [])], claro, cuerpo, ld }), { headers: cabeceras() });
}
async function calendario(db, claro) {
  const r = await firmes(db.prepare("SELECT dia, SUM(n) AS n FROM dias_sitio GROUP BY dia HAVING SUM(n) >= ? ORDER BY dia DESC LIMIT 1200").bind(DIA_MIN)), meses = new Map();
  for (const x of r) { const m = x.dia.slice(0, 7); if (!meses.has(m)) meses.set(m, []); meses.get(m).push(x); }
  const total = r.reduce((a, x) => a + x.n, 0);
  const cuerpo = `<section class="s-hero"><h1>Las noticias, por día</h1><p>Escoge un día y ve qué pasó: ${cifra(total)} noticias resumidas en español, acomodadas por tema. Para años anteriores está la <a href="/linea-del-tiempo">línea del tiempo</a>.</p></section>
  ${[...meses].map(([m, ds]) => { const n = enLetras(m + "-15", { month: "long", year: "numeric" }); return `<section class="s-bloque" aria-labelledby="m-${m}"><h2 class="s-h2" id="m-${m}">${esc(n[0].toUpperCase() + n.slice(1))}</h2><nav class="s-chips" aria-label="${esc(n)}">${ds.map((x) => `<a class="s-chip" href="/dia/${x.dia}">${esc(enLetras(x.dia, { weekday: "long", day: "numeric", month: "long" }).replace(",", ""))} <small>${cifra(x.n)}</small></a>`).join("")}</nav></section>`; }).join("")}`;
  return new Response(pagina({ titulo: "Noticias por día, resumidas en español · Noticias CapitalTorreon", descripcion: "Qué pasó cada día: las noticias de miles de medios, resumidas en español y acomodadas por fecha y por tema.", canonica: BASE + "/dia", robots: r.length ? INDEXAR : NO_INDEXAR, migas: [["Por día", BASE + "/dia"]], claro, cuerpo,
    ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Las noticias, por día", url: BASE + "/dia", inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" } } }), { headers: cabeceras() });
}
export async function mapaDias(env) {
  const r = await firmes(env.DB.prepare("SELECT dia, tema, n, SUM(n) OVER (PARTITION BY dia) AS total FROM dias_sitio ORDER BY dia DESC LIMIT 40000")), ya = new Set(), hoy = Date.now(), fin = (d) => Math.min(hoy, desde(suma(d, 1)));
  const us = [urlXml(BASE + "/dia", hoy)];
  for (const x of r) { if (x.total >= DIA_MIN && !ya.has(x.dia)) { ya.add(x.dia); us.push(urlXml(`${BASE}/dia/${x.dia}`, fin(x.dia))); } if (x.n >= TEMA_MIN) us.push(urlXml(`${BASE}/dia/${x.dia}/${x.tema}`, fin(x.dia))); }
  return conjunto(us.join("\n"));
}
