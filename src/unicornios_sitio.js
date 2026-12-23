// RLR · Ricardo López Reyero · Las páginas de Unicornios: /unicornios (del más nuevo al más viejo, con su menú de temas) y
// /unicornios/<empresa> (qué hace, qué vende, cuánto vale, cuándo llegó y de dónde sale cada dato). Mismas fichas que Noticias.
import { pagina, esc, cifra, cabeceras, fechaDia, jsonDe, ICONO, INDEXAR, NO_INDEXAR, BASE, urlXml, conjunto, accionesPagina, ACCIONES_JS } from "./sitios.js";
import { SECTORES_UNI, llaveUni } from "./unicornios.js";
import { conMarca, MARCA } from "./marca.js";
import { NOMBRE_PAIS, bandera } from "./paises.js";

// Por ahora se enseñan los que llegaron desde octubre de 2026 (los 50 más recientes); al completar el resto se quita este corte
export const DESDE = "2026-10-01";
const VISIBLES = `estado = 'listo' AND fecha >= '${DESDE}'`;
const LIBRO = "2";   // cada foto nueva trae su propia versión, para que nadie vea la anterior guardada
const PAIS_CC = Object.fromEntries(Object.entries(NOMBRE_PAIS).map(([cc, n]) => [n, cc]));
const OTROS_NOMBRES = { "Emiratos Árabes Unidos": "AE", "EE. UU.": "US", "Estados Unidos de América": "US", "República Checa": "CZ", "Inglaterra": "GB", "Arabia Saudí": "SA", "Taiwan": "TW", "Holanda": "NL" };
export const flag = (p) => bandera(PAIS_CC[p] || OTROS_NOMBRES[p] || "");
// «Israel y Estados Unidos» lleva sus dos banderas y cabe en un renglón
const banderas = (p) => flag(p) || String(p || "").split(" y ").map(flag).filter(Boolean).join(" ");
const paisCorto = (p) => / y /.test(p) ? String(p).replace("Estados Unidos", "EE. UU.") : String(p || "");
const casa = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const img = (u, f = {}) => `/unicornios/img/${esc(u.id)}-${f.k || 0}.jpg?v=${f.v || LIBRO}`;

// «1,200 millones de dólares», «más de 1,000 millones de dólares»
const dinero = (n) => cifra(Math.round(n / 1e6));
export const vale = (u) => `${u.mas ? "más de " : ""}US$${dinero(u.usd)} millones`;

const centro = (f) => String(f.c || "50,50").split(",").map((x) => Number(x) + "%").join(" ");

