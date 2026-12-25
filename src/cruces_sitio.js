// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Las páginas y los bloques de los cruces.
// /cruces: el mapa de todo lo que une al sitio, descrito puente por puente · /paises y /paises/<país>: todo lo de un país junto.
// Aquí también viven los bloques que cada página pide para enseñar a sus vecinas. Todo sale de cruces_mapa.js.
// Se carga con import() desde las páginas: así no se enredan los archivos entre sí.
// ─────────────────────────────────────────────────────────────────────────────
import { pagina, esc, cifra, fecha, cabeceras, fechaDia, INDEXAR, NO_INDEXAR, BASE, COLUMNAS, usdM, LISTOS, visibleHasta, filaPaper, urlXml, conjunto, nombreMedio, icono, lista3 } from "./sitios.js";
import { caja } from "./filtros_boton.js";
import { renglones, X, nombreTemaDe } from "./cruces.js";
import { ENTIDADES, PUENTES, TIPOS, RONDA_UNI, caminar, vecinos } from "./cruces_mapa.js";
import { cartaUni, COLS, llano, flag } from "./unicornios_sitio.js";
import { fondosDeRondas } from "./sitios.js";
import { LUGARES, LUGAR, lugarSlug } from "./papers.js";
import { NOMBRE_PAIS, bandera, ccDe, ccDeSlug, slugPais, nombresPais } from "./paises.js";

const _RLR = "Ricardo López Reyero";
const filas = (q) => q.all().then((x) => x.results).catch((e) => { console.warn("cruces:", e?.message); return []; });
const chip = (x, unidad) => `<a class="s-chip" href="${esc(x.liga)}">${esc(x.nombre)}${x.n > 1 && unidad ? ` <small>${cifra(x.n)}${unidad === " " ? "" : " " + unidad}</small>` : ""}</a>`;
const bloque = (id, titulo, dentro, nota) => `<section class="s-bloque x-bloque" aria-labelledby="${id}"><h2 class="s-h2" id="${id}">${titulo}</h2>${nota ? `<p class="s-cuenta">${nota}</p>` : ""}${dentro}</section>`;
export const bloqueChips = (id, titulo, xs, unidad, nota) => !xs.length ? "" : bloque(id, titulo, `<nav class="s-chips">${xs.map((x) => chip(x, unidad)).join("")}</nav>`, nota);
const cruza = (db, k, id, n, rev) => caminar(db, k, id, n, rev).catch((e) => { console.warn("cruces:", k, e?.message); return []; });

