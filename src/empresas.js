// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Empresas: una página por cada empresa, marca u organización de la que hablan las noticias.
//   /empresas            el directorio: las que más salen, las de esta semana y un buscador
//   /empresas/<nombre>   todo lo que se ha publicado de ella, de lo más nuevo a lo más viejo, con el botón a su sitio oficial,
//                        «Avísame» y un recuadro para que la propia empresa ponga sus noticias en su sitio
// Sale de las ligas «Ir a <marca>» (src/marcas.js): cada noticia que gana su botón entra sola a la página de esa empresa.
// Solo cuentan las noticias cuyo botón lleva al mismo sitio que tiene la empresa: así no se juntan dos que se llaman igual.
// ─────────────────────────────────────────────────────────────────────────────
import { esc, pagina, cabeceras, noticia, COLUMNAS, icono, accionesPagina, ACCIONES_JS, cifra, fecha, BASE, INDEXAR, NO_INDEXAR, urlXml, conjunto, hace, avisame, corto, ligaNoticia } from "./sitios.js";
import { pedirJSON } from "./ia.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181226; // firma de autoría
const DIA = 864e5, POR_PAGINA = 40;
const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const host = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
export const slugEmpresa = (n) => plano(n).replace(/ /g, "-");                                  // «Google DeepMind» → google-deepmind
export const claveEmpresa = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");   // …y de regreso a su clave: googledeepmind
export const LIGABLE = 2;    // con dos noticias o más, las noticias ya ligan a su página
export const INDEXABLE = 3;  // con tres o más, la página sale en los buscadores

// Para la página de cada noticia: de las marcas de sus botones, cuáles ya tienen página que valga la pena
export async function paginasDe(db, ligas) {
  const cs = [...new Set((ligas || []).map((x) => claveEmpresa(plano(x.n))).filter(Boolean))]; if (!cs.length) return new Map();
  const r = await db.prepare(`SELECT clave, nombre, notas FROM marcas_sitios WHERE clave IN (${cs.map(() => "?").join(",")}) AND notas >= ${LIGABLE} AND sitio IS NOT NULL`).bind(...cs).all().then((x) => x.results).catch(() => []);
  return new Map(r.map((x) => [x.clave, { u: "/empresas/" + slugEmpresa(x.nombre), notas: x.notas }]));
}

// Para la lupa: las empresas que empiezan con lo que va tecleando
export async function empresasComo(db, q, n = 3) {
  const c = claveEmpresa(plano(q)); if (c.length < 2) return [];
  const r = await db.prepare(`SELECT clave, nombre, notas FROM marcas_sitios WHERE notas >= ${LIGABLE} AND sitio IS NOT NULL AND clave LIKE ? ORDER BY clave = ? DESC, notas DESC LIMIT ?`).bind(c + "%", c, n).all().then((x) => x.results).catch(() => []);
  return r.map((x) => ({ tipo: "empresa", t: x.nombre, u: "/empresas/" + slugEmpresa(x.nombre), d: cifra(x.notas) + " noticias", exacta: x.clave === c }));
}