// RLR · la ficha: sus fotos se deslizan ahí mismo; a la izquierda a qué se dedica, a la derecha el país y, abajo de él, la fecha.
// Todo cae a la misma altura en todas: un renglón de nombre, espacio para tres de resumen y luego las etiquetas.
function cartaUni(u, sinQuitar, k = 9) {
  const fotos = jsonDe(u.fotos, []).slice(0, 6), dom = casa(u.sitio), liga = "/unicornios/" + esc(u.id), varias = fotos.length > 1;
  const lam = (fotos.length ? fotos : [{}]).map((f, i) => `<img ${i ? "data-src" : "src"}="${img(u, f)}" alt="" ${i ? 'class="mas" ' : k < 6 ? 'fetchpriority="high" ' : 'loading="lazy" '}decoding="async" draggable="false" style="object-position:${esc(centro(f))}">`).join("");
  const flecha = (cl, nombre, d) => `<button type="button" class="g-fl ${cl}" title="${nombre}" aria-label="${nombre}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return `<article class="s-nota p-carta" data-id="${esc(u.id)}" data-area="${esc(u.sector || "Otro")}">
  <div class="p-foto u-fotos${varias ? " con-mas al-inicio" : ""}"><a class="u-tira" href="${liga}" tabindex="-1" draggable="false" aria-label="${esc(u.empresa)}${varias ? `: ${fotos.length} fotos` : ""}">${lam}</a>${varias ? `<div class="puntos" aria-hidden="true">${fotos.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>${flecha("g-ant", "Foto anterior", "M15 5l-7 7 7 7")}${flecha("g-sig", "Foto siguiente", "M9 5l7 7-7 7")}` : ""}</div>
  <a class="p-liga" href="${liga}">
  <div class="p-tx">
    <div class="u-cab"><span class="u-que"><span class="u-logo">${esc(String(u.empresa || "").slice(0, 1).toUpperCase())}${dom ? `<img src="/medio/${esc(dom)}" alt="" width="22" height="22" loading="lazy" onerror="this.remove()">` : ""}</span><span>${esc(u.sector || "")}</span></span><span class="u-donde"><b>${u.pais ? `${banderas(u.pais)} ${esc(paisCorto(u.pais))}` : ""}</b><time datetime="${esc(u.fecha)}">${esc(fechaDia(u.fecha))}</time></span></div>
    <h2>${esc(u.empresa)}</h2>
    <p class="u-frase">${esc(u.frase)}.</p>
    <p class="p-insignias"><span class="p-ins si">Vale ${vale(u)}</span>${u.etapa ? `<span class="p-ins">${esc(u.etapa)}</span>` : ""}</p>
  </div></a>
  <div class="pie p-pie"><a class="leer" href="${liga}">Leer más</a><span class="esp"></span><button type="button" class="icono gusta" data-acc="fav" title="Favorito" aria-label="Guardar en favoritos">${ICONO.corazon}</button><button type="button" class="icono" data-acc="copiar" title="Copiar la liga" aria-label="Copiar la liga">${ICONO.liga}</button><button type="button" class="icono" data-acc="compartir" title="Compartir" aria-label="Compartir">${ICONO.compartir}</button></div>
  ${sinQuitar ? "" : `<button type="button" class="quitar" data-acc="quitar" title="No me interesa" aria-label="No me interesa: quitar esta empresa">${ICONO.tacha}</button>`}
</article>`;
}

export async function directorioUnicornios(env, url, claro) {
  const favoritas = url.searchParams.get("ver") === "favoritas";
  const us = await env.DB.prepare(`SELECT * FROM unicornios WHERE ${VISIBLES} ORDER BY fecha DESC, usd DESC LIMIT 400`).all().then((x) => x.results).catch(() => []);
  const hay = new Set(us.map((u) => u.sector)), chip = (attr, texto, on) => `<button type="button" ${attr} aria-pressed="${on ? "true" : "false"}"${on ? ' class="on"' : ""}>${esc(texto)}</button>`;
  const dentro = `<nav class="temas" id="temas" aria-label="Temas">${chip("data-todo", "Todo", true)}${SECTORES_UNI.filter((s) => hay.has(s)).map((s) => chip(`data-area="${esc(s)}"`, s)).join("")}</nav>`;
  const cuerpo = `<section class="p-cabeza"><div><h1>${favoritas ? "Tus unicornios favoritos" : "Los unicornios más nuevos del mundo"}</h1>${favoritas ? "" : `<p class="p-fecha">Empresas que acaban de llegar a valer mil millones de dólares</p>`}</div></section>
  <div class="p-lista u-rejilla" id="p-feed" data-base="unicornios" data-dia="${favoritas ? "" : "todos"}"${favoritas ? " data-favoritas" : ""}>${favoritas ? '<p class="s-cuenta">Buscando tus favoritos…</p>' : us.map((u, k) => cartaUni(u, false, k)).join("") || '<p class="s-cuenta">Se están preparando las primeras fichas.</p>'}</div>
  <p class="s-cuenta p-nada" id="p-nada" hidden>Con esos temas no hay unicornios${favoritas ? " en tus favoritos" : ""}. <button type="button" class="boton" data-acc="todas">Ver todos</button></p>
  <div class="aviso" id="p-aviso" role="status" hidden></div>
  <section class="s-bloque p-como" aria-labelledby="p-como"><h2 class="s-h2" id="p-como">Cómo se hace</h2>
    <p class="s-cuenta">Un unicornio es una empresa privada, que no cotiza en bolsa, valuada en mil millones de dólares o más. Todos los días a las 6:30 de la mañana (hora de México) se revisan los medios para encontrar a las que llegaron por primera vez. Cada ficha se escribe en español con IA a partir del sitio de la empresa y de las noticias, y dice de dónde sale su valuación. Cada ficha se queda guardada como era la empresa cuando llegó: la valuación es la del día en que se anunció y puede haber cambiado. No es una recomendación para invertir.</p></section>
  <script src="/papers-lector.js?v=6" defer></script>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Unicornios · las empresas que acaban de llegar a mil millones de dólares", url: BASE + "/unicornios", inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" },
    mainEntity: { "@type": "ItemList", itemListElement: us.slice(0, 100).map((u, i) => ({ "@type": "ListItem", position: i + 1, url: BASE + "/unicornios/" + u.id, name: u.empresa })) } };
  return new Response(pagina({ titulo: "Unicornios nuevos: las empresas que acaban de llegar a mil millones de dólares · Noticias CapitalTorreon", descripcion: "Los unicornios más nuevos del mundo, del más reciente al más antiguo: qué hace cada empresa, qué vende, de dónde es y cuánto vale. Se actualiza todos los días.",
    canonica: BASE + "/unicornios", robots: favoritas ? NO_INDEXAR : INDEXAR, migas: [["Unicornios", BASE + "/unicornios"]], claro, cuerpo, ld, modo: "unicornios", menu: { ver: favoritas ? "favoritas" : "dia", dentro }, imagen: us[0] ? BASE + img(us[0]) : undefined }), { headers: cabeceras() });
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
  const u = await env.DB.prepare("SELECT * FROM unicornios WHERE id = ? AND estado = 'listo'").bind(id).first().catch(() => null); if (!u) return null;
  ctx.waitUntil(env.DB.prepare("UPDATE unicornios SET vistas = vistas + 1 WHERE id = ?").bind(id).run().catch(() => {}));
  const mas = await env.DB.prepare(`SELECT * FROM unicornios WHERE ${VISIBLES} AND id <> ? ORDER BY sector = ? DESC, fecha DESC LIMIT 6`).bind(id, u.sector).all().then((x) => x.results).catch(() => []);
  const d = jsonDe(u.datos, {}), fotos = jsonDe(u.fotos, []), fuentes = jsonDe(u.fuentes, []), canonica = BASE + "/unicornios/" + u.id, dom = casa(u.sitio);
  const credito = (f) => f.casa ? "Ilustración hecha con IA; no es una foto de la empresa" : `Foto: <a href="${esc(f.l)}" target="_blank" rel="noopener">${esc(f.de)}</a>`;
  const lam = fotos.map((f, i) => `<div class="p-lam"><img src="${img(u, f)}" alt="${esc(u.empresa)}: ${esc(u.frase)}" ${i ? 'loading="lazy" ' : ""}decoding="async" style="object-position:${esc(centro(f))}"><span class="u-credito">${credito(f)}</span></div>`).join("");
  const figura = !fotos.length ? "" : `<figure class="p-figura p-carrusel"><div class="p-car" tabindex="0" aria-label="${fotos.length} ${fotos.length === 1 ? "foto" : "fotos; desliza a la derecha"}">${lam}</div>${fotos.length > 1 ? `<div class="p-car-pie"><span>${fotos.length} fotos · desliza →</span><span class="p-car-pts">${fotos.map((_, i) => `<i${i ? "" : ' class="si"'}></i>`).join("")}</span></div><script>(()=>{const c=document.currentScript.parentNode,r=c.querySelector('.p-car'),ps=c.querySelectorAll('.p-car-pts i');r.addEventListener('scroll',()=>{const k=Math.round(r.scrollLeft/r.clientWidth);ps.forEach((x,j)=>x.classList.toggle('si',j===k))},{passive:true})})()</script>` : ""}</figure>`;
  const lugar = [u.ciudad, u.pais].filter(Boolean).join(", "), dato = (t, v) => v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "";
  const cuerpo = `<article class="p-lectura" data-id="${esc(u.id)}">
    <header class="p-cab">
      <p class="s-meta">${dom ? `<img class="u-logo-ch" src="/medio/${esc(dom)}" alt="" width="18" height="18" onerror="this.remove()">` : ""}<span>${esc(u.sector || "")}</span>${u.pais ? `<i>·</i><span>${banderas(u.pais)} ${esc(u.pais)}</span>` : ""}<i>·</i><time datetime="${esc(u.fecha)}">${esc(fechaDia(u.fecha))}</time></p>
      <h1>${esc(u.empresa)}</h1>
      <p class="u-dia">Así era cuando se volvió unicornio</p>
    </header>
    ${figura}
    <p class="p-frase">${esc(u.frase)}.</p>
    <dl class="u-datos">${dato("Vale", vale(u) + (u.mas ? "" : ""))}${dato("Llegó a unicornio", esc(fechaDia(u.fecha)))}${dato("Ronda", [esc(u.etapa), u.monto ? `US$${dinero(u.monto)} millones` : ""].filter(Boolean).join(" · "))}${dato("Sede", esc(lugar))}${dato("Fundada", u.fundada || "")}${dato("Fundadores", (d.fundadores || []).map(esc).join(", "))}${dato("Invirtieron", (d.inversionistas || []).map(esc).join(", "))}</dl>
    <section class="p-sec"><h2>Qué hace</h2>${(d.que_hace || []).map((x) => `<p>${esc(x)}</p>`).join("")}</section>
    ${(d.vende || []).length ? `<section class="p-sec u-vende"><h2>Qué vende</h2><ul>${d.vende.map((x) => { const i = x.indexOf(":"); return `<li>${i > 0 && i < 70 ? `<strong>${esc(x.slice(0, i))}:</strong>${esc(x.slice(i + 1))}` : esc(x)}</li>`; }).join("")}</ul></section>` : ""}
    ${d.clientes ? `<section class="p-sec"><h2>Quién la usa</h2><p>${esc(d.clientes)}</p></section>` : ""}
    ${d.camino ? `<section class="p-sec"><h2>De dónde venía</h2><p>${esc(d.camino)}</p></section>` : ""}
    <div class="u-acciones">${accionesPagina(canonica, u.empresa + ": " + u.frase, u.sitio)}</div>
    <section class="p-cita" aria-labelledby="u-fuentes"><h2 id="u-fuentes">De dónde sale</h2>
      <p class="p-nota">Ficha escrita en español con IA a partir del sitio de la empresa y de estas noticias. Esta ficha se queda como registro del momento en que llegó a unicornio: las fotos y los datos son los que había entonces, y la valuación es la del ${esc(fechaDia(u.fecha))}. Hoy puede ser distinta. No es una recomendación para invertir.</p>
      <ul class="u-fuentes">${fuentes.map((f) => `<li><a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t)}</a> <small>${esc(f.f)}</small></li>`).join("")}</ul></section>
  </article>
  ${mas.length ? `<section class="s-bloque"><h2 class="s-h2">Más unicornios nuevos</h2><div class="p-lista u-rejilla" data-base="unicornios">${mas.map((x) => cartaUni(x, true)).join("")}</div></section>` : ""}
  <div class="s-aviso" role="status" hidden></div><div class="aviso" id="p-aviso" role="status" hidden></div>
  <script>${ACCIONES_JS}</script>
  <script src="/papers-lector.js?v=6" defer></script>`;
  const org = { "@type": "Organization", name: u.empresa, description: u.frase, ...(u.sitio ? { url: u.sitio } : {}), ...(u.fundada ? { foundingDate: String(u.fundada) } : {}), ...((d.fundadores || []).length ? { founder: d.fundadores.map((n) => ({ "@type": "Person", name: n })) } : {}), ...(u.pais ? { address: { "@type": "PostalAddress", ...(u.ciudad ? { addressLocality: u.ciudad } : {}), addressCountry: PAIS_CC[u.pais] || OTROS_NOMBRES[u.pais] || u.pais } } : {}) };
  const ld = { "@context": "https://schema.org", "@type": "Article", "@id": canonica, url: canonica, headline: corto(`${u.empresa}, nuevo unicornio: ${u.frase}`, 110), description: u.resumen, inLanguage: "es-MX", datePublished: new Date(u.listo || u.creado).toISOString(), dateModified: new Date(u.listo || u.creado).toISOString(), image: fotos.map((f) => BASE + img(u, f)), author: { "@id": BASE + "/#casa" }, publisher: { "@id": BASE + "/#casa" }, isPartOf: { "@id": BASE + "/#sitio" }, about: org, citation: fuentes.map((f) => ({ "@type": "NewsArticle", name: f.t, url: f.u })) };
  return new Response(pagina({ titulo: `${u.empresa}: qué hace y cuánto vale el nuevo unicornio${u.pais ? " de " + u.pais : ""} · Unicornios`, descripcion: u.resumen, canonica, robots: INDEXAR, tipo: "article", migas: [["Unicornios", BASE + "/unicornios"], [u.empresa, canonica]], claro, cuerpo, ld, modo: "unicornios", imagen: fotos.length ? BASE + img(u, fotos[0]) : undefined, imagenAlt: `${u.empresa}: ${u.frase}` }), { headers: cabeceras() });
}
const corto = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s);

export async function mapaUnicornios(env) {
  const r = await env.DB.prepare(`SELECT id, listo, fotos FROM unicornios WHERE ${VISIBLES} ORDER BY fecha DESC LIMIT 20000`).all().then((x) => x.results).catch(() => []);
  return new Response(conjunto([urlXml(BASE + "/unicornios", Date.now()), ...r.map((u) => urlXml(BASE + "/unicornios/" + u.id, u.listo, `<image:image><image:loc>${BASE}${img(u, JSON.parse(u.fotos)[0])}</image:loc></image:image>`))].join("\n")), { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}

export async function rutaUnicornios(req, env, ctx, url, claro) {
  const p = url.pathname;
  if (p === "/unicornios" || p === "/unicornios/") return directorioUnicornios(env, url, claro);
  if (p === "/unicornios/fichas") return fichasUnicornios(env, url);
  if (p.startsWith("/unicornios/img/")) return imagenUni(env, url);
  return (await sitioUnicornio(env, ctx, url, claro)) || Response.redirect(url.origin + "/unicornios", 302);
}
