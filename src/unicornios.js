// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Unicornios.
// Cada día a las 6:30 (México) se busca en todos los medios qué empresas privadas llegaron por primera vez a valer
// mil millones de dólares. Cada nombre pasa por una investigación antes de publicarse:
// 1) se leen varias notas sobre su valuación; 2) se comprueba que la cifra esté escrita, tal cual, en una de ellas;
// 3) se descarta si ya era unicornio, si cotiza en bolsa o si solo está «en pláticas»; 4) se entra a su sitio para saber
// qué hace y qué vende; 5) se escogen sus fotos (las suyas primero) y, si no hay ninguna que sirva, la casa hace una.
// Lo que no se puede comprobar no se publica. Se guarda una sola vez y queda para siempre en /unicornios/<empresa>.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON } from "./ia.js";
import { bajar } from "./fuentes.js";
import { leerFeed } from "./rss.js";
import { textoDe, fotoDe, fotosDe, imagenesDe, descripcionDe } from "./articulo.js";
import { traer, medidas, revisar, aJpeg, variantes, llaveFoto, pintar, huellaFoto, mismaFoto } from "./fotos.js";
import { fotoEditorial } from "./interpretaciones.js";
import { escenaDe, CAMARA } from "./garantia.js";
import { llaveEmpresa, TC } from "./capital.js";
import { SECTORES } from "./rondas.js";
import { ligarUnicornio } from "./fondos.js";

