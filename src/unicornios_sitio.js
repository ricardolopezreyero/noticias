// RLR · Ricardo López Reyero · Las páginas de Unicornios: /unicornios (del más nuevo al más viejo, con su menú de temas) y
// /unicornios/<empresa> (qué hace, qué vende, cuánto vale, cuándo llegó y de dónde sale cada dato). Mismas fichas que Noticias.
import { pagina, esc, cifra, cabeceras, fechaDia, jsonDe, ICONO, noticia, INDEXAR, NO_INDEXAR, BASE, urlXml, conjunto, ACCIONES_JS, botonHoja, tresIconos, TRES_JS, SVG_IR, mandar } from "./sitios.js";
import { caja, MINIMO } from "./filtros_boton.js";
import { renglones, notasDeUni, cruceSector, slugSector } from "./cruces.js";
import { SECTORES_UNI, llaveUni } from "./unicornios.js";
import { conMarca, MARCA } from "./marca.js";
import { bandera, ccDe, ligaPais } from "./paises.js";
import { pestanas, reportesUnicornios } from "./fondos_sitio.js";
import { monitorUnicornios } from "./unicornios_monitor.js";

const cruces = () => import("./cruces_sitio.js");
// Se enseñan las que ya tienen su ficha completa y sus fotos
const VISIBLES = "estado = 'listo'";
export const DESDE = "2026-10-01";   // desde aquí se siguen al día: lo usan el canal y el monitor para hablar de «los nuevos»
// De las más antiguas a veces solo se sabe el mes o el año: se dice hasta donde se sabe
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const cuando = (f, p = 0) => { f = String(f || ""); return p === 2 || f.length === 4 ? f.slice(0, 4) : p === 1 || f.length === 7 ? `${MES[Number(f.slice(5, 7)) - 1]} ${f.slice(0, 4)}` : fechaDia(f); };
export const SELLO = { bolsa: "En bolsa", adquirida: "Adquirida", cerro: "Cerró" };
const LIBRO = "2";   // cada foto nueva trae su propia versión, para que nadie vea la anterior guardada
export const flag = (p) => bandera(ccDe(p));
// «Israel y Estados Unidos» lleva sus dos banderas y cabe en un renglón
const banderas = (p) => flag(p) || String(p || "").split(" y ").map(flag).filter(Boolean).join(" ");
const paisCorto = (p) => / y /.test(p) ? String(p).replace("Estados Unidos", "EE. UU.") : String(p || "");
export const casa = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const img = (u, f = {}) => `/unicornios/img/${esc(u.id)}-${f.k || 0}.jpg?v=${f.v || LIBRO}`;

// «1,200 millones de dólares», «más de 1,000 millones de dólares»
const dinero = (n) => cifra(Math.round(n / 1e6));
export const vale = (u) => `${u.mas ? "más de " : ""}US$${dinero(u.usd)} millones`;

const centro = (f) => String(f.c || "50,50").split(",").map((x) => Number(x) + "%").join(" ");

