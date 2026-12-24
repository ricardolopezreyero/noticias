// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Los cruces: lo que une a Noticias, Papers y Unicornios.
// 1) la misma historia, como la contaron otros medios; 2) cada unicornio con sus noticias y cada noticia con sus unicornios;
// 3) un tema con lo que hay de él en las tres secciones. Las equivalencias entre temas están escritas a mano: un tema sin
// algo que de verdad le corresponda en otra sección, no lleva nada.
// ─────────────────────────────────────────────────────────────────────────────
import { esc, cifra, fecha, sinAcentosTx, icono, nombreMedio, ligaNoticia, filaPaper, visibleHasta, COLUMNAS, LISTOS, NO_SON_MEDIOS, SVG_IR, TEMAS_NOMBRE } from "./sitios.js";
import { caja } from "./filtros_boton.js";
import { TEMAS_PAPERS } from "./papers.js";
import { TEMAS_FINOS, consultaTema } from "./temas-finos.js";
import { mapaYa, paisDe, bandera, ligaPais } from "./paises.js";
import { cartaUni, COLS, llano } from "./unicornios_sitio.js";

const _RLR = "Ricardo López Reyero";
const filas = (q) => q.all().then((x) => x.results).catch((e) => { console.warn("cruces", e?.message || e); return []; });

// Un renglón por noticia: el medio, su país, la fecha y el título. Si tenemos su página, va a ella; si no, a su medio
export function renglones(notas) {
  return `<ul class="x-lista">${notas.map((a) => {
    const n = nombreMedio(a.fuente, a.dominio), t = a.titulo || a.titulo_orig, c = a.escrito || a.publicado, pm = paisDe(mapaYa(), a.dominio);
    return `<li><a href="${esc(a.imp ? ligaNoticia(a) : a.url)}"${a.imp ? "" : ' target="_blank" rel="noopener"'}>${icono(a.dominio, n)}<span class="x-tx"><small>${pm ? bandera(pm) + " " : ""}<b>${esc(n)}</b> · <time datetime="${new Date(c).toISOString()}">${esc(fecha(c))}</time></small><strong>${esc(t)}</strong></span>${a.imp ? "" : SVG_IR}</a></li>`;
  }).join("")}</ul>`;
}

// De cada medio, la más nueva; si faltan, se completa con las que siguen. Así un solo medio no llena la lista
function variadas(xs, n) { const ya = new Set(), una = xs.filter((x) => !ya.has(x.dominio) && ya.add(x.dominio)).slice(0, n), van = new Set(una); for (const x of xs) { if (van.size >= n) break; van.add(x); } return xs.filter((x) => van.has(x)); }

// ── 1 · La misma historia en otros medios: una por medio, las más cercanas en el tiempo (de una semana antes a una después) ──
const CERCA = 7 * 864e5;
// Una historia grande junta notas de muchos ángulos: primero las que hablan de lo mismo que esta (comparten palabras con ella)
const COMUNES = new Set("para como sobre entre desde hasta tras contra ante segun esta este estos estas pero porque cuando donde tambien mas menos nuevo nueva nuevos nuevas anos dias millones miles dolares primer primera puede podria sera sido tiene tienen hace hacer dice sin con que los las del una por mil usd inteligencia artificial".split(" "));
const propias = (a) => new Set((sinAcentosTx(`${a.titulo || ""} ${a.resumen || ""}`).match(/[a-z0-9]{3,}/g) || []).filter((w) => !COMUNES.has(w)));
export async function otrosMedios(db, a) {
  const r = await filas(db.prepare(`SELECT ${COLUMNAS}, (SELECT nombre FROM asuntos WHERE id = n.asunto) AS historia FROM asunto_notas n JOIN articulos a ON a.id = n.art WHERE n.asunto = (SELECT asunto FROM asunto_notas WHERE art = ?) AND a.id <> ? AND a.dominio <> ? AND a.titulo IS NOT NULL AND a.publicado BETWEEN ? AND ?
    ORDER BY ABS(a.publicado - ?) LIMIT 200`).bind(a.id, a.id, a.dominio, a.publicado - CERCA, a.publicado + CERCA, a.publicado));
  const por = new Map(); for (const x of r) if (x.dominio && !NO_SON_MEDIOS.includes(x.dominio)) { const y = por.get(x.dominio); if (!y || (!y.imp && x.imp)) por.set(x.dominio, x); }
  const mias = propias(a), comun = new Map([...por.values()].map((x) => { let n = 0; for (const w of propias(x)) if (mias.has(w)) n++; return [x, n]; }));
  const todos = [...comun.keys()].filter((x) => por.size <= 6 || comun.get(x) > 1).sort((x, y) => comun.get(y) + y.imp - comun.get(x) - x.imp || Math.abs(x.publicado - a.publicado) - Math.abs(y.publicado - a.publicado));
  return { nombre: todos[0]?.historia || "", medios: todos.length, notas: todos.slice(0, 8).sort((x, y) => y.publicado - x.publicado) };
}
export const bloqueOtros = (o, id) => !o.notas.length ? "" : `<section class="s-bloque" aria-labelledby="x-otros"><h2 class="s-h2" id="x-otros">Esta historia en ${o.medios === 1 ? "otro medio" : "otros medios"}</h2><p class="s-cuenta">${esc(o.nombre)} · ${o.medios === 1 ? "1 medio más" : `${cifra(o.medios)} medios más`}${o.medios > o.notas.length ? `; aquí van ${o.notas.length}` : ""}</p>${caja("historia", id, o.notas.length, renglones(o.notas), { p: "h" })}</section>`;

