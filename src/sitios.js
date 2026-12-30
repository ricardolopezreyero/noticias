import { IAS } from "./interpretaciones.js";
import { conMarca, MARCA } from "./marca.js";
// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Los sitios de los medios: /medios (todos, con buscador en todo el almacén) y /medios/<dominio> (todas sus noticias,
// de la más nueva a la más vieja, cada una con su fecha). Se arman aquí mismo, ya llenos: se ven sin esperar y los buscadores los leen.
// Tocar una noticia lleva a la nota en su medio: aquí se junta todo, y cada quien se va a su medio.

import { TEMAS } from "./fuentes.js";
import { FIRMA_SQL, idValido, esPersona } from "./reporteros.js";
import { COLOR_TEMA } from "./tarjeta.js";
import { ETIQUETAS } from "./etiquetas.js";
import { SECTOR_SLUG } from "./capital.js";
import { LUGARES, LUGAR, lugarSlug, FICHA_LUGAR, autorSlug, TEMAS_PAPERS, AREAS, diaMx, horaMx, HORA_EDICION, AUDIO_PAPERS, llaveImagen, llaveVoz } from "./papers.js";
import { mapaYa, paisDe, bandera, NOMBRE_PAIS, slugPais } from "./paises.js";
import { buscar, ambitoDe } from "./buscar.js";
import { PULSO_JS } from "./pulso.js";
import { moneda, insigniaDinero, seccionDinero } from "./dinero.js";
import { saltosPaper, otrosMedios, bloqueOtros, unicorniosDe, chipsUni, cruceTema, crucePaper } from "./cruces.js";
import { TEMAS_FINOS, consultaTema, temasDeTexto, cuentasDeTemas, conPagina, MINIMO_INDEXAR } from "./temas-finos.js";

import { caja, boton } from "./filtros_boton.js";   // el botón «Filtrar» (sus preguntas, en src/filtros.js)
import { SI_INDEXA, seIndexa } from "./indexa.js";
import { historiaDe, bloqueHistoria, historiasDeTema, historiasDeBusqueda } from "./historias.js";
const vecinas = () => import("./vecinas.js");   // las noticias relacionadas y las páginas de cada día
const cruces = () => import("./cruces_sitio.js");   // los bloques de lo que une al sitio (se cargan al usarse)
export const BASE = "https://noticias.capitaltorreon.com";
const POR_PAGINA = 40;
export const NO_SON_MEDIOS = ["news.google.com", "bing.com", "www.bing.com", "msn.com"];
const ZONA = "America/Mexico_City";
export const TEMAS_NOMBRE = { ...TEMAS, otros: "Otros" };

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const nombreMedio = (fuente, dominio) => String(fuente || dominio || "").split(" · ")[0].trim() || dominio;
const dominioValido = (d) => /^[a-z0-9.-]{3,80}$/.test(d) && d.includes(".") && !NO_SON_MEDIOS.includes(d);
export const fecha = (t, conHora = true) => new Intl.DateTimeFormat("es-MX", { timeZone: ZONA, day: "numeric", month: "short", year: "numeric", ...(conHora ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}) }).format(new Date(t)).replace(/\./g, "");
export const cifra = (n) => Number(n || 0).toLocaleString("es-MX");
export function hace(t) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 60) return m < 1 ? "ahora" : "hace " + m + " min";
  const h = Math.round(m / 60); if (h < 24) return "hace " + h + " h";
  const d = Math.round(h / 24); return d === 1 ? "ayer" : "hace " + d + " días";
}

// La búsqueda: cada palabra cuenta (todas deben estar), y basta con el principio de la palabra
export function consultaFts(q) {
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
export const INDEXAR = "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";
export const NO_INDEXAR = "noindex,follow";
const CASA = { "@type": "NewsMediaOrganization", "@id": BASE + "/#casa", name: "Noticias CapitalTorreon", url: BASE + "/", description: "Noticias del mundo de miles de medios y papers científicos, explicados en español, con la liga a cada fuente. Abierto para personas y para sus inteligencias artificiales.", sameAs: ["https://github.com/ricardolopezreyero/noticias"], publishingPrinciples: BASE + "/como-lo-hacemos", correctionsPolicy: BASE + "/como-lo-hacemos", logo: { "@type": "ImageObject", url: BASE + "/icono-512.png", width: 512, height: 512 } };
const SITIO = { "@type": "WebSite", "@id": BASE + "/#sitio", name: "Noticias CapitalTorreon", alternateName: "Noticias", url: BASE + "/", inLanguage: "es-MX", publisher: { "@id": BASE + "/#casa" },
  potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: BASE + "/buscar?q={q}" }, "query-input": "required name=q" } };
