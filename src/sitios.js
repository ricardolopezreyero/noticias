// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Los sitios de los medios: /medios (todos, con buscador en todo el almacén) y /medios/<dominio> (todas sus noticias,
// de la más nueva a la más vieja, cada una con su fecha). Se arman aquí mismo, ya llenos: se ven sin esperar y los buscadores los leen.
// Tocar una noticia lleva a la nota en su medio: aquí se junta todo, y cada quien se va a su medio.

import { TEMAS } from "./fuentes.js";
import { FIRMA_SQL, idValido } from "./reporteros.js";

const BASE = "https://noticias.capitaltorreon.com";
const POR_PAGINA = 40;
export const NO_SON_MEDIOS = ["news.google.com", "bing.com", "www.bing.com", "msn.com"];
const ZONA = "America/Mexico_City";
const TEMAS_NOMBRE = { ...TEMAS, otros: "Otros" };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const nombreMedio = (fuente, dominio) => String(fuente || dominio || "").split(" · ")[0].trim() || dominio;
const dominioValido = (d) => /^[a-z0-9.-]{3,80}$/.test(d) && d.includes(".") && !NO_SON_MEDIOS.includes(d);
const fecha = (t, conHora = true) => new Intl.DateTimeFormat("es-MX", { timeZone: ZONA, day: "numeric", month: "short", year: "numeric", ...(conHora ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}) }).format(new Date(t)).replace(/\./g, "");
const cifra = (n) => Number(n || 0).toLocaleString("es-MX");
function hace(t) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 60) return m < 1 ? "ahora" : "hace " + m + " min";
  const h = Math.round(m / 60); if (h < 24) return "hace " + h + " h";
  const d = Math.round(h / 24); return d === 1 ? "ayer" : "hace " + d + " días";
}