const _RLR = "Ricardo López Reyero";
const DIA = 864e5, A_LA_VEZ = 6, INTENTOS = 3, ATORADA = 6 * 60_000, FOTOS = 6;
const HORA = 6 * 60 + 30;                                   // 6:30 de la mañana, hora de México
export const SECTORES_UNI = SECTORES.filter((s) => s !== "Otro").concat("Otro");
const lista = (s) => { try { const v = JSON.parse(s || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
export const corta = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) : s; };
export const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const slug = (s) => plano(s).replace(/ /g, "-").slice(0, 60) || "empresa";
export const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export const hoyMx = (t = Date.now()) => new Date(t - 6 * 36e5).toISOString().slice(0, 10);
export const NO_LEER = /(^|\.)(youtube|facebook|instagram|tiktok|x|twitter|linkedin|reddit|crunchbase|pitchbook|tracxn|cbinsights|bing|msn|google)\.[a-z.]+$/;

export const noticias = (q, zona = "setlang=en&cc=US") => bajar(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&${zona}`, 9000).then((x) => leerFeed(x, { buscador: true, i: "en" })).catch(() => []);
const enLaWeb = (q) => bajar(`https://www.bing.com/search?q=${encodeURIComponent(q)}&format=rss&setlang=en&cc=US`, 9000).then((x) => leerFeed(x, { i: "en" })).catch(() => []);

// ── 1 · Los nombres del día ──────────────────────────────────────────────────
const BUSCA = [["\"becomes a unicorn\" startup"], ["\"unicorn status\" startup raises"], ["\"new unicorn\" startup funding"], ["\"latest unicorn\" startup"], ["raises Series B \"$1 billion valuation\""], ["raises Series C valuation \"billion valuation\" startup"],
  ["raises Series A \"billion valuation\" startup"], ["startup \"valued at $1\" billion funding round"], ["India new unicorn startup raises"], ["China startup unicorn valuation funding round"], ["Europe new unicorn startup raises valuation"], ["Israel startup unicorn raises valuation"],
  ["nuevo unicornio startup ronda valuación", "setlang=es&cc=MX"], ["se convierte en unicornio startup levanta", "setlang=es&cc=ES"], ["novo unicórnio startup rodada avaliação", "setlang=pt&cc=BR"], ["nouvelle licorne levée de fonds valorisation", "setlang=fr&cc=FR"], ["neues Einhorn Startup Finanzierungsrunde Milliardenbewertung", "setlang=de&cc=DE"]];

const CAZADOR = `Te paso titulares y resúmenes de noticias. Saca los nombres de las empresas PRIVADAS (startups) que, según ellos, acaban de alcanzar una valuación de mil millones de dólares o más (unicornios), sobre todo por primera vez. Incluye también las que se valúan en 1,000 millones o más sin decir si es la primera vez. No incluyas: empresas que cotizan en bolsa, inversionistas, compradores, equipos deportivos, listas sin nombre, ni las que solo «podrían» llegar. Escribe el nombre propio como lo usa la empresa. Contesta solo JSON: {"empresas":[{"nombre":"","n":1}]} donde n es el número de la noticia. Si no hay, {"empresas":[]}`;

export async function buscarUnicornios(env, dias = 4) {
  const db = env.DB, desde = Date.now() - dias * DIA;
  const [propias, rondas, ...fuera] = await Promise.all([
    db.prepare(`SELECT titulo_orig, titulo, resumen, url, publicado FROM articulos WHERE publicado > ? AND titulo IS NOT NULL
      AND (titulo_orig LIKE '%unicorn%' OR titulo LIKE '%unicornio%' OR titulo_orig LIKE '%einhorn%' OR titulo_orig LIKE '%licorne%' OR ((titulo LIKE '%valuaci%' OR titulo_orig LIKE '%valuation%' OR titulo_orig LIKE '%valued at%') AND (titulo LIKE '%millones%' OR titulo_orig LIKE '%billion%')))
      ORDER BY publicado DESC LIMIT 200`).bind(desde).all().then((x) => x.results).catch(() => []),
    db.prepare("SELECT empresa, valuacion_usd, fecha FROM rondas WHERE tipo = 'ronda' AND valuacion_usd >= 9.5e8 AND (fecha >= ? OR cambiado > ?) LIMIT 200").bind(hoyMx(desde), desde).all().then((x) => x.results).catch(() => []),
    ...BUSCA.map(([q, z]) => noticias(q, z)),
  ]);
  const vistas = new Set(), notas = [];
  for (const x of [...propias.map((a) => ({ t: a.titulo_orig || a.titulo, d: a.resumen, u: a.url })), ...fuera.flat().filter((x) => x.publicado > desde).map((x) => ({ t: x.titulo, d: x.desc, u: x.url }))]) { const k = plano(x.t).slice(0, 60); if (!vistas.has(k)) { vistas.add(k); notas.push(x); } }
  const nombres = rondas.map((r) => ({ nombre: r.empresa, pista: `Ronda del ${r.fecha}, valuación ${Math.round(r.valuacion_usd / 1e6)} mdd` }));
  for (let i = 0; i < notas.length; i += 60) {
    const g = notas.slice(i, i + 60), r = await pedirJSON(env, CAZADOR, g.map((x, k) => `${k + 1}. ${corta(x.t, 180)} — ${corta(x.d, 180)}`).join("\n"), { tokens: 2500, ms: 90000, temp: 0 }).catch(() => null);
    for (const e of r?.empresas || []) if (e?.nombre) { const n = g[Number(e.n) - 1]; nombres.push({ nombre: corta(e.nombre, 70), pista: n ? corta(n.t, 200) + " " + n.u : "" }); }
  }
  let nuevos = 0;
  for (const x of nombres) nuevos += await proponer(env, x.nombre, x.pista);
  console.log("unicornios: notas", notas.length, "nombres", nombres.length, "nuevos", nuevos);
  return { nombres: nombres.length, nuevos };
}

// Un nombre entra una sola vez. El que «todavía» no llegaba se vuelve a revisar si sale de nuevo en las noticias una semana después
export async function proponer(env, nombre, pista) {
  nombre = corta(nombre, 70); const llave = llaveEmpresa(nombre) || plano(nombre).replace(/ /g, ""); if (llave.length < 2) return 0;
  const ya = await env.DB.prepare("SELECT id, estado, creado FROM unicornios WHERE llave = ?").bind(llave).first();
  if (ya) { if (ya.estado === "todavia" && ya.creado < Date.now() - 7 * DIA) { await env.DB.prepare("UPDATE unicornios SET estado = 'pendiente', intentos = 0, tomado = NULL, pista = ?, creado = ? WHERE id = ?").bind(corta(pista, 400), Date.now(), ya.id).run(); return 1; } return 0; }
  let id = slug(nombre); if (await env.DB.prepare("SELECT 1 AS x FROM unicornios WHERE id = ?").bind(id).first()) id = (id + "-" + llave).slice(0, 70);
  const r = await env.DB.prepare("INSERT OR IGNORE INTO unicornios (id, llave, empresa, pista, creado) VALUES (?, ?, ?, ?, ?)").bind(id, llave, nombre, corta(pista, 400), Date.now()).run();
  return r.meta?.changes || 0;
}

// ── 2 · La investigación de cada una ─────────────────────────────────────────
const JUEZ = `Eres verificador de datos de una revista de negocios. Te doy el nombre de una empresa y fragmentos numerados de noticias. Saca TODAS las valuaciones que dicen los fragmentos de esa empresa, a lo largo del tiempo, para saber cuándo llegó por primera vez a mil millones de dólares (USD). Devuelve SOLO JSON:
{"habla_de_ella":true,"privada":true,"historial":[{"fecha":"AAAA-MM-DD","cerrada":true,"valuacion":{"cantidad":0,"unidad":"millones|mil millones|crore|lakh|unidades","moneda":"USD"},"mas_de":false,"cita":"","fuente":1,"monto_usd":0,"etapa":""}],"antes":"","sitio":"https://...","ojo":""}
- habla_de_ella: false si los fragmentos hablan de otra empresa con nombre parecido.
- privada: false si cotiza en bolsa, si ya fue comprada o si no es una empresa.
- historial: una entrada por cada ronda, inversión o venta de acciones cuya valuación digan los fragmentos, también las de años pasados y las menores a mil millones, de la más vieja a la más nueva. No repitas la misma ronda.
- fecha: el día en que se anunció ESA ronda (si solo se sabe el mes, el día 1). La fecha de cada fragmento viene junto a su medio: «la semana pasada» o «hoy» se cuentan desde ahí.
- cerrada: false si está «en pláticas», «busca», «podría» o es un rumor.
- valuacion: SIN convertir: la cantidad, la unidad y la moneda exactamente como están en la cita («$1.35 billion» = 1.35, "mil millones", "USD"; «Rs 3,200 crore» = 3200, "crore", "INR"; «€2 billion» = 2, "mil millones", "EUR"; «A$1.6 billion» = 1.6, "mil millones", "AUD"). En inglés "billion" es "mil millones". Los medios de Australia (Forbes Australia, AFR, SmartCompany) y de Canadá escriben «$» para su propia moneda: si su cifra no cuadra con la de los demás, es AUD o CAD; usa la que está en dólares de EE. UU. Si un fragmento la da en dólares de EE. UU., usa ese. Si solo dice que es unicornio o que vale más de mil millones, cantidad 1, "mil millones", "USD". mas_de: true si solo se dice «más de».
- cita: copia LITERAL, en su idioma original, el pedazo de un fragmento (de 5 a 25 palabras) donde aparece esa valuación. fuente: el número de ese fragmento.
- monto_usd: lo que levantó SOLO en esa ronda, en dólares, número completo (180 millones = 180000000); 0 si no se sabe o si la cifra es el total de todas sus rondas. etapa: "Semilla", "Serie A", "Serie B", "Serie C", "Serie D", "Serie E", "Serie F", "Estratégica", "Venta de acciones", "Antes de su salida a bolsa" u otra corta en español; "" si no se sabe.
- antes: si sabes con certeza, por los fragmentos o por ti, que ya había valido 1,000 millones de USD o más ANTES de la entrada más vieja del historial que llega a esa cifra, di cuándo y cuánto; si no, "".
- sitio: su página oficial, solo si la sabes o sale en los fragmentos; si no, "".`;

const REDACTOR = `Eres redactor de una revista de negocios en español de México. Escribes la ficha de una empresa que acaba de volverse unicornio, para un lector curioso que no conoce el sector. Usa SOLO los fragmentos y el texto del sitio de la empresa; lo que no venga ahí, déjalo vacío. Nada de adjetivos de venta ni frases hechas. Revisa la gramática: oraciones completas, con sus artículos, como las escribiría un buen editor mexicano. Devuelve SOLO JSON:
{"frase":"","resumen":"","que_hace":["",""],"vende":["",""],"clientes":"","sector":"","pais":"","ciudad":"","fundada":0,"fundadores":[""],"inversionistas":[""],"camino":""}
- frase: qué produce o hace, en máximo 14 palabras, empezando con verbo en presente («Renta motocicletas a repartidores en Brasil y México»). Sin el nombre de la empresa.
- resumen: 2 oraciones (máximo 45 palabras): qué hace y con qué ronda llegó a unicornio.
- que_hace: dos párrafos de 2 a 4 oraciones cortas. El primero: qué problema resuelve y cómo funciona, explicado para cualquiera. El segundo: quién lo usa, cómo gana dinero y qué la distingue, si viene en los textos.
- vende: de 1 a 4 productos o servicios, cada uno con su nombre y qué es, en una línea corta.
- clientes: quiénes la usan, si se dice; si no, "".
- sector: uno de: ${SECTORES_UNI.join(", ")}.
- pais y ciudad de su sede, en español. fundada: año o 0. fundadores: nombres completos. inversionistas: los que encabezan la ronda y los más conocidos, máximo 6.
- camino: una oración con su valuación o ronda anterior, si se dice; si no, "".
- Nada de unidades de otros países (lakh, crore): conviértelas (8 lakh = 800,000). Cifras: «mil millones de dólares», nunca «billones» para referirte a 1,000 millones. En español no se dice «escuelas»: di colegios o universidades.`;

// Los pedazos de un texto donde se nombra a la empresa
export function alrededor(texto, nombre, tope = 2600) {
  const t = String(texto || ""), b = t.toLowerCase(), n = nombre.toLowerCase(), out = []; let i = 0, fin = -1, largo = 0;
  if (t.length <= tope) return b.includes(n) ? t : "";
  while (largo < tope && (i = b.indexOf(n, i)) >= 0) { const a = Math.max(fin, i - 350), z = Math.min(t.length, i + 650); if (z > a) { out.push(t.slice(a, z)); largo += z - a; fin = z; } i = Math.max(z, i + n.length); }
  return out.join(" … ");
}
export const cifraJunta = (s) => String(s || "").normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
// La conversión a dólares la hace el código, no la IA: cantidad × unidad × tipo de cambio
const UNIDAD = { "unidades": 1, "lakh": 1e5, "millones": 1e6, "crore": 1e7, "mil millones": 1e9 };
export const enDolares = (v) => { const m = String(v?.moneda || "USD").toUpperCase(); return Math.round((Number(v?.cantidad) || 0) * (UNIDAD[v?.unidad] || 0) * (m === "USD" ? 1 : TC[m] || 0) / 1e6) * 1e6; };

export async function sitioDe(env, nombre, { dado, pag = [], frag = [], buscador = [] }) {
  // Su sitio: el que dio el verificador, los que ligan las notas, los del buscador y los obvios. Se entra a todos a la vez
  // y se escoge el que de verdad es de esta empresa (hay muchas que se llaman igual)
  const junto = plano(nombre).replace(/ /g, ""), base = (h) => h.split(".").slice(0, -1).join("").replace(/[^a-z0-9]/g, ""), parecido = (h) => { const x = base(h); return x.length > 2 && (x.includes(junto) || (junto.includes(x) && x.length >= Math.min(5, junto.length * 0.5))); };
  const ligados = pag.flatMap((x) => [...x.html.matchAll(/href=["'](https?:\/\/[^"'\s>]+)/gi)].map((m) => m[1])).filter((x) => parecido(host(x)) && !pag.some((p) => host(p.url) === host(x)));
  const candidatos = [dado, ...ligados, ...buscador.map((x) => x.url), ...(await enLaWeb(`${nombre} official site`)).map((x) => x.url).filter((x) => parecido(host(x))), ...["com", "ai", "io", "co"].map((z) => `https://www.${junto}.${z}`)]
    .filter((x) => /^https?:\/\//.test(x || "") && !NO_LEER.test(host(x))).map((x) => "https://" + new URL(x).hostname).filter((x, i) => (i === 0 && dado) || parecido(host(x)));
  const abiertos = (await Promise.all([...new Set(candidatos)].filter((x, i, l) => l.findIndex((y) => host(y) === host(x)) === i).slice(0, 8).map(async (c) => { const h = await bajar(c, 8000, 1_500_000).catch(() => ""); const p = h.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "); return { c, h, d: (descripcionDe(h) + " " + p).slice(0, 450) }; }))).filter((x) => x.h.length > 500 && plano(x.d + x.h.slice(0, 60000).replace(/<[^>]+>/g, " ")).replace(/ /g, "").includes(junto));
  let sitio = "", web = "";
  if (abiertos.length) {
    const e = await pedirJSON(env, `Te digo lo que cuentan las noticias de una empresa y te paso sitios web numerados. Di cuál es el sitio oficial de ESA empresa (no de otra con el mismo nombre, ni un dominio en venta). Contesta solo JSON: {"n":0}, con n = 0 si ninguno.`, `EMPRESA: ${nombre}\nNOTICIAS: ${frag.slice(0, 5).map((x) => corta(x.t, 160)).join(" | ")}\n${corta(frag[0].x, 700)}\n\n${abiertos.map((x, i) => `${i + 1}. ${host(x.c)}: ${x.d}`).join("\n")}`, { tokens: 400, ms: 40000, temp: 0 }).catch(() => null);
    const s = abiertos[Number(e?.n) - 1]; if (s) { sitio = s.c; web = s.h; }
  }
  return { sitio, web };
}
export const textoSitio = (web) => web ? [descripcionDe(web), textoDe(web), web.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").slice(0, 4000)].join("\n").slice(0, 7000) : "";

async function investigar(env, u) {
  const db = env.DB, nombre = u.empresa;
  const [a, b, c, a2, d] = await Promise.all([noticias(`"${nombre}" valuation billion`), noticias(`"${nombre}" unicorn funding round`), noticias(`"${nombre}" raises series`), noticias(`"${nombre}" startup valued at`), enLaWeb(`${nombre} startup valuation unicorn funding`)]);
  const suya = (x) => plano(x.titulo + " " + x.desc).includes(plano(nombre));
  const vistas = new Set(), notas = [];
  for (const x of [...a, ...b, ...c, ...a2, ...d].filter(suya)) { const k = host(x.url) + plano(x.titulo).slice(0, 40); if (x.url && !vistas.has(k)) { vistas.add(k); notas.push(x); } }
  const ligas = (u.pista || "").match(/https?:\/\/\S+/g) || [];
  const leer = [...ligas.map((l) => ({ url: l, titulo: "", desc: "", fuente: host(l), publicado: 0 })), ...notas.filter((x) => !NO_LEER.test(host(x.url)))].slice(0, 9);
  const pag = (await Promise.all(leer.map(async (x) => { const html = await bajar(x.url, 9000, 1_200_000).catch(() => ""); return { ...x, html, texto: alrededor(html ? textoDe(html) : "", nombre) }; }))).filter((x) => x.texto.length > 200);
  const frag = [...pag.slice(0, 7).map((x) => ({ u: x.url, f: x.fuente || host(x.url), p: x.publicado, t: x.titulo, x: [x.titulo, x.desc, x.texto].filter(Boolean).join(". ") })),
    ...notas.filter((x) => !pag.some((p) => p.url === x.url)).slice(0, 14).map((x) => ({ u: x.url, f: x.fuente || host(x.url), p: x.publicado, t: x.titulo, x: x.titulo + ". " + x.desc }))];
  if (!frag.length) {
    // La prensa casi nunca usa el nombre legal completo: «Xona Space Systems» sale como «Xona Space» o «Xona»
    const corto = nombre.replace(/[\s,]+(space systems|systems|technolog(y|ies)|international|manufacturing|solutions|holdings?|group|inc|corp|ltd|limited|labs|security)\.?$/i, "").trim();
    if (corto !== nombre && corto.length >= 3) return investigar(env, { ...u, empresa: corto, pista: `${u.pista || ""} (también conocida como ${nombre})` });
    return { estado: "todavia", motivo: "no encontré notas que la nombren" };
  }
  const txt = frag.map((x, i) => `[${i + 1}] ${x.f}${x.p ? ", " + new Date(x.p).toISOString().slice(0, 10) : ""}\n${x.x}`).join("\n\n").slice(0, 26000);
  const v = await pedirJSON(env, JUEZ, `HOY ES ${hoyMx()}. EMPRESA: ${nombre}\nPISTA: ${u.pista || ""}\n\n${txt}`, { tokens: 3500, ms: 90000, temp: 0 });
  if (!v || !Array.isArray(v.historial)) throw new Error("el verificador no contestó");
  const motivo = corta([v.antes, v.ojo].filter(Boolean).join(" · "), 400);
  if (v.habla_de_ella === false) return { estado: "todavia", motivo: "las notas hablan de otra · " + motivo };
  if (v.privada === false) return { estado: "descartado", motivo: "no es privada · " + motivo };
  // La primera vez que cruza la escoge el código: la ronda cerrada más vieja que llega a mil millones de dólares
  const esDia = (x) => /^20\d{2}-\d{2}-\d{2}$/.test(x || ""), pasos = v.historial.filter((x) => x && x.cerrada !== false).map((x) => ({ ...x, valuacion_usd: enDolares(x.valuacion), sitio: v.sitio }));
  const cruzan = pasos.filter((x) => x.valuacion_usd >= 9.9e8 && esDia(x.fecha)).sort((x, y) => x.fecha.localeCompare(y.fecha));
  if (!cruzan.length) return { estado: "todavia", motivo: "sin confirmar · " + corta(JSON.stringify(v.historial.map((x) => [x.fecha, x.valuacion?.cantidad, x.valuacion?.unidad, x.valuacion?.moneda])), 200) + " · " + motivo };
  if (v.antes && !/^(no|ning|sin)\b/i.test(v.antes.trim())) return { estado: "descartado", motivo: "ya era unicornio · " + motivo };
  // De la misma ronda (los mismos días) se prefiere la que da la cifra exacta
  const j = cruzan.filter((x) => Math.abs(Date.parse(x.fecha) - Date.parse(cruzan[0].fecha)) < 12 * DIA).sort((x, y) => !!x.mas_de - !!y.mas_de)[0];
  // Nadie llega por primera vez a 10,000 millones de golpe: lo más seguro es que falte una ronda anterior sin cifra
  if (j.valuacion_usd >= 1e10) return { estado: "todavia", motivo: "valuación muy alta para ser la primera: " + j.valuacion_usd / 1e9 + " · " + motivo };
  // La cita tiene que existir en lo que se leyó: tal cual, o casi todas sus palabras en el mismo orden junto con la cifra
  const cita = cifraJunta(j.cita), pal = plano(j.cita).split(" "), tercias = pal.slice(2).map((_, i) => pal.slice(i, i + 3).join(" "));
  let donde = frag.findIndex((x) => cita.length > 8 && cifraJunta(x.x).includes(cita));
  if (donde < 0 && tercias.length >= 3) donde = frag.findIndex((x) => { const p = plano(x.x); return tercias.filter((y) => p.includes(y)).length >= tercias.length * 0.7; });
  if (donde < 0) return { estado: "todavia", motivo: "la cita de la valuación no aparece en las notas: " + corta(j.cita, 200) };
  // Si la nota solo dice «unicornio», sin la cifra, la ficha dice «más de»
  if (j.valuacion_usd < 1.01e9 && !/\b1(\.0+)?\s*(billion|bn|b\b|bi\b|md|mrd|mil|mm)|1[.,]?000|one billion|mil millones|\d+\s*億|\d+\s*亿/i.test(j.cita)) j.mas_de = true;
  if (j.monto_usd > 0 && j.monto_usd < 1e5) j.monto_usd *= 1e6;   // «180» en vez de 180,000,000
  const previa = pasos.filter((x) => x.fecha < j.fecha && x.valuacion_usd > 0).at(-1);

  const { sitio, web } = await sitioDe(env, nombre, { dado: j.sitio, pag, frag, buscador: d });
  const suyo = textoSitio(web);
  const r = await pedirJSON(env, REDACTOR, `EMPRESA: ${nombre}\nRONDA CON LA QUE LLEGÓ: ${j.etapa || ""}, ${j.monto_usd ? Math.round(j.monto_usd / 1e6) + " millones de USD" : "monto no dicho"}, valuación ${j.mas_de ? "de más de " : ""}${Math.round(j.valuacion_usd / 1e6)} millones de USD, ${j.fecha}${previa ? `\nANTES VALÍA: ${Math.round(previa.valuacion_usd / 1e6)} millones de USD (${previa.fecha})` : ""}\n\nSU SITIO (${sitio || "no lo encontré"}):\n${suyo}\n\nNOTAS:\n${txt}`, { tokens: 3000, ms: 90000, temp: 0.2 });
  if (!r?.frase || !Array.isArray(r.que_hace) || String(r.que_hace[0] || "").length < 80) throw new Error("el redactor no contestó completo");

  const nota = frag[donde], menciona = (x) => plano(x.t || "").includes(plano(nombre));
  const fuentes = [nota, ...frag.filter((x) => x !== nota && menciona(x))].filter((x, i, l) => l.findIndex((y) => host(y.u) === host(x.u)) === i).slice(0, 5).map((x) => ({ u: x.u, f: corta(x.f, 60), t: corta(x.t, 200) }));
  let fecha = /^\d{4}-\d{2}-\d{2}$/.test(j.fecha || "") ? j.fecha : nota.p ? hoyMx(nota.p) : hoyMx(); if (fecha > hoyMx()) fecha = hoyMx();
  const textos = (l, n, m) => (Array.isArray(l) ? l : []).filter((x) => typeof x === "string" && x.trim()).map((x) => corta(x, n)).slice(0, m);
  const ficha = { estado: "listo", fecha, usd: j.valuacion_usd, mas: j.mas_de ? 1 : 0, monto: j.monto_usd > 0 ? j.monto_usd : 0, etapa: corta(j.etapa, 40), pais: corta(r.pais, 50), ciudad: corta(r.ciudad, 60), sector: SECTORES_UNI.includes(r.sector) ? r.sector : "Otro",
    fundada: r.fundada > 1850 && r.fundada <= new Date().getUTCFullYear() ? Math.round(r.fundada) : null, frase: corta(r.frase, 160).replace(/\.$/, ""), resumen: corta(r.resumen, 420), sitio, fuentes, motivo,
    datos: { que_hace: textos(r.que_hace, 900, 2), vende: textos(r.vende, 200, 4), clientes: corta(r.clientes, 300), fundadores: textos(r.fundadores, 80, 6), inversionistas: textos(r.inversionistas, 80, 6), camino: corta(r.camino, 300), cita: corta(j.cita, 300), cita_u: nota.u } };
  ficha.fotos = await escogerFotos(env, u.id, nombre, { sitio, web, pag: pag.filter((x) => plano(x.titulo).includes(plano(nombre))) }, ficha);
  return ficha;
}

const EDITOR_FOTOS = `Eres editor de fotografía. Te paso las descripciones de varias fotos candidatas para la ficha de una empresa. Quédate solo con las que de verdad muestran a ESA empresa: su producto, su tecnología funcionando, sus instalaciones, su gente o un evento suyo. Quita:
- las genéricas o de archivo: robots humanoides de fantasía, manos tocando luces, circuitos, código en pantallas, encapuchados, dinero, gráficas, rascacielos, apretones de manos;
- las que muestran algo que no tiene que ver con lo que hace;
- las repetidas o casi iguales a otra (deja la primera);
- las que son un cartel con texto o el logo de un medio, los anuncios y ofertas de productos de otras marcas, los íconos y los dibujos sueltos que no explican nada;
- la gente que no es de la empresa (un reportero, un cliente famoso, otro empresario).
Una foto de personas posando, en una oficina, en un escenario o en un retrato, publicada en una nota sobre la empresa, casi siempre es de su equipo o sus fundadores: déjala. Una ilustración hecha para su propio sitio que explica su producto también sirve.
Ordénalas: primero su producto o tecnología, luego sus instalaciones, al final los retratos de su gente. Contesta solo JSON: {"orden":[números en orden]}; si ninguna sirve, {"orden":[]}`;

// ── 3 · Sus fotos: las de su sitio primero, luego las de las notas; nunca un logo, un texto ni una captura ──
export async function escogerFotos(env, id, nombre, { sitio, web, pag, libres = [] }, ficha, soloSuyas = false) {
  const cand = [], vistas = new Set();
  const pon = (u, de, l) => { if (!u || !/^https?:/.test(u) || /logo|icon|sprite|favicon|avatar|badge/i.test(u)) return; const k = llaveFoto(u); if (vistas.has(k)) return; vistas.add(k); cand.push({ u, de, l }); };
  if (web) pon(fotoDe(web, sitio), nombre, sitio);
  for (const x of pag.slice(0, 9)) pon(fotoDe(x.html, x.url), x.fuente || host(x.url), x.url);
  for (const f of libres) pon(f.u, f.de, f.l);
  if (web) for (const f of imagenesDe(web, sitio).slice(0, 14)) pon(f, nombre, sitio);
  // De cada nota, también las fotos de adentro que nombran a la empresa en su archivo o su descripción
  const n1 = " " + plano(nombre) + " ", n2 = n1.replace(/ /g, ""), nombra = (f) => { const t = " " + plano(f.u + " " + (f.alt || "")) + " "; return t.includes(n1) || t.includes(" " + n2 + " "); };
  for (const x of pag.slice(0, 9)) for (const f of fotosDe(x.html, x.url).filter(nombra).slice(0, 3)) pon(f.u, x.fuente || host(x.url), x.url);
  if (web) {
    // Sus páginas de adentro: producto, tecnología, quiénes son y sala de prensa
    const dentro = [...web.matchAll(/href=["']([^"'#\s>]+)["']/gi)].map((m) => { try { return new URL(m[1], sitio); } catch { return null; } })
      .filter((x) => x && host(x.href) === host(sitio) && /product|platform|technolog|solution|about|company|team|press|news|media|career|vehicle|robot|hardware|science|mission/i.test(x.pathname) && !/\.(pdf|jpg|png|svg|css|js|xml)$/i.test(x.pathname)).map((x) => x.origin + x.pathname);
    const pags = await Promise.all([...new Set(dentro)].sort((a, b) => a.length - b.length).slice(0, 8).map(async (l) => ({ l, h: await bajar(l, 7000, 1_200_000).catch(() => "") })));
    for (const p of pags) if (p.h) { pon(fotoDe(p.h, p.l), nombre, sitio); for (const f of imagenesDe(p.h, p.l).slice(0, 7)) pon(f, nombre, sitio); }
  }
  // De diez en diez: así nunca hay demasiadas imágenes grandes en memoria, y se detiene cuando ya hay de dónde escoger
  const ver = async (c) => {
    try {
      let b = await traer(c.u, 7000), m = b && await medidas(env, b);
      if (!m || m.w < 900) for (const v of variantes(c.u)) { const b2 = await traer(v, 6000), m2 = b2 && await medidas(env, b2); if (m2 && (!m || m2.w > m.w)) { b = b2; m = m2; break; } }
      if (!m || m.w < 640 || m.h < 360 || m.w / m.h > 2.4 || m.w / m.h < 0.75) return null;
      const rev = await revisar(env, await aJpeg(env, b, { width: 511, height: 511, fit: "scale-down", background: "#ffffff" }, 82));
      if (!rev || !["foto", "ilustracion"].includes(rev.tipo) || rev.nitidez < 5) return null;
      return { ...c, b, huella: await huellaFoto(env, b), rev, valor: (rev.tipo === "foto" ? 6 : 0) - (rev.personas ? 4 : 0) + (c.l === sitio ? 3 : 0) + rev.nitidez * 0.6 + Math.min(2, m.w / 800) - (/thenextweb|ijr\.com|kucoin/.test(c.l) ? 4 : 0) };   // las que traen la franja o el letrero de otro medio, al final
    } catch { return null; }
  };
  const vista = [];
  for (let i = 0; i < Math.min(cand.length, 50) && vista.length < 16; i += 10) vista.push(...(await Promise.all(cand.slice(i, i + 10).map(ver))).filter(Boolean));
  // El editor de fotos: fuera las de archivo (manos de robot, billetes, circuitos genéricos), las ajenas y las repetidas
  let pasan = vista.sort((x, y) => y.valor - x.valor).filter((x, i, l) => !l.slice(0, i).some((y) => mismaFoto(x.huella, y.huella)));
  if (pasan.length) {
    const e = await pedirJSON(env, EDITOR_FOTOS, `EMPRESA: ${nombre}. ${ficha.frase}.\n${ficha.datos.vende.join("\n")}\n\n${pasan.map((x, i) => `${i + 1}. [de ${x.l === sitio ? "su propio sitio" : x.de}] ${x.rev.escena}`).join("\n")}`, { tokens: 1200, ms: 40000, temp: 0 }).catch(() => null);
    if (Array.isArray(e?.orden)) pasan = [...new Set(e.orden.map(Number))].map((n) => pasan[n - 1]).filter(Boolean);
  }
  const buenas = pasan.slice(0, FOTOS), fotos = [];
  for (const f of buenas) {
    const k = fotos.length;
    const jpg = await aJpeg(env, f.b, { width: 1280, fit: "scale-down", background: "#ffffff" }, 86).catch(() => null); if (!jpg) continue;
    await env.FOTOS.put(llaveUni(id, k), jpg, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { de: "medio" } });
    fotos.push({ k, v: Date.now().toString(36), de: corta(f.de, 60), l: f.l, c: f.rev.cx + "," + f.rev.cy, tipo: f.rev.tipo, ...(f.rev.personas ? { gente: 1 } : {}) });
  }
  if (!fotos.length && !soloSuyas) fotos.push(await fotoDeLaCasa(env, id, nombre, ficha, true));
  return fotos;
}
// Ninguna sirvió: la casa hace la mejor imagen posible de lo que produce. Las del archivo van con el pintor de siempre, que casi no cuesta
export async function fotoDeLaCasa(env, id, nombre, ficha, mejor) {
  const escena = await escenaDe(env, { titulo: `${nombre}: ${ficha.frase}`, resumen: ficha.datos.que_hace[0], tema: ficha.sector, pais: ficha.pais }), prompt = escena + CAMARA;
  const r = mejor ? await fotoEditorial(env, prompt).catch((e) => { console.warn("unicornios: pintores", String(e?.message || e).slice(0, 200)); return null; }) : null;
  let b = r?.b, falla = "";
  // Si el pintor está ocupado se espera su turno; si rechaza la escena, se pide una más tranquila
  for (const p of [prompt, prompt, `A real working place of the ${ficha.sector} industry, wide shot, early morning light.` + CAMARA]) {
    if (b) break; if (!mejor) await new Promise((x) => setTimeout(x, Math.random() * 22000));
    b = await pintar(env, p, null).catch((e) => { falla = String(e?.message || e).slice(0, 160); return null; });
  }
  if (!b) throw new Error("sin foto: " + falla);
  await env.FOTOS.put(llaveUni(id, 0), await aJpeg(env, b, { width: 1280 }, 86).catch(() => b), { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { de: "casa" } });
  return { k: 0, v: Date.now().toString(36), casa: 1, c: "50,50" };
}
const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export const llaveUni = (id, k) => `uni/${id}-${k}.jpg`;

// Unas cuantas por vuelta del reloj, hasta que no quede ninguna pendiente
export async function investigarPendientes(env) {
  const db = env.DB, ahora = Date.now();
  const r = (await db.prepare("SELECT id, empresa, pista, intentos FROM unicornios WHERE estado = 'pendiente' AND (tomado IS NULL OR tomado < ?) ORDER BY creado DESC, rowid LIMIT ?").bind(ahora - ATORADA, A_LA_VEZ).all()).results;
  if (!r.length) return 0;
  await db.batch(r.map((x) => db.prepare("UPDATE unicornios SET tomado = ? WHERE id = ?").bind(ahora, x.id)));
  await Promise.all(r.map(async (x) => {
    try {
      const f = await investigar(env, x);
      if (f.estado !== "listo") { await db.prepare("UPDATE unicornios SET estado = ?, motivo = ?, listo = ? WHERE id = ?").bind(f.estado, corta(f.motivo, 500), Date.now(), x.id).run(); console.log("unicornios:", x.empresa, "→", f.estado, corta(f.motivo, 120)); return; }
      // La misma empresa puede llegar con otro nombre: si su sitio ya es de una publicada, no se da de alta dos veces
      const casa = dominio(f.sitio), otra = casa ? (await db.prepare("SELECT id, sitio FROM unicornios WHERE estado IN ('listo','sinfotos') AND id <> ? AND sitio LIKE ? LIMIT 20").bind(x.id, "%" + casa + "%").all()).results.find((o) => dominio(o.sitio) === casa) : null;
      if (otra) { await db.prepare("UPDATE unicornios SET estado = 'repetida', motivo = ?, listo = ? WHERE id = ?").bind("es la misma que " + otra.id, Date.now(), x.id).run(); console.log("unicornios:", x.empresa, "es", otra.id); return; }
      await db.prepare(`UPDATE unicornios SET estado = 'listo', fecha = ?, usd = ?, mas = ?, monto = ?, etapa = ?, pais = ?, ciudad = ?, sector = ?, fundada = ?, frase = ?, resumen = ?, datos = ?, sitio = ?, fotos = ?, fuentes = ?, motivo = ?, listo = ? WHERE id = ?`)
        .bind(f.fecha, f.usd, f.mas, f.monto, f.etapa, f.pais, f.ciudad, f.sector, f.fundada, f.frase, f.resumen, JSON.stringify(f.datos), f.sitio, JSON.stringify(f.fotos), JSON.stringify(f.fuentes), f.motivo, Date.now(), x.id).run();
      // Sus inversionistas: los de la ficha, de una vez, a su micrositio; los demás, cuando la fábrica termine de leer sus notas
      const inv = (f.datos.inversionistas || []).map((n) => ({ n })); await ligarUnicornio(env, x.id, inv).catch((e) => console.warn("fondos de", x.id, e?.message));
      await db.prepare("INSERT OR IGNORE INTO unicornios_fila (id, k, datos) VALUES (?, 'inv', ?)").bind("inv:" + x.id, JSON.stringify({ id: x.id, t: [], l: [], h: inv.map((y) => y.n), ligar: 1 })).run().catch(() => {});
      console.log("unicornios:", x.empresa, "→ listo", f.fecha, f.usd / 1e9, f.fotos.length, "fotos");
    } catch (e) {
      const n = x.intentos + 1; console.warn("unicornios:", x.empresa, String(e?.message || e).slice(0, 200));
      await db.prepare("UPDATE unicornios SET intentos = ?, tomado = NULL, motivo = ?, estado = ? WHERE id = ?").bind(n, corta(e?.message || e, 300), n >= INTENTOS ? "todavia" : "pendiente", x.id).run();
    }
  }));
  return r.length;
}

// Las que se quedaron con imagen de la casa buscan otra vez fotos suyas (tomado < 0), sin tocar lo demás de la ficha
async function buscarOtrasFotos(env) {
  const db = env.DB, r = (await db.prepare("SELECT * FROM unicornios WHERE estado = 'listo' AND tomado < 0 LIMIT 6").all()).results;
  if (!r.length) return;
  await db.batch(r.map((x) => db.prepare("UPDATE unicornios SET tomado = ? WHERE id = ?").bind(Date.now(), x.id)));
  await Promise.all(r.map(async (x) => {
    if (x.tomado === -2) { const fotos = await escogerFotos(env, x.id, x.empresa, { pag: [] }, { frase: x.frase, datos: JSON.parse(x.datos), sector: x.sector, pais: x.pais }); await db.prepare("UPDATE unicornios SET fotos = ? WHERE id = ?").bind(JSON.stringify(fotos), x.id).run(); return; }   // -2: que la haga la casa
    const leer = async (l) => await bajar(l, 9000, 1_500_000).catch(() => "");
    const [web, mas, ...pag] = await Promise.all([x.sitio ? leer(x.sitio) : "", noticias(`"${x.empresa}" raises series`).catch(() => []), ...JSON.parse(x.fuentes).map(async (f) => ({ url: f.u, fuente: f.f, titulo: f.t, html: await leer(f.u) }))]);
    const otras = await Promise.all(mas.filter((n) => plano(n.titulo).includes(plano(x.empresa)) && !NO_LEER.test(host(n.url)) && !pag.some((p) => host(p.url) === host(n.url))).slice(0, 5).map(async (n) => ({ url: n.url, fuente: n.fuente, titulo: n.titulo, html: await leer(n.url) })));
    const fotos = await escogerFotos(env, x.id, x.empresa, { sitio: x.sitio, web, pag: [...pag, ...otras].filter((p) => p.html) }, { frase: x.frase, datos: JSON.parse(x.datos), sector: x.sector, pais: x.pais }, true);
    if (fotos.length) await db.prepare("UPDATE unicornios SET fotos = ? WHERE id = ?").bind(JSON.stringify(fotos), x.id).run();
    console.log("unicornios: fotos de", x.empresa, fotos.length);
  }));
}

// ── 4 · El reloj: a las 6:30 de la mañana se buscan los nuevos; las pendientes se investigan en cada vuelta ──
export async function unicorniosAlDia(env) {
  const t = Date.now(), dia = hoyMx(t), min = Math.floor((t - 6 * 36e5) / 60000) % 1440;
  if (min >= HORA) {
    const mia = await env.DB.prepare("INSERT OR IGNORE INTO unicornios_rondas (dia, t) VALUES (?, ?)").bind(dia, t).run();
    if (mia.meta?.changes) {
      try { const r = await buscarUnicornios(env); await env.DB.prepare("UPDATE unicornios_rondas SET nombres = ?, nuevos = ? WHERE dia = ?").bind(r.nombres, r.nuevos, dia).run(); }
      catch (e) { console.error("unicornios: búsqueda", e?.message || e); await env.DB.prepare("DELETE FROM unicornios_rondas WHERE dia = ?").bind(dia).run(); }
    }
  }
  const [n] = await Promise.all([investigarPendientes(env), buscarOtrasFotos(env).catch((e) => console.warn("unicornios: otras fotos", e?.message || e))]);
  return n;
}

// ── 5 · Lo de cada quien: favoritos, los que quitó y sus temas ───────────────
const ID = /^[a-z0-9-]{1,80}$/, TIPOS = new Set(["abrir", "favorita", "quitar"]);
export async function apiUnicornios(ruta, metodo, url, cuerpo, quien, env, json) {
  const db = env.DB, de = (tipo) => db.prepare("SELECT id FROM unicornios_senales WHERE quien = ? AND tipo = ? ORDER BY creado DESC LIMIT 600").bind(quien.id, tipo).all().then((x) => x.results.map((y) => y.id)).catch(() => []);
  if (ruta === "unicornios/yo" && metodo === "GET") {
    if (!quien.id) return json({ favoritas: [], quitadas: [], filtro: null });
    const [favoritas, quitadas, pref] = await Promise.all([de("favorita"), de("quitar"), db.prepare("SELECT filtro, cambiado FROM unicornios_prefs WHERE quien = ?").bind(quien.id).first().catch(() => null)]);
    let filtro = null; try { filtro = pref?.filtro ? JSON.parse(pref.filtro) : null; } catch {}
    return json({ favoritas, quitadas, filtro, cambiado: pref?.cambiado || 0 });
  }
  if (ruta === "unicornios/favoritas" && metodo === "GET") return json({ ids: quien.id ? await de("favorita") : [] });
  if (ruta === "unicornios/senal" && metodo === "POST") {
    const id = String(cuerpo.id || ""), tipo = String(cuerpo.tipo || "");
    if (!quien.id || !ID.test(id) || !TIPOS.has(tipo)) return json({ ok: false }, 400);
    if (cuerpo.on === false) await db.prepare("DELETE FROM unicornios_senales WHERE quien = ? AND id = ? AND tipo = ?").bind(quien.id, id, tipo).run();
    else await db.prepare("INSERT OR REPLACE INTO unicornios_senales (quien, id, tipo, creado) SELECT ?, id, ?, ? FROM unicornios WHERE id = ?").bind(quien.id, tipo, Date.now(), id).run();
    return json({ ok: true });
  }
  if (ruta === "unicornios/filtro" && metodo === "POST") {
    if (!quien.id) return json({ ok: false }, 400);
    const filtro = { fuera: (Array.isArray(cuerpo.fuera) ? cuerpo.fuera : []).filter((a) => SECTORES_UNI.includes(a)) };
    await db.prepare("INSERT OR REPLACE INTO unicornios_prefs (quien, filtro, cambiado) VALUES (?, ?, ?)").bind(quien.id, JSON.stringify(filtro), Date.now()).run();
    return json({ ok: true, filtro });
  }
  return null;
}
