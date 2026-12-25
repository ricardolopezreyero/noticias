// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Unicornios, el archivo: todos los que han existido, también los que ya salieron a bolsa,
// los compraron o cerraron. Tres trabajos que el reloj suelta poco a poco a la fábrica:
// texto: de un reporte de prensa saca qué empresas llegaron, cuándo y en cuánto;
// ficha: junta lo que dicen las listas, su artículo de la enciclopedia, las notas y su sitio, y decide y redacta;
// fotos: escoge sus mejores fotos. Hasta que las tiene, la ficha no se enseña.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON } from "./ia.js";
import { bajar } from "./fuentes.js";
import { textoDe } from "./articulo.js";
import { alrededor, cifraJunta, enDolares, noticias, sitioDe, textoSitio, escogerFotos, fotoDeLaCasa, plano, host, corta, hoyMx, NO_LEER, SECTORES_UNI } from "./unicornios.js";
import { investigarFondo, ligarNoticias, ligarUnicornio } from "./fondos.js";

const _RLR = "Ricardo López Reyero";
const POR_MINUTO = { texto: 260, ficha: 350, sitio: 200, destino: 300, coteja: 400, inv: 420, fondo: 300, fnot: 60, fotos: 90 }, ATORADA = 15 * 60_000;
export const LEER_NO = /(^|\.)(techcrunch\.com|wsj\.com|bloomberg\.com|ft\.com|cbinsights\.com|crunchbase\.com|web\.archive\.org|archive\.(is|ph|today)|wikipedia\.org)$/;   // no permiten lectores automáticos o son de paga: solo se ligan
const lista = (s) => { try { return JSON.parse(s || "[]"); } catch { return []; } };
const esDia = (x) => /^(19|20)\d{2}(-\d{2}){0,2}$/.test(x || "");

export async function soltarArchivo(env) {
  const db = env.DB, ahora = Date.now();
  for (const [k, n] of Object.entries(POR_MINUTO)) {
    const r = (await db.prepare("SELECT id FROM unicornios_fila WHERE k = ? AND (estado = 0 OR (estado = 1 AND t < ?)) AND vueltas < 3 LIMIT ?").bind(k, ahora - ATORADA, n).all()).results;
    if (!r.length) continue;
    await db.prepare("UPDATE unicornios_fila SET estado = 1, t = ?, vueltas = vueltas + 1 WHERE id IN (SELECT value FROM json_each(?))").bind(ahora, JSON.stringify(r.map((x) => x.id))).run();
    for (let i = 0; i < r.length; i += 100) await env.FABRICA.sendBatch(r.slice(i, i + 100).map((x) => ({ body: { k: "uni", id: x.id } })));
  }
}

export async function trabajoUni(env, id) {
  const db = env.DB, f = await db.prepare("SELECT * FROM unicornios_fila WHERE id = ?").bind(id).first(); if (!f || f.estado === 2) return true;
  let salida, estado = 2;
  try { salida = await ({ texto: deTexto, ficha: fichaArchivo, sitio: sitioArchivo, destino: destinoArchivo, coteja: cotejaArchivo, inv: inversionistasArchivo, fondo: investigarFondo, fnot: (e, d) => ligarNoticias(e, d.a, d.b), fotos: fotosArchivo })[f.k](env, JSON.parse(f.datos)); }
  catch (e) { salida = "error: " + String(e?.message || e).slice(0, 300); estado = f.vueltas >= 3 ? 3 : 0; console.warn("archivo:", id, salida); }
  await db.prepare("UPDATE unicornios_fila SET estado = ?, salida = ?, t = ? WHERE id = ?").bind(estado, typeof salida === "string" ? salida : JSON.stringify(salida), Date.now(), id).run();
  return true;
}

// ── texto ────────────────────────────────────────────────────────────────────
const LECTOR = `Te paso el texto de una nota de prensa sobre startups. Saca TODAS las empresas de las que el texto dice que, siendo privadas, valen o llegaron a valer mil millones de dólares o más (unicornios). Contesta solo JSON:
{"e":[{"n":"","p":"","f":"","v":0,"nueva":false,"m":0,"s":"","d":"","c":""}]}
- n: nombre propio de la empresa, como lo escribe la nota. p: país de su sede en español, si lo dice. d: qué hace, en máximo 10 palabras en español.
- nueva: true si la nota dice que llegó por primera vez a esa cifra (nuevo unicornio, «became a unicorn», «joined the board») en la fecha f. f: AAAA-MM o AAAA-MM-DD de cuando llegó (si nueva) o de esa valuación; dedúcela de la fecha de la nota («last month» es el mes anterior). "" si no se sabe.
- v: la valuación en millones de USD (1.2 billion = 1200); 0 si no la dice. m: lo que levantó en esa ronda, en millones de USD; 0 si no lo dice. s: la ronda ("Serie B"), si la dice.
- c: copia literal de 5 a 25 palabras donde se dice que es unicornio o su valuación.
No incluyas empresas que solo «podrían» llegar, fondos, ni empresas públicas de siempre. Si no hay, {"e":[]}.`;
async function deTexto(env, d) {
  const o = [], x = String(d.x);
  for (let i = 0; i < x.length; i += 9000) {
    const r = await pedirJSON(env, LECTOR, `NOTA DEL ${d.f}: ${d.t}\n\n${x.slice(Math.max(0, i - 300), i + 9000)}`, { tokens: 8000, ms: 170000, temp: 0 });
    if (!Array.isArray(r?.e)) throw new Error("el lector no contestó");
    o.push(...r.e.filter((e) => e?.n));
  }
  return { u: d.u, f: d.f, t: d.t, e: o };
}