// RLR · la ficha: sus fotos se deslizan ahí mismo; a la izquierda a qué se dedica, a la derecha el país y, abajo de él, la fecha.
// Todo cae a la misma altura en todas: un renglón de nombre, espacio para tres de resumen y luego las etiquetas.
export function cartaUni(u, sinQuitar, k = 9) {
  const fotos = jsonDe(u.fotos, []).slice(0, 6), dom = casa(u.sitio), liga = "/unicornios/" + esc(u.id), varias = fotos.length > 1;
  const lam = (fotos.length ? fotos : [{}]).map((f, i) => `<img ${i ? "data-src" : "src"}="${img(u, f)}" alt="" ${i ? 'class="mas" ' : k < 6 ? 'fetchpriority="high" ' : 'loading="lazy" '}decoding="async" draggable="false" style="object-position:${esc(centro(f))}">`).join("");
  const flecha = (cl, nombre, d) => `<button type="button" class="g-fl ${cl}" title="${nombre}" aria-label="${nombre}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return `<article class="s-nota p-carta" data-id="${esc(u.id)}" data-area="${esc(u.sector || "Otro")}">
  <div class="p-foto u-fotos${varias ? " con-mas al-inicio" : ""}"><a class="u-tira" href="${liga}" tabindex="-1" draggable="false" aria-label="${esc(u.empresa)}${varias ? `: ${fotos.length} fotos` : ""}">${lam}</a>${varias ? `<div class="puntos" aria-hidden="true">${fotos.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>${flecha("g-ant", "Foto anterior", "M15 5l-7 7 7 7")}${flecha("g-sig", "Foto siguiente", "M9 5l7 7-7 7")}` : ""}</div>
  <a class="p-liga" href="${liga}">
  <div class="p-tx">
    <div class="u-cab"><span class="u-que"><span class="u-logo">${esc(String(u.empresa || "").slice(0, 1).toUpperCase())}${dom ? `<img src="/medio/${esc(dom)}" alt="" width="22" height="22" loading="lazy" onerror="this.remove()">` : ""}</span><span>${esc(u.sector || "")}</span></span><span class="u-donde"><b>${u.pais ? `${banderas(u.pais)} ${esc(paisCorto(u.pais))}` : ""}</b><time datetime="${esc(u.fecha)}">${esc(cuando(u.fecha, u.precision))}</time></span></div>
    <h2>${esc(u.empresa)}</h2>
    <p class="u-frase">${esc(u.frase)}.</p>
    <p class="p-insignias"><span class="p-ins si">${verbo(u)} ${vale(u)}</span>${SELLO[u.destino] ? `<span class="p-ins u-fue ${u.destino}">${SELLO[u.destino]}</span>` : u.etapa ? `<span class="p-ins">${esc(u.etapa)}</span>` : ""}</p>
  </div></a>
  <div class="pie p-pie"><a class="leer" href="${liga}">Leer más</a><span class="esp"></span><button type="button" class="icono gusta" data-acc="fav" title="Favorito" aria-label="Guardar en favoritos">${ICONO.corazon}</button><button type="button" class="icono" data-acc="copiar" title="Copiar la liga" aria-label="Copiar la liga">${ICONO.liga}</button><button type="button" class="icono" data-acc="compartir" title="Compartir" aria-label="Compartir">${ICONO.compartir}</button></div>
  ${sinQuitar ? "" : `<button type="button" class="quitar" data-acc="quitar" title="No me interesa" aria-label="No me interesa: quitar esta empresa">${ICONO.tacha}</button>`}
</article>`;
}

// ── La lista: se pide por partes, con lo que la persona busca. 24 fichas por vuelta ──
// La cifra es la del día en que llegó: después de un año, o si ya no es privada, se dice en pasado
export function verbo(u) { return u.destino || Date.now() - Date.parse(u.fecha) > 365 * 864e5 ? "Valía" : "Vale"; }
export const CADA = 24, COLS = "id, empresa, fecha, usd, mas, etapa, pais, sector, frase, sitio, fotos, destino, precision";
const FUE = { privada: "Siguen privadas", bolsa: "Salieron a bolsa", adquirida: "Adquiridas", cerro: "Cerraron" };
// Los títulos que llegaron con sus signos en clave (&#8211;, &amp;)
const legible = (t) => String(t || "").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&(amp|quot|apos|nbsp|lt|gt|rsquo|lsquo|ndash|mdash);/g, (_, n) => ({ amp: "&", quot: '"', apos: "'", nbsp: " ", lt: "<", gt: ">", rsquo: "’", lsquo: "‘", ndash: "–", mdash: "—" })[n]);
export const llano = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
async function resumenUni(env) {
  const [a, p] = await env.DB.batch([env.DB.prepare(`SELECT substr(fecha, 1, 4) AS x, COUNT(*) AS n FROM unicornios WHERE ${VISIBLES} GROUP BY 1 ORDER BY 1 DESC`), env.DB.prepare(`SELECT pais AS x, COUNT(*) AS n FROM unicornios WHERE ${VISIBLES} AND pais <> '' GROUP BY 1 ORDER BY 2 DESC, 1`)]);
  return { anios: a.results, paises: p.results, total: a.results.reduce((n, x) => n + x.n, 0) };
}
const loQuePide = (url, fijo = {}) => {
  const g = (k, n = 60) => String(url.searchParams.get(k) || "").slice(0, n).trim();
  const uno = SECTORES_UNI.find((x) => slugSector(x) === g("sector"));   // la página de un sector
  return { q: g("q"), sector: uno || "", anio: /^(19|20)\d\d$/.test(g("anio")) ? g("anio") : "", pais: g("pais"), fue: FUE[g("fue")] ? g("fue") : "", sectores: uno ? [uno] : g("sectores", 600).split("|").filter((x) => SECTORES_UNI.includes(x)), p: Math.max(1, Math.min(400, Number(g("p")) || 1)), ...fijo };
};
async function buscarUni(env, f, paises) {
  const w = [VISIBLES], v = [];
  if (f.anio) { w.push("fecha >= ? AND fecha < ?"); v.push(f.anio, String(Number(f.anio) + 1)); }
  if (f.pais) { w.push("(pais = ? OR pais LIKE ? OR pais LIKE ?)"); v.push(f.pais, f.pais + " y %", "% y " + f.pais); }
  if (f.fue) { w.push("destino = ?"); v.push(f.fue === "privada" ? "" : f.fue); }
  if (f.sectores.length) { w.push("sector IN (SELECT value FROM json_each(?))"); v.push(JSON.stringify(f.sectores)); }
  if (f.q) {
    const q = `%${f.q.replace(/[%_]/g, "")}%`, n = llano(f.q), ps = n.length > 3 ? paises.map((x) => x.x).filter((x) => llano(x).includes(n)) : [];
    w.push("(empresa LIKE ? OR frase LIKE ? OR ciudad LIKE ? OR id LIKE ? OR pais IN (SELECT value FROM json_each(?)))"); v.push(q, q, q, `%${n || "·"}%`, JSON.stringify(ps));
  }
  const orden = f.q ? "ORDER BY (empresa LIKE ?) DESC, fecha DESC, usd DESC" : "ORDER BY fecha DESC, usd DESC, id", ov = f.q ? [f.q.replace(/[%_]/g, "") + "%"] : [];
  const [r, c] = await env.DB.batch([env.DB.prepare(`SELECT ${COLS} FROM unicornios WHERE ${w.join(" AND ")} ${orden} LIMIT ${CADA} OFFSET ${(f.p - 1) * CADA}`).bind(...v, ...ov), env.DB.prepare(`SELECT COUNT(*) AS n FROM unicornios WHERE ${w.join(" AND ")}`).bind(...v)]);
  return { us: r.results, total: c.results[0].n };
}
export async function listaUnicornios(env, url) {
  const f = loQuePide(url), { paises } = f.q ? await resumenUni(env) : { paises: [] }, { us, total } = await buscarUni(env, f, paises);
  return new Response(us.map((u, k) => cartaUni(u, false, k + 9)).join(""), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-total": String(total), "x-robots-tag": "noindex" } });
}

export async function directorioUnicornios(env, url, claro, fijo = {}) {
  const favoritas = url.searchParams.get("ver") === "favoritas", f = loQuePide(url, fijo), R = await resumenUni(env);
  const { us, total } = favoritas ? { us: [], total: 0 } : await buscarUni(env, f, R.paises), libre = f.q || f.fue || (f.sectores.length && !fijo.sector) || url.searchParams.get("anio") || url.searchParams.get("pais");
  const ponen = f.p > 1 || libre ? "" : fijo.sector ? await cruces().then((C) => C.inversionistasDe(env.DB, "sector", slugSector(fijo.sector), enFrase(fijo.sector))) : fijo.pais && ligaPais(fijo.pais) ? await cruces().then((C) => C.inversionistasDe(env.DB, "pais", ligaPais(fijo.pais).slice(8), fijo.pais)) : "";
  const chip = (attr, texto, on) => `<button type="button" ${attr} aria-pressed="${on ? "true" : "false"}"${on ? ' class="on"' : ""}>${esc(texto)}</button>`;
  const dentro = `<nav class="temas" id="temas" aria-label="Temas">${chip("data-todo", "Todo", true)}${SECTORES_UNI.map((s) => chip(`data-area="${esc(s)}"`, s)).join("")}</nav>`;
  const op = (l, v) => l.map(([x, t]) => `<option value="${esc(x)}"${x === v ? " selected" : ""}>${esc(t)}</option>`).join("");
  const suLista = fijo.anio ? ["unianio", fijo.anio] : fijo.pais ? ["unipais", ccDe(fijo.pais)] : fijo.sector ? ["unisector", slugSector(fijo.sector)] : null, lleva = !!suLista?.[1] && !favoritas && total > MINIMO, conCaja = (x) => lleva ? caja(...suLista, total, x, { p: "f" }) : x;   // el botón «Filtrar», en los micrositios, en lugar de los tres menús; en la portada se quedan los menús
  const filtros = favoritas ? "" : `<form class="u-busca${lleva ? " sola" : ""}" id="u-busca" action="/unicornios" method="get" role="search">
    <input type="search" name="q" value="${esc(f.q)}" placeholder="Busca una empresa o un país" aria-label="Buscar" autocomplete="off" enterkeyhint="search">
    ${lleva ? ["anio", "pais", "fue"].map((k) => f[k] ? `<input type="hidden" name="${k}" value="${esc(f[k])}">` : "").join("") : `<select name="anio" aria-label="Año en que llegó"><option value="">Año</option>${op(R.anios.map((x) => [x.x, `${x.x} (${x.n})`]), f.anio)}</select><select name="pais" aria-label="País"><option value="">País</option>${op(R.paises.filter((x) => !/ y /.test(x.x)).map((x) => [x.x, `${x.x} (${x.n})`]), f.pais)}</select><select name="fue" aria-label="Qué fue de ella"><option value="">Hoy</option>${op(Object.entries(FUE), f.fue)}</select>`}
    ${f.sector ? `<input type="hidden" name="sector" value="${slugSector(f.sector)}">` : ""}<noscript><button class="boton">Buscar</button></noscript></form>
  <p class="s-cuenta u-total" id="u-total" role="status">${dinero(total * 1e6)} ${total === 1 ? "empresa" : "empresas"}</p>`;
  const donde = fijo.anio ? ` de ${fijo.anio}` : fijo.pais ? ` de ${fijo.pais}` : fijo.sector ? ` de ${enFrase(fijo.sector)}` : "", h1 = favoritas ? "Tus unicornios favoritos" : donde ? `Los unicornios${donde}` : "Todos los unicornios del mundo";
  const ruta = fijo.anio ? "/unicornios/anio/" + fijo.anio : fijo.pais ? "/unicornios/pais/" + llano(fijo.pais) : fijo.sector ? "/unicornios/sector/" + slugSector(fijo.sector) : "/unicornios", canonica = BASE + ruta;
  const cuerpo = `<section class="p-cabeza"><div><h1>${esc(h1)}</h1>${favoritas ? "" : `<p class="p-fecha">${fijo.anio ? `Las empresas que llegaron a valer mil millones de dólares en ${fijo.anio}` : fijo.pais ? "Las empresas de ahí que llegaron a valer mil millones de dólares" : fijo.sector ? "Las empresas de este tema que llegaron a valer mil millones de dólares, de la más nueva a la más antigua" : "Las empresas que llegaron a valer mil millones de dólares, de la más nueva a la más antigua"}</p>`}</div></section>
  ${favoritas ? "" : pestanas("/unicornios")}${fijo.sector ? cruceSector(fijo.sector) : fijo.pais && ligaPais(fijo.pais) ? `<nav class="s-chips x-salto" aria-label="Este país en las otras secciones"><span>También</span><a class="s-chip" href="${ligaPais(fijo.pais)}">Todo de ${esc(fijo.pais)}: noticias, medios y universidades</a></nav>` : ""}
  ${filtros}
  ${conCaja(`<div class="p-lista u-rejilla" id="p-feed" data-base="unicornios" data-dia="${favoritas ? "" : "todos"}"${favoritas ? " data-favoritas" : ` data-total="${total}" data-cada="${CADA}"`}>${favoritas ? '<p class="s-cuenta">Buscando tus favoritos…</p>' : us.map((u, k) => cartaUni(u, false, k)).join("")}</div>
  <p class="s-cuenta p-nada" id="p-nada"${favoritas || us.length ? " hidden" : ""}>No hay unicornios con eso. <button type="button" class="boton" data-acc="todas">Ver todos</button></p>
  ${favoritas ? "" : `<div id="u-mas" class="u-mas"${total > f.p * CADA ? "" : " hidden"}><a class="boton" href="?${esc(new URLSearchParams({ ...Object.fromEntries(url.searchParams), p: f.p + 1 }).toString())}">Ver más</a></div>`}`)}
  <div class="aviso" id="p-aviso" role="status" hidden></div>
  ${favoritas ? "" : `<nav class="s-bloque u-indice" aria-label="Por tema, por año y por país"><h2 class="s-h2" id="sectores">Por tema</h2><p class="u-ligas">${SECTORES_UNI.filter((s) => s !== "Otro").map((s) => `<a class="s-chip" href="/unicornios/sector/${slugSector(s)}">${esc(s)}</a>`).join("")}</p><h2 class="s-h2" id="anios">Por año</h2><p class="u-ligas">${R.anios.map((x) => `<a class="s-chip" href="/unicornios/anio/${x.x}">${x.x} <small>${x.n}</small></a>`).join("")}</p>
    <h2 class="s-h2">Por país</h2><p class="u-ligas">${R.paises.filter((x) => !/ y /.test(x.x)).map((x) => `<a class="s-chip" href="/unicornios/pais/${llano(x.x)}">${flag(x.x)} ${esc(x.x)} <small>${x.n}</small></a>`).join("")}</p></nav>`}
  ${ponen}
  <section class="s-bloque p-como" aria-labelledby="p-como"><h2 class="s-h2" id="p-como">Cómo se hace</h2>
    <p class="s-cuenta">Un unicornio es una empresa que, siendo privada (sin cotizar en bolsa), llegó a valer mil millones de dólares o más. Aquí está cada una como era cuando llegó, aunque después haya salido a bolsa, la hayan comprado o haya cerrado; en ese caso lleva su etiqueta. Todos los días a las 6:30 de la mañana (hora de México) se revisan los medios para encontrar a las nuevas. Cada ficha se escribe en español con IA a partir del sitio de la empresa, de notas de prensa, de la enciclopedia y de listas públicas de unicornios, y dice de dónde sale cada dato. Las más antiguas a veces solo tienen el mes o el año. No es una recomendación para invertir.</p></section>
  <script src="/papers-lector.js?v=11" defer></script>`;
  const nombre = donde ? `Unicornios${donde}` : "Todos los unicornios del mundo";
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: nombre + " · las empresas que llegaron a mil millones de dólares", url: canonica, inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" },
    mainEntity: { "@type": "ItemList", numberOfItems: total, itemListElement: us.map((u, i) => ({ "@type": "ListItem", position: i + 1, url: BASE + "/unicornios/" + u.id, name: u.empresa })) } };
  return new Response(pagina({ titulo: `${nombre}: las empresas que llegaron a mil millones de dólares · Noticias CapitalTorreon`, descripcion: donde ? `${total} ${total === 1 ? "empresa" : "empresas"}${donde} que llegaron a valer mil millones de dólares: qué hace cada una, cuándo llegó, cuánto valía y qué fue de ella.` : `${dinero(R.total * 1e6)} empresas que han llegado a valer mil millones de dólares, de ${R.paises.length} países: qué hace cada una, cuándo llegó, cuánto valía y qué fue de ella. Se actualiza todos los días.`,
    canonica, robots: favoritas || libre || f.p > 1 ? NO_INDEXAR : INDEXAR, migas: [["Unicornios", BASE + "/unicornios"], ...(donde ? [[fijo.anio || fijo.pais || fijo.sector, canonica]] : [])], claro, cuerpo, ld, modo: "unicornios", menu: { ver: favoritas ? "favoritas" : "dia", dentro } }), { headers: cabeceras() });
}

export async function fichasUnicornios(env, url) {
  const ids = String(url.searchParams.get("ids") || "").split(",").filter((x) => /^[a-z0-9-]{1,80}$/.test(x)).slice(0, 200);
  const r = ids.length ? await env.DB.prepare("SELECT * FROM unicornios WHERE id IN (SELECT value FROM json_each(?)) AND estado = 'listo'").bind(JSON.stringify(ids)).all().then((x) => x.results).catch(() => []) : [];
  const por = new Map(r.map((u) => [u.id, u]));
  return new Response(ids.map((id) => por.get(id)).filter(Boolean).map((u) => cartaUni(u)).join(""), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

// Las fotos se guardan aquí. Solo las que hizo la casa llevan la marca; las de la empresa o de un medio no se tocan
export async function imagenUni(env, url) {
  const m = url.pathname.match(/^\/unicornios\/img\/([a-z0-9-]{1,80})-(\d)\.jpg$/); if (!m) return new Response("no", { status: 404 });
  const llave = llaveUni(m[1], m[2]), o = await env.FOTOS.get(llave); if (!o) return new Response("no", { status: 404 });
  const h = { "content-type": o.httpMetadata?.contentType || "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" };
  if (o.customMetadata?.de === "casa" && o.customMetadata?.marca !== MARCA) { const r = await conMarca(env, llave, o); return new Response(r.b, { headers: { ...h, "content-type": r.tipo } }); }
  return new Response(o.body, { headers: h });
}

export async function sitioUnicornio(env, ctx, url, claro) {
  const id = decodeURIComponent(url.pathname.slice(12)).toLowerCase().replace(/\/+$/, ""); if (!/^[a-z0-9-]{1,80}$/.test(id)) return null;
  const u = await env.DB.prepare("SELECT * FROM unicornios WHERE id = ? AND estado IN ('listo', 'repetida')").bind(id).first(); if (!u) return null;
  if (u.estado === "repetida") { const a = String(u.motivo || "").match(/^es la misma que ([a-z0-9-]+)$/)?.[1]; return a && a !== id ? Response.redirect(BASE + "/unicornios/" + a, 301) : null; }   // la misma empresa con otro nombre
  ctx.waitUntil(env.DB.prepare("UPDATE unicornios SET vistas = vistas + 1 WHERE id = ?").bind(id).run().catch(() => {}));
  const mas = await env.DB.prepare(`SELECT * FROM unicornios WHERE ${VISIBLES} AND id <> ? ORDER BY sector = ? DESC, ABS(julianday(fecha) - julianday(?)) LIMIT 6`).bind(id, u.sector, u.fecha).all().then((x) => x.results).catch(() => []);
  // Todos los que se sabe que invirtieron, cada uno con su página; primero quien encabezó
  const inv = await env.DB.prepare("SELECT f.id, f.nombre, x.lidera FROM unicornio_fondos x CROSS JOIN fondos f ON f.id = x.fondo WHERE x.unicornio = ? ORDER BY x.lidera DESC, f.unicornios DESC, f.nombre LIMIT 80").bind(id).all().then((x) => x.results).catch(() => []);
  const [enNotas, rondas, parecidas, susHistorias] = await Promise.all([notasDeUni(env.DB, id, 8), cruces().then((C) => C.rondasDeUni(env.DB, id)), cruces().then((C) => C.parecidasPorDinero(env.DB, id)), cruces().then((C) => C.historiasDeUni(env.DB, id))]), anio = String(u.fecha || "").slice(0, 4), suPais = String(u.pais || "").split(" y ").filter(Boolean);
  const masDe = [[anio && "/unicornios/anio/" + anio, anio], ...suPais.map((p) => ["/unicornios/pais/" + llano(p), (flag(p) + " " + p).trim()]), [u.sector && u.sector !== "Otro" && "/unicornios/sector/" + slugSector(u.sector), u.sector], ...suPais.map((p) => [ligaPais(p), "Todo de " + p])].filter((x) => x[0]);
  const ligaInv = (f) => `<a href="/capital/${esc(f.id)}">${esc(f.nombre.replace(/ \(.*?\)$/, ""))}</a>`, pocos = inv.length <= 6, invirtieron = inv.length ? inv.slice(0, pocos ? 6 : 5).map(ligaInv).join(", ") + (pocos ? "" : ` y <a href="#u-inv">${inv.length - 5} más</a>`) : (JSON.parse(u.datos || "{}").inversionistas || []).map(esc).join(", ");
  const nueva = Date.now() - Date.parse(u.fecha) < 150 * 864e5;
  const d = jsonDe(u.datos, {}), fotos = jsonDe(u.fotos, []), fuentes = jsonDe(u.fuentes, []), canonica = BASE + "/unicornios/" + u.id, dom = casa(u.sitio);
  const credito = (f) => f.casa ? "Ilustración hecha con IA; no es una foto de la empresa" : `Foto: <a href="${esc(f.l)}" target="_blank" rel="noopener">${esc(f.de)}</a>`;
  const lam = fotos.map((f, i) => `<div class="p-lam"><img src="${img(u, f)}" alt="${esc(u.empresa)}: ${esc(u.frase)}" ${i ? 'loading="lazy" ' : ""}decoding="async" style="object-position:${esc(centro(f))}"><span class="u-credito">${credito(f)}</span></div>`).join("");
  const figura = !fotos.length ? "" : `<figure class="p-figura p-carrusel"><div class="p-car" tabindex="0" aria-label="${fotos.length} ${fotos.length === 1 ? "foto" : "fotos; desliza a la derecha"}">${lam}</div>${fotos.length > 1 ? `<div class="p-car-pie"><span>${fotos.length} fotos · desliza →</span><span class="p-car-pts">${fotos.map((_, i) => `<i${i ? "" : ' class="si"'}></i>`).join("")}</span></div><script>(()=>{const c=document.currentScript.parentNode,r=c.querySelector('.p-car'),ps=c.querySelectorAll('.p-car-pts i');r.addEventListener('scroll',()=>{const k=Math.round(r.scrollLeft/r.clientWidth);ps.forEach((x,j)=>x.classList.toggle('si',j===k))},{passive:true})})()</script>` : ""}</figure>`;
  const dato = (t, v) => v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "";
  const tres = tresIconos("unicornios", u.id, canonica, u.empresa + ": " + u.frase);
  const cuerpo = `<article class="p-lectura" data-id="${esc(u.id)}" data-lee="unicornio:${esc(u.id)}">
    <header class="p-cab">
      <p class="s-meta">${dom ? `<img class="u-logo-ch" src="/medio/${esc(dom)}" alt="" width="18" height="18" onerror="this.remove()">` : ""}<span>${esc(u.sector || "")}</span>${u.pais ? `<i>·</i><span>${banderas(u.pais)} ${esc(u.pais)}</span>` : ""}<i>·</i><time datetime="${esc(u.fecha)}">${esc(cuando(u.fecha, u.precision))}</time>${SELLO[u.destino] ? ` <span class="p-ins u-fue ${u.destino}">${SELLO[u.destino]}</span>` : ""}</p>
      <h1>${esc(u.empresa)}</h1>
      <p class="u-dia">${d.archivo ? "La empresa en fotos" : "Así era cuando se volvió unicornio"}</p>
      <div class="s-arriba">${tres}</div>
    </header>
    ${figura}
    <p class="p-frase">${esc(u.frase)}.</p>
    <dl class="u-datos">${dato(verbo(u), vale(u))}${dato("Llegó a unicornio", `<a href="/unicornios/anio/${anio}">${esc(cuando(u.fecha, u.precision))}</a>`)}${dato("Ronda", [esc(/^ronda( privada| de (capital|financiamiento|financiaci[oó]n))?$/i.test(u.etapa) ? "" : u.etapa), u.monto ? `US$${dinero(u.monto)} millones` : ""].filter(Boolean).join(" · "))}${dato("Sede", [esc(u.ciudad || ""), suPais.map((p) => `<a href="/unicornios/pais/${llano(p)}">${esc(p)}</a>`).join(" y ")].filter(Boolean).join(", "))}${dato("Fundada", u.fundada || "")}${dato("Fundadores", (d.fundadores || []).map(esc).join(", "))}${dato("Invirtieron", invirtieron)}</dl>
    <section class="p-sec"><h2>Qué hace</h2>${(d.que_hace || []).map((x) => `<p>${esc(x)}</p>`).join("")}</section>
    ${(d.vende || []).length ? `<section class="p-sec u-vende"><h2>Qué vende</h2><ul>${d.vende.map((x) => { const i = x.indexOf(":"); return `<li>${i > 0 && i < 70 ? `<strong>${esc(x.slice(0, i))}:</strong>${esc(x.slice(i + 1))}` : esc(x)}</li>`; }).join("")}</ul></section>` : ""}
    ${d.clientes ? `<section class="p-sec"><h2>Quién la usa</h2><p>${esc(d.clientes)}</p></section>` : ""}
    ${d.camino ? `<section class="p-sec"><h2>De dónde venía</h2><p>${esc(d.camino)}</p></section>` : ""}
    ${SELLO[u.destino] ? `<section class="p-sec u-despues"><h2>Qué fue de ella</h2><p><strong>${u.destino === "bolsa" ? "Salió a bolsa" : u.destino === "adquirida" ? "La compraron" : "Cerró"}${u.destino_fecha ? ` en ${esc(cuando(u.destino_fecha))}` : ""}.</strong> ${esc(d.despues || (u.destino_nota ? u.destino_nota + "." : ""))}</p></section>` : d.despues ? `<section class="p-sec"><h2>Qué siguió</h2><p>${esc(d.despues)}</p></section>` : ""}
    ${pocos ? "" : `<section class="p-sec" id="u-inv"><h2>Quién le ha invertido</h2><p class="c-quien">${inv.map((f) => `<a class="c-f${f.lidera ? " lid" : ""}" href="/capital/${esc(f.id)}">${esc(f.nombre)}</a>`).join("")}</p>${inv.some((f) => f.lidera) ? '<p class="s-cuenta">En naranja, quien encabezó una ronda.</p>' : ""}</section>`}
    <div class="u-acciones"><div class="s-acciones">${tres}${u.sitio ? `<a class="boton" href="${esc(u.sitio)}" target="_blank" rel="noopener">Ir a ${esc(dom || casa(u.sitio))} ${SVG_IR}</a>` : ""}${botonHoja("unicornio", u.id)}</div></div>
    <section class="p-cita" aria-labelledby="u-fuentes"><h2 id="u-fuentes">De dónde sale</h2>
      <p class="p-nota">Ficha escrita en español con IA a partir del sitio de la empresa y de estas fuentes. Esta ficha se queda como registro del momento en que llegó a unicornio${d.archivo ? "; se armó en diciembre de 2026, así que algunas fotos y datos pueden ser más recientes" : ": las fotos y los datos son los que había entonces"}. La valuación es la de ${esc(cuando(u.fecha, u.precision))}. Hoy puede ser distinta.${u.respaldo !== "cita" ? " La fecha y la valuación salen de listas públicas de unicornios, no de una nota de prensa." : ""} No es una recomendación para invertir.</p>
      <ul class="u-fuentes">${fuentes.map((f) => `<li><a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(legible(f.t))}</a> <small>${esc(f.f)}</small></li>`).join("")}</ul></section>
    ${mandar(canonica, `${u.empresa}: ${u.frase}`)}
  </article>
  ${enNotas.notas.length ? `<section class="s-bloque" aria-labelledby="u-notas"><h2 class="s-h2" id="u-notas">${esc(u.empresa)} en las noticias</h2>${caja("empresa_corta", u.id, enNotas.total, `${renglones(enNotas.notas)}${enNotas.total > enNotas.notas.length ? `<a class="boton s-mas" href="/unicornios/${esc(u.id)}/noticias">Ver las ${cifra(enNotas.total)} noticias</a>` : ""}`)}</section>` : ""}
  ${susHistorias}${rondas}${parecidas}
  ${u.sector && u.sector !== "Otro" ? cruceSector(u.sector) : ""}
  <section class="s-bloque"><h2 class="s-h2">Más unicornios</h2><p class="u-ligas">${masDe.map(([l, t]) => `<a class="s-chip" href="${l}">${esc(t)}</a>`).join("")}</p></section>
  ${mas.length ? `<section class="s-bloque"><h2 class="s-h2">Otros unicornios de esos años</h2>${caja("unicos", u.id, mas.length, `<div class="p-lista u-rejilla" data-base="unicornios">${mas.map((x) => cartaUni(x, true)).join("")}</div>`, { p: "u" })}</section>` : ""}
  <div class="s-aviso" role="status" hidden></div><div class="aviso" id="p-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>${TRES_JS}
  <script src="/papers-lector.js?v=11" defer></script>`;
  const org = { "@type": "Organization", name: u.empresa, description: u.frase, ...(u.sitio ? { url: u.sitio } : {}), ...(u.fundada ? { foundingDate: String(u.fundada) } : {}), ...((d.fundadores || []).length ? { founder: d.fundadores.map((n) => ({ "@type": "Person", name: n })) } : {}), ...(u.pais ? { address: { "@type": "PostalAddress", ...(u.ciudad ? { addressLocality: u.ciudad } : {}), addressCountry: ccDe(u.pais) || u.pais } } : {}) };
  const ld = { "@context": "https://schema.org", "@type": "Article", "@id": canonica, url: canonica, headline: corto(`${u.empresa}, ${nueva ? "nuevo unicornio" : "unicornio desde " + u.fecha.slice(0, 4)}: ${u.frase}`, 110), description: u.resumen, inLanguage: "es-MX", datePublished: new Date(u.listo || u.creado).toISOString(), dateModified: new Date(u.listo || u.creado).toISOString(), image: fotos.map((f) => BASE + img(u, f)), author: { "@id": BASE + "/#casa" }, publisher: { "@id": BASE + "/#casa" }, isPartOf: { "@id": BASE + "/#sitio" }, about: org, citation: fuentes.map((f) => ({ "@type": "NewsArticle", name: f.t, url: f.u })) };
  return new Response(pagina({ titulo: `${u.empresa}: ${nueva ? "qué hace y cuánto vale el nuevo unicornio" : "qué hacía y cuánto valía cuando se volvió unicornio"}${u.pais ? " de " + u.pais : ""} · Unicornios`, descripcion: u.resumen, canonica, robots: INDEXAR, tipo: "article", migas: [["Unicornios", BASE + "/unicornios"], [u.empresa, canonica]], claro, cuerpo, ld, modo: "unicornios", imagen: `${BASE}/og/u/${u.id}.jpg?v=${fotos[0]?.v || 1}`, imagenAlt: `${u.empresa}: ${u.frase}` }), { headers: cabeceras() });
}
const enFrase = (s) => /^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);   // «fintech y pagos», pero «IA»
const corto = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s);

// ── /unicornios/<empresa>/noticias: todas las notas que hablan de ella, de la más nueva a la más vieja ──
const POR_VUELTA = 40;
async function noticiasDeUni(env, url, claro, id) {
  const u = await env.DB.prepare("SELECT id, empresa, frase FROM unicornios WHERE id = ? AND estado = 'listo'").bind(id).first(); if (!u) return null;
  const antes = Number(url.searchParams.get("antes")) || 0, { notas, total } = await notasDeUni(env.DB, id, POR_VUELTA + 1, antes); if (!notas.length) return Response.redirect(BASE + "/unicornios/" + id, 302);
  const van = notas.slice(0, POR_VUELTA), base = BASE + "/unicornios/" + id;
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/unicornios">Unicornios</a><i>›</i><a href="/unicornios/${esc(id)}">${esc(u.empresa)}</a><i>›</i><span>Noticias</span></nav>
  <section class="s-hero"><h1>${esc(u.empresa)} en las noticias</h1><p>${cifra(total)} ${total === 1 ? "noticia que habla" : "noticias que hablan"} de esta empresa, de la más nueva a la más vieja.</p></section>
  ${caja("empresa", id, total, `<div class="s-lista">${van.map((a) => noticia(a, true)).join("")}</div>
  ${notas.length > POR_VUELTA ? `<a class="boton s-mas" href="/unicornios/${esc(id)}/noticias?antes=${van[van.length - 1].nt}">Ver más antiguas</a>` : ""}`)}`;
  return new Response(pagina({ titulo: `${u.empresa} en las noticias · Unicornios`, descripcion: `Las noticias que hablan de ${u.empresa}, de todos los medios y en español.`, canonica: base + "/noticias", robots: NO_INDEXAR, migas: [["Unicornios", BASE + "/unicornios"], [u.empresa, base], ["Noticias", base + "/noticias"]], claro, cuerpo, modo: "unicornios" }), { headers: cabeceras() });
}