// ── 2 · Unicornios y sus noticias ──
export const unicorniosDe = (db, art) => filas(db.prepare("SELECT u.id, u.empresa FROM unicornio_noticias n JOIN unicornios u ON u.id = n.uni AND u.estado = 'listo' WHERE n.art = ? ORDER BY u.usd DESC LIMIT 8").bind(art));
export const chipsUni = (us) => !us.length ? "" : `<nav class="s-chips s-finos" aria-label="Unicornios de esta noticia">${us.map((u) => `<a class="s-chip" href="/unicornios/${esc(u.id)}">${esc(u.empresa)} <small>su ficha y sus noticias</small></a>`).join("")}</nav>`;
export async function notasDeUni(db, id, n, antes = 0) {
  const [r, c] = await Promise.all([
    // En la ficha van pocas y de medios distintos; en su página de noticias, todas en orden
    filas(db.prepare(`SELECT ${COLUMNAS}, n.t AS nt FROM unicornio_noticias n JOIN articulos a ON a.id = n.art WHERE n.uni = ? AND a.titulo IS NOT NULL ${antes ? "AND n.t < ?" : ""} ORDER BY n.t DESC LIMIT ${n <= 10 ? 60 : n}`).bind(...(antes ? [id, antes] : [id]))),
    db.prepare("SELECT COUNT(*) AS n FROM unicornio_noticias WHERE uni = ?").bind(id).first().catch(() => null),
  ]);
  return { notas: n <= 10 ? variadas(r, n) : r, total: c?.n || r.length };
}

