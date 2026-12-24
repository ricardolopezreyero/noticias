// RLR · Ricardo López Reyero · Quién pone el dinero:
// /capital                 el ranking de quienes han invertido en más unicornios, con buscador, y las rondas que traen las noticias
// /capital/<fondo>         su micrositio: primero sus unicornios, luego todas las noticias que lo nombran
// /unicornios/monitor      los últimos meses, en src/unicornios_monitor.js
// /unicornios/reportes     las gráficas: por año, país y tema, qué fue de cada generación y quién ha invertido en más
import { pagina, esc, cifra, cabeceras, fechaDia, BASE, INDEXAR, NO_INDEXAR, usdM, tonoDe, caraFondo, barrasH, notasDeRondas, fondosDeRondas, tarjetaRonda, fichaFeed, COLUMNAS, FILTRO_JS, FAV_JS, ICONO_RED, SVG_F, TEMAS_NOMBRE, lista3, sinAcentosTx, urlXml, conjunto } from "./sitios.js";
import { caja, boton } from "./filtros_boton.js";
import { SECTOR_SLUG } from "./capital.js";
import { COLOR_TEMA } from "./tarjeta.js";
import { SECTORES_UNI } from "./unicornios.js";
import { cartaUni, COLS, CADA, flag, llano } from "./unicornios_sitio.js";
import { ligaPais } from "./paises.js";