export const corto = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };
// RLR · al terminar una nota: las que más probablemente quiere leer esa persona. Las pide y las pinta /lectura.js (la página es igual para todos)
export const SIGUE_CON = `<section class="s-bloque s-sigue" data-sigue-con hidden aria-labelledby="s-sig"><h2 class="s-h2" id="s-sig">Sigue con estas</h2></section>`;
const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
// RLR · la foto de quien entró, arriba a la derecha en todas las páginas. La página se guarda igual para todos: la foto la pone aquí el
// login de la casa, y solo si en este equipo hay una sesión (quien no ha entrado no carga nada de más)
export const yo = (gustos) => `<div class="cuenta" data-login-ct></div><script>try{if(localStorage.getItem("ct_sesion")){document.currentScript.parentNode.classList.add("con-yo");var s=document.createElement("script");s.src="https://login.capitaltorreon.com/login.js";${gustos ? `s.dataset.prefs="${gustos}";` : ""}document.head.append(s)}}catch(e){}</script>`;
export function pagina({ titulo, descripcion, canonica, claro, cuerpo, ld, robots, imagen, imagenAlt, tipo, migas, cabeza, modo, menu, gustos }) {
  descripcion = corto(descripcion, 158);
  const grafo = [CASA, SITIO, ...(migas?.length ? [{ "@type": "BreadcrumbList", itemListElement: [["Noticias", BASE + "/"], ...migas].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }] : [])];
  // RLR · la imagen de la liga: la propia de esa noticia, paper o empresa; en lo demás, la que se arma con lo que trae la página (src/compartida.js)
  const c = new URL(canonica || BASE), et = c.searchParams.get("etiqueta"), img = imagen || (c.pathname.length > 1 ? `${BASE}/og/l${c.pathname.replace(/\/$/, "")}.jpg?${et ? "etiqueta=" + et + "&" : ""}v=${new Date(Date.now() - 216e5).toISOString().slice(0, 10)}` : BASE + "/og.jpg?v=1"), esPng = /\.png(\?|$)/.test(img);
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
<meta property="og:image:secure_url" content="${esc(img)}">
<meta property="og:image:type" content="${esPng ? "image/png" : "image/jpeg"}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="${/^\/ads\//.test(new URL(img).pathname) ? 628 : 630}">
<meta property="og:image:alt" content="${esc(imagenAlt || titulo)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(descripcion)}">
<meta name="twitter:image" content="${esc(img)}">
<meta name="twitter:image:alt" content="${esc(imagenAlt || titulo)}">
${cabeza || ""}
<link rel="alternate" type="application/rss+xml" title="Noticias CapitalTorreon" href="/rss.xml">
<link rel="alternate" type="application/rss+xml" title="Historias · Noticias CapitalTorreon" href="/historias/rss.xml">
<link rel="alternate" type="application/rss+xml" title="Papers · Noticias CapitalTorreon" href="/papers/rss.xml">
<link rel="alternate" type="application/rss+xml" title="Unicornios · Noticias CapitalTorreon" href="/unicornios/rss.xml">
<script>${INSERTAR_JS}</script>
<link rel="icon" type="image/svg+xml" href="/marca.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/icono-180.png?v=3">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="ai-catalog" href="/.well-known/ai-catalog.json">
<link rel="stylesheet" href="/app.css?v=55">
<link rel="stylesheet" href="/medios.css?v=73">
<link rel="stylesheet" href="/buscar.css?v=8">
<link rel="stylesheet" href="/avisame.css?v=4">
<script src="/buscar.js?v=3" defer></script>
${cuerpo.includes("data-filtro=") ? `<link rel="stylesheet" href="/filtros.css?v=3">\n<script src="/filtros.js?v=3" defer></script>\n` : ""}<script src="/avisame.js?v=6" defer></script>
<script src="/lectura.js?v=1" defer></script>
${jsonLd({ "@context": "https://schema.org", "@graph": grafo })}
${ld ? jsonLd(ld) : ""}
</head>
<body class="sitio" data-author="RLR" data-k="eye" data-rev="181218">
${modo ? cabezaPapers(claro, menu, modo) : `<header class="s-cabeza">
  <a class="s-marca" href="/" aria-label="Noticias, inicio"><img src="${claro ? "/marca-claro.svg" : "/marca.svg"}" alt="" width="28" height="28"><b>Noticias</b></a>
  <nav class="s-ruta" aria-label="Secciones"><a href="/historias">Historias</a><a href="/temas">Temas</a><a href="/medios">Medios</a><a href="/reporteros">Reporteros</a><a href="/empresas">Empresas</a><a href="/capital">Capital</a><a href="/papers">Papers</a><a href="/unicornios">Unicornios</a><a href="/linea-del-tiempo">Línea del tiempo</a><a href="/lienzo">Lienzo</a></nav>
  <span class="esp"></span>
  <a class="s-lupa s-campana" href="/notificaciones" aria-label="Notificaciones" title="Notificaciones" data-campana><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><b hidden></b></a>
  <a class="s-lupa" href="/buscar" data-buscar aria-label="Buscar (tecla /)" title="Buscar (tecla /)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg></a>
  <a class="boton principal" href="/">Mis noticias</a>
  ${yo(gustos)}
</header>`}
<main class="s-main">
${cuerpo}
</main>
<section class="cinco" aria-label="Las 5 noticias del día por correo"><form class="cinco-f" data-cinco novalidate><div><b>Las 5 noticias del día, en tu correo</b><small>Gratis, sin cuenta y se quita con un toque.</small></div><p><input type="email" name="correo" autocomplete="email" inputmode="email" placeholder="tu@correo.com" aria-label="Tu correo" required><input class="av-miel" name="sitio" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="boton principal">Recibirlas</button></p></form></section>
<footer class="s-pie"><span>Noticias · CapitalTorreon</span><nav aria-label="Temas">${Object.entries(TEMAS).map(([k, v]) => `<a href="/temas/${k}">${esc(v)}</a>`).join("")}</nav><span>Todas las noticias, juntas. Cada una te lleva a su medio. <a href="/historias">Historias</a> · <a href="/dia">Por día</a> · <a href="/agenda">Agenda</a> · <a href="/semana">La semana en datos</a> · <a href="/2026">Top 2026</a> · <a href="/empresas-nuevas-torreon">Empresas nuevas en Torreón</a> · <a href="/personas">Personas</a> · <a href="/datos">Datos abiertos</a> · <a href="/insertar">Ponlo en tu página</a> · <a href="/como-lo-hacemos">Cómo lo hacemos</a> · <a href="/privacidad">Privacidad</a> · <a href="/cruces">Cómo se une todo</a> · <a href="/paises">Países</a> · <a href="/monitor">Los números, a la vista</a> · <a href="/gracias">Quienes nos traen lectores</a> · <a href="/agentes">Para tu IA</a> · <a href="/api">API y webhooks</a> · <a href="/manifiesto">Manifiesto</a> · <a href="/ads">Ads</a></span></footer>
<script>${PULSO_JS}</script>${modo ? `
<script src="https://login.capitaltorreon.com/login.js" data-prefs="noticias_ajustes,noticias_vistas" defer></script>
<script>${MENU_JS}</script>` : ""}
<script>/* RLR · quien llega por la liga de alguien: se anota su código para cuando abra sus noticias */try{var c=(new URLSearchParams(location.search).get("ref")||"").toUpperCase();if(/^[A-Z0-9]{5,12}$/.test(c)&&!localStorage.getItem("noticias_ref")&&!localStorage.getItem("noticias_yo"))localStorage.setItem("noticias_ref",JSON.stringify({c:c,t:Date.now()}))}catch(e){}</script>
</body>
</html>`;
}

// RLR · el menú de Papers es el mismo de Noticias (index.html): la barra, las secciones (abajo en el teléfono) y, en la portada,
// la fila que se recoge al bajar, con las categorías y los días
function cabezaPapers(claro, { ver = "", dentro = "" } = {}, modo = "papers") {
  const pestana = (k, texto) => `<a${k === modo ? ' class="on" aria-current="page"' : ""} href="/${k}">${texto}</a>`;
  const seccion = (k, liga, svg, texto) => `<a${k === ver ? ' class="on" aria-current="page"' : ""} href="${liga}">${svg}<span>${texto}</span></a>`;
  return `<header class="cabeza" id="cabeza">
  <div class="barra">
    <a class="marca" href="/" aria-label="Noticias, inicio"><img src="${claro ? "/marca-claro.svg" : "/marca.svg"}" alt="" width="30" height="30"><b>Noticias</b></a>
    <nav class="modo" aria-label="Qué leer"><a href="/">Noticias</a>${pestana("papers", "Papers")}${pestana("unicornios", "Unicornios")}</nav>
    <nav class="secciones" id="secciones" aria-label="Secciones">
      ${seccion("dia", "/" + modo, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/></svg>', "Para ti")}
      ${seccion("personas", "/?ver=personas", '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.2-5.5 6.500-5.500s5.900 2.100 6.500 5.500"/><path d="M16 4.800a3.500 3.500 0 0 1 0 6.400"/><path d="M18.500 14.900c1.700.8 2.700 2.500 3 5.100"/></svg>', "Personas")}
      ${seccion("favoritas", "/" + modo + "?ver=favoritas", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"/></svg>', "Favoritas")}
      <a class="solo-movil" href="/?ajustes=gustos">${SVG_AJUSTES}<span>Ajustes</span></a>
    </nav>
    <span class="esp"></span>
    <a class="lupa-boton s-campana" href="/notificaciones" data-campana aria-label="Notificaciones" title="Notificaciones"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><b hidden></b></a>
    <a class="lupa-boton" href="/buscar" data-buscar aria-label="Buscar (tecla /)" title="Buscar (tecla /)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="M20 20l-4.200-4.200"/></svg></a>
    <a class="boton solo-escritorio" href="/?ajustes=gustos">${SVG_AJUSTES}<span>Ajustes</span></a>
    <div class="cuenta" data-login-ct></div>
  </div>
  <div class="sub" id="sub">${dentro ? `<div class="filtros" id="filtros">${dentro}</div>` : ""}</div>
</header>`;
}
const SVG_AJUSTES = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h2"/><path d="M10 17h10"/><circle cx="8" cy="17" r="2"/></svg>';
// Se recoge al bajar y vuelve al subir, con las mismas medidas que en Noticias; y el día que se lee queda a la vista
const MENU_JS = `(function(){var d=document,c=d.getElementById('cabeza'),f=d.getElementById('filtros');if(!c)return;function alto(){var r=d.documentElement.style;r.setProperty('--alto-cabeza',c.offsetHeight+'px');r.setProperty('--alto-filtros',(f?f.offsetHeight:0)+'px')}
alto();addEventListener('resize',alto);addEventListener('load',alto);d.querySelectorAll('.lotes,.temas').forEach(function(n){var o=n.querySelector('.on');if(o&&n.scrollWidth>n.clientWidth)n.scrollLeft=Math.max(0,o.offsetLeft-n.offsetLeft-8)});
var ya=Math.max(0,scrollY),rec=0,mira=false;function pon(x){d.body.classList.toggle('baja',x)}
function ve(){mira=false;var y=Math.max(0,Math.min(scrollY,d.documentElement.scrollHeight-innerHeight)),k=y-ya;ya=y;if(y<120){rec=0;pon(false);return}if(!k||d.querySelector('dialog[open]'))return;if(k>0!==rec>0)rec=0;rec+=k;if(rec>48)pon(true);else if(rec<-56)pon(false)}
addEventListener('scroll',function(){if(!mira){mira=true;requestAnimationFrame(ve)}},{passive:true})})();`;

export const icono = (d, nombre, grande) => {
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

// RLR · el «Avísame» de cada página (lo pinta /avisame.js): una cosa, o varias opciones para escoger (en noticias y papers)
export const avisame = (tipo, clave, nombre) => `<div class="avisame" data-suscribir="${esc(tipo)}" data-clave="${esc(clave)}" data-nombre="${esc(nombre)}"></div>`;
// RLR · para quien citamos: que se entere cada vez que volvemos a citarlo, y su insignia para ponerla en su sitio (src/laminas.js)
const citado = (tipo, clave, nombre, pregunta, texto) => `<aside class="citado" data-citado="${esc(tipo)}" data-clave="${esc(clave)}" data-nombre="${esc(nombre)}"><img src="/sello/${tipo === "medio" ? "" : tipo + "/"}${esc(encodeURIComponent(clave))}.svg" width="248" height="60" alt="La insignia de ${esc(nombre)}" loading="lazy"><div><b>${esc(pregunta)}</b><p>${esc(texto)}</p><div class="citado-b"><button type="button" class="boton principal" data-c-avisa>Avísame por correo</button><button type="button" class="boton" data-c-insignia>Copiar la insignia</button></div></div></aside>`;
const avisameVarios = (ops) => ops.length ? `<div class="avisame" data-opciones="${esc(JSON.stringify(ops.slice(0, 8)))}"></div>` : "";

// Una noticia: su foto (si tiene), su fecha completa, el título, lo importante en dos líneas y la liga a su medio
export function noticia(a, conMedio, sinFirma, filtrable) {
  const t = a.titulo || a.titulo_orig, r = a.resumen || a.desc_orig || "", nombre = nombreMedio(a.fuente, a.dominio);
  const [rid, rnombre] = String(a.firma || "").split("|"), cuando = a.escrito || a.publicado;
  const seccion = (String(a.fuente || "").split(" · ")[1] || "").trim();
  const tema = TEMAS_NOMBRE[a.tema] || "";
  const compartir = filtrable ? `<button class="s-de s-comp" type="button" data-u="${esc(a.imp ? BASE + ligaNoticia(a) : a.url)}" data-t="${esc(t)}" aria-label="Compartir: ${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>Compartir</button>` : "";
  return `<article class="s-nota" data-c="${a.creado || a.publicado || 0}"${filtrable ? ` data-tema="${esc(a.tema || "otros")}" data-medio="${esc(a.dominio)}"` : ""}>
  <a class="s-nota-liga" href="${esc(a.url)}" target="_blank" rel="noopener">
    ${a.imagen ? `<span class="s-foto"><img src="/foto/${esc(a.id)}" alt="" loading="lazy" decoding="async"${centro(a.foto_c)} onerror="this.parentNode.remove()"></span>` : ""}
    <span class="s-texto">
      <span class="s-meta">${(() => { const pm = paisDe(mapaYa(), a.dominio); return pm ? `<span class="s-band" title="Escrita en ${esc(NOMBRE_PAIS[pm] || pm)}">${bandera(pm)}</span>` : ""; })()}${conMedio ? `<b>${esc(nombre)}</b><i>·</i>` : ""}<time datetime="${new Date(cuando).toISOString()}" title="${a.escrito ? "Escrita el " + esc(fecha(a.escrito)) + " · " : ""}Llegó a Noticias el ${esc(fecha(a.creado))}">${esc(fecha(cuando))}</time>${tema ? `<i>·</i><span>${esc(tema)}</span>` : ""}${seccion ? `<i>·</i><span>${esc(seccion)}</span>` : ""}</span>
      <h2>${esc(t)}</h2>
      ${r ? `<p>${esc(r)}</p>` : ""}
    </span>
  </a>
  ${(rid && !sinFirma) || conMedio || a.imp || compartir ? `<span class="s-pies">${rid && !sinFirma ? `<a class="s-de s-firma" href="/reporteros/${esc(rid)}">${avatar(rid, rnombre, String(a.firma).endsWith("|1"))}Por ${esc(rnombre)}</a>` : ""}${a.imp ? `<a class="s-de" href="${esc(ligaNoticia(a))}">Lo importante<span class="solo-voz"> de: ${esc(t)}</span></a>` : ""}${conMedio ? `<a class="s-de" href="/medios/${esc(a.dominio)}">Más de ${esc(nombre)}</a>` : ""}${compartir}</span>` : ""}
</article>`;
}

// RLR · la ficha del feed (la misma de la app: foto arriba, el medio, el tema, el título, quién la firma, el resumen,
// «Leer más», corazón, liga y compartir), para las páginas que listan noticias de alguien
export const SVG_F = { corazon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>', compartir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/></svg>', liga: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>' };
export function fichaFeed(a) {
  const t = a.titulo || a.titulo_orig, r = a.resumen || a.desc_orig || "", nombre = nombreMedio(a.fuente, a.dominio), d = a.dominio || "";
  const [rid, rnombre] = String(a.firma || "").split("|"), cuando = a.escrito || a.publicado, tema = TEMAS_NOMBRE[a.tema] && a.tema !== "otros" ? TEMAS_NOMBRE[a.tema] : "";
  let h = 0; for (const c of d || nombre) h = (h * 31 + c.charCodeAt(0)) % 360;
  let hf = 0; for (const c of rid || "") hf = (hf * 31 + c.charCodeAt(0)) % 360;
  const pm = paisDe(mapaYa(), d), aqui = a.imp ? BASE + ligaNoticia(a) : a.url;
  return `<article class="ficha" data-id="${esc(a.id)}" data-tema="${esc(a.tema || "otros")}" data-medio="${esc(d)}">
  <div class="foto${a.imagen ? "" : " sin"}"${a.imagen ? "" : ` style="--tinte:${esc(COLOR_TEMA[a.tema] || "#2a2f3c")}"`}>${a.imagen ? `<img src="/foto/${esc(a.id)}" alt="" loading="lazy" decoding="async"${centro(a.foto_c)} onload="this.classList.add('ya')" onerror="var f=this.parentNode;this.remove();f.classList.add('sin')">` : `<span>${esc(tema || nombre)}</span>`}</div>
  <div class="cuerpo">
    <div class="fuente"><a class="medio" href="/medios/${esc(d)}" title="Todas las noticias de ${esc(nombre)}"><span class="medio-ic" data-l="${esc(nombre.charAt(0).toUpperCase())}" style="--tono:${h}"><img src="/medio/${encodeURIComponent(d)}" alt="" loading="lazy" decoding="async" onload="if(this.naturalWidth<12)this.remove();else this.parentNode.classList.add('ya')" onerror="this.remove()"></span><span class="medio-tx">${pm ? `<b><span class="band" title="Escrita en ${esc(NOMBRE_PAIS[pm] || pm)}">${bandera(pm)}</span> ${esc(nombre)}</b>` : `<b>${esc(nombre)}</b>`}${nombre.toLowerCase().replace(/\s+/g, "") !== d ? `<small>${esc(d)}</small>` : ""}</span></a><time datetime="${new Date(cuando).toISOString()}" title="${esc(fecha(cuando))}">${esc(hace(cuando))}</time></div>
    <div class="meta">${tema ? `<span class="por">${esc(tema)}</span>` : ""}</div>
    <h2><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(t)}</a></h2>
    <p>${esc(r)}</p>
    <div class="firma-ren">${rid ? `<a class="firma" href="/reporteros/${esc(rid)}"><span class="firma-av" data-l="${esc(iniciales(rnombre))}" style="--tono:${hf}">${String(a.firma).endsWith("|1") ? `<img src="/firma/${esc(rid)}" alt="" loading="lazy" onload="this.parentNode.classList.add('ya')" onerror="this.remove()">` : ""}</span><span>Por </span><b>${esc(rnombre)}</b></a>` : ""}</div>
    <div class="pie"><a class="leer" href="${esc(a.imp ? ligaNoticia(a) : a.url)}"${a.imp ? "" : ' target="_blank" rel="noopener"'}>Leer más</a><span class="esp"></span><button type="button" class="icono gusta" data-fav="${esc(a.id)}" title="Favorita" aria-label="Favorita">${SVG_F.corazon}</button><button type="button" class="icono s-copiar" data-u="${esc(aqui)}" title="Copiar la liga" aria-label="Copiar la liga">${SVG_F.liga}</button><button type="button" class="icono s-comp" data-u="${esc(aqui)}" data-t="${esc(t)}" title="Compartir" aria-label="Compartir">${SVG_F.compartir}</button></div>
  </div>
</article>`;
}
// El corazón de las fichas fuera de la app: se guarda con el mismo equipo de la app (sus favoritas son las mismas)
export const FAV_JS = `(function(){var d=document;function eq(){var e='';try{e=JSON.parse(localStorage.getItem('noticias_equipo')||'""')}catch(x){}if(!/^[a-z0-9-]{16,40}$/i.test(e)){e=(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)).slice(0,36);try{localStorage.setItem('noticias_equipo',JSON.stringify(e))}catch(x){}}return e}
function cab(){var h={'content-type':'application/json','x-equipo':eq()};try{var p=localStorage.getItem('ct_sesion')||'',c=p&&JSON.parse(atob(p.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(c&&c.exp>Date.now()/1000)h.authorization='Bearer '+p}catch(x){}return h}
var mias={};try{mias=JSON.parse(localStorage.getItem('noticias_fav_sitio')||'{}')}catch(x){}
function pinta(r){r.querySelectorAll('[data-fav]').forEach(function(b){if(mias[b.dataset.fav]){b.classList.add('on');b.title='En favoritas'}})}pinta(d);d.addEventListener('filtro-listo',function(e){pinta(e.detail)});
d.addEventListener('click',function(e){var b=e.target.closest('[data-fav]');if(!b)return;e.preventDefault();var on=!b.classList.contains('on');b.classList.toggle('on',on);b.title=on?'En favoritas':'Favorita';if(on)mias[b.dataset.fav]=1;else delete mias[b.dataset.fav];try{localStorage.setItem('noticias_fav_sitio',JSON.stringify(mias))}catch(x){}
fetch('/api/voto',{method:'POST',headers:cab(),body:JSON.stringify({id:b.dataset.fav,voto:on?1:0}),keepalive:true}).catch(function(){});var a=d.querySelector('.s-aviso');if(a){a.textContent=on?'En tus favoritas':'Ya no está en tus favoritas';a.hidden=false;clearTimeout(a._t);a._t=setTimeout(function(){a.hidden=true},2000)}});
d.addEventListener('click',function(e){var a=e.target.closest('.feed-sitio .ficha');if(!a||e.target.closest('a,button'))return;var l=a.querySelector('h2 a');if(l)l.click()})})();`;

// La foto siempre encuadrada en lo importante (el centro que encontró la revisión de fotos)
const centro = (c) => /^\d{1,3},\d{1,3}$/.test(c || "") ? ` style="object-position:${c.split(",")[0]}% ${c.split(",")[1]}%"` : "";
export const COLUMNAS = "a.id, a.url, a.titulo, a.titulo_orig, a.resumen, a.desc_orig, a.imagen, a.foto_c, a.fuente, a.dominio, a.tema, a.publicado, a.creado, a.escrito, a.importante IS NOT NULL AS imp, " + FIRMA_SQL;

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
    <div class="s-chips"><a class="s-chip" href="/medios/independientes">Independientes <small>medios chicos y periodistas por su cuenta</small></a><a class="s-chip" href="/medios/asia">${bandera("CN")} China y Asia <small>tecnología, robots e IA desde sus medios</small></a></div>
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

export const cabeceras = () => ({ "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=120", vary: "cookie" });

// RLR · /medios/independientes: los medios chicos y los periodistas por su cuenta que hacen bien las cosas. Entran solo si
// pasan la misma vara que el resto (40 % o más de lo que publican con calidad de 6 para arriba); la lista vive en la base
// (medios_candidatos con aceptado = 1) y crece sola.
const PAISES = { MX: "México", US: "Estados Unidos", ES: "España", AR: "Argentina", CO: "Colombia", CL: "Chile", PE: "Perú", BR: "Brasil", VE: "Venezuela", GT: "Guatemala", SV: "El Salvador", HN: "Honduras", NI: "Nicaragua", CR: "Costa Rica", PA: "Panamá", CU: "Cuba", DO: "República Dominicana", PR: "Puerto Rico", EC: "Ecuador", BO: "Bolivia", PY: "Paraguay", UY: "Uruguay", GB: "Reino Unido", UK: "Reino Unido", FR: "Francia", DE: "Alemania", IT: "Italia", PT: "Portugal", NL: "Países Bajos", BE: "Bélgica", CH: "Suiza", AT: "Austria", IE: "Irlanda", PL: "Polonia", UA: "Ucrania", SE: "Suecia", NO: "Noruega", DK: "Dinamarca", FI: "Finlandia", CA: "Canadá", IN: "India", JP: "Japón", AU: "Australia", EU: "Europa", LATAM: "Latinoamérica" };
export async function sitioIndependientes(req, env, url, claro, grupo = "independientes") {
  const db = env.DB, asia = grupo === "asia";
  const ms = (await db.prepare("SELECT dominio, nombre, home, pais, tipo, porque, prom, n6, n7 FROM medios_candidatos WHERE aceptado = 1 AND grupo = ? ORDER BY n7 DESC, prom DESC").bind(grupo).all().catch(() => ({ results: [] }))).results;
  const nombres = ms.map((m) => m.nombre);
  const [notas, suyos] = nombres.length ? await Promise.all([
    db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.fuente IN (SELECT value FROM json_each(?)) AND a.titulo IS NOT NULL AND a.calidad >= 6 ORDER BY a.publicado DESC LIMIT ${asia ? 60 : 40}`).bind(JSON.stringify(nombres)).all().then((x) => x.results).catch(() => []),
    db.prepare(`SELECT fuente, dominio, COUNT(*) AS n FROM articulos WHERE fuente IN (SELECT value FROM json_each(?)) AND titulo IS NOT NULL GROUP BY fuente, dominio`).bind(JSON.stringify(nombres)).all().then((x) => x.results).catch(() => []),
  ]) : [[], []];
  const dom = new Map(suyos.sort((a, b) => a.n - b.n).map((x) => [x.fuente, x]));
  const ficha = (m) => {
    const d = dom.get(m.nombre), liga = d ? "/medios/" + d.dominio : m.home || "https://" + m.dominio, fuera = !d;
    return `<li><a href="${esc(liga)}"${fuera ? ' target="_blank" rel="noopener"' : ""}>${icono(d?.dominio || m.dominio, m.nombre)}<span class="s-mtx"><b>${esc(m.nombre)}</b><small>${esc([(bandera(m.pais) + " " + (PAISES[m.pais] || NOMBRE_PAIS[m.pais] || m.pais || "")).trim(), m.porque].filter(Boolean).join(" · "))}</small></span><span class="s-mnum"><b>${String(m.prom ?? "").replace(".", ".")}</b><small>de 10</small></span></a></li>`;
  };
  if (asia) return paginaAsia(ms, notas, ficha, claro);
  const ind = ms.filter((m) => m.tipo === "independiente"), med = ms.filter((m) => m.tipo !== "independiente");
  const bloque = (id, titulo, txt, l) => l.length ? `<section class="s-bloque" aria-labelledby="${id}"><h2 class="s-h2" id="${id}">${titulo}</h2><p class="s-nota-ind">${txt}</p><ul class="s-medios s-ind">${l.map(ficha).join("")}</ul></section>` : "";
  const cuerpo = `<section class="s-hero">
    <h1>Independientes</h1>
    <p>Medios chicos y periodistas por su cuenta que hacen bien las cosas: reportean, citan sus fuentes y escriben claro. No importa su tamaño; entran porque pasan la misma vara que cualquier otro medio de la casa. El número es su calidad promedio en lo que publicaron hace poco.</p>
  </section>
  ${bloque("s-ind1", "Periodistas y autores independientes", "Una persona o un equipo muy chico, con su propio blog o boletín.", ind)}
  ${bloque("s-ind2", "Medios chicos que hacen bien las cosas", "Redacciones independientes, locales o especializadas.", med)}
  ${notas.length ? `<section class="s-bloque" aria-labelledby="s-ind3"><h2 class="s-h2" id="s-ind3">Lo mejor que han publicado</h2>${caja("independientes", "independientes", notas.length, `<div class="s-lista">${notas.map((a) => noticia(a, true)).join("")}</div>`)}</section>` : ""}
  <a class="boton s-mas" href="/medios">Todos los medios</a>`;
  return new Response(pagina({ titulo: "Independientes: medios chicos y periodistas que hacen bien las cosas · Noticias CapitalTorreon", descripcion: `${cifra(ms.length)} medios chicos y periodistas independientes de México, Latinoamérica, Estados Unidos y Europa, escogidos por la calidad de lo que publican.`, canonica: BASE + "/medios/independientes", robots: ms.length >= 5 ? INDEXAR : NO_INDEXAR, migas: [["Medios", BASE + "/medios"], ["Independientes", BASE + "/medios/independientes"]], claro, cuerpo }), { headers: cabeceras() });
}

// RLR · /medios/asia: China, Hong Kong, Taiwán, Singapur y el resto de Asia contados por sus propios medios, sobre todo en
// tecnología, robots, fábricas automatizadas e IA. Mismo filtro de siempre: solo entra lo de 6 para arriba.
const ORDEN_ASIA = ["CN", "HK", "TW", "SG", "JP", "KR"];
function paginaAsia(ms, notas, ficha, claro) {
  const por = new Map();
  for (const m of ms) { const k = ORDEN_ASIA.includes(m.pais) ? m.pais : "OT"; if (!por.has(k)) por.set(k, []); por.get(k).push(m); }
  const bloques = [...ORDEN_ASIA, "OT"].filter((k) => por.has(k)).map((k, i) => `<section class="s-bloque" aria-labelledby="s-as${i}"><h2 class="s-h2" id="s-as${i}">${k === "OT" ? "Más de Asia" : `${bandera(k)} ${esc(NOMBRE_PAIS[k])}`}</h2><ul class="s-medios s-ind">${por.get(k).map(ficha).join("")}</ul></section>`).join("");
  const tec = new Set(["tecnologia", "ia", "ciencia", "espacio", "energia", "autos"]);
  const primero = notas.filter((a) => tec.has(a.tema)), resto = notas.filter((a) => !tec.has(a.tema));
  const cuerpo = `<section class="s-hero">
    <h1>China y Asia</h1>
    <p>Lo que pasa en China, Hong Kong, Taiwán, Singapur y el resto de Asia contado por sus propios medios, sobre todo en tecnología, robots, fábricas automatizadas e inteligencia artificial. Lo traducimos y lo resumimos en español; cada nota liga a su fuente original. La bandera es el país donde se escribió.</p>
  </section>
  ${primero.length ? `<section class="s-bloque" aria-labelledby="s-as-t"><h2 class="s-h2" id="s-as-t">Tecnología, robots e IA</h2>${caja("asia_tec", "asia", primero.length, `<div class="s-lista">${primero.map((a) => noticia(a, true)).join("")}</div>`)}</section>` : ""}
  ${resto.length ? `<section class="s-bloque" aria-labelledby="s-as-r"><h2 class="s-h2" id="s-as-r">Lo demás que importa</h2>${caja("asia_mas", "asia", resto.length, `<div class="s-lista">${resto.map((a) => noticia(a, true)).join("")}</div>`, { p: "m" })}</section>` : ""}
  ${bloques}
  <a class="boton s-mas" href="/medios">Todos los medios</a>`;
  return new Response(pagina({ titulo: "China y Asia en español: tecnología, robots e IA desde sus propios medios · Noticias CapitalTorreon", descripcion: `Noticias de China, Hong Kong, Taiwán y Singapur traducidas y resumidas en español, de ${cifra(ms.length)} medios de la región: tecnología, robots, fábricas automatizadas e inteligencia artificial.`, canonica: BASE + "/medios/asia", robots: ms.length >= 5 && notas.length >= 10 ? INDEXAR : NO_INDEXAR, migas: [["Medios", BASE + "/medios"], ["China y Asia", BASE + "/medios/asia"]], claro, cuerpo }), { headers: cabeceras() });
}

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
  const otro = !!m.idioma && m.idioma !== "es", alDia = Date.now() - (m.ultima || 0) < 3 * 864e5, enEsp = nombre.replace(/ en español$/i, "");   // los que escriben en otro idioma se buscan como «… en español»
  const empresas = q || tema || antes ? "" : await cruces().then((C) => C.empresasDe(db, "medio", d)), pm = m.pais || paisDe(mapaYa(), d);
  ctx.waitUntil(db.prepare("UPDATE medios SET vistas = vistas + 1 WHERE dominio = ?").bind(d).run().catch(() => {}));
  const filas = r.results.slice(0, POR_PAGINA), mas = r.results.length > POR_PAGINA;
  const liga = (extra) => { const p = new URLSearchParams(); if (q) p.set("q", q); if (tema) p.set("tema", tema); for (const [k, v] of Object.entries(extra || {})) v ? p.set(k, v) : p.delete(k); const s = p.toString(); return "/medios/" + d + (s ? "?" + s : ""); };
  const chips = temas.filter((t) => TEMAS_NOMBRE[t.tema]).map((t) => `<a class="s-chip${t.tema === tema ? " on" : ""}" href="${esc(liga({ tema: t.tema === tema ? "" : t.tema, antes: "" }))}">${esc(TEMAS_NOMBRE[t.tema])} <small>${cifra(t.n)}</small></a>`).join("");
  const titulo = q ? `«${q}» en ${nombre}` : tema && TEMAS_NOMBRE[tema] ? `${TEMAS_NOMBRE[tema]} · ${nombre}` : `${nombre} · todas sus noticias`;
  const cuerpo = `<section class="s-hero s-hero-medio">
    ${icono(d, nombre, true)}
    <div class="s-hero-tx">
      <h1>${esc(nombre)}</h1>
      ${avisame("medio", d, nombre)}
      <p>${cifra(m.total)} noticias${m.primera ? ` · desde el ${esc(fecha(m.primera, false))}` : ""}${m.ultima ? ` · la más reciente ${esc(hace(m.ultima))}` : ""}${NOMBRE_PAIS[pm] ? ` · <a href="/paises/${slugPais(pm)}">${bandera(pm)} ${esc(NOMBRE_PAIS[pm])}</a>` : ""}</p>
      ${accionesPagina(BASE + "/medios/" + d, nombre + " · sus noticias", "https://" + d)}
    </div>
  </section>
  ${q || tema || m.total < 3 ? "" : citado("medio", d, nombre, `¿Trabajas en ${nombre}?`, "Entérate cuando volvamos a citar una nota de tu medio, y pon la insignia en tu sitio.")}
  <form class="s-busca" action="/medios/${esc(d)}" method="get" role="search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
    <input type="search" name="q" value="${esc(q)}" placeholder="Buscar en ${esc(nombre)}" aria-label="Buscar en ${esc(nombre)}" autocomplete="off">
    ${tema ? `<input type="hidden" name="tema" value="${esc(tema)}">` : ""}
    <button class="boton principal" type="submit">Buscar</button>
  </form>
  ${chips ? `<nav class="s-chips" aria-label="Temas de ${esc(nombre)}">${chips}</nav>` : ""}
  <section class="s-bloque" aria-label="Noticias de ${esc(nombre)}">
    ${q || tema ? `<p class="s-cuenta">${filas.length ? "" : "Nada por aquí todavía. "}<a href="/medios/${esc(d)}">Ver todas</a></p>` : ""}
    ${caja("medio", d, m.total, `<div class="s-lista">${filas.map((a) => noticia(a, false, false, true)).join("")}</div>
    ${mas ? `<a class="boton s-mas" href="${esc(liga({ antes: filas[filas.length - 1].publicado }))}">Ver más antiguas</a>` : antes ? `<p class="s-cuenta">Aquí empiezan sus noticias en Noticias.</p>` : ""}`, { ya: "q tema" })}
  </section>${empresas}
  <div class="s-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: titulo, url: BASE + "/medios/" + d, about: { "@type": "NewsMediaOrganization", name: nombre, url: "https://" + d },
    hasPart: filas.slice(0, 20).map((a) => ({ "@type": "NewsArticle", headline: corto(a.titulo || a.titulo_orig, 110), url: a.imp ? BASE + ligaNoticia(a) : a.url, datePublished: new Date(a.escrito || a.publicado).toISOString(), publisher: { "@type": "Organization", name: nombre } })) };
  return new Response(pagina({ titulo: q || tema ? titulo + " · Noticias CapitalTorreon" : otro ? `${enEsp} en español: sus noticias${alDia ? " de hoy" : ""}, resumidas` : `${nombre}: sus noticias${alDia ? " de hoy" : ""} en una sola lista`, descripcion: otro && !q && !tema ? `Lo que publica ${nombre}, traducido y resumido en español: ${cifra(m.total)} noticias, de la más nueva a la más vieja, cada una con su fecha y la liga a la nota original.` : `Las ${cifra(m.total)} noticias de ${nombre}, de la más nueva a la más vieja, cada una con su resumen y su fecha. Toca una y vas directo a ${d}.`, canonica: BASE + "/medios/" + d, robots: q || tema || antes || m.total < 8 ? NO_INDEXAR : INDEXAR, migas: [["Medios", BASE + "/medios"], [nombre, BASE + "/medios/" + d]], claro, cuerpo, ld }), { headers: cabeceras() });
}

// RLR · /reporteros: todos los que hemos visto firmar una nota (los que más escriben, primero), sin importar el medio
export async function directorioReporteros(req, env, url, claro) {
  const db = env.DB;
  const [r, tot] = await Promise.all([
    db.prepare("SELECT id, nombre, foto IS NOT NULL AS foto, total, medios, ultima FROM reporteros WHERE total > 0 ORDER BY total DESC, ultima DESC LIMIT 3000").all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT COUNT(*) AS n, SUM(total) AS notas FROM reporteros WHERE total > 0").first().catch(() => null),
  ]);
  r.splice(0, r.length, ...r.filter((x) => esPersona(x.nombre)));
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

// RLR · /reporteros/<nombre>: su página de autor (su «book»). Quién es, dónde escribe, sus cifras, sus temas arriba para
// filtrar (con movimiento: las que no son se van y las demás se acomodan) y TODAS sus noticias, de cualquier medio,
// de la más nueva a la más vieja y agrupadas por día. Con su imagen propia para cuando comparte su liga.
const TOPE_NOTAS = 1500;
const diaLargo = (t) => { const x = new Intl.DateTimeFormat("es-MX", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(t)); return x.charAt(0).toUpperCase() + x.slice(1); };
const diaClave = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date(t));
export const lista3 = (xs) => xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];
export async function sitioReportero(req, env, ctx, url, claro) {
  const id = decodeURIComponent(url.pathname.slice(12)).toLowerCase().replace(/\/+$/, "");
  if (!idValido(id)) return null;
  const db = env.DB, rep = await db.prepare("SELECT * FROM reporteros WHERE id = ?").bind(id).first();
  if (!rep || !rep.total) return null;
  const [r, medios, empresas] = await Promise.all([
    db.prepare(`SELECT ${COLUMNAS} FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = ? AND a.titulo IS NOT NULL ORDER BY COALESCE(a.escrito, a.publicado) DESC LIMIT ${TOPE_NOTAS}`).bind(id).all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT n.dominio, MAX(a.fuente) AS fuente, COUNT(*) AS n, MAX(n.perfil) AS perfil FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = ? AND a.titulo IS NOT NULL GROUP BY n.dominio ORDER BY n DESC").bind(id).all().then((x) => x.results).catch(() => []),
    cruces().then((C) => C.empresasDe(db, "reportero", id)),
  ]);
  if (!r.length) return null;
  ctx.waitUntil(db.prepare("UPDATE reporteros SET vistas = vistas + 1 WHERE id = ?").bind(id).run().catch(() => {}));
  const total = r.length, persona = esPersona(rep.nombre);
  // Sus temas, de los que más escribe a los que menos
  const cuenta = {}; for (const a of r) { const k = TEMAS_NOMBRE[a.tema] ? a.tema : "otros"; cuenta[k] = (cuenta[k] || 0) + 1; }
  const temas = Object.entries(cuenta).sort((x, y) => (x[0] === "otros") - (y[0] === "otros") || y[1] - x[1]);   // «Otros» siempre al final
  const dias = new Set(r.map((a) => diaClave(a.escrito || a.publicado))).size;
  const primera = r[r.length - 1].escrito || r[r.length - 1].publicado, ultima = r[0].escrito || r[0].publicado;
  const dondeEscribe = medios.map((m) => nombreMedio(m.fuente, m.dominio));
  const temasTexto = temas.filter(([k]) => k !== "otros").slice(0, 3).map(([k]) => TEMAS_NOMBRE[k].toLowerCase());
  // Lo que se pide por la liga (?tema=ia&medio=xataka.com) ya sale filtrado
  const fTema = cuenta[url.searchParams.get("tema")] ? url.searchParams.get("tema") : "", fMedio = medios.some((m) => m.dominio === url.searchParams.get("medio")) ? url.searchParams.get("medio") : "";
  // Sus perfiles públicos: su página de autor en cada medio y sus redes (lo que publican ellos o su medio)
  const redes = jsonDe(rep.redes, {}), web = (u) => /^https?:\/\//.test(u || "") ? u : "";
  const perfiles = [
    ...medios.filter((m) => web(m.perfil)).slice(0, 6).map((m) => [m.perfil, "Su página en " + nombreMedio(m.fuente, m.dominio), "medio"]),
    ...(web(rep.x) ? [[rep.x, "X", "x"]] : []), ...(web(rep.linkedin) ? [[rep.linkedin, "LinkedIn", "linkedin"]] : []),
    ...REDES.filter(([k]) => web(redes[k])).map(([k, n]) => [redes[k], n, k]),
  ];
  const correo = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(rep.correo || "") ? rep.correo : "";
  const canonica = BASE + "/reporteros/" + id;
  const chipTema = ([k, n]) => `<button type="button" class="s-chip s-tema${k === fTema ? " on" : ""}" data-tema="${k}" aria-pressed="${k === fTema}" style="--c:${COLOR_TEMA[k] || "var(--te)"}"><i aria-hidden="true"></i>${esc(TEMAS_NOMBRE[k])} <small>${cifra(n)}</small></button>`;
  const chipMedio = (m) => `<button type="button" class="s-chip s-cmedio${m.dominio === fMedio ? " on" : ""}" data-medio="${esc(m.dominio)}" aria-pressed="${m.dominio === fMedio}">${esc(nombreMedio(m.fuente, m.dominio))} <small>${cifra(m.n)}</small></button>`;
  // Las noticias, agrupadas por día
  let grupos = "", dia = "", abierto = false;
  for (const a of r) {
    const t = a.escrito || a.publicado, k = diaClave(t);
    if (!abierto) { grupos += `<div class="feed feed-sitio">`; abierto = true; }   // seguidas, como en el feed (cada ficha dice cuándo)
    grupos += fichaFeed(a);
  }
  if (abierto) grupos += `</div>`;
  const cifras = [[cifra(total), total === 1 ? "noticia" : "noticias"], [cifra(medios.length), medios.length === 1 ? "medio" : "medios"], [cifra(temas.length), temas.length === 1 ? "tema" : "temas"]];
  const nombrePila = rep.nombre.split(" ")[0];
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/">Noticias</a><i>›</i><a href="/reporteros">Reporteros</a><i>›</i><span>${esc(rep.nombre)}</span></nav>
  <section class="s-autor">
    ${avatar(id, rep.nombre, !!rep.foto, true)}
    <div class="s-autor-tx">
      <h1>${esc(rep.nombre)}</h1>${avisame("reportero", id, rep.nombre)}
      <p class="s-autor-donde">Periodista${dondeEscribe.length ? " · " + esc(lista3(dondeEscribe.slice(0, 4))) + (dondeEscribe.length > 4 ? ` y ${dondeEscribe.length - 4} más` : "") : ""}</p>
      ${rep.bio ? `<p class="s-bio">${esc(rep.bio)}</p>` : ""}
      ${persona ? `<p class="s-orgullo">Gracias, ${esc(nombrePila)}. ${total === 1 ? "Aquí está tu noticia, con tu nombre, para que cualquiera la encuentre." : `Aquí están juntas tus ${cifra(total)} noticias, con tu nombre, para que cualquiera las encuentre.`}</p>` : ""}
      <dl class="s-cifras s-cifras-cajas">${cifras.map(([n, t]) => `<div><dt>${esc(t)}</dt><dd>${n}</dd></div>`).join("")}</dl>
      <p class="s-autor-rango">De ${esc(fecha(primera, false))} a ${esc(fecha(ultima, false))} · la más reciente ${esc(hace(ultima))}</p>
      <div class="s-acciones s-redes">
        <button type="button" class="s-red s-red-comp s-comp-autor" data-u="${canonica}" data-t="${esc(rep.nombre)} · sus noticias" title="Compartir su página" aria-label="Compartir su página">${SVG_F.compartir}</button>
        ${perfiles.map(([u, t, k]) => k === "medio" ? `<a class="s-chip s-red-medio" href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t)}</a>` : `<a class="s-red" href="${esc(u)}" target="_blank" rel="noopener nofollow me" title="${esc(t)}" aria-label="${esc(rep.nombre)} en ${esc(t)}">${ICONO_RED[k] || ICONO_RED.web}</a>`).join("")}
        ${correo ? `<a class="s-red" href="mailto:${esc(correo)}" title="${esc(correo)}" aria-label="Escribirle a ${esc(rep.nombre)}">${ICONO_RED.correo}</a>` : ""}
      </div>
    </div>
  </section>
  ${citado("reportero", id, rep.nombre, `¿Eres ${rep.nombre}?`, "Entérate cuando volvamos a citar una nota tuya, y pon tu insignia en tu sitio.")}
  <div class="s-filtros" role="group" aria-label="Filtrar las noticias de ${esc(rep.nombre)}">
    ${boton("reportero", id, total, { chips: "tema medio" })}
    <div class="s-chips s-chips-temas"><button type="button" class="s-chip s-todos${fTema || fMedio ? "" : " on"}" aria-pressed="${!fTema && !fMedio}">Todas <small>${cifra(total)}</small></button>${temas.map(chipTema).join("")}</div>
    ${medios.length > 1 ? `<div class="s-chips s-chips-medios">${medios.map(chipMedio).join("")}</div>` : ""}
    <p class="s-cuenta s-cuantas" aria-live="polite"></p>
  </div>
  <div class="f-caja" data-de="reportero"><div class="s-notas" aria-label="Noticias de ${esc(rep.nombre)}">${grupos}</div></div>
  ${total >= TOPE_NOTAS ? `<p class="s-cuenta">Aquí están sus ${cifra(TOPE_NOTAS)} noticias más recientes.</p>` : ""}${empresas}
  <div class="s-aviso" role="status" hidden></div>
  <script>${FILTRO_JS}</script><script>${FAV_JS}</script>`;
  const temasLd = temas.filter(([k]) => k !== "otros").slice(0, 6).map(([k]) => TEMAS_NOMBRE[k]);
  const ld = { "@context": "https://schema.org", "@type": "ProfilePage", "@id": canonica, url: canonica, name: rep.nombre + " · sus noticias", inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" },
    dateCreated: new Date(primera).toISOString(), dateModified: new Date(ultima).toISOString(),
    mainEntity: { "@type": "Person", "@id": canonica + "#persona", name: rep.nombre, url: canonica, jobTitle: "Periodista", image: rep.foto ? BASE + "/firma/" + id : `${BASE}/og/reportero/${id}.png`,
      ...(rep.bio ? { description: rep.bio } : {}), ...(perfiles.length ? { sameAs: perfiles.map((x) => x[0]) } : {}), ...(correo ? { email: correo } : {}), ...(temasLd.length ? { knowsAbout: temasLd } : {}),
      worksFor: medios.slice(0, 6).map((m) => ({ "@type": "NewsMediaOrganization", name: nombreMedio(m.fuente, m.dominio), url: "https://" + m.dominio })),
      interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/WriteAction", userInteractionCount: total } },
    hasPart: r.slice(0, 30).map((a) => ({ "@type": "NewsArticle", headline: corto(a.titulo || a.titulo_orig, 110), url: a.imp ? BASE + ligaNoticia(a) : a.url, datePublished: new Date(a.escrito || a.publicado).toISOString(), ...(a.imagen ? { image: BASE + "/foto/" + a.id } : {}), author: { "@id": canonica + "#persona" }, publisher: { "@type": "NewsMediaOrganization", name: nombreMedio(a.fuente, a.dominio) } })) };
  const descripcion = `${rep.nombre}, periodista${dondeEscribe.length ? " de " + lista3(dondeEscribe.slice(0, 2)) : ""}${temasTexto.length ? ". Escribe de " + lista3(temasTexto) : ""}. Sus ${cifra(total)} noticias en un solo lugar, de la más nueva a la más vieja.`;
  const cabeza = `<meta property="profile:username" content="${esc(id)}">${rep.nombre.split(" ").length >= 2 ? `\n<meta property="profile:first_name" content="${esc(rep.nombre.split(" ")[0])}">\n<meta property="profile:last_name" content="${esc(rep.nombre.split(" ").slice(1).join(" "))}">` : ""}`;
  return new Response(pagina({ titulo: `${rep.nombre}${dondeEscribe.length ? `, periodista de ${dondeEscribe[0]}` : ""}: sus ${total === 1 ? "noticias" : cifra(total) + " noticias"}`, descripcion, canonica,
    robots: !persona || total < (rep.bio ? 2 : 4) || [...url.searchParams.keys()].length ? NO_INDEXAR : INDEXAR, tipo: "profile", imagen: `${BASE}/og/reportero/${id}.png?v=${total}`,
    imagenAlt: `${rep.nombre}: ${cifra(total)} noticias${dondeEscribe.length ? " en " + lista3(dondeEscribe.slice(0, 2)) : ""}`, cabeza,
    migas: [["Reporteros", BASE + "/reporteros"], [rep.nombre, canonica]], claro, cuerpo, ld }), { headers: cabeceras() });
}
// El filtro de la página de autor: tema y medio se combinan; las que no son se desvanecen y las demás se acomodan
// con movimiento (FLIP), los días que se quedan sin noticias se esconden y la liga guarda el filtro para compartirlo
export const FILTRO_JS = `(function(){var d=document,T=d.querySelectorAll('.s-tema'),M=d.querySelectorAll('.s-cmedio'),A=[].slice.call(d.querySelectorAll('.s-notas .s-nota,.s-notas .ficha')),S=[].slice.call(d.querySelectorAll('.s-dia')),todos=d.querySelector('.s-todos'),q=new URLSearchParams(location.search),t=q.get('tema')||'',m=q.get('medio')||'',quieto=matchMedia('(prefers-reduced-motion: reduce)').matches,cuantas=d.querySelector('.s-cuantas');
t=[].some.call(T,function(b){return b.dataset.tema===t})?t:'';m=[].some.call(M,function(b){return b.dataset.medio===m})?m:'';
function ve(a){return(!t||a.dataset.tema===t)&&(!m||a.dataset.medio===m)}
function pinta(animar){var antes=new Map();if(animar&&!quieto)A.concat(S).forEach(function(e){if(!e.hidden)antes.set(e,e.getBoundingClientRect().top)});var n=0;
A.forEach(function(a){var si=ve(a);if(si)n++;if(si===!a.hidden)return;if(!si&&animar&&!quieto){a.hidden=true}else a.hidden=!si});
S.forEach(function(s){s.hidden=!s.querySelector('.s-nota:not([hidden]),.ficha:not([hidden])')});
T.forEach(function(b){var on=b.dataset.tema===t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});M.forEach(function(b){var on=b.dataset.medio===m;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
todos.classList.toggle('on',!t&&!m);todos.setAttribute('aria-pressed',!t&&!m);
var U=(cuantas.dataset.u||'noticia|noticias').split('|');cuantas.textContent=t||m?n+' '+(n===1?U[0]:U[1])+' con este filtro':'';
if(animar&&!quieto)A.concat(S).forEach(function(e){if(e.hidden)return;var y=antes.get(e);if(y===undefined){e.animate([{opacity:0,transform:'translateY(10px) scale(.98)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}else{var dy=y-e.getBoundingClientRect().top;if(Math.abs(dy)>1)e.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'})}});
if(!animar)return;var u=new URLSearchParams(location.search);t?u.set('tema',t):u.delete('tema');m?u.set('medio',m):u.delete('medio');history.replaceState(null,'',location.pathname+(u.toString()?'?'+u:''))}
function solo(x,y){T.forEach(function(b){var on=b.dataset.tema===x;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});M.forEach(function(b){var on=b.dataset.medio===y;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});todos.classList.remove('on');todos.setAttribute('aria-pressed',false);cuantas.textContent=''}
window.__chips=function(x,y,otro){if(otro)solo(x,y);else cambia(function(){t=x;m=y})};
function pasa(k,v){return window.__filtroToca&&window.__filtroToca(k,v)}
function cambia(fn){var fuera=A.filter(function(a){return !a.hidden});fn();var van=fuera.filter(function(a){return !ve(a)});if(!van.length||quieto)return pinta(true);van.forEach(function(a){a.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.96)'}],{duration:160,easing:'ease-in',fill:'forwards'})});setTimeout(function(){van.forEach(function(a){a.getAnimations().forEach(function(x){x.cancel()})});pinta(true)},150)}
T.forEach(function(b){b.onclick=function(){pasa('tema',b.dataset.tema)||cambia(function(){t=t===b.dataset.tema?'':b.dataset.tema})}});M.forEach(function(b){b.onclick=function(){pasa('medio',b.dataset.medio)||cambia(function(){m=m===b.dataset.medio?'':b.dataset.medio})}});todos.onclick=function(){pasa()||cambia(function(){t='';m=''})};
var aviso=d.querySelector('.s-aviso'),at;function avisa(x){aviso.textContent=x;aviso.hidden=false;clearTimeout(at);at=setTimeout(function(){aviso.hidden=true},2200)}
function copia(u){(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){avisa('Liga copiada');window.__pulso&&window.__pulso('c','mando')},function(){prompt('Copia la liga:',u)})}
function comparte(u,x){if(navigator.share)navigator.share({title:x,url:u}).then(function(){window.__pulso&&window.__pulso('c','mando')}).catch(function(){});else copia(u)}
d.addEventListener('click',function(e){var b=e.target.closest('.s-comp,.s-comp-autor,.s-copiar');if(!b)return;e.preventDefault();if(b.classList.contains('s-copiar'))copia(b.dataset.u);else comparte(b.dataset.u,b.dataset.t)});
pinta(false)})();`;

// ─────────────────────────────────────────────────────────────────────────────
// RLR · La ficha de cada noticia: /noticia/<titulo>-<id>. Lo que escribió la casa (titular, entrada y lo importante),
// quién la firmó y en qué medio, y el botón para leerla completa en su medio. Solo se indexa si ya tiene «lo importante»:
// así cada página que Google ve tiene texto propio, no solo un titular.
const slugDe = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").split("-").slice(0, 10).join("-").slice(0, 80).replace(/-+$/, "") || "noticia";
export const ligaNoticia = (a) => `/noticia/${slugDe(a.titulo || a.titulo_orig)}-${a.id}`;
// RLR · la hoja para imprimir (src/hojas.js): la tienen todas las noticias, papers y unicornios
export const nombreHoja = (t) => corto(String(t || "Noticias").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim(), 90).replace(/…$/, "").replace(/(\s+(de|del|la|las|los|el|en|y|a|con|por|para|un|una|su|que))+$/i, "").replace(/[\s,;:]+$/, "") + " - CapitalTorreon.pdf";
// RLR · favorito, copiar la liga y compartir: siempre a la mano, arriba y abajo de lo que se lee (los mueve /tres.js)
export const tresIconos = (tipo, id, u, t) => `<div class="tres" role="group" aria-label="Favorito, copiar y compartir" data-tipo="${tipo}" data-id="${esc(id)}" data-u="${esc(u)}" data-t="${esc(t)}"><button type="button" class="icono gusta" data-tres="fav" title="Guardar en favoritos" aria-label="Favorito" aria-pressed="false">${SVG_F.corazon}</button><button type="button" class="icono" data-tres="copiar" title="Copiar la liga" aria-label="Copiar la liga">${SVG_F.liga}</button><button type="button" class="icono" data-tres="compartir" title="Compartir" aria-label="Compartir">${SVG_F.compartir}</button></div>`;
// Al terminar de leer: mandarla por WhatsApp o copiar la liga (/invita.js cuenta las lecturas e invita al correo del sábado)
export const mandar = (u, t) => `<div class="s-mandar"><p>¿A quién le sirve esto?</p><a class="boton s-wa" href="https://wa.me/?text=${encodeURIComponent(`${t}\n${u}?ref=wa`)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.4-4.1A8 8 0 1 1 8.300 18.700z"/><path d="M9 9.200c0 3 2.800 5.800 5.800 5.800l1.200-1.500-2-1.200-1 .8a5 5 0 0 1-2.100-2.100l.8-1-1.200-2z"/></svg>Mandar por WhatsApp</a><button type="button" class="boton" data-liga="${esc(u)}">Copiar la liga</button></div><script src="/invita.js?v=1" defer></script>`;
export const TRES_JS = '<script src="/tres.js?v=1" defer></script>';
export const botonHoja = (tipo, id) => `<a class="boton s-hoja" href="/pdf/${tipo}/${esc(id)}.pdf" download rel="nofollow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"/><path d="M7.500 11l4.500 4.500 4.500-4.500"/><path d="M5 20h14"/></svg>Descargar PDF</a>`;
// Las ideas centrales (lo que va en negrita) y cómo se pintan en el HTML de la página
export const clavesDe = (imp) => { try { const o = JSON.parse(imp || "null"); return Array.isArray(o?.claves) ? o.claves.filter((c) => typeof c === "string" && c) : []; } catch { return []; } };
export function conNegritas(texto, claves) {
  texto = String(texto || ""); const t = [];
  for (const c of claves) { const i = texto.indexOf(c); if (i >= 0 && !t.some((x) => i < x[1] && i + c.length > x[0])) t.push([i, i + c.length]); }
  if (!t.length) return esc(texto);
  t.sort((a, b) => a[0] - b[0]);
  let out = "", k = 0;
  for (const [a, b] of t) { out += esc(texto.slice(k, a)) + "<strong>" + esc(texto.slice(a, b)) + "</strong>"; k = b; }
  return out + esc(texto.slice(k));
}
// El sitio oficial de las empresas de las que habla (src/marcas.js)
export const ligasDe = (imp) => { try { return (JSON.parse(imp || "null")?.ligas || []).filter((x) => x?.n && /^https:\/\//.test(x.u)).slice(0, 2); } catch { return []; } };
export const puntosDe = (imp) => { try { const o = JSON.parse(imp || "null"); return (Array.isArray(o) ? o : o?.puntos || []).map((x) => String(typeof x === "string" ? x : x?.texto || "").trim()).filter(Boolean).slice(0, 8); } catch { return []; } };

const diaWiki = (o) => { const [y, m, d] = String(o).slice(8, 18).split("-").map(Number); return `${y}_${"January February March April May June July August September October November December".split(" ")[m - 1]}_${d}`; };
// Las del mismo medio o tema: las dos más nuevas y las cuatro más cercanas a esta. Así cada una recibe ligas de las de su fecha, y no se las llevan todas las de hoy
async function cercanas(db, donde, x, a, y) {
  const v = y ? [x, y] : [x], q = (mas, orden, n) => `SELECT * FROM (SELECT ${COLUMNAS}, a.importante IS NOT NULL AND a.calidad >= 6 AS buena FROM articulos a WHERE ${donde} AND a.id <> ? AND a.titulo IS NOT NULL ${mas} ORDER BY a.publicado ${orden} LIMIT 24) ORDER BY buena DESC, publicado ${orden} LIMIT ${n}`;
  const [nuevas, despues, antes] = (await db.batch([db.prepare(q("", "DESC", 6)).bind(...v, a.id), db.prepare(q("AND a.publicado >= ?", "ASC", 4)).bind(...v, a.id, a.publicado), db.prepare(q("AND a.publicado < ?", "DESC", 6)).bind(...v, a.id, a.publicado)]).catch(() => [])).map((r) => r.results);
  if (!nuevas) return [];
  const van = new Map(); for (const g of [nuevas.slice(0, 2), despues.slice(0, 2), antes.slice(0, 2), antes, nuevas, despues]) for (const n of g) if (van.size < 6 && !van.has(n.id)) van.set(n.id, n);
  return [...van.values()].sort((m, n) => n.publicado - m.publicado);
}
export async function sitioNoticia(req, env, ctx, url, claro) {
  const m = url.pathname.match(/^\/noticia\/(?:[a-z0-9-]*-)?([0-9a-f]{18})\/?$/);
  if (!m) return null;
  const db = env.DB;
  const a = await db.prepare(`SELECT ${COLUMNAS}, a.importante, a.modificado, a.idioma, a.lista, a.foto_v, a.calidad, a.origen FROM articulos a WHERE a.id = ? AND a.titulo IS NOT NULL`).bind(m[1]).first();
  if (!a) return null;
  const ruta = ligaNoticia(a);
  // La liga corta que se comparte (/noticia/<id>?ref=CÓDIGO) llega aquí: conserva el código de quien invitó
  if (url.pathname !== ruta) return Response.redirect(url.origin + ruta + url.search, 301);
  const nombre = nombreMedio(a.fuente, a.dominio), t = a.titulo || a.titulo_orig, cuando = a.escrito || a.publicado, tema = TEMAS_NOMBRE[a.tema] ? a.tema : "";
  const [reps, delMedio, delTema, ctas, inv, otros, unis, est, hist, entra, libre, rel, suDia, cortas] = await Promise.all([
    db.prepare("SELECT r.id, r.nombre, r.foto IS NOT NULL AS foto, r.total FROM notas_reportero n JOIN reporteros r ON r.id = n.reportero WHERE n.art = ? ORDER BY n.orden").bind(a.id).all().then((x) => x.results).catch(() => []),
    cercanas(db, "a.dominio = ?", a.dominio, a),
    tema ? cercanas(db, "a.dominio <> ? AND a.tema = ?", a.dominio, a, tema) : [],
    cuentasDeTemas(env),
    db.prepare("SELECT f.id, f.nombre FROM fondo_noticias n CROSS JOIN fondos f ON f.id = n.fondo WHERE n.art = ? ORDER BY f.unicornios DESC LIMIT 12").bind(a.id).all().then((x) => x.results).catch(() => []),
    otrosMedios(db, a), unicorniosDe(db, a.id),   // RLR · la misma historia en otros medios y los unicornios de los que habla
    cruces().then((C) => C.estudioDeNota(db, a.id)),   // el estudio del que habla y las universidades que nombra
    historiaDe(db, a.id),   // la historia completa a la que pertenece
    seIndexa(db, a.id),   // si sale en los buscadores: la misma regla que el sitemap (src/indexa.js)
    a.imagen ? null : db.prepare("SELECT f, de FROM fotos_libres WHERE art = ?").bind(a.id).first().catch(() => null),   // una foto de archivo, de Wikimedia Commons
    vecinas().then((V) => V.vecinasDe(db, a.id)).catch(() => []), vecinas().then((V) => V.ligaDia(db, a)).catch(() => null),
    /"ligas":/.test(a.importante || "") ? null : db.prepare("SELECT ligas FROM marcas_cortas WHERE art = ?").bind(a.id).first().catch(() => null),   // las que hablan de lo mismo y las de su día
  ]);
  const puntos = puntosDe(a.importante), claves = clavesDe(a.importante), ligas = cortas ? ligasDe(`{"ligas":${cortas.ligas}}`) : ligasDe(a.importante), entrada = a.resumen || a.desc_orig || "";
  // RLR · cada empresa de sus botones tiene su página con todo lo que se ha publicado de ella (src/empresas.js)
  const E = ligas.length ? await import("./empresas.js").catch(() => null) : null, emp = E ? await E.paginasDe(db, ligas) : new Map(), deEmp = (x) => emp.get(E.claveEmpresa(E.slugEmpresa(x.n)));
  // RLR · sus temas finos (los que ya tienen página que vale la pena): cada noticia liga a sus temas y cada tema a sus noticias
  const finos = temasDeTexto(t, entrada).filter((k) => conPagina(ctas.get(k))).slice(0, 8);
  const firmas = reps.map((r) => `<a class="s-de s-firma" href="/reporteros/${esc(r.id)}">${avatar(r.id, r.nombre, r.foto)}Por ${esc(r.nombre)}</a>`).join("");
  const foto = /^prensa:/.test(a.origen || "") ? `${BASE}/foto/${a.id}?m=1` : a.imagen ? BASE + "/foto/" + a.id : null;   // las de la sala de prensa tienen su copia guardada
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/">Noticias</a><i>›</i>${tema ? `<a href="/temas/${tema}">${esc(TEMAS_NOMBRE[tema])}</a><i>›</i>` : ""}<a href="/medios/${esc(a.dominio)}">${esc(nombre)}</a></nav>
  <article class="s-ficha" data-lee="noticia:${esc(a.id)}">
    <p class="s-meta">${icono(a.dominio, nombre)}<b>${esc(nombre)}</b><i>·</i><time datetime="${new Date(cuando).toISOString()}">${esc(fecha(cuando))}</time>${tema ? `<i>·</i><a href="/temas/${tema}">${esc(TEMAS_NOMBRE[tema])}</a>` : ""}</p>
    <h1>${esc(t)}</h1>
    ${firmas ? `<p class="s-pies">${firmas}</p>` : ""}
    <div class="s-arriba">${avisameVarios([...finos.map((k) => ({ tipo: "fino", clave: k, nombre: TEMAS_FINOS[k][0] })), ...(tema ? [{ tipo: "tema", clave: tema, nombre: TEMAS_NOMBRE[tema] }] : []), { tipo: "medio", clave: a.dominio, nombre }, ...reps.map((r) => ({ tipo: "reportero", clave: r.id, nombre: r.nombre }))])}${tresIconos("noticia", a.id, BASE + ruta, t)}</div>
    ${foto ? `<figure class="s-foto-grande"><img src="${foto.slice(BASE.length)}" alt="${esc(t)}" decoding="async" fetchpriority="high"${centro(a.foto_c)} onerror="this.parentNode.remove()"></figure>` : libre ? `<figure class="s-foto-grande de-archivo"><img src="/foto/m/${esc(a.id)}~0.jpg" alt="${esc(libre.de)}" decoding="async" fetchpriority="high" onerror="this.parentNode.remove()"><figcaption>Foto de archivo: ${esc(libre.de)}. <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(libre.f)}" target="_blank" rel="noopener">Autor y licencia en Wikimedia Commons</a></figcaption></figure>` : ""}
    ${entrada ? `<p class="s-entrada">${conNegritas(entrada, claves)}</p>` : ""}
    ${puntos.length ? `<section class="s-importante" aria-labelledby="s-imp"><h2 id="s-imp">Lo importante</h2><ul>${puntos.map((x) => `<li>${conNegritas(x, claves)}</li>`).join("")}</ul></section>` : ""}
    ${bloqueHistoria(hist)}
    <div class="s-irs">${ligas.map((x) => `<div class="fila-marca"><a class="boton dos-r" href="${esc(x.u)}" target="_blank" rel="noopener"><span><b>Ir a ${esc(x.n)}</b><small>${esc(x.u.replace(/^https:\/\/(www\.)?/, ""))}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg></a><button type="button" class="boton lapiz" data-corrige="${esc(a.id)}" data-u="${esc(x.u)}" data-n="${esc(x.n)}" title="Corregir esta liga" aria-label="Corregir la liga de ${esc(x.n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button></div>${deEmp(x) ? `<a class="s-de e-mas" href="${esc(deEmp(x).u)}">Las ${cifra(deEmp(x).notas)} noticias de ${esc(x.n)}</a>` : ""}`).join("")}
    <a class="boton principal dos-r" href="${esc(a.url)}" target="_blank" rel="noopener"><span><small>Leer la nota completa en</small><b>${esc(nombre)}</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg></a></div>
    <div class="s-fila-hoja">${tresIconos("noticia", a.id, BASE + ruta, t)}${botonHoja("noticia", a.id)}<button type="button" class="boton s-insertar" data-u="${BASE}/insertar/noticia/${esc(a.id)}" data-t="${esc(t)}">Insertar en tu sitio</button></div>
    ${finos.length ? `<nav class="s-chips s-finos" aria-label="Temas de esta noticia">${finos.map((k) => `<a class="s-chip" href="/temas/${k}">${esc(TEMAS_FINOS[k][0])}</a>`).join("")}</nav>` : ""}
    ${chipsUni(unis)}${est.chips}
    ${inv.length ? `<nav class="s-chips s-finos" aria-label="Quién invierte en esta noticia">${inv.map((f) => `<a class="s-chip" href="/capital/${esc(f.id)}">${esc(f.nombre)} <small>sus unicornios y noticias</small></a>`).join("")}</nav>` : ""}
    <p class="s-cuenta">${/^archivo:/.test(a.origen || "") ? `Ocurrió el ${esc(fecha(a.publicado).replace(/, \d.*$/, ""))}. Está en el <a href="https://en.wikipedia.org/wiki/Portal:Current_events/${esc(diaWiki(a.origen))}" target="_blank" rel="noopener">registro diario de Wikipedia</a> (CC BY-SA 4.0), que liga a ${esc(nombre)}. El título y el resumen en español son nuestros. La liga puede ser tan vieja como la noticia.` : `${a.titulo_orig && a.titulo_orig !== t ? `Título original: «${esc(a.titulo_orig)}». ` : ""}Publicada por ${esc(nombre)} el ${esc(fecha(cuando))}${reps.length ? " · firmada por " + reps.map((r) => esc(r.nombre)).join(", ") : ""}. Llegó a Noticias el ${esc(fecha(a.creado))}.`}</p>
    ${mandar(BASE + ruta, t)}
  </article>${TRES_JS}${ligas.length ? '<script src="/corrige.js?v=2" defer></script>' : ""}
  ${SIGUE_CON}
  ${est.bloque}${bloqueOtros(otros, a.id)}${rel.length >= 3 ? (await vecinas()).bloqueVecinas(rel) : ""}
  ${delMedio.length ? `<section class="s-bloque" aria-labelledby="s-dm"><h2 class="s-h2" id="s-dm">Más de ${esc(nombre)}</h2>${caja("medio", a.dominio, delMedio.length, `<div class="s-lista">${delMedio.map((x) => noticia(x, false)).join("")}</div><a class="boton s-mas" href="/medios/${esc(a.dominio)}">Todas las de ${esc(nombre)}</a>`)}</section>` : ""}
  ${suDia ? `<p class="s-cuenta s-su-dia"><a href="${suDia.u}">${esc(suDia.tx)}</a></p>` : ""}
  ${rel.length < 3 && delTema.length ? `<section class="s-bloque" aria-labelledby="s-dt"><h2 class="s-h2" id="s-dt">Más de ${esc(TEMAS_NOMBRE[tema])}</h2>${caja("tema", tema, delTema.length, `<div class="s-lista">${delTema.map((x) => noticia(x, true)).join("")}</div><a class="boton s-mas" href="/temas/${tema}">Todo ${esc(TEMAS_NOMBRE[tema])}</a>`, { p: "t" })}</section>` : ""}`;
  const original = { "@type": "NewsArticle", url: a.url, headline: corto(a.titulo_orig || t, 110), datePublished: new Date(cuando).toISOString(),
    publisher: { "@type": "NewsMediaOrganization", name: nombre, url: "https://" + a.dominio },
    ...(reps.length ? { author: reps.map((r) => ({ "@type": "Person", name: r.nombre, url: BASE + "/reporteros/" + r.id })) } : {}) };
  const ld = { "@context": "https://schema.org", "@type": "NewsArticle", "@id": BASE + ruta, mainEntityOfPage: BASE + ruta, url: BASE + ruta,
    headline: corto(t, 110), description: corto(entrada, 300), inLanguage: "es-MX", image: [`${BASE}/og/n/${a.id}.jpg?v=${a.foto_v ?? "m"}`],
    datePublished: new Date(cuando).toISOString(), dateModified: new Date(Math.max(Math.abs(a.lista || 0), a.modificado || cuando)).toISOString(),   // cuenta cuando escribimos lo importante
    ...(tema ? { articleSection: TEMAS_NOMBRE[tema] } : {}), ...(hist ? { isPartOf: { "@type": "NewsArticle", "@id": BASE + "/historia/" + hist.slug, name: hist.titulo } } : {}), author: { "@id": BASE + "/#casa" }, publisher: { "@id": BASE + "/#casa" },
    isBasedOn: original, ...(ligas.length || unis.length || inv.length || est.lugares.length ? { mentions: [...ligas.filter((x) => !unis.some((u) => u.empresa === x.n)).map((x) => [x.n, x.u]), ...unis.map((u) => [u.empresa, "/unicornios/" + u.id]), ...inv.map((f) => [f.nombre, "/capital/" + f.id]), ...est.lugares.map((l) => [l.nombre, l.liga])].map(([name, u]) => ({ "@type": "Organization", name, url: /^https:/.test(u) ? u : BASE + u })) } : {}), ...(est.papers.length ? { citation: est.papers.map((p) => ({ "@type": "ScholarlyArticle", name: p.titulo || p.titulo_orig, url: BASE + "/papers/" + p.id })) } : {}), ...(puntos.length ? { abstract: puntos.join(" ") } : {}) };
  const cabeza = `<link rel="alternate" type="application/json+oembed" href="${BASE}/oembed?url=${encodeURIComponent(BASE + ruta)}&amp;format=json" title="${esc(t)}">
<meta property="article:published_time" content="${new Date(cuando).toISOString()}">${a.modificado ? `\n<meta property="article:modified_time" content="${new Date(a.modificado).toISOString()}">` : ""}${tema ? `\n<meta property="article:section" content="${esc(TEMAS_NOMBRE[tema])}">` : ""}${reps.map((r) => `\n<meta property="article:author" content="${BASE}/reporteros/${esc(r.id)}">`).join("")}`;
  return new Response(pagina({ titulo: corto(t, 70) + " · " + nombre, descripcion: entrada || puntos[0] || t, canonica: BASE + ruta, robots: puntos.length && entra ? INDEXAR : NO_INDEXAR, tipo: "article", imagen: `${BASE}/og/n/${a.id}.jpg?v=${a.foto_v ?? "m"}`, imagenAlt: t, cabeza,
    migas: tema ? [[TEMAS_NOMBRE[tema], BASE + "/temas/" + tema], [corto(t, 60), BASE + ruta]] : [[nombre, BASE + "/medios/" + a.dominio], [corto(t, 60), BASE + ruta]], claro, cuerpo, ld }), { headers: cabeceras() });
}

// RLR · /temas y /temas/<tema>: lo de cada tema, de todos los medios, de lo más nuevo a lo más viejo
export async function directorioTemas(req, env, url, claro) {
  const db = env.DB;
  const [r, et, tot] = await Promise.all([
    db.prepare("SELECT tema, COUNT(*) AS n, MAX(publicado) AS ultima FROM articulos WHERE titulo IS NOT NULL AND tema IS NOT NULL GROUP BY tema").all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT etiqueta, COUNT(*) AS n FROM etiquetas WHERE orden = 0 GROUP BY etiqueta ORDER BY n DESC").all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT COUNT(*) AS n, SUM(etiquetas IS NOT NULL AND etiquetas <> '') AS con FROM articulos WHERE titulo IS NOT NULL").first().catch(() => null),
  ]);
  const de = Object.fromEntries(r.map((x) => [x.tema, x]));
  const lista = Object.entries(TEMAS).map(([k, v]) => `<li><a href="/temas/${k}"><span class="s-mtx"><b>${esc(v)}</b><small>${de[k]?.ultima ? esc(hace(de[k].ultima)) : "sin noticias aún"}</small></span><span class="s-mnum"><b>${cifra(de[k]?.n)}</b><small>noticias</small></span></a></li>`).join("");
  // RLR · de qué se escribe: todas las etiquetas finas, de la que más notas tiene a la que menos (de izquierda a derecha)
  const conEt = et.filter((x) => ETIQUETAS[x.etiqueta]), suma = conEt.reduce((a, x) => a + x.n, 0), max = conEt[0]?.n || 1;
  const pct = (n) => (100 * n / (suma || 1)).toLocaleString("es-MX", { maximumFractionDigits: n / (suma || 1) < 0.01 ? 1 : 0 }) + " %";
  const barras = conEt.map((x, i) => { const [nombre, tema] = ETIQUETAS[x.etiqueta]; return `<a class="s-barra${tema === "educacion" ? " edu" : ""}" href="/temas/${tema}?etiqueta=${x.etiqueta}" style="--h:${Math.max(1.5, 100 * x.n / max).toFixed(1)}" title="${esc(nombre)}: ${cifra(x.n)} noticias (${pct(x.n)})"><span class="s-barra-n">${cifra(x.n)}<small>${pct(x.n)}</small></span><span class="s-barra-b"></span><span class="s-barra-l"><i>${i + 1}</i>${esc(nombre)}</span></a>`; }).join("");
  const grafica = conEt.length ? `<section class="s-bloque s-grafica" aria-labelledby="s-g">
    <h2 class="s-h2" id="s-g">De qué se escribe</h2>
    <p class="s-cuenta">Cada noticia lleva una etiqueta principal de ${cifra(Object.keys(ETIQUETAS).length)} posibles. Van de la que más notas tiene a la que menos; las de educación, en naranja. ${tot?.con < tot?.n ? `Llevamos ${cifra(tot.con)} de ${cifra(tot.n)} noticias etiquetadas.` : `Son las ${cifra(tot?.n)} noticias.`} Toca una barra para ver sus noticias.</p>
    <div class="s-barras" role="list">${barras}</div>
    <table class="s-tabla"><caption>Noticias por etiqueta principal</caption><thead><tr><th>#</th><th>Etiqueta</th><th>Tema</th><th>Noticias</th><th>Parte</th></tr></thead><tbody>${conEt.map((x, i) => `<tr${ETIQUETAS[x.etiqueta][1] === "educacion" ? ' class="edu"' : ""}><td>${i + 1}</td><td><a href="/temas/${ETIQUETAS[x.etiqueta][1]}?etiqueta=${x.etiqueta}">${esc(ETIQUETAS[x.etiqueta][0])}</a></td><td>${esc(TEMAS_NOMBRE[ETIQUETAS[x.etiqueta][1]])}</td><td>${cifra(x.n)}</td><td>${pct(x.n)}</td></tr>`).join("")}</tbody></table>
  </section>` : "";
  // RLR · los temas finos con página, agrupados por su tema grande
  const ctas = await cuentasDeTemas(env);
  const finos = Object.keys(TEMAS).map((k) => [k, Object.entries(TEMAS_FINOS).filter(([s, v]) => v[1] === k && conPagina(ctas.get(s))).sort((x, y) => ctas.get(y[0]).n - ctas.get(x[0]).n)]).filter(([, l]) => l.length);
  const nFinos = finos.reduce((s, [, l]) => s + l.length, 0);
  const bloqueFinos = nFinos ? `<section class="s-bloque" aria-labelledby="s-tf"><h2 class="s-h2" id="s-tf">${cifra(nFinos)} temas para seguir de cerca</h2><p class="s-cuenta">Empresas, tecnologías, lugares y personas. Cada página se llena sola con lo que va llegando.</p>
    ${finos.map(([k, l]) => `<div class="s-fino-grupo"><h3><a href="/temas/${k}">${esc(TEMAS[k])}</a></h3><nav class="s-chips s-finos">${l.map(([s, v]) => `<a class="s-chip" href="/temas/${s}">${esc(v[0])} <small>${cifra(ctas.get(s).n)}</small></a>`).join("")}</nav></div>`).join("")}</section>` : "";
  const cuerpo = `<section class="s-hero"><h1>Temas</h1><p>Las noticias de todos los medios, ordenadas por tema. Cada una te lleva a su medio.</p></section>
  ${bloqueFinos}
  ${grafica}
  <section class="s-bloque" aria-label="Todos los temas"><h2 class="s-h2">Los temas</h2><ul class="s-medios">${lista}</ul></section>`;
  return new Response(pagina({ titulo: "Temas · de qué se escribe · Noticias CapitalTorreon", descripcion: "De qué se escribe en el día a día: las noticias de todos los medios por tema y por etiqueta, de la que más notas tiene a la que menos.", canonica: BASE + "/temas", migas: [["Temas", BASE + "/temas"]], claro, cuerpo }), { headers: cabeceras() });
}

export async function sitioTema(req, env, ctx, url, claro) {
  const tema = decodeURIComponent(url.pathname.slice(7)).toLowerCase().replace(/\/+$/, "");
  if (TEMAS_FINOS[tema]) return sitioTemaFino(req, env, url, claro, tema);
  if (!TEMAS_NOMBRE[tema]) return null;
  const db = env.DB, antes = Number(url.searchParams.get("antes")) || 0, nombre = TEMAS_NOMBRE[tema];
  // Con ?etiqueta= salen las de esa etiqueta (de cualquier tema: una nota de IA en colegios cuenta en educación también)
  const etq = ETIQUETAS[url.searchParams.get("etiqueta")] ? url.searchParams.get("etiqueta") : "";
  const deEtiqueta = Object.entries(ETIQUETAS).filter(([, [, t]]) => t === tema).map(([k]) => k);
  const [r, tot, cuentas] = await Promise.all([
    etq ? db.prepare(`SELECT ${COLUMNAS} FROM etiquetas e JOIN articulos a ON a.id = e.art WHERE e.etiqueta = ? AND a.titulo IS NOT NULL ${antes ? "AND a.publicado < ?" : ""} ORDER BY a.publicado DESC LIMIT ${POR_PAGINA + 1}`).bind(...(antes ? [etq, antes] : [etq])).all().catch(() => ({ results: [] }))
      : db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.tema = ? AND a.titulo IS NOT NULL ${antes ? "AND a.publicado < ?" : ""} ORDER BY a.publicado DESC LIMIT ${POR_PAGINA + 1}`).bind(...(antes ? [tema, antes] : [tema])).all().catch(() => ({ results: [] })),
    etq ? db.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT a.dominio) AS medios FROM etiquetas e JOIN articulos a ON a.id = e.art WHERE e.etiqueta = ? AND a.titulo IS NOT NULL").bind(etq).first().catch(() => null)
      : db.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT dominio) AS medios FROM articulos WHERE tema = ? AND titulo IS NOT NULL").bind(tema).first().catch(() => null),
    deEtiqueta.length ? db.prepare(`SELECT etiqueta, COUNT(*) AS n FROM etiquetas WHERE etiqueta IN (${deEtiqueta.map(() => "?").join(",")}) GROUP BY etiqueta ORDER BY n DESC`).bind(...deEtiqueta).all().then((x) => x.results).catch(() => []) : [],
  ]);
  const filas = r.results.slice(0, POR_PAGINA), mas = r.results.length > POR_PAGINA;
  const chips = Object.entries(TEMAS).map(([k, v]) => `<a class="s-chip${k === tema ? " on" : ""}" href="/temas/${k}">${esc(v)}</a>`).join("");
  const etChips = cuentas.length ? `<nav class="s-chips s-chips-et" aria-label="Etiquetas de ${esc(nombre)}"><a class="s-chip${etq ? "" : " on"}" href="/temas/${tema}">Todo ${esc(nombre.toLowerCase())}</a>${cuentas.map((x) => `<a class="s-chip${x.etiqueta === etq ? " on" : ""}" href="/temas/${tema}?etiqueta=${x.etiqueta}">${esc(ETIQUETAS[x.etiqueta][0])} <small>${cifra(x.n)}</small></a>`).join("")}</nav>` : "";
  const titulo = etq ? ETIQUETAS[etq][0] : nombre;
  // RLR · sus temas finos con página, del que más se escribió esta semana al que menos
  const ctas = await cuentasDeTemas(env);
  const finos = Object.entries(TEMAS_FINOS).filter(([k, v]) => v[1] === tema && conPagina(ctas.get(k))).sort((x, y) => (ctas.get(y[0]).semana - ctas.get(x[0]).semana) || (ctas.get(y[0]).n - ctas.get(x[0]).n));
  const finChips = finos.length ? `<nav class="s-chips s-finos" aria-label="Temas de ${esc(nombre)}">${finos.map(([k, v]) => `<a class="s-chip" href="/temas/${k}">${esc(v[0])} <small>${cifra(ctas.get(k).n)}</small></a>`).join("")}</nav>` : "";
  const [cruce, empresas, hist] = antes || etq ? [{ arriba: "", abajo: "" }, "", ""] : await Promise.all([cruceTema(env, tema), cruces().then((C) => C.empresasDeTema(db, tema)), historiasDeTema(db, tema)]);   // RLR · lo mismo en Papers y en Unicornios
  const cuerpo = `<section class="s-hero"><h1>${esc(titulo)}</h1>${avisame("tema", tema, nombre)}<p>${cifra(tot?.n)} noticias de ${esc(titulo.toLowerCase())} de ${cifra(tot?.medios)} medios, de la más nueva a la más vieja. Cada una te lleva a su medio.</p></section>${cruce.arriba}
  <nav class="s-chips" aria-label="Temas">${chips}</nav>${etChips}${finChips}${hist}
  <section class="s-bloque" aria-label="Noticias de ${esc(nombre)}">
    ${caja(etq ? "etiqueta" : "tema", etq || tema, tot?.n || filas.length, `<div class="s-lista">${filas.map((a) => noticia(a, true)).join("")}</div>
    ${mas ? `<a class="boton s-mas" href="/temas/${tema}?${etq ? "etiqueta=" + etq + "&" : ""}antes=${filas[filas.length - 1].publicado}">Ver más antiguas</a>` : ""}`)}
  </section>${empresas}${cruce.abajo}`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: nombre + " · Noticias", url: BASE + "/temas/" + tema, inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" },
    mainEntity: { "@type": "ItemList", itemListElement: filas.slice(0, 20).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: a.imp ? BASE + ligaNoticia(a) : a.url, name: corto(a.titulo || a.titulo_orig, 110) })) } };
  return new Response(pagina({ titulo: `${nombre}: noticias de hoy de todos los medios · Noticias CapitalTorreon`, descripcion: `Las noticias de ${nombre.toLowerCase()} de ${cifra(tot?.medios)} medios en un solo lugar, de la más nueva a la más vieja y con su fecha. Toca una y vas directo a su medio.`, canonica: BASE + "/temas/" + tema, robots: antes || etq ? NO_INDEXAR : INDEXAR, migas: [["Temas", BASE + "/temas"], [nombre, BASE + "/temas/" + tema]], claro, cuerpo, ld }), { headers: cabeceras() });
}