// ── 3 · Un tema en las tres secciones ──
// p: temas de Papers · s: sectores de Unicornios · pais: los unicornios de ese país · e: la ficha de esa empresa
export const X = {
  ia: { p: "ia", s: "IA" },
  tecnologia: { p: "computacion chips robotica computo-cuantico nanotecnologia", s: "Software empresarial|Chips y hardware|Ciberseguridad|Robótica y manufactura|Telecomunicaciones" },
  ciencia: { p: "biologia-celular materiales-cuanticos optica-fotonica catalisis sociedad genetica neurociencia evolucion fisica-cuantica particulas quimica materiales ecologia clima oceanos tierra matematicas" },
  espacio: { p: "espacio astronomia", s: "Espacio y defensa" },
  negocios: { s: "Fintech y pagos|Comercio y consumo|Logística|Inmobiliario y construcción" },
  bitcoin: { s: "Cripto y blockchain" },
  mexico: { pais: "México" },
  salud: { p: "salud-publica cancer farmacos corazon infecciones metabolismo salud-mental nutricion envejecimiento", s: "Salud y biotecnología" },
  energia: { p: "baterias solar hidrogeno nuclear", s: "Clima y energía" },
  educacion: { p: "educacion", s: "Educación" },
  cultura: { s: "Medios y entretenimiento" }, autos: { p: "baterias", s: "Movilidad y autos" },
  // Los temas finos
  openai: { e: "openai" }, chatgpt: { e: "openai" }, anthropic: { e: "anthropic" }, deepseek: { e: "deepseek" }, "xai-grok": { e: "xai" }, unitree: { e: "unitree-robotics" }, tiktok: { e: "bytedance" }, "x-twitter": { e: "twitter" },
  whatsapp: { e: "whatsapp" }, meta: { e: "facebook" }, xiaomi: { e: "xiaomi" }, spacex: { e: "spacex" }, starship: { e: "spacex" }, "blue-origin": { e: "blue-origin" }, "internet-satelital": { e: "spacex", s: "Telecomunicaciones" },
  "ia-china": { p: "ia" }, "modelos-abiertos": { p: "ia" }, "agentes-ia": { p: "ia", s: "IA" }, "ia-educacion": { p: "educacion", s: "Educación" }, "ia-salud": { p: "ia", s: "Salud y biotecnología" },
  "robots-humanoides": { p: "robotica", s: "Robótica y manufactura" }, robotica: { p: "robotica", s: "Robótica y manufactura" }, "fabricas-automatizadas": { p: "robotica", s: "Robótica y manufactura" }, drones: { p: "robotica", s: "Espacio y defensa" },
  chips: { p: "chips", s: "Chips y hardware" }, "computacion-cuantica": { p: "computo-cuantico" }, "centros-de-datos": { s: "Chips y hardware" }, "ciberseguridad-ataques": { s: "Ciberseguridad" }, "criptografia-privacidad": { s: "Ciberseguridad" },
  baterias: { p: "baterias", s: "Clima y energía" }, litio: { p: "baterias" }, "autos-autonomos": { s: "Movilidad y autos" }, "autos-electricos": { p: "baterias", s: "Movilidad y autos" }, "industria-automotriz": { s: "Movilidad y autos" },
  nasa: { p: "espacio" }, marte: { p: "espacio" }, artemis: { p: "espacio" }, satelites: { p: "espacio", s: "Espacio y defensa" }, "telescopio-james-webb": { p: "astronomia" }, exoplanetas: { p: "astronomia" }, "agujeros-negros": { p: "astronomia" }, "asteroides-cometas": { p: "astronomia" },
  "cambio-climatico": { p: "clima", s: "Clima y energía" }, "olas-de-calor": { p: "clima" }, huracanes: { p: "clima" }, "fenomeno-el-nino": { p: "clima" }, sismos: { p: "tierra" }, volcanes: { p: "tierra" }, oceanos: { p: "oceanos" }, biodiversidad: { p: "ecologia" },
  "dinosaurios-fosiles": { p: "evolucion" }, "evolucion-humana": { p: "evolucion" }, genetica: { p: "genetica terapia-genica", s: "Salud y biotecnología" }, fisica: { p: "fisica-cuantica particulas" }, matematicas: { p: "matematicas" }, "plasticos-contaminacion": { p: "contaminacion" }, agua: { p: "agua" },
  "energia-solar": { p: "solar", s: "Clima y energía" }, "energia-nuclear": { p: "nuclear" }, "fusion-nuclear": { p: "nuclear", s: "Clima y energía" }, "energia-eolica": { s: "Clima y energía" }, hidrogeno: { p: "hidrogeno" },
  cancer: { p: "cancer" }, "alzheimer-demencia": { p: "neurociencia envejecimiento" }, diabetes: { p: "metabolismo" }, "obesidad-ozempic": { p: "metabolismo" }, "salud-mental-ansiedad": { p: "salud-mental" }, sueno: { p: "neurociencia" }, vacunas: { p: "inmunologia" }, epidemias: { p: "infecciones salud-publica" },
  dengue: { p: "infecciones" }, sarampion: { p: "infecciones" }, corazon: { p: "corazon" }, nutricion: { p: "nutricion" }, longevidad: { p: "envejecimiento" }, "medicamentos-desabasto": { p: "farmacos" }, "agricultura-campo": { p: "agricultura", s: "Agro y alimentos" }, "educacion-sep": { p: "educacion" },
  fintech: { s: "Fintech y pagos" }, bancos: { s: "Fintech y pagos" }, "startups-mexico": { pais: "México" }, "walmart-retail": { s: "Comercio y consumo" }, "vivienda-infonavit": { s: "Inmobiliario y construcción" }, "cripto-regulacion": { s: "Cripto y blockchain" }, stablecoins: { s: "Cripto y blockchain" }, ethereum: { s: "Cripto y blockchain" },
  "series-streaming": { s: "Medios y entretenimiento" }, musica: { s: "Medios y entretenimiento" }, gastronomia: { s: "Agro y alimentos" },
  "china-politica": { pais: "China" }, "hong-kong": { pais: "Hong Kong" }, japon: { pais: "Japón" }, corea: { pais: "Corea del Sur" }, india: { pais: "India" }, "singapur-sudeste-asiatico": { pais: "Singapur" }, espana: { pais: "España" }, francia: { pais: "Francia" }, alemania: { pais: "Alemania" }, "reino-unido": { pais: "Reino Unido" },
  "brasil-lula": { pais: "Brasil" }, "argentina-milei": { pais: "Argentina" }, colombia: { pais: "Colombia" }, chile: { pais: "Chile" },
};
export const deP = (x) => (x?.p ? x.p.split(" ") : []), deS = (x) => (x?.s ? x.s.split("|") : []);
const minus = (s) => /^[A-ZÁÉÍÓÚ]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);   // «IA» se queda como está
export const nombreTemaDe = (k) => TEMAS_FINOS[k]?.[0] || TEMAS_NOMBRE[k] || "";
export const slugSector = (s) => llano(s);
// Al revés: los temas de Noticias que le tocan a un tema de Papers o a un sector (primero el que solo habla de eso)
const alReves = (sirve) => Object.entries(X).map(([k, x]) => [k, sirve(x)]).filter(([, n]) => n).sort((a, b) => a[1] - b[1]).map(([k]) => k);
export const temasDePaper = (t) => alReves((x) => deP(x).includes(t) ? deP(x).length : 0);
export const temasDeSector = (s) => alReves((x) => deS(x).includes(s) ? deS(x).length : 0);
export const papersDeSector = (s) => [...new Set(temasDeSector(s).filter((k) => deS(X[k]).length === 1).flatMap((k) => deP(X[k])))];
export const sectoresDePaper = (t) => [...new Set(temasDePaper(t).filter((k) => deP(X[k]).length === 1).flatMap((k) => deS(X[k])))];