// La búsqueda: cada palabra cuenta (todas deben estar), y basta con el principio de la palabra
function consultaFts(q) {
  const palabras = String(q || "").normalize("NFKC").replace(/["*^():]/g, " ").split(/\s+/).filter((w) => w.length >= 2).slice(0, 8);
  return palabras.length ? palabras.map((w) => '"' + w.replace(/"/g, "") + '"*').join(" ") : "";
}

// RLR · el directorio al día: cada cinco minutos se recalculan los medios con noticias nuevas o recién redactadas
export async function medioAlDia(env) {
  const db = env.DB, ahora = Date.now();
  const u = await db.prepare("SELECT MAX(cambiado) AS t FROM medios").first().catch(() => null);
  const desde = (u?.t || 0) - 45 * 60_000;   // la ficha (título) llega después del alta: media hora de colchón
  const r = await db.prepare("SELECT DISTINCT dominio FROM articulos WHERE creado > ? AND dominio IS NOT NULL AND dominio <> '' LIMIT 400").bind(desde).all();
  const doms = r.results.map((x) => x.dominio).filter(dominioValido);
  if (!doms.length) return 0;
  const sql = `INSERT INTO medios (dominio, nombre, idioma, total, primera, ultima, cambiado)
    SELECT a.dominio, (SELECT b.fuente FROM articulos b WHERE b.dominio = a.dominio AND b.titulo IS NOT NULL ORDER BY b.publicado DESC LIMIT 1),
      (SELECT b.idioma FROM articulos b WHERE b.dominio = a.dominio AND b.titulo IS NOT NULL ORDER BY b.publicado DESC LIMIT 1),
      COUNT(*), MIN(a.publicado), MAX(a.publicado), ?
    FROM articulos a WHERE a.dominio = ? AND a.titulo IS NOT NULL GROUP BY a.dominio
    ON CONFLICT (dominio) DO UPDATE SET nombre = excluded.nombre, idioma = excluded.idioma, total = excluded.total, primera = excluded.primera, ultima = excluded.ultima, cambiado = excluded.cambiado`;
  for (let i = 0; i < doms.length; i += 50) await db.batch(doms.slice(i, i + 50).map((d) => db.prepare(sql).bind(ahora, d)));
  return doms.length;
}

// RLR · el esqueleto de cada página: el tema (claro u oscuro) se decide aquí, como en la app
function pagina({ titulo, descripcion, canonica, claro, cuerpo, ld }) {
  return `<!doctype html>
<!-- RLR · Noticias · CapitalTorreon · Idea y dirección: Ing. Ricardo López Reyero -->
<html lang="es"${claro ? ' data-tema="claro"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="author" content="Ricardo López Reyero">
<meta name="theme-color" content="${claro ? "#ffffff" : "#0b0c10"}">
<meta name="color-scheme" content="${claro ? "light" : "dark"}">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
<link rel="canonical" href="${esc(canonica)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="CapitalTorreon">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${esc(canonica)}">
<meta property="og:image" content="${BASE}/og.jpg?v=1">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/marca.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/icono-180.png?v=3">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/app.css?v=20">
<link rel="stylesheet" href="/medios.css?v=2">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body class="sitio" data-author="RLR" data-k="eye" data-rev="181218">
<header class="s-cabeza">
  <a class="s-marca" href="/" aria-label="Noticias, inicio"><img src="${claro ? "/marca-claro.svg" : "/marca.svg"}" alt="" width="28" height="28"><b>Noticias</b></a>
  <nav class="s-ruta" aria-label="Secciones"><a href="/medios">Medios</a><a href="/reporteros">Reporteros</a></nav>
  <span class="esp"></span>
  <a class="boton principal" href="/">Mis noticias</a>
</header>
<main class="s-main">
${cuerpo}
</main>
<footer class="s-pie"><span>Noticias · CapitalTorreon</span><span>Todas las noticias, juntas. Cada una te lleva a su medio.</span></footer>
</body>
</html>`;
}

const icono = (d, nombre, grande) => {
  let h = 0; for (const c of d || nombre) h = (h * 31 + c.charCodeAt(0)) % 360;
  // Como en la app: la letra se ve mientras llega el ícono, y se queda si el medio no tiene uno que sirva
  return `<span class="medio-ic s-ic${grande ? " grande" : ""}" data-l="${esc(nombre.charAt(0).toUpperCase())}" style="--tono:${h}"><img src="/medio/${esc(encodeURIComponent(d))}" alt=""${grande ? "" : ' loading="lazy"'} onload="if(this.naturalWidth<12)this.remove();else this.parentNode.classList.add('ya')" onerror="this.remove()"></span>`;
};

// La cara del reportero: su foto si el medio la publica; si no, sus iniciales
const iniciales = (n) => String(n || "").split(" ").filter((w) => /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w.charAt(0)).join("") || "·";
const avatar = (id, nombre, foto, grande) => {
  let h = 0; for (const c of id || "") h = (h * 31 + c.charCodeAt(0)) % 360;
  return `<span class="s-av${grande ? " grande" : ""}" data-l="${esc(iniciales(nombre))}" style="--tono:${h}">${foto ? `<img src="/firma/${esc(id)}" alt=""${grande ? "" : ' loading="lazy"'} onload="this.parentNode.classList.add('ya')" onerror="this.remove()">` : ""}</span>`;
};

// Una noticia: su foto (si tiene), su fecha completa, el título, lo importante en dos líneas y la liga a su medio
function noticia(a, conMedio, sinFirma) {
  const t = a.titulo || a.titulo_orig, r = a.resumen || a.desc_orig || "", nombre = nombreMedio(a.fuente, a.dominio);
  const [rid, rnombre] = String(a.firma || "").split("|"), cuando = a.escrito || a.publicado;
  const seccion = (String(a.fuente || "").split(" · ")[1] || "").trim();
  const tema = TEMAS_NOMBRE[a.tema] || "";
  return `<article class="s-nota">
  <a class="s-nota-liga" href="${esc(a.url)}" target="_blank" rel="noopener">
    ${a.imagen ? `<span class="s-foto"><img src="/foto/${esc(a.id)}" alt="" loading="lazy" decoding="async"${centro(a.foto_c)} onerror="this.parentNode.remove()"></span>` : ""}
    <span class="s-texto">
      <span class="s-meta">${conMedio ? `<b>${esc(nombre)}</b><i>·</i>` : ""}<time datetime="${new Date(cuando).toISOString()}" title="${a.escrito ? "Escrita el " + esc(fecha(a.escrito)) + " · " : ""}Llegó a Noticias el ${esc(fecha(a.creado))}">${esc(fecha(cuando))}</time>${tema ? `<i>·</i><span>${esc(tema)}</span>` : ""}${seccion ? `<i>·</i><span>${esc(seccion)}</span>` : ""}</span>
      <h2>${esc(t)}</h2>
      ${r ? `<p>${esc(r)}</p>` : ""}
    </span>
  </a>
  ${(rid && !sinFirma) || conMedio ? `<span class="s-pies">${rid && !sinFirma ? `<a class="s-de s-firma" href="/reporteros/${esc(rid)}">${avatar(rid, rnombre, String(a.firma).endsWith("|1"))}Por ${esc(rnombre)}</a>` : ""}${conMedio ? `<a class="s-de" href="/medios/${esc(a.dominio)}">Más de ${esc(nombre)}</a>` : ""}</span>` : ""}
</article>`;
}

// La foto siempre encuadrada en lo importante (el centro que encontró la revisión de fotos)
const centro = (c) => /^\d{1,3},\d{1,3}$/.test(c || "") ? ` style="object-position:${c.split(",")[0]}% ${c.split(",")[1]}%"` : "";
const COLUMNAS = "a.id, a.url, a.titulo, a.titulo_orig, a.resumen, a.desc_orig, a.imagen, a.foto_c, a.fuente, a.dominio, a.tema, a.publicado, a.creado, a.escrito, " + FIRMA_SQL;

// RLR · /medios: el buscador de todo el almacén y la lista de medios (los que más noticias tienen, primero)
export async function directorio(req, env, url, claro) {
  const db = env.DB, q = String(url.searchParams.get("q") || "").trim().slice(0, 120), fts = consultaFts(q);
  const antes = Number(url.searchParams.get("antes")) || 0;
  const [medios, total] = await Promise.all([
    db.prepare("SELECT dominio, nombre, total, ultima FROM medios WHERE total > 0 ORDER BY total DESC, ultima DESC LIMIT 2000").all().then((r) => r.results),
    db.prepare("SELECT COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL").first(),
  ]);
  let resultados = "";
  if (fts) {
    const r = await db.prepare(`SELECT ${COLUMNAS} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL ${antes ? "AND a.publicado < ?" : ""} ORDER BY a.publicado DESC LIMIT ${POR_PAGINA + 1}`)
      .bind(...(antes ? [fts, antes] : [fts])).all().catch(() => ({ results: [] }));
    const filas = r.results.slice(0, POR_PAGINA), mas = r.results.length > POR_PAGINA;
    resultados = `<section class="s-bloque" aria-labelledby="s-res"><h2 class="s-h2" id="s-res">${filas.length ? `Noticias con «${esc(q)}»` : `Nada con «${esc(q)}» todavía`}</h2>
      <div class="s-lista">${filas.map((a) => noticia(a, true)).join("")}</div>
      ${mas ? `<a class="boton s-mas" href="/medios?q=${encodeURIComponent(q)}&antes=${filas[filas.length - 1].publicado}">Ver más antiguas</a>` : ""}</section>`;
  }
  const lista = medios.map((m) => { const n = nombreMedio(m.nombre, m.dominio); return `<li data-n="${esc((n + " " + m.dominio).toLowerCase())}"><a href="/medios/${esc(m.dominio)}">${icono(m.dominio, n)}<span class="s-mtx"><b>${esc(n)}</b><small>${esc(m.dominio)}</small></span><span class="s-mnum"><b>${cifra(m.total)}</b><small>${m.ultima ? esc(hace(m.ultima)) : ""}</small></span></a></li>`; }).join("");
  const cuerpo = `<section class="s-hero">
    <h1>Medios</h1>
    <p>${cifra(total?.n)} noticias de ${cifra(medios.length)} medios, juntas en un solo lugar. Cada noticia te lleva a su medio.</p>
    <form class="s-busca" action="/medios" method="get" role="search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input type="search" name="q" value="${esc(q)}" placeholder="Buscar en todas las noticias" aria-label="Buscar en todas las noticias" autocomplete="off">
      <button class="boton principal" type="submit">Buscar</button>
    </form>
  </section>
  ${resultados}
  <section class="s-bloque" aria-labelledby="s-med">
    <div class="s-fila"><h2 class="s-h2" id="s-med">Todos los medios</h2><input class="s-filtro" type="search" placeholder="Filtrar por nombre" aria-label="Filtrar medios por nombre" oninput="var v=this.value.toLowerCase().trim();document.querySelectorAll('.s-medios li').forEach(function(l){l.hidden=v&&l.dataset.n.indexOf(v)<0})"></div>
    <ul class="s-medios">${lista}</ul>
  </section>`;
  return new Response(pagina({ titulo: q ? `«${q}» · Noticias de todos los medios` : "Medios · Noticias CapitalTorreon", descripcion: `${cifra(total?.n)} noticias de ${cifra(medios.length)} medios en un solo lugar. Busca en todas y entra al sitio de cada medio.`, canonica: BASE + "/medios" + (q ? "?q=" + encodeURIComponent(q) : ""), claro, cuerpo }), { headers: cabeceras() });
}

const cabeceras = () => ({ "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=120", vary: "cookie" });

// RLR · /medios/<dominio>: todas sus noticias (40 por página), sus temas y un buscador solo dentro de ese medio
export async function sitioMedio(req, env, ctx, url, claro) {
  const d = decodeURIComponent(url.pathname.slice(8)).toLowerCase().replace(/^www\./, "").replace(/\/+$/, "");
  if (!dominioValido(d)) return null;
  const db = env.DB, q = String(url.searchParams.get("q") || "").trim().slice(0, 120), fts = consultaFts(q);
  const tema = String(url.searchParams.get("tema") || "").slice(0, 30), antes = Number(url.searchParams.get("antes")) || 0;
  let m = await db.prepare("SELECT * FROM medios WHERE dominio = ?").bind(d).first();
  if (!m) {   // todavía no entra al directorio: se calcula al momento
    m = await db.prepare("SELECT ? AS dominio, MAX(fuente) AS nombre, COUNT(*) AS total, MIN(publicado) AS primera, MAX(publicado) AS ultima FROM articulos WHERE dominio = ? AND titulo IS NOT NULL").bind(d, d).first();
    if (!m?.total) return null;
  }
  const nombre = nombreMedio(m.nombre, d);
  const donde = ["a.dominio = ?", "a.titulo IS NOT NULL"], args = [d];
  if (tema && TEMAS_NOMBRE[tema]) { donde.push("a.tema = ?"); args.push(tema); }
  if (antes) { donde.push("a.publicado < ?"); args.push(antes); }
  const consulta = fts
    ? db.prepare(`SELECT ${COLUMNAS} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND ${donde.join(" AND ")} ORDER BY a.publicado DESC LIMIT ${POR_PAGINA + 1}`).bind(fts, ...args)
    : db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE ${donde.join(" AND ")} ORDER BY a.publicado DESC LIMIT ${POR_PAGINA + 1}`).bind(...args);
  const [r, temas] = await Promise.all([
    consulta.all().catch(() => ({ results: [] })),
    db.prepare("SELECT tema, COUNT(*) AS n FROM articulos WHERE dominio = ? AND titulo IS NOT NULL AND tema IS NOT NULL GROUP BY tema ORDER BY n DESC").bind(d).all().then((x) => x.results).catch(() => []),
  ]);
  ctx.waitUntil(db.prepare("UPDATE medios SET vistas = vistas + 1 WHERE dominio = ?").bind(d).run().catch(() => {}));
  const filas = r.results.slice(0, POR_PAGINA), mas = r.results.length > POR_PAGINA;
  const liga = (extra) => { const p = new URLSearchParams(); if (q) p.set("q", q); if (tema) p.set("tema", tema); for (const [k, v] of Object.entries(extra || {})) v ? p.set(k, v) : p.delete(k); const s = p.toString(); return "/medios/" + d + (s ? "?" + s : ""); };
  const chips = temas.filter((t) => TEMAS_NOMBRE[t.tema]).map((t) => `<a class="s-chip${t.tema === tema ? " on" : ""}" href="${esc(liga({ tema: t.tema === tema ? "" : t.tema, antes: "" }))}">${esc(TEMAS_NOMBRE[t.tema])} <small>${cifra(t.n)}</small></a>`).join("");
  const titulo = q ? `«${q}» en ${nombre}` : tema && TEMAS_NOMBRE[tema] ? `${TEMAS_NOMBRE[tema]} · ${nombre}` : `${nombre} · todas sus noticias`;
  const cuerpo = `<section class="s-hero s-hero-medio">
    ${icono(d, nombre, true)}
    <div class="s-hero-tx">
      <h1>${esc(nombre)}</h1>
      <p>${cifra(m.total)} noticias${m.primera ? ` · desde el ${esc(fecha(m.primera, false))}` : ""}${m.ultima ? ` · la más reciente ${esc(hace(m.ultima))}` : ""}</p>
      <a class="boton" href="https://${esc(d)}" target="_blank" rel="noopener">Ir a ${esc(d)} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg></a>
    </div>
  </section>
  <form class="s-busca" action="/medios/${esc(d)}" method="get" role="search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
    <input type="search" name="q" value="${esc(q)}" placeholder="Buscar en ${esc(nombre)}" aria-label="Buscar en ${esc(nombre)}" autocomplete="off">
    ${tema ? `<input type="hidden" name="tema" value="${esc(tema)}">` : ""}
    <button class="boton principal" type="submit">Buscar</button>
  </form>
  ${chips ? `<nav class="s-chips" aria-label="Temas de ${esc(nombre)}">${chips}</nav>` : ""}
  <section class="s-bloque" aria-label="Noticias de ${esc(nombre)}">
    ${q || tema ? `<p class="s-cuenta">${filas.length ? "" : "Nada por aquí todavía. "}<a href="/medios/${esc(d)}">Ver todas</a></p>` : ""}
    <div class="s-lista">${filas.map((a) => noticia(a, false)).join("")}</div>
    ${mas ? `<a class="boton s-mas" href="${esc(liga({ antes: filas[filas.length - 1].publicado }))}">Ver más antiguas</a>` : antes ? `<p class="s-cuenta">Aquí empiezan sus noticias en Noticias.</p>` : ""}
  </section>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: titulo, url: BASE + "/medios/" + d, about: { "@type": "NewsMediaOrganization", name: nombre, url: "https://" + d },
    hasPart: filas.slice(0, 20).map((a) => ({ "@type": "NewsArticle", headline: a.titulo || a.titulo_orig, url: a.url, datePublished: new Date(a.publicado).toISOString(), publisher: { "@type": "Organization", name: nombre } })) };
  return new Response(pagina({ titulo: titulo + " · Noticias CapitalTorreon", descripcion: `Las ${cifra(m.total)} noticias de ${nombre} en Noticias CapitalTorreon, de la más nueva a la más vieja, cada una con su fecha. Toca una y vas directo a ${d}.`, canonica: BASE + "/medios/" + d, claro, cuerpo, ld }), { headers: cabeceras() });
}

// RLR · el mapa para los buscadores: el directorio y la página de cada medio
export async function mapaDelSitio(env) {
  const [r, rep] = await Promise.all([env.DB.prepare("SELECT dominio, ultima FROM medios WHERE total > 0 ORDER BY total DESC LIMIT 5000").all(), env.DB.prepare("SELECT id, ultima FROM reporteros WHERE total > 0 ORDER BY total DESC LIMIT 20000").all().catch(() => ({ results: [] }))]);
  const url = (loc, t) => `<url><loc>${esc(loc)}</loc>${t ? `<lastmod>${new Date(t).toISOString()}</lastmod>` : ""}</url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${url(BASE + "/")}${url(BASE + "/medios")}${r.results.map((m) => url(BASE + "/medios/" + m.dominio, m.ultima)).join("")}${url(BASE + "/reporteros")}${rep.results.map((x) => url(BASE + "/reporteros/" + x.id, x.ultima)).join("")}</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

// RLR · /reporteros: todos los que hemos visto firmar una nota (los que más escriben, primero), sin importar el medio
export async function directorioReporteros(req, env, url, claro) {
  const db = env.DB;
  const [r, tot] = await Promise.all([
    db.prepare("SELECT id, nombre, foto IS NOT NULL AS foto, total, medios, ultima FROM reporteros WHERE total > 0 ORDER BY total DESC, ultima DESC LIMIT 3000").all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT COUNT(*) AS n, SUM(total) AS notas FROM reporteros WHERE total > 0").first().catch(() => null),
  ]);
  const lista = r.map((x) => `<li data-n="${esc(x.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))}"><a href="/reporteros/${esc(x.id)}">${avatar(x.id, x.nombre, x.foto)}<span class="s-mtx"><b>${esc(x.nombre)}</b><small>${x.medios > 1 ? cifra(x.medios) + " medios" : "1 medio"}</small></span><span class="s-mnum"><b>${cifra(x.total)}</b><small>${x.ultima ? esc(hace(x.ultima)) : ""}</small></span></a></li>`).join("");
  const cuerpo = `<section class="s-hero">
    <h1>Reporteros</h1>
    <p>${cifra(tot?.n)} reporteros y ${cifra(tot?.notas)} notas firmadas. Cada quien con su página y todo lo que ha escrito, en el medio que sea.</p>
  </section>
  <section class="s-bloque" aria-labelledby="s-rep">
    <div class="s-fila"><h2 class="s-h2" id="s-rep">Todos los reporteros</h2><input class="s-filtro" type="search" placeholder="Buscar por nombre" aria-label="Buscar reporteros por nombre" oninput="var v=this.value.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').trim();document.querySelectorAll('.s-medios li').forEach(function(l){l.hidden=v&&l.dataset.n.indexOf(v)<0})"></div>
    ${lista ? `<ul class="s-medios">${lista}</ul>` : `<p class="s-cuenta">Todavía estamos leyendo las notas para saber quién las escribió.</p>`}
  </section>`;
  return new Response(pagina({ titulo: "Reporteros · Noticias CapitalTorreon", descripcion: `${cifra(tot?.n)} reporteros con su página y todas sus notas, en el medio que sea.`, canonica: BASE + "/reporteros", claro, cuerpo }), { headers: cabeceras() });
}

// RLR · /reporteros/<nombre>: quién es (lo que publica su medio), dónde escribe y todas sus notas, de la más nueva a la más vieja
export async function sitioReportero(req, env, ctx, url, claro) {
  const id = decodeURIComponent(url.pathname.slice(12)).toLowerCase().replace(/\/+$/, "");
  if (!idValido(id)) return null;
  const db = env.DB, rep = await db.prepare("SELECT * FROM reporteros WHERE id = ?").bind(id).first();
  if (!rep || !rep.total) return null;
  const medio = String(url.searchParams.get("medio") || "").toLowerCase().slice(0, 80), antes = Number(url.searchParams.get("antes")) || 0;
  const donde = ["n.reportero = ?", "a.titulo IS NOT NULL"], args = [id];
  if (medio && dominioValido(medio)) { donde.push("a.dominio = ?"); args.push(medio); }
  if (antes) { donde.push("COALESCE(a.escrito, a.publicado) < ?"); args.push(antes); }
  const [r, medios] = await Promise.all([
    db.prepare(`SELECT ${COLUMNAS} FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE ${donde.join(" AND ")} ORDER BY COALESCE(a.escrito, a.publicado) DESC LIMIT ${POR_PAGINA + 1}`).bind(...args).all().catch(() => ({ results: [] })),
    db.prepare("SELECT n.dominio, MAX(a.fuente) AS fuente, COUNT(*) AS n, MAX(n.perfil) AS perfil FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = ? AND a.titulo IS NOT NULL GROUP BY n.dominio ORDER BY n DESC").bind(id).all().then((x) => x.results).catch(() => []),
  ]);
  ctx.waitUntil(db.prepare("UPDATE reporteros SET vistas = vistas + 1 WHERE id = ?").bind(id).run().catch(() => {}));
  const filas = r.results.slice(0, POR_PAGINA), mas = r.results.length > POR_PAGINA;
  const liga = (extra) => { const p = new URLSearchParams(); if (medio) p.set("medio", medio); for (const [k, v] of Object.entries(extra || {})) v ? p.set(k, v) : p.delete(k); const q = p.toString(); return "/reporteros/" + id + (q ? "?" + q : ""); };
  const chips = medios.length > 1 ? medios.map((m) => { const n = nombreMedio(m.fuente, m.dominio); return `<a class="s-chip${m.dominio === medio ? " on" : ""}" href="${esc(liga({ medio: m.dominio === medio ? "" : m.dominio, antes: "" }))}">${esc(n)} <small>${cifra(m.n)}</small></a>`; }).join("") : "";
  const dondeEscribe = medios.map((m) => nombreMedio(m.fuente, m.dominio));
  // Sus perfiles públicos: su página de autor en cada medio, X y LinkedIn (lo que publica su medio)
  const perfiles = [
    ...medios.filter((m) => /^https?:\/\//.test(m.perfil || "")).slice(0, 6).map((m) => [m.perfil, "En " + nombreMedio(m.fuente, m.dominio)]),
    ...(/^https?:\/\//.test(rep.x || "") ? [[rep.x, "X"]] : []),
    ...(/^https?:\/\//.test(rep.linkedin || "") ? [[rep.linkedin, "LinkedIn"]] : []),
  ];
  const cuerpo = `<section class="s-hero s-hero-medio">
    ${avatar(id, rep.nombre, !!rep.foto, true)}
    <div class="s-hero-tx">
      <h1>${esc(rep.nombre)}</h1>
      <p>${cifra(rep.total)} ${rep.total === 1 ? "noticia" : "noticias"} en ${dondeEscribe.length > 1 ? cifra(dondeEscribe.length) + " medios" : esc(dondeEscribe[0] || "")}${rep.primera ? ` · desde el ${esc(fecha(rep.primera, false))}` : ""}${rep.ultima ? ` · la más reciente ${esc(hace(rep.ultima))}` : ""}</p>
      ${rep.bio ? `<p class="s-bio">${esc(rep.bio)}</p>` : ""}
      ${perfiles.length ? `<div class="s-perfiles">${perfiles.map(([u, t]) => `<a class="s-chip" href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t)}</a>`).join("")}</div>` : ""}
    </div>
  </section>
  ${chips ? `<nav class="s-chips" aria-label="Dónde escribe ${esc(rep.nombre)}">${chips}</nav>` : ""}
  <section class="s-bloque" aria-label="Noticias de ${esc(rep.nombre)}">
    <div class="s-lista">${filas.map((a) => noticia(a, true, true)).join("")}</div>
    ${mas ? `<a class="boton s-mas" href="${esc(liga({ antes: filas[filas.length - 1].escrito || filas[filas.length - 1].publicado }))}">Ver más antiguas</a>` : ""}
  </section>`;
  const ld = { "@context": "https://schema.org", "@type": "ProfilePage", name: rep.nombre, url: BASE + "/reporteros/" + id,
    mainEntity: { "@type": "Person", name: rep.nombre, jobTitle: "Periodista", ...(perfiles.length ? { sameAs: perfiles.map((x) => x[0]) } : {}), worksFor: medios.slice(0, 5).map((m) => ({ "@type": "NewsMediaOrganization", name: nombreMedio(m.fuente, m.dominio), url: "https://" + m.dominio })) },
    hasPart: filas.slice(0, 20).map((a) => ({ "@type": "NewsArticle", headline: a.titulo || a.titulo_orig, url: a.url, datePublished: new Date(a.escrito || a.publicado).toISOString(), author: { "@type": "Person", name: rep.nombre } })) };
  return new Response(pagina({ titulo: `${rep.nombre} · sus noticias · Noticias CapitalTorreon`, descripcion: `Las ${cifra(rep.total)} noticias de ${rep.nombre}${dondeEscribe.length ? " en " + dondeEscribe.slice(0, 3).join(", ") : ""}, de la más nueva a la más vieja, cada una con su fecha.`, canonica: BASE + "/reporteros/" + id, claro, cuerpo, ld }), { headers: cabeceras() });
}