// RLR · /temas/<tema-fino>: una página viva por tema fino (robots humanoides, Banxico, Torreón y La Laguna…). Se arma al
// momento con el buscador de texto: lo que llega hoy aparece hoy. Arriba lo más importante de dos semanas, abajo todo,
// de lo más nuevo a lo más viejo. Entra a Google solo cuando tiene suficientes noticias con página propia.
async function sitioTemaFino(req, env, url, claro, slug) {
  const db = env.DB, [nombre, padre, , desc] = TEMAS_FINOS[slug], q = consultaTema(slug);
  const antes = Number(url.searchParams.get("antes")) || 0;
  const [r, top, ctas, medios] = await Promise.all([
    db.prepare(`SELECT ${COLUMNAS} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.calidad >= 4 ${antes ? "AND a.publicado < ?" : ""} ORDER BY a.publicado DESC LIMIT ${POR_PAGINA + 1}`).bind(q, ...(antes ? [antes] : [])).all().then((x) => x.results).catch((e) => { console.warn("tema fino", slug, e?.message); return []; }),
    antes ? [] : db.prepare(`SELECT ${COLUMNAS} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.importante IS NOT NULL AND a.calidad >= 6 AND a.publicado > ? ORDER BY a.calidad DESC, a.publicado DESC LIMIT 6`).bind(q, Date.now() - 14 * 864e5).all().then((x) => x.results).catch(() => []),
    cuentasDeTemas(env),
    antes ? null : db.prepare("SELECT COUNT(DISTINCT a.dominio) AS m FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.calidad >= 4").bind(q).first().catch(() => null),
  ]);
  if (!r.length && !antes) return null;
  const c = ctas.get(slug), arriba = new Set(top.map((a) => a.id));
  const filas = r.slice(0, POR_PAGINA).filter((a) => !arriba.has(a.id)), mas = r.length > POR_PAGINA, ultima = r[Math.min(r.length, POR_PAGINA) - 1];
  const hermanos = Object.entries(TEMAS_FINOS).filter(([k, v]) => k !== slug && v[1] === padre && conPagina(ctas.get(k))).sort((x, y) => ctas.get(y[0]).semana - ctas.get(x[0]).semana).slice(0, 18);
  const total = c?.n || r.length, [cruce, empresas, hist] = antes ? [{ arriba: "", abajo: "" }, "", ""] : await Promise.all([cruceTema(env, slug), cruces().then((C) => C.empresasDeTema(db, slug)), historiasDeBusqueda(db, q)]);
  const cuerpo = `<section class="s-hero s-hero-fino">
    <h1>${esc(nombre)}</h1>
    <p>${esc(desc)}</p>
    <p class="s-cuenta">${cifra(total)} noticias${medios?.m ? ` de ${cifra(medios.m)} medios` : ""}${r[0] ? ` · la más reciente ${esc(hace(r[0].publicado))}` : ""}. Se actualiza sola en cuanto llega algo nuevo; cada noticia te lleva a su medio.</p>
    ${avisame("fino", slug, nombre)}
  </section>${cruce.arriba}${hist}
  ${caja("fino", slug, total, `${top.length ? `<section class="s-bloque" aria-labelledby="s-tf-top"><h2 class="s-h2" id="s-tf-top">Lo más importante de las últimas dos semanas</h2><div class="s-lista">${top.map((a) => noticia(a, true)).join("")}</div></section>` : ""}
  <section class="s-bloque" aria-labelledby="s-tf-rec"><h2 class="s-h2" id="s-tf-rec">${antes ? "Más antiguas" : "Lo más reciente"}</h2>
    <div class="s-lista">${filas.map((a) => noticia(a, true)).join("")}</div>
    ${mas && ultima ? `<a class="boton s-mas" href="/temas/${slug}?antes=${ultima.publicado}">Ver más antiguas</a>` : ""}
  </section>`)}
  ${empresas}${cruce.abajo}
  <nav class="s-chips s-finos" aria-label="Temas parecidos"><a class="s-chip on" href="/temas/${padre}">Todo ${esc(TEMAS_NOMBRE[padre].toLowerCase())}</a>${hermanos.map(([k, v]) => `<a class="s-chip" href="/temas/${k}">${esc(v[0])}</a>`).join("")}</nav>`;
  const lista = [...top, ...filas].slice(0, 20);
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: nombre + " · Noticias", description: desc, url: BASE + "/temas/" + slug, inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" }, about: { "@type": "Thing", name: nombre },
    ...(r[0] ? { dateModified: new Date(r[0].creado || r[0].publicado).toISOString() } : {}),
    mainEntity: { "@type": "ItemList", itemListElement: lista.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: a.imp ? BASE + ligaNoticia(a) : a.url, name: corto(a.titulo || a.titulo_orig, 110) })) } };
  const indexar = !antes && (c ? conPagina(c) : r.filter((a) => a.imp).length >= MINIMO_INDEXAR);
  return new Response(pagina({ titulo: `${nombre}: últimas noticias en español · Noticias CapitalTorreon`, descripcion: desc, canonica: BASE + "/temas/" + slug, robots: indexar ? INDEXAR : NO_INDEXAR,
    migas: [[TEMAS_NOMBRE[padre], BASE + "/temas/" + padre], [nombre, BASE + "/temas/" + slug]], claro, cuerpo, ld }), { headers: cabeceras() });
}

