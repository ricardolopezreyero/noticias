// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · «Ir a <marca>»: los medios nombran empresas y casi nunca ponen su liga. Aquí se busca y se pone.
// 1 · El editor lee la noticia y dice de qué empresa, producto u organización trata (dos cuando mucho; en la mayoría, ninguna).
// 2 · Se juntan direcciones: las que ya conocemos, las que propone el editor, las que la propia nota liga y las del buscador.
// 3 · Se entra a cada una. Solo se guarda si la página es de ESA empresa, no de otra que se llama igual. Ante la duda, no hay botón.
// Queda en articulos.importante.ligas = [{ n: "Blind Creator", u: "https://blindcreator.com" }]
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON } from "./ia.js";
import { bajar } from "./fuentes.js";
import { leerFeed } from "./rss.js";
import { NO_LEER } from "./unicornios.js";
import { LEER_NO } from "./unicornios_archivo.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const DIA = 864e5, HORA = 36e5;
const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), junto = (s) => plano(s).replace(/ /g, "");
const corta = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const host = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
const leer = (s) => { try { return JSON.parse(s || "null"); } catch { return null; } };
// Páginas que hablan de las empresas, pero no son de ellas: solo valen si la marca es esa
const AJENAS = /(^|\.)(wikipedia\.org|wikimedia\.org|wikidata\.org|fandom\.com|imdb\.com|medium\.com|substack\.com|github\.com|github\.io|play\.google\.com|apps\.apple\.com|amazon\.[a-z.]+|mercadolibre\.[a-z.]+|ebay\.[a-z.]+|glassdoor\.[a-z.]+|indeed\.[a-z.]+|trustpilot\.com|g2\.com|capterra\.[a-z.]+|producthunt\.com|zoominfo\.com|dnb\.com|bloomberg\.com|reuters\.com|yahoo\.com|marketwatch\.com|investing\.com|tradingview\.com|coinmarketcap\.com|coingecko\.com|softonic\.com|uptodown\.com|linktr\.ee|bit\.ly|t\.co|wa\.me|whatsapp\.com|goo\.gl|spotify\.com|eventbrite\.[a-z.]+|google\.[a-z.]+|doubleclick\.net|googletagmanager\.com|gstatic\.com)$/;
const VENTA = /domain (name )?(is )?(for sale|available|may be for sale)|buy this domain|dominio en venta|este dominio est[aá] (en venta|disponible)|parked (free|domain)|hugedomains|sedo\.com|dan\.com|afternic|domain has expired|account suspended|default web page|welcome to nginx|coming soon\b.{0,40}godaddy/i;
const RETO = /just a moment|attention required|access denied|verify (you are|that you)|are you a robot|enable javascript and cookies|captcha|403 forbidden|request blocked|pardon our interruption/i;

