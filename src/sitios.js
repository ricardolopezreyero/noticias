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
// SEO: robots por página (búsquedas y páginas siguientes no se indexan, pero sus ligas sí se siguen), imagen y tipo para
// compartir, migas de pan y los datos de la casa (WebSite + Organization) en cada página
const INDEXAR = "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";
const NO_INDEXAR = "noindex,follow";
const CASA = { "@type": "Organization", "@id": BASE + "/#casa", name: "Noticias CapitalTorreon", url: BASE + "/", logo: { "@type": "ImageObject", url: BASE + "/icono-512.png", width: 512, height: 512 } };
const SITIO = { "@type": "WebSite", "@id": BASE + "/#sitio", name: "Noticias CapitalTorreon", alternateName: "Noticias", url: BASE + "/", inLanguage: "es-MX", publisher: { "@id": BASE + "/#casa" },
  potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: BASE + "/medios?q={q}" }, "query-input": "required name=q" } };
const corto = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };
const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
function pagina({ titulo, descripcion, canonica, claro, cuerpo, ld, robots, imagen, tipo, migas, cabeza }) {
  descripcion = corto(descripcion, 158);
  const grafo = [CASA, SITIO, ...(migas?.length ? [{ "@type": "BreadcrumbList", itemListElement: [["Noticias", BASE + "/"], ...migas].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }] : [])];
  const img = imagen || BASE + "/og.jpg?v=1";
  return `<!doctype html>
<!-- RLR · Noticias · CapitalTorreon · Idea y dirección: Ing. Ricardo López Reyero -->
<html lang="es-MX"${claro ? ' data-tema="claro"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="author" content="Ricardo López Reyero">
<meta name="theme-color" content="${claro ? "#ffffff" : "#0b0c10"}">
<meta name="color-scheme" content="${claro ? "light" : "dark"}">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
<meta name="robots" content="${robots || INDEXAR}">
<link rel="canonical" href="${esc(canonica)}">
<link rel="alternate" hreflang="es-MX" href="${esc(canonica)}">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">
<meta property="og:type" content="${tipo || "website"}">
<meta property="og:site_name" content="CapitalTorreon">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${esc(canonica)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(descripcion)}">
<meta name="twitter:image" content="${esc(img)}">
${cabeza || ""}
<link rel="icon" type="image/svg+xml" href="/marca.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/icono-180.png?v=3">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/app.css?v=25">
<link rel="stylesheet" href="/medios.css?v=3">
${jsonLd({ "@context": "https://schema.org", "@graph": grafo })}
${ld ? jsonLd(ld) : ""}
</head>
<body class="sitio" data-author="RLR" data-k="eye" data-rev="181218">
<header class="s-cabeza">
  <a class="s-marca" href="/" aria-label="Noticias, inicio"><img src="${claro ? "/marca-claro.svg" : "/marca.svg"}" alt="" width="28" height="28"><b>Noticias</b></a>
  <nav class="s-ruta" aria-label="Secciones"><a href="/temas">Temas</a><a href="/medios">Medios</a><a href="/reporteros">Reporteros</a></nav>
  <span class="esp"></span>
  <a class="boton principal" href="/">Mis noticias</a>
</header>
<main class="s-main">
${cuerpo}
</main>
<footer class="s-pie"><span>Noticias · CapitalTorreon</span><nav aria-label="Temas">${Object.entries(TEMAS).map(([k, v]) => `<a href="/temas/${k}">${esc(v)}</a>`).join("")}</nav><span>Todas las noticias, juntas. Cada una te lleva a su medio.</span></footer>
<script>/* RLR · quien llega por la liga de alguien: se anota su código para cuando abra sus noticias */try{var c=(new URLSearchParams(location.search).get("ref")||"").toUpperCase();if(/^[A-Z0-9]{5,12}$/.test(c)&&!localStorage.getItem("noticias_ref")&&!localStorage.getItem("noticias_yo"))localStorage.setItem("noticias_ref",JSON.stringify({c:c,t:Date.now()}))}catch(e){}</script>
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
  ${(rid && !sinFirma) || conMedio || a.imp ? `<span class="s-pies">${rid && !sinFirma ? `<a class="s-de s-firma" href="/reporteros/${esc(rid)}">${avatar(rid, rnombre, String(a.firma).endsWith("|1"))}Por ${esc(rnombre)}</a>` : ""}${a.imp ? `<a class="s-de" href="${esc(ligaNoticia(a))}">Lo importante</a>` : ""}${conMedio ? `<a class="s-de" href="/medios/${esc(a.dominio)}">Más de ${esc(nombre)}</a>` : ""}</span>` : ""}
</article>`;
}