// ── El reloj: cuántas noticias tiene cada una y su ficha ─────────────────────
const FICHA = `Te doy el nombre de una empresa, marca, producto, app u organización, su sitio oficial, lo que su sitio dice de sí mismo, un apunte y titulares de noticias donde sale.
Escribe UNA frase en español, de máximo 20 palabras, que diga qué es, como la primera línea de una enciclopedia: a qué se dedica y de qué país es, si se sabe.
- No empieces con su nombre: empieza con lo que es. Ejemplo: «Fabricante estadounidense de chips para inteligencia artificial y videojuegos».
- Sin opiniones, sin adjetivos de venta, sin la noticia del día y sin cifras que cambian (valor, empleados, usuarios).
- Si con lo que te doy no queda claro qué es, deja la frase vacía. No inventes.
Contesta SOLO JSON: {"ficha":""}`;
const fichaLimpia = (s) => { const t = String(s || "").replace(/\s+/g, " ").replace(/^[«"']+|[»"'.]+$/g, "").trim(); return t.length >= 12 && t.length <= 220 && !/[<>{}]/.test(t) ? t : ""; };

export async function empresasAlDia(env, { contar = true, fichas = 8 } = {}) {
  const db = env.DB, r = { cambios: 0, fichas: 0 };
  if (contar) {
    const [ss, cs] = await Promise.all([
      db.prepare("SELECT clave, sitio, notas, primera, ultima FROM marcas_sitios").all().then((x) => x.results),
      db.prepare("SELECT clave, h, COUNT(*) AS n, MIN(t) AS p, MAX(t) AS u FROM marcas_arts GROUP BY clave, h").all().then((x) => x.results)]);
    const por = new Map(cs.map((c) => [c.clave + " " + c.h, c])), sts = [];
    for (const s of ss) {
      const c = s.sitio ? por.get(s.clave + " " + host(s.sitio)) : null, n = c?.n || 0, p = c?.p || null, u = c?.u || null;
      if (n !== s.notas || p !== s.primera || u !== s.ultima) sts.push(db.prepare("UPDATE marcas_sitios SET notas = ?, primera = ?, ultima = ? WHERE clave = ?").bind(n, p, u, s.clave));
    }
    for (let i = 0; i < sts.length && i < 6000; i += 100) await db.batch(sts.slice(i, i + 100));
    r.cambios = sts.length;
  }
  if (fichas > 0) {
    const l = (await db.prepare(`SELECT clave, nombre, que, sitio, titulo FROM marcas_sitios WHERE notas >= ${LIGABLE} AND sitio IS NOT NULL AND ficha IS NULL ORDER BY notas DESC LIMIT ?`).bind(fichas).all()).results;
    await Promise.all(l.map(async (s) => {
      const ts = (await db.prepare("SELECT a.titulo FROM marcas_arts m JOIN articulos a ON a.id = m.art WHERE m.clave = ? AND a.titulo IS NOT NULL ORDER BY m.t DESC LIMIT 5").bind(s.clave).all()).results.map((x) => x.titulo);
      const e = await pedirJSON(env, FICHA, `NOMBRE: ${s.nombre}\nSITIO: ${host(s.sitio)}\nSU SITIO DICE: ${corto(s.titulo, 260)}\nAPUNTE: ${s.que || ""}\nTITULARES:\n${ts.map((t) => "- " + t).join("\n")}`, { tokens: 120, ms: 30000, temp: 0 }).catch(() => null);
      if (!e || typeof e.ficha !== "string") return;   // no contestó: se vuelve a intentar en la siguiente vuelta
      await db.prepare("UPDATE marcas_sitios SET ficha = ? WHERE clave = ?").bind(fichaLimpia(e.ficha), s.clave).run(); r.fichas++;
    }));
  }
  return r.cambios || r.fichas ? r : null;
}

// ── /empresas ────────────────────────────────────────────────────────────────
const tarjeta = (e) => `<a class="e-emp" href="/empresas/${esc(slugEmpresa(e.nombre))}">${icono(host(e.sitio), e.nombre)}<span><b>${esc(e.nombre)}</b><small>${cifra(e.notas)} ${e.notas === 1 ? "noticia" : "noticias"}${e.ficha ? " · " + esc(e.ficha) : ""}</small></span></a>`;
export async function directorioEmpresas(req, env, url, claro) {
  const db = env.DB, q = String(url.searchParams.get("q") || "").trim().slice(0, 80), c = claveEmpresa(plano(q));
  const COLS = "clave, nombre, sitio, ficha, notas, ultima", SI = `notas >= ${LIGABLE} AND sitio IS NOT NULL`;
  const [total, tope, nuevas, halladas] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS n, SUM(notas) AS notas FROM marcas_sitios WHERE ${SI}`).first().catch(() => null),
    q ? [] : db.prepare(`SELECT ${COLS} FROM marcas_sitios WHERE ${SI} ORDER BY notas DESC, ultima DESC LIMIT 120`).all().then((x) => x.results).catch(() => []),
    q ? [] : db.prepare(`SELECT ${COLS} FROM marcas_sitios WHERE ${SI} AND ultima > ? ORDER BY ultima DESC LIMIT 36`).bind(Date.now() - 7 * DIA).all().then((x) => x.results).catch(() => []),
    c.length >= 2 ? db.prepare(`SELECT ${COLS} FROM marcas_sitios WHERE notas >= 1 AND sitio IS NOT NULL AND clave LIKE ? ORDER BY clave = ? DESC, clave LIKE ? DESC, notas DESC LIMIT 80`).bind("%" + c + "%", c, c + "%").all().then((x) => x.results).catch(() => []) : [],
  ]);
  const n = total?.n || 0, canonica = BASE + "/empresas";
  const cuerpo = `<section class="s-hero">
    <h1>Empresas en las noticias</h1>
    <p>${cifra(n)} empresas, marcas y organizaciones. Cada una tiene su página con todo lo que se ha publicado de ella y la liga a su sitio oficial.</p>
  </section>
  <form class="s-busca" action="/empresas" method="get" role="search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
    <input type="search" name="q" value="${esc(q)}" placeholder="Busca una empresa" aria-label="Busca una empresa" autocomplete="off">
    <button class="boton principal" type="submit">Buscar</button>
  </form>
  ${q ? `<section class="s-bloque" aria-label="Resultados"><p class="s-cuenta">${halladas.length ? `${cifra(halladas.length)} ${halladas.length === 1 ? "empresa" : "empresas"} con «${esc(q)}». ` : `Todavía no hay una empresa con «${esc(q)}». `}<a href="/empresas">Ver todas</a></p><div class="e-lista">${halladas.map(tarjeta).join("")}</div></section>`
    : `${nuevas.length ? `<section class="s-bloque" aria-labelledby="e-sem"><h2 class="s-h2" id="e-sem">Con noticias esta semana</h2><div class="e-lista">${nuevas.map(tarjeta).join("")}</div></section>` : ""}
  <section class="s-bloque" aria-labelledby="e-mas"><h2 class="s-h2" id="e-mas">Las que más salen</h2><div class="e-lista">${tope.map(tarjeta).join("")}</div></section>`}`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Empresas en las noticias", url: canonica, hasPart: tope.slice(0, 30).map((e) => ({ "@type": "CollectionPage", name: "Noticias de " + e.nombre, url: BASE + "/empresas/" + slugEmpresa(e.nombre) })) };
  return new Response(pagina({ titulo: q ? `«${q}» · Empresas en las noticias` : "Empresas en las noticias: cada una con todo lo que se ha publicado de ella", descripcion: `${cifra(n)} empresas, marcas y organizaciones con su propia página: todas sus noticias en español, de la más nueva a la más vieja, y la liga a su sitio oficial.`, canonica, claro, cuerpo, ld, robots: q ? NO_INDEXAR : INDEXAR, migas: [["Empresas", canonica]] }), { headers: cabeceras() });
}

// ── /empresas/<nombre> ───────────────────────────────────────────────────────
export async function sitioEmpresa(req, env, ctx, url, claro) {
  const slug = decodeURIComponent(url.pathname.slice(10)).replace(/\/+$/, ""), clave = claveEmpresa(slug);
  if (!clave || clave.length > 60) return null;
  const db = env.DB, e = await db.prepare("SELECT clave, nombre, sitio, ficha, notas, primera, ultima FROM marcas_sitios WHERE clave = ? AND sitio IS NOT NULL").bind(clave).first().catch(() => null);
  if (!e || !e.notas) return null;
  const bonito = slugEmpresa(e.nombre), base = "/empresas/" + bonito, canonica = BASE + base, h = host(e.sitio);
  if (slug !== bonito) return Response.redirect(canonica + url.search, 301);
  const anio = /^(19|20)\d\d$/.test(url.searchParams.get("anio") || "") ? Number(url.searchParams.get("anio")) : 0, antes = Number(url.searchParams.get("antes")) || 0;
  const donde = ["m.clave = ?", "m.h = ?", "a.titulo IS NOT NULL"], args = [clave, h];
  if (anio) { donde.push("m.t >= ? AND m.t < ?"); args.push(Date.UTC(anio, 0, 1), Date.UTC(anio + 1, 0, 1)); }
  if (antes) { donde.push("m.t < ?"); args.push(antes); }
  const [r, anios, medios, juntas, uni] = await Promise.all([
    db.prepare(`SELECT ${COLUMNAS}, m.t AS mt FROM marcas_arts m JOIN articulos a ON a.id = m.art WHERE ${donde.join(" AND ")} ORDER BY m.t DESC LIMIT ${POR_PAGINA + 1}`).bind(...args).all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT strftime('%Y', t / 1000, 'unixepoch') AS y, COUNT(*) AS n FROM marcas_arts WHERE clave = ? AND h = ? GROUP BY 1 ORDER BY 1 DESC").bind(clave, h).all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT COUNT(DISTINCT a.dominio) AS n FROM marcas_arts m JOIN articulos a ON a.id = m.art WHERE m.clave = ? AND m.h = ?").bind(clave, h).first().catch(() => null),
    db.prepare(`SELECT s.nombre, s.sitio, s.notas, s.ficha, COUNT(*) AS n FROM marcas_arts a JOIN marcas_arts b ON b.art = a.art AND b.clave <> a.clave JOIN marcas_sitios s ON s.clave = b.clave WHERE a.clave = ? AND s.notas >= ${LIGABLE} AND s.sitio IS NOT NULL GROUP BY b.clave ORDER BY n DESC, s.notas DESC LIMIT 8`).bind(clave).all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT id FROM unicornios WHERE estado = 'listo' AND empresa = ? COLLATE NOCASE LIMIT 1").bind(e.nombre).first().catch(() => null),
  ]);
  const filas = r.slice(0, POR_PAGINA), mas = r.length > POR_PAGINA, nm = medios?.n || 0, filtrada = !!(anio || antes);
  const liga = (extra) => { const p = new URLSearchParams(); if (anio) p.set("anio", anio); for (const [k, v] of Object.entries(extra || {})) v ? p.set(k, v) : p.delete(k); const s = p.toString(); return base + (s ? "?" + s : ""); };
  const chips = anios.length > 1 ? `<nav class="s-chips" aria-label="Por año">${anios.map((y) => `<a class="s-chip${Number(y.y) === anio ? " on" : ""}" href="${esc(liga({ anio: Number(y.y) === anio ? "" : y.y, antes: "" }))}">${esc(y.y)} <small>${cifra(y.n)}</small></a>`).join("")}</nav>` : "";
  const codigo = `<iframe src="${BASE}/insertar/lista?tipo=empresa&clave=${clave}&n=5&nombre=${encodeURIComponent(e.nombre)}" title="Noticias de ${esc(e.nombre)}" width="100%" height="530" style="border:0;max-width:600px" loading="lazy"></iframe>\n<p>Fuente: <a href="${canonica}">Noticias de ${esc(e.nombre)} en Noticias CapitalTorreon</a></p>`;
  const cuerpo = `<section class="s-hero s-hero-medio">
    ${icono(h, e.nombre, true)}
    <div class="s-hero-tx">
      <h1>${esc(e.nombre)}</h1>
      ${e.ficha ? `<p class="e-ficha">${esc(e.ficha)}.</p>` : ""}
      ${avisame("empresa", clave, e.nombre)}
      <p>${cifra(e.notas)} ${e.notas === 1 ? "noticia" : "noticias"}${nm > 1 ? ` de ${cifra(nm)} medios` : ""}${e.primera && e.notas > 1 ? ` · desde el ${esc(fecha(e.primera, false))}` : ""}${e.ultima ? ` · la más reciente ${esc(hace(e.ultima))}` : ""}${uni ? ` · <a href="/unicornios/${esc(uni.id)}">su ficha de unicornio</a>` : ""}</p>
      ${accionesPagina(canonica, "Noticias de " + e.nombre, e.sitio)}
    </div>
  </section>
  ${chips}
  <section class="s-bloque" aria-label="Noticias de ${esc(e.nombre)}">
    ${filtrada ? `<p class="s-cuenta">${filas.length ? "" : "Nada por aquí. "}<a href="${esc(base)}">Ver todas</a></p>` : ""}
    <div class="s-lista">${filas.map((a) => noticia(a, true, false, true)).join("")}</div>
    ${mas ? `<a class="boton s-mas" href="${esc(liga({ antes: filas[filas.length - 1].mt }))}">Ver más antiguas</a>` : ""}
  </section>
  ${juntas.length ? `<section class="s-bloque" aria-labelledby="e-jun"><h2 class="s-h2" id="e-jun">Salen en las mismas noticias</h2><div class="e-lista">${juntas.map(tarjeta).join("")}</div></section>` : ""}
  <section class="s-bloque e-tuya" aria-labelledby="e-tuya">
    <h2 class="s-h2" id="e-tuya">¿Es tu empresa? Lleva estas noticias a tu sitio</h2>
    <p>Pega este código en tu página y tus noticias se actualizan solas, cada una con la liga a la nota. Es gratis.</p>
    <textarea class="e-cod" readonly rows="4" aria-label="Código para tu sitio">${esc(codigo)}</textarea>
    <div class="s-acciones"><button type="button" class="boton principal e-copia">Copiar código</button><a class="boton" href="/rss.xml?tipo=empresa&amp;clave=${esc(clave)}">RSS</a><a class="boton" href="/insertar">Más formas</a></div>
    <p class="e-nota">¿El botón lleva a otro sitio? En cualquiera de sus noticias, toca el lápiz que está junto al botón y corrígelo.</p>
  </section>
  <p class="s-cuenta"><a href="/empresas">Todas las empresas</a></p>
  <div class="s-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>
  <script>(function(){var b=document.querySelector('.e-copia'),t=document.querySelector('.e-cod');if(!b||!t)return;b.onclick=function(){var x=b.textContent,ok=function(){b.textContent='Código copiado';setTimeout(function(){b.textContent=x},1800)};if(navigator.clipboard)navigator.clipboard.writeText(t.value).then(ok,function(){t.select()});else{t.select();try{document.execCommand('copy');ok()}catch(e){}}}})();</script>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Noticias de " + e.nombre, url: canonica,
    about: { "@type": "Organization", name: e.nombre, url: e.sitio, sameAs: [e.sitio], ...(e.ficha ? { description: e.ficha } : {}) },
    hasPart: filas.slice(0, 20).map((a) => ({ "@type": "NewsArticle", headline: corto(a.titulo || a.titulo_orig, 110), url: a.imp ? BASE + ligaNoticia(a) : a.url, datePublished: new Date(a.escrito || a.publicado).toISOString() })) };
  const alDia = Date.now() - (e.ultima || 0) < 7 * DIA;
  return new Response(pagina({ titulo: anio ? `${e.nombre} en ${anio}: sus noticias` : `Noticias de ${e.nombre}${alDia ? " hoy" : ""}: todo lo que se ha publicado, en español`,
    descripcion: `${e.ficha ? e.ficha + ". " : ""}${cifra(e.notas)} noticias de ${e.nombre}${nm > 1 ? ` en ${cifra(nm)} medios` : ""}, de la más nueva a la más vieja, con su resumen y la liga a su sitio oficial.`,
    canonica, claro, cuerpo, ld, robots: !filtrada && e.notas >= INDEXABLE ? INDEXAR : NO_INDEXAR, migas: [["Empresas", BASE + "/empresas"], [e.nombre, canonica]] }), { headers: cabeceras() });
}

// ── /sitemap-empresas.xml ────────────────────────────────────────────────────
export async function mapaEmpresas(env) {
  const r = await env.DB.prepare(`SELECT nombre, ultima FROM marcas_sitios WHERE notas >= ${INDEXABLE} AND sitio IS NOT NULL ORDER BY notas DESC LIMIT 40000`).all().then((x) => x.results).catch(() => []);
  return conjunto([urlXml(BASE + "/empresas", Date.now()), ...r.map((e) => urlXml(BASE + "/empresas/" + slugEmpresa(e.nombre), e.ultima))].join("\n"));
}