// ── 1 · ¿De quién habla? ─────────────────────────────────────────────────────
const QUIEN = `Lees una noticia y dices a qué sitio oficial querría entrar el lector después de leerla para conocer más: el de la empresa, marca, producto, app, startup, fondo, museo, festival, universidad u organización de la que TRATA la nota.
Contesta SOLO JSON: {"marcas":[{"nombre":"","que":"","dominios":[""],"dueña":"","dominio_dueña":""}]}
- Si el título o el resumen dicen que una empresa, producto, app o proyecto hizo, lanzó, abrió, vendió, compró, levantó, anunció, prepara, cambió o sufrió algo, esa va. También si es muy conocida. Ejemplos: «Tencent lanza Hy4.1 Flash» → Tencent. «Ant Group abre el código de Ling» → Ant Group. «Freenet 1.0 se lanza tras 25 años» → Freenet. «Los agentes ya generan el 40 % de los cambios en GitHub» → GitHub. «Google reemplaza sus Gems de Gemini» → Gemini. «Zouk recauda una ronda liderada por Tata» → solo Zouk.
- Máximo 2, de la más importante a la menos. Dos solo cuando la nota de verdad trata de las dos (una compra, una alianza, una comparación).
- Si la nota es de política, ciencia, clima, salud, economía de un país o de varias empresas a la vez sin una protagonista: {"marcas":[]}.
- NO van: las que solo se mencionan de paso, dan un dato, invierten, opinan o trabajan con la protagonista; el medio que publica la nota; personas; países, gobiernos, ministerios, ejércitos, policías, juzgados, partidos y políticos; equipos y ligas de deportes si la nota es un resultado; revistas científicas y universidades que solo hicieron un estudio; índices de bolsa; criptomonedas en general.
- Si la nota es de muertes, un accidente, abuso, una guerra o una tragedia: {"marcas":[]}. Un ataque informático a una empresa sí lleva a la empresa atacada. Tampoco van fraudes, estafas, piratería, apuestas, casinos, contenido para adultos, armas ni drogas.
- nombre: como se conoce la marca, corto y sin «Inc.» ni «S.A.» («Blind Creator», «Nvidia»). Si la nota es de un producto que tiene su propio sitio, el producto («ChatGPT»); si no lo tiene, la empresa que lo hace («Apple», no «iPhone 18»).
- que: qué es, en máximo 18 palabras, con lo que sirva para no confundirla con otra del mismo nombre: giro, país o ciudad, fundadores.
- dominios: hasta 3 direcciones de su sitio oficial, de la más segura a la menos: primero la mundial («blindcreator.com»), luego la de México («volkswagen.com.mx»). La de un producto puede ser una parte de otra («gemini.google.com»). Si no la conoces, las más probables.
- dueña y dominio_dueña: solo si «nombre» es un producto o una app: la empresa que lo hace y su sitio («Google», «google.com»). Si no, vacíos.`;
export async function marcasDe(env, a) {
  const i = leer(a.importante) || {}, puntos = (Array.isArray(i) ? i : i.puntos || []).map((p) => (typeof p === "string" ? p : p?.texto || "")).join("\n");
  const o = await pedirJSON(env, QUIEN, `MEDIO: ${a.fuente || a.dominio} (${a.dominio})\nTÍTULO: ${a.titulo}\nTÍTULO ORIGINAL: ${a.titulo_orig || ""}\nRESUMEN: ${a.resumen || ""}\n${puntos}`.slice(0, 3500), { tokens: 500, ms: 40000, temp: 0 });
  if (!Array.isArray(o?.marcas)) throw new Error("no contestó");
  const van = new Set();
  const enTitulo = junto(a.titulo + " " + (a.titulo_orig || ""));
  return o.marcas.map((m) => ({ nombre: corta(m?.nombre, 40), que: corta(m?.que, 200), casa: corta(m?.["dueña"], 40), casaD: host("https://" + String(m?.["dominio_dueña"] || "").replace(/^https?:\/\//i, "")), dominios: (Array.isArray(m?.dominios) ? m.dominios : []).map((d) => host(/^https?:/i.test(d) ? d : "https://" + d)).filter((d) => /\.[a-z]{2,}$/.test(d)).slice(0, 3) }))
    .filter((m) => { const k = junto(m.nombre); if (k.length < 2 || van.has(k)) return false; van.add(k); return true; }).slice(0, 2)
    .filter((m, i, l) => !i || enTitulo.includes(junto(m.nombre)) && junto(m.casa) !== junto(l[0].nombre) && junto(l[0].casa) !== junto(m.nombre));   // la segunda, solo si también está en el título: si no, casi siempre va de paso. Un producto y su propia empresa son un solo botón
}

// ── 2 y 3 · Su sitio ─────────────────────────────────────────────────────────
// Entra a la portada. Dice a dónde llegó de verdad (después de los desvíos) y qué dice esa página de sí misma. Solo lee el principio
const entrar = async (h) => (await tocar(h)) || (!h.startsWith("www.") && h.split(".").length <= 3 ? tocar("www." + h) : null);   // muchas grandes solo contestan con www
async function tocar(h) {
  const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 8000);
  try {
    const r = await fetch("https://" + h + "/", { signal: corte.signal, redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (compatible; NoticiasCT/1.0; +https://noticias.capitaltorreon.com)", accept: "text/html,*/*;q=0.5", "accept-language": "es-MX,es;q=0.9,en;q=0.7" } });
    let final = new URL(r.url || "https://" + h + "/"), t = "";
    const puerta = /^(accounts?|login|auth|signin|sso|consent|id)\./.test(final.hostname); if (puerta) final = new URL("https://" + h + "/");   // pide entrar con cuenta: es ella, pero no se puede leer
    if (r.body && /html|text/i.test(r.headers.get("content-type") || "html")) {
      const l = r.body.getReader(), d = new TextDecoder(); let n = 0;
      while (n < 260_000) { const { done, value } = await l.read(); if (done) break; n += value.length; t += d.decode(value, { stream: true }); }
      l.cancel().catch(() => {});
    }
    const titulo = corta((t.match(/<title[^>]*>([^<]{1,300})/i)?.[1] || "").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " "), 160);
    const desc = corta((t.match(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]*content=["']([^"']{10,400})/i) || t.match(/<meta[^>]+content=["']([^"']{10,400})["'][^>]*(?:name|property)=["'](?:og:)?description["']/i) || [])[1], 300);
    const texto = corta(t.replace(/<(script|style|noscript|svg)\b[\s\S]*?(<\/\1>|$)/gi, " ").replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " "), 500);
    if (r.status === 404 || r.status === 410 || r.status >= 500 && r.status !== 503) return null;
    const cerrada = puerta || r.status === 401 || r.status === 403 || r.status === 429 || r.status === 503 || RETO.test(titulo);
    if (!cerrada && VENTA.test(titulo + " " + desc + " " + texto)) return null;
    // Si la dirección lleva a una página dentro de otro sitio (webb.nasa.gov → science.nasa.gov/mission/webb), se guarda esa página
    const dentro = host(final.href) !== host("https://" + h) && !/^\/?([a-z]{2}([-_][a-z]{2,4})?\/?)?$/i.test(final.pathname) && !/\.(aspx?|php|html?|jsp)$|\/(home|index)\/?$/i.test(final.pathname);
    return { h: host(final.href), u: final.origin + (dentro ? final.pathname : ""), titulo: cerrada ? "" : titulo, desc: cerrada ? "" : desc, texto: cerrada ? "" : texto, cerrada };
  } catch { return null; } finally { clearTimeout(reloj); }
}
// Las direcciones que la propia nota liga y llevan el nombre de la marca
function deLaNota(html, m, suyo) {
  const k = junto(m.nombre), out = new Set();
  for (const x of String(html || "").matchAll(/<a\b[^>]*href=["'](https?:\/\/[^"'#?\s]+)/gi)) { const h = host(x[1]); if (h && h !== suyo && !h.endsWith("." + suyo) && junto(h).includes(k)) out.add(h); }
  return [...out].slice(0, 3);
}
const buscar = (q) => bajar(`https://www.bing.com/search?q=${encodeURIComponent(q)}&format=rss&setlang=es&cc=MX`, 8000).then((x) => leerFeed(x, { i: "es" })).then((l) => l.slice(0, 8).map((x) => ({ h: host(x.url), t: corta(x.titulo, 120), d: corta(x.desc, 180) }))).catch(() => []);
const vale = (h, m) => !!h && ((!NO_LEER.test(h) && !AJENAS.test(h) && !LEER_NO.test(h)) || junto(h.split(".").slice(-3)[0] + h.split(".").slice(-2)[0]).includes(junto(m.nombre)));

const ESCOGE = `Te describo una empresa, producto u organización de la que habla una noticia y te paso páginas web numeradas. Di cuál es su sitio OFICIAL. Contesta SOLO JSON: {"n":0,"porque":""}
- Tiene que ser de ESA, no de otra que se llama igual ni de una que hace algo distinto. No valen notas de prensa, directorios, tiendas que la venden, perfiles, distribuidores, clubes de aficionados ni dominios en venta.
- Si hay varias suyas, la principal: la que le sirve a cualquiera que la quiera conocer (no soporte, empleos, inversionistas ni desarrolladores). Quien va a entrar vive en México: primero la mundial (.com), luego la de México, luego otra en español; la de otro país, solo si es la única. Entre dos iguales, la que lleva el nombre de la marca. Si solo está la corporativa del grupo, también vale.
- «no deja leer su portada» solo cuenta si sabes con certeza que ese es su dominio.
- Si no estás seguro, n = 0. Más vale ninguna que una equivocada. porque: en máximo 12 palabras.`;
export async function sitioDe(env, a, m, html) {
  const db = env.DB, clave = junto(m.nombre), ya = await db.prepare("SELECT * FROM marcas_sitios WHERE clave = ?").bind(clave).first().catch(() => null), ficha = `MARCA: ${m.nombre}. ${m.que}\nNOTICIA: ${a.titulo}. ${corta(a.resumen, 260)}`;
  // Ya la conocemos: solo se confirma que sea la misma y no otra con ese nombre
  if (ya?.sitio && Date.now() - ya.visto < 60 * DIA) {
    const e = await pedirJSON(env, ESCOGE, `${ficha}\n\n1. ${host(ya.sitio)}: ${ya.titulo} (${ya.que})`, { tokens: 120, ms: 30000, temp: 0 });
    if (Number(e?.n) === 1) { await db.prepare("UPDATE marcas_sitios SET veces = veces + 1 WHERE clave = ?").bind(clave).run(); return { u: ya.sitio, de: "conocida" }; }
  } else if (ya && !ya.sitio && Date.now() - ya.visto < 7 * DIA && plano(ya.que) === plano(m.que)) return { u: "", de: "conocida sin sitio" };
  const [uni, fondo, web] = await Promise.all([
    db.prepare("SELECT sitio FROM unicornios WHERE LOWER(empresa) = LOWER(?) AND sitio <> '' LIMIT 1").bind(m.nombre).first().catch(() => null),
    db.prepare("SELECT sitio FROM fondos WHERE LOWER(nombre) = LOWER(?) AND sitio <> '' LIMIT 1").bind(m.nombre).first().catch(() => null),
    buscar(`${m.nombre} ${m.que.split(/[,.;]/)[0]}`.slice(0, 110)),
  ]);
  const cand = [...new Set([...[uni?.sitio, fondo?.sitio].filter(Boolean).map((x) => host(/^http/.test(x) ? x : "https://" + x)), ...deLaNota(html, m, a.dominio), ...m.dominios, ...web.filter((x) => junto(x.h).includes(clave.slice(0, 12))).map((x) => x.h), ...web.slice(0, 3).map((x) => x.h), ...(clave.length > 3 ? ["com", "ai", "app", "com.mx", "io"].map((x) => clave + "." + x) : [])])].filter((h) => vale(h, m)).slice(0, 10);
  const vistas = (await Promise.all(cand.map(async (h) => ({ pedida: h, ...(await entrar(h)) })))).filter((x) => x.u && vale(x.h, m)).filter((x, i, l) => l.findIndex((y) => y.h === x.h) === i);
  // Tiene que decir su nombre en alguna parte: en la dirección, en el título o en lo que cuenta de sí misma
  const raiz = (h) => { const p = h.split("."); return junto(p.length > 2 && /^(com?|org|net|gob|gov|edu|ac)$/.test(p.at(-2)) ? p.at(-3) : p.at(-2)); };
  const suyas = vistas.filter((x) => (x.cerrada || (x.titulo + x.texto).length < 30) && m.dominios.includes(x.pedida) || raiz(x.h).length > 4 && clave.startsWith(raiz(x.h)) || junto(x.h + " " + x.titulo + " " + x.desc + " " + x.texto).includes(clave) || clave.length > 9 && plano(m.nombre).split(" ").filter((w) => w.length > 2).every((w) => plano(x.h + " " + x.titulo + " " + x.desc + " " + x.texto).includes(w)));
  let e = null, s = null;
  if (suyas.length) {
    e = await pedirJSON(env, ESCOGE, `${ficha}\n\n${suyas.map((x, i) => { const w = web.find((y) => y.h === x.pedida || y.h === x.h); return `${i + 1}. ${x.h}: ${x.cerrada || (x.titulo + x.texto).length < 30 ? "no deja leer su portada" + (w ? `; el buscador dice: ${w.t}. ${w.d}` : "") : `${x.titulo}. ${x.desc} · ${x.texto.slice(0, 260)}`}`; }).join("\n")}`, { tokens: 150, ms: 30000, temp: 0 });
    if (!e) throw new Error("no contestó"); s = suyas[Number(e.n) - 1] || null;
  }
  if (!ya || !ya.sitio || s && Date.now() - ya.visto >= 60 * DIA) await db.prepare("INSERT OR REPLACE INTO marcas_sitios (clave, nombre, que, sitio, titulo, visto) VALUES (?, ?, ?, ?, ?, ?)").bind(clave, m.nombre, m.que, s?.u || null, s ? corta(s.titulo + ". " + s.desc, 300) : null, Date.now()).run();
  return { u: s?.u || "", de: suyas.map((x) => x.h + (x.cerrada ? "*" : "")).join(" ") || "ninguna de " + cand.join(" "), porque: corta(e?.porque, 120) };
}

export async function ligarNota(env, id) {
  const db = env.DB, a = await db.prepare("SELECT id, url, dominio, fuente, titulo, titulo_orig, resumen, importante FROM articulos WHERE id = ? AND importante IS NOT NULL AND json_valid(importante) AND titulo IS NOT NULL").bind(id).first(); if (!a) return null;
  const ms = await marcasDe(env, a), ligas = [], datos = [];
  if (ms.length) {
    const h = host(a.url), html = LEER_NO.test(h) || NO_LEER.test(h) ? "" : await bajar(a.url, 8000, 900_000);
    for (let m of ms) {
      let r = await sitioDe(env, a, m, html);
      // El producto no tiene sitio propio: se liga a la empresa que lo hace
      if (!r.u && m.casa && junto(m.casa) !== junto(m.nombre)) { m = { nombre: m.casa, que: `Empresa que hace ${m.nombre}. ${m.que}`, dominios: m.casaD ? [m.casaD] : [] }; r = await sitioDe(env, a, m, html); }
      datos.push({ ...m, ...r }); if (r.u && host(r.u) !== host("https://" + a.dominio) && !ligas.some((x) => x.u === r.u)) ligas.push({ n: m.nombre, u: r.u }); }
  }
  await db.prepare("UPDATE articulos SET importante = json_set(importante, '$.ligas', json(?)) WHERE id = ? AND json_valid(importante)").bind(JSON.stringify(ligas), id).run();
  return { ligas, datos };
}

// Un trabajador, unas cuantas noticias, una tras otra: así las páginas que se abren no se estorban. Si algo falla, se intenta tres veces
export async function trabajoMarcas(env, ids) {
  const db = env.DB;
  for (const id of ids) {
    const x = await db.prepare("SELECT datos FROM marcas_notas WHERE art = ? AND estado < 2").bind(id).first(); if (!x) continue;
    const va = Number(leer(x.datos)?.va || 0) + 1, r = await ligarNota(env, id).catch((e) => ({ falla: String(e?.message || e).slice(0, 160) }));
    if (r?.falla) await db.prepare("UPDATE marcas_notas SET estado = ?, datos = ? WHERE art = ?").bind(va >= 3 ? 3 : 1, JSON.stringify({ va, falla: r.falla }), id).run();
    else await db.prepare("UPDATE marcas_notas SET estado = 2, t = ?, datos = ? WHERE art = ?").bind(Date.now(), JSON.stringify(r?.datos || []), id).run();
  }
  const g = env.gasto;
  if (g?.llamadas) { await db.prepare(`INSERT INTO gasto_etiquetas (dia, notas, llamadas, entrada, cache, salida, usd) VALUES ('marcas ' || date('now', '-6 hours'), ?, ?, ?, ?, ?, ?)
    ON CONFLICT (dia) DO UPDATE SET notas = notas + excluded.notas, llamadas = llamadas + excluded.llamadas, entrada = entrada + excluded.entrada, cache = cache + excluded.cache, salida = salida + excluded.salida, usd = usd + excluded.usd`)
    .bind(ids.length, g.llamadas, g.entrada, g.cache, g.salida, g.usd).run().catch(() => {}); Object.assign(g, { llamadas: 0, entrada: 0, cache: 0, salida: 0, usd: 0 }); }
  return true;
}

// Cada minuto: las que quedaron listas entran a la fila y se reparten de tres en tres
export async function marcasAlDia(env, cuantas = 90) {
  const db = env.DB, ahora = Date.now();
  await db.prepare("INSERT OR IGNORE INTO marcas_notas (art, estado, t) SELECT id, 0, ? FROM articulos WHERE ABS(lista) > ? AND importante IS NOT NULL").bind(ahora, ahora - 2 * HORA).run();
  // Se apartan antes de repartir: la vuelta del siguiente minuto no las repite. Una apartada hace más de 10 minutos se quedó a medias
  const ids = (await db.prepare("UPDATE marcas_notas SET estado = 1, t = ?1 WHERE art IN (SELECT art FROM marcas_notas WHERE estado < 2 AND (estado = 0 OR t < ?1 - 600000) ORDER BY t DESC LIMIT ?2) RETURNING art").bind(ahora, cuantas).all()).results.map((x) => x.art), ms = [];
  while (ids.length) ms.push({ body: { k: "marca", ids: ids.splice(0, 3) } });
  if (ms.length) await env.FABRICA.sendBatch(ms);
  return ms.length || null;
}