// La foto siempre encuadrada en lo importante (el centro que encontró la revisión de fotos)
const centro = (c) => /^\d{1,3},\d{1,3}$/.test(c || "") ? ` style="object-position:${c.split(",")[0]}% ${c.split(",")[1]}%"` : "";
const COLUMNAS = "a.id, a.url, a.titulo, a.titulo_orig, a.resumen, a.desc_orig, a.imagen, a.foto_c, a.fuente, a.dominio, a.tema, a.publicado, a.creado, a.escrito, a.importante IS NOT NULL AS imp, " + FIRMA_SQL;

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
  return new Response(pagina({ titulo: q ? `«${q}» · Noticias de todos los medios` : "Medios · Noticias CapitalTorreon", descripcion: `${cifra(total?.n)} noticias de ${cifra(medios.length)} medios en un solo lugar. Busca en todas y entra al sitio de cada medio.`, canonica: BASE + "/medios", robots: q || antes ? NO_INDEXAR : INDEXAR, migas: [["Medios", BASE + "/medios"]], claro, cuerpo }), { headers: cabeceras() });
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
    hasPart: filas.slice(0, 20).map((a) => ({ "@type": "NewsArticle", headline: corto(a.titulo || a.titulo_orig, 110), url: a.imp ? BASE + ligaNoticia(a) : a.url, datePublished: new Date(a.escrito || a.publicado).toISOString(), publisher: { "@type": "Organization", name: nombre } })) };
  return new Response(pagina({ titulo: titulo + " · Noticias CapitalTorreon", descripcion: `Las ${cifra(m.total)} noticias de ${nombre} en Noticias CapitalTorreon, de la más nueva a la más vieja, cada una con su fecha. Toca una y vas directo a ${d}.`, canonica: BASE + "/medios/" + d, robots: q || tema || antes || m.total < 3 ? NO_INDEXAR : INDEXAR, migas: [["Medios", BASE + "/medios"], [nombre, BASE + "/medios/" + d]], claro, cuerpo, ld }), { headers: cabeceras() });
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
  return new Response(pagina({ titulo: "Reporteros · Noticias CapitalTorreon", descripcion: `${cifra(tot?.n)} reporteros con su página y todas sus notas, en el medio que sea.`, canonica: BASE + "/reporteros", migas: [["Reporteros", BASE + "/reporteros"]], claro, cuerpo }), { headers: cabeceras() });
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
    mainEntity: { "@type": "Person", name: rep.nombre, jobTitle: "Periodista", ...(rep.foto ? { image: BASE + "/firma/" + id } : {}), ...(rep.bio ? { description: rep.bio } : {}), ...(perfiles.length ? { sameAs: perfiles.map((x) => x[0]) } : {}), worksFor: medios.slice(0, 5).map((m) => ({ "@type": "NewsMediaOrganization", name: nombreMedio(m.fuente, m.dominio), url: "https://" + m.dominio })) },
    hasPart: filas.slice(0, 20).map((a) => ({ "@type": "NewsArticle", headline: corto(a.titulo || a.titulo_orig, 110), url: a.imp ? BASE + ligaNoticia(a) : a.url, datePublished: new Date(a.escrito || a.publicado).toISOString(), author: { "@type": "Person", name: rep.nombre } })) };
  return new Response(pagina({ titulo: `${rep.nombre} · sus noticias · Noticias CapitalTorreon`, descripcion: `Las ${cifra(rep.total)} noticias de ${rep.nombre}${dondeEscribe.length ? " en " + dondeEscribe.slice(0, 3).join(", ") : ""}, de la más nueva a la más vieja, cada una con su fecha.`, canonica: BASE + "/reporteros/" + id, robots: medio || antes || rep.total < 2 ? NO_INDEXAR : INDEXAR, tipo: "profile", imagen: rep.foto ? BASE + "/firma/" + id : null, migas: [["Reporteros", BASE + "/reporteros"], [rep.nombre, BASE + "/reporteros/" + id]], claro, cuerpo, ld }), { headers: cabeceras() });
}

