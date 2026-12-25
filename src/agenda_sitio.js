// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · /agenda: lo que va a pasar, con su fecha y la nota que lo anunció.
// Junta los eventos que ya encontró la agenda en las noticias y el «qué sigue» con fecha de cada historia.
// ─────────────────────────────────────────────────────────────────────────────
import { pagina, esc, cifra, cabeceras, BASE, INDEXAR, TEMAS_NOMBRE } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", DIA = 864e5;
const filas = (q) => q.all().then((x) => x.results).catch(() => []);
const hoyMx = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
const largo = (f) => { const x = new Date(f + "T12:00:00Z").toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }); return x[0].toUpperCase() + x.slice(1).replace(",", ""); };
const palabras = (s) => new Set(String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").match(/[a-z0-9]{4,}/g) || []);
const parecidas = (a, b) => { const x = palabras(a), y = palabras(b); let n = 0; for (const p of x) if (y.has(p)) n++; return n / Math.max(1, Math.min(x.size, y.size)) >= 0.5; };

export async function loQueViene(env, dias = 120, tope = 160) {
  const db = env.DB, hoy = hoyMx(), hasta = hoyMx(Date.now() + dias * DIA);
  const [ev, hs] = await Promise.all([
    filas(db.prepare("SELECT id, fecha, que, donde, tema, medios, arts FROM agenda WHERE fecha BETWEEN ? AND ? ORDER BY fecha, medios DESC LIMIT 200").bind(hoy, hasta)),
    filas(db.prepare("SELECT h.slug, h.nombre, h.tema, h.medios, json_extract(j.value, '$.fecha') AS fecha, json_extract(j.value, '$.que') AS que FROM historias_sitio h, json_each(h.datos, '$.sigue') j WHERE h.estado = 'lista' AND json_extract(j.value, '$.fecha') BETWEEN ? AND ? ORDER BY h.medios DESC LIMIT 400").bind(hoy, hasta)),
  ]);
  const por = new Map(), pon = (f, x) => { const l = por.get(f) || por.set(f, []).get(f), ya = l.find((y) => parecidas(y.que, x.que)); if (!ya) l.push(x); else if (x.liga.startsWith("/historia/") && !ya.liga.startsWith("/historia/")) Object.assign(ya, { liga: x.liga, de: x.de, medios: Math.max(ya.medios, x.medios) }); };
  for (const e of ev) { let a = []; try { a = JSON.parse(e.arts); } catch {} if (a[0]?.id) pon(e.fecha, { que: e.que, donde: e.donde || "", tema: e.tema, medios: e.medios, liga: "/noticia/" + a[0].id, de: a.slice(0, 3).map((x) => x.medio).join(", ") }); }
  for (const h of hs) pon(h.fecha, { que: h.que, donde: "", tema: h.tema, medios: h.medios, liga: "/historia/" + h.slug, de: h.nombre });
  let n = 0; const out = [];
  for (const [fecha, l] of [...por].sort((a, b) => a[0].localeCompare(b[0]))) { if (n >= tope) break; l.sort((a, b) => b.medios - a.medios); out.push({ fecha, eventos: l.slice(0, 12) }); n += Math.min(12, l.length); }
  return out;
}
export async function paginaAgenda(env, url, claro) {
  const dias = await loQueViene(env), n = dias.reduce((a, d) => a + d.eventos.length, 0), hoy = hoyMx(), en7 = hoyMx(Date.now() + 7 * DIA), canonica = BASE + "/agenda";
  const grupo = (id, t, ds) => ds.length ? `<section class="s-bloque" aria-labelledby="${id}"><h2 class="s-h2" id="${id}">${t}</h2><ol class="h-tiempo h-sigue a-agenda">${ds.map((d) => `<li><time datetime="${d.fecha}">${d.fecha === hoy ? "Hoy · " : ""}${esc(largo(d.fecha))}${d.fecha.slice(0, 4) !== hoy.slice(0, 4) ? " de " + d.fecha.slice(0, 4) : ""}</time>${d.eventos.map((e) => `<p><a href="${esc(e.liga)}">${esc(e.que)}</a>${e.donde ? `, ${esc(e.donde)}` : ""} <span class="h-de">${esc(e.de)}</span></p>`).join("")}</li>`).join("")}</ol></section>` : "";
  const cuerpo = `<section class="s-hero s-hero-fino"><h1>Agenda</h1><p>Lo que va a pasar, con su fecha y la nota que lo anunció: lanzamientos, votaciones, juicios, plazos y cumbres.</p><p class="s-cuenta">${cifra(n)} fechas en los próximos cuatro meses.</p>
    <div class="s-arriba"><a class="boton principal" href="webcal://noticias.capitaltorreon.com/agenda.ics">Ponerla en mi calendario</a></div></section>
  ${grupo("a-7", "Estos siete días", dias.filter((d) => d.fecha <= en7))}${grupo("a-d", "Después", dias.filter((d) => d.fecha > en7))}`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", "@id": canonica, url: canonica, name: "Agenda: lo que va a pasar", inLanguage: "es-MX", dateModified: new Date().toISOString(), mainEntity: { "@type": "ItemList", numberOfItems: n, itemListElement: dias.flatMap((d) => d.eventos.map((e) => [d.fecha, e])).slice(0, 40).map(([f, e], i) => ({ "@type": "ListItem", position: i + 1, name: `${f}: ${e.que}`, url: BASE + e.liga })) } };
  return new Response(pagina({ titulo: "Agenda de noticias: qué va a pasar esta semana y los próximos meses", descripcion: `${cifra(n)} fechas anunciadas en las noticias: lanzamientos, votaciones, juicios, plazos y cumbres, cada una con la nota que la anunció.`, canonica, robots: INDEXAR, migas: [["Agenda", canonica]], claro, cuerpo, ld }), { headers: cabeceras() });
}