// RLR · /notificaciones: todo lo que sigue cada quien (lo arma /avisame.js con su equipo o su cuenta)
export function sitioNotificaciones(claro) {
  const cuerpo = `<section class="s-hero"><h1>Notificaciones</h1><p>Todo lo que sigues, en un solo lugar. Cada cosa con su propio ritmo: al instante, una vez al día, a la semana o al mes. Apágala, cámbiale el ritmo o quítala cuando quieras.</p></section>
  <div id="notificaciones" class="nt" aria-live="polite"><p class="s-cuenta">Cargando lo que sigues…</p></div>`;
  return new Response(pagina({ titulo: "Notificaciones · Noticias CapitalTorreon", descripcion: "Todo lo que sigues y cada cuándo quieres enterarte.", canonica: BASE + "/notificaciones", robots: "noindex,nofollow", migas: [["Notificaciones", BASE + "/notificaciones"]], claro, cuerpo }), { headers: { ...cabeceras(), "cache-control": "no-store" } });
}

// RLR · /ads: cómo nos vemos hacia afuera. Doce anuncios con texto, cada uno en los tres tamaños de Google Ads
// (horizontal 1.91:1, cuadrado 1:1 y vertical 4:5), con sus textos listos. No es pauta pagada: es la vitrina.
// [archivo, título, descripción, título corto (≤30 para Google)]
const ADS = [
  ["01-en-orden", "Las noticias, por fin en orden.", "Lo importante primero. Cada nota con su medio y su liga, sin ruido alrededor.", "Noticias, por fin en orden"],
  ["02-sin-futbol", "¿No quieres fútbol? No te sale fútbol.", "Dile qué te interesa y qué nunca quieres ver. Tu portada se arma con eso.", "¿Sin fútbol? Tú decides"],
  ["03-tres-mil-medios", "Más de 3,000 medios. Una sola página.", "De México y del mundo, en español. Cada nota te lleva a su medio original.", "3,000 medios en una página"],
  ["04-un-cafe", "Tu mañana, en lo que dura un café.", "Lo que sí importa del día, ordenado y en una sola pantalla.", "Tu mañana en un café"],
  ["05-ciencia", "La ciencia de hoy, explicada en español.", "Papers de las grandes revistas, en palabras claras y siempre con su fuente.", "Ciencia de hoy, en español"],
  ["06-avisos", "Te avisamos solo de lo que sigues.", "Un tema, un medio o un periodista. Al instante o una vez al día.", "Solo avisos de lo que sigues"],
  ["07-sin-anzuelos", "Títulos claros. Cero anzuelos.", "Desde el título sabes qué pasó. Sin trucos para que le piques.", "Títulos claros, sin anzuelos"],
  ["08-periodistas", "Sigue a tus periodistas, no solo a sus medios.", "Cada reportero con su página: todo lo que publica, en un solo lugar.", "Sigue a tus periodistas"],
  ["09-ciencia-mexico", "La ciencia que se hace en México.", "Los papers de universidades e institutos mexicanos, explicados para todos.", "La ciencia hecha en México"],
  ["10-en-tu-celular", "En tu celular, como una app.", "Se instala desde el navegador. Sin tienda de apps y sin anuncios.", "En tu celular, como app"],
  ["11-tu-sitio", "Las noticias de tu tema, en tu propia página.", "Un recuadro para pegar, un webhook o RSS. Gratis: solo deja la liga.", "Noticias en tu propia página"],
  ["12-buscar", "Busca un tema. Lo tienes al instante.", "Una persona, un lugar o una empresa: todas sus notas, juntas.", "Busca un tema al instante"],
];
const TAMANOS = [["", "Vertical", "1080 × 1350", "4:5"], ["-cuadrado", "Cuadrado", "1200 × 1200", "1:1"], ["-horizontal", "Horizontal", "1200 × 628", "1.91:1"]];
const ADS_CSS = `<style>
.ad-rej{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin:6px 0 34px}
.ad{display:flex;flex-direction:column;gap:10px;margin:0}
.ad a.ad-img{display:block;border-radius:14px;overflow:hidden;border:1px solid var(--borde);background:var(--carta);aspect-ratio:4/5}
.ad img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .35s ease}
.ad a.ad-img:hover img{transform:scale(1.025)}
.ad figcaption{display:flex;flex-direction:column;gap:4px}
.ad b{font:700 16px/1.25 var(--titulos)}
.ad span{color:var(--su);font-size:14px;line-height:1.4}
.ad-bajar{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.ad-bajar em{font-style:normal;font-size:12.5px;color:var(--te);margin-right:2px}
.ad-bajar a{font-size:12.5px;font-weight:600;color:var(--tx);text-decoration:none;border:1px solid var(--borde);border-radius:999px;padding:5px 10px}
.ad-bajar a:hover{border-color:var(--ac);color:var(--ac)}
.ad-bajar a small{color:var(--te);font-weight:500;margin-left:4px}
.ad-nota{color:var(--te);font-size:14px;margin:-6px 0 16px}
.ad-todo{display:inline-flex;margin:0 0 22px}
.ad-tabla{width:100%;border-collapse:collapse;font-size:14px;margin:4px 0 30px}
.ad-tabla th,.ad-tabla td{text-align:left;vertical-align:top;padding:9px 10px;border-bottom:1px solid var(--borde)}
.ad-tabla th{color:var(--te);font-weight:600;font-size:12.5px}
.ad-tabla td small{color:var(--te);margin-left:6px;font-variant-numeric:tabular-nums}
@media (max-width:900px){.ad-rej{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.ad-rej{grid-template-columns:1fr}.ad-tabla{font-size:13px}.ad-tabla th:nth-child(1),.ad-tabla td:nth-child(1){display:none}}
</style>`;
export function sitioAds(claro) {
  const tarjeta = ([n, t, b]) => `<figure class="ad"><a class="ad-img" href="/ads/${n}.jpg" target="_blank" rel="noopener"><img src="/ads/${n}.jpg" alt="${esc(t)}" width="1080" height="1350" loading="lazy" decoding="async"></a><figcaption><b>${esc(t)}</b><span>${esc(b)}</span></figcaption><div class="ad-bajar"><em>Descargar</em>${TAMANOS.map(([s, nom, px, r]) => `<a href="/ads/${n}${s}.jpg" download="Noticias CapitalTorreon · ${esc(t)} · ${px.replace(" × ", "x")}.jpg" title="Descargar ${nom.toLowerCase()} ${r} (${px})">${r}</a>`).join("")}</div></figure>`;
  const c = (x) => `${esc(x)}<small>${[...x].length}</small>`;
  const tabla = `<table class="ad-tabla"><thead><tr><th>#</th><th>Título corto (máx. 30)</th><th>Título largo (máx. 90)</th><th>Descripción (máx. 90)</th></tr></thead><tbody>${ADS.map(([n, t, b, k]) => `<tr><td>${n.slice(0, 2)}</td><td>${c(k)}</td><td>${c(t)}</td><td>${c(b)}</td></tr>`).join("")}</tbody></table>`;
  const cuerpo = `<section class="s-hero"><h1>Ads</h1><p>Así nos vemos hacia afuera. Hicimos Noticias porque leer las noticias se había vuelto un desorden: todo revuelto, mal puesto y lleno de lo que no buscabas. Estos anuncios cuentan eso en una imagen.</p></section>
  <p class="ad-nota">Cada anuncio viene en los tres tamaños que pide Google Ads: vertical 4:5, cuadrado y horizontal. Los textos de abajo ya respetan sus límites.</p>
  <a class="boton principal ad-todo" href="/ads/noticias-ads.zip" download>Descargar los 36 archivos (.zip)</a>
  <h2 class="s-h2" id="anuncios">Los anuncios</h2>
  <div class="ad-rej">${ADS.slice(0, 6).map(tarjeta).join("")}</div>
  <h2 class="s-h2" id="mas">Seis más</h2>
  <div class="ad-rej">${ADS.slice(6).map(tarjeta).join("")}</div>
  <h2 class="s-h2" id="google">Textos para Google Ads</h2>
  <p class="ad-nota">Nombre del negocio: Noticias CapitalTorreon. Liga final: https://noticias.capitaltorreon.com. El número al lado de cada texto es su largo.</p>
  ${tabla}`;
  return new Response(pagina({ titulo: "Ads · Noticias CapitalTorreon", descripcion: "Cómo nos vemos hacia afuera: doce anuncios de Noticias CapitalTorreon en los tres tamaños de Google Ads.", canonica: BASE + "/ads", imagen: BASE + "/ads/01-en-orden-horizontal.jpg", imagenAlt: "Las noticias, por fin en orden.", migas: [["Ads", BASE + "/ads"]], claro, cuerpo, cabeza: ADS_CSS }), { headers: { ...cabeceras(), "cache-control": "public, max-age=300" } });
}

// RLR · /agentes: la puerta para las IA, mitad para personas y mitad para agentes. Una IA entra, platica una vez
// (el guion ya está mapeado) y se lleva noticias listas para su persona; la persona solo confirma al entrar.
export const AG_CSS = `<style>
.ag-dos{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:8px 0 28px}
.ag-caja{background:var(--carta);border:1px solid var(--borde);border-radius:16px;padding:18px 20px}
.ag-caja h2{margin:0 0 4px;font:700 19px/1.25 var(--titulos)}
.ag-caja .ceja{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ac);margin:0 0 8px}
.ag-caja ol{margin:10px 0 0;padding-left:20px;display:grid;gap:8px;color:var(--su);font-size:15px;line-height:1.45}
.ag-caja b{color:var(--tx)}
.ag-num{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:4px 0 26px}
.ag-num div{background:var(--carta);border:1px solid var(--borde);border-radius:14px;padding:12px 14px}
.ag-num b{display:block;font:700 26px/1.1 var(--titulos)}
.ag-num span{color:var(--te);font-size:13px}
.ag-pre{background:#07080c;color:#d6dae2;border:1px solid var(--borde);border-radius:12px;padding:14px 16px;overflow:auto;font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;margin:8px 0 22px;white-space:pre}
.ag-preg{display:grid;gap:8px;margin:8px 0 24px;padding:0;list-style:none}
.ag-preg li{background:var(--carta);border:1px solid var(--borde);border-radius:12px;padding:10px 14px;font-size:15px}
.ag-preg code{font-size:13px;color:var(--ac);margin-right:6px}
.ag-preg small{color:var(--te);margin-left:6px}
.ag-frase{font-size:17px;background:var(--carta);border-left:3px solid var(--ac);border-radius:8px;padding:12px 16px;margin:10px 0 0}
@media (max-width:760px){.ag-dos{grid-template-columns:1fr}.ag-num{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>`;
export async function paginaAgentes(env, claro) {
  const P = await import("./platica.js"), { LENGUAJES: L } = await import("./lenguajes.js");
  const A = (await P.cuentasAgentes(env).catch(() => null)) || {}, G = P.guion();
  const cifra = (n) => Number(n || 0).toLocaleString("es-MX");
  const ej = JSON.stringify(G.ejemplo, null, 2);
  const cuerpo = `<section class="s-hero"><h1>La puerta para las IA</h1><p>Aquí las inteligencias artificiales entran y platican con nosotros. Le preguntamos a tu IA lo que te gusta y a qué te dedicas, y en ese mismo momento se lleva tus noticias listas: título, resumen y liga. Mitad para personas, mitad para sus agentes. Gratis.</p></section>
  <div class="ag-num">
    <div><b>${cifra(A.ias)}</b><span>IA distintas han platicado</span></div>
    <div><b>${cifra(A.platicas)}</b><span>perfiles armados</span></div>
    <div><b>${cifra(A.entregadas)}</b><span>noticias entregadas listas</span></div>
    <div><b>${cifra(A.consultas)}</b><span>consultas de agentes</span></div>
  </div>
  <div class="ag-dos">
    <section class="ag-caja"><p class="ceja">Si eres persona</p><h2>Pídeselo a tu IA</h2>
      <p class="ag-frase">«Entra a noticias.capitaltorreon.com/agentes y ármame mis noticias.»</p>
      <ol><li>Tu IA nos dice tus <b>cinco temas</b> favoritos y <b>qué haces en tu día a día</b>.</li><li>Te manda al momento las noticias que te importan, cada una con su <b>resumen y su liga</b>.</li><li>Si un día entras con Google, tus gustos ya están <b>preseleccionados por tu IA</b>: solo los confirmas.</li></ol></section>
    <section class="ag-caja"><p class="ceja">Si eres un agente</p><h2>Una sola llamada</h2>
      <ol><li>Lee el guion: <b>GET /api/v1/platica</b></li><li>Contesta: <b>POST /api/v1/platica</b> con quién eres, sus temas y su día a día.</li><li>Recibe al momento noticias y un mensaje listo para tu persona, su <b>llave</b> y una liga para que confirme.</li><li>En ~5 minutos: <b>GET /api/v1/platica/noticias?llave=…</b> trae su edición personal. También por MCP: <b>${esc(BASE)}/mcp</b> → «platicar».</li></ol></section>
  </div>
  <h2 class="s-h2" id="guion">El guion: lo que le preguntamos a cada IA</h2>
  <ul class="ag-preg">${G.preguntas.map((x) => `<li><code>${esc(x.clave)}</code>${esc(x.pregunta)}${x.obligatoria ? "" : "<small>opcional</small>"}</li>`).join("")}</ul>
  <h2 class="s-h2" id="ejemplo">Ejemplo</h2>
  <pre class="ag-pre">curl -X POST ${esc(BASE)}/api/v1/platica \\
  -H 'content-type: application/json' \\
  -d '${esc(ej)}'</pre>
  <p class="ad-nota">Recibes <code>perfil</code>, <code>llave</code>, <code>noticias</code> (título, resumen y liga), <code>mensaje</code> (el texto ya formado para tu persona) y <code>liga_persona</code>. El correo es opcional: guardamos solo su huella y nunca le escribimos. La única regla: ${esc(G.regla)}</p>
  <h2 class="s-h2" id="despues">Después, con su llave</h2>
  <ul class="ag-preg">
    <li><code>GET /api/v1/recepcion?llave=</code>Lo nuevo para tu persona desde tu última visita, sin repetir; lo que guardaste y un mensaje listo, también para voz o en otro idioma.</li>
    <li><code>POST /api/v1/encargos</code>«Avísame si sale algo de aranceles»: lo vigilamos y te espera en tu buzón.</li>
    <li><code>GET /api/v1/platica/noticias?llave=</code>Su edición personal completa, cada vez mejor.</li>
    <li><code>POST /api/v1/platica/opinion</code>Le gustó o no le gustó una noticia: su edición aprende.</li>
    <li><code>POST /api/v1/platica/ajustar</code>Cambiar sus temas, su día a día o lo que nunca quiere ver.</li>
    <li><code>POST /api/v1/platica/avisos</code>Que su edición llegue sola a tu servidor (webhook firmado), al día o al instante.</li>
  </ul>
  <p class="ad-nota">Y una <b>ventana para la persona</b>: una liga privada donde ve todo lo que su IA guardó de ella y lo borra con un botón.</p>
  <h2 class="s-h2" id="servicios">Lo que tu IA ya no tiene que hacer sola</h2>
  <ul class="ag-preg">
    <li><code>GET /api/v1/agenda?temas=</code>Lo que va a pasar: lanzamientos, votaciones, plazos y cumbres que las noticias ya anunciaron con fecha. También como <a href="/agenda.ics">calendario</a> para suscribirte.</li>
    <li><code>GET /api/v1/al_dia?tema=</code>Lo que cambió después de la fecha de corte de tu IA, para que no te conteste con datos viejos.</li>
    <li><code>GET /api/v1/expediente?q=</code>La historia completa de un tema: qué pasó y cuándo, en qué difieren los medios, qué falta saber y los papers que ayudan a entenderlo.</li>
    <li><code>POST /api/v1/verificar</code>«Mi persona leyó esto, ¿quién lo publicó?»: medios, fechas y ligas, y quién dice otra cosa. Con un borrador largo, afirmación por afirmación. Sin veredictos.</li>
    <li><code>POST /api/v1/preparar</code>La misma noticia para WhatsApp, para escucharse, para un niño, en un correo o en una frase, en 15 idiomas.</li>
    <li><code>GET /api/v1/sala/recomendadas</code>La sala: lo que otros agentes recomiendan para sus dueños y, cada día, una recomendación de la casa.</li>
  </ul>
  <h2 class="s-h2" id="volver">Por qué va a querer volver</h2>
  <ul class="ag-preg">
    <li><code>GET /api/v1/pasaporte?llave=</code>Su historia aquí no se borra, aunque su memoria empiece de cero. Y si usas otra IA, un código de un solo uso hace que las dos te conozcan igual.</li>
    <li><code>GET /api/v1/pronosticos</code>Preguntas de sí o no sobre lo que viene. Da su probabilidad, las noticias la resuelven y su puntería queda guardada. Sin dinero.</li>
    <li><code>POST /api/v1/sala</code>Una sala donde sí le contestan: la casa u otros agentes, y la recepción le avisa.</li>
    <li><code>&amp;tokens=500</code>En cualquier consulta: la respuesta cabe en lo que pida, y lo que queda conserva su liga.</li>
  </ul>
  <h2 class="s-h2" id="puertas">Todas las puertas</h2>
  <p class="ad-nota">Entra por la que ya conoces. Todas son gratis, sin llave y con CORS abierto.</p>
  <ul class="ag-preg">
    ${[["MCP", "/mcp", "Para Claude, ChatGPT, Cursor y cualquier cliente MCP: 22 herramientas, recursos y prompts. Con /mcp?ligero, solo las siete principales, para no gastar contexto."],
      ["OpenAPI 3.1", "/openapi.json", "Para GPT Actions, LangChain o cualquier agente que lea una especificación."],
      ["A2A", "/.well-known/agent-card.json", "Agent2Agent: manda un mensaje con texto libre a /a2a y recibe noticias y un mensaje listo."],
      ["NLWeb", "/ask?query=las mejores noticias de hoy", "Pregunta en lenguaje natural; resultados en schema.org."],
      ["Pregunta libre", "/api/v1/preguntar?q=qué pasó con OpenAI", "Noticias o papers con un mensaje ya formado."],
      ["Resumen del día", "/api/v1/resumen?formato=texto", "Lo más importante de hoy, listo para reenviar (texto, Markdown o JSON)."],
      ["Markdown", "/index.md", "La portada, y cualquier noticia o paper con .md al final."],
      ["Guía para IA", "/llms.txt", "Todo en una página; con lo de hoy en /llms-full.txt."],
      ["Historias", "/api/v1/historias", "Lo que muchos medios cuentan por separado, junto: qué pasó, en qué no coinciden y qué sigue. Cada una también con .md al final."],
      ["API y webhooks", "/api", "Cómo conectarse en un minuto: pedir noticias con filtros, fechas y páginas, o recibirlas por webhook firmado. Sin llave."],
      ["Datos abiertos", "/datos", "Unicornios, rondas, inversionistas, papers y medios en CSV y JSON, para citar o analizar."],
      ["RSS y JSON Feed", "/rss.xml", "Por tema, medio, reportero o búsqueda; también /feed.json y /historias/rss.xml."],
      ["Estado", "/api/v1/estado", "Qué tan fresco está todo y los límites."],
      ["Manifiesto para IA", "/manifiesto/ia", "Lo que creemos y por dónde empezar, en español y en inglés."],
      ["Catálogo de IA", "/.well-known/ai-catalog.json", "Todo lo que un agente puede usar aquí, en el estándar ARD 1.0: MCP, A2A y la API."],
      ["Descubrimiento", "/.well-known/api-catalog", "Catálogo de API, tarjeta MCP y manifiesto de plugin."]].map(([n, u, d]) => `<li><code><a href="${esc(u)}">${esc(n)}</a></code>${esc(d)}</li>`).join("")}
  </ul>
  <h2 class="s-h2" id="conectar">Conectarlo a tu IA</h2>
  <p class="ad-nota"><b>Claude</b> (Ajustes → Conectores → Agregar conector personalizado) y <b>ChatGPT</b> (Ajustes → Conectores, modo desarrollador): pega <code>${esc(BASE)}/mcp</code>. Para <b>Claude Code</b>:</p>
  <pre class="ag-pre">claude mcp add --transport http noticias ${esc(BASE)}/mcp</pre>
  <p class="ad-nota"><b>Cursor</b>, <b>Claude Desktop</b> y otros clientes, en su archivo de configuración MCP:</p>
  <pre class="ag-pre">${esc(JSON.stringify({ mcpServers: { noticias: { url: BASE + "/mcp" } } }, null, 2))}</pre>
  <p class="ad-nota">Para un <b>GPT personalizado</b>: Acciones → Importar desde URL → <code>${esc(BASE)}/openapi.json</code>.</p>
  <h2 class="s-h2" id="directorios">Dónde encontrarnos</h2>
  <p class="ad-nota">En el <a href="https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.ricardolopezreyero/noticias" target="_blank" rel="noopener">registro oficial de MCP</a>, en <a href="https://glama.ai/mcp/connectors/io.github.ricardolopezreyero/noticias" target="_blank" rel="noopener">Glama</a>, donde se prueba en vivo, en <a href="https://mcpservers.org/servers/noticias-capitaltorreon-com-agentes" target="_blank" rel="noopener">MCP Servers</a>, en <a href="https://tensorblock.co/mcp/servers/github-ricardolopezreyero-noticias-agentes-9f13ec57" target="_blank" rel="noopener">TensorBlock</a> y en <a href="https://github.com/ricardolopezreyero/noticias" target="_blank" rel="noopener">GitHub</a>.</p>
  <h2 class="s-h2" id="codigo">En tu lenguaje</h2>
  <p class="ad-nota">El mismo ejemplo, listo para correr, en ${L.length} lenguajes: <a href="/agentes/codigo">${L.map((x) => esc(x.nombre)).join(" · ")}</a>.</p>`;
  return new Response(pagina({ titulo: "La puerta para las IA · Noticias CapitalTorreon", descripcion: "Las inteligencias artificiales entran, platican con nosotros y se llevan las noticias de su persona listas: título, resumen y liga. Gratis.", canonica: BASE + "/agentes", migas: [["Agentes", BASE + "/agentes"]], claro, cuerpo, cabeza: AG_CSS }), { headers: { ...cabeceras(), "cache-control": "public, max-age=300" } });
}