// ─────────────────────────────────────────────────────────────────────────────
// RLR · La ficha de cada noticia: /noticia/<titulo>-<id>. Lo que escribió la casa (titular, entrada y lo importante),
// quién la firmó y en qué medio, y el botón para leerla completa en su medio. Solo se indexa si ya tiene «lo importante»:
// así cada página que Google ve tiene texto propio, no solo un titular.
const slugDe = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").split("-").slice(0, 10).join("-").slice(0, 80).replace(/-+$/, "") || "noticia";
export const ligaNoticia = (a) => `/noticia/${slugDe(a.titulo || a.titulo_orig)}-${a.id}`;
// Las ideas centrales (lo que va en negrita) y cómo se pintan en el HTML de la página
const clavesDe = (imp) => { try { const o = JSON.parse(imp || "null"); return Array.isArray(o?.claves) ? o.claves.filter((c) => typeof c === "string" && c) : []; } catch { return []; } };
function conNegritas(texto, claves) {
  texto = String(texto || ""); const t = [];
  for (const c of claves) { const i = texto.indexOf(c); if (i >= 0 && !t.some((x) => i < x[1] && i + c.length > x[0])) t.push([i, i + c.length]); }
  if (!t.length) return esc(texto);
  t.sort((a, b) => a[0] - b[0]);
  let out = "", k = 0;
  for (const [a, b] of t) { out += esc(texto.slice(k, a)) + "<strong>" + esc(texto.slice(a, b)) + "</strong>"; k = b; }
  return out + esc(texto.slice(k));
}
const puntosDe = (imp) => { try { const o = JSON.parse(imp || "null"); return (Array.isArray(o) ? o : o?.puntos || []).map((x) => String(typeof x === "string" ? x : x?.texto || "").trim()).filter(Boolean).slice(0, 8); } catch { return []; } };