// ── ficha ────────────────────────────────────────────────────────────────────
const JUEZ = `Eres verificador de datos de una revista de negocios que arma el archivo histórico de TODOS los unicornios: empresas que, siendo privadas (sin cotizar en bolsa), valieron 1,000 millones de dólares o más, aunque después hayan salido a bolsa, las hayan comprado, hayan cerrado o valgan menos. Te doy lo que dicen varias listas y textos numerados. Decide si lo fue, cuándo llegó por PRIMERA vez y qué fue de ella. Contesta SOLO JSON:
{"es":true,"motivo":"","nombre":"","fecha":"","precision":"dia|mes|anio","valuacion":{"cantidad":0,"unidad":"millones|mil millones|crore","moneda":"USD"},"mas_de":false,"monto_usd":0,"etapa":"","cita":"","fuente":0,"destino":"privada|bolsa|adquirida|cerro","destino_fecha":"","destino_nota":"","destino_fuente":0,"sitio":"","enciclopedia_es_ella":true}
- es: false si nunca valió 1,000 millones siendo privada (por ejemplo, si solo los valió cuando la compraron o ya en la bolsa), si es un fondo, una filial sin inversionistas propios, o si los textos no alcanzan para saberlo. motivo: por qué, en una línea.
- nombre: el nombre con el que la conocía la prensa cuando llegó.
- fecha: AAAA-MM-DD, AAAA-MM o AAAA de la ronda o venta de acciones con la que cruzó por primera vez los 1,000 millones. «Fecha de llegada» en una lista es justo eso. Ojo: «última valuación» en una lista NO es la fecha de llegada, sirve solo si nada contradice. Estas listas son de unicornios: si lo único que hay es su «última valuación» con fecha, de 1,000 millones o más, y nada dice que ya cotizaba o que era del gobierno, es true con esa fecha y precision «mes». Si un texto da una fecha anterior con su cifra, gana la más vieja. precision: qué tanto se sabe.
- valuacion: la de ESE momento, no la actual, sin convertir. Si solo se sabe que cruzó, cantidad 1, "mil millones", "USD" y mas_de true. No pongas la valuación actual como si fuera la de llegada.
- monto_usd: lo que levantó en ESA ronda, número completo; 0 si no se dice. etapa: "Serie C", "Venta de acciones", "Estratégica"…; "" si no se dice.
- cita: copia literal, en su idioma, de 5 a 25 palabras de un TEXTO numerado donde se diga esa valuación o que llegó a unicornio; "" si ninguno lo dice (solo las listas). fuente: el número de ese texto; 0 si no hay.
- destino: qué fue de ella hasta hoy, según los textos y las listas; si no dicen nada, "privada". bolsa: salió a cotizar (aunque después la hayan sacado). adquirida: otra empresa la compró. cerro: quebró, cerró o la liquidaron. destino_fecha: AAAA-MM o AAAA. destino_nota: quién la compró, o en qué bolsa y con qué valor, en máximo 12 palabras en español; "" si no se dice. destino_fuente: el número del texto que lo dice, 0 si es de una lista.
- sitio: su página oficial, si la sabes. enciclopedia_es_ella: false si el artículo de la enciclopedia habla de otra cosa.
No inventes: usa solo lo que viene aquí.`;