async function papersDe(db, ts) {
  if (!ts.length) return { total: 0, ps: [], por: [] };
  const j = JSON.stringify(ts), tope = visibleHasta();
  const [ps, por, tot] = await Promise.all([
    filas(db.prepare(`SELECT p.* FROM papers p WHERE p.id IN (SELECT id FROM papers_tema WHERE tema IN (SELECT value FROM json_each(?)) AND dia <= ?) AND p.${LISTOS} AND p.dia <= ? ORDER BY p.imagen IS NOT NULL DESC, p.dia DESC, p.canal = 'top' DESC, p.puntos DESC LIMIT 4`).bind(j, tope, tope)),
    filas(db.prepare("SELECT tema, COUNT(*) AS n FROM papers_tema WHERE tema IN (SELECT value FROM json_each(?)) AND dia <= ? GROUP BY tema ORDER BY n DESC").bind(j, tope)),
    db.prepare("SELECT COUNT(DISTINCT id) AS n FROM papers_tema WHERE tema IN (SELECT value FROM json_each(?)) AND dia <= ?").bind(j, tope).first().catch(() => null),
  ]);
  return { total: tot?.n || 0, ps, por };
}
async function unisDe(db, { s = [], pais = "" }) {
  if (!s.length && !pais) return { total: 0, us: [], por: [] };
  const w = pais ? "(pais = ? OR pais LIKE ? OR pais LIKE ?)" : "sector IN (SELECT value FROM json_each(?))", v = pais ? [pais, pais + " y %", "% y " + pais] : [JSON.stringify(s)];
  const [us, por] = await Promise.all([
    filas(db.prepare(`SELECT ${COLS} FROM unicornios WHERE estado = 'listo' AND ${w} ORDER BY fecha DESC, usd DESC, id LIMIT 4`).bind(...v)),
    filas(db.prepare(`SELECT ${pais ? "'' AS sector" : "sector"}, COUNT(*) AS n FROM unicornios WHERE estado = 'listo' AND ${w} GROUP BY 1 ORDER BY n DESC`).bind(...v)),
  ]);
  return { total: por.reduce((n, x) => n + x.n, 0), us, por };
}
const chips = (xs) => xs.length > 1 ? `<nav class="s-chips">${xs.map(([u, t, n]) => `<a class="s-chip" href="${u}">${esc(t)} <small>${cifra(n)}</small></a>`).join("")}</nav>` : xs[0] ? `<a class="boton s-mas" href="${xs[0][0]}">Ver ${xs[0][2] === 1 ? "el que hay" : `los ${cifra(xs[0][2])}`}</a>` : "";
const tapa = (xs) => xs.length ? `<nav class="s-chips x-salto" aria-label="Este tema en las otras secciones"><span>También en</span>${xs.join("")}</nav>` : "";
const saltoA = (u, t, n) => `<a class="s-chip" href="${u}">${esc(t)}${n ? ` <small>${cifra(n)}</small>` : ""}</a>`;
const bloquePapers = (r, de) => !r.ps.length ? "" : `<section class="s-bloque x-bloque" aria-labelledby="x-papers"><h2 class="s-h2" id="x-papers">Papers de ${esc(minus(de))}</h2><ol class="p-filas">${r.ps.map(filaPaper).join("")}</ol>${chips(r.por.map((x) => ["/papers/temas/" + x.tema, TEMAS_PAPERS[x.tema], x.n]))}</section>`;
const bloqueUnis = (r, de, pais) => !r.us.length ? "" : `<section class="s-bloque x-bloque" aria-labelledby="x-unis"><h2 class="s-h2" id="x-unis">Unicornios de ${esc(pais || minus(de))}</h2><div class="p-lista u-rejilla" data-base="unicornios">${r.us.map((u) => cartaUni(u, true)).join("")}</div>${pais ? chips([["/unicornios/pais/" + llano(pais), pais, r.total]]) : chips(r.por.map((x) => ["/unicornios/sector/" + slugSector(x.sector), x.sector, x.n]))}</section><div class="aviso" id="p-aviso" role="status" hidden></div><script src="/papers-lector.js?v=11" defer></script>`;