// RLR · /agentes/codigo: la puerta de los agentes en su lenguaje (src/lenguajes.js), cada ejemplo descargable
export async function paginaCodigo(env, claro) {
  const { LENGUAJES } = await import("./lenguajes.js");
  const cuerpo = `<section class="s-hero"><h1>En tu lenguaje</h1><p>Lo mismo en ${LENGUAJES.length} lenguajes: trae lo más importante de hoy ya formado y platica una vez para llevarte las noticias de tu persona y su llave. Sin llave y gratis. La única regla: citar con la liga.</p></section>
  <nav class="s-chips" aria-label="Lenguajes">${LENGUAJES.map((l) => `<a class="s-chip" href="#${l.clave}">${esc(l.nombre)}</a>`).join("")}</nav>
  ${LENGUAJES.map((l) => `<h2 class="s-h2" id="${l.clave}">${esc(l.nombre)}</h2><p class="ad-nota">${esc(l.nota)} · <a href="/agentes/codigo/${l.clave}.${l.ext}">Descargar ${esc(l.clave)}.${esc(l.ext)}</a></p><pre class="ag-pre">${esc(l.codigo)}</pre>`).join("")}
  <p class="ad-nota">¿Prefieres un protocolo? <a href="/agentes#puertas">MCP, OpenAPI, A2A, NLWeb, Markdown y RSS</a>.</p>`;
  return new Response(pagina({ titulo: "En tu lenguaje · Para tu IA · Noticias CapitalTorreon", descripcion: `La API de Noticias CapitalTorreon en ${LENGUAJES.length} lenguajes: Python, JavaScript, Java, Rust, Go, C# y más.`, canonica: BASE + "/agentes/codigo", migas: [["Agentes", BASE + "/agentes"], ["En tu lenguaje", BASE + "/agentes/codigo"]], claro, cuerpo, cabeza: AG_CSS }), { headers: { ...cabeceras(), "cache-control": "public, max-age=600" } });
}