export async function sitioNoticia(req, env, ctx, url, claro) {
  const m = url.pathname.match(/^\/noticia\/(?:[a-z0-9-]*-)?([0-9a-f]{18})\/?$/);
  if (!m) return null;
  const db = env.DB;
  const a = await db.prepare(`SELECT ${COLUMNAS}, a.importante, a.modificado, a.idioma FROM articulos a WHERE a.id = ? AND a.titulo IS NOT NULL`).bind(m[1]).first();
  if (!a) return null;
  const ruta = ligaNoticia(a);
  // La liga corta que se comparte (/noticia/<id>?ref=CÓDIGO) llega aquí: conserva el código de quien invitó
  if (url.pathname !== ruta) return Response.redirect(url.origin + ruta + url.search, 301);
  const nombre = nombreMedio(a.fuente, a.dominio), t = a.titulo || a.titulo_orig, cuando = a.escrito || a.publicado, tema = TEMAS_NOMBRE[a.tema] ? a.tema : "";
  const [reps, delMedio, delTema] = await Promise.all([
    db.prepare("SELECT r.id, r.nombre, r.foto IS NOT NULL AS foto, r.total FROM notas_reportero n JOIN reporteros r ON r.id = n.reportero WHERE n.art = ? ORDER BY n.orden").bind(a.id).all().then((x) => x.results).catch(() => []),
    db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.dominio = ? AND a.id <> ? AND a.titulo IS NOT NULL ORDER BY a.publicado DESC LIMIT 6`).bind(a.dominio, a.id).all().then((x) => x.results).catch(() => []),
    tema ? db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.tema = ? AND a.id <> ? AND a.dominio <> ? AND a.titulo IS NOT NULL ORDER BY a.publicado DESC LIMIT 6`).bind(tema, a.id, a.dominio).all().then((x) => x.results).catch(() => []) : [],
  ]);
  const puntos = puntosDe(a.importante), claves = clavesDe(a.importante), entrada = a.resumen || a.desc_orig || "";
  const firmas = reps.map((r) => `<a class="s-de s-firma" href="/reporteros/${esc(r.id)}">${avatar(r.id, r.nombre, r.foto)}Por ${esc(r.nombre)}</a>`).join("");
  const foto = a.imagen ? BASE + "/foto/" + a.id : null;
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/">Noticias</a><i>›</i>${tema ? `<a href="/temas/${tema}">${esc(TEMAS_NOMBRE[tema])}</a><i>›</i>` : ""}<a href="/medios/${esc(a.dominio)}">${esc(nombre)}</a></nav>
  <article class="s-ficha">
    <p class="s-meta">${icono(a.dominio, nombre)}<b>${esc(nombre)}</b><i>·</i><time datetime="${new Date(cuando).toISOString()}">${esc(fecha(cuando))}</time>${tema ? `<i>·</i><a href="/temas/${tema}">${esc(TEMAS_NOMBRE[tema])}</a>` : ""}</p>
    <h1>${esc(t)}</h1>
    ${firmas ? `<p class="s-pies">${firmas}</p>` : ""}
    ${foto ? `<figure class="s-foto-grande"><img src="/foto/${esc(a.id)}" alt="${esc(t)}" decoding="async" fetchpriority="high"${centro(a.foto_c)} onerror="this.parentNode.remove()"></figure>` : ""}
    ${entrada ? `<p class="s-entrada">${conNegritas(entrada, claves)}</p>` : ""}
    ${puntos.length ? `<section class="s-importante" aria-labelledby="s-imp"><h2 id="s-imp">Lo importante</h2><ul>${puntos.map((x) => `<li>${conNegritas(x, claves)}</li>`).join("")}</ul></section>` : ""}
    <a class="boton principal s-leer" href="${esc(a.url)}" target="_blank" rel="noopener">Leer la nota completa en ${esc(nombre)} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg></a>
    <p class="s-cuenta">${a.titulo_orig && a.titulo_orig !== t ? `Título original: «${esc(a.titulo_orig)}». ` : ""}Publicada por ${esc(nombre)} el ${esc(fecha(cuando))}${reps.length ? " · firmada por " + reps.map((r) => esc(r.nombre)).join(", ") : ""}. Llegó a Noticias el ${esc(fecha(a.creado))}.</p>
  </article>
  ${delMedio.length ? `<section class="s-bloque" aria-labelledby="s-dm"><h2 class="s-h2" id="s-dm">Más de ${esc(nombre)}</h2><div class="s-lista">${delMedio.map((x) => noticia(x, false)).join("")}</div><a class="boton s-mas" href="/medios/${esc(a.dominio)}">Todas las de ${esc(nombre)}</a></section>` : ""}
  ${delTema.length ? `<section class="s-bloque" aria-labelledby="s-dt"><h2 class="s-h2" id="s-dt">Más de ${esc(TEMAS_NOMBRE[tema])}</h2><div class="s-lista">${delTema.map((x) => noticia(x, true)).join("")}</div><a class="boton s-mas" href="/temas/${tema}">Todo ${esc(TEMAS_NOMBRE[tema])}</a></section>` : ""}`;
  const original = { "@type": "NewsArticle", url: a.url, headline: corto(a.titulo_orig || t, 110), datePublished: new Date(cuando).toISOString(),
    publisher: { "@type": "NewsMediaOrganization", name: nombre, url: "https://" + a.dominio },
    ...(reps.length ? { author: reps.map((r) => ({ "@type": "Person", name: r.nombre, url: BASE + "/reporteros/" + r.id })) } : {}) };
  const ld = { "@context": "https://schema.org", "@type": "NewsArticle", "@id": BASE + ruta, mainEntityOfPage: BASE + ruta, url: BASE + ruta,
    headline: corto(t, 110), description: corto(entrada, 300), inLanguage: "es-MX", ...(foto ? { image: [foto] } : {}),
    datePublished: new Date(cuando).toISOString(), dateModified: new Date(a.modificado || cuando).toISOString(),
    ...(tema ? { articleSection: TEMAS_NOMBRE[tema] } : {}), author: { "@id": BASE + "/#casa" }, publisher: { "@id": BASE + "/#casa" },
    isBasedOn: original, ...(puntos.length ? { abstract: puntos.join(" ") } : {}) };
  const cabeza = `<meta property="article:published_time" content="${new Date(cuando).toISOString()}">${a.modificado ? `\n<meta property="article:modified_time" content="${new Date(a.modificado).toISOString()}">` : ""}${tema ? `\n<meta property="article:section" content="${esc(TEMAS_NOMBRE[tema])}">` : ""}${reps.map((r) => `\n<meta property="article:author" content="${BASE}/reporteros/${esc(r.id)}">`).join("")}`;
  return new Response(pagina({ titulo: corto(t, 70) + " · " + nombre, descripcion: entrada || puntos[0] || t, canonica: BASE + ruta, robots: puntos.length ? INDEXAR : NO_INDEXAR, tipo: "article", imagen: foto, cabeza,
    migas: tema ? [[TEMAS_NOMBRE[tema], BASE + "/temas/" + tema], [corto(t, 60), BASE + ruta]] : [[nombre, BASE + "/medios/" + a.dominio], [corto(t, 60), BASE + ruta]], claro, cuerpo, ld }), { headers: cabeceras() });
}

// RLR · /temas y /temas/<tema>: lo de cada tema, de todos los medios, de lo más nuevo a lo más viejo
export async function directorioTemas(req, env, url, claro) {
  const r = await env.DB.prepare("SELECT tema, COUNT(*) AS n, MAX(publicado) AS ultima FROM articulos WHERE titulo IS NOT NULL AND tema IS NOT NULL GROUP BY tema").all().then((x) => x.results).catch(() => []);
  const de = Object.fromEntries(r.map((x) => [x.tema, x]));
  const lista = Object.entries(TEMAS).map(([k, v]) => `<li><a href="/temas/${k}"><span class="s-mtx"><b>${esc(v)}</b><small>${de[k]?.ultima ? esc(hace(de[k].ultima)) : "sin noticias aún"}</small></span><span class="s-mnum"><b>${cifra(de[k]?.n)}</b><small>noticias</small></span></a></li>`).join("");
  const cuerpo = `<section class="s-hero"><h1>Temas</h1><p>Las noticias de todos los medios, ordenadas por tema. Cada una te lleva a su medio.</p></section>
  <section class="s-bloque" aria-label="Todos los temas"><ul class="s-medios">${lista}</ul></section>`;
  return new Response(pagina({ titulo: "Temas · Noticias CapitalTorreon", descripcion: "Tecnología, inteligencia artificial, ciencia, México, negocios y más: las noticias de todos los medios, ordenadas por tema y con su fecha.", canonica: BASE + "/temas", migas: [["Temas", BASE + "/temas"]], claro, cuerpo }), { headers: cabeceras() });
}

export async function sitioTema(req, env, ctx, url, claro) {
  const tema = decodeURIComponent(url.pathname.slice(7)).toLowerCase().replace(/\/+$/, "");
  if (!TEMAS[tema]) return null;
  const db = env.DB, antes = Number(url.searchParams.get("antes")) || 0, nombre = TEMAS[tema];
  const [r, tot] = await Promise.all([
    db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.tema = ? AND a.titulo IS NOT NULL ${antes ? "AND a.publicado < ?" : ""} ORDER BY a.publicado DESC LIMIT ${POR_PAGINA + 1}`).bind(...(antes ? [tema, antes] : [tema])).all().catch(() => ({ results: [] })),
    db.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT dominio) AS medios FROM articulos WHERE tema = ? AND titulo IS NOT NULL").bind(tema).first().catch(() => null),
  ]);
  const filas = r.results.slice(0, POR_PAGINA), mas = r.results.length > POR_PAGINA;
  const chips = Object.entries(TEMAS).map(([k, v]) => `<a class="s-chip${k === tema ? " on" : ""}" href="/temas/${k}">${esc(v)}</a>`).join("");
  const cuerpo = `<section class="s-hero"><h1>${esc(nombre)}</h1><p>${cifra(tot?.n)} noticias de ${esc(nombre.toLowerCase())} de ${cifra(tot?.medios)} medios, de la más nueva a la más vieja. Cada una te lleva a su medio.</p></section>
  <nav class="s-chips" aria-label="Temas">${chips}</nav>
  <section class="s-bloque" aria-label="Noticias de ${esc(nombre)}">
    <div class="s-lista">${filas.map((a) => noticia(a, true)).join("")}</div>
    ${mas ? `<a class="boton s-mas" href="/temas/${tema}?antes=${filas[filas.length - 1].publicado}">Ver más antiguas</a>` : ""}
  </section>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: nombre + " · Noticias", url: BASE + "/temas/" + tema, inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" },
    mainEntity: { "@type": "ItemList", itemListElement: filas.slice(0, 20).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: a.imp ? BASE + ligaNoticia(a) : a.url, name: corto(a.titulo || a.titulo_orig, 110) })) } };
  return new Response(pagina({ titulo: `${nombre}: noticias de hoy de todos los medios · Noticias CapitalTorreon`, descripcion: `Las noticias de ${nombre.toLowerCase()} de ${cifra(tot?.medios)} medios en un solo lugar, de la más nueva a la más vieja y con su fecha. Toca una y vas directo a su medio.`, canonica: BASE + "/temas/" + tema, robots: antes ? NO_INDEXAR : INDEXAR, migas: [["Temas", BASE + "/temas"], [nombre, BASE + "/temas/" + tema]], claro, cuerpo, ld }), { headers: cabeceras() });
}

// ─────────────────────────────────────────────────────────────────────────────
// RLR · Los mapas para Google, vivos: se arman de la base al momento (una hora en caché), así crecen solos.
// /sitemap.xml es el índice; de ahí salen páginas, temas, medios, reporteros, las fichas en tramos de 5,000 y el de Google Noticias (48 h).
const TRAMO = 5000;
const xmlResp = (xml) => new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600", "x-robots-tag": "noindex" } });
const urlXml = (loc, t, extra) => `<url><loc>${esc(loc)}</loc>${t ? `<lastmod>${new Date(t).toISOString()}</lastmod>` : ""}${extra || ""}</url>`;
const conjunto = (cuerpo, news) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${news ? ' xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'}>\n${cuerpo}\n</urlset>`;
const FICHA_INDEXABLE = "a.titulo IS NOT NULL AND a.importante IS NOT NULL";