// La página de un tema de Noticias
export async function cruceTema(env, k) {
  const x = X[k]; if (!x) return { arriba: "", abajo: "" };
  const db = env.DB, s = deS(x), de = nombreTemaDe(k), [p, u, e] = await Promise.all([papersDe(db, deP(x)), unisDe(db, { s, pais: x.pais }), x.e ? filas(db.prepare("SELECT id, empresa FROM unicornios WHERE id = ? AND estado = 'listo'").bind(x.e)) : []]);
  return {
    arriba: tapa([...e.map((y) => saltoA("/unicornios/" + y.id, `La ficha de ${y.empresa}`)), ...(p.ps.length ? [saltoA("#x-papers", "Papers", p.total)] : []), ...(u.us.length ? [saltoA("#x-unis", "Unicornios", u.total)] : []), ...(ligaPais(x.pais) ? [saltoA(ligaPais(x.pais), `Todo de ${x.pais}`)] : [])]),
    abajo: bloquePapers(p, deP(x).length === 1 ? TEMAS_PAPERS[deP(x)[0]] : de) + bloqueUnis(u, s.length === 1 ? s[0] : de, x.pais),
  };
}
// La página de un tema de Papers: sus noticias más nuevas y sus unicornios
export async function crucePaper(env, t) {
  const db = env.DB, ks = temasDePaper(t), k = ks[0], s = sectoresDePaper(t); if (!k && !s.length) return { arriba: "", abajo: "" };
  const [n, u] = await Promise.all([k ? notasDeTema(db, k) : [], unisDe(db, { s })]);
  return {
    arriba: tapa([...(n.length ? [saltoA("#x-notas", "Noticias")] : []), ...(u.us.length ? [saltoA("#x-unis", "Unicornios", u.total)] : [])]),
    abajo: (n.length ? `<section class="s-bloque x-bloque" aria-labelledby="x-notas"><h2 class="s-h2" id="x-notas">En las noticias</h2>${caja(TEMAS_FINOS[k] ? "fino_corto" : "tema_corto", k, n.length, renglones(n), { p: "n" })}<nav class="s-chips">${ks.slice(0, 5).map((y) => `<a class="s-chip" href="/temas/${y}">${esc(nombreTemaDe(y))}</a>`).join("")}</nav></section>` : "") + bloqueUnis(u, s.length === 1 ? s[0] : TEMAS_PAPERS[t]),
  };
}
const notasDeTema = async (db, k) => variadas(await (TEMAS_FINOS[k]
  ? filas(db.prepare(`SELECT ${COLUMNAS} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.importante IS NOT NULL AND a.calidad >= 6 ORDER BY a.publicado DESC LIMIT 60`).bind(consultaTema(k)))
  : filas(db.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.tema = ? AND a.importante IS NOT NULL AND a.calidad >= 6 ORDER BY a.publicado DESC LIMIT 60`).bind(k))), 5);
// Un paper: sus temas, en las noticias y en los unicornios
export const saltosPaper = (ts) => tapa([...[...new Set(ts.flatMap((t) => temasDePaper(t).slice(0, 1)))].slice(0, 3).map((k) => saltoA("/temas/" + k, `Noticias: ${nombreTemaDe(k)}`)), ...[...new Set(ts.flatMap(sectoresDePaper))].slice(0, 2).map((s) => saltoA("/unicornios/sector/" + slugSector(s), `Unicornios: ${s}`))]);
// La página de un sector de Unicornios: a dónde seguir
export const cruceSector = (s) => tapa([...temasDeSector(s).slice(0, 2).map((k) => saltoA("/temas/" + k, `Noticias: ${nombreTemaDe(k)}`)), ...papersDeSector(s).slice(0, 2).map((p) => saltoA("/papers/temas/" + p, `Papers: ${TEMAS_PAPERS[p]}`))]);