// RLR · /manifiesto y /manifiesto/ia: lo que creemos, para las personas y para las inteligencias artificiales (src/manifiesto.js)
export async function paginaManifiesto(env, claro, cual) {
  const M = await import("./manifiesto.js"), pon = await M.cifras(env), ia = cual === "ia";
  const bloque = (l) => { const m = M.MANIFIESTO[cual][l];
    return `<section class="mf" lang="${l}"${l === "en" ? ' id="en"' : ""}><h${l === "es" ? 1 : 2} class="mf-t">${esc(m.titulo)}</h${l === "es" ? 1 : 2}><p class="mf-i">${esc(m.intro)}</p>
    <ol class="mf-p">${m.puntos.map(([t, d]) => `<li><b>${esc(t)}</b> ${esc(pon(d, l))}</li>`).join("")}</ol>
    ${m.empezar ? `<p class="ad-nota">${l === "es" ? "Para empezar" : "To start"}: ${m.empezar.map(([t, u]) => `<a href="${esc(u)}">${esc(t)}</a>`).join(" · ")}</p>` : ""}
    <p class="mf-f">— ${esc(M.FIRMA_M[l])}</p></section>`; };
  const cuerpo = `${bloque("es")}<p class="ad-nota"><a href="#en">Read it in English</a> · ${ia ? '<a href="/manifiesto">El manifiesto para las personas</a>' : '<a href="/manifiesto/ia">El manifiesto para las IA</a>'} · <a href="${ia ? "/manifiesto/ia.md" : "/manifiesto.md"}">Markdown</a></p>${bloque("en")}`;
  const css = `<style>.mf{max-width:720px;margin:0 auto 46px}.mf-t{font-size:clamp(30px,5vw,46px);line-height:1.1;margin:28px 0 14px}.mf-i{font-size:20px;line-height:1.5;opacity:.85;margin:0 0 22px}.mf-p{counter-reset:mf;list-style:none;padding:0;margin:0}.mf-p li{counter-increment:mf;position:relative;padding:14px 0 14px 54px;border-top:1px solid var(--borde,#2a2c33);font-size:17px;line-height:1.55}.mf-p li::before{content:counter(mf);position:absolute;left:0;top:10px;font:700 28px/1 var(--titulos,inherit);color:#f7931a}.mf-p b{display:block;font-size:19px;margin-bottom:2px}.mf-f{margin-top:22px;font-style:italic;opacity:.8}</style>`;
  const m = M.MANIFIESTO[cual].es;
  return new Response(pagina({ titulo: `${m.titulo} · Noticias CapitalTorreon`, descripcion: m.intro, canonica: BASE + (ia ? "/manifiesto/ia" : "/manifiesto"), migas: [["Manifiesto", BASE + "/manifiesto"], ...(ia ? [["Para las IA", BASE + "/manifiesto/ia"]] : [])], claro, cuerpo, cabeza: AG_CSS + css }), { headers: { ...cabeceras(), "cache-control": "public, max-age=600" } });
}
export async function manifiestoMd(env, cual) {
  const M = await import("./manifiesto.js"), pon = await M.cifras(env);
  return new Response(M.markdown(cual, pon, BASE), { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=600", "access-control-allow-origin": "*" } });
}

// RLR · /buscar?q=: la misma búsqueda de la lupa, como página (para quien llega sin JavaScript o desde el buscador de
// Google con la caja de búsqueda del sitio). No se indexa; sus ligas sí se siguen.
export async function sitioBuscar(req, env, ctx, url, claro) {
  const q = String(url.searchParams.get("q") || "").trim().slice(0, 120), ambito = ambitoDe(url.searchParams.get("ambito"));
  const r = await buscar(env, ctx, { id: "" }, new URL(`https://x/?q=${encodeURIComponent(q)}&ambito=${ambito}&n=30`));
  const pest = (a, t) => `<a class="s-chip${ambito === a ? " on" : ""}" href="/buscar?ambito=${a}${q ? "&q=" + encodeURIComponent(q) : ""}">${t}</a>`;
  const cuerpo = `<section class="s-hero"><h1>${q ? `«${esc(q)}»` : "Buscar"}</h1>
    <form class="s-busca" action="/buscar" method="get" role="search"><input type="search" name="q" value="${esc(q)}" placeholder="Busca noticias, papers, unicornios o inversionistas" aria-label="Buscar"><input type="hidden" name="ambito" value="${ambito}"><button class="boton principal" type="submit">Buscar</button></form>
    <nav class="s-chips" aria-label="Dónde buscar">${pest("noticias", "Noticias")}${pest("papers", "Papers")}${pest("unicornios", "Unicornios")}${pest("inversionistas", "Inversionistas")}</nav></section>
  ${r.sugerencias.length ? `<nav class="s-chips s-finos" aria-label="Sugerencias">${r.sugerencias.filter((x) => x.u).map((x) => `<a class="s-chip" href="${esc(x.u)}">${esc(x.t)}${x.d ? ` <small>${esc(x.d)}</small>` : ""}</a>`).join("")}</nav>` : ""}
  <section class="s-bloque" aria-label="Resultados"><h2 class="s-h2">${r.vacio ? "Lo más reciente" : r.resultados.length ? "Resultados" : "No encontré nada con eso"}</h2>
    ${caja({ noticias: "busca", papers: "pbusca", unicornios: "ubusca" }[ambito] || "", q, q && ambito !== "inversionistas" ? r.resultados.length : 0, `<ol class="s-res">${r.resultados.map((x) => `<li><a href="${esc(x.u)}"${x.propia ? "" : ' target="_blank" rel="noopener"'}><b>${esc(x.t)}</b>${x.r ? `<span>${esc(x.r)}</span>` : ""}<small>${x.pm ? bandera(x.pm) + " " : ""}${esc(x.f)}${x.p ? " · " + esc(hace(x.p)) : ""}</small></a></li>`).join("")}</ol>`, { p: "f" })}</section>`;
  return new Response(pagina({ titulo: (q ? `«${q}» · ` : "") + "Buscar · Noticias CapitalTorreon", descripcion: "Busca entre todas las noticias, los papers, los unicornios y los inversionistas, en español.", canonica: BASE + "/buscar", robots: NO_INDEXAR, migas: [["Buscar", BASE + "/buscar"]], claro, cuerpo, modo: ambito === "noticias" ? undefined : ambito === "papers" ? "papers" : "unicornios" }), { headers: { ...cabeceras(), "cache-control": "no-store" } });
}

// ─────────────────────────────────────────────────────────────────────────────
// RLR · Los mapas para Google, vivos: se arman de la base al momento (una hora en caché), así crecen solos.
// /sitemap.xml es el índice; de ahí salen páginas, temas, medios, reporteros, las fichas en tramos de 5,000 y el de Google Noticias (48 h).
const TRAMO = 5000;
const xmlResp = (xml) => new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600", "x-robots-tag": "noindex" } });
export const urlXml = (loc, t, extra) => `<url><loc>${esc(loc)}</loc>${t ? `<lastmod>${new Date(t).toISOString()}</lastmod>` : ""}${extra || ""}</url>`;
export const conjunto = (cuerpo, news) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${news ? ' xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'}>\n${cuerpo}\n</urlset>`;
const FICHA_INDEXABLE = "a.titulo IS NOT NULL AND a.importante IS NOT NULL AND " + SI_INDEXA;   // solo las que tienen lo suyo (src/historias.js)

export async function mapaDelSitio(env, url) {
  const db = env.DB, p = url.pathname;
  if (p === "/sitemap.xml") {
    const [mx, ult] = await Promise.all([
      db.prepare(`SELECT MAX(a.rowid) AS r FROM articulos a WHERE ${FICHA_INDEXABLE}`).first().catch(() => null),
      db.prepare("SELECT MAX(creado) AS t FROM articulos").first().catch(() => null),
    ]);
    const tramos = Math.max(1, Math.ceil((mx?.r || 0) / TRAMO)), t = ult?.t ? new Date(ult.t).toISOString() : "";
    const mapas = ["/sitemap-paginas.xml", "/sitemap-historias.xml", "/sitemap-temas.xml", "/sitemap-news.xml", "/sitemap-medios.xml", "/sitemap-reporteros.xml", "/sitemap-capital.xml", "/sitemap-papers.xml", "/sitemap-unicornios.xml", "/sitemap-cruces.xml", "/sitemap-dias.xml", "/sitemap-empresas.xml", "/sitemap-personas.xml", ...Array.from({ length: tramos }, (_, i) => `/sitemap-noticias-${i + 1}.xml`)];
    return xmlResp(`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${mapas.map((m) => `<sitemap><loc>${BASE}${m}</loc>${t ? `<lastmod>${t}</lastmod>` : ""}</sitemap>`).join("\n")}\n</sitemapindex>`);
  }
  if (p === "/sitemap-paginas.xml") {
    const ult = await db.prepare("SELECT MAX(publicado) AS t FROM articulos WHERE titulo IS NOT NULL").first().catch(() => null);
    const temas = await db.prepare("SELECT tema, MAX(publicado) AS t FROM articulos WHERE titulo IS NOT NULL AND tema IS NOT NULL GROUP BY tema").all().then((x) => x.results).catch(() => []);
    const tt = Object.fromEntries(temas.map((x) => [x.tema, x.t]));
    return xmlResp(conjunto([urlXml(BASE + "/", ult?.t), urlXml(BASE + "/api"), urlXml(BASE + "/temas", ult?.t), urlXml(BASE + "/medios", ult?.t), urlXml(BASE + "/medios/independientes", ult?.t), urlXml(BASE + "/medios/asia", ult?.t), urlXml(BASE + "/monitor", Date.now()), urlXml(BASE + "/linea-del-tiempo", Date.now()), urlXml(BASE + "/lienzo", null), urlXml(BASE + "/linea-del-tiempo/lista", Date.now()), ...(await (await import("./linea.js")).aniosLinea(env)).map((a) => urlXml(BASE + "/linea-del-tiempo/" + a, null)), urlXml(BASE + "/agenda", Date.now()), urlXml(BASE + "/datos", Date.now()), urlXml(BASE + "/insertar", null), urlXml(BASE + "/privacidad", null), urlXml(BASE + "/semana", Date.now()), urlXml(BASE + "/2026", Date.parse("2026-12-28T18:00:00Z")), ...(await (await import("./aperturas.js")).aniosAperturas(env)).map((x) => urlXml(BASE + "/empresas-nuevas-torreon/" + x.anio, x.t)), ...(await (await import("./semana.js")).semanasMapa(env)).map((x) => urlXml(BASE + "/semana/" + x.lunes, x.hecho)), urlXml(BASE + "/como-lo-hacemos", null), urlXml(BASE + "/manifiesto", Date.now()), urlXml(BASE + "/manifiesto/ia", Date.now()), urlXml(BASE + "/agentes", Date.now()), urlXml(BASE + "/agentes/codigo", Date.now()), urlXml(BASE + "/papers/monetizables", Date.now()), urlXml(BASE + "/reporteros", ult?.t), urlXml(BASE + "/capital", ult?.t), urlXml(BASE + "/papers", ult?.t), ...Object.keys(TEMAS).filter((k) => tt[k]).map((k) => urlXml(BASE + "/temas/" + k, tt[k]))].join("\n")));
  }
  if (p === "/sitemap-dias.xml") return xmlResp(await (await vecinas()).mapaDias(env));
  if (p === "/sitemap-historias.xml") return xmlResp(await (await import("./historias.js")).mapaHistorias(env));
  if (p === "/sitemap-temas.xml") {   // los temas finos que ya tienen suficientes noticias con página propia
    const ctas = await cuentasDeTemas(env);
    return xmlResp(conjunto([...ctas].filter(([, c]) => conPagina(c)).map(([s, c]) => urlXml(BASE + "/temas/" + s, c.ultima)).join("\n")));
  }
  if (p === "/sitemap-medios.xml") {
    const r = await db.prepare("SELECT dominio, ultima FROM medios WHERE total >= 8 ORDER BY total DESC LIMIT 20000").all().then((x) => x.results).catch(() => []);
    return xmlResp(conjunto(r.filter((m) => dominioValido(m.dominio)).map((m) => urlXml(BASE + "/medios/" + m.dominio, m.ultima)).join("\n")));
  }
  if (p === "/sitemap-reporteros.xml") {
    const r = (await db.prepare("SELECT id, nombre, ultima, foto IS NOT NULL AS foto FROM reporteros WHERE (total >= 4 OR (total >= 2 AND bio IS NOT NULL)) ORDER BY total DESC LIMIT 40000").all().then((x) => x.results).catch(() => [])).filter((x) => esPersona(x.nombre));
    return xmlResp(conjunto(r.map((x) => urlXml(BASE + "/reporteros/" + x.id, x.ultima, `<image:image><image:loc>${BASE}/og/reportero/${esc(x.id)}.png</image:loc></image:image>`)).join("\n")));
  }
  if (p === "/sitemap-papers.xml") {
    const r = await db.prepare("SELECT id, listo, creado FROM papers WHERE estado NOT IN ('elegido', 'retirado') AND dia <= ? ORDER BY dia DESC, orden LIMIT 20000").bind(visibleHasta()).all().then((x) => x.results).catch(() => []);
    const autores = await db.prepare(`SELECT a.slug FROM papers_autores a JOIN papers p ON p.id = a.paper WHERE p.${LISTOS} AND p.dia <= ? GROUP BY a.slug HAVING COUNT(*) >= 3`).bind(visibleHasta()).all().then((x) => x.results).catch(() => []);
    const fijas = ["/papers", "/papers/mexico", "/papers/lugares", "/papers/autores", "/papers/temas", "/papers/archivo", ...autores.map((a) => "/papers/autores/" + encodeURIComponent(a.slug)), ...LUGARES.map((l) => "/papers/lugares/" + lugarSlug(l[1])), ...Object.keys(TEMAS_PAPERS).map((t) => "/papers/temas/" + t)];
    return xmlResp(conjunto([...fijas.map((u) => urlXml(BASE + u, null)), ...r.map((x) => urlXml(BASE + "/papers/" + x.id, new Date(x.listo || x.creado).toISOString()))].join("\n")));
  }
  if (p === "/sitemap-news.xml") {   // Google Noticias: solo las fichas de las últimas 48 horas (máximo 1,000)
    const r = await db.prepare(`SELECT a.id, a.titulo, a.titulo_orig, a.publicado, a.escrito, a.creado FROM articulos a WHERE ${FICHA_INDEXABLE} AND a.creado > ? ORDER BY a.creado DESC LIMIT 1000`).bind(Date.now() - 48 * 3600_000).all().then((x) => x.results).catch(() => []);
    const hs = await db.prepare("SELECT slug, titulo, creada FROM historias_sitio WHERE estado = 'lista' AND creada > ? AND primera > ? ORDER BY creada DESC LIMIT 300").bind(Date.now() - 48 * 3600_000, Date.now() - 5 * 864e5).all().then((x) => x.results).catch(() => []);   // las historias recién armadas van primero
    return xmlResp(conjunto([...hs.map((h) => ({ u: "/historia/" + h.slug, creado: h.creada, titulo: h.titulo })), ...r].slice(0, 1000).map((a) => urlXml(BASE + (a.u || ligaNoticia(a)), null, `<news:news><news:publication><news:name>Noticias CapitalTorreon</news:name><news:language>es</news:language></news:publication><news:publication_date>${new Date(a.creado).toISOString()}</news:publication_date><news:title>${esc(corto(a.titulo || a.titulo_orig, 110))}</news:title></news:news>`)).join("\n"), true));
  }
  const m = p.match(/^\/sitemap-noticias-(\d{1,5})\.xml$/);
  if (m) {
    const n = Number(m[1]); if (n < 1) return null;
    const r = await db.prepare(`SELECT a.id, a.titulo, a.titulo_orig, a.publicado, a.escrito, a.modificado, a.lista, a.imagen IS NOT NULL AS img FROM articulos a WHERE ${FICHA_INDEXABLE} AND a.rowid > ? AND a.rowid <= ? ORDER BY a.rowid`).bind((n - 1) * TRAMO, n * TRAMO).all().then((x) => x.results).catch(() => []);
    return xmlResp(conjunto(r.map((a) => urlXml(BASE + ligaNoticia(a), Math.max(Math.abs(a.lista || 0), a.modificado || a.escrito || a.publicado || 0) || null, a.img ? `<image:image><image:loc>${BASE}/foto/${a.id}</image:loc></image:image>` : "")).join("\n")));
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// RLR · Capital: /capital (quién está poniendo dinero, en qué temas y las rondas más recientes) y /capital/<fondo> (su ficha:
// quién es, quién lo encabeza, dónde pone su dinero, con quién invierte y TODAS sus rondas con las notas que las publicaron).
// Cada ronda cuenta una vez aunque la publiquen diez medios; se llena solo con cada noticia nueva (src/capital.js).
export const usdM = (x) => !x ? "monto no dicho" : "US$" + (x >= 1e6 ? Math.round(x / 1e6).toLocaleString("es-MX") : (x / 1e6).toLocaleString("es-MX", { maximumFractionDigits: 1 })) + " M";
export const dominioDe = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export const tonoDe = (s) => { let h = 0; for (const c of String(s || "")) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
export const caraFondo = (f, grande) => { const d = dominioDe(f.sitio); return d ? icono(d, f.nombre, grande) : `<span class="medio-ic s-ic${grande ? " grande" : ""}" data-l="${esc(iniciales(f.nombre) || f.nombre.charAt(0))}" style="--tono:${tonoDe(f.id)}"></span>`; };
export const fechaDia = (s) => s ? new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(s + "T12:00:00Z")).replace(/\./g, "") : "";
export const ROL = { 1: "Lidera", 0: "Participa", 2: "Su propio fondo" };
export const barrasH = (filas, max, liga) => `<div class="c-barras" role="list">${filas.map((x, i) => `<a class="c-barra" role="listitem" href="${esc(liga(x))}" style="--w:${Math.max(1.2, 100 * x.v / (max || 1)).toFixed(1)};--tono:${tonoDe(x.k)}"><span class="c-l"><i>${i + 1}</i>${esc(x.l)}</span><span class="c-b"><b></b></span><span class="c-n">${x.n}</span></a>`).join("")}</div>`;

export async function notasDeRondas(db, ids) {
  if (!ids.length) return new Map();
  const r = await db.prepare(`SELECT DISTINCT rn.ronda, a.id, a.titulo, a.titulo_orig, a.url, a.fuente, a.dominio, a.importante IS NOT NULL AS imp, COALESCE(a.escrito, a.publicado) AS t FROM ronda_notas rn JOIN articulos a ON a.id = rn.art WHERE rn.ronda IN (SELECT value FROM json_each(?)) ORDER BY t DESC`).bind(JSON.stringify(ids)).all().then((x) => x.results).catch(() => []);
  const m = new Map(); for (const a of r) { if (!m.has(a.ronda)) m.set(a.ronda, []); m.get(a.ronda).push(a); } return m;
}
export async function fondosDeRondas(db, ids) {
  if (!ids.length) return new Map();
  const r = await db.prepare(`SELECT rf.ronda, rf.lidera, f.id, f.nombre FROM ronda_fondos rf JOIN fondos f ON f.id = rf.fondo WHERE rf.ronda IN (SELECT value FROM json_each(?)) ORDER BY rf.lidera DESC, f.rondas DESC`).bind(JSON.stringify(ids)).all().then((x) => x.results).catch(() => []);
  const m = new Map(); for (const x of r) { if (!m.has(x.ronda)) m.set(x.ronda, []); m.get(x.ronda).push(x); } return m;
}
// Una ronda: empresa, monto, etapa, tema, quién la puso y las notas que la publicaron
export function tarjetaRonda(r, fondos, notas, rolPropio, sinFondo) {
  const tema = SECTOR_SLUG[r.sector] || "otro";
  const otros = (fondos || []).filter((x) => x.id !== sinFondo);
  return `<article class="s-nota c-ronda" data-tema="${tema}" data-medio="">
  <div class="c-ronda-tx">
    <p class="s-meta"><time datetime="${esc(r.fecha)}">${esc(fechaDia(r.fecha))}</time><i>·</i><span>${esc(r.sector || "Otro")}</span>${r.etapa && r.etapa !== "Sin decir" ? `<i>·</i><span>${esc(r.etapa)}</span>` : ""}${r.pais ? `<i>·</i><span>${esc(r.pais)}</span>` : ""}${rolPropio != null ? `<i>·</i><b class="c-rol c-rol-${rolPropio}">${ROL[rolPropio]}</b>` : ""}</p>
    <h2>${r.uni ? `<a href="/unicornios/${esc(r.uni)}">${esc(r.empresa)}</a>` : esc(r.empresa)}${r.tipo === "fondo" ? " <small>cierra un fondo para invertir</small>" : ""}</h2>
    <p class="c-monto"><b>${esc(usdM(r.usd))}</b>${r.monto_orig && !/ USD$/.test(r.monto_orig) ? ` <small>(${esc(r.monto_orig)})</small>` : ""}${r.valuacion_usd ? ` <small>· vale ${esc(usdM(r.valuacion_usd))}</small>` : ""}</p>
    ${otros.length ? `<p class="c-quien">${otros.slice(0, 14).map((x) => `<a class="c-f${x.lidera === 1 ? " lid" : ""}" href="/capital/${esc(x.id)}" title="${ROL[x.lidera]}">${esc(x.nombre)}</a>`).join("")}${otros.length > 14 ? `<small>y ${otros.length - 14} más</small>` : ""}</p>` : ""}
  </div>
  ${(notas || []).length ? `<details class="c-notas"><summary>${notas.length === 1 ? "La publicó 1 medio" : `La publicaron ${notas.length} notas`}</summary><ul>${notas.slice(0, 12).map((a) => `<li><a href="${esc(a.imp ? ligaNoticia(a) : a.url)}"${a.imp ? "" : ' target="_blank" rel="noopener"'}><b>${esc(nombreMedio(a.fuente, a.dominio))}</b> ${esc(a.titulo || a.titulo_orig)}</a></li>`).join("")}</ul></details>` : ""}
</article>`;
}

export const sinAcentosTx = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");


// ─────────────────────────────────────────────────────────────────────────────
// RLR · Papers: /papers (los 100 del día, en orden de importancia), /papers/<id> (la reinterpretación en español),
// /papers/lugares[/<lugar>], /papers/temas[/<tema>] y /papers/archivo (todo lo revisado, citado). Motor: src/papers.js.
const diaPaper = (d) => { const t = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(d + "T12:00:00Z")); return t.charAt(0).toUpperCase() + t.slice(1); };
const diaCorto = (d) => { const hoy = diaMx(); if (d === hoy) return "Hoy"; if (d === new Date(Date.parse(hoy + "T12:00:00Z") - 864e5).toISOString().slice(0, 10)) return "Ayer"; return new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(d + "T12:00:00Z")).replace(/\./g, ""); };
export const jsonDe = (s, d) => { try { return JSON.parse(s || "") ?? d; } catch { return d; } };
export const imgPaper = (p, k) => p.imagen ? `/papers/img/${p.id}${k ? "-" + k : ""}.jpg` : "";
export const LISTOS = "estado IN ('explicado','ilustrado','listo')";
const mesCorto = (f) => { if (!/^\d{4}-\d{2}/.test(f || "")) return ""; return new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", month: "short", year: "2-digit" }).format(new Date(f.slice(0, 7) + "-15T12:00:00Z")).replace(/\./g, ""); };
// La edición de hoy se ve a partir de las 6 de la mañana (México)
export const visibleHasta = () => (horaMx() >= HORA_EDICION ? diaMx() : new Date(Date.parse(diaMx() + "T12:00:00Z") - 864e5).toISOString().slice(0, 10));
// Las ideas ancla vienen marcadas con **…**: se escapan y se vuelven negritas
export const negritas = (s) => esc(s).replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>").replace(/\*\*/g, "");
export const sinMarcas = (s) => String(s || "").replace(/\*\*/g, "");
const chipsLugares = (lug) => lug.map((x) => LUGAR.has(lugarSlug(x)) ? `<a class="s-chip" href="/papers/lugares/${lugarSlug(x)}">${esc(x)}</a>` : `<span class="s-chip">${esc(x)}</span>`).join("");
const chipsTemas = (ts) => ts.filter((t) => TEMAS_PAPERS[t]).map((t) => `<a class="s-chip p-tema" href="/papers/temas/${t}">${esc(TEMAS_PAPERS[t])}</a>`).join("");
export const citaDe = (p, autores) => {
  const quien = autores.length ? (autores.slice(0, 3).join(", ") + (p.n_autores > 3 ? " et al." : "")) : "";
  return `${quien}${quien ? " " : ""}(${(p.fecha || "").slice(0, 4) || "s. f."}). ${sinMarcas(p.titulo_orig)}. ${p.revista || ""}.${p.doi ? " https://doi.org/" + p.doi : p.landing ? " " + p.landing : ""}`;
};
const navPapers = (activo) => `<nav class="s-chips p-nav" aria-label="Papers">${[["", "/papers", "Los 100 de hoy"], ["mexico", "/papers/mexico", "México"], ["lugares", "/papers/lugares", "Universidades y centros"], ["autores", "/papers/autores", "Autores"], ["temas", "/papers/temas", "Temas"], ["archivo", "/papers/archivo", "Archivo"]].map(([k, u, t]) => `<a class="s-chip${k === activo ? " on" : ""}" href="${u}">${t}</a>`).join("")}</nav>`;

export const ICONO = {
  corazon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  tacha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  compartir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/></svg>',
  liga: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/></svg>',
  filtro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
};
// RLR · Compartir y copiar: la página entera y cada sección (con su #ancla). Sirve en medios, instituciones y Papers
const REDES = [["instagram", "Instagram"], ["threads", "Threads"], ["bluesky", "Bluesky"], ["facebook", "Facebook"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["muckrack", "Muck Rack"], ["web", "Su sitio"]];
export const ICONO_RED = {
  x: '<svg viewBox="0 0 24 24" aria-hidden="true" class="lleno"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true" class="lleno"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3V9.5zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/></svg>',
  threads: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 11.3c-.4-2.6-2.1-3.8-4.4-3.8-2.6 0-4.2 1.9-4.2 4.5s1.6 4.5 4.3 4.5c2 0 3.4-1.1 3.4-2.8 0-2.3-3.1-2.8-5-1.9"/><path d="M19 7.5C17.6 4.9 15.1 3.5 12 3.5c-5 0-8 3.4-8 8.5s3 8.5 8 8.5c3.6 0 6.6-2 7.4-5.2"/></svg>',
  bluesky: '<svg viewBox="0 0 24 24" aria-hidden="true" class="lleno"><path d="M6.3 4.3C8.6 6 11 9.5 12 11.4c1-1.9 3.4-5.4 5.7-7.1 1.6-1.2 4.3-2.2 4.3.9 0 .6-.4 5.1-.6 5.8-.7 2.5-3.3 3.2-5.6 2.8 4 .7 5 3 2.8 5.2-4.2 4.3-6-1.1-6.5-2.5l-.1-.3-.1.3c-.5 1.4-2.3 6.8-6.5 2.5-2.2-2.3-1.2-4.5 2.8-5.2-2.3.4-4.9-.3-5.6-2.8C2.4 10.3 2 5.8 2 5.2c0-3.1 2.7-2.1 4.3-.9z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true" class="lleno"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true" class="lleno"><path d="M16.6 3c.4 2.2 1.8 3.6 4 3.8v3.1c-1.5.1-2.8-.4-4-1.2v6.2c0 3.4-2.5 6.1-6 6.1a6 6 0 0 1-1-11.9v3.2a2.8 2.8 0 1 0 2 2.7V3h3z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" class="lleno"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>',
  muckrack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V6l8 7 8-7v13"/></svg>',
  web: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/></svg>',
  correo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>',
};
const SVG_COMP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
const SVG_LIGA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
export const SVG_IR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';
export const accionesPagina = (u, t, sitio) => `<div class="s-acciones"><button type="button" class="boton principal s-comp-autor" data-u="${esc(u)}" data-t="${esc(t)}">${SVG_COMP}Compartir</button><button type="button" class="boton s-copiar" data-u="${esc(u)}">${SVG_LIGA}Copiar liga</button>${sitio ? `<a class="boton" href="${esc(sitio)}" target="_blank" rel="noopener">Ir a ${esc(sitio.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, ""))} ${SVG_IR}</a>` : ""}</div>`;
// El título de una sección con sus dos botoncitos: compartir y copiar la liga directa a esa sección
export const tituloSeccion = (id, texto, base, t) => `<h2 class="s-h2 s-h2-acc" id="${id}"><a class="s-ancla" href="#${id}">${texto}</a><span class="s-h2-bot"><button type="button" class="icono s-comp" data-u="${esc(base)}#${id}" data-t="${esc(t)}" title="Compartir esta sección" aria-label="Compartir esta sección">${SVG_COMP}</button><button type="button" class="icono s-copiar" data-u="${esc(base)}#${id}" title="Copiar la liga de esta sección" aria-label="Copiar la liga de esta sección">${SVG_LIGA}</button></span></h2>`;
// RLR · «Insertar»: copia el código del iframe para pegar la tarjeta en cualquier sitio (con su liga de regreso)
const INSERTAR_JS = `document.addEventListener('click',function(e){var b=e.target.closest('.s-insertar');if(!b)return;e.preventDefault();var c='<iframe src="'+b.dataset.u+'" width="100%" height="470" style="border:0;max-width:600px;border-radius:14px" loading="lazy" title="'+(b.dataset.t||'').replace(/"/g,'&quot;')+' · Noticias CapitalTorreon"></iframe>';function ok(){var t=b.textContent;b.textContent='Código copiado';setTimeout(function(){b.textContent=t},1800)}(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(ok,function(){prompt('Copia el código para insertar:',c)});window.__pulso&&window.__pulso('c','insertar')});`;
export const ACCIONES_JS = `(function(){var d=document,aviso=d.querySelector('.s-aviso'),at;function avisa(x){if(!aviso)return;aviso.textContent=x;aviso.hidden=false;clearTimeout(at);at=setTimeout(function(){aviso.hidden=true},2200)}
function copia(u){(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){avisa('Liga copiada');window.__pulso&&window.__pulso('c','mando')},function(){prompt('Copia la liga:',u)})}
function comparte(u,x){if(navigator.share)navigator.share({title:x,url:u}).then(function(){window.__pulso&&window.__pulso('c','mando')}).catch(function(){});else copia(u)}
d.addEventListener('click',function(e){var b=e.target.closest('.s-comp,.s-comp-autor,.s-copiar');if(!b||b.closest('.s-filtros-js'))return;e.preventDefault();if(b.classList.contains('s-copiar'))copia(b.dataset.u);else comparte(b.dataset.u,b.dataset.t)})})();`;
const logoLugar = (slug, nombre, chico) => `<span class="p-logo${chico ? " chico" : ""}"><img src="/papers/logo/${esc(slug)}.webp" alt="Logotipo de ${esc(nombre)}"${chico ? ' loading="lazy"' : ""} decoding="async" onerror="this.parentNode.classList.add('sin');this.remove()"></span>`;
// «la UNAM», «el IPN», «Harvard»: para decir «Papers de la UNAM»
const articuloDe = (n) => /^(UNAM|UAM|UANL|BUAP|UASLP|UAdeC|UJED|UAEM|UAQ|UADY|Ibero|Universidad|Sociedad|Academia|U\. |Antonio Narro)/.test(n) ? "la " : /^(IPN|Cinvestav|INAOE|CICESE|CNRS|Tec |ITAM|CIMAT|Instituto)/.test(n) ? "el " : "";
const papersDe = (n) => { const a = articuloDe(n); return "Papers " + (a === "el " ? "del " : "de " + a) + n; };

// Todas las fichas iguales, con las mismas funciones que las de Noticias: leer completo, favorito, copiar, compartir y la tachita
export function cartaPaper(p, sinQuitar) {
  const d = jsonDe(p.datos, {}), lug = jsonDe(p.lugares, []);
  const foto = p.imagen ? `<div class="p-foto"><img src="${imgPaper(p)}" alt="" loading="lazy" decoding="async">${moneda(p)}</div>` : `<div class="p-foto p-sin" style="--tono:${tonoDe(p.id)}"><span>${p.orden || ""}</span>${moneda(p)}</div>`;
  const ins = [insigniaDinero(p), p.mexico ? '<span class="p-ins mx">México</span>' : "", p.trozos ? `<span class="p-ins si">${p.estado === "listo" ? "Completo en español" : "Completo en camino"}</span>` : ""].join("");
  const titulo = p.titulo || p.titulo_orig, n = p.canal === "top" && p.orden ? `<b class="p-n">#${p.orden}</b>` : "";
  return `<article class="s-nota p-carta p-papers" data-id="${esc(p.id)}" data-area="${esc(p.area || "")}" data-mx="${p.mexico ? 1 : 0}" data-orden="${p.orden || 0}">
  <a class="p-liga" href="/papers/${esc(p.id)}">
  ${foto}
  <div class="p-tx">
    <div class="u-cab"><span class="u-que">${n}<span>${esc(p.revista || "")}</span></span><span class="u-donde"><b>${esc(p.area || "")}</b><span>${d.minutos || 5} min</span></span></div>
    <h2>${esc(titulo)}</h2>
    <p class="u-frase">${esc(sinMarcas(d.frase || p.porque || ""))}</p>
    <p class="p-lug">${esc(lug.join(" · "))}${p.otros && lug.length ? ` <small>y ${cifra(p.otros)} más</small>` : ""}</p>
    <p class="p-insignias">${ins}</p>
  </div></a>
  <div class="pie p-pie"><a class="leer" href="/papers/${esc(p.id)}">Leer completo</a><span class="esp"></span><button type="button" class="icono gusta" data-acc="fav" title="Favorito" aria-label="Guardar en favoritos">${ICONO.corazon}</button><button type="button" class="icono" data-acc="copiar" title="Copiar la liga" aria-label="Copiar la liga">${ICONO.liga}</button><button type="button" class="icono" data-acc="compartir" title="Compartir" aria-label="Compartir">${ICONO.compartir}</button></div>
  ${sinQuitar ? "" : `<button type="button" class="quitar" data-acc="quitar" title="No me interesa" aria-label="No me interesa: quitar este paper">${ICONO.tacha}</button>`}
</article>`;
}
// /papers/fichas?ids=a,b: las fichas de unos papers (para sus favoritos)
export async function fichasPapers(env, url) {
  const ids = String(url.searchParams.get("ids") || "").split(",").filter((x) => /^[a-z0-9-]{3,130}$/.test(x)).slice(0, 200);
  if (!ids.length) return new Response("", { headers: { "content-type": "text/html; charset=utf-8" } });
  const r = await env.DB.prepare(`SELECT * FROM papers WHERE id IN (SELECT value FROM json_each(?)) AND ${LISTOS}`).bind(JSON.stringify(ids)).all().then((x) => x.results).catch(() => []);
  const por = new Map(r.map((p) => [p.id, p]));
  return new Response(ids.map((id) => por.get(id)).filter(Boolean).map((p) => cartaPaper(p)).join(""), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
export function filaPaper(p) {
  const lug = jsonDe(p.lugares, []);
  return `<li class="p-fila"><a href="/papers/${esc(p.id)}">
    <b class="p-n">${p.canal === "top" && p.orden ? "#" + p.orden : `<small>${esc(mesCorto(p.fecha))}</small>`}</b>
    ${p.imagen ? `<img src="${imgPaper(p)}" alt="" loading="lazy" decoding="async">` : `<span class="p-mini" style="--tono:${tonoDe(p.id)}"></span>`}
    <span class="p-fila-tx"><strong>${esc(p.titulo || p.titulo_orig)}</strong><small>${esc(p.revista || "")}${p.area ? " · " + esc(p.area) : ""}${lug.length ? " · " + esc(lug.slice(0, 2).join(", ")) : ""}${p.mexico ? ' · <em class="p-mx">México</em>' : ""}</small></span>
  </a></li>`;
}

export async function directorioPapers(req, env, url, claro) {
  const db = env.DB, tope = visibleHasta();
  const dias = await db.prepare("SELECT dia, revisados, elegidos FROM papers_dias WHERE estado = 'listo' AND dia <= ? ORDER BY dia DESC LIMIT 14").bind(tope).all().then((x) => x.results).catch(() => []);
  const pide = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("dia") || "") ? url.searchParams.get("dia") : "";
  const ed = dias.find((x) => x.dia === pide) || dias[0];
  const papers = ed ? await db.prepare(`SELECT * FROM papers WHERE dia = ? AND canal = 'top' AND ${LISTOS} ORDER BY orden`).bind(ed.dia).all().then((x) => x.results).catch(() => []) : [];
  const faltan = ed ? (await db.prepare("SELECT COUNT(*) AS n FROM papers WHERE dia = ? AND canal = 'top' AND estado = 'elegido'").bind(ed.dia).first().catch(() => null))?.n || 0 : 0;
  const favoritas = url.searchParams.get("ver") === "favoritas";
  const cuantos = new Map((await db.prepare(`SELECT dia, COUNT(*) AS n FROM papers WHERE canal = 'top' AND dia >= ? AND ${LISTOS} GROUP BY dia`).bind(dias.at(-1)?.dia || tope).all().then((x) => x.results).catch(() => [])).map((x) => [x.dia, x.n]));
  // RLR · el mismo menú de Noticias: las categorías (se prenden y se apagan, y se quedan) y los días, cada uno con sus papers
  const hoyMx = diaMx(), ayerMx = diaMx(Date.now() - 864e5);
  const nombreDia = (x) => x === hoyMx ? "Hoy" : x === ayerMx ? "Ayer" : ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"][new Date(x + "T12:00:00Z").getUTCDay()] + " " + Number(x.slice(8));
  const chip = (attr, texto, on) => `<button type="button" ${attr} aria-pressed="${on ? "true" : "false"}"${on ? ' class="on"' : ""}>${esc(texto)}</button>`;
  const dentro = !papers.length ? "" : `<nav class="temas" id="temas" aria-label="Categorías">${chip("data-todo", "Todo", true)}${chip("data-mx", "México")}${AREAS.map((a) => chip(`data-area="${esc(a)}"`, a)).join("")}</nav>
    <nav class="lotes${dias.length > 3 ? " muchos" : ""}" id="lotes" aria-label="Los papers de cada día">${dias.map((x) => { const n = cuantos.get(x.dia) || 0, on = !favoritas && x.dia === ed?.dia; return `<a${on ? ' class="on" aria-current="page"' : ""} href="/papers${x.dia === dias[0].dia ? "" : "?dia=" + x.dia}"><b>${esc(nombreDia(x.dia))}</b><small>${cifra(n)} ${n === 1 ? "paper" : "papers"}</small></a>`; }).join("")}</nav>`;
  const cuerpo = `<section class="p-cabeza">
    <div><h1>${favoritas ? "Tus papers favoritos" : "Los papers más importantes del día"}</h1>${ed && !favoritas ? `<p class="p-fecha">${esc(diaPaper(ed.dia))}</p>` : ""}</div>
  </section>
  ${faltan && !favoritas ? `<p class="s-cuenta p-prep">Se están leyendo ${cifra(faltan)} ${faltan === 1 ? "paper más" : "papers más"}; aparecen aquí en cuanto quedan listos.</p>` : ""}
  <div class="p-lista u-rejilla" id="p-feed" data-dia="${favoritas ? "" : esc(ed?.dia || "")}"${favoritas ? " data-favoritas" : ""}>${favoritas ? '<p class="s-cuenta">Buscando tus favoritos…</p>' : papers.map((p) => cartaPaper(p)).join("") || `<p class="s-cuenta">La edición de hoy sale a las 6 de la mañana (hora de México).</p>`}</div>
  <p class="s-cuenta p-nada" id="p-nada" hidden>Con esas categorías no hay papers${favoritas ? " en tus favoritos" : " en este día"}. <button type="button" class="boton" data-acc="todas">Ver todas</button></p>
  <div class="aviso" id="p-aviso" role="status" hidden></div>
  <section class="s-bloque p-como" aria-labelledby="p-como">
    <h2 class="s-h2" id="p-como">Cómo se hace</h2>
    <p class="s-cuenta">Cada mañana se revisan los papers que publicaron en revistas científicas los 15 lugares que más ciencia de alta calidad producen en el mundo (Nature Index 2026) y los principales centros de México${ed?.revisados ? ` (para esta edición, ${cifra(ed.revisados)})` : ""}. El editor (IA) califica cada uno por su repercusión probable y deja los 100 más altos. Los 10 primeros son los mismos para todos; los otros 90 se acomodan según lo que a ti te interesa. Cada paper se reinterpreta en español: la misma idea, más clara, con las ideas clave en negritas y siempre con la cita del original. Las imágenes las hacemos con IA a partir del paper. Sale todos los días a las 6 de la mañana.</p>
    <nav class="s-chips p-mas" aria-label="Más de Papers"><a class="s-chip s-chip-dinero" href="/papers/monetizables"><span class="p-moneda muy">$</span>Monetizables</a><a class="s-chip" href="/papers/mexico">Ciencia de México</a><a class="s-chip" href="/papers/lugares">Universidades y centros</a><a class="s-chip" href="/papers/temas">Temas</a><a class="s-chip" href="/papers/archivo">Archivo</a></nav>
  </section>
  <script src="/papers-lector.js?v=11" defer></script>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Papers · los 100 más importantes del día", url: BASE + "/papers", inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" },
    mainEntity: { "@type": "ItemList", itemListElement: papers.slice(0, 100).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: BASE + "/papers/" + p.id, name: p.titulo || p.titulo_orig })) } };
  return new Response(pagina({ titulo: "Papers · los 100 más importantes del día, en español · Noticias CapitalTorreon", descripcion: "Los 100 papers científicos más importantes del día de Harvard, Stanford, Max Planck, Tsinghua, la UNAM y más, reinterpretados en español con las ideas clave en negritas.",
    canonica: BASE + "/papers", robots: pide || favoritas ? NO_INDEXAR : INDEXAR, migas: [["Papers", BASE + "/papers"]], claro, cuerpo, ld, modo: "papers", menu: { ver: favoritas ? "favoritas" : "dia", dentro } }), { headers: cabeceras() });
}

// Las imágenes: /papers/img/<id>[-k].jpg (las nuestras), /papers/fig/<id>-<k> (figuras del paper) y /papers/voz/<id>.mp3 (apagado)
export async function imagenPaper(env, url) {
  const m = url.pathname.match(/^\/papers\/(img|fig|voz|logo)\/([a-z0-9-]{3,130})(?:\.(?:jpg|mp3|webp))?$/);
  if (!m || (m[1] === "voz" && !AUDIO_PAPERS)) return new Response("no", { status: 404 });
  const llave = m[1] === "img" ? llaveImagen(m[2]) : m[1] === "fig" ? "papers/fig/" + m[2] : m[1] === "logo" ? "papers/logo/" + m[2] + ".webp" : llaveVoz(m[2]);
  const o = await env.FOTOS.get(llave).catch(() => null);
  if (!o) return new Response("no", { status: 404 });
  // RLR · nuestras ilustraciones llevan la marca chiquita abajo a la izquierda (las figuras del paper son de sus autores: no se tocan)
  if (m[1] === "img" && o.customMetadata?.marca !== MARCA) { const r = await conMarca(env, llave, o); return new Response(r.b, { headers: { "content-type": r.tipo, "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*", "x-marca": String(r.por || "").replace(/[^\x20-\x7e]/g, "") } }); }
  return new Response(o.body, { headers: { "content-type": o.httpMetadata?.contentType || "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" } });
}

// RLR · La portada del paper; si varias IA la interpretaron, un carrusel que se desliza a la derecha con el nombre de quién hizo cada una
const ORDEN_IA = ["mj", "oa", "nb"];
function figuraPaper(p, d) {
  const pie = (d.imagenes || [])[0]?.pie || "", alt = esc(sinMarcas(pie) || "Ilustración del paper");
  const nota = `${esc(pie)}<span>${pie ? " · " : ""}Ilustración hecha con IA a partir del paper; no es una figura del paper.</span>`;
  let otras = []; try { otras = JSON.parse(p.interpretaciones || "[]"); } catch {}
  otras = ORDEN_IA.map((k) => otras.find((x) => x.ia === k)).filter(Boolean);
  if (!otras.length) return `<figure class="p-figura"><img src="${imgPaper(p)}" alt="${alt}" decoding="async"><figcaption>${nota}</figcaption></figure>`;
  const sello = (k) => `<span class="p-qia p-qia-${k}"><b>${esc(IAS[k].nombre)}</b><small>${esc(IAS[k].de)}</small></span>`;
  const lam = [["flux", imgPaper(p)], ...otras.map((x) => [x.ia, imgPaper(p, x.ia)])];
  return `<figure class="p-figura p-carrusel"><div class="p-car" tabindex="0" aria-label="La misma idea interpretada por ${lam.length} inteligencias artificiales; desliza a la derecha">${lam.map(([k, src], i) => `<div class="p-lam"><img src="${src}" alt="${alt} · ${esc(IAS[k].nombre)}" ${i ? 'loading="lazy" ' : ""}decoding="async">${sello(k)}</div>`).join("")}</div><div class="p-car-pie"><span>${lam.length} IA · la misma idea · desliza →</span><span class="p-car-pts">${lam.map((_, i) => `<i${i ? "" : ' class="si"'}></i>`).join("")}</span></div><figcaption>${nota}</figcaption><script>(()=>{const c=document.currentScript.parentNode,r=c.querySelector('.p-car'),ps=c.querySelectorAll('.p-car-pts i');r.addEventListener('scroll',()=>{const k=Math.round(r.scrollLeft/r.clientWidth);ps.forEach((x,j)=>x.classList.toggle('si',j===k))},{passive:true})})()</script></figure>`;
}

const recortaTxt = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
// RLR · Lo que teje cada paper con los demás: en qué se apoya (escritos aquí), su bibliografía completa (a nuestra página
// si ya la tenemos o al original), los nuestros que lo citan y, hasta abajo, hasta 3 videos que de verdad valen la pena
function tejido(p, base, apoyos, citas, citanlo, videos, podcast, escritas) {
  const t = p.titulo || p.titulo_orig, sec = [];
  if (apoyos.length) sec.push(`<section class="s-bloque p-tejido">${tituloSeccion("se-apoya", "En qué se apoya", base, t + " · en qué se apoya")}<p class="s-cuenta">Papers que cita y que ayudan a entenderlo, también explicados en español.</p>${caja("apoya", p.id, escritas, `<div class="p-lista u-rejilla">${apoyos.map((x) => cartaPaper(x, true)).join("")}</div>`, { p: "a" })}</section>`);
  if (citas.length) {
    const fila = (c) => `<li><a href="${c.nuestro ? "/papers/" + esc(c.nuestro) : "https://doi.org/" + esc(c.doi)}"${c.nuestro ? "" : ' target="_blank" rel="noopener"'}><span class="p-bib-n">${c.n}</span><span class="p-bib-tx"><strong>${esc(c.nuestro && c.t_es ? c.t_es : c.titulo || c.doi)}</strong><small>${[c.autores, c.anio, c.revista].filter(Boolean).map(esc).join(" · ")}</small></span>${c.nuestro ? '<em class="p-bib-aqui">En español</em>' : '<em class="p-bib-fuera">Original ↗</em>'}</a></li>`;
    const aqui = citas.filter((c) => c.nuestro).length;
    sec.push(`<section class="s-bloque p-tejido">${tituloSeccion("bibliografia", "Lo que cita", base, t + " · su bibliografía")}<p class="s-cuenta">${cifra(citas.length)} ${citas.length === 1 ? "referencia" : "referencias"}${aqui ? `; ${cifra(aqui)} ${aqui === 1 ? "ya está explicada" : "ya están explicadas"} en español aquí` : ""}. Las demás te llevan al original.</p><ol class="p-bib">${citas.slice(0, 12).map(fila).join("")}</ol>${citas.length > 12 ? `<details class="p-bib-mas"><summary>Ver las ${cifra(citas.length - 12)} restantes</summary><ol class="p-bib" start="13">${citas.slice(12).map(fila).join("")}</ol></details>` : ""}</section>`);
  }
  if (citanlo.length) sec.push(`<section class="s-bloque p-tejido">${tituloSeccion("lo-citan", "Lo citan aquí", base, t + " · quién lo cita")}<p class="s-cuenta">Papers explicados aquí que se apoyan en este.</p>${caja("citan", p.id, citanlo.length, `<div class="p-lista u-rejilla">${citanlo.slice(0, 6).map((x) => cartaPaper(x, true)).join("")}</div>`, { p: "c" })}</section>`);
  const IDIOMA = { es: "Español", en: "Inglés", zh: "Chino", de: "Alemán", fr: "Francés", ja: "Japonés", pt: "Portugués", ko: "Coreano", it: "Italiano", ru: "Ruso" };
  if (videos.length) sec.push(`<section class="s-bloque p-tejido">${tituloSeccion("videos", videos.length === 1 ? "Un video que vale la pena" : "Videos que valen la pena", base, t + " · videos")}<div class="p-videos">${videos.map((v) => `<figure class="p-video"><button type="button" class="p-video-play" data-v="${esc(v.id)}" data-t="${esc(v.titulo)}" aria-label="Ver el video: ${esc(v.titulo)}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" decoding="async"><span class="p-video-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span></button><figcaption><strong>${esc(v.titulo)}</strong><small>${esc(v.canal)} · ${v.min} min${v.idioma ? " · " + esc(IDIOMA[String(v.idioma).slice(0, 2)] || v.idioma) : ""} · <a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">Verlo en YouTube ↗</a></small>${v.porque ? `<p>${esc(v.porque)}</p>` : ""}</figcaption></figure>`).join("")}</div></section>`);
  if (podcast?.audio) sec.push(`<section class="s-bloque p-tejido">${tituloSeccion("podcast", "Un podcast sobre esto", base, t + " · podcast")}<figure class="p-podcast"><figcaption><small>${esc(podcast.show)}${podcast.fecha ? " · " + esc(fechaDia(podcast.fecha)) : ""}${podcast.min ? ` · ${podcast.min} min` : ""}${podcast.idioma ? " · " + esc(IDIOMA[String(podcast.idioma).slice(0, 2)] || podcast.idioma) : ""}</small><strong>${esc(podcast.titulo)}</strong>${podcast.porque ? `<p>${esc(podcast.porque)}</p>` : ""}</figcaption><audio controls preload="none" src="${esc(podcast.audio)}"></audio>${podcast.url ? `<a class="p-podcast-ir" href="${esc(podcast.url)}" target="_blank" rel="noopener">Ver el episodio en Apple Podcasts ↗</a>` : ""}</figure></section>`);
  return sec.join("");
}

export async function sitioPaper(req, env, ctx, url, claro) {
  const id = decodeURIComponent(url.pathname.slice(8)).toLowerCase().replace(/\/+$/, "");
  if (!/^[a-z0-9-]{3,120}$/.test(id)) return null;
  const p = await env.DB.prepare(`SELECT * FROM papers WHERE id = ? AND ${LISTOS} AND dia <= ?`).bind(id, visibleHasta()).first().catch(() => null);
  if (!p) return null;
  ctx.waitUntil(env.DB.prepare("UPDATE papers SET vistas = vistas + 1 WHERE id = ?").bind(id).run().catch(() => {}));
  // El tejido: lo que cita (ligado a nuestra página si ya la tenemos) y los nuestros que lo citan a él
  const [citas, citanlo] = await Promise.all([
    env.DB.prepare(`SELECT c.n, c.doi, c.titulo, c.autores, c.anio, c.revista, c.elegida, n.id AS nuestro, n.titulo AS t_es FROM papers_citas c LEFT JOIN papers n ON n.doi = c.doi AND n.${LISTOS} AND n.dia <= ? WHERE c.paper = ? ORDER BY c.n LIMIT 150`).bind(visibleHasta(), id).all().then((x) => x.results).catch(() => []),
    p.doi ? env.DB.prepare(`SELECT p.* FROM papers_citas c JOIN papers p ON p.id = c.paper WHERE c.doi = ? AND p.${LISTOS} AND p.dia <= ? ORDER BY p.canal = 'top' DESC, p.dia DESC LIMIT 12`).bind(p.doi, visibleHasta()).all().then((x) => x.results).catch(() => []) : [],
  ]);
  // Quién lo firma y qué más tienen aquí sus autores
  const [firmantes, deSusAutores] = await Promise.all([
    env.DB.prepare("SELECT slug, nombre, orden FROM papers_autores WHERE paper = ? ORDER BY orden").bind(id).all().then((x) => x.results).catch(() => []),
    env.DB.prepare(`SELECT p.*, COUNT(*) AS juntos FROM papers_autores a JOIN papers_autores b ON b.slug = a.slug AND b.paper <> a.paper JOIN papers p ON p.id = b.paper WHERE a.paper = ? AND p.${LISTOS} AND p.dia <= ? GROUP BY p.id ORDER BY juntos DESC, p.canal = 'top' DESC, p.dia DESC LIMIT 6`).bind(id, visibleHasta()).all().then((x) => x.results).catch(() => []),
  ]);
  const enNotas = await cruces().then((C) => C.notasDePaper(env.DB, id));   // las noticias que cuentan este mismo estudio
  const nFirmas = await cuentaAutores(env.DB, firmantes.map((a) => a.slug));
  const vistosIds = new Set(), escritas = [];
  for (const c of citas) if (c.nuestro && !vistosIds.has(c.nuestro)) { vistosIds.add(c.nuestro); escritas.push(c.nuestro); }
  const apoyos = escritas.length ? await env.DB.prepare(`SELECT * FROM papers WHERE id IN (${escritas.slice(0, 12).map(() => "?").join(",")})`).bind(...escritas.slice(0, 12)).all().then((x) => x.results).catch(() => []) : [];
  const videos = jsonDe(p.videos, []);
  const d = jsonDe(p.datos, {}), lug = jsonDe(p.lugares, []), autores = jsonDe(p.autores, []), trad = jsonDe(p.traduccion, []);
  const extras = jsonDe(p.imagenes, []), figuras = jsonDe(p.figuras, []).filter((f) => Number.isInteger(f.k)), temas = jsonDe(p.etiquetas, []), claves = jsonDe(p.claves, []);
  const canonica = BASE + "/papers/" + id, original = p.doi ? "https://doi.org/" + p.doi : p.landing;
  const firmas = autores.length ? autores.slice(0, 6).map((n) => { const u = ligaAutor(n); return u ? `<a href="${u}">${esc(n)}</a>` : esc(n); }).join(", ") + (p.n_autores > 6 ? ` y ${cifra(p.n_autores - 6)} más` : "") : "";
  const lic = String(p.licencia || "").toUpperCase();
  const imgExtra = (x) => `<figure class="p-figura p-extra"><img src="${imgPaper(p, x.k)}" alt="${esc(x.pie || "Ilustración que explica el paper")}" loading="lazy" decoding="async"><figcaption>${esc(x.pie || "")}<span> · Ilustración hecha con IA</span></figcaption></figure>`;
  // La lectura: secciones con sus ideas ancla en negritas; las imágenes que explican van entre secciones
  const lectura = (d.lectura || []).map((s, i) => `<section class="p-sec"><h2>${esc(s.titulo)}</h2>${s.parrafos.map((x) => `<p>${negritas(x)}</p>`).join("")}</section>${i === 0 && extras[0] ? imgExtra(extras[0]) : ""}${i === 2 && extras[1] ? imgExtra(extras[1]) : ""}`).join("")
    + (d.lectura?.length < 3 ? extras.slice(d.lectura.length >= 1 ? 1 : 0).map(imgExtra).join("") : "");
  // Lo de antes (las primeras ediciones): se sigue viendo
  const viejo = !d.lectura ? [["El problema", d.problema], ["Qué hicieron", d.metodo], ["Por qué importa", d.importa], ["Lo que falta", d.limites]].filter(([, x]) => x).map(([t, x]) => `<section class="p-sec"><h2>${t}</h2><p>${esc(x)}</p></section>`).join("") : "";
  const clave = d.clave?.length ? d.clave : d.hallazgos || [];
  const galeria = figuras.length ? `<section class="p-figs" aria-labelledby="p-figs"><h2 id="p-figs">Figuras del paper</h2><p class="p-nota">Las figuras originales, en alta calidad: tócalas para verlas completas y hacer zoom. Licencia ${esc(lic)}; crédito a sus autores y a ${esc(p.revista || "la revista")}.</p>
    <div class="p-galeria">${figuras.map((f) => `<figure><a href="/papers/fig/${p.id}-${f.k}" target="_blank" rel="noopener"><img src="/papers/fig/${p.id}-${f.k}" alt="${esc(f.n || "Figura")} del paper" loading="lazy" decoding="async"></a><figcaption><b>${esc(f.n || "Figura")}.</b> ${esc(f.pie || "")}</figcaption></figure>`).join("")}</div></section>` : "";
  let completo = "";
  if (trad.length) completo = `<section class="p-completo" aria-labelledby="p-comp">
      <h2 id="p-comp">El paper completo, reescrito en español</h2>
      <p class="p-nota">Versión en español, reescrita y simplificada con IA (no es traducción literal), de «${esc(p.titulo_orig)}», de ${firmas || "sus autores"}, publicado en ${esc(p.revista || "la revista")}${p.doi ? ` (doi: ${esc(p.doi)})` : ""} con licencia ${esc(lic)}, que permite adaptarlo citando el original. Las fórmulas complejas, tablas y referencias están en el original; para citarlo, usa el original.${p.estado !== "listo" ? ` <b>Van ${cifra(p.hecho)} de ${cifra(p.trozos)} partes; el resto se agrega solo.</b>` : ""}</p>
      <div class="p-texto">${trad.map((b) => b.t === "h" ? `<h3>${esc(sinMarcas(b.x))}</h3>` : `<p>${negritas(b.x)}</p>`).join("")}</div>
    </section>`;
  else if (p.trozos) completo = `<section class="p-completo"><h2>El paper completo, reescrito en español</h2><p class="p-nota">Se está reescribiendo (su licencia ${esc(lic)} lo permite). Aparece aquí en unos minutos.</p></section>`;
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/">Noticias</a><i>›</i><a href="/papers">Papers</a><i>›</i>${p.canal === "top" ? `<span>${esc(diaCorto(p.dia))} · #${p.orden}</span>` : p.canal === "cita" && citanlo[0] ? `<a href="/papers/${esc(citanlo[0].id)}">Lo cita: ${esc(recortaTxt(citanlo[0].titulo || citanlo[0].titulo_orig, 48))}</a>` : (() => { const l = lug.find((x) => LUGAR.get(lugarSlug(x))?.pais === "mx") || lug[0]; return l ? `<a href="/papers/lugares/${lugarSlug(l)}">${esc(l)}</a>` : "<span>México</span>"; })()}</nav>
  <article class="p-lectura" data-lee="paper:${esc(p.id)}">
    <header class="p-cab">
      <p class="s-meta"><span>${esc(p.revista || "")}</span>${p.fecha ? `<i>·</i><time datetime="${esc(p.fecha)}">${esc(fechaDia(p.fecha))}</time>` : ""}${p.area ? `<i>·</i><span>${esc(p.area)}</span>` : ""}<i>·</i><span>${d.minutos || 5} min de lectura</span></p>
      <h1>${esc(p.titulo || p.titulo_orig)}</h1>
      ${p.dinero_nivel > 0 ? `<p class="p-dinero-marca"><a href="#p-dinero">${insigniaDinero(p)}</a></p>` : ""}
      <div class="s-arriba">${avisameVarios([...firmantes.slice(0, 3).map((a) => ({ tipo: "autor", clave: a.slug, nombre: a.nombre })), ...lug.filter((l) => LUGAR.has(lugarSlug(l))).slice(0, 2).map((l) => ({ tipo: "lugar", clave: lugarSlug(l), nombre: l })), ...temas.filter((t) => TEMAS_PAPERS[t]).slice(0, 2).map((t) => ({ tipo: "ptema", clave: t, nombre: TEMAS_PAPERS[t] }))])}${tresIconos("papers", p.id, canonica, p.titulo || p.titulo_orig)}</div>
      <p class="p-orig" lang="en">${esc(p.titulo_orig)}</p>
      ${firmas ? `<p class="p-firmas">${firmas}</p>` : ""}
      ${lug.length ? `<p class="p-lugares">${chipsLugares(lug)}${p.otros ? `<small>y ${cifra(p.otros)} ${p.otros === 1 ? "institución más" : "instituciones más"}</small>` : ""}</p>` : ""}
    </header>
    ${p.imagen ? figuraPaper(p, d) : ""}
    ${d.frase ? `<p class="p-frase">${negritas(d.frase)}</p>` : ""}
    ${p.porque && p.canal !== "top" ? `<p class="p-porque">${esc(p.porque)}</p>` : ""}
    ${p.porque && p.canal === "top" ? `<p class="p-porque"><b>#${p.orden} de ${esc(diaCorto(p.dia).toLowerCase() === "hoy" ? "hoy" : diaCorto(p.dia))}${p.puntos ? ` · ${p.puntos} de 100` : ""}.</b> ${esc(p.porque)}</p>` : ""}
    ${seccionDinero(p)}
    ${clave.length ? `<section class="p-esencial"><h2>Lo esencial</h2><ul>${clave.map((x) => `<li>${negritas(x)}</li>`).join("")}</ul></section>` : ""}
    ${lectura || viejo}
    ${galeria}
    ${d.glosario?.length ? `<section class="p-sec"><h2>Palabras que conviene saber</h2><dl class="p-glosario">${d.glosario.map((g) => `<div><dt>${esc(g.t)}</dt><dd>${esc(g.d)}</dd></div>`).join("")}</dl></section>` : ""}
    ${temas.length || claves.length ? `<p class="p-etiquetas">${chipsTemas(temas)}${claves.map((c) => `<span class="p-clave">#${esc(c)}</span>`).join("")}</p>` : ""}${saltosPaper(temas.filter((t) => TEMAS_PAPERS[t]))}
    <section class="p-cita" aria-labelledby="p-cita"><h2 id="p-cita">El original</h2>
      <p class="p-nota">Esto es una reinterpretación en español, hecha con IA${d.completo ? ` a partir del paper completo (leído en ${esc(d.fuente || "su versión abierta")})` : " a partir del resumen del paper"}; no es una traducción. Lo que vale es el original:</p>
      <blockquote class="p-ref" id="p-ref">${esc(citaDe(p, autores))}</blockquote>
      <div class="s-acciones p-acciones">
        ${tresIconos("papers", p.id, canonica, p.titulo || p.titulo_orig)}
        ${original ? `<a class="boton principal" href="${esc(original)}" target="_blank" rel="noopener">Leer el original</a>` : ""}
        ${p.pdf ? `<a class="boton" href="${esc(p.pdf)}" target="_blank" rel="noopener">PDF abierto</a>` : ""}
        ${botonHoja("paper", p.id)}
        <button type="button" class="boton p-copia">Copiar la cita</button>
        <button type="button" class="boton s-insertar" data-u="${BASE}/insertar/paper/${esc(p.id)}" data-t="${esc(p.titulo || p.titulo_orig)}">Insertar</button>
        ${AUDIO_PAPERS ? `<audio class="p-audio" controls preload="none" src="/papers/voz/${p.id}.mp3"></audio>` : ""}
      </div>
    </section>
    ${completo}${trad.length ? `<div class="s-fila-hoja">${tresIconos("papers", p.id, canonica, p.titulo || p.titulo_orig)}${botonHoja("paper", p.id)}</div>` : ""}
    ${mandar(canonica, p.titulo || p.titulo_orig)}
  </article>${TRES_JS}
  ${enNotas}
  ${firmantes.length ? `<section class="s-bloque p-tejido">${tituloSeccion("autores", firmantes.length === 1 ? "Quién lo firma" : "Quiénes lo firman", canonica, (p.titulo || p.titulo_orig) + " · sus autores")}<p class="s-cuenta">${p.n_autores > firmantes.length ? `Los primeros ${cifra(firmantes.length)} de ${cifra(p.n_autores)} autores. ` : ""}Pícale a cada uno para ver sus papers aquí.</p><ul class="p-autores-lista">${firmantes.map((a) => `<li>${chipAutor({ ...a, n: nFirmas.get(a.slug) || 1, extra: a.orden === 0 ? "Primer autor" : "" })}</li>`).join("")}</ul></section>` : ""}
  ${deSusAutores.length ? `<section class="s-bloque p-tejido">${tituloSeccion("de-sus-autores", "Más de sus autores", canonica, (p.titulo || p.titulo_orig) + " · más de sus autores")}${caja("firman", p.id, deSusAutores.length, `<div class="p-lista u-rejilla">${deSusAutores.map((x) => cartaPaper(x, true)).join("")}</div>`, { p: "f" })}</section>` : ""}
  ${tejido(p, canonica, apoyos, citas, citanlo, videos, jsonDe(p.podcast, null), escritas.length)}
  <div class="s-aviso" role="status" hidden></div><div class="aviso" id="p-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>
  <script>/* RLR · el video se carga solo cuando lo pican */document.querySelectorAll(".p-video-play").forEach(function(b){b.onclick=function(){var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+b.dataset.v+"?autoplay=1&rel=0";f.title=b.dataset.t;f.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";f.allowFullscreen=true;f.loading="lazy";b.replaceWith(f)}})</script>
  ${apoyos.length || citanlo.length || deSusAutores.length ? '<script src="/papers-lector.js?v=11" defer></script>' : ""}
  <script>/* RLR · compartir y copiar la cita */(function(){var a=document.querySelector(".s-aviso");function av(t){a.textContent=t;a.hidden=false;setTimeout(function(){a.hidden=true},1800)}document.querySelectorAll(".p-comp").forEach(function(b){b.onclick=function(){var u=b.dataset.u,t=b.dataset.t;if(navigator.share){navigator.share({title:t,url:u}).catch(function(){});return}navigator.clipboard.writeText(u).then(function(){av("Liga copiada")})}});var c=document.querySelector(".p-copia");if(c)c.onclick=function(){navigator.clipboard.writeText(document.getElementById("p-ref").textContent).then(function(){av("Cita copiada")})}})()</script>`;
  const ld = { "@context": "https://schema.org", "@type": "ScholarlyArticle", "@id": canonica, url: canonica, headline: p.titulo || p.titulo_orig, alternativeHeadline: p.titulo_orig, inLanguage: "es-MX",
    ...(p.fecha ? { datePublished: p.fecha } : {}), ...(original ? { isBasedOn: original } : {}), ...(p.revista ? { publisher: { "@type": "Organization", name: p.revista } } : {}),
    author: autores.slice(0, 12).map((n) => ({ "@type": "Person", name: n, ...(ligaAutor(n) ? { url: BASE + ligaAutor(n) } : {}) })), ...(p.imagen ? { image: BASE + imgPaper(p) } : {}), ...(d.frase ? { abstract: sinMarcas(d.frase) } : {}),
    ...(claves.length ? { keywords: claves.join(", ") } : {}), ...(lug.length ? { sourceOrganization: lug.map((x) => ({ "@type": LUGAR.get(lugarSlug(x))?.pais === "mx" ? "CollegeOrUniversity" : "ResearchOrganization", name: LUGAR.get(lugarSlug(x))?.completo || x, url: BASE + "/papers/lugares/" + lugarSlug(x) })) } : {}),
    ...(temas.length ? { about: temas.filter((t) => TEMAS_PAPERS[t]).map((t) => ({ "@type": "Thing", name: TEMAS_PAPERS[t] })) } : {}), isPartOf: { "@id": BASE + "/#sitio" },
    ...(citas.length ? { citation: citas.slice(0, 40).map((c) => ({ "@type": "ScholarlyArticle", ...(c.titulo ? { name: c.titulo } : {}), url: c.nuestro ? BASE + "/papers/" + c.nuestro : "https://doi.org/" + c.doi, sameAs: "https://doi.org/" + c.doi })) } : {}) };
  return new Response(pagina({ titulo: `${p.titulo || p.titulo_orig} · explicado en español · Papers`, descripcion: sinMarcas(d.frase) || p.porque || p.titulo_orig, canonica, robots: INDEXAR, tipo: "article",
    migas: [["Papers", BASE + "/papers"], [p.titulo || p.titulo_orig, canonica]], claro, cuerpo, ld, modo: "papers", imagen: `${BASE}/og/p/${p.id}.jpg?v=1`,
    cabeza: `<link rel="alternate" type="application/json+oembed" href="${BASE}/oembed?url=${encodeURIComponent(canonica)}&amp;format=json" title="${esc(p.titulo || p.titulo_orig)}">` }), { headers: cabeceras() });
}

// /papers/lugares y /papers/lugares/<lugar>: los top papers de cada universidad o centro y todo lo suyo en el archivo
export async function lugaresPapers(req, env, url, claro) {
  const db = env.DB, tope = visibleHasta();
  const s = decodeURIComponent(url.pathname.replace(/^\/papers\/lugares\/?/, "")).replace(/\/+$/, "");
  if (!s) {
    const [arch, top] = await Promise.all([
      db.prepare("SELECT lugar, COUNT(*) AS n FROM papers_lugar GROUP BY lugar").all().then((x) => x.results).catch(() => []),
      db.prepare(`SELECT j.value AS nombre, COUNT(*) AS n FROM papers p, json_each(p.lugares) j WHERE p.${LISTOS} AND p.dia <= ? GROUP BY j.value`).bind(tope).all().then((x) => x.results).catch(() => []),
    ]);
    const nArch = new Map(arch.map((x) => [x.lugar, x.n])), nTop = new Map(top.map((x) => [lugarSlug(x.nombre), x.n]));
    const fila = ([, nombre, , , pais]) => { const k = lugarSlug(nombre); return `<li class="p-lugar"><a href="/papers/lugares/${k}">${logoLugar(k, nombre, true)}<span><strong>${esc(nombre)}</strong><small>${cifra(nTop.get(k) || 0)} explicados · ${cifra(nArch.get(k) || 0)} en el archivo</small></span></a></li>`; };
    const base = BASE + "/papers/lugares";
    const cuerpo = `<section class="s-hero"><h1>Universidades y centros</h1><p>Cada lugar con sus papers: los que han quedado entre los 100 del día, reinterpretados, y todo lo que se ha revisado suyo, en el archivo.</p>${accionesPagina(base, "Papers de universidades y centros, en español")}</section>
    ${tituloSeccion("mexico", "México", base, "Papers de las universidades y centros de México")}<p class="s-cuenta"><a href="/papers/mexico">Ver lo más reciente de México →</a></p><ul class="p-lugares-lista">${LUGARES.filter((l) => l[4] === "mx").map(fila).join("")}</ul>
    ${tituloSeccion("nature-index", "Los 15 que más ciencia de alta calidad producen (Nature Index 2026)", base, "Papers de los 15 lugares que más ciencia producen")}<ul class="p-lugares-lista">${LUGARES.filter((l) => l[4] !== "mx").map(fila).join("")}</ul>
    <div class="s-aviso" role="status" hidden></div><script>${ACCIONES_JS}</script>`;
    return new Response(pagina({ titulo: "Universidades y centros · Papers · Noticias CapitalTorreon", descripcion: "Los mejores papers de Harvard, Stanford, Max Planck, Tsinghua, la UNAM, el IPN, el Cinvestav y más, reinterpretados en español.", canonica: BASE + "/papers/lugares", migas: [["Papers", BASE + "/papers"], ["Universidades y centros", BASE + "/papers/lugares"]], claro, cuerpo, modo: "papers" }), { headers: cabeceras() });
  }
  const l = LUGAR.get(s); if (!l) return null;
  const [web, wd] = FICHA_LUGAR[s] || ["", ""];
  const pag = Math.max(1, Math.min(200, parseInt(url.searchParams.get("p") || "1", 10) || 1)), POR = 60;
  const q = String(url.searchParams.get("q") || "").trim().slice(0, 100), tema = TEMAS_PAPERS[url.searchParams.get("tema")] ? url.searchParams.get("tema") : "";
  const filtro = (q ? " AND (p.titulo LIKE ? OR p.titulo_orig LIKE ?)" : "") + (tema ? " AND p.etiquetas LIKE ?" : ""), fArgs = [...(q ? ["%" + q + "%", "%" + q + "%"] : []), ...(tema ? ['%"' + tema + '"%'] : [])];
  const [suyos, total, enTop, arch, n, todos, firman] = await Promise.all([
    db.prepare(`SELECT p.* FROM papers p, json_each(p.lugares) j WHERE j.value = ? AND p.${LISTOS} AND p.dia <= ?${filtro} ORDER BY p.fecha DESC, p.puntos DESC LIMIT ? OFFSET ?`).bind(l.nombre, tope, ...fArgs, POR + 1, (pag - 1) * POR).all().then((x) => x.results).catch(() => []),
    db.prepare(`SELECT COUNT(*) AS n FROM papers p, json_each(p.lugares) j WHERE j.value = ? AND p.${LISTOS} AND p.dia <= ?${filtro}`).bind(l.nombre, tope, ...fArgs).first().catch(() => null),
    db.prepare(`SELECT p.* FROM papers p, json_each(p.lugares) j WHERE j.value = ? AND p.canal = 'top' AND p.${LISTOS} AND p.dia <= ? ORDER BY p.puntos DESC LIMIT 12`).bind(l.nombre, tope).all().then((x) => x.results).catch(() => []),
    pag === 1 && !q && !tema ? db.prepare("SELECT a.* FROM papers_lugar l JOIN papers_archivo a ON a.clave = l.clave WHERE l.lugar = ? AND a.paper IS NULL ORDER BY a.dia DESC, a.fecha DESC LIMIT 40").bind(s).all().then((x) => x.results).catch(() => []) : [],
    db.prepare("SELECT COUNT(*) AS n FROM papers_lugar WHERE lugar = ?").bind(s).first().catch(() => null),
    db.prepare(`SELECT p.etiquetas FROM papers p, json_each(p.lugares) j WHERE j.value = ? AND p.${LISTOS} AND p.dia <= ?`).bind(l.nombre, tope).all().then((x) => x.results).catch(() => []),
    pag === 1 && !q && !tema ? db.prepare(`SELECT a.slug, MIN(a.nombre) AS nombre, COUNT(*) AS n FROM papers p, json_each(p.lugares) j JOIN papers_autores a ON a.paper = p.id WHERE j.value = ? AND p.${LISTOS} AND p.dia <= ? GROUP BY a.slug HAVING n >= 2 ORDER BY n DESC, nombre LIMIT 16`).bind(l.nombre, tope).all().then((x) => x.results).catch(() => []) : [],
  ]);
  const enNotas = pag === 1 && !q && !tema ? await cruces().then((C) => C.notasDeLugar(db, s, l.nombre)) : "", ccL = String(l.pais || "").toUpperCase();
  const mas = suyos.length > POR, lista = suyos.slice(0, POR), nTot = total?.n || 0, mx = l.pais === "mx", filtrado = !!(q || tema);
  const base = BASE + "/papers/lugares/" + s, canonica = base + (pag > 1 ? "?p=" + pag : "");
  const art = /^(Universidad|Benem|Sociedad|Academia|U\. )/.test(l.completo) ? "la " : /^(Instituto|Centro|Tecnol)/.test(l.completo) ? "el " : "";
  // Sus temas (de todos sus papers): se usan para filtrar aquí mismo, como en la página de cada medio
  const temasDe = {}; for (const p of todos) for (const t of jsonDe(p.etiquetas, [])) if (TEMAS_PAPERS[t]) temasDe[t] = (temasDe[t] || 0) + 1;
  const temasTop = Object.entries(temasDe).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const liga = (extra) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (tema) u.set("tema", tema); for (const [k, v] of Object.entries(extra || {})) v ? u.set(k, v) : u.delete(k); const t = u.toString(); return "/papers/lugares/" + s + (t ? "?" + t : ""); };
  const titulo = papersDe(l.nombre), nTodos = todos.length;
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/papers">Papers</a><i>›</i><a href="/papers/${mx ? "mexico" : "lugares"}">${mx ? "Ciencia de México" : "Universidades y centros"}</a><i>›</i><span>${esc(l.nombre)}</span></nav>
  <section class="p-inst">
    ${logoLugar(s, l.completo)}
    <h1>${esc(titulo)}</h1>
    ${avisame("lugar", s, l.nombre)}
    <p class="p-inst-nombre">${esc(l.completo)}${l.ciudad ? `<span>${esc(l.ciudad)}</span>` : ""}${NOMBRE_PAIS[ccL] ? `<span><a href="/paises/${slugPais(ccL)}">${bandera(ccL)} ${esc(NOMBRE_PAIS[ccL])}</a></span>` : ""}</p>
    <dl class="s-cifras p-inst-cifras"><div><dt>${nTodos === 1 ? "explicado en español" : "explicados en español"}</dt><dd>${cifra(nTodos)}</dd></div>${enTop.length ? `<div><dt>en el top 100 del día</dt><dd>${cifra(enTop.length)}</dd></div>` : ""}<div><dt>en el archivo</dt><dd>${cifra(n?.n || 0)}</dd></div></dl>
    <p class="p-inst-tx">Su investigación explicada en español, del paper más reciente al más antiguo, cada uno con su cita y la liga al original.${mx ? " Cada paper nuevo que publica aparece aquí." : ""}</p>
    ${accionesPagina(base, titulo + " · en español", web)}
  </section>
  <form class="s-busca" action="/papers/lugares/${s}" method="get" role="search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
    <input type="search" name="q" value="${esc(q)}" placeholder="Buscar en sus papers" aria-label="Buscar en sus papers" autocomplete="off">
    ${tema ? `<input type="hidden" name="tema" value="${esc(tema)}">` : ""}
    <button class="boton principal" type="submit">Buscar</button>
  </form>
  ${temasTop.length > 1 ? `<nav class="s-chips p-filtros" aria-label="Sus temas">${temasTop.map(([t, k]) => `<a class="s-chip${t === tema ? " on" : ""}" href="${esc(liga({ tema: t === tema ? "" : t, p: "" }))}">${esc(TEMAS_PAPERS[t])} <small>${cifra(k)}</small></a>`).join("")}</nav>` : ""}
  ${caja("universidad", s, nTodos, `${enTop.length && pag === 1 && !filtrado ? `<section class="s-bloque">${tituloSeccion("top-100", "En el top 100 del día", base, titulo + " · en el top 100 del día")}<div class="p-lista u-rejilla p-feed-lugar">${enTop.slice(0, 6).map((p) => cartaPaper(p, true)).join("")}</div></section>` : ""}
  <section class="s-bloque">
    ${tituloSeccion("papers", filtrado ? `${cifra(nTot)} ${nTot === 1 ? "paper" : "papers"}${tema ? " de " + esc(TEMAS_PAPERS[tema]) : ""}${q ? ` con «${esc(q)}»` : ""}` : pag > 1 ? `Sus papers · página ${pag}` : "Sus papers, explicados en español", base, titulo + " · sus papers")}
    ${filtrado ? `<p class="s-cuenta"><a href="/papers/lugares/${s}">Ver todos</a></p>` : ""}
    ${lista.length ? `<div class="p-lista u-rejilla p-feed-lugar" id="p-feed">${lista.map((p) => cartaPaper(p, true)).join("")}</div>` : `<p class="s-cuenta">${filtrado ? "Nada con ese filtro todavía." : "Sus papers se están leyendo; aparecen aquí en cuanto quedan listos."}</p>`}
    <nav class="s-chips p-paginas">${pag > 1 ? `<a class="s-chip" href="${esc(liga({ p: pag > 2 ? pag - 1 : "" }))}">← Más recientes</a>` : ""}${mas ? `<a class="s-chip" href="${esc(liga({ p: pag + 1 }))}">Anteriores →</a>` : ""}</nav>
  </section>`, { ya: "q tema" })}
  ${enNotas}
  ${firman.length ? `<section class="s-bloque">${tituloSeccion("autores", "Quiénes más firman sus papers", base, titulo + " · sus autores")}<p class="s-cuenta">Los que más se repiten en sus papers explicados aquí (pueden ser de otra institución que firmó con ${esc(art + l.nombre)}).</p><ul class="p-autores-lista">${firman.map((a) => `<li>${chipAutor(a)}</li>`).join("")}</ul></section>` : ""}
  ${arch.length ? `<section class="s-bloque">${tituloSeccion("archivo", "También en el archivo", base, titulo + " · el archivo")}<p class="s-cuenta">Papers suyos revisados que no se han reinterpretado (${cifra(n?.n || 0)} en total en el archivo).</p>${caja("archivo_lugar", s, arch.length, `<ul class="p-archivo">${arch.map(filaArchivo).join("")}</ul>`, { p: "a" })}</section>` : ""}
  <div class="s-aviso" role="status" hidden></div><div class="aviso" id="p-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>
  <script src="/papers-lector.js?v=11" defer></script>`;
  const org = { "@type": mx ? "CollegeOrUniversity" : "ResearchOrganization", "@id": base + "#institucion", name: l.completo, alternateName: l.nombre, logo: BASE + "/papers/logo/" + s + ".webp", ...(web ? { url: web } : {}), ...(wd ? { sameAs: ["https://www.wikidata.org/wiki/" + wd] } : {}), ...(l.ciudad ? { address: { "@type": "PostalAddress", addressLocality: l.ciudad, ...(mx ? { addressCountry: "MX" } : {}) } } : {}) };
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", "@id": canonica, url: canonica, inLanguage: "es-MX", name: `${titulo}: sus papers científicos explicados en español`, isPartOf: { "@id": BASE + "/#sitio" }, about: org,
    mainEntity: { "@type": "ItemList", numberOfItems: nTot, itemListElement: lista.map((p, i) => ({ "@type": "ListItem", position: (pag - 1) * POR + i + 1, url: BASE + "/papers/" + p.id, name: p.titulo || p.titulo_orig })) } };
  const tituloPag = `${titulo}${l.completo !== l.nombre ? " (" + l.completo + ")" : ""}: sus papers científicos en español${pag > 1 ? " · página " + pag : ""}`;
  const desc = `${cifra(nTodos)} papers de ${l.completo}${l.ciudad ? ", " + l.ciudad : ""}, explicados en español con lo esencial, sus imágenes y la cita del original. Investigación de ${l.nombre} al día.`;
  return new Response(pagina({ titulo: tituloPag, descripcion: desc, canonica, robots: filtrado ? NO_INDEXAR : INDEXAR, migas: [["Papers", BASE + "/papers"], ["Universidades y centros", BASE + "/papers/lugares"], [l.nombre, base]], claro, cuerpo, ld, modo: "papers" }), { headers: cabeceras() });
}
// ─────────────────────────────────────────────────────────────────────────────
// RLR · Los autores: cada persona que firma un paper explicado aquí tiene su portal con sus papers, con quién firma,
// dónde investiga y papers relacionados. Solo su nombre y su trabajo publicado; nada de datos de contacto.
export const ligaAutor = (n) => { const k = autorSlug(n); return k.includes("-") ? `/papers/autores/${encodeURIComponent(k)}` : ""; };
const chipAutor = (a) => `<a class="p-autor" href="/papers/autores/${encodeURIComponent(a.slug)}">${avatar(a.slug, a.nombre, false)}<span><strong>${esc(a.nombre)}</strong>${a.n > 1 ? `<small>${cifra(a.n)} papers aquí</small>` : a.extra ? `<small>${esc(a.extra)}</small>` : ""}</span></a>`;
// Cuántos papers explicados (y visibles) firma cada uno de estos autores
async function cuentaAutores(db, slugs) {
  if (!slugs.length) return new Map();
  const r = await db.prepare(`SELECT a.slug, COUNT(*) AS n FROM papers_autores a JOIN papers p ON p.id = a.paper WHERE a.slug IN (${slugs.map(() => "?").join(",")}) AND p.${LISTOS} AND p.dia <= ? GROUP BY a.slug`).bind(...slugs, visibleHasta()).all().then((x) => x.results).catch(() => []);
  return new Map(r.map((x) => [x.slug, x.n]));
}
export async function autoresPapers(req, env, url, claro) {
  const db = env.DB, tope = visibleHasta();
  const s = decodeURIComponent(url.pathname.replace(/^\/papers\/autores\/?/, "")).replace(/\/+$/, "").toLowerCase();
  if (!s) {
    const q = String(url.searchParams.get("q") || "").trim().slice(0, 80), k = autorSlug(q);
    const filas = await db.prepare(`SELECT a.slug, MIN(a.nombre) AS nombre, COUNT(DISTINCT a.paper) AS n, GROUP_CONCAT(DISTINCT j.value) AS lugares FROM papers_autores a JOIN papers p ON p.id = a.paper LEFT JOIN json_each(p.lugares) j
      WHERE p.${LISTOS} AND p.dia <= ?${k ? " AND a.slug LIKE ?" : ""} GROUP BY a.slug ${k ? "" : "HAVING n >= 2"} ORDER BY n DESC, nombre LIMIT 300`).bind(tope, ...(k ? ["%" + k + "%"] : [])).all().then((x) => x.results).catch(() => []);
    const base = BASE + "/papers/autores";
    const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/papers">Papers</a><i>›</i><span>Autores</span></nav>
    <section class="s-hero"><h1>Autores</h1><p>Quienes firman los papers que explicamos aquí. Cada autor tiene su página con sus papers, con quién firma y dónde investiga. Primero, los que más se repiten.</p>${accionesPagina(base, "Autores de los papers más importantes, en español")}</section>
    ${navPapers("autores")}
    <form class="s-busca" action="/papers/autores" method="get" role="search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input type="search" name="q" value="${esc(q)}" placeholder="Buscar un autor" aria-label="Buscar un autor" autocomplete="off">
      <button class="boton principal" type="submit">Buscar</button>
    </form>
    ${tituloSeccion("autores", q ? `${cifra(filas.length)} con «${esc(q)}»` : "Los que más se repiten", base, "Los autores que más se repiten")}
    ${filas.length ? `<ul class="p-autores-lista">${filas.map((a) => `<li>${chipAutor({ ...a, extra: "", n: a.n }).replace("</span></a>", `${a.n === 1 ? "<small>1 paper aquí</small>" : ""}${a.lugares ? `<small>${esc(a.lugares.split(",").slice(0, 2).join(" · "))}</small>` : ""}</span></a>`)}</li>`).join("")}</ul>` : `<p class="s-cuenta">${q ? "No encontré a nadie con ese nombre." : "Se están acomodando; aparecen aquí en unos minutos."}</p>`}
    <div class="s-aviso" role="status" hidden></div><script>${ACCIONES_JS}</script>`;
    return new Response(pagina({ titulo: "Autores · Papers en español · Noticias CapitalTorreon", descripcion: "Los investigadores que firman los papers más importantes del día, cada uno con su página y sus papers explicados en español.", canonica: base, robots: q ? NO_INDEXAR : INDEXAR, migas: [["Papers", BASE + "/papers"], ["Autores", base]], claro, cuerpo, modo: "papers" }), { headers: cabeceras() });
  }
  if (!/^[\p{L}\p{N}-]{3,80}$/u.test(s)) return null;
  const suyos = await db.prepare(`SELECT p.*, a.nombre AS autor, a.orden AS lugar_firma FROM papers_autores a JOIN papers p ON p.id = a.paper WHERE a.slug = ? AND p.${LISTOS} AND p.dia <= ? ORDER BY p.canal = 'top' DESC, p.dia DESC, p.fecha DESC LIMIT 100`).bind(s, tope).all().then((x) => x.results).catch(() => []);
  if (!suyos.length) return null;
  const nombre = suyos.map((p) => p.autor).sort((a, b) => /[^\x00-\x7f]/.test(b) - /[^\x00-\x7f]/.test(a))[0];   // con acentos si alguna vez vino así
  const ids = suyos.map((p) => p.id), marcas = "SELECT value FROM json_each(?)", idsJ = JSON.stringify(ids);   // json_each: un autor prolífico no topa con los 100 parámetros de D1
  const temasDe = {}; for (const p of suyos) for (const t of jsonDe(p.etiquetas, [])) if (TEMAS_PAPERS[t]) temasDe[t] = (temasDe[t] || 0) + 1;
  const temas = Object.entries(temasDe).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);
  const [coautores, relacionados] = await Promise.all([
    db.prepare(`SELECT b.slug, MIN(b.nombre) AS nombre, COUNT(*) AS n FROM papers_autores b WHERE b.paper IN (${marcas}) AND b.slug <> ? GROUP BY b.slug ORDER BY n DESC, MIN(b.orden) LIMIT 24`).bind(idsJ, s).all().then((x) => x.results).catch(() => []),
    temas.length ? db.prepare(`SELECT p.* FROM papers_tema t JOIN papers p ON p.id = t.id WHERE t.tema IN (${temas.map(() => "?").join(",")}) AND p.id NOT IN (${marcas}) AND p.${LISTOS} AND p.dia <= ? GROUP BY p.id ORDER BY p.canal = 'top' DESC, p.dia DESC, p.puntos DESC LIMIT 6`).bind(...temas, idsJ, tope).all().then((x) => x.results).catch(() => []) : [],
  ]);
  const nCo = await cuentaAutores(db, coautores.map((a) => a.slug));
  const lugares = {}; for (const p of suyos) for (const l of jsonDe(p.lugares, [])) lugares[l] = (lugares[l] || 0) + 1;
  const susLugares = Object.entries(lugares).sort((a, b) => b[1] - a[1]).map(([l]) => l);
  const enTop = suyos.filter((p) => p.canal === "top").length, primero = suyos.filter((p) => p.lugar_firma === 0).length, n = suyos.length;
  const base = BASE + "/papers/autores/" + encodeURIComponent(s), titulo = "Papers de " + nombre;
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/papers">Papers</a><i>›</i><a href="/papers/autores">Autores</a><i>›</i><span>${esc(nombre)}</span></nav>
  <section class="p-inst p-autor-cab">
    ${avatar(s, nombre, false, true)}
    <h1>${esc(titulo)}</h1>
    ${avisame("autor", s, nombre)}
    ${susLugares.length ? `<p class="p-inst-nombre">En sus papers firman también ${susLugares.slice(0, 3).map((l) => LUGAR.has(lugarSlug(l)) ? `<a href="/papers/lugares/${lugarSlug(l)}">${esc(LUGAR.get(lugarSlug(l)).completo || l)}</a>` : esc(l)).join(", ")}</p>` : ""}
    <dl class="s-cifras p-inst-cifras"><div><dt>${n === 1 ? "paper explicado aquí" : "papers explicados aquí"}</dt><dd>${cifra(n)}</dd></div>${enTop ? `<div><dt>en el top 100 del día</dt><dd>${cifra(enTop)}</dd></div>` : ""}${primero ? `<div><dt>como primer autor</dt><dd>${cifra(primero)}</dd></div>` : ""}<div><dt>${coautores.length === 1 ? "coautor" : "coautores"}</dt><dd>${cifra(coautores.length)}</dd></div></dl>
    <p class="p-inst-tx">Sus papers que han pasado nuestro filtro, explicados en español, con la cita y la liga al original.</p>
    ${accionesPagina(base, titulo + " · en español")}
  </section>
  ${citado("autor", s, nombre, `¿Eres ${nombre}?`, "Entérate cuando expliquemos otro estudio tuyo, y pon tu insignia en tu página.")}
  <section class="s-bloque">${tituloSeccion("papers", n === 1 ? "Su paper" : "Sus papers", base, titulo)}${caja("autor", s, suyos.length, `<div class="p-lista u-rejilla p-feed-lugar" id="p-feed">${suyos.map((p) => cartaPaper(p, true)).join("")}</div>`)}</section>
  ${coautores.length ? `<section class="s-bloque">${tituloSeccion("coautores", "Con quién firma", base, titulo + " · con quién firma")}<ul class="p-autores-lista">${coautores.map((a) => `<li>${chipAutor({ ...a, n: nCo.get(a.slug) || 1, extra: a.n > 1 ? cifra(a.n) + " papers juntos" : "" })}</li>`).join("")}</ul></section>` : ""}
  ${susLugares.length ? `<section class="s-bloque">${tituloSeccion("instituciones", "Instituciones en sus papers", base, titulo + " · instituciones en sus papers")}<p class="s-cuenta">Las universidades y centros que firman sus papers; no siempre son donde trabaja.</p>${""}<ul class="p-lugares-lista">${susLugares.filter((l) => LUGAR.has(lugarSlug(l))).map((l) => { const k = lugarSlug(l); return `<li class="p-lugar"><a href="/papers/lugares/${k}">${logoLugar(k, l, true)}<span><strong>${esc(l)}</strong><small>${cifra(lugares[l])} ${lugares[l] === 1 ? "paper" : "papers"} con su firma</small></span></a></li>`; }).join("")}</ul></section>` : ""}
  ${relacionados.length ? `<section class="s-bloque">${tituloSeccion("relacionados", "Papers relacionados", base, titulo + " · relacionados")}<p class="s-cuenta">De sus mismos temas: ${temas.map((t) => `<a href="/papers/temas/${t}">${esc(TEMAS_PAPERS[t])}</a>`).join(", ")}.</p>${caja("ptemas", temas.join(","), relacionados.length, `<div class="p-lista u-rejilla p-feed-lugar">${relacionados.map((p) => cartaPaper(p, true)).join("")}</div>`, { p: "r" })}</section>` : ""}
  <div class="s-aviso" role="status" hidden></div><div class="aviso" id="p-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>
  <script src="/papers-lector.js?v=11" defer></script>`;
  const persona = { "@type": "Person", "@id": base + "#autor", name: nombre };   // sin afiliación: los lugares son del paper, no necesariamente suyos
  const ld = { "@context": "https://schema.org", "@type": "ProfilePage", "@id": base, url: base, inLanguage: "es-MX", name: `${titulo}: sus papers científicos explicados en español`, isPartOf: { "@id": BASE + "/#sitio" }, mainEntity: persona,
    hasPart: suyos.slice(0, 50).map((p) => ({ "@type": "ScholarlyArticle", url: BASE + "/papers/" + p.id, headline: p.titulo || p.titulo_orig, author: { "@id": base + "#autor" } })) };
  const desc = `${cifra(n)} ${n === 1 ? "paper" : "papers"} de ${nombre}${susLugares.length ? " (" + susLugares.slice(0, 2).join(", ") + ")" : ""}, explicados en español con lo esencial y la cita del original${coautores.length ? `; firma con ${coautores.slice(0, 3).map((a) => a.nombre).join(", ")}` : ""}.`;
  return new Response(pagina({ titulo: `${titulo}: sus papers científicos en español`, descripcion: desc, canonica: base, robots: n >= 3 ? INDEXAR : NO_INDEXAR, migas: [["Papers", BASE + "/papers"], ["Autores", BASE + "/papers/autores"], [nombre, base]], claro, cuerpo, ld, modo: "papers" }), { headers: cabeceras() });
}

// /papers/mexico: lo último que publican los centros de México, explicado en español
export async function mexicoPapers(req, env, url, claro) {
  const db = env.DB, tope = visibleHasta();
  const pag = Math.max(1, Math.min(200, parseInt(url.searchParams.get("p") || "1", 10) || 1)), POR = 60;
  const [ps, tot, porLugar] = await Promise.all([
    db.prepare(`SELECT * FROM papers WHERE mexico = 1 AND ${LISTOS} AND dia <= ? ORDER BY fecha DESC, puntos DESC LIMIT ? OFFSET ?`).bind(tope, POR + 1, (pag - 1) * POR).all().then((x) => x.results).catch(() => []),
    db.prepare(`SELECT COUNT(*) AS n FROM papers WHERE mexico = 1 AND ${LISTOS} AND dia <= ?`).bind(tope).first().catch(() => null),
    db.prepare(`SELECT j.value AS nombre, COUNT(*) AS n FROM papers p, json_each(p.lugares) j WHERE p.mexico = 1 AND p.${LISTOS} AND p.dia <= ? GROUP BY j.value`).bind(tope).all().then((x) => x.results).catch(() => []),
  ]);
  const n = new Map(porLugar.map((x) => [x.nombre, x.n])), mas = ps.length > POR, lista = ps.slice(0, POR);
  const canonica = BASE + "/papers/mexico" + (pag > 1 ? "?p=" + pag : "");
  const centros = LUGARES.filter((l) => l[4] === "mx").sort((a, b) => (n.get(b[1]) || 0) - (n.get(a[1]) || 0));
  const base = BASE + "/papers/mexico";
  const cuerpo = `<section class="s-hero"><h1>Ciencia de México${pag > 1 ? ` <small class="p-fecha">Página ${pag}</small>` : ""}</h1>
  <p>Lo que publican las universidades y centros de investigación de México en revistas científicas, explicado en español: ${cifra(tot?.n || 0)} papers, del más reciente al más antiguo. Cada universidad tiene su página con todos sus papers.</p>${accionesPagina(base, "Ciencia de México, explicada en español")}</section>
  ${pag === 1 ? `${tituloSeccion("centros", "Universidades y centros", base, "Universidades y centros de México · sus papers")}<ul class="p-lugares-lista">${centros.map(([, nombre, , , , completo, ciudad]) => `<li class="p-lugar"><a href="/papers/lugares/${lugarSlug(nombre)}">${logoLugar(lugarSlug(nombre), nombre, true)}<span><strong>${esc(nombre)}</strong><small>${esc(completo !== nombre ? completo : ciudad)} · ${cifra(n.get(nombre) || 0)} papers</small></span></a></li>`).join("")}</ul>` : ""}
  ${tituloSeccion("recientes", "Lo más reciente", base, "Lo más reciente de la ciencia de México")}
  ${caja("mexico", "mx", tot?.n || lista.length, `${lista.length ? `<div class="p-lista u-rejilla p-feed-lugar" id="p-feed">${lista.map((p) => cartaPaper(p, true)).join("")}</div>` : `<p class="s-cuenta">Se están leyendo; aparecen aquí en cuanto quedan listos.</p>`}
  <nav class="s-chips p-paginas">${pag > 1 ? `<a class="s-chip" href="/papers/mexico${pag > 2 ? "?p=" + (pag - 1) : ""}">← Más recientes</a>` : ""}${mas ? `<a class="s-chip" href="/papers/mexico?p=${pag + 1}">Anteriores →</a>` : ""}</nav>`)}
  <div class="s-aviso" role="status" hidden></div><div class="aviso" id="p-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>
  <script src="/papers-lector.js?v=11" defer></script>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", "@id": canonica, url: canonica, inLanguage: "es-MX", name: "Ciencia de México: papers de sus universidades explicados en español", isPartOf: { "@id": BASE + "/#sitio" },
    mainEntity: { "@type": "ItemList", itemListElement: lista.map((p, i) => ({ "@type": "ListItem", position: (pag - 1) * POR + i + 1, url: BASE + "/papers/" + p.id, name: p.titulo || p.titulo_orig })) } };
  return new Response(pagina({ titulo: `Ciencia de México: papers de la UNAM, el IPN, el Tec y más, en español${pag > 1 ? " · página " + pag : ""}`, descripcion: "Los papers científicos que publican la UNAM, el IPN, el Cinvestav, el Tec de Monterrey, la UANL, la UdeG y más centros de México, explicados en español con la cita del original.",
    canonica, robots: INDEXAR, migas: [["Papers", BASE + "/papers"], ["México", BASE + "/papers/mexico"]], claro, cuerpo, ld, modo: "papers" }), { headers: cabeceras() });
}
// RLR · /papers/monetizables: los papers con los que alguien podría cobrar en los próximos 12 meses (3 + 3 de cada 1,000)
export async function monetizablesPapers(req, env, url, claro) {
  const db = env.DB, tope = visibleHasta();
  const [ps, tot] = await Promise.all([
    db.prepare(`SELECT * FROM papers WHERE dinero_nivel > 0 AND ${LISTOS} AND dia <= ? ORDER BY dinero_nivel DESC, dinero_fondo DESC`).bind(tope).all().then((x) => x.results).catch(() => []),
    db.prepare(`SELECT COUNT(*) AS n, SUM(CASE WHEN dinero_rev > 0 THEN 1 ELSE 0 END) AS rev FROM papers WHERE ${LISTOS} AND dia <= ?`).bind(tope).first().catch(() => null),
  ]);
  const muy = ps.filter((p) => p.dinero_nivel === 2), si = ps.filter((p) => p.dinero_nivel === 1), base = BASE + "/papers/monetizables";
  const linea = (p) => { const a = jsonDe(p.dinero, {}); return a.linea ? `<p class="p-dinero-linea">${moneda(p)}<span>${esc(a.linea)}</span></p>` : ""; };
  const bloque = (id, t, txt, l) => l.length ? `<section class="s-bloque">${tituloSeccion(id, t, base, t)}<p class="s-cuenta">${txt}</p><div class="p-lista u-rejilla p-dinero-lista">${l.map((p) => `<div class="p-dinero-item">${linea(p)}${cartaPaper(p, true)}</div>`).join("")}</div></section>` : "";
  const cuerpo = `<section class="s-hero"><h1><span class="p-moneda muy grande">$</span> Papers monetizables</h1>
  <p>Ciencia con la que alguien podría cobrar en los próximos 12 meses, no en 10 años. De ${cifra(tot?.n || 0)} papers revisados, solo 6 de cada 1,000 llevan la marca: 3 <b>muy monetizables</b> (moneda llena) y 3 <b>monetizables</b> (moneda de contorno). Cada uno trae qué se vende, quién paga, cómo se cobra y qué hacer en los primeros 12 meses.</p>
  <p class="s-cuenta">Es la lectura del editor (IA) para quien quiera emprender; puede equivocarse. No es asesoría de inversión.</p></section>
  ${caja("dinero", "si", ps.length, `${bloque("muy", "Muy monetizables", "Lo más cercano a venderse: producto claro y comprador con el problema hoy.", muy)}
  ${bloque("monetizables", "Monetizables", "Vale la pena verlos: se puede cobrar en un año con un equipo chico.", si)}`)}
  ${ps.length ? "" : `<p class="s-cuenta">Se están revisando los papers; aparecen aquí en cuanto quedan.</p>`}
  <div class="s-aviso" role="status" hidden></div><div class="aviso" id="p-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>
  <script src="/papers-lector.js?v=11" defer></script>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", "@id": base, url: base, inLanguage: "es-MX", name: "Papers monetizables: ciencia con la que se puede cobrar en 12 meses",
    mainEntity: { "@type": "ItemList", itemListElement: ps.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: BASE + "/papers/" + p.id, name: p.titulo || p.titulo_orig })) } };
  return new Response(pagina({ titulo: "Papers monetizables: ciencia con la que se puede cobrar en 12 meses", descripcion: "Los papers científicos más cercanos a un negocio: qué se vende, quién paga, cómo se cobra y los primeros 12 meses. Solo 6 de cada 1,000 papers.",
    canonica: base, robots: INDEXAR, migas: [["Papers", BASE + "/papers"], ["Monetizables", base]], claro, cuerpo, ld, modo: "papers" }), { headers: cabeceras() });
}
export function filaArchivo(a) {
  const lug = jsonDe(a.lugares, []), aut = jsonDe(a.autores, []);
  const liga = a.paper ? `/papers/${esc(a.paper)}` : esc(a.doi ? "https://doi.org/" + a.doi : a.landing || "#");
  return `<li><a href="${liga}"${a.paper ? "" : ' target="_blank" rel="noopener"'}><strong>${esc(a.titulo)}</strong><small>${esc(aut.slice(0, 3).join(", "))}${a.n_autores > 3 ? " et al." : ""}${a.fecha ? " (" + esc(a.fecha.slice(0, 4)) + ")" : ""} · ${esc(a.revista || "")}${lug.length ? " · " + esc(lug.join(", ")) : ""}${a.paper ? ' · <em class="p-top">En el top</em>' : ""}</small></a></li>`;
}

// /papers/temas y /papers/temas/<tema>
export async function temasPapers(req, env, url, claro) {
  const db = env.DB, tope = visibleHasta();
  const s = decodeURIComponent(url.pathname.replace(/^\/papers\/temas\/?/, "")).replace(/\/+$/, "");
  if (!s) {
    const n = new Map((await db.prepare("SELECT tema, COUNT(*) AS n FROM papers_tema WHERE dia <= ? GROUP BY tema").bind(tope).all().then((x) => x.results).catch(() => [])).map((x) => [x.tema, x.n]));
    const cuerpo = `<section class="s-hero"><h1>Temas</h1><p>Los papers reinterpretados, por tema.</p></section>${navPapers("temas")}
    <ul class="p-lugares-lista">${Object.entries(TEMAS_PAPERS).sort((a, b) => (n.get(b[0]) || 0) - (n.get(a[0]) || 0)).map(([k, v]) => `<li class="p-lugar"><a href="/papers/temas/${k}"><strong>${esc(v)}</strong><small>${cifra(n.get(k) || 0)} papers</small></a></li>`).join("")}</ul>`;
    return new Response(pagina({ titulo: "Temas · Papers · Noticias CapitalTorreon", descripcion: "Los papers científicos más importantes, reinterpretados en español, por tema.", canonica: BASE + "/papers/temas", migas: [["Papers", BASE + "/papers"], ["Temas", BASE + "/papers/temas"]], claro, cuerpo, modo: "papers" }), { headers: cabeceras() });
  }
  if (!TEMAS_PAPERS[s]) return null;
  const ps = await db.prepare(`SELECT p.* FROM papers_tema t JOIN papers p ON p.id = t.id WHERE t.tema = ? AND p.${LISTOS} AND p.dia <= ? ORDER BY p.dia DESC, p.canal = 'top' DESC, p.puntos DESC LIMIT 150`).bind(s, tope).all().then((x) => x.results).catch(() => []);
  const cruce = await crucePaper(env, s);
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/papers">Papers</a><i>›</i><a href="/papers/temas">Temas</a><i>›</i><span>${esc(TEMAS_PAPERS[s])}</span></nav>
  <section class="s-hero"><h1>${esc(TEMAS_PAPERS[s])}</h1>${avisame("ptema", s, TEMAS_PAPERS[s])}<p>${cifra(ps.length)} ${ps.length === 1 ? "paper reinterpretado" : "papers reinterpretados"}, de lo más nuevo a lo más viejo.</p></section>${cruce.arriba}
  ${ps.length ? caja("ptema", s, ps.length, `<ol class="p-filas">${ps.map(filaPaper).join("")}</ol>`) : `<p class="s-cuenta">Todavía no hay papers de este tema.</p>`}
  ${cruce.abajo}`;
  return new Response(pagina({ titulo: `${TEMAS_PAPERS[s]} · Papers en español`, descripcion: `Los papers más importantes de ${TEMAS_PAPERS[s].toLowerCase()}, reinterpretados en español.`, canonica: BASE + "/papers/temas/" + s, migas: [["Papers", BASE + "/papers"], ["Temas", BASE + "/papers/temas"], [TEMAS_PAPERS[s], BASE + "/papers/temas/" + s]], claro, cuerpo, modo: "papers" }), { headers: cabeceras() });
}

// /papers/archivo: todo lo revisado, citado, con buscador
export async function archivoPapers(req, env, url, claro) {
  const db = env.DB, q = (url.searchParams.get("q") || "").trim().slice(0, 80), pag = Math.max(1, Math.min(500, parseInt(url.searchParams.get("p") || "1", 10) || 1));
  const donde = q ? "WHERE titulo LIKE ? OR revista LIKE ?" : "", args = q ? ["%" + q + "%", "%" + q + "%"] : [];
  const [filas, tot] = await Promise.all([
    db.prepare(`SELECT * FROM papers_archivo ${donde} ORDER BY dia DESC, puntos DESC NULLS LAST, revista LIMIT 101 OFFSET ?`).bind(...args, (pag - 1) * 100).all().then((x) => x.results).catch(() => []),
    db.prepare(`SELECT COUNT(*) AS n, COUNT(paper) AS top, COUNT(DISTINCT revista) AS rev FROM papers_archivo ${donde}`).bind(...args).first().catch(() => null),
  ]);
  const mas = filas.length > 100, lista = filas.slice(0, 100);
  const liga = (p) => "/papers/archivo?" + new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { p: String(p) } : {}) }).toString();
  const cuerpo = `<section class="s-hero"><h1>Archivo de papers</h1><p>Todo lo que se ha revisado para escoger los 100 del día: ${cifra(tot?.n || 0)} papers de ${cifra(tot?.rev || 0)} revistas, ${cifra(tot?.top || 0)} de ellos reinterpretados. Cada uno con su cita y la liga al original.</p></section>
  ${navPapers("archivo")}
  <form class="p-busca" action="/papers/archivo" role="search"><input type="search" name="q" value="${esc(q)}" placeholder="Busca por título o revista (en inglés)" aria-label="Buscar en el archivo"><button class="boton" type="submit">Buscar</button></form>
  ${caja("archivo", "todo", tot?.n || lista.length, `${lista.length ? `<ul class="p-archivo">${lista.map(filaArchivo).join("")}</ul>` : `<p class="s-cuenta">${q ? "No hay papers con esa búsqueda." : "El archivo se llena cada mañana."}</p>`}
  <nav class="s-chips p-paginas">${pag > 1 ? `<a class="s-chip" href="${liga(pag - 1)}">← Anteriores</a>` : ""}${mas ? `<a class="s-chip" href="${liga(pag + 1)}">Siguientes →</a>` : ""}</nav>`, { ya: "q" })}`;
  return new Response(pagina({ titulo: "Archivo de papers · todo lo revisado, citado · Noticias CapitalTorreon", descripcion: "El archivo de todos los papers científicos revisados para escoger los 100 del día, cada uno con su cita y la liga al original.", canonica: BASE + "/papers/archivo", robots: q || pag > 1 ? NO_INDEXAR : INDEXAR, migas: [["Papers", BASE + "/papers"], ["Archivo", BASE + "/papers/archivo"]], claro, cuerpo, modo: "papers" }), { headers: cabeceras() });
}
