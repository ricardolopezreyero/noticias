// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · /semana: la semana en datos. Cada lunes se cierra la semana anterior y sale su reporte: las historias
// que más medios contaron, de qué se escribió, cuánto dinero se levantó y quién lo puso, los unicornios nuevos, la ciencia y lo que viene.
// Todo sale de lo que ya se juntó aquí; se puede citar y bajar.
// ─────────────────────────────────────────────────────────────────────────────
import { pagina, esc, cifra, cabeceras, BASE, INDEXAR, TEMAS_NOMBRE, usdM, LISTOS, ACCIONES_JS } from "./sitios.js";
import { tarjetaHistoria } from "./historias.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", DIA = 864e5, MX = 6 * 36e5;
const filas = (q) => q.all().then((x) => x.results);
const hoyMx = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
const mas = (f, n) => new Date(Date.parse(f + "T12:00:00Z") + n * DIA).toISOString().slice(0, 10);
export const lunesDe = (f) => { const d = new Date(f + "T12:00:00Z").getUTCDay(); return mas(f, -((d + 6) % 7)); };
const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export function semanaEnTexto(l) { const a = l.split("-").map(Number), b = mas(l, 6).split("-").map(Number); return a[1] === b[1] ? `del ${a[2]} al ${b[2]} de ${MES[b[1] - 1]} de ${b[0]}` : `del ${a[2]} de ${MES[a[1] - 1]}${a[0] !== b[0] ? " de " + a[0] : ""} al ${b[2]} de ${MES[b[1] - 1]} de ${b[0]}`; }
const jsonDe = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
const PRIMERA = "2026-12-07";   // la primera semana con datos completos