const REDACTOR = `Eres redactor de una revista de negocios en español de México. Escribes la ficha de archivo de una empresa que se volvió unicornio (valer 1,000 millones de dólares siendo privada), para un lector curioso que no conoce el sector. La ficha retrata a la empresa cuando llegó. Usa SOLO los textos; lo que no venga ahí, déjalo vacío. Nada de adjetivos de venta ni frases hechas. Oraciones completas, con sus artículos, como un buen editor mexicano. Devuelve SOLO JSON:
{"frase":"","resumen":"","que_hace":["",""],"vende":["",""],"clientes":"","sector":"","pais":"","ciudad":"","fundada":0,"fundadores":[""],"inversionistas":[""],"camino":""}
- frase: qué produce o hace, en máximo 14 palabras, empezando con verbo en presente («Renta motocicletas a repartidores en Brasil y México»); si ya cerró, en pasado. Sin el nombre de la empresa.
- resumen: 2 oraciones (máximo 45 palabras): qué hace y cómo llegó a unicornio.
- que_hace: dos párrafos de 2 a 4 oraciones cortas. El primero: qué problema resuelve y cómo funciona, explicado para cualquiera. El segundo: quién lo usa, cómo gana dinero y qué la distingue, si viene en los textos.
- vende: de 1 a 4 productos o servicios: nombre y qué es, en una línea corta. clientes: quiénes la usan, si se dice.
- sector: uno de: ${SECTORES_UNI.join(", ")}.
- pais y ciudad de su sede, en español. fundada: año o 0. fundadores: nombres completos. inversionistas: máximo 6.
- camino: una o dos oraciones con lo que le pasó después de volverse unicornio, si se dice (salió a bolsa, la compraron, cerró); si no, "".
- Escribe para el lector: nunca menciones «los textos», «las listas», «no se detalla» ni «ronda sin nombre»; si algo no se sabe, simplemente no lo digas.
- Cifras: «mil millones de dólares», nunca «billones» para 1,000 millones. En español no se dice «escuelas»: di colegios o universidades.`;

// De un artículo largo, la entrada y los pedazos que hablan de dinero, de su salida o de su cierre
function loQueImporta(t, tope = 9000) {
  if (t.length <= tope) return t;
  const ps = t.split(/\n+/), o = [ps.slice(0, 4).join("\n").slice(0, 3000)]; let n = o[0].length;
  for (const p of ps.slice(4)) if (/billion|unicorn|valu|IPO|public|acqui|merge|bankrupt|shut|ceased|funding|series [a-h]\b|founded/i.test(p)) { o.push(p.slice(0, 1200)); n += Math.min(1200, p.length); if (n > tope) break; }
  return o.join("\n");
}