// ── Los bloques que pide cada página ──
// Un medio o un reportero: de qué empresas escribe más
export const empresasDe = async (db, que, id) => bloqueChips("x-emp", "De qué unicornios escribe más", (await cruza(db, que + "-uni", id, 16)).filter((x, i, l) => l.length > 1 || x.n > 1), "notas");
// Un tema: las empresas que más salen en sus noticias
export const empresasDeTema = async (db, k) => { const r = await cruza(db, "tema-uni", k, 14); return r.length < 2 ? "" : bloqueChips("x-emp", "Los unicornios que más salen en estas noticias", r, "notas"); };
// Un unicornio: las historias donde sale
export const historiasDeUni = async (db, id) => bloqueChips("x-his", "Sus historias completas", await cruza(db, "historia-uni", id, 8, true), "notas");
// Un sector o un país: quién invierte más ahí
export const inversionistasDe = async (db, que, id, nombre) => bloqueChips("x-inv", `Quién invierte más en ${esc(nombre)}`, await cruza(db, que === "sector" ? "fondo-sector" : "fondo-invierte-pais", id, 20, true), "unicornios");
// Una noticia: el estudio del que habla y las universidades que nombra
export async function estudioDeNota(db, art) {
  const [ps, ls] = await Promise.all([filas(db.prepare(`SELECT p.* FROM paper_noticias n JOIN papers p ON p.id = n.paper WHERE n.art = ? AND p.${LISTOS} AND p.dia <= ? LIMIT 3`).bind(art, visibleHasta())), cruza(db, "lugar-en-nota", art, 6)]);
  return { papers: ps, lugares: ls, chips: ls.length ? `<nav class="s-chips s-finos" aria-label="Universidades y centros de esta noticia">${ls.map((l) => `<a class="s-chip" href="${l.liga}">${esc(l.nombre)} <small>sus papers y noticias</small></a>`).join("")}</nav>` : "",
    bloque: ps.length ? bloque("x-estudio", ps.length === 1 ? "El estudio, explicado en español" : "Los estudios, explicados en español", `<ol class="p-filas">${ps.map(filaPaper).join("")}</ol>`) : "" };
}
const notasDe = (db, tabla, col, id, n) => filas(db.prepare(`SELECT ${COLUMNAS} FROM ${tabla} n JOIN articulos a ON a.id = n.art WHERE n.${col} = ? AND a.titulo IS NOT NULL ORDER BY n.t DESC LIMIT ${n}`).bind(id));
export const notasDePaper = async (db, id) => { const r = await notasDe(db, "paper_noticias", "paper", id, 10); return r.length ? bloque("x-notas", "Este estudio en las noticias", caja("estudio", id, r.length, renglones(r), { p: "n" })) : ""; };
export async function notasDeLugar(db, id, nombre) {
  const [r, c] = await Promise.all([notasDe(db, "lugar_noticias", "lugar", id, 60), db.prepare("SELECT COUNT(*) AS n FROM lugar_noticias WHERE lugar = ?").bind(id).first().catch(() => null)]); if (!r.length) return "";
  const van = r.slice(0, 8), mas = r.slice(8);
  return bloque("x-notas", `${esc(nombre)} en las noticias`, caja("lugar", id, c?.n || r.length, renglones(van) + (mas.length ? `<details class="c-mas-rondas x-mas"><summary class="boton">Ver ${cifra(mas.length)} más</summary>${renglones(mas)}</details>` : ""), { p: "n" }), c?.n > r.length ? `Las ${cifra(r.length)} más recientes de ${cifra(c.n)}` : "");
}
// Un unicornio: sus rondas en las noticias y con quién comparte inversionistas
export async function rondasDeUni(db, id) {
  const rs = await filas(db.prepare(`SELECT r.* FROM unicornios u JOIN rondas r ON ${RONDA_UNI} WHERE u.id = ? ORDER BY r.fecha DESC LIMIT 8`).bind(id)); if (!rs.length) return "";
  const fz = await fondosDeRondas(db, rs.map((r) => r.id));
  return bloque("x-rondas", rs.length === 1 ? "Su ronda más reciente" : "Sus rondas más recientes", `<ul class="x-rondas">${rs.map((r) => { const f = fz.get(r.id) || [];
    return `<li><p><b>${esc(usdM(r.usd))}</b>${r.etapa && r.etapa !== "Sin decir" ? ` · ${esc(r.etapa)}` : ""}${r.valuacion_usd ? ` · vale ${esc(usdM(r.valuacion_usd))}` : ""} <time datetime="${esc(r.fecha)}">${esc(fechaDia(r.fecha))}</time></p>${f.length ? `<p class="c-quien">${f.slice(0, 12).map((x) => `<a class="c-f${x.lidera === 1 ? " lid" : ""}" href="/capital/${esc(x.id)}">${esc(x.nombre)}</a>`).join("")}</p>` : ""}</li>`; }).join("")}</ul>`);
}
export const parecidasPorDinero = async (db, id) => bloqueChips("x-din", "Comparten inversionistas con ella", await cruza(db, "uni-uni", id, 12), "en común");
// Las rondas que son de un unicornio, para ligar su nombre en la tarjeta
export async function unisDeRondas(db, ids) { return new Map((ids.length ? await filas(db.prepare(`SELECT r.id AS ronda, u.id FROM rondas r JOIN unicornios u ON ${RONDA_UNI} WHERE r.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids))) : []).map((x) => [x.ronda, x.id])); }

// ── Los países ──
let paises = null, paisesT = 0;
// Cuánto hay de cada uno. Un país tiene página en los buscadores cuando junta al menos dos cosas distintas
export async function todosLosPaises(env) {
  if (paises && Date.now() - paisesT < 10 * 60e3) return paises;
  const db = env.DB, m = new Map(Object.keys(NOMBRE_PAIS).map((cc) => [cc, { cc, nombre: NOMBRE_PAIS[cc], slug: slugPais(cc), unis: 0, medios: 0, fondos: 0, invierten: 0, lugares: LUGARES.filter((l) => l[4].toUpperCase() === cc).length, temas: Object.keys(X).filter((k) => ccDe(X[k].pais) === cc) }]));
  const [us, ms, fs] = await Promise.all([filas(db.prepare("SELECT pais, COUNT(*) AS n FROM unicornios WHERE estado = 'listo' GROUP BY 1")), filas(db.prepare("SELECT pais, COUNT(*) AS n FROM medios WHERE pais <> '' AND total >= 3 GROUP BY 1")), filas(db.prepare("SELECT sede, COUNT(*) AS n FROM fondos WHERE sede <> '' AND unicornios > 0 GROUP BY 1"))]);
  for (const x of us) for (const p of x.pais.split(" y ")) if (m.has(ccDe(p))) m.get(ccDe(p)).unis += x.n;
  for (const x of ms) if (m.has(x.pais)) m.get(x.pais).medios = x.n;
  for (const x of fs) { const p = m.get(ccDe(x.sede.split(", ").pop())); if (p) p.fondos += x.n; }
  const l = [...m.values()].map((p) => ({ ...p, cosas: (p.unis > 0) + (p.medios >= 3) + (p.fondos > 0) + (p.lugares > 0) + (p.temas.length > 0) }));
  if (us.length && ms.length) { paises = l; paisesT = Date.now(); } return l;
}
export const paisesConPagina = async (env) => (await todosLosPaises(env)).filter((p) => p.cosas >= 2);
const loQueHay = (p) => [p.unis && `${cifra(p.unis)} ${p.unis === 1 ? "unicornio" : "unicornios"}`, p.fondos && `${cifra(p.fondos)} ${p.fondos === 1 ? "inversionista" : "inversionistas"}`, p.medios && `${cifra(p.medios)} ${p.medios === 1 ? "medio" : "medios"}`, p.lugares && `${cifra(p.lugares)} ${p.lugares === 1 ? "universidad o centro" : "universidades y centros"}`].filter(Boolean);

export async function rutaPaises(env, url, claro) {
  const s = url.pathname.replace(/^\/paises\/?/, "").replace(/\/+$/, "").toLowerCase(), todos = await todosLosPaises(env), db = env.DB;
  if (!s) {
    const l = todos.filter((p) => p.cosas >= 2).sort((a, b) => b.unis - a.unis || b.medios - a.medios);
    const cuerpo = `<section class="s-hero"><h1>Países</h1><p>Todo lo de cada país en una sola página: sus noticias, sus unicornios, quién invierte ahí, sus medios y sus universidades.</p></section>
    <ul class="x-paises">${l.map((p) => `<li><a href="/paises/${p.slug}"><i aria-hidden="true">${bandera(p.cc)}</i><span><b>${esc(p.nombre)}</b><small>${esc(loQueHay(p).slice(0, 3).join(" · "))}</small></span></a></li>`).join("")}</ul>`;
    return new Response(pagina({ titulo: "Países: noticias, unicornios, inversionistas y universidades de cada uno · Noticias CapitalTorreon", descripcion: `${l.length} países, cada uno con sus noticias, sus unicornios, quién invierte ahí, sus medios y sus universidades.`, canonica: BASE + "/paises", robots: INDEXAR, migas: [["Países", BASE + "/paises"]], claro, cuerpo,
      ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Países", url: BASE + "/paises", inLanguage: "es-MX", mainEntity: { "@type": "ItemList", numberOfItems: l.length, itemListElement: l.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: BASE + "/paises/" + p.slug, name: p.nombre })) } } }), { headers: cabeceras() });
  }
  const cc = ccDeSlug(s), p = todos.find((x) => x.cc === cc); if (!p) return Response.redirect(BASE + "/paises", 302);
  if (p.slug !== s) return Response.redirect(BASE + "/paises/" + p.slug, 301);   // otra forma de escribirlo
  const ns = nombresPais(cc), j = JSON.stringify(ns), ls = LUGARES.filter((l) => l[4].toUpperCase() === cc), tope = visibleHasta();
  const [us, notas, ponen, sede, medios, papers] = await Promise.all([
    p.unis ? filas(db.prepare(`SELECT ${COLS} FROM unicornios u WHERE estado = 'listo' AND EXISTS (SELECT 1 FROM json_each(?) j WHERE ' y ' || u.pais || ' y ' LIKE '% y ' || j.value || ' y %') ORDER BY fecha DESC, usd DESC LIMIT 6`).bind(j)) : [],
    // Las noticias que lo nombran en el título, de medios distintos
    filas(db.prepare(`SELECT ${COLUMNAS} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.importante IS NOT NULL AND a.calidad >= 5 ORDER BY a.publicado DESC LIMIT 80`).bind(`titulo : (${ns.map((n) => `"${n.replace(/[^\p{L}\p{N} ]/gu, " ").trim()}"`).join(" OR ")})`)),
    p.unis ? cruza(db, "fondo-invierte-pais", s, 16, true) : [], p.fondos ? cruza(db, "fondo-pais", s, 16, true) : [], p.medios ? cruza(db, "medio-pais", s, 24, true) : [],
    ls.length ? filas(db.prepare(`SELECT DISTINCT p.* FROM papers p, json_each(p.lugares) j WHERE j.value IN (SELECT value FROM json_each(?)) AND p.${LISTOS} AND p.dia <= ? ORDER BY p.dia DESC, p.canal = 'top' DESC, p.puntos DESC LIMIT 5`).bind(JSON.stringify(ls.map((l) => l[1])), tope)) : [],
  ]);
  const ya = new Map(); for (const a of notas) { const c = ya.get(a.dominio) || 0; if (c < 2) ya.set(a.dominio, c + 1); else a.fuera = 1; }
  const van = notas.filter((a) => !a.fuera).slice(0, 12), base = BASE + "/paises/" + p.slug, hay = loQueHay(p);
  const cajas = [[p.unis, "unicornios", "/unicornios/pais/"], [p.fondos, "inversionistas"], [p.medios, "medios"], [p.lugares, "universidades y centros"]].filter((x) => x[0]), nomUni = us.length ? ns.find((n) => us.some((u) => (" y " + u.pais + " y ").includes(" y " + n + " y "))) || p.nombre : "";
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/">Noticias</a><i>›</i><a href="/paises">Países</a><i>›</i><span>${esc(p.nombre)}</span></nav>
  <section class="s-hero"><h1>${bandera(cc)} Noticias de ${esc(p.nombre)}</h1><p>Lo más reciente de ${esc(p.nombre)}, junto y al día.</p><dl class="s-cifras s-cifras-cajas${cajas.length === 4 ? " cuatro" : ""}">${cajas.map(([n, t]) => `<div><dt>${esc(n === 1 ? t.replace("universidades y centros", "universidad o centro").replace(/(unicornio|inversionista|medio)s$/, "$1") : t)}</dt><dd>${cifra(n)}</dd></div>`).join("")}</dl></section>
  ${van.length ? bloque("x-notas", "En las noticias", caja("pais", cc, van.length, renglones(van)) + (p.temas.length ? `<nav class="s-chips">${p.temas.map((k) => `<a class="s-chip" href="/temas/${k}">${esc(nombreTemaDe(k))}</a>`).join("")}</nav>` : "")) : ""}
  ${us.length ? bloque("x-unis", `Sus unicornios`, caja("unipais", cc, p.unis, `<div class="p-lista u-rejilla" data-base="unicornios">${us.map((u) => cartaUni(u, true)).join("")}</div>${p.unis > us.length ? `<a class="boton s-mas" href="/unicornios/pais/${llano(nomUni)}">Ver los ${cifra(p.unis)}</a>` : ""}`, { p: "u" })) : ""}
  ${bloqueChips("x-inv", "Quién invierte más en sus empresas", ponen, "unicornios")}
  ${bloqueChips("x-sede", "Inversionistas con sede ahí", sede, "unicornios")}
  ${papers.length ? bloque("x-papers", "Lo último de su ciencia", caja("ppais", cc, papers.length, `<ol class="p-filas">${papers.map(filaPaper).join("")}</ol>`, { p: "p" })) : ""}
  ${ls.length ? bloqueChips("x-lug", "Sus universidades y centros", ls.map((l) => ({ nombre: l[1], liga: "/papers/lugares/" + lugarSlug(l[1]) }))) : ""}
  ${bloqueChips("x-med", "Sus medios", medios, "notas", p.medios > medios.length ? `Los ${medios.length} que más publican de ${cifra(p.medios)}` : "")}
  <div class="aviso" id="p-aviso" role="status" hidden></div>${us.length ? '<script src="/papers-lector.js?v=11" defer></script>' : ""}`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", "@id": base, name: p.nombre, url: base, inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" }, about: { "@type": "Country", name: p.nombre, identifier: cc },
    mainEntity: { "@type": "ItemList", itemListElement: [...van.slice(0, 10).map((a) => [BASE + "/noticia/" + a.id, a.titulo]), ...us.map((u) => [BASE + "/unicornios/" + u.id, u.empresa])].map(([url, name], i) => ({ "@type": "ListItem", position: i + 1, url, name })) } };
  return new Response(pagina({ titulo: `Noticias de ${p.nombre}${van[0] && Date.now() - van[0].publicado < 3 * 864e5 ? " hoy" : ""}: lo más reciente de todos los medios`, descripcion: `Lo más reciente de ${p.nombre} en las noticias${hay.length ? ` y ${lista3(hay.slice(0, 3))}` : ""}, en una sola página.`, canonica: base, robots: p.cosas >= 2 && !url.search ? INDEXAR : NO_INDEXAR, migas: [["Países", BASE + "/paises"], [p.nombre, base]], claro, cuerpo, ld }), { headers: cabeceras() });
}
// El mapa para buscadores de lo que une al sitio: los países, los sectores y los años, y la página de los cruces
export async function mapaCruces(env) {
  const r = await filas(env.DB.prepare("SELECT u, e FROM cruces_paginas WHERE e IN ('pais') ORDER BY u")), t = Math.floor(Date.now() / 864e5) * 864e5, us = r.length ? r.map((x) => x.u) : (await paisesConPagina(env)).map((p) => "/paises/" + p.slug);
  return new Response(conjunto(["/cruces", "/paises", ...us].map((u) => urlXml(BASE + u, t)).join("\n")), { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

// ── /cruces: el mapa ──
const estado = async (db) => new Map((await filas(db.prepare("SELECT k, v, nota, t FROM cruces_estado"))).map((x) => [x.k, x]));
// Cada entidad en su lugar, alrededor de un óvalo; una línea por cada par que tiene puente (llena si es directo, a rayas si solo se llega en diagonal)
function dibujo() {
  // Del centro de arriba, bajando por la derecha, al centro de abajo, y de regreso por la izquierda. Una entidad nueva se acomoda sola
  const orden = [...new Set([...["noticia", "historia", "tema", "tpaper", "paper", "autor", "lugar", "pais", "medio", "reportero", "anio", "sector", "unicornio", "ronda", "fondo"].filter((k) => ENTIDADES[k]), ...Object.keys(ENTIDADES)])], der = Math.ceil(orden.length / 2) - 1, W = 640, H = 110 + (der + 1) * 88, cx = W / 2, cy = H / 2, pos = new Map(), pares = new Map();
  orden.forEach((k, i) => {
    if (!i || i === der + 1) return pos.set(k, [cx, i ? H - 30 : 30]);
    const lado = i <= der ? 1 : -1, n = i <= der ? der : orden.length - der - 2, f = i <= der ? i : orden.length - i, y = 30 + f * (H - 60) / (n + 1); pos.set(k, [cx + lado * 205 * Math.sqrt(Math.max(0.35, 1 - ((y - cy) / (H / 2)) ** 2)), y]);
  });
  for (const p of PUENTES) if (p.de !== p.a) { const c = [p.de, p.a].sort().join("|"); pares.set(c, (pares.get(c) || false) || p.tipo !== "diagonal"); }
  return `<figure class="x-mapa"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa de cómo se une todo: ${orden.length} clases de páginas y las líneas que las conectan. Está descrito abajo, una por una.">
    ${[...pares].map(([c, d]) => { const [a, b] = c.split("|"), [x1, y1] = pos.get(a), [x2, y2] = pos.get(b), q = (m, z) => (m + (z - m) * 0.62).toFixed(0); return `<path class="${d ? "" : "dg"}" data-a="${a}" data-b="${b}" d="M${x1.toFixed(0)} ${y1.toFixed(0)}Q${q((x1 + x2) / 2, cx)} ${q((y1 + y2) / 2, cy)} ${x2.toFixed(0)} ${y2.toFixed(0)}"/>`; }).join("")}
    ${orden.map((k) => { const [x, y] = pos.get(k), t = ENTIDADES[k].varios.replace(/ (y centros|de inversión)$/, ""), w = t.length * 11.6 + 34; return `<a href="#e-${k}" data-e="${k}"><rect x="${(x - w / 2).toFixed(0)}" y="${(y - 25).toFixed(0)}" width="${w.toFixed(0)}" height="50" rx="25"/><text x="${x.toFixed(0)}" y="${(y + 7).toFixed(0)}">${esc(t)}</text></a>`; }).join("")}
  </svg><figcaption>Línea llena: se llega directo. Línea a rayas: en diagonal, pasando por otra. Toca una para ver a dónde lleva.</figcaption></figure>`;
}
export async function datosCruces(env) {
  const S = await estado(env.DB), v = (k) => S.get(k)?.v ?? null;
  return { entidades: Object.entries(ENTIDADES).map(([k, e]) => ({ id: k, nombre: e.varios, que_es: e.que, cuantas: v("entidad:" + k), pagina: BASE + e.dir })), puentes: PUENTES.map((p) => ({ id: p.k, de: p.de, a: p.a, tipo: TIPOS[p.tipo], ...(p.por ? { pasando_por: p.por } : {}), ida: p.que, ...(p.vuelve ? { vuelta: p.vuelve } : {}), ...(v("puente:" + p.k) != null ? { ligas: v("puente:" + p.k) } : {}) })), revisado: S.get("revision") ? new Date(S.get("revision").t).toISOString() : null, en_orden: S.get("revision") ? !S.get("revision").v : null };
}
// /api/v1/cruces: el mapa completo; con ?de=unicornio&id=openai, todo lo que toca a esa cosa
export async function apiCruces(env, q) {
  const de = String(q.get("de") || ""), id = String(q.get("id") || "").slice(0, 160).toLowerCase(), n = Math.max(1, Math.min(30, Number(q.get("n")) || 8)); if (!de) return { ...(await datosCruces(env)), uso: `${BASE}/api/v1/cruces?de=unicornio&id=openai` };
  if (!ENTIDADES[de]) return { error: `«de» debe ser una de estas: ${Object.keys(ENTIDADES).join(", ")}` };
  const r = await vecinos(env.DB, de, id, n); if (!r) return { error: `No hay ${ENTIDADES[de].uno.toLowerCase()} con ese id` };
  const con = (x) => ({ id: x.id, nombre: x.nombre, ...(x.liga ? { url: BASE + x.liga } : {}), ...(x.n > 1 ? { veces: x.n } : {}) });
  return { de: { clase: de, id, nombre: r.yo.nombre, ...(r.yo.liga ? { url: BASE + r.yo.liga } : {}) }, cruces: r.puentes.map((p) => ({ puente: p.puente, que: p.que, clase: p.a, tipo: TIPOS[p.tipo], son: p.son.map(con) })) };
}
export async function paginaCruces(env, claro) {
  const S = await estado(env.DB), v = (k) => S.get(k)?.v || 0, rev = S.get("revision"), guardadas = v("ligas"), E = Object.entries(ENTIDADES);
  const lado = (p, rev2) => { const z = ENTIDADES[rev2 ? p.de : p.a], n = v("puente:" + p.k); return `<li><a href="${esc(z.dir)}">${esc(z.varios)}</a><span>${esc(rev2 ? p.vuelve : p.que)}</span><small>${p.tipo === "diagonal" ? `en diagonal, por ${esc(ENTIDADES[p.por].varios.toLowerCase())}` : n ? `${cifra(n)} ${n === 1 ? "liga" : "ligas"}` : "directo"}</small></li>`; };
  const cuerpo = `<section class="s-hero"><h1>Cruces</h1><p>Nada de lo que hay aquí está suelto. Una noticia lleva al estudio del que habla, a la empresa, a quien le puso dinero, a quien la escribió y a cómo la contaron otros medios. Este es el mapa completo.</p>
    <dl class="s-cifras s-cifras-cajas x-cifras"><div><dt>clases de páginas</dt><dd>${E.length}</dd></div><div><dt>puentes entre ellas</dt><dd>${PUENTES.length}</dd></div>${guardadas ? `<div><dt>ligas guardadas</dt><dd>${cifra(E.length && [...new Map(PUENTES.filter((p) => p.tabla).map((p) => [p.tabla, v("puente:" + p.k)])).values()].reduce((a, b) => a + b, 0))}</dd></div>` : ""}</dl></section>
  ${dibujo()}
  ${E.map(([k, e]) => { const l = PUENTES.flatMap((p) => [...(p.de === k ? [lado(p, false)] : []), ...(p.a === k && p.vuelve ? [lado(p, true)] : [])]), n = v("entidad:" + k); return `<section class="s-bloque x-ent" id="e-${k}" aria-labelledby="t-${k}"><h2 class="s-h2" id="t-${k}"><a href="${esc(e.dir)}">${esc(e.varios)}</a>${n ? ` <small>${cifra(n)}</small>` : ""}</h2><p class="s-cuenta">${esc(e.que)}</p><ul class="x-puentes">${l.join("")}</ul></section>`; }).join("")}
  <section class="s-bloque"><h2 class="s-h2">Se mantiene solo</h2><p class="s-cuenta">Lo que llega nuevo se busca contra todo lo que ya había, y lo que ya había se compara con lo nuevo. Cuando aparece un inversionista, un país o un tema que no estaba, se abre su página y se avisa a los buscadores. Cada noche se revisan las ligas y las que ya no llevan a nada se quitan.${rev ? ` La última revisión fue el ${esc(fecha(rev.t))}.` : ""}</p><p class="s-cuenta">Para tu IA: <a href="/api/v1/cruces">/api/v1/cruces</a>, y con <a href="/api/v1/cruces?de=unicornio&amp;id=openai">una sola cosa</a>, todo lo que la toca.</p></section>
  <script>/* RLR · al señalar una, se encienden sus líneas */(function(){var m=document.querySelector('.x-mapa svg');if(!m)return;function pon(k){m.classList.toggle('con',!!k);m.querySelectorAll('path').forEach(function(p){p.classList.toggle('si',!!k&&(p.dataset.a===k||p.dataset.b===k))});var v={};if(k){v[k]=1;m.querySelectorAll('path.si').forEach(function(p){v[p.dataset.a]=v[p.dataset.b]=1})}m.querySelectorAll('a').forEach(function(a){a.classList.toggle('si',!!v[a.dataset.e])})}
  m.addEventListener('pointerover',function(e){var a=e.target.closest('a');pon(a&&a.dataset.e)});m.addEventListener('pointerleave',function(){pon()});m.addEventListener('focusin',function(e){var a=e.target.closest('a');pon(a&&a.dataset.e)})})()</script>`;
  const ld = { "@context": "https://schema.org", "@type": "Dataset", name: "Cruces: cómo se une todo en Noticias CapitalTorreon", description: "Las clases de páginas del sitio y los puentes que las unen: noticias, medios, reporteros, temas, papers, universidades, unicornios, inversionistas y países.", url: BASE + "/cruces", inLanguage: "es-MX", creator: { "@id": BASE + "/#casa" }, isAccessibleForFree: true, distribution: { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: BASE + "/api/v1/cruces" } };
  return new Response(pagina({ titulo: "Cruces: cómo se une cada noticia, paper, unicornio e inversionista · Noticias CapitalTorreon", descripcion: `El mapa de cómo se une todo: ${E.length} clases de páginas y ${PUENTES.length} puentes entre noticias, papers, unicornios, inversionistas, universidades y países.`, canonica: BASE + "/cruces", robots: INDEXAR, migas: [["Cruces", BASE + "/cruces"]], claro, cuerpo, ld }), { headers: cabeceras() });
}