export async function cerrarSemana(env, lunes) {
  const db = env.DB, fin = mas(lunes, 6), t0 = Date.parse(lunes + "T00:00:00Z") + MX, t1 = t0 + 7 * DIA, a0 = t0 - 7 * DIA;
  const [tot, antes, temas, temasA, hist, rondas, dinero, dineroA, pone, unis, papers, lugares, medios] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT dominio) AS m FROM articulos WHERE publicado >= ? AND publicado < ? AND titulo IS NOT NULL").bind(t0, t1).first(),
    db.prepare("SELECT COUNT(*) AS n FROM articulos WHERE publicado >= ? AND publicado < ? AND titulo IS NOT NULL").bind(a0, t0).first(),
    filas(db.prepare("SELECT tema, COUNT(*) AS n FROM articulos WHERE publicado >= ? AND publicado < ? AND titulo IS NOT NULL AND tema IS NOT NULL AND tema <> 'otros' GROUP BY 1 ORDER BY 2 DESC").bind(t0, t1)),
    filas(db.prepare("SELECT tema, COUNT(*) AS n FROM articulos WHERE publicado >= ? AND publicado < ? AND titulo IS NOT NULL AND tema IS NOT NULL AND tema <> 'otros' GROUP BY 1").bind(a0, t0)),
    filas(db.prepare("SELECT n.asunto, COUNT(*) AS notas, COUNT(DISTINCT a.dominio) AS medios, s.nombre FROM articulos a JOIN asunto_notas n ON n.art = a.id JOIN asuntos s ON s.id = n.asunto WHERE a.publicado >= ? AND a.publicado < ? GROUP BY 1 HAVING medios >= 4 ORDER BY medios DESC, notas DESC LIMIT 15").bind(t0, t1)),
    filas(db.prepare("SELECT r.empresa, r.usd, r.fecha, r.etapa, r.pais, r.sector, (SELECT group_concat(f.nombre, ', ') FROM (SELECT f.nombre FROM ronda_fondos x JOIN fondos f ON f.id = x.fondo WHERE x.ronda = r.id ORDER BY x.lidera DESC, f.unicornios DESC LIMIT 3) f) AS con FROM rondas r WHERE r.tipo = 'ronda' AND r.fecha BETWEEN ? AND ? AND r.usd > 0 ORDER BY r.usd DESC LIMIT 12").bind(lunes, fin)),
    db.prepare("SELECT COUNT(*) AS n, SUM(usd) AS usd FROM rondas WHERE tipo = 'ronda' AND fecha BETWEEN ? AND ?").bind(lunes, fin).first(),
    db.prepare("SELECT COUNT(*) AS n, SUM(usd) AS usd FROM rondas WHERE tipo = 'ronda' AND fecha BETWEEN ? AND ?").bind(mas(lunes, -7), mas(lunes, -1)).first(),
    filas(db.prepare("SELECT f.id, f.nombre, COUNT(*) AS n FROM ronda_fondos x JOIN rondas r ON r.id = x.ronda AND r.tipo = 'ronda' JOIN fondos f ON f.id = x.fondo WHERE r.fecha BETWEEN ? AND ? GROUP BY f.id HAVING n >= 2 ORDER BY n DESC, f.unicornios DESC LIMIT 8").bind(lunes, fin)),
    filas(db.prepare("SELECT id, empresa, usd, mas, pais, sector, frase, fecha FROM unicornios WHERE estado = 'listo' AND fecha BETWEEN ? AND ? ORDER BY usd DESC LIMIT 20").bind(lunes, fin)),
    filas(db.prepare(`SELECT p.id, p.titulo, p.titulo_orig, p.puntos FROM papers p WHERE p.${LISTOS} AND p.dia BETWEEN ? AND ? ORDER BY p.puntos DESC LIMIT 5`).bind(lunes, fin)),
    filas(db.prepare(`SELECT j.value AS nombre, COUNT(*) AS n FROM papers p, json_each(p.lugares) j WHERE p.${LISTOS} AND p.dia BETWEEN ? AND ? GROUP BY 1 ORDER BY 2 DESC LIMIT 6`).bind(lunes, fin)),
    filas(db.prepare("SELECT dominio, MAX(fuente) AS nombre, COUNT(*) AS n FROM articulos WHERE publicado >= ? AND publicado < ? AND titulo IS NOT NULL AND importante IS NOT NULL AND calidad >= 7 GROUP BY 1 ORDER BY 3 DESC LIMIT 8").bind(t0, t1)),
  ]);
  const de = Object.fromEntries(temasA.map((x) => [x.tema, x.n]));
  const d = { notas: tot.n, medios: tot.m, antes: antes.n, temas: temas.map((x) => ({ t: x.tema, n: x.n, a: de[x.tema] || 0 })), hist, rondas, dinero: { n: dinero?.n || 0, usd: dinero?.usd || 0, na: dineroA?.n || 0, usda: dineroA?.usd || 0 }, pone, unis, papers: papers.map((p) => ({ id: p.id, t: p.titulo || p.titulo_orig })), lugares, buenos: medios.map((m) => ({ d: m.dominio, n: m.n })) };
  if (d.notas < 500) return null;
  await db.prepare("INSERT INTO semanas (lunes, datos, hecho) VALUES (?, ?, ?) ON CONFLICT (lunes) DO UPDATE SET datos = excluded.datos, hecho = excluded.hecho").bind(lunes, JSON.stringify(d), Date.now()).run();
  return d;
}
// Los lunes a las 6 de la mañana se cierra la que acabó; el martes y el miércoles se vuelve a contar (hay notas y rondas que llegan tarde)
export async function semanasAlDia(env, ahora = Date.now()) {
  const lunes = lunesDe(hoyMx(ahora)), hechas = new Map((await filas(env.DB.prepare("SELECT lunes, hecho FROM semanas"))).map((x) => [x.lunes, x.hecho]));
  for (let l = PRIMERA; l < lunes; l = mas(l, 7)) { const h = hechas.get(l), cierre = Date.parse(mas(l, 7) + "T12:00:00Z"); if (ahora > cierre && (!h || h < cierre || (h < cierre + 2 * DIA && ahora > cierre + 2 * DIA))) { await cerrarSemana(env, l); return l; } }
  return null;
}