async function fichaArchivo(env, d) {
  const db = env.DB, nombre = d.empresa;
  const en = d.enc ? { titulo: d.enc.t, url: "https://en.wikipedia.org/wiki/" + encodeURIComponent(d.enc.t.replace(/ /g, "_")), texto: d.enc.x, ligas: d.enc.l || [] } : null;   // su artículo de la enciclopedia viene ya bajado
  const [a, b] = await Promise.all([noticias(`"${nombre}" valuation billion`), noticias(`"${nombre}" acquired`)]);
  const suya = (x) => plano(x.titulo + " " + x.desc).includes(plano(nombre)), notas = [...a, ...b].filter(suya).filter((x, i, l) => l.findIndex((y) => plano(y.titulo).slice(0, 50) === plano(x.titulo).slice(0, 50)) === i).slice(0, 10);
  const ligas = [...new Set([...(d.refs || []), ...(d.menciones || []).map((x) => x.u)])].filter((u) => /^https?:/.test(u));
  const paraLeer = [...(d.refs || []).filter((u) => !LEER_NO.test(host(u)) && !NO_LEER.test(host(u))).slice(0, 4), ...notas.map((x) => x.url).filter((u) => !LEER_NO.test(host(u)) && !NO_LEER.test(host(u))).slice(0, 3)];
  const pag = (await Promise.all([...new Set(paraLeer)].map(async (u) => { const html = await bajar(u, 9000, 1_200_000).catch(() => ""), n = notas.find((x) => x.url === u); return { url: u, html, titulo: n?.titulo || (html.match(/<title[^>]*>([^<]{5,200})/i)?.[1] || "").trim(), fuente: n?.fuente || host(u), publicado: n?.publicado || 0, texto: alrededor(html ? textoDe(html) : "", nombre) }; }))).filter((x) => x.texto.length > 150);
  const frag = [];
  if (en) frag.push({ u: en.url, f: "Wikipedia", t: en.titulo, x: loQueImporta(en.texto) });
  for (const m of (d.menciones || []).slice(0, 10)) frag.push({ u: m.u, f: m.m || host(m.u), t: m.t, p: m.d, x: `${m.c}${m.v ? ` [valuación ${m.v} millones de USD]` : ""}${m.nueva ? ` [llegó en ${m.f}]` : ""}${m.q ? ` [${m.q}]` : ""}` });
  for (const x of pag) frag.push({ u: x.url, f: x.fuente, t: x.titulo, p: x.publicado ? new Date(x.publicado).toISOString().slice(0, 10) : "", x: x.texto });
  for (const x of notas.filter((n) => !pag.some((p) => p.url === n.url)).slice(0, 7)) frag.push({ u: x.url, f: x.fuente || host(x.url), t: x.titulo, p: x.publicado ? new Date(x.publicado).toISOString().slice(0, 10) : "", x: x.titulo + ". " + x.desc });
  const txt = frag.map((x, i) => `[${i + 1}] ${x.f}${x.p ? ", " + x.p : ""}: ${x.t || ""}\n${x.x}`).join("\n\n").slice(0, 30000);
  const v = await pedirJSON(env, JUEZ, `HOY ES ${hoyMx()}. EMPRESA: ${nombre}${d.alias?.length ? ` (también: ${d.alias.join(", ")})` : ""}${d.es ? `\nCUIDADO: hay otras que se llaman igual. La que buscamos es: ${d.es}. No uses nada de los textos que hablen de otra.` : ""}\n\nLISTAS:\n${(d.listas || []).join("\n") || "ninguna"}\n\nTEXTOS:\n${txt || "ninguno"}`, { tokens: 1500, ms: 90000, temp: 0 });
  if (!v || typeof v.es !== "boolean") throw new Error("el verificador no contestó");
  if (!v.es) return { no: corta(v.motivo, 300) };
  if (!esDia(v.fecha) || v.fecha.slice(0, 4) < "1998") return { no: "sin fecha: " + corta(v.fecha + " " + v.motivo, 200) };
  let fecha = v.fecha, precision = fecha.length === 10 && v.precision !== "mes" && v.precision !== "anio" ? 0 : fecha.length >= 7 && v.precision !== "anio" ? 1 : 2;
  fecha = precision === 2 ? fecha.slice(0, 4) + "-01-01" : precision === 1 ? fecha.slice(0, 7) + "-01" : fecha; if (fecha > hoyMx()) return { no: "fecha en el futuro " + fecha };
  let usd = enDolares(v.valuacion), mas = v.mas_de ? 1 : 0; if (usd < 9.9e8) { if (usd > 0) return { no: "valuación menor: " + usd / 1e6 }; usd = 1e9; mas = 1; }
  // La cita se comprueba contra lo que se leyó; si no hay, se apoya en las listas y se dice cuántas
  const cj = cifraJunta(v.cita), pal = plano(v.cita).split(" "), ter = pal.slice(2).map((_, i) => pal.slice(i, i + 3).join(" "));
  let donde = cj.length > 10 ? frag.findIndex((x) => cifraJunta(x.x).includes(cj)) : -1;
  if (donde < 0 && ter.length >= 3) donde = frag.findIndex((x) => { const p = plano(x.x); return ter.filter((y) => p.includes(y)).length >= ter.length * 0.7; });
  // Si no copió la frase tal cual pero señaló un reporte del que ya se había sacado esa valuación, ese reporte la respalda
  if (donde < 0) { const u0 = frag[Number(v.fuente) - 1]?.u, m = (d.menciones || []).filter((x) => x.v >= 990), x = m.find((y) => y.u === u0) || m.find((y) => y.nueva) || m[0]; if (x) { donde = frag.findIndex((y) => y.u === x.u && /\[valuación/.test(y.x)); v.cita = ""; } }
  const nl = Number(d.nlistas) || 0, respaldo = donde >= 0 ? "cita" : nl >= 2 ? "listas" : nl === 1 ? "lista" : ""; if (!respaldo) return { no: "nada que lo respalde" };
  let { sitio, web } = await sitioDe(env, nombre, { dado: d.es && d.sitio ? d.sitio : v.sitio || d.sitio, pag: en ? [...pag, { url: en.url, html: en.ligas.map((u) => `href="${u}"`).join(" ") }] : pag, frag: d.es ? [{ t: nombre, x: d.es }] : frag.length ? frag : [{ t: nombre, x: d.que || nombre }] });
  if (!sitio && /^https?:\/\//.test(v.sitio || "")) { const h = host(v.sitio), n = plano(nombre).replace(/ /g, ""), b0 = h.split(".")[0].replace(/[^a-z0-9]/g, ""); if (b0.length > 2 && (b0 === n || (n.length > 4 && b0.includes(n)))) sitio = "https://" + new URL(v.sitio).hostname; }
  const r = await pedirJSON(env, REDACTOR, `EMPRESA: ${v.nombre || nombre}${d.es ? ` (es: ${d.es}; hay otras que se llaman igual, no uses nada de ellas)` : ""}\nLLEGÓ A UNICORNIO: ${v.fecha}, ${v.etapa || "ronda sin nombre"}, ${v.monto_usd ? Math.round(v.monto_usd / 1e6) + " millones de USD levantados" : "monto no dicho"}, valuación ${mas ? "de más de " : "de "}${Math.round(usd / 1e6)} millones de USD\nDESPUÉS: ${v.destino} ${v.destino_fecha || ""} ${v.destino_nota || ""}\nLISTAS: ${(d.listas || []).join(" · ").slice(0, 700)}\n\nSU SITIO (${sitio || "no lo encontré"}):\n${textoSitio(web).slice(0, 6000)}\n\nTEXTOS:\n${txt.slice(0, 20000)}`, { tokens: 2500, ms: 90000, temp: 0.2 });
  if (!r?.frase || !Array.isArray(r.que_hace) || String(r.que_hace[0] || "").length < 45) throw new Error("el redactor no contestó completo");

  const nota = frag[donde], menciona = (x) => plano((x.t || "") + " " + x.x.slice(0, 400)).includes(plano(nombre));
  const fuentes = [nota, ...frag.filter((x) => x !== nota && menciona(x)), ...ligas.map((u) => ({ u, f: host(u), t: `${v.nombre || nombre} en ${host(u)}` }))].filter((x) => x?.u && !/cbinsights/.test(x.u)).filter((x, i, l) => l.findIndex((y) => host(y.u) === host(x.u)) === i).slice(0, 5).map((x) => ({ u: x.u, f: corta(x.f, 60), t: corta(x.t || x.f, 200) }));
  const textos = (l, n, m) => (Array.isArray(l) ? l : []).filter((x) => typeof x === "string" && x.trim()).map((x) => corta(x, n)).slice(0, m);
  const dest = ["bolsa", "adquirida", "cerro"].includes(v.destino) ? v.destino : "", empresa = corta(v.nombre && plano(v.nombre).replace(/ /g, "").length > 1 && v.nombre.length < 50 ? v.nombre : nombre, 70);
  // Si ya hay otra con el mismo sitio, es la misma empresa con otro nombre
  const h = host(sitio), otra = h ? await db.prepare("SELECT id, empresa FROM unicornios WHERE estado IN ('listo','sinfotos') AND id <> ? AND (sitio LIKE ? OR sitio LIKE ?)").bind(d.id, `%//${h}%`, `%//www.${h}%`).first() : null;
  if (otra && !d.distinta) return { repetida: otra.id, de: otra.empresa };
  const datos = { que_hace: textos(r.que_hace, 900, 2), vende: textos(r.vende, 200, 4), clientes: corta(r.clientes, 300), fundadores: textos(r.fundadores, 80, 6), inversionistas: textos(r.inversionistas, 80, 6), camino: "", despues: corta(r.camino, 400), cita: donde >= 0 && !/Investigación propia/.test(nota?.x || "") ? corta(v.cita, 300) : "", cita_u: nota?.u || "", archivo: 1, listas: nl };
  if (d.corrige) {
    // Segunda revisión: apareció una ronda anterior. Se reescribe la ficha y se quedan sus fotos
    const n = await db.prepare(`UPDATE unicornios SET empresa = ?2, fecha = ?3, usd = ?4, mas = ?5, monto = ?6, etapa = ?7, resumen = ?8, datos = ?9, fuentes = ?10, destino = ?11, destino_fecha = ?12, destino_nota = ?13, precision = ?14, respaldo = ?15 WHERE id = ?1`)
      .bind(d.id, empresa, fecha, usd, mas, v.monto_usd > 1e5 ? v.monto_usd : 0, corta(v.etapa, 40), corta(r.resumen, 420), JSON.stringify(datos), JSON.stringify(fuentes), dest, dest && esDia(v.destino_fecha) ? v.destino_fecha : null, dest ? corta(v.destino_nota, 120) : null, precision, respaldo).run();
    if (n.meta?.changes) return { fecha, usd: usd / 1e6, corregida: 1, respaldo };
  }
  await db.prepare(`INSERT INTO unicornios (id, llave, empresa, pista, creado, estado, fecha, usd, mas, monto, etapa, pais, ciudad, sector, fundada, frase, resumen, datos, sitio, fotos, fuentes, motivo, listo, destino, destino_fecha, destino_nota, precision, respaldo)
    VALUES (?1, ?2, ?3, 'archivo', ?4, 'sinfotos', ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, '[]', ?18, ?19, ?4, ?20, ?21, ?22, ?23, ?24)
    ON CONFLICT DO UPDATE SET empresa = ?3, estado = 'sinfotos', fecha = ?5, usd = ?6, mas = ?7, monto = ?8, etapa = ?9, pais = ?10, ciudad = ?11, sector = ?12, fundada = ?13, frase = ?14, resumen = ?15, datos = ?16, sitio = ?17, fotos = '[]', fuentes = ?18, motivo = ?19, listo = ?4, destino = ?20, destino_fecha = ?21, destino_nota = ?22, precision = ?23, respaldo = ?24 WHERE unicornios.estado <> 'listo'`)
    .bind(d.id, d.llave, empresa, Date.now(), fecha, usd, mas, v.monto_usd > 1e5 ? v.monto_usd : 0, corta(v.etapa, 40), corta(r.pais || d.pais, 50), corta(r.ciudad, 60), SECTORES_UNI.includes(r.sector) ? r.sector : "Otro",
      r.fundada > 1850 && r.fundada <= Number(fecha.slice(0, 4)) ? Math.round(r.fundada) : null, corta(r.frase, 160).replace(/\.$/, ""), corta(r.resumen, 420), JSON.stringify(datos), sitio, JSON.stringify(fuentes), corta(v.motivo, 400), dest, dest && esDia(v.destino_fecha) ? v.destino_fecha : null, dest ? corta(v.destino_nota, 120) : null, precision, respaldo).run();
  await db.prepare("INSERT OR REPLACE INTO unicornios_fila (id, k, datos) VALUES (?, 'fotos', ?)").bind("fotos:" + d.id, JSON.stringify({ id: d.id, libres: v.enciclopedia_es_ella === false ? [] : d.enc?.f || [] })).run();
  return { fecha, usd: usd / 1e6, destino: dest, respaldo, sitio, frag: frag.length };
}

// ── sitio ────────────────────────────────────────────────────────────────────
// Las que se quedaron sin página: se proponen sus direcciones conocidas y se entra a comprobar que hoy abran y sean suyas
async function sitioArchivo(env, d) {
  const db = env.DB, u = await db.prepare("SELECT id, empresa, frase, pais, ciudad, sitio, datos FROM unicornios WHERE id = ?").bind(d.id).first(); if (!u || u.sitio) return "ya tiene";
  const dat = JSON.parse(u.datos || "{}"), quien = `EMPRESA: ${u.empresa} (${u.pais}${u.ciudad ? ", " + u.ciudad : ""}). ${u.frase}. ${(dat.que_hace || [])[0] || ""} Fundadores: ${(dat.fundadores || []).join(", ")}`;
  const p = await pedirJSON(env, `Di las direcciones web oficiales de esta empresa, de la más segura a la menos. Contesta solo JSON: {"urls":["https://…"]}, máximo 4; vacío si no la conoces.`, quien, { tokens: 300, ms: 40000, temp: 0 });
  const cand = [...new Set((Array.isArray(p?.urls) ? p.urls : []).filter((x) => /^https?:\/\/[^/]+\.[a-z]/i.test(x)).map((x) => "https://" + new URL(x).hostname))].filter((x) => !NO_LEER.test(host(x)) && !LEER_NO.test(host(x))).slice(0, 4); if (!cand.length) return "no la conoce";
  const ver = (await Promise.all(cand.map(async (c) => { const h = await bajar(c, 9000, 1_000_000).catch(() => ""); return { c, n: h.length, t: (h.match(/<title[^>]*>([^<]{2,200})/i)?.[1] || "") + " · " + textoSitio(h).slice(0, 500) }; }))).filter((x) => x.n > 600); if (!ver.length) return "ninguna abre: " + cand.join(" ");
  const e = await pedirJSON(env, `Te describo una empresa y te paso páginas web numeradas. Di cuál es la página oficial de ESA empresa (no de otra con el mismo nombre, ni un dominio en venta). Contesta solo JSON: {"n":0}, con n = 0 si ninguna.`, `${quien}\n\n${ver.map((x, i) => `${i + 1}. ${host(x.c)}: ${x.t}`).join("\n")}`, { tokens: 300, ms: 40000, temp: 0 });
  const s = ver[Number(e?.n) - 1]; if (!s) return "ninguna es suya: " + cand.join(" ");
  await db.prepare("UPDATE unicornios SET sitio = ? WHERE id = ?").bind(s.c, u.id).run(); return { sitio: s.c };
}

// ── destino ──────────────────────────────────────────────────────────────────
// Las que figuran como privadas: ¿ya salió a bolsa, la compraron o cerró? Aquí solo se propone y se dice en qué se apoya;
// el cambio se hace después de revisarlo
async function destinoArchivo(env, d) {
  const u = await env.DB.prepare("SELECT id, empresa, frase, pais, ciudad, fecha, datos FROM unicornios WHERE id = ?").bind(d.id).first(); if (!u) return "no está";
  const n = (await Promise.all(["acquired", "IPO", "shuts down", "bankruptcy"].map((x) => noticias(`"${u.empresa}" ${x}`)))).flatMap((l) => l.slice(0, 6)).filter((x) => plano(x.titulo + " " + x.desc).includes(plano(u.empresa))).filter((x, i, l) => l.findIndex((y) => y.titulo === x.titulo) === i).slice(0, 18);
  const e = await pedirJSON(env, `HOY ES ${hoyMx()}. Te doy una empresa que fue unicornio y titulares recientes. Di qué fue de ella hasta hoy. Contesta solo JSON: {"destino":"privada|bolsa|adquirida|cerro","fecha":"AAAA-MM o AAAA","nota":"","titular":0,"seguro":false}
- bolsa: ya cotiza o cotizó. adquirida: otra empresa la compró entera (o compró la mayoría) y ya se cerró o se anunció en firme. cerro: quebró, cerró o la liquidaron. privada: ninguna de esas, o solo son planes y rumores.
- nota: quién la compró, o en qué bolsa y con qué clave, en máximo 12 palabras en español.
- titular: el número del titular que lo dice; 0 si lo sabes por otra parte. seguro: true solo si estás completamente seguro de que pasó y de que es ESTA empresa, no otra con el mismo nombre.`, `EMPRESA: ${u.empresa} (${u.pais}${u.ciudad ? ", " + u.ciudad : ""}), unicornio desde ${u.fecha.slice(0, 4)}. ${u.frase}. ${(JSON.parse(u.datos || "{}").que_hace || [])[0] || ""}\n\nTITULARES:\n${n.map((x, i) => `${i + 1}. ${x.publicado ? new Date(x.publicado).toISOString().slice(0, 10) : ""} ${x.titulo}. ${corta(x.desc, 200)}`).join("\n") || "ninguno"}`, { tokens: 400, ms: 60000, temp: 0 });
  if (!e?.destino) throw new Error("no contestó"); const t = n[Number(e.titular) - 1];
  return { destino: e.destino, fecha: corta(e.fecha, 10), nota: corta(e.nota, 120), seguro: !!e.seguro, t: t ? corta(t.titulo, 160) : "", u: t?.url || "" };
}

// ── coteja ───────────────────────────────────────────────────────────────────
// ¿La ficha describe a la empresa que llegó a unicornio, o a otra que se llama igual?
async function cotejaArchivo(env, d) {
  const u = await env.DB.prepare("SELECT empresa, frase, resumen, pais, ciudad, fecha, usd, sitio, datos, fuentes FROM unicornios WHERE id = ?").bind(d.id).first(); if (!u) return "no está";
  const x = JSON.parse(u.datos || "{}");
  const e = await pedirJSON(env, `Revisas fichas de empresas que llegaron a valer mil millones de dólares siendo privadas. Hay muchas empresas que se llaman igual; tu trabajo es detectar fichas que describen a OTRA empresa. Contesta solo JSON: {"bien":true,"problema":"","que_es":"","sitio":""}
- bien=false solo si estás seguro de que el giro, el país o el sitio son de otra empresa con el mismo nombre, o de que la ficha se contradice a sí misma.
- Si no conoces la empresa y la ficha es coherente, bien=true. Diferencias de redacción, de cifra o de fecha no cuentan.
- problema: qué está mal, en una frase. que_es: a qué se dedica la empresa que sí llegó a unicornio con esa valuación y en ese año. sitio: su dominio, si lo sabes.`, `EMPRESA: ${u.empresa}\nPAÍS: ${u.pais} ${u.ciudad || ""}\nLLEGÓ: ${u.fecha.slice(0, 7)}, ${Math.round(u.usd / 1e6)} millones de dólares\nSITIO: ${u.sitio}\nFRASE: ${u.frase}\nRESUMEN: ${u.resumen}\nQUÉ HACE: ${(x.que_hace || []).join(" ").slice(0, 700)}\nFUNDADORES: ${(x.fundadores || []).join(", ")}\nINVERSIONISTAS: ${(x.inversionistas || []).join(", ")}\nCITA: ${x.cita || ""}\nFUENTES: ${lista(u.fuentes).map((f) => f.t).join(" · ").slice(0, 500)}`, { tokens: 300, ms: 60000, temp: 0 });
  if (typeof e?.bien !== "boolean") throw new Error("no contestó"); return { bien: e.bien, p: corta(e.problema, 220), q: corta(e.que_es, 200), s: corta(e.sitio, 80) };
}

// ── inv ──────────────────────────────────────────────────────────────────────
// Quién le ha puesto dinero, desde el principio hasta hoy. Un nombre solo entra si está escrito en una fuente
async function inversionistasArchivo(env, d) {
  const u = await env.DB.prepare("SELECT empresa, frase, pais, fuentes FROM unicornios WHERE id = ?").bind(d.id).first(); if (!u) return "no está";
  const ligas = lista(u.fuentes).map((f) => f.u).filter((l) => /^https?:/.test(l) && !LEER_NO.test(host(l)) && !NO_LEER.test(host(l)) && !(d.t || []).some((x) => x.u === l)).slice(0, 4);
  const pag = (await Promise.all(ligas.map(async (l) => ({ u: l, x: alrededor(textoDe(await bajar(l, 9000, 1_200_000).catch(() => "")) || "", u.empresa).slice(0, 5000) })))).filter((x) => x.x.length > 150);
  const txt = [...(d.t || []), ...pag], dichos = [...new Set([...(d.h || []), ...(d.l || [])])]; if (!txt.length && !dichos.length) return { inv: [] };
  const e = await pedirJSON(env, `Armas la lista de quién ha invertido en una empresa. Te doy la empresa, nombres que ya vienen en listas y textos numerados. Contesta SOLO JSON: {"inv":[{"n":"","l":false,"p":false,"t":0}]}
- Todos los que le pusieron dinero a ESA empresa a cambio de una parte (fondos, empresas, gobiernos, personas), en cualquier ronda, según los textos o las listas. n: el nombre comercial de la firma, en su idioma original, sin «Inc.», «LLC» ni el nombre de un fondo específico («Sequoia Capital China Growth Fund III» es «Sequoia Capital China»; «Kleiner Perkins Caufield & Byers» es «Kleiner Perkins»).
- l: true si dice que encabezó alguna ronda. p: true si es una persona y no una firma. t: el número del texto donde está; 0 si solo viene en las listas.
- No incluyas: a quien la compró entera, bancos que solo prestaron o la sacaron a bolsa, a sus fundadores, clientes, socios comerciales, ni grupos sin nombre («inversionistas ángeles», «fondos locales»). Tampoco a inversionistas de OTRA empresa que mencione el mismo texto.
- Separa los nombres que vengan juntos. Si de las listas alguno no es un inversionista de verdad, déjalo fuera. No agregues ninguno de memoria.`, `EMPRESA: ${u.empresa} (${u.pais}). ${u.frase}\nEN LISTAS: ${dichos.join("; ") || "ninguno"}\n\nTEXTOS:\n${txt.map((x, i) => `[${i + 1}] ${host(x.u)}${x.f ? ", " + x.f : ""}: ${x.x}`).join("\n\n").slice(0, 26000) || "ninguno"}`, { tokens: 3500, ms: 120000, temp: 0 });
  if (!Array.isArray(e?.inv)) throw new Error("no contestó");
  const junto = plano(dichos.join(" ; ")), o = [];
  for (const x of e.inv) {
    const n = corta(x?.n, 80), w = plano(n).split(" ").filter((y) => y.length > 2 && !/^(capital|ventures?|partners?|group|fund|management|investments?|the|and)$/.test(y)), pal = w.length ? w : plano(n).split(" "); if (!n || !pal[0]) continue;
    const esta = (t) => { const p = " " + plano(t) + " "; return pal.every((y) => p.includes(y)); }, de = txt[Number(x.t) - 1], t = de && esta(de.x) ? de : txt.find((y) => esta(y.x));
    if (t || esta(junto)) o.push({ n, l: x.l ? 1 : 0, p: x.p ? 1 : 0, u: t?.u || "" });
  }
  if (d.ligar) await ligarUnicornio(env, d.id, o);
  return { inv: o.slice(0, 60), leidas: pag.length, dijo: e.inv.length };
}

// ── fotos ────────────────────────────────────────────────────────────────────
async function fotosArchivo(env, d) {
  const db = env.DB, u = await db.prepare("SELECT * FROM unicornios WHERE id = ?").bind(d.id).first(); if (!u || u.estado === "listo") return "ya estaba";
  if (d.casa) {
    const f = [await fotoDeLaCasa(env, u.id, u.empresa, { frase: u.frase, datos: JSON.parse(u.datos), sector: u.sector, pais: u.pais }, false)];
    await db.prepare("UPDATE unicornios SET fotos = ?, estado = 'listo', listo = ? WHERE id = ? AND estado = 'sinfotos'").bind(JSON.stringify(f), Date.now(), u.id).run(); return { fotos: 1, casa: 1 };
  }
  const leer = async (l) => await bajar(l, 9000, 1_500_000).catch(() => ""), fs = lista(u.fuentes).filter((f) => !LEER_NO.test(host(f.u)) && !NO_LEER.test(host(f.u)));
  const [web, mas, ...pag] = await Promise.all([u.sitio ? leer(u.sitio) : "", noticias(`"${u.empresa}" ${u.sector === "IA" ? "AI" : ""} startup`), ...fs.map(async (f) => ({ url: f.u, fuente: f.f, titulo: f.t, html: await leer(f.u) }))]);
  const otras = await Promise.all(mas.filter((n) => plano(n.titulo).includes(plano(u.empresa)) && !NO_LEER.test(host(n.url)) && !LEER_NO.test(host(n.url))).slice(0, 5).map(async (n) => ({ url: n.url, fuente: n.fuente, titulo: n.titulo, html: await leer(n.url) })));
  const ficha = { frase: u.frase, datos: JSON.parse(u.datos), sector: u.sector, pais: u.pais };
  const sitio = u.sitio, w = web;
  // Las fotos libres de su artículo, con su crédito
  const libres = (d.libres || []).map(([n]) => ({ u: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(n.replace(/ /g, "_"))}?width=1280`, de: "Wikimedia Commons", l: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replace(/ /g, "_"))}` }));
  for (const x of d.vistas || []) libres.push({ u: x, de: u.empresa, l: sitio });   // las que su página arma ya abierta en un navegador
  let fotos = await escogerFotos(env, u.id, u.empresa, { sitio, web: w, libres, pag: [...pag, ...otras].filter((p) => p.html && plano(p.titulo).includes(plano(u.empresa))) }, ficha, true);
  if (!fotos.length) return "sin fotos";
  await db.prepare("UPDATE unicornios SET fotos = ?, estado = 'listo', listo = ? WHERE id = ? AND estado = 'sinfotos'").bind(JSON.stringify(fotos), Date.now(), u.id).run();
  return { fotos: fotos.length, casa: fotos[0].casa ? 1 : 0 };
}