export async function mapaDelSitio(env, url) {
  const db = env.DB, p = url.pathname;
  if (p === "/sitemap.xml") {
    const [mx, ult] = await Promise.all([
      db.prepare(`SELECT MAX(a.rowid) AS r FROM articulos a WHERE ${FICHA_INDEXABLE}`).first().catch(() => null),
      db.prepare("SELECT MAX(creado) AS t FROM articulos").first().catch(() => null),
    ]);
    const tramos = Math.max(1, Math.ceil((mx?.r || 0) / TRAMO)), t = ult?.t ? new Date(ult.t).toISOString() : "";
    const mapas = ["/sitemap-paginas.xml", "/sitemap-news.xml", "/sitemap-medios.xml", "/sitemap-reporteros.xml", ...Array.from({ length: tramos }, (_, i) => `/sitemap-noticias-${i + 1}.xml`)];
    return xmlResp(`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${mapas.map((m) => `<sitemap><loc>${BASE}${m}</loc>${t ? `<lastmod>${t}</lastmod>` : ""}</sitemap>`).join("\n")}\n</sitemapindex>`);
  }
  if (p === "/sitemap-paginas.xml") {
    const ult = await db.prepare("SELECT MAX(publicado) AS t FROM articulos WHERE titulo IS NOT NULL").first().catch(() => null);
    const temas = await db.prepare("SELECT tema, MAX(publicado) AS t FROM articulos WHERE titulo IS NOT NULL AND tema IS NOT NULL GROUP BY tema").all().then((x) => x.results).catch(() => []);
    const tt = Object.fromEntries(temas.map((x) => [x.tema, x.t]));
    return xmlResp(conjunto([urlXml(BASE + "/", ult?.t), urlXml(BASE + "/temas", ult?.t), urlXml(BASE + "/medios", ult?.t), urlXml(BASE + "/reporteros", ult?.t), ...Object.keys(TEMAS).filter((k) => tt[k]).map((k) => urlXml(BASE + "/temas/" + k, tt[k]))].join("\n")));
  }
  if (p === "/sitemap-medios.xml") {
    const r = await db.prepare("SELECT dominio, ultima FROM medios WHERE total >= 3 ORDER BY total DESC LIMIT 20000").all().then((x) => x.results).catch(() => []);
    return xmlResp(conjunto(r.filter((m) => dominioValido(m.dominio)).map((m) => urlXml(BASE + "/medios/" + m.dominio, m.ultima)).join("\n")));
  }
  if (p === "/sitemap-reporteros.xml") {
    const r = await db.prepare("SELECT id, ultima, foto IS NOT NULL AS foto FROM reporteros WHERE total >= 2 ORDER BY total DESC LIMIT 40000").all().then((x) => x.results).catch(() => []);
    return xmlResp(conjunto(r.map((x) => urlXml(BASE + "/reporteros/" + x.id, x.ultima, x.foto ? `<image:image><image:loc>${BASE}/firma/${esc(x.id)}</image:loc></image:image>` : "")).join("\n")));
  }
  if (p === "/sitemap-news.xml") {   // Google Noticias: solo las fichas de las últimas 48 horas (máximo 1,000)
    const r = await db.prepare(`SELECT a.id, a.titulo, a.titulo_orig, a.publicado, a.escrito, a.creado FROM articulos a WHERE ${FICHA_INDEXABLE} AND a.creado > ? ORDER BY a.creado DESC LIMIT 1000`).bind(Date.now() - 48 * 3600_000).all().then((x) => x.results).catch(() => []);
    return xmlResp(conjunto(r.map((a) => urlXml(BASE + ligaNoticia(a), null, `<news:news><news:publication><news:name>Noticias CapitalTorreon</news:name><news:language>es</news:language></news:publication><news:publication_date>${new Date(a.creado).toISOString()}</news:publication_date><news:title>${esc(corto(a.titulo || a.titulo_orig, 110))}</news:title></news:news>`)).join("\n"), true));
  }
  const m = p.match(/^\/sitemap-noticias-(\d{1,5})\.xml$/);
  if (m) {
    const n = Number(m[1]); if (n < 1) return null;
    const r = await db.prepare(`SELECT a.id, a.titulo, a.titulo_orig, a.publicado, a.escrito, a.modificado, a.imagen IS NOT NULL AS img FROM articulos a WHERE ${FICHA_INDEXABLE} AND a.rowid > ? AND a.rowid <= ? ORDER BY a.rowid`).bind((n - 1) * TRAMO, n * TRAMO).all().then((x) => x.results).catch(() => []);
    return xmlResp(conjunto(r.map((a) => urlXml(BASE + ligaNoticia(a), a.modificado || a.escrito || a.publicado, a.img ? `<image:image><image:loc>${BASE}/foto/${a.id}</image:loc></image:image>` : "")).join("\n")));
  }
  return null;
}