export async function mapaUnicornios(env) {
  const R = await resumenUni(env), r = await env.DB.prepare(`SELECT id, listo, fotos FROM unicornios WHERE ${VISIBLES} ORDER BY fecha DESC LIMIT 20000`).all().then((x) => x.results).catch(() => []);
  return new Response(conjunto([urlXml(BASE + "/unicornios", Date.now()), ...R.anios.map((x) => urlXml(BASE + "/unicornios/anio/" + x.x, Date.now())), ...SECTORES_UNI.filter((s) => s !== "Otro").map((s) => urlXml(BASE + "/unicornios/sector/" + slugSector(s), Date.now())), ...R.paises.filter((x) => !/ y /.test(x.x)).map((x) => urlXml(BASE + "/unicornios/pais/" + llano(x.x), Date.now())), ...r.map((u) => urlXml(BASE + "/unicornios/" + u.id, u.listo, `<image:image><image:loc>${BASE}${img(u, JSON.parse(u.fotos)[0])}</image:loc></image:image>`))].join("\n")), { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}

export async function rutaUnicornios(req, env, ctx, url, claro) {
  const p = url.pathname;
  if (p === "/unicornios" || p === "/unicornios/") return directorioUnicornios(env, url, claro);
  if (p === "/unicornios/monitor" || p === "/unicornios/monitor/") return monitorUnicornios(req, env, ctx, url, claro);
  if (p === "/unicornios/reportes" || p === "/unicornios/reportes/") return reportesUnicornios(req, env, ctx, url, claro);
  if (p === "/unicornios/lista") return listaUnicornios(env, url);
  const por = p.match(/^\/unicornios\/(anio|pais|sector)\/([a-z0-9-]{2,60})\/?$/);
  if (por) {
    const R = await resumenUni(env), x = por[1] === "sector" ? SECTORES_UNI.find((y) => y !== "Otro" && slugSector(y) === por[2]) : por[1] === "anio" ? R.anios.find((y) => y.x === por[2])?.x : R.paises.find((y) => llano(y.x) === por[2])?.x;
    return x ? directorioUnicornios(env, url, claro, { [por[1]]: x, ...(por[1] === "sector" ? { sectores: [x] } : {}) }) : Response.redirect(url.origin + "/unicornios", 302);
  }
  if (p === "/unicornios/fichas") return fichasUnicornios(env, url);
  if (p.startsWith("/unicornios/img/")) return imagenUni(env, url);
  const nt = p.match(/^\/unicornios\/([a-z0-9-]{1,80})\/noticias\/?$/); if (nt) return (await noticiasDeUni(env, url, claro, nt[1])) || Response.redirect(url.origin + "/unicornios", 302);
  return (await sitioUnicornio(env, ctx, url, claro)) || Response.redirect(url.origin + "/unicornios", 302);
}