// No se compara con la semana anterior: cada semana leemos más medios, y el aumento sería nuestro, no de las noticias
const barras = (xs, tope = Math.max(...xs.map((x) => x.n), 1)) => `<ul class="w-barras">${xs.map((x) => `<li${x.liga ? "" : ' class="sin"'}><span class="w-n">${x.liga ? `<a href="${esc(x.liga)}">${esc(x.nombre)}</a>` : esc(x.nombre)}</span><span class="w-b"><i style="width:${Math.max(1.5, (x.n / tope) * 100).toFixed(1)}%"></i></span><b>${x.dice || cifra(x.n)}</b></li>`).join("")}</ul>`;
export async function sitioSemana(env, url, claro) {
  const db = env.DB, f = url.pathname.split("/")[2] || "";
  const todas = await filas(db.prepare("SELECT lunes, datos FROM semanas ORDER BY lunes DESC LIMIT 200")); if (!todas.length) return null;
  if (!f) return indice(todas, claro);
  if (!/^20\d\d-\d\d-\d\d$/.test(f)) return null;
  const l = lunesDe(f); if (l !== f) return Response.redirect(`${url.origin}/semana/${l}`, 301);
  const i = todas.findIndex((x) => x.lunes === f); if (i < 0) return null;
  const d = jsonDe(todas[i].datos, {}), cuando = semanaEnTexto(f), canonica = BASE + "/semana/" + f, sig = todas[i - 1], ant = todas[i + 1];
  const hs = new Map((await filas(db.prepare("SELECT asunto, slug, titulo, descripcion, foto FROM historias_sitio WHERE estado = 'lista' AND asunto IN (SELECT value FROM json_each(?))").bind(JSON.stringify(d.hist.map((x) => x.asunto))))).map((x) => [x.asunto, x]));
  const con = d.hist.filter((x) => hs.has(x.asunto)).slice(0, 9).map((x) => ({ ...hs.get(x.asunto), notas: x.notas, medios: x.medios }));
  if (con.length > 3) con.length -= con.length % 3;   // renglones completos de tres
  const totalTemas = d.temas.reduce((a, x) => a + x.n, 0) || 1, uno = con[0];
  const frases = [
    uno ? `${uno.titulo}: fue la historia que más medios contaron (${cifra(uno.medios)}).` : "",
    d.dinero.n ? `${cifra(d.dinero.n)} empresas anunciaron inversión por ${usdM(d.dinero.usd)}${d.rondas[0] ? `; la mayor fue la de ${d.rondas[0].empresa} (${usdM(d.rondas[0].usd)})` : ""}.` : "",
    d.unis.length ? `${d.unis.length === 1 ? "Una empresa llegó" : `${cifra(d.unis.length)} empresas llegaron`} a valer mil millones de dólares: ${d.unis.slice(0, 4).map((u) => u.empresa).join(", ")}${d.unis.length > 4 ? " y más" : ""}.` : "",
    d.temas[0] ? `De lo que más se escribió fue de ${TEMAS_NOMBRE[d.temas[0].t]?.toLowerCase() || d.temas[0].t}: ${Math.round((d.temas[0].n / totalTemas) * 100)}% de las noticias.` : "",
  ].filter(Boolean);
  const cita = `Noticias CapitalTorreon, «La semana en datos», ${cuando}. ${canonica}`;
  const b = (id, t, x) => `<section class="s-bloque" aria-labelledby="${id}"><h2 class="s-h2" id="${id}">${t}</h2>${x}</section>`;
  const cuerpo = `<nav class="s-migas" aria-label="Estás en"><a href="/">Noticias</a><i>›</i><a href="/semana">La semana en datos</a></nav>
  <section class="s-hero"><h1>La semana en datos</h1><p>${esc(cuando[0].toUpperCase() + cuando.slice(1))}</p>
    <dl class="s-cifras s-cifras-cajas cuatro"><div><dt>noticias</dt><dd>${cifra(d.notas)}</dd></div><div><dt>medios</dt><dd>${cifra(d.medios)}</dd></div><div><dt>rondas de inversión</dt><dd>${cifra(d.dinero.n)}</dd></div><div><dt>unicornios nuevos</dt><dd>${cifra(d.unis.length)}</dd></div></dl>
    <div class="s-arriba"><button type="button" class="boton s-comp h-comp" data-u="${canonica}" data-t="La semana en datos, ${esc(cuando)}">Compartir</button></div></section>
  <section class="s-importante"><h2>En pocas palabras</h2><ul>${frases.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
  ${con.length ? b("w-his", "Las historias que más medios contaron", `<div class="h-rejilla">${con.map((x) => tarjetaHistoria(x, false)).join("")}</div>`) : ""}
  ${b("w-tem", "De qué se escribió", barras(d.temas.slice(0, 12).map((x) => ({ nombre: TEMAS_NOMBRE[x.t] || x.t, n: x.n, liga: "/temas/" + x.t }))))}
  ${d.rondas.length ? b("w-din", "Quién levantó más dinero", `<p class="s-cuenta">${cifra(d.dinero.n)} rondas por ${usdM(d.dinero.usd)}.</p>${barras(d.rondas.map((x) => ({ nombre: x.empresa + (x.pais ? ` (${x.pais})` : ""), n: x.usd, dice: usdM(x.usd) })))}`) : ""}
  ${d.pone.length ? b("w-pon", "Quién invirtió en más empresas", barras(d.pone.map((x) => ({ nombre: x.nombre, n: x.n, dice: x.n + " rondas", liga: "/capital/" + x.id })))) : ""}
  ${d.unis.length ? b("w-uni", "Las que llegaron a mil millones de dólares", `<ul class="w-lista">${d.unis.map((u) => `<li><a href="/unicornios/${esc(u.id)}"><b>${esc(u.empresa)}</b></a>${u.pais ? `, ${esc(u.pais)}` : ""}: ${esc(u.frase || u.sector || "")} <span class="h-de">${usdM(u.usd)}</span></li>`).join("")}</ul>`) : ""}
  ${d.papers.length ? b("w-cie", "La ciencia de la semana", `<ul class="w-lista">${d.papers.map((p) => `<li><a href="/papers/${esc(p.id)}">${esc(p.t)}</a></li>`).join("")}</ul>${d.lugares.length ? `<p class="s-cuenta">Los centros con más papers: ${d.lugares.slice(0, 5).map((x) => `${esc(x.nombre)} (${x.n})`).join(", ")}.</p>` : ""}`) : ""}
  ${b("w-cit", "Para citar este reporte", `<p class="w-cita">${esc(cita)}</p><p class="s-cuenta">Lo puedes usar libremente si pones la liga. <a href="/datos">Bajar los datos completos</a> · <a href="/como-lo-hacemos">Cómo lo hacemos</a></p>`)}
  <nav class="h-paginas" aria-label="Otras semanas">${ant ? `<a class="boton" href="/semana/${ant.lunes}">Semana anterior</a>` : ""}${sig ? `<a class="boton" href="/semana/${sig.lunes}">Semana siguiente</a>` : ""}<a class="boton" href="/semana">Todas</a></nav>
  <div class="s-aviso" role="status" hidden></div><script>${ACCIONES_JS}</script>`;
  const fin = new Date(Date.parse(mas(f, 7) + "T12:00:00Z")).toISOString();
  const ld = { "@context": "https://schema.org", "@type": "Report", "@id": canonica, url: canonica, mainEntityOfPage: canonica, name: `La semana en datos, ${cuando}`, headline: `La semana en datos, ${cuando}`, description: frases.join(" "), inLanguage: "es-MX", datePublished: fin, dateModified: fin, temporalCoverage: `${f}/${mas(f, 6)}`, author: { "@id": BASE + "/#casa" }, publisher: { "@id": BASE + "/#casa" }, license: "https://creativecommons.org/licenses/by/4.0/", isAccessibleForFree: true };
  return new Response(pagina({ titulo: `La semana en datos: noticias, inversión y unicornios ${cuando}`, descripcion: corto(frases.join(" "), 155), canonica, robots: INDEXAR, tipo: "article", migas: [["La semana en datos", BASE + "/semana"], [cuando, canonica]], claro, cuerpo, ld }), { headers: cabeceras() });
}
const corto = (t, n) => { if (t.length <= n) return t; const c = t.slice(0, n), k = c.lastIndexOf(". "); return k > 60 ? c.slice(0, k + 1) : c.slice(0, c.lastIndexOf(" ")) + "…"; };
function indice(todas, claro) {
  const canonica = BASE + "/semana";
  const cuerpo = `<section class="s-hero s-hero-fino"><h1>La semana en datos</h1><p>Cada lunes: qué historias contaron más medios, de qué se escribió, quién levantó dinero, qué empresas llegaron a mil millones de dólares y la ciencia más importante.</p></section>
  <div class="w-semanas">${todas.map((x) => { const d = jsonDe(x.datos, {}); return `<a class="h-tarjeta" href="/semana/${x.lunes}"><span class="h-tx"><strong>${esc(semanaEnTexto(x.lunes)[0].toUpperCase() + semanaEnTexto(x.lunes).slice(1))}</strong><em>${cifra(d.notas)} noticias de ${cifra(d.medios)} medios · ${cifra(d.dinero?.n)} rondas por ${usdM(d.dinero?.usd || 0)} · ${cifra(d.unis?.length)} ${d.unis?.length === 1 ? "unicornio nuevo" : "unicornios nuevos"}</em></span></a>`; }).join("")}</div>`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", "@id": canonica, url: canonica, name: "La semana en datos", inLanguage: "es-MX", mainEntity: { "@type": "ItemList", itemListElement: todas.slice(0, 30).map((x, i) => ({ "@type": "ListItem", position: i + 1, name: semanaEnTexto(x.lunes), url: canonica + "/" + x.lunes })) } };
  return new Response(pagina({ titulo: "La semana en datos: noticias, inversión, unicornios y ciencia", descripcion: "Cada lunes, un reporte con datos propios: las historias que más medios contaron, el dinero que levantaron las empresas, los unicornios nuevos y la ciencia.", canonica, robots: INDEXAR, migas: [["La semana en datos", canonica]], claro, cuerpo, ld }), { headers: cabeceras() });
}
export const semanasMapa = (env) => filas(env.DB.prepare("SELECT lunes, hecho FROM semanas ORDER BY lunes DESC")).catch(() => []);