const _RLR = "Ricardo López Reyero";
const filas = (q) => q.all().then((x) => x.results).catch((e) => { console.warn("fondos:", e?.message); return []; });
const uni = (n) => `${cifra(n)} ${n === 1 ? "unicornio" : "unicornios"}`;
export const pestanas = (cual) => `<nav class="s-chips u-pest" aria-label="Unicornios">${[["/unicornios", "Empresas"], ["/capital", "Quién invierte"], ["/unicornios/monitor", "Monitor"], ["/unicornios/reportes", "Gráficas"]].map(([u, t]) => `<a class="s-chip${u === cual ? " on" : ""}" href="${u}"${u === cual ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
// Se indexa el micrositio que ya dice algo: dos cosas ligadas o su propia descripción
const VALE = "(unicornios + rondas + MIN(noticias, 5) >= 2 OR descripcion <> '')";

// Si la empresa de una ronda es un unicornio, su nombre lleva a su ficha
async function suEmpresa(db, rs) { const m = await (await import("./cruces_sitio.js")).unisDeRondas(db, rs.map((r) => r.id)); for (const r of rs) r.uni = m.get(r.id) || ""; }

// ── /capital ──
const POR = 100;
async function buscarFondos(env, q, p) {
  const n = sinAcentosTx(q).replace(/[^a-z0-9 ]/g, " ").trim(), w = n ? "AND (llave LIKE ?1 OR nombre LIKE ?2 OR nombres LIKE ?2 OR id LIKE ?3)" : "", v = n ? [`%${n}%`, `%${q.replace(/[%_"]/g, "")}%`, `%${n.replace(/ +/g, "-")}%`] : [];
  // El lugar es el de la lista completa, aunque se busque; los empatados comparten lugar
  const [r, c] = await Promise.all([
    filas(env.DB.prepare(`SELECT * FROM (SELECT id, llave, nombre, nombres, tipo, sitio, unicornios, noticias, rondas, RANK() OVER (ORDER BY unicornios DESC) AS lugar, (SELECT SUM(lidera) FROM unicornio_fondos x WHERE x.fondo = fondos.id) AS cabeza FROM fondos WHERE unicornios > 0) WHERE 1 ${w} ORDER BY unicornios DESC, cabeza DESC, noticias DESC, nombre LIMIT ${POR + 1} OFFSET ${(p - 1) * POR}`).bind(...v)),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM fondos WHERE unicornios > 0 ${w}`).bind(...v).first().catch(() => null),
  ]);
  return { fs: r.slice(0, POR), mas: r.length > POR, total: c?.n || 0 };
}
const renglon = (f) => `<tr><td>${f.lugar}</td><td><a class="c-tf" href="/capital/${esc(f.id)}">${caraFondo(f)}<span><b>${esc(f.nombre)}</b>${f.tipo ? `<small>${esc(f.tipo)}</small>` : ""}</span></a></td><td><b>${cifra(f.unicornios)}</b></td><td>${cifra(f.cabeza || 0)}</td><td>${cifra(f.noticias)}</td></tr>`;
export async function listaFondos(env, url) {
  const q = String(url.searchParams.get("q") || "").trim().slice(0, 60), p = Math.max(1, Math.min(200, Number(url.searchParams.get("p")) || 1)), { fs, mas, total } = await buscarFondos(env, q, p);
  return new Response(fs.map(renglon).join(""), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=120", "x-total": String(total), "x-mas": mas ? "1" : "", "x-robots-tag": "noindex" } });
}
const LISTA_JS = `(function(){var d=document,f=d.getElementById('c-busca'),t=d.querySelector('#c-tabla tbody'),m=d.getElementById('c-mas'),c=d.getElementById('c-total'),p=1,k=0,r=0;
function trae(n){var v=++k,q=f.q.value.trim();fetch('/capital/lista?p='+n+'&q='+encodeURIComponent(q)).then(function(x){if(!x.ok)throw 0;return x.text().then(function(h){if(v!==k)return;if(n===1)t.innerHTML=h;else t.insertAdjacentHTML('beforeend',h);p=n;m.hidden=!x.headers.get('x-mas');var y=Number(x.headers.get('x-total'))||0;c.textContent=y?y.toLocaleString('en-US')+(y===1?' inversionista':' inversionistas'):'No hay ninguno con ese nombre'})}).catch(function(){})}
f.addEventListener('submit',function(e){e.preventDefault();trae(1)});f.q.addEventListener('input',function(){clearTimeout(r);r=setTimeout(function(){trae(1)},300)});m.querySelector('a').addEventListener('click',function(e){e.preventDefault();trae(p+1)})})();`;

export async function directorioCapital(req, env, url, claro) {
  const db = env.DB, porSlug = Object.fromEntries(Object.entries(SECTOR_SLUG).map(([k, v]) => [v, k])), tema = porSlug[url.searchParams.get("tema")] ? url.searchParams.get("tema") : "", sector = porSlug[tema] || "";
  const q = String(url.searchParams.get("q") || "").trim().slice(0, 60), p = Math.max(1, Math.min(200, Number(url.searchParams.get("p")) || 1)), con = sector ? " AND sector = ?" : "", v = sector ? [sector] : [];
  const [sectores, tot, T, arriba, recientes, propios] = await Promise.all([
    filas(db.prepare("SELECT sector, COUNT(*) AS n, SUM(usd) AS usd FROM rondas WHERE tipo = 'ronda' AND sector <> '' GROUP BY sector ORDER BY usd DESC")),
    db.prepare(`SELECT COUNT(*) AS n, SUM(usd) AS usd, SUM(notas) AS notas, MIN(fecha) AS desde, MAX(fecha) AS hasta FROM rondas WHERE tipo = 'ronda'${con}`).bind(...v).first().catch(() => null),
    buscarFondos(env, q, p), q || p > 1 ? buscarFondos(env, "", 1) : null,
    filas(db.prepare(`SELECT * FROM rondas WHERE tipo = 'ronda'${con} ORDER BY fecha DESC, usd DESC LIMIT 24`).bind(...v)),
    sector ? [] : filas(db.prepare("SELECT * FROM rondas WHERE tipo = 'fondo' ORDER BY fecha DESC LIMIT 6")),
  ]);
  const ids = [...new Set([...recientes, ...propios].map((r) => r.id))], [fz, nz] = await Promise.all([fondosDeRondas(db, ids), notasDeRondas(db, ids)]);
  await suEmpresa(db, [...recientes, ...propios]);
  const R = arriba || T, top = R.fs.slice(0, 20), uno = top[0];
  const podio = top.slice(0, 5).map((f) => `<a class="c-pod" href="/capital/${esc(f.id)}"><i>${f.lugar}</i>${caraFondo(f)}<b>${esc(f.nombre)}</b><span><strong>${cifra(f.unicornios)}</strong> unicornios</span></a>`).join("");
  const cuerpo = `<section class="p-cabeza"><div><h1>Quién invierte en los unicornios</h1><p class="p-fecha ancha">${cifra(R.total)} fondos, empresas y personas que le pusieron dinero a una empresa que llegó a valer mil millones de dólares</p></div></section>
  ${pestanas("/capital")}
  ${sector || q || p > 1 ? "" : `<section class="s-bloque" aria-labelledby="c-g1"><h2 class="s-h2" id="c-g1">Los que tienen más unicornios</h2><div class="c-podio">${podio}</div>
  ${barrasG(top.slice(5).map((f) => ({ l: f.nombre, v: f.unicornios, u: "/capital/" + f.id, n: f.lugar, t: `${f.nombre}: ${uni(f.unicornios)}${f.cabeza ? `, encabezó una ronda en ${cifra(f.cabeza)}` : ""}` })), uno?.unicornios)}</section>`}
  <section class="s-bloque" aria-labelledby="c-todos"><h2 class="s-h2" id="c-todos">El ranking completo</h2>
    <form class="c-busca" id="c-busca" action="/capital" method="get" role="search"><input type="search" name="q" value="${esc(q)}" placeholder="Busca un fondo, una empresa o una persona" aria-label="Buscar inversionista" autocomplete="off" enterkeyhint="search"><noscript><button class="boton">Buscar</button></noscript></form>
    <p class="s-cuenta" id="c-total" role="status">${T.total ? `${cifra(T.total)} ${T.total === 1 ? "inversionista" : "inversionistas"}` : "No hay ninguno con ese nombre"}</p>
    <div class="c-tabla-caja"><table class="s-tabla c-tabla c-rank" id="c-tabla"><thead><tr><th>Lugar</th><th>Inversionista</th><th>Unicornios</th><th>Encabezó</th><th>Noticias</th></tr></thead><tbody>${T.fs.map(renglon).join("")}</tbody></table></div>
    <p class="u-mas" id="c-mas"${T.mas ? "" : " hidden"}><a class="boton" href="/capital?${new URLSearchParams({ ...(q ? { q } : {}), p: p + 1 })}">Ver más</a></p>
    <p class="s-cuenta">«Encabezó» es en cuántos de esos unicornios las notas dicen que encabezó una ronda. Cada inversionista cuenta con el nombre que da la fuente, juntando sus nombres viejos y los de sus propios fondos. HongShan y Peak XV fueron Sequoia China y Sequoia India hasta 2023: van aparte cuando la fuente los distingue. No es una recomendación para invertir.</p></section>
  <section class="s-bloque" aria-labelledby="c-rec"><h2 class="s-h2" id="c-rec">Las rondas más recientes en las noticias${sector ? ` · ${esc(sector)}` : ""}</h2>
    <p class="s-cuenta">${cifra(tot?.n)} rondas por ${esc(usdM(tot?.usd))}${tot?.desde ? `, del ${esc(fechaDia(tot.desde))} al ${esc(fechaDia(tot.hasta))}` : ""}. Cada ronda cuenta una vez, aunque la publiquen diez medios.</p>
    <nav class="s-chips" aria-label="Temas"><a class="s-chip${tema ? "" : " on"}" href="/capital#c-rec">Todos</a>${sectores.map((x) => `<a class="s-chip${x.sector === sector ? " on" : ""}" href="/capital?tema=${SECTOR_SLUG[x.sector] || "otro"}#c-rec">${esc(x.sector)} <small>${cifra(x.n)}</small></a>`).join("")}</nav>
    <div class="s-lista">${recientes.map((r) => tarjetaRonda(r, fz.get(r.id), nz.get(r.id))).join("") || `<p class="s-cuenta">Todavía no hay rondas.</p>`}</div></section>
  ${propios.length ? `<section class="s-bloque" aria-labelledby="c-pro"><h2 class="s-h2" id="c-pro">Fondos que levantaron dinero para invertir</h2><div class="s-lista">${propios.map((r) => tarjetaRonda(r, fz.get(r.id), nz.get(r.id))).join("")}</div></section>` : ""}
  <script>${LISTA_JS}</script>${PISTA_JS}`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Quién invierte en los unicornios", url: BASE + "/capital", inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" }, mainEntity: { "@type": "ItemList", numberOfItems: R.total, itemListElement: top.map((f, i) => ({ "@type": "ListItem", position: i + 1, url: BASE + "/capital/" + f.id, name: f.nombre })) } };
  return new Response(pagina({ titulo: "Ranking: los fondos que han invertido en más unicornios · Noticias CapitalTorreon", descripcion: `${uno ? `${uno.nombre} tiene ${uno.unicornios}. ` : ""}${cifra(R.total)} fondos, empresas y personas que invirtieron en unicornios: cuántos tiene cada quien, cuáles son y sus noticias.`,
    canonica: BASE + "/capital", robots: url.search ? NO_INDEXAR : INDEXAR, migas: [["Unicornios", BASE + "/unicornios"], ["Quién invierte", BASE + "/capital"]], claro, cuerpo, ld, modo: "unicornios" }), { headers: cabeceras() });
}

// ── /capital/<fondo> ──
const NOTAS = 240;
export async function sitioFondo(req, env, ctx, url, claro) {
  const id = decodeURIComponent(url.pathname.slice(9)).toLowerCase().replace(/\/+$/, ""); if (!/^[a-z0-9-]{1,130}$/.test(id)) return null;
  const db = env.DB, f = await db.prepare("SELECT * FROM fondos WHERE id = ?").bind(id).first();
  if (!f) { const a = await db.prepare("SELECT a FROM fondos_viejos WHERE id = ?").bind(id).first().catch(() => null); return a ? Response.redirect(BASE + "/capital/" + a.a, 301) : null; }   // se juntó con su nombre principal
  if (!f.unicornios && !f.rondas && !f.propios && !f.noticias) return null;
  ctx.waitUntil(db.prepare("UPDATE fondos SET vistas = vistas + 1 WHERE id = ?").bind(id).run().catch(() => {}));
  const [todos, us, notas, rondas, personas, socios, lugar] = await Promise.all([
    filas(db.prepare("SELECT u.id, u.empresa, u.fecha, u.pais, u.sector, x.lidera FROM unicornio_fondos x CROSS JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' WHERE x.fondo = ? ORDER BY u.fecha DESC, u.usd DESC, u.id").bind(id)),
    filas(db.prepare(`SELECT ${COLS.split(", ").map((c) => "u." + c).join(", ")} FROM unicornio_fondos x CROSS JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' WHERE x.fondo = ? ORDER BY u.fecha DESC, u.usd DESC, u.id LIMIT ${CADA}`).bind(id)),
    filas(db.prepare(`SELECT ${COLUMNAS} FROM fondo_noticias n CROSS JOIN articulos a ON a.id = n.art WHERE n.fondo = ? AND a.titulo IS NOT NULL ORDER BY n.t DESC LIMIT ${NOTAS}`).bind(id)),
    filas(db.prepare("SELECT r.*, rf.lidera AS rol FROM ronda_fondos rf CROSS JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = ? ORDER BY r.fecha DESC, r.usd DESC LIMIT 40").bind(id)),
    filas(db.prepare("SELECT nombre, MAX(cargo) AS cargo, COUNT(*) AS n FROM capital_personas WHERE fondo = ? GROUP BY nombre ORDER BY n DESC LIMIT 12").bind(id)),
    filas(db.prepare("SELECT g.id, g.nombre, COUNT(*) AS n FROM unicornio_fondos a CROSS JOIN unicornio_fondos b ON b.unicornio = a.unicornio AND b.fondo <> a.fondo JOIN fondos g ON g.id = b.fondo WHERE a.fondo = ? GROUP BY g.id HAVING n > 1 ORDER BY n DESC, g.unicornios DESC LIMIT 14").bind(id)),
    f.unicornios > 1 ? db.prepare("SELECT COUNT(*) + 1 AS n FROM fondos WHERE unicornios > ?").bind(f.unicornios).first().catch(() => null) : null,
  ]);
  const idsR = rondas.map((r) => r.id), [fz, nz] = await Promise.all([fondosDeRondas(db, idsR), notasDeRondas(db, idsR)]);
  await suEmpresa(db, rondas);
  const canonica = BASE + "/capital/" + id, persona = /Persona/.test(f.tipo || ""), n = todos.length, cabeza = todos.filter((u) => u.lidera).length, corto = f.nombre.replace(/ \(.*?\)$/, "");
  const cuenta = (k) => { const m = new Map(); for (const u of todos) { const x = k(u); if (x) m.set(x, (m.get(x) || 0) + 1); } return [...m]; };
  const temas = cuenta((u) => u.sector).sort((a, b) => b[1] - a[1]), paises = cuenta((u) => u.pais).sort((a, b) => b[1] - a[1]), anios = cuenta((u) => u.fecha.slice(0, 4)).sort((a, b) => a[0].localeCompare(b[0]));
  const web = (u) => /^https?:\/\//.test(u || "") ? u : "";
  const ligas = [[web(f.sitio), "Su página", "web"], [web(f.linkedin), "LinkedIn", "linkedin"], [web(f.x), "X", "x"]].filter((x) => x[0]);
  const detalle = [f.tipo, f.sede, f.fundado ? "desde " + f.fundado : ""].filter(Boolean).join(" · ");
  const cajas = [...(n ? [[cifra(n), n === 1 ? "unicornio" : "unicornios"]] : []), ...(cabeza ? [[cifra(cabeza), cabeza === 1 ? "la encabezó" : "los encabezó"]] : []), ...(f.noticias ? [[cifra(f.noticias), f.noticias === 1 ? "noticia" : "noticias"]] : []), ...(lugar ? [["#" + cifra(lugar.n), "en el ranking"]] : [])];
  const deNotas = {}; for (const a of notas) { const k = TEMAS_NOMBRE[a.tema] ? a.tema : "otros"; deNotas[k] = (deNotas[k] || 0) + 1; }
  const temasN = Object.entries(deNotas).sort((x, y) => (x[0] === "otros") - (y[0] === "otros") || y[1] - x[1]);
  const chipTema = ([k, c]) => `<button type="button" class="s-chip s-tema" data-tema="${k}" aria-pressed="false" style="--c:${COLOR_TEMA[k] || "var(--te)"}"><i aria-hidden="true"></i>${esc(TEMAS_NOMBRE[k])} <small>${cifra(c)}</small></button>`;
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/unicornios">Unicornios</a><i>›</i><a href="/capital">Quién invierte</a><i>›</i><span>${esc(corto)}</span></nav>
  <section class="s-autor c-fondo">
    ${caraFondo(f, true)}
    <div class="s-autor-tx">
      <h1>${esc(f.nombre)}</h1>
      ${detalle ? `<p class="s-autor-donde">${ligaPais(String(f.sede || "").split(", ").pop()) ? esc(detalle).replace(esc(f.sede), `<a href="${ligaPais(f.sede.split(", ").pop())}">${esc(f.sede)}</a>`) : esc(detalle)}</p>` : ""}
      ${f.descripcion ? `<p class="s-bio">${esc(f.descripcion)}</p>` : ""}
      ${f.promotor && !persona ? `<p class="c-promotor">Lo encabeza <b>${esc(f.promotor)}</b>${f.promotor_cargo ? `, ${esc(f.promotor_cargo.charAt(0).toLowerCase() + f.promotor_cargo.slice(1))}` : ""}${web(f.promotor_linkedin) ? ` · <a href="${esc(f.promotor_linkedin)}" target="_blank" rel="noopener nofollow">su LinkedIn</a>` : ""}</p>` : ""}
      <dl class="s-cifras s-cifras-cajas">${cajas.map(([v, t]) => `<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <div class="s-acciones s-redes">
        <button type="button" class="s-red s-red-comp s-comp-autor" data-u="${canonica}" data-t="${esc(f.nombre)} · sus unicornios" title="Compartir su página" aria-label="Compartir su página">${SVG_F.compartir}</button>
        ${ligas.map(([u, t, k]) => k === "web" ? `<a class="s-chip s-red-medio" href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t)}</a>` : `<a class="s-red" href="${esc(u)}" target="_blank" rel="noopener nofollow" title="${esc(t)}" aria-label="${esc(f.nombre)} en ${esc(t)}">${ICONO_RED[k]}</a>`).join("")}
      </div>
      <div id="c-priv" data-f="${esc(id)}" hidden></div>
    </div>
  </section>
  ${n ? `<section class="s-bloque" aria-labelledby="c-uni"><h2 class="s-h2" id="c-uni">${n === 1 ? "El unicornio donde invirtió" : `Los ${cifra(n)} unicornios donde invirtió`}</h2>
    ${caja("invirtio", id, n, `<div class="p-lista u-rejilla" data-base="unicornios">${us.map((u, k) => cartaUni(u, true, k)).join("")}</div>
    ${n > CADA ? `<p class="u-mas" id="c-mas-uni" data-n="${n}" data-cada="${CADA}" data-f="${esc(id)}"><button type="button" class="boton">Ver más unicornios</button></p><details class="c-notas c-todos-uni"><summary>Los ${cifra(n)}, en una lista</summary><p class="c-quien">${todos.map((u) => `<a class="c-f${u.lidera ? " lid" : ""}" href="/unicornios/${esc(u.id)}">${esc(u.empresa)}</a>`).join("")}</p></details>` : ""}`, { p: "u" })}</section>` : ""}
  ${n > 4 ? `<section class="s-bloque g-dos"><div class="g-caja" aria-labelledby="c-t1"><h2 class="s-h2" id="c-t1">En qué invierte</h2>${barrasG(temas.slice(0, 8).map(([l, v]) => ({ l, v, t: `${l}: ${uni(v)}`, u: l && l !== "Otro" ? "/unicornios/sector/" + llano(l) : "" })), temas[0]?.[1])}</div>
    <div class="g-caja" aria-labelledby="c-t2"><h2 class="s-h2" id="c-t2">En qué países</h2>${barrasG(paises.slice(0, 8).map(([l, v]) => ({ l, v, t: `${l}: ${uni(v)}`, b: flag(l), u: ligaPais(l) })), paises[0]?.[1])}</div></section>
  ${anios.length > 3 ? `<section class="s-bloque g-caja" aria-labelledby="c-t3"><h2 class="s-h2" id="c-t3">Cuándo llegaron a valer mil millones</h2>${columnas(corrido(anios).map(([a, v]) => ({ l: a, v, t: `${a}: ${uni(v)}` })))}</section>` : ""}` : ""}
  ${socios.length ? `<section class="s-bloque" aria-labelledby="c-con"><h2 class="s-h2" id="c-con">Con quién coincide más</h2><nav class="s-chips">${socios.map((s) => `<a class="s-chip" href="/capital/${esc(s.id)}">${esc(s.nombre)} <small>${uni(s.n)}</small></a>`).join("")}</nav></section>` : ""}
  ${personas.length ? `<section class="s-bloque" aria-labelledby="c-per"><h2 class="s-h2" id="c-per">Quiénes de ${esc(corto)} salen en las noticias</h2><ul class="c-personas">${personas.map((p) => `<li><b>${esc(p.nombre)}</b>${p.cargo ? `<small>${esc(p.cargo)}</small>` : ""}<span>${cifra(p.n)} ${p.n === 1 ? "nota" : "notas"}</span></li>`).join("")}</ul></section>` : ""}
  ${rondas.length ? `<section class="s-bloque" aria-labelledby="c-ron"><h2 class="s-h2" id="c-ron">Sus rondas en las noticias</h2>${caja("rondas", id, rondas.length, `<div class="s-lista">${rondas.slice(0, 6).map((r) => tarjetaRonda(r, fz.get(r.id), nz.get(r.id), r.rol, id)).join("")}</div>${rondas.length > 6 ? `<details class="c-mas-rondas"><summary class="boton">Ver las otras ${rondas.length - 6}</summary><div class="s-lista">${rondas.slice(6).map((r) => tarjetaRonda(r, fz.get(r.id), nz.get(r.id), r.rol, id)).join("")}</div></details>` : ""}`, { p: "r" })}</section>` : ""}
  ${notas.length ? `<section class="s-bloque" aria-labelledby="c-not"><h2 class="s-h2" id="c-not">${/Corporativo|Banco|Persona|Gobierno/.test(f.tipo || "") ? "Sus noticias de inversión" : "Las noticias donde sale"}</h2>
    <div class="s-filtros" role="group" aria-label="Filtrar las noticias de ${esc(corto)}">${boton("fondo", id, notas.length, { chips: "tema" })}<div class="s-chips s-chips-temas"><button type="button" class="s-chip s-todos on" aria-pressed="true">Todas <small>${cifra(notas.length)}</small></button>${temasN.length > 1 ? temasN.map(chipTema).join("") : ""}</div><p class="s-cuenta s-cuantas" aria-live="polite"></p></div>
    <div class="f-caja" data-de="fondo"><div class="s-notas" aria-label="Noticias de ${esc(corto)}"><div class="feed feed-sitio">${notas.map(fichaFeed).join("")}</div></div>
    ${f.noticias > notas.length ? `<p class="s-cuenta">Aquí están las ${cifra(notas.length)} más recientes de ${cifra(f.noticias)}.</p>` : ""}</div></section>` : ""}
  <p class="s-cuenta c-nota-pie">Sus unicornios salen de notas de prensa y listas públicas; puede faltar alguno. ${rondas.length ? "«Vale» y los montos son de la ronda completa, no de lo que puso cada quien. " : ""}${ligas.length ? "Los datos de contacto son los que publica en su propio sitio. " : ""}No es una recomendación para invertir.</p>
  <div class="s-aviso" role="status" hidden></div><div class="aviso" id="p-aviso" role="status" hidden></div>
  ${notas.length ? `<script>${FILTRO_JS}</script><script>${FAV_JS}</script>` : `<script>${COPIA_JS}</script>`}
  <script src="/papers-lector.js?v=11" defer></script>${PISTA_JS}`;
  const ld = { "@context": "https://schema.org", "@type": "ProfilePage", "@id": canonica, url: canonica, name: f.nombre, inLanguage: "es-MX", isPartOf: { "@id": BASE + "/#sitio" },
    mainEntity: { "@type": persona ? "Person" : "Organization", "@id": canonica + "#fondo", name: corto, url: web(f.sitio) || canonica, ...(f.descripcion ? { description: f.descripcion } : {}), ...(ligas.length ? { sameAs: ligas.map((x) => x[0]) } : {}), ...(f.fundado && !persona ? { foundingDate: String(f.fundado) } : {}) },
    ...(n ? { hasPart: { "@type": "ItemList", numberOfItems: n, itemListElement: todos.slice(0, 50).map((u, i) => ({ "@type": "ListItem", position: i + 1, url: BASE + "/unicornios/" + u.id, name: u.empresa })) } } : {}) };
  const ej = us.length ? lista3([...us].sort((a, b) => b.usd - a.usd).slice(0, 3).map((u) => u.empresa)) : "", foto = us[0] ? JSON.parse(us[0].fotos || "[]")[0] : null;
  const descripcion = `${n ? `${corto} invirtió en ${n === 1 ? `${us[0].empresa}, empresa que llegó` : `${uni(n)}, como ${ej}: empresas que llegaron`} a valer mil millones de dólares.` : `${corto}: sus rondas de inversión.`}${f.noticias ? ` Con ${f.noticias === 1 ? "la noticia" : `las ${cifra(f.noticias)} noticias`} donde sale.` : ""}`;
  const indexa = !url.search && (n + f.rondas + Math.min(f.noticias, 5) >= 2 || f.descripcion);
  return new Response(pagina({ titulo: `${corto}: ${n ? `${n === 1 ? "su unicornio" : `sus ${cifra(n)} unicornios`} y sus noticias` : "sus rondas y sus noticias"} · Noticias CapitalTorreon`, descripcion, canonica, robots: indexa ? INDEXAR : NO_INDEXAR, tipo: "profile",
    imagen: foto ? `${BASE}/unicornios/img/${us[0].id}-${foto.k || 0}.jpg?v=${foto.v || "2"}` : undefined, imagenAlt: us[0] ? us[0].empresa : undefined, migas: [["Unicornios", BASE + "/unicornios"], ["Quién invierte", BASE + "/capital"], [corto, canonica]], claro, cuerpo, ld, modo: "unicornios" }), { headers: cabeceras() });
}
const COPIA_JS = `document.addEventListener('click',function(e){var b=e.target.closest('.s-comp-autor');if(!b)return;var u=b.dataset.u;if(navigator.share)navigator.share({title:b.dataset.t,url:u}).catch(function(){});else navigator.clipboard.writeText(u).then(function(){var a=document.querySelector('.s-aviso');a.textContent='Liga copiada';a.hidden=false;setTimeout(function(){a.hidden=true},2000)})});`;

// Las que siguen, cuando pide ver más
export async function fichasDeFondo(env, url) {
  const id = url.pathname.split("/")[2], p = Math.max(1, Math.min(60, Number(url.searchParams.get("p")) || 1));
  const us = await filas(env.DB.prepare(`SELECT ${COLS.split(", ").map((c) => "u." + c).join(", ")} FROM unicornio_fondos x CROSS JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' WHERE x.fondo = ? ORDER BY u.fecha DESC, u.usd DESC, u.id LIMIT ${CADA} OFFSET ${(p - 1) * CADA}`).bind(id));
  return new Response(us.map((u) => cartaUni(u, true)).join(""), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=120", "x-robots-tag": "noindex" } });
}
// Los correos que publica cada fondo en su sitio: guardados para la casa, nunca en la página
export const correosDeFondo = (env, id) => filas(env.DB.prepare("SELECT correo, de FROM fondo_correos WHERE fondo = ? ORDER BY correo").bind(String(id || "").slice(0, 130)));

export async function mapaCapital(env) {
  const r = await filas(env.DB.prepare(`SELECT id, MAX(COALESCE(investigado, 0), COALESCE((SELECT MAX(t) FROM fondo_noticias n WHERE n.fondo = fondos.id), 0)) AS t FROM fondos WHERE ${VALE} GROUP BY id ORDER BY unicornios DESC, noticias DESC LIMIT 45000`));
  return new Response(conjunto([urlXml(BASE + "/capital", Date.now()), urlXml(BASE + "/unicornios/monitor", Date.now()), urlXml(BASE + "/unicornios/reportes", Date.now()), ...r.map((x) => urlXml(BASE + "/capital/" + x.id, x.t || null))].join("\n")), { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

// ── Las gráficas ── (un solo color para cantidades; cuatro fijos para «qué fue de ella»; al tocar o pasar encima se dice el dato)
export function barrasG(l, max) { return `<div class="g-bar">${l.map((x) => { const a = x.u ? "a" : "div"; return `<${a} class="g-r"${x.u ? ` href="${esc(x.u)}"` : ' tabindex="0"'} data-t="${esc(x.t || "")}"><span class="g-l">${x.n ? `<i>${x.n}</i>` : ""}${x.b ? x.b + " " : ""}${esc(x.l)}</span><span class="g-b"><b style="--v:${Math.max(0.006, x.v / (max || 1)).toFixed(4)}"></b><em>${cifra(x.v)}${x.d ? `<small>${esc(x.d)}</small>` : ""}</em></span></${a}>`; }).join("")}</div>`; }
function columnas(l, clase = "") { const max = Math.max(1, ...l.map((x) => x.v)), ult = l.length - 1; return `<div class="g-cols${l.length > 14 ? " muchas" : ""}${clase}">${l.map((x, i) => { const a = x.u ? "a" : "div"; return `<${a} class="g-c${x.v === max || i === ult ? " hi" : ""}"${x.u ? ` href="${esc(x.u)}"` : ' tabindex="0"'} data-t="${esc(x.t)}"><span class="g-p"><em>${x.v ? cifra(x.v) : ""}</em><b style="--v:${(x.v / max).toFixed(4)}"></b></span><small>${/^\d{4}$/.test(x.l) ? `<u>${x.l.slice(0, 2)}</u>${x.l.slice(2)}` : esc(x.l)}</small></${a}>`; }).join("")}</div>`; }
const corrido = (l) => { const m = new Map(l), a = Number(l[0][0]), b = Number(l[l.length - 1][0]); return Array.from({ length: b - a + 1 }, (_, i) => [String(a + i), m.get(String(a + i)) || 0]); };
export const tabla = (cab, fs) => `<details class="g-tabla"><summary>Ver los números</summary><div class="c-tabla-caja"><table class="s-tabla"><thead><tr>${cab.map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${fs.map((r) => `<tr>${r.map((x) => `<td>${typeof x === "number" ? cifra(x) : x}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
export const PISTA_JS = `<script>(function(){var d=document,p=d.createElement('div');p.className='g-pista';p.hidden=true;p.setAttribute('role','status');d.body.append(p);function pon(e){var x=e.target.closest&&e.target.closest('[data-t]');if(!x||!x.dataset.t||x.matches('button')){p.hidden=true;return}p.textContent=x.dataset.t;p.hidden=false;var m=x.querySelector('b')||x,r=(m.getBoundingClientRect().height?m:x).getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight,l=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2)),t=r.top-h-8;p.style.left=l+'px';p.style.top=(t<70?r.bottom+8:t)+'px'}
d.addEventListener('pointerover',pon);d.addEventListener('focusin',pon);d.addEventListener('click',pon);addEventListener('scroll',function(){p.hidden=true},{passive:true})})()</script>`;
const FUE = [["", "Siguen privadas", "Sigue privada"], ["bolsa", "Salieron a bolsa", "Salió a bolsa"], ["adquirida", "Las compraron", "La compraron"], ["cerro", "Cerraron", "Cerró"]];

export async function reportesUnicornios(req, env, ctx, url, claro) {
  const db = env.DB, g = (k) => String(url.searchParams.get(k) || "").slice(0, 60).trim();
  const llave = new Request(BASE + "/unicornios/reportes" + url.search + (url.search ? "&" : "?") + "_v=3&_c=" + (claro ? 1 : 0)), ya = await caches.default.match(llave).catch(() => null); if (ya) return new Response(ya.body, { headers: cabeceras() });
  const todas = await filas(db.prepare("SELECT id, empresa, fecha, usd, pais, sector, destino, fundada FROM unicornios WHERE estado = 'listo'"));
  const listaDe = (k, l = todas) => { const m = new Map(); for (const u of l) for (const x of [].concat(k(u))) if (x) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(b[0])); };
  const enPais = (u) => String(u.pais || "").split(" y ");
  const anio = /^(19|20)\d\d$/.test(g("anio")) ? g("anio") : "", pais = listaDe(enPais).some((x) => x[0] === g("pais")) ? g("pais") : "", sector = SECTORES_UNI.includes(g("sector")) ? g("sector") : "", filtrado = !!(anio || pais || sector);
  const us = todas.filter((u) => (!anio || u.fecha.startsWith(anio)) && (!pais || enPais(u).includes(pais)) && (!sector || u.sector === sector)), ids = JSON.stringify(us.map((u) => u.id));
  const W = filtrado ? "AND x.unicornio IN (SELECT value FROM json_each(?1))" : "", b = (q) => filtrado ? q.bind(ids) : q;
  const [fondos, cadaAnio, cadaPais, parejas, nInv] = await Promise.all([
    filas(b(db.prepare(`SELECT f.id, f.nombre, f.sitio, COUNT(*) AS n, SUM(x.lidera) AS cabeza FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' JOIN fondos f ON f.id = x.fondo WHERE 1 ${W} GROUP BY f.id ORDER BY n DESC, cabeza DESC LIMIT 25`))),
    anio ? [] : filas(b(db.prepare(`SELECT * FROM (SELECT substr(u.fecha, 1, 4) AS k, f.id, f.nombre, COUNT(*) AS n, ROW_NUMBER() OVER (PARTITION BY substr(u.fecha, 1, 4) ORDER BY COUNT(*) DESC, SUM(x.lidera) DESC) AS r FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' JOIN fondos f ON f.id = x.fondo WHERE u.fecha >= '2012' ${W} GROUP BY 1, 2) WHERE r <= 3 AND n > 1 ORDER BY k DESC, r`))),
    pais ? [] : filas(b(db.prepare(`SELECT * FROM (SELECT u.pais AS k, f.id, f.nombre, COUNT(*) AS n, ROW_NUMBER() OVER (PARTITION BY u.pais ORDER BY COUNT(*) DESC, SUM(x.lidera) DESC) AS r FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' JOIN fondos f ON f.id = x.fondo WHERE 1 ${W} GROUP BY 1, 2) WHERE r <= 3 AND n > 1 ORDER BY k, r`))),
    filas(b(db.prepare(`WITH g AS (SELECT id, nombre FROM fondos ORDER BY unicornios DESC LIMIT 60) SELECT a.id AS a, a.nombre AS an, c.id AS b, c.nombre AS bn, COUNT(*) AS n FROM g a JOIN unicornio_fondos x ON x.fondo = a.id JOIN unicornio_fondos y ON y.unicornio = x.unicornio AND y.fondo > x.fondo JOIN g c ON c.id = y.fondo WHERE 1 ${W} GROUP BY 1, 3 HAVING n > 2 ORDER BY n DESC LIMIT 10`))),
    b(db.prepare(`SELECT COUNT(DISTINCT x.fondo) AS n FROM unicornio_fondos x WHERE 1 ${W}`)).first().catch(() => null),
  ]);
  const N = us.length, porAnio = listaDe((u) => u.fecha.slice(0, 4), us).sort((a, b) => a[0].localeCompare(b[0])), porPais = listaDe(enPais, us), porTema = listaDe((u) => u.sector, us), fue = FUE.map(([k, t]) => [t, us.filter((u) => u.destino === k).length]);
  const viejos = porAnio.filter((x) => x[0] < "2010").reduce((a, x) => a + x[1], 0), deAnio = porAnio.some((x) => x[0] >= "2010") ? corrido(porAnio.filter((x) => x[0] >= "2010")) : [];
  const edades = us.map((u) => Number(u.fecha.slice(0, 4)) - Number(u.fundada)).filter((x, i) => us[i].fundada && x >= 0 && x < 150).sort((a, b) => a - b), mediana = edades.length ? edades[edades.length >> 1] : null, hist = Array.from({ length: 17 }, (_, i) => edades.filter((e) => i === 16 ? e >= 16 : e === i).length);
  const RANGOS = [["Justo mil", 0, 1.05e9], ["De mil a 1,500", 1.05e9, 1.5e9], ["De 1,500 a 2,000", 1.5e9, 2e9], ["De 2,000 a 5,000", 2e9, 5e9], ["De 5,000 a 10,000", 5e9, 1e10], ["Más de 10,000", 1e10, Infinity]], valor = RANGOS.map(([l, a, z]) => [l, us.filter((u) => u.usd >= a && u.usd < z).length]);
  const grandes = [...us].sort((a, b) => b.usd - a.usd).slice(0, 10), pct = (x) => Math.round(100 * x / (N || 1));
  const op = (l, v) => l.map(([x, n]) => `<option value="${esc(x)}"${x === v ? " selected" : ""}>${esc(x)} (${cifra(n)})</option>`).join("");
  const generaciones = corrido(porAnio.length ? porAnio : [["2026", 0]]).map(([a]) => a).filter((a) => a >= "2012").map((a) => { const l = us.filter((u) => u.fecha.startsWith(a)); return { a, n: l.length, v: FUE.map(([k]) => l.filter((u) => u.destino === k).length) }; }).filter((x) => x.n).reverse();
  const aniosM = corrido([["2014", 0], ["2026", 0]]).map((x) => x[0]), temasM = porTema.slice(0, 12).map((x) => x[0]), celda = new Map(); for (const u of us) { const k = u.sector + u.fecha.slice(0, 4); celda.set(k, (celda.get(k) || 0) + 1); } const maxM = Math.max(1, ...temasM.flatMap((t) => aniosM.map((a) => celda.get(t + a) || 0)));
  const leyenda = `<p class="g-ley">${FUE.map(([, t], i) => `<span><i class="f${i}"></i>${t}</span>`).join("")}</p>`, seg = (v, n, de) => `<span class="g-seg">${v.map((x, i) => x ? `<b class="f${i}" tabindex="0" style="flex-grow:${x}" data-t="${esc(`${de}: ${FUE[i][1].toLowerCase()} ${cifra(x)} de ${cifra(n)} (${Math.round(100 * x / n)} %)`)}"></b>` : "").join("")}</span>`;
  const trios = (l, k) => { const m = new Map(); for (const x of l) { if (!m.has(x.k)) m.set(x.k, []); m.get(x.k).push(x); } return [...m]; }, quienes = (xs) => xs.map((x) => `<a href="/capital/${esc(x.id)}">${esc(x.nombre)}</a> <small>${cifra(x.n)}</small>`).join(", ");
  const paisesT = trios(cadaPais).map(([k, xs]) => [k, xs, porPais.find((p) => p[0] === k)?.[1] || 0]).filter((x) => x[2] >= 5).sort((a, b) => b[2] - a[2]).slice(0, 14);
  const sub = [anio, pais, sector].filter(Boolean).join(" · "), sec = (id, t, d, c) => `<section class="s-bloque g-caja" aria-labelledby="${id}"><h2 class="s-h2" id="${id}">${t}</h2>${d ? `<p class="s-cuenta">${d}</p>` : ""}${c}</section>`;
  const mejor = [...porAnio].sort((a, b) => b[1] - a[1])[0];
  const cuerpo = `<section class="p-cabeza"><div><h1>Los unicornios en gráficas</h1><p class="p-fecha ancha">${sub ? esc(sub) : "De dónde salen, de qué son, qué fue de ellos y quién les puso el dinero"}</p></div></section>
  ${pestanas("/unicornios/reportes")}
  <form class="u-busca g-filtros" action="/unicornios/reportes" method="get"><label>Año<select name="anio" onchange="this.form.submit()"><option value="">Todos</option>${op(listaDe((u) => u.fecha.slice(0, 4)).sort((a, b) => b[0].localeCompare(a[0])), anio)}</select></label><label>País<select name="pais" onchange="this.form.submit()"><option value="">Todos</option>${op(listaDe(enPais), pais)}</select></label><label>Tema<select name="sector" onchange="this.form.submit()"><option value="">Todos</option>${op(listaDe((u) => u.sector), sector)}</select></label><noscript><button class="boton">Ver</button></noscript></form>
  ${filtrado ? '<p class="s-cuenta"><a href="/unicornios/reportes">Quitar los filtros</a></p>' : ""}
  ${!N ? `<p class="s-cuenta">No hay unicornios con esos filtros.</p>` : `<dl class="g-cifras"><div><dt>${N === 1 ? "unicornio" : "unicornios"}</dt><dd>${cifra(N)}</dd></div><div><dt>${porPais.length === 1 ? "país" : "países"}</dt><dd>${cifra(porPais.length)}</dd></div><div><dt>inversionistas</dt><dd>${cifra(nInv?.n)}</dd></div><div><dt>años tardó la mitad, o menos</dt><dd>${mediana ?? "–"}</dd></div></dl>
  ${fondos.length ? sec("g-f", "Quién ha invertido en más unicornios", "", barrasG(fondos.map((f, i) => ({ l: f.nombre, v: f.n, n: fondos.findIndex((y) => y.n === f.n) + 1, u: "/capital/" + f.id, t: `${f.nombre}: ${uni(f.n)}${f.cabeza ? `, encabezó una ronda en ${cifra(f.cabeza)}` : ""}` })), fondos[0].n) + `<p class="s-cuenta"><a href="/capital">El ranking completo</a></p>`) : ""}
  ${anio || deAnio.length < 2 ? "" : sec("g-a", "Cuántos llegaron cada año", `El año con más fue ${mejor[0]}, con ${cifra(mejor[1])}.${viejos ? ` Antes de 2010 hubo ${cifra(viejos)}.` : ""}`, columnas(deAnio.map(([a, v]) => ({ l: a, v, u: v ? "/unicornios/anio/" + a : "", t: `${a}: ${uni(v)}` })), " alto") + tabla(["Año", "Unicornios"], [...porAnio].reverse().map(([a, v]) => [a, v])))}
  <div class="g-dos">${pais ? "" : sec("g-p", "De qué país son", porPais.length > 15 ? "Los 15 con más." : "", barrasG(porPais.slice(0, 15).map(([l, v]) => ({ l, v, b: flag(l), u: "/unicornios/reportes?pais=" + encodeURIComponent(l), t: `${l}: ${uni(v)}, ${pct(v)} %` })), porPais[0]?.[1]) + (porPais.length > 15 ? tabla(["País", "Unicornios"], porPais.map(([l, v]) => [esc(l), v])) : ""))}
  ${sector ? "" : sec("g-t", "De qué son", "", barrasG(porTema.map(([l, v]) => ({ l, v, u: "/unicornios/reportes?sector=" + encodeURIComponent(l), t: `${l}: ${uni(v)}, ${pct(v)} %` })), porTema[0]?.[1]))}</div>
  ${anio || sector || N < 40 ? "" : sec("g-m", "Qué estuvo de moda cada año", "Entre más fuerte el color, más unicornios de ese tema llegaron ese año.", `<div class="c-tabla-caja"><table class="g-mapa"><thead><tr><th></th>${aniosM.map((a) => `<th scope="col">${a}</th>`).join("")}</tr></thead><tbody>${temasM.map((t) => `<tr><th scope="row">${esc(t)}</th>${aniosM.map((a) => { const v = celda.get(t + a) || 0, k = Math.sqrt(v / maxM); return `<td${v ? ` data-t="${esc(`${t}, ${a}: ${uni(v)}`)}"` : ""}${k > 0.86 ? ' class="alto"' : ""} style="--k:${(k * 100).toFixed(0)}%">${v || ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`)}
  ${sec("g-d", "Qué fue de ellos", `${pct(fue[0][1])} % siguen privadas, ${pct(fue[1][1])} % salieron a bolsa, a ${pct(fue[2][1])} % las compraron y ${pct(fue[3][1])} % cerraron.`, leyenda + `<div class="g-gen"><div class="g-g"><small>${anio || "Todos"}</small>${seg(fue.map((x) => x[1]), N, anio || "Todos")}</div>${anio ? "" : generaciones.map((x) => `<div class="g-g"><small>${x.a}</small>${seg(x.v, x.n, "Los de " + x.a)}</div>`).join("")}</div>` + tabla(["Año en que llegó", ...FUE.map((x) => x[1])], [["Todos", ...fue.map((x) => x[1])], ...(anio ? [] : generaciones.map((x) => [x.a, ...x.v]))]))}
  <div class="g-dos">${edades.length > 4 ? sec("g-e", "Cuántos años tardaron", `Desde que se fundó hasta valer mil millones. La mitad lo logró en ${mediana} ${mediana === 1 ? "año" : "años"} o menos.`, columnas(hist.map((v, i) => ({ l: i === 16 ? "16+" : String(i), v, t: `${i === 16 ? "16 años o más" : i === 1 ? "1 año" : i === 0 ? "El mismo año" : i + " años"}: ${uni(v)}` })), " pocas") + `<p class="g-eje">años desde que se fundó</p>` + tabla(["Años", "Unicornios"], hist.map((v, i) => [i === 16 ? "16 o más" : String(i), v]))) : ""}
  ${sec("g-v", "Cuánto valían el día que llegaron", "En millones de dólares.", barrasG(valor.map(([l, v]) => ({ l, v, t: `${l}: ${uni(v)}` })), Math.max(...valor.map((x) => x[1]))))}</div>
  ${N > 4 ? sec("g-g", "Los que más valían al llegar", "Es la primera valuación de más de mil millones que encontramos publicada; alguno pudo llegar antes con una menor.", `<div class="c-tabla-caja"><table class="s-tabla g-lt"><tbody>${grandes.map((u, i) => `<tr><td>${i + 1}</td><td><a href="/unicornios/${esc(u.id)}">${esc(u.empresa)}</a></td><td>${u.fecha.slice(0, 4)}</td><td>US$${cifra(Math.round(u.usd / 1e6))} millones</td></tr>`).join("")}</tbody></table></div>`) : ""}
  ${cadaAnio.length ? sec("g-ya", "Quién invirtió en más, año por año", "Contando los unicornios que llegaron ese año.", `<div class="c-tabla-caja"><table class="s-tabla g-lt"><tbody>${trios(cadaAnio).map(([k, xs]) => `<tr><td><b>${k}</b></td><td>${quienes(xs)}</td></tr>`).join("")}</tbody></table></div>`) : ""}
  ${paisesT.length > 1 ? sec("g-yp", "Quién invirtió en más, país por país", "", `<div class="c-tabla-caja"><table class="s-tabla g-lt"><tbody>${paisesT.map(([k, xs, n]) => `<tr><td>${flag(k)} <b>${esc(k)}</b></td><td>${quienes(xs)}</td></tr>`).join("")}</tbody></table></div>`) : ""}
  ${parejas.length > 2 ? sec("g-j", "Los que más coinciden", "En cuántos unicornios invirtieron los dos, no siempre en la misma ronda.", barrasG(parejas.map((x) => ({ l: `${x.an.replace(/ \(.*\)/, "")} y ${x.bn.replace(/ \(.*\)/, "")}`, v: x.n, t: `${x.an} y ${x.bn}: ${uni(x.n)} en común` })), parejas[0].n)) : ""}`}
  <p class="s-cuenta c-nota-pie">Se actualiza solo cuando llega un unicornio nuevo. Cuenta a las ${cifra(todas.length)} empresas que tenemos con ficha; las de sede en dos países cuentan en los dos. No es una recomendación para invertir.</p>${PISTA_JS}`;
  const ld = { "@context": "https://schema.org", "@type": "Dataset", name: "Unicornios del mundo: por año, país, tema e inversionista", description: `${cifra(todas.length)} empresas que llegaron a valer mil millones de dólares siendo privadas, con su año, país, tema, inversionistas y qué fue de ellas.`, url: BASE + "/unicornios/reportes", inLanguage: "es-MX", creator: { "@id": BASE + "/#casa" }, isAccessibleForFree: true, temporalCoverage: `${porAnio[0]?.[0] || ""}/..`, isPartOf: { "@id": BASE + "/#sitio" } };
  const r = new Response(pagina({ titulo: "Unicornios en gráficas: por año, país, tema y quién invirtió · Noticias CapitalTorreon", descripcion: `${cifra(todas.length)} unicornios en gráficas: cuántos llegaron cada año, de qué país y tema son, cuántos salieron a bolsa o cerraron y qué fondos invirtieron en más.`, canonica: BASE + "/unicornios/reportes", robots: url.search ? NO_INDEXAR : INDEXAR, migas: [["Unicornios", BASE + "/unicornios"], ["Gráficas", BASE + "/unicornios/reportes"]], claro, cuerpo, ld, modo: "unicornios" }), { headers: cabeceras() });
  const copia = new Response(r.clone().body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } }); ctx.waitUntil(caches.default.put(llave, copia).catch(() => {}));
  return r;
}
