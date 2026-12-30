// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Papers: los 100 papers más importantes del día, reinterpretados en español.
// Cada mañana se revisa lo que publican los 15 lugares que más ciencia de alta calidad producen (Nature Index 2026)
// y los principales centros de México. Todo lo que se revisa queda en el archivo, citado; el editor (DeepSeek) ordena
// los 100 con más repercusión y los reinterpreta: no es traducción, es la misma idea contada más claro, una rayita
// menos densa, con las ideas ancla en negritas. Cada uno lleva su portada hecha con IA (siempre el mismo estilo) y,
// si hace falta, hasta dos imágenes más que explican. Si la licencia lo permite (CC BY, CC BY-SA, CC0), además se
// publica el paper completo reescrito en español y sus figuras en alta calidad.
// Solo se lee lo que está abierto: no se brincan muros de pago ni controles anti-bots de las revistas.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON, editorSinSaldo } from "./ia.js";

// [id en OpenAlex, nombre, búsqueda en Crossref, cómo aparece en la afiliación de un autor, país]
// Los 15 del Nature Index 2026 (la Universidad de la Academia China de Ciencias va dentro de la Academia) y los de México.
export const LUGARES = [
  ["I19820366", "Academia China de Ciencias", "Chinese Academy of Sciences", /Chinese Academy of Sciences/i, "cn"],
  ["I76130692", "Universidad de Zhejiang", "Zhejiang University", /Zhejiang University(?!\s+of\b)/i, "cn"],
  ["I136199984", "Harvard", "Harvard University", /Harvard/i, "us"],
  ["I99065089", "Tsinghua", "Tsinghua University", /Tsinghua University/i, "cn"],
  ["I183067930", "Shanghai Jiao Tong", "Shanghai Jiao Tong University", /Shanghai Jiao ?Tong University/i, "cn"],
  ["I126520041", "U. de Ciencia y Tecnología de China", "University of Science and Technology of China", /University of Science and Technology of China/i, "cn"],
  ["I20231570", "Universidad de Pekín", "Peking University", /Peking University/i, "cn"],
  ["I881766915", "Universidad de Nanjing", "Nanjing University", /Nanjing University(?!\s+of\b)/i, "cn"],
  ["I24185976", "Universidad de Sichuan", "Sichuan University", /Sichuan University(?!\s+of\b)/i, "cn"],
  ["I24943067", "Fudan", "Fudan University", /Fudan University/i, "cn"],
  ["I157773358", "Sun Yat-sen", "Sun Yat-sen University", /Sun Yat-?sen University/i, "cn"],
  ["I149899117", "Sociedad Max Planck", "Max Planck Institute", /Max[- ]Planck/i, "de"],
  ["I97018004", "Stanford", "Stanford University", /Stanford University|Stanford School of Medicine|SLAC National/i, "us"],
  ["I87445476", "Xi'an Jiaotong", "Xi'an Jiaotong University", /Xi.?an Jiao ?tong University/i, "cn"],
  ["I1294671590", "CNRS", "CNRS Centre National de la Recherche Scientifique", /\bCNRS\b|Centre National de la Recherche Scientifique/i, "fr"],
  // México: [, nombre corto, búsqueda, patrón, "mx", nombre completo, ciudad]
  ["", "UNAM", "Universidad Nacional Autonoma de Mexico UNAM", /Universidad Nacional Aut[oó]noma de M[eé]xico|National Autonomous University of Mexico|\bUNAM\b/i, "mx", "Universidad Nacional Autónoma de México", "Ciudad de México"],
  ["", "IPN", "Instituto Politecnico Nacional Mexico", /Instituto Polit[eé]cnico Nacional|National Polytechnic Institute[^,]*,[^,]*(Mexico|M[eé]xico)/i, "mx", "Instituto Politécnico Nacional", "Ciudad de México"],
  ["", "Cinvestav", "Cinvestav Centro de Investigacion y de Estudios Avanzados", /Cinvestav|Centro de Investigaci[oó]n y de Estudios Avanzados/i, "mx", "Centro de Investigación y de Estudios Avanzados del IPN", "Ciudad de México"],
  ["", "Tec de Monterrey", "Tecnologico de Monterrey", /Tecnol[oó]gico de Monterrey|Monterrey Institute of Technology|Instituto Tecnol[oó]gico y de Estudios Superiores de Monterrey|\bITESM\b/i, "mx", "Tecnológico de Monterrey", "Monterrey, Nuevo León"],
  ["", "UAM", "Universidad Autonoma Metropolitana Mexico", /Universidad Aut[oó]noma Metropolitana|Autonomous Metropolitan University/i, "mx", "Universidad Autónoma Metropolitana", "Ciudad de México"],
  ["", "Universidad de Guadalajara", "Universidad de Guadalajara", /Universidad de Guadalajara|University of Guadalajara/i, "mx", "Universidad de Guadalajara", "Guadalajara, Jalisco"],
  ["", "UANL", "Universidad Autonoma de Nuevo Leon", /Universidad Aut[oó]noma de Nuevo Le[oó]n|Autonomous University of Nuevo Le[oó]n/i, "mx", "Universidad Autónoma de Nuevo León", "San Nicolás de los Garza, Nuevo León"],
  ["", "BUAP", "Benemerita Universidad Autonoma de Puebla", /Benem[eé]rita Universidad Aut[oó]noma de Puebla/i, "mx", "Benemérita Universidad Autónoma de Puebla", "Puebla, Puebla"],
  ["", "Universidad de Guanajuato", "Universidad de Guanajuato", /Universidad de Guanajuato|University of Guanajuato/i, "mx", "Universidad de Guanajuato", "Guanajuato, Guanajuato"],
  ["", "INAOE", "Instituto Nacional de Astrofisica Optica y Electronica", /Instituto Nacional de Astrof[ií]sica|\bINAOE\b/i, "mx", "Instituto Nacional de Astrofísica, Óptica y Electrónica", "Tonantzintla, Puebla"],
  ["", "CICESE", "CICESE Ensenada", /\bCICESE\b|Centro de Investigaci[oó]n Cient[ií]fica y de Educaci[oó]n Superior de Ensenada/i, "mx", "Centro de Investigación Científica y de Educación Superior de Ensenada", "Ensenada, Baja California"],
  ["", "Instituto Nacional de Ciencias Médicas y Nutrición", "Instituto Nacional de Ciencias Medicas y Nutricion Salvador Zubiran", /Instituto Nacional de Ciencias M[eé]dicas y Nutrici[oó]n/i, "mx", "Instituto Nacional de Ciencias Médicas y Nutrición Salvador Zubirán", "Ciudad de México"],
  ["", "Instituto Nacional de Salud Pública", "Instituto Nacional de Salud Publica Mexico", /Instituto Nacional de Salud P[uú]blica/i, "mx", "Instituto Nacional de Salud Pública", "Cuernavaca, Morelos"],
  ["", "UASLP", "Universidad Autonoma de San Luis Potosi", /Universidad Aut[oó]noma de San Luis Potos[ií]|Autonomous University of San Luis Potos[ií]|\bUASLP\b/i, "mx", "Universidad Autónoma de San Luis Potosí", "San Luis Potosí, San Luis Potosí"],
  ["", "UAdeC", "Universidad Autonoma de Coahuila", /Universidad Aut[oó]noma de Coahuila|Autonomous University of Coahuila/i, "mx", "Universidad Autónoma de Coahuila", "Saltillo y Torreón, Coahuila"],
  ["", "Antonio Narro", "Universidad Autonoma Agraria Antonio Narro", /Universidad Aut[oó]noma Agraria Antonio Narro|Antonio Narro Agrarian/i, "mx", "Universidad Autónoma Agraria Antonio Narro", "Saltillo y Torreón, Coahuila"],
  ["", "UJED", "Universidad Juarez del Estado de Durango", /Universidad Ju[aá]rez del Estado de Durango|Ju[aá]rez University of the State of Durango|\bUJED\b/i, "mx", "Universidad Juárez del Estado de Durango", "Durango y Gómez Palacio, Durango"],
  ["", "UAEMéx", "Universidad Autonoma del Estado de Mexico", /Universidad Aut[oó]noma del Estado de M[eé]xico|Autonomous University of the State of Mexico|\bUAEM[eé]x\b/i, "mx", "Universidad Autónoma del Estado de México", "Toluca, Estado de México"],
  ["", "UAEM Morelos", "Universidad Autonoma del Estado de Morelos", /Universidad Aut[oó]noma del Estado de Morelos|Autonomous University of the State of Morelos/i, "mx", "Universidad Autónoma del Estado de Morelos", "Cuernavaca, Morelos"],
  ["", "Universidad Veracruzana", "Universidad Veracruzana", /Universidad Veracruzana|Veracruzana University/i, "mx", "Universidad Veracruzana", "Xalapa, Veracruz"],
  ["", "Universidad Michoacana", "Universidad Michoacana de San Nicolas de Hidalgo", /Universidad Michoacana de San Nicol[aá]s de Hidalgo|Michoacan University of Saint Nicholas|\bUMSNH\b/i, "mx", "Universidad Michoacana de San Nicolás de Hidalgo", "Morelia, Michoacán"],
  ["", "UAQ", "Universidad Autonoma de Queretaro", /Universidad Aut[oó]noma de Quer[eé]taro|Autonomous University of Quer[eé]taro/i, "mx", "Universidad Autónoma de Querétaro", "Querétaro, Querétaro"],
  ["", "UADY", "Universidad Autonoma de Yucatan", /Universidad Aut[oó]noma de Yucat[aá]n|Autonomous University of Yucat[aá]n|\bUADY\b/i, "mx", "Universidad Autónoma de Yucatán", "Mérida, Yucatán"],
  ["", "Ibero", "Universidad Iberoamericana", /Universidad Iberoamericana|Iberoamerican University/i, "mx", "Universidad Iberoamericana", "Ciudad de México"],
  ["", "ITAM", "Instituto Tecnologico Autonomo de Mexico ITAM", /Instituto Tecnol[oó]gico Aut[oó]nomo de M[eé]xico|\bITAM\b/i, "mx", "Instituto Tecnológico Autónomo de México", "Ciudad de México"],
  ["", "CIMAT", "Centro de Investigacion en Matematicas CIMAT", /Centro de Investigaci[oó]n en Matem[aá]ticas|\bCIMAT\b/i, "mx", "Centro de Investigación en Matemáticas", "Guanajuato, Guanajuato"],
];
const slug = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Tocayos de fuera (la UNaM de Misiones, la UNAM de Moquegua, el INSPI de Ecuador, la Ibero de República Dominicana): no son de México
const TOCAYO = (f) => /UNaM\b/.test(f) || /Universidad Nacional de (Misiones|Moquegua)|Posadas|University of Namibia|Salud P[uú]blica e Investigaci[oó]n|Rep[uú]blica Dominicana|Dominican Republic/i.test(f);
const lugaresEn = (afi) => LUGARES.filter((l) => afi.some((f) => l[3].test(f) && !(l[4] === "mx" && TOCAYO(f)))).map((l) => l[1]);
export const LUGAR = new Map(LUGARES.map((l) => [slug(l[1]), { nombre: l[1], pais: l[4], completo: l[5] || l[1], ciudad: l[6] || "" }]));

// RLR · Su sitio oficial y su ficha en Wikidata (para la liga «Ir a su sitio» y el sameAs del SEO). Los logotipos viven en R2: papers/logo/<slug>.webp
export const FICHA_LUGAR = {
  "academia-china-de-ciencias": ["https://www.cas.cn", "Q530471"],
  "universidad-de-zhejiang": ["https://www.zju.edu.cn", "Q197543"],
  "harvard": ["https://www.harvard.edu", "Q13371"],
  "tsinghua": ["https://www.tsinghua.edu.cn", "Q16955"],
  "shanghai-jiao-tong": ["https://www.sjtu.edu.cn", "Q525169"],
  "u-de-ciencia-y-tecnologia-de-china": ["https://ustc.edu.cn", "Q1074103"],
  "universidad-de-pekin": ["https://www.pku.edu.cn", "Q16952"],
  "universidad-de-nanjing": ["https://www.nju.edu.cn", "Q683580"],
  "universidad-de-sichuan": ["https://scu.edu.cn", "Q2281517"],
  "fudan": ["https://fudan.edu.cn", "Q495015"],
  "sun-yat-sen": ["https://www.sysu.edu.cn", "Q178972"],
  "sociedad-max-planck": ["https://www.mpg.de", "Q158085"],
  "stanford": ["https://www.stanford.edu", "Q41506"],
  "xi-an-jiaotong": ["https://www.xjtu.edu.cn", "Q981237"],
  "cnrs": ["https://www.cnrs.fr", "Q280413"],
  "unam": ["https://www.unam.mx", "Q222738"],
  "ipn": ["https://www.ipn.mx", "Q1539696"],
  "cinvestav": ["https://www.cinvestav.mx", "Q5011793"],
  "tec-de-monterrey": ["https://tec.mx", "Q1343885"],
  "uam": ["https://www.uam.mx", "Q972553"],
  "universidad-de-guadalajara": ["https://www.udg.mx", "Q164028"],
  "uanl": ["https://www.uanl.mx", "Q29716"],
  "buap": ["https://www.buap.mx", "Q495032"],
  "universidad-de-guanajuato": ["https://www.ugto.mx", "Q641889"],
  "inaoe": ["https://www.inaoep.mx", "Q1639564"],
  "cicese": ["https://www.cicese.edu.mx", "Q495631"],
  "instituto-nacional-de-ciencias-medicas-y-nutricion": ["https://www.incmnsz.mx", ""],
  "instituto-nacional-de-salud-publica": ["https://www.insp.mx", "Q30280635"],
  "uaslp": ["https://www.uaslp.mx", "Q7894242"],
  "uadec": ["https://www.uadec.mx", "Q4826832"],
  "antonio-narro": ["https://www.uaaan.edu.mx", "Q7894235"],
  "ujed": ["https://www.ujed.mx", "Q3551421"],
  "uaemex": ["https://www.uaemex.mx", "Q18360632"],
  "uaem-morelos": ["https://www.uaem.mx", "Q6156367"],
  "universidad-veracruzana": ["https://www.uv.mx", "Q1808814"],
  "universidad-michoacana": ["https://www.umich.mx", "Q1631821"],
  "uaq": ["https://www.uaq.mx", "Q2879544"],
  "uady": ["https://www.uady.mx", "Q2684607"],
  "ibero": ["https://ibero.mx", "Q689462"],
  "itam": ["https://www.itam.mx", "Q1665236"],
  "cimat": ["https://www.cimat.mx", "Q5062929"]
};
export const lugarSlug = (nombre) => slug(nombre);
const DE_MEXICO = new Set(LUGARES.filter((l) => l[4] === "mx").map((l) => l[1]));
const NOMBRE = new Map(LUGARES.filter((l) => l[0]).map(([k, v]) => ["https://openalex.org/" + k, v]));
export const AREAS = ["Física", "Química", "Biología", "Medicina y salud", "Ciencias de la Tierra y clima", "Ingeniería y materiales", "Energía", "Computación e IA", "Matemáticas", "Astronomía y espacio", "Ciencias sociales"];
// Las etiquetas de los papers (una lista fija para que cada una tenga su página y se vaya llenando)
export const TEMAS_PAPERS = {
  "fisica-cuantica": "Física cuántica", "particulas": "Partículas y altas energías", "materiales-cuanticos": "Materiales cuánticos y superconductores",
  "optica-fotonica": "Óptica y fotónica", "astronomia": "Astronomía y cosmología", "espacio": "Exploración espacial", "clima": "Clima y atmósfera",
  "oceanos": "Océanos", "tierra": "Tierra, sismos y volcanes", "ecologia": "Ecología y biodiversidad", "evolucion": "Evolución y paleontología",
  "genetica": "Genética y genómica", "biologia-celular": "Biología celular y molecular", "neurociencia": "Cerebro y neurociencia",
  "inmunologia": "Sistema inmune y vacunas", "infecciones": "Infecciones y microbios", "cancer": "Cáncer", "corazon": "Corazón y circulación",
  "metabolismo": "Metabolismo, diabetes y obesidad", "salud-mental": "Salud mental", "salud-publica": "Salud pública", "farmacos": "Fármacos y terapias",
  "terapia-genica": "Terapia génica y CRISPR", "envejecimiento": "Envejecimiento", "nutricion": "Alimentación y nutrición", "agricultura": "Agricultura y plantas",
  "quimica": "Química y síntesis", "catalisis": "Catálisis", "materiales": "Materiales nuevos", "nanotecnologia": "Nanotecnología",
  "baterias": "Baterías y almacenamiento", "solar": "Energía solar", "hidrogeno": "Hidrógeno y combustibles", "nuclear": "Energía nuclear y fusión",
  "ia": "Inteligencia artificial", "computacion": "Computación y algoritmos", "computo-cuantico": "Cómputo cuántico", "robotica": "Robótica",
  "chips": "Chips y electrónica", "matematicas": "Matemáticas", "agua": "Agua", "contaminacion": "Contaminación", "educacion": "Educación y aprendizaje",
  "sociedad": "Sociedad y economía",
};
export const POR_DIA = 100;
const MEXICO_MIN = 5;              // al top 100 entran hasta 5 de México garantizados (los mejores); más, solo si se lo ganan por puntos
const RELLENO_MX = 100, DESDE_RELLENO = "2026-01-01";   // de cada centro de México: sus últimos 100 papers del año, reinterpretados
export const HORA_EDICION = 6;     // se publica a las 6 de la mañana (México); se prepara desde las 4
const HORA_PREPARA = 4;
export const AUDIO_PAPERS = false; // el audio está hecho pero apagado (para no gastar por lo pronto)
// Todas con el modelo chico (≈ US$0.001 por imagen de 1024×640): se ve igual que el grande en este estilo y cuesta ~13 veces menos
const PORTADA = "@cf/black-forest-labs/flux-2-klein-4b", DIBUJO = PORTADA;
// Siempre el mismo estilo: que se vea de la casa y que explique lo más posible con la imagen
const ESTILO = "Editorial scientific explainer illustration in one consistent house style: clean flat-shaded 3D shapes, soft studio light, subtle paper grain, palette of deep navy blue, warm amber orange, soft teal and off-white, generous negative space, one clear focal idea that explains the science at a glance, cutaway or diagram-like composition when it helps understanding. Absolutely no text, no letters, no numbers, no labels, no logos, no watermark.";
const AGENTE = "NoticiasCapitalTorreon/1.0 (+https://noticias.capitaltorreon.com/papers)";
export const traducible = (lic) => /^(cc-by|cc-by-sa|cc0|public-domain)$/.test(String(lic || ""));
export const diaMx = (t = Date.now()) => new Date(t - 6 * 3600e3).toISOString().slice(0, 10);
export const horaMx = (t = Date.now()) => new Date(t - 6 * 3600e3).getUTCHours();
const sumaDias = (dia, n) => new Date(Date.parse(dia + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const recorta = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const sinEtiquetas = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
export const llaveTexto = (id) => "papers/txt/" + id + ".md";
export const llaveImagen = (id) => "papers/img/" + id;          // portada: papers/img/<id>; las que explican: papers/img/<id>-1, -2
export const llaveFigura = (id, k) => "papers/fig/" + id + "-" + k;
export const llaveVoz = (id) => "papers/voz/" + id + ".mp3";
export const NO_ES = /\b(correction|corrigendum|erratum|retraction|retracted|expression of concern|reply to|response to|editorial|in memoriam|obituary|author correction|publisher correction)\b/i;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

export async function pedir(u, ms = 30000, tipo = "json") {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(u, { headers: { "user-agent": AGENTE, accept: tipo === "json" ? "application/json" : "*/*" }, signal: AbortSignal.timeout(ms) });
      if (r.ok) return tipo === "json" ? await r.json() : await r.text();
      console.warn("papers:", new URL(u).hostname, r.status, (await r.text().catch(() => "")).slice(0, 120));
      if (r.status !== 429 && r.status < 500) return null;
    } catch (e) { console.warn("papers:", new URL(u).hostname, e?.name || e); }
    await espera(2500);
  }
  return null;
}

// ── 1 · Los candidatos ──────────────────────────────────────────────────────
// Cada candidato sale igual venga de donde venga:
// { clave, doi, titulo, revista, fecha, area, autores, n_autores, lugares, otros, resumen, licencia, landing, pdf }
// · OpenAlex (solo con llave: sin llave, todos los servidores de Cloudflare comparten una cuota que se acaba)
async function desdeOpenAlex(env, dia) {
  let llave = "";
  try { llave = typeof env.OPENALEX_KEY === "string" ? env.OPENALEX_KEY : env.OPENALEX_KEY?.get ? await env.OPENALEX_KEY.get() : ""; } catch {}
  if (!llave) return null;
  const filtro = `authorships.institutions.lineage:${LUGARES.filter((x) => x[0]).map((x) => x[0]).join("|")},from_publication_date:${sumaDias(dia, -3)},to_publication_date:${dia},primary_location.source.is_core:true,type:article`;
  const sel = "id,doi,title,publication_date,primary_location,best_oa_location,locations,authorships,abstract_inverted_index,primary_topic";
  const out = []; let cursor = "*";
  for (let i = 0; i < 12 && cursor; i++) {
    const j = await pedir(`https://api.openalex.org/works?filter=${filtro}&per_page=200&cursor=${encodeURIComponent(cursor)}&select=${sel}&api_key=${encodeURIComponent(llave)}`);
    if (!j) break;
    for (const w of j.results || []) {
      if (!w.title) continue;
      const lugares = new Set(), otras = new Set();
      for (const a of w.authorships || []) for (const ins of a.institutions || []) { const mio = (ins.lineage || [ins.id]).find((x) => NOMBRE.has(x)); if (mio) lugares.add(NOMBRE.get(mio)); else if (ins.id) otras.add(ins.id); }
      const pal = []; for (const [p, ps] of Object.entries(w.abstract_inverted_index || {})) for (const k of ps) pal[k] = p;
      const libre = (w.locations || []).find((l) => traducible(l.license) && (l.pdf_url || l.landing_page_url)) || w.best_oa_location || null;
      out.push({ clave: w.id.split("/").pop(), doi: (w.doi || "").replace(/^https?:\/\/doi\.org\//, "").toLowerCase(), titulo: sinEtiquetas(w.title), revista: w.primary_location?.source?.display_name || "",
        fecha: w.publication_date || "", area: w.primary_topic?.field?.display_name || "", autores: (w.authorships || []).slice(0, 12).map((a) => a.author?.display_name).filter(Boolean),
        n_autores: (w.authorships || []).length, lugares: [...lugares], otros: otras.size, resumen: pal.filter(Boolean).join(" "),
        licencia: libre?.license || w.primary_location?.license || "", landing: w.primary_location?.landing_page_url || w.doi || "", pdf: libre?.pdf_url || w.best_oa_location?.pdf_url || "" });
    }
    cursor = j.meta?.next_cursor;
  }
  return out.length >= 50 ? out : null;
}
// · Crossref (gratis y sin llave): por cada lugar se buscan sus papers recientes y se confirma, autor por autor, que de verdad lo firma
const licenciaDe = (ls) => {
  for (const l of ls || []) {
    const u = String(l.URL || "").toLowerCase();
    if (/publicdomain\/zero/.test(u)) return "cc0";
    const m = u.match(/creativecommons\.org\/licenses\/(by(?:-nc)?(?:-sa|-nd)?)\//); if (m) return "cc-" + m[1];
  }
  return "";
};
export const SEL_CR = "DOI,title,container-title,author,abstract,license,link,published,type";
export function deCrossref(x) {
  const titulo = sinEtiquetas((x.title || [])[0]); if (!titulo || !x.DOI) return null;
  const afi = (x.author || []).flatMap((a) => (a.affiliation || []).map((f) => f.name || ""));
  const lugares = lugaresEn(afi);
  if (!lugares.length) return null;
  const p = x.published?.["date-parts"]?.[0] || [];
  const lic = licenciaDe(x.license);
  const pdf = lic ? ((x.link || []).find((l) => /pdf/.test(l["content-type"] || "") && l["intended-application"] !== "text-mining")?.URL || "") : "";
  const instituciones = new Set(afi.filter((f) => !LUGARES.some((l) => l[3].test(f))).map((f) => f.split(",").slice(-3).join(",").trim().toLowerCase()));
  const doi = x.DOI.toLowerCase();
  return { clave: "doi:" + doi, doi, titulo, revista: sinEtiquetas((x["container-title"] || [])[0]), fecha: p.length ? p.map((n) => String(n).padStart(2, "0")).join("-") : "",
    area: "", autores: (x.author || []).slice(0, 12).map((a) => [a.given, a.family].filter(Boolean).join(" ") || a.name).filter(Boolean), n_autores: (x.author || []).length,
    lugares, otros: Math.min(instituciones.size, 99), resumen: sinEtiquetas(x.abstract).replace(/^Abstract\s*/i, ""), licencia: lic, landing: "https://doi.org/" + x.DOI, pdf };
}
export const esMx = (c) => c.lugares.some((l) => DE_MEXICO.has(l));
// Muchas revistas no le dan el resumen a Crossref; Europe PMC sí lo tiene para buena parte (medicina y biología)
export async function completarResumenes(cs, tope = 80, aLaVez = 6) {
  const faltan = cs.filter((c) => c.resumen.length < 200 && c.doi).slice(0, tope);
  for (let k = 0; k < faltan.length; k += aLaVez) await Promise.all(faltan.slice(k, k + aLaVez).map(async (c) => {
    const j = await pedir(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent('DOI:"' + c.doi + '"')}&format=json&resultType=core&pageSize=1`, 15000);
    const r = sinEtiquetas(j?.resultList?.result?.[0]?.abstractText || ""); if (r.length >= 200) c.resumen = r;
  }));
}
export async function desdeCrossref(env, dia) {
  const porDoi = new Map();
  for (const [, , busca] of LUGARES) {
    const j = await pedir(`https://api.crossref.org/works?query.affiliation=${encodeURIComponent(busca)}&filter=from-pub-date:${sumaDias(dia, -3)},until-pub-date:${dia},type:journal-article&rows=300&select=${SEL_CR}`, 40000);
    for (const x of j?.message?.items || []) { const c = deCrossref(x); if (c && !porDoi.has(c.doi)) porDoi.set(c.doi, c); }
  }
  const todos = [...porDoi.values()];
  await completarResumenes(todos.filter(esMx));
  // Las revistas de relleno no compiten: sin resumen casi nunca es un paper de investigación
  return todos.filter((c) => c.resumen.length > 200);
}

// ── 2 · El archivo: todo lo que se revisó queda guardado y citado ───────────
async function archivar(env, dia, cand) {
  const ahora = Date.now(), sts = [];
  for (const c of cand) {
    sts.push(env.DB.prepare(`INSERT OR IGNORE INTO papers_archivo (clave, doi, titulo, revista, fecha, dia, lugares, autores, n_autores, licencia, landing, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(c.clave, c.doi || null, recorta(c.titulo, 400), c.revista || null, c.fecha || null, dia, JSON.stringify(c.lugares), JSON.stringify(c.autores.slice(0, 6)), c.n_autores, c.licencia || null, c.landing || null, ahora));
    for (const l of c.lugares) sts.push(env.DB.prepare("INSERT OR IGNORE INTO papers_lugar (lugar, clave, dia) VALUES (?, ?, ?)").bind(slug(l), c.clave, dia));
  }
  for (let i = 0; i < sts.length; i += 80) await env.DB.batch(sts.slice(i, i + 80));
}

// ── 3 · Escoger los 100 del día, en orden de importancia ────────────────────
const SIS1 = "Eres el editor científico de un periódico. Te paso papers recién publicados (número|revista|título). Escoge los que pueden tener MÁS repercusión: descubrimientos, avances que cambian un campo, primeras veces, récords, resultados con aplicaciones grandes en salud, energía, computación, materiales, clima o el entendimiento del universo. Pesa la revista (Nature, Science, Cell, Lancet, NEJM, JAMA y sus familias, PRL, JACS, PNAS, etc.). Deja fuera revisiones, encuestas, comentarios, métodos menores y estudios incrementales. Contesta JSON {\"ids\":[números]}.";
export const SIS2 = `Eres el editor científico de un periódico en español. Califica CADA paper de 0 a 100 por su repercusión probable (qué tanto cambia su campo o la vida de la gente), con esta escala: 90-100 cambia un campo o es histórico; 75-89 avance importante en una revista de primer nivel; 60-74 resultado sólido y relevante; 40-59 útil pero acotado; menos de 40 incremental. No regales puntos: la escala es la misma para todas las tandas.
Para cada uno da: "i" (su número), "puntos", "titulo" (en español claro, fiel, sin exagerar; máximo 120 caracteres), "area" (una de: ${AREAS.join(", ")}) y "porque" (una o dos frases concretas, con el dato clave, de por qué importa; sin adjetivos inflados).
Contesta JSON {"papers":[{"i":0,"puntos":0,"titulo":"…","area":"…","porque":"…"}]} con TODOS los papers que te paso.`;

async function elegir(env, dia) {
  const ya = new Set((await env.DB.prepare("SELECT openalex, doi FROM papers WHERE dia >= ? AND canal = 'top'").bind(sumaDias(dia, -30)).all()).results.flatMap((x) => [x.openalex, x.doi && x.doi.toLowerCase()]));
  const todos = (await desdeOpenAlex(env, dia)) || (await desdeCrossref(env, dia));
  const cand = todos.filter((c) => !NO_ES.test(c.titulo) && !ya.has(c.clave) && !(c.doi && ya.has(c.doi.toLowerCase())));
  await archivar(env, dia, todos.filter((c) => !NO_ES.test(c.titulo))).catch((e) => console.warn("papers: archivo", e?.message || e));
  if (cand.length < 30) { console.warn("papers: pocos candidatos", cand.length); return false; }
  // Primera vuelta: por revista y título, el editor deja ~300 (los de México pasan directo a la segunda)
  const pasan = new Set(cand.map((c, i) => (esMx(c) ? i : -1)).filter((i) => i >= 0).slice(0, 60));
  const tandas = [];
  for (let k = 0; k < cand.length; k += 400) tandas.push(k);
  await Promise.all(tandas.map(async (k) => {
    const tanda = cand.slice(k, k + 400);
    const r = await pedirJSON(env, SIS1, `Escoge hasta ${Math.ceil(300 * tanda.length / cand.length) + 10}:\n` + tanda.map((c, i) => `${k + i}|${recorta(c.revista, 60)}|${recorta(c.titulo, 200)}`).join("\n"), { tokens: 1500, ms: 150000 });
    for (const n of r?.ids || []) if (Number.isInteger(n) && cand[n]) pasan.add(n);
  }));
  if (pasan.size < 30) { console.warn("papers: el editor dejó", pasan.size); return false; }
  // Segunda vuelta: con su resumen y quién lo firma, cada uno con su calificación (en tandas de 40, a la vez)
  const lista = [...pasan], calif = new Map();
  const grupos = []; for (let k = 0; k < lista.length; k += 40) grupos.push(lista.slice(k, k + 40));
  await Promise.all(grupos.map(async (g) => {
    const txt = g.map((n, i) => { const c = cand[n]; return `#${i} · ${c.revista} · firman: ${c.lugares.join(", ")}\nTÍTULO: ${recorta(c.titulo, 240)}\nRESUMEN: ${recorta(c.resumen, 1100)}`; }).join("\n\n");
    const r = await pedirJSON(env, SIS2, txt, { tokens: 7000, ms: 180000 });
    for (const x of r?.papers || []) if (Number.isInteger(x.i) && g[x.i] !== undefined && Number.isFinite(Number(x.puntos))) calif.set(g[x.i], { ...x, puntos: Math.max(0, Math.min(100, Math.round(Number(x.puntos)))) });
  }));
  if (calif.size < 20) { console.warn("papers: calificados", calif.size); return false; }
  const orden = [...calif.entries()].sort((a, b) => b[1].puntos - a[1].puntos);
  let top = orden.slice(0, POR_DIA);
  // México: si hay papers que valgan la pena, entran al menos MEXICO_MIN (en su lugar por puntos)
  const mx = orden.filter(([n, x]) => esMx(cand[n]) && x.puntos >= 35).slice(0, MEXICO_MIN);
  for (const m of mx) if (!top.some(([n]) => n === m[0])) { const quita = top.map(([n], i) => [n, i]).reverse().find(([n]) => !esMx(cand[n])); if (quita) top.splice(quita[1], 1, m); }
  top.sort((a, b) => b[1].puntos - a[1].puntos);
  const ahora = Date.now(), sts = [];
  top.forEach(([n, f], i) => { sts.push(...guardarPaper(env, cand[n], { dia, orden: i + 1, puntos: f.puntos, canal: "top", titulo: f.titulo, area: f.area, porque: f.porque }, ahora)); });
  // Los demás de México van a su propio canal: se reinterpretan y salen en la página de su universidad, no en el top
  const enTop = new Set(top.map(([n]) => n));
  cand.forEach((c, n) => { if (esMx(c) && !enTop.has(n)) { const f = calif.get(n) || {}; sts.push(...guardarPaper(env, c, { dia, orden: 0, puntos: f.puntos || 0, canal: "mx", titulo: f.titulo, area: f.area, porque: f.porque }, ahora)); } });
  for (const [n, f] of calif) sts.push(env.DB.prepare("UPDATE papers_archivo SET puntos = ? WHERE clave = ?").bind(f.puntos, cand[n].clave));
  for (let i = 0; i < sts.length; i += 80) await env.DB.batch(sts.slice(i, i + 80));
  await env.DB.prepare("INSERT OR REPLACE INTO papers_dias (dia, revisados, elegidos, estado, creado) VALUES (?, ?, ?, 'listo', ?)").bind(dia, todos.length, top.length, ahora).run();
  return true;
}

// Si el día junta menos de POR_DIA (fines de semana, sobre todo), se completa con los mejores de la última semana que ya se
// calificaron y nunca salieron en un día: con texto e imagen listos y RESERVA_MIN puntos o más. Si no alcanzan, el día se queda como está
const RESERVA_DIAS = 7, RESERVA_MIN = 50;
const vocablos = (t) => new Set(String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 3));
const mismoPaper = (a, b) => { let k = 0; for (const x of a) if (b.has(x)) k++; return k >= 3 && k / (a.size + b.size - k) >= 0.45; };
export async function completarDia(env, dia) {
  const db = env.DB, desde = sumaDias(dia, -RESERVA_DIAS);
  const ya = (await db.prepare("SELECT dia, titulo, titulo_orig FROM papers WHERE canal = 'top' AND dia >= ?").bind(desde).all()).results;
  const falta = POR_DIA - ya.filter((x) => x.dia === dia).length;
  if (falta <= 0) return 0;
  const reserva = (await db.prepare(`SELECT id, titulo, titulo_orig, fecha, puntos FROM papers WHERE canal IN ('mundo', 'mx') AND estado = 'listo' AND imagen IS NOT NULL AND porque IS NOT NULL
    AND puntos >= ? AND fecha >= ? AND fecha <= ? ORDER BY puntos DESC, fecha DESC, id LIMIT 300`).bind(RESERVA_MIN, desde, dia).all()).results;
  // El mismo estudio a veces sale dos veces (otra versión u otra revista): entra uno solo
  const vistos = ya.map((x) => [vocablos(x.titulo), vocablos(x.titulo_orig)]), van = [];
  for (const p of reserva) {
    if (van.length >= falta) break;
    const v = [vocablos(p.titulo), vocablos(p.titulo_orig)];
    if (NO_ES.test(p.titulo_orig || "") || vistos.some((x) => mismoPaper(x[0], v[0]) || mismoPaper(x[1], v[1]))) continue;
    vistos.push(v); van.push(p);
  }
  if (!van.length) return 0;
  await db.batch([
    ...van.map((p) => db.prepare("UPDATE papers SET canal = 'top', dia = ? WHERE id = ? AND canal <> 'top'").bind(dia, p.id)),
    // Todos en su lugar por puntos, con los nuevos ya adentro
    db.prepare(`UPDATE papers SET orden = r.k FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY puntos DESC, CASE WHEN orden > 0 THEN orden ELSE 999 END, id) AS k FROM papers WHERE dia = ?1 AND canal = 'top') AS r WHERE papers.id = r.id`).bind(dia),
    db.prepare("UPDATE papers_dias SET elegidos = (SELECT COUNT(*) FROM papers WHERE dia = ?1 AND canal = 'top') WHERE dia = ?1").bind(dia),
  ]);
  return van.length;
}

const idDe = (titulo, clave) => (slug(titulo).slice(0, 72).replace(/-[^-]*$/, "") || "paper") + "-" + slug(clave).replace(/-/g, "").slice(-5);
// Guarda un paper (top: si ya estaba en el canal de México, sube al top con su lugar del día)
export function guardarPaper(env, c, f, ahora) {
  const titulo = recorta(f.titulo || c.titulo, 140), id = idDe(titulo, c.clave);
  const ins = env.DB.prepare(`INSERT INTO papers (id, openalex, doi, dia, orden, puntos, mexico, canal, titulo_orig, titulo, revista, fecha, area, autores, n_autores, lugares, otros, resumen_orig, licencia, landing, pdf, porque, estado, creado)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'elegido', ?) ON CONFLICT(openalex) DO ` + (f.canal === "top"
      ? "UPDATE SET canal = 'top', dia = excluded.dia, orden = excluded.orden, puntos = excluded.puntos, porque = excluded.porque, mexico = excluded.mexico ON CONFLICT DO NOTHING"
      : "NOTHING ON CONFLICT DO NOTHING")).bind(   // si otro paper ya tiene la misma liga (mismo título), este se salta y los demás entran
    id, c.clave, c.doi || null, f.dia, f.orden, f.puntos || 0, esMx(c) ? 1 : 0, f.canal, recorta(c.titulo, 400), titulo, c.revista || null, c.fecha || null, AREAS.includes(f.area) ? f.area : (c.area || null),
    JSON.stringify(c.autores), c.n_autores, JSON.stringify(c.lugares), c.otros, recorta(c.resumen, 6000) || null,
    c.licencia || null, c.landing || null, c.pdf || null, f.porque ? recorta(f.porque, 400) : null, ahora);
  return [ins, env.DB.prepare("UPDATE papers_archivo SET paper = (SELECT id FROM papers WHERE openalex = ?) WHERE clave = ?").bind(c.clave, c.clave)];
}

// ── 3b · Los centros de México: sus últimos 100 papers del año, uno por uno, poco a poco (sin saturar la fila)
// RLR · El tope de todo el relleno (México y mundo) vive en la base, en papers_relleno con lugar = '_meta': para pedir
// más papers basta subir ese número (UPDATE papers_relleno SET puestos = … WHERE lugar = '_meta'), sin tocar código.
// Primero los centros de México (sus últimos 100 del año); después, de cada institución del mundo, sus 30 papers del año más citados.
const RELLENO_MUNDO = 30;
async function rellenarMexico(env, dia) {
  const [fila, meta, van] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM papers WHERE canal IN ('mx', 'mundo') AND estado = 'elegido'").first(),
    env.DB.prepare("SELECT puestos FROM papers_relleno WHERE lugar = '_meta'").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM papers WHERE canal IN ('mx', 'mundo')").first(),
  ]);
  if ((fila?.n || 0) > 40) return 0;
  if (meta && (van?.n || 0) >= meta.puestos) return 0;
  const hechos = new Set((await env.DB.prepare("SELECT lugar FROM papers_relleno").all()).results.map((x) => x.lugar));
  const l = LUGARES.find((x) => x[4] === "mx" && !hechos.has(slug(x[1]))) || LUGARES.find((x) => x[4] !== "mx" && !hechos.has(slug(x[1])));
  if (!l) return 0;
  const [, nombre, busca] = l, porDoi = new Map(), mx = l[4] === "mx", cuantos = mx ? RELLENO_MX : RELLENO_MUNDO;
  // México: por relevancia (con «cursor» Crossref deja de ordenar por relevancia y casi nada es del centro), dos páginas de 500.
  // Mundo: los más citados del año, una página
  for (let i = 0; i < (mx ? 2 : 1); i++) {
    const j = await pedir(`https://api.crossref.org/works?query.affiliation=${encodeURIComponent(busca)}&filter=from-pub-date:${DESDE_RELLENO},until-pub-date:${dia},type:journal-article&rows=500&offset=${i * 500}${mx ? "" : "&sort=is-referenced-by-count&order=desc"}&select=${SEL_CR}`, 50000);
    const items = j?.message?.items || [];
    for (const x of items) { const c = deCrossref(x); if (c && c.lugares.includes(nombre) && !NO_ES.test(c.titulo)) porDoi.set(c.doi, c); }
    if (items.length < 500) break;
  }
  const todos = [...porDoi.values()];   // los del mundo ya vienen en orden de citas
  const recientes = (mx ? todos.sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "")) : todos).slice(0, Math.round(cuantos * 1.5));
  await completarResumenes(recientes, 120);
  const listos = recientes.filter((c) => c.resumen.length >= 200).slice(0, cuantos);
  await archivar(env, dia, listos);
  const ahora = Date.now(), sts = [];
  for (const c of listos) sts.push(...guardarPaper(env, c, { dia, orden: 0, puntos: 0, canal: mx ? "mx" : "mundo" }, ahora));
  sts.push(env.DB.prepare("INSERT OR REPLACE INTO papers_relleno (lugar, encontrados, puestos, creado) VALUES (?, ?, ?, ?)").bind(slug(nombre), porDoi.size, listos.length, ahora));
  for (let i = 0; i < sts.length; i += 80) await env.DB.batch(sts.slice(i, i + 80));
  console.log("papers: relleno", nombre, porDoi.size, "→", listos.length);
  return listos.length;
}

// ── 4 · Leer el paper: solo lo que está abierto ─────────────────────────────
// Sigue las redirecciones guardando las cookies que pone cada sitio; el agente siempre dice quién es.
// Si una revista muestra un control anti-bots, ahí se queda: no se brinca.
export async function bajar(u, ms, tope) {
  try {
    const fin = AbortSignal.timeout(ms), galletas = new Map();
    let r = null;
    for (let i = 0; i < 8; i++) {
      const h = new URL(u).hostname.split(".").slice(-2).join(".");
      const cookie = [...galletas].filter(([k]) => k.startsWith(h + "|")).map(([k, v]) => k.split("|")[1] + "=" + v).join("; ");
      r = await fetch(u, { headers: { "user-agent": AGENTE, accept: "text/html,application/pdf;q=0.9,*/*;q=0.5", ...(cookie ? { cookie } : {}) }, redirect: "manual", signal: fin });
      const sc = typeof r.headers.getSetCookie === "function" ? r.headers.getSetCookie() : (r.headers.get("set-cookie") ? [r.headers.get("set-cookie")] : []);
      for (const c of sc) { const m = c.match(/^\s*([^=;\s]+)=([^;]*)/); if (m) galletas.set(h + "|" + m[1], m[2]); }
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { u = new URL(r.headers.get("location"), u).href; continue; }
      break;
    }
    if (!r?.ok) return null;
    const tipo = r.headers.get("content-type") || "";
    const largo = Number(r.headers.get("content-length") || 0); if (largo > tope) return null;
    const b = await r.arrayBuffer(); if (b.byteLength > tope) return null;
    return { tipo, b, url: u };
  } catch { return null; }
}
const limpio = (s) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/\s+/g, " ").trim();
const FIN = /^(references?|bibliography|literature cited|acknowledg(e)?ments?|author contributions?|competing interests?|data availability|code availability|ethics declarations?|additional information|supplementary (information|materials?))$/i;
export function articuloDe(html) {
  if (/<title>\s*Client Challenge|just a moment|captcha/i.test(html.slice(0, 4000))) return "";
  let h = html.replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|button|iframe)\b[\s\S]*?<\/\1>/gi, " ");
  const art = h.match(/<article\b[\s\S]*<\/article>/i) || h.match(/<main\b[\s\S]*<\/main>/i);
  if (art && art[0].length > 4000) h = art[0];
  const out = []; let largo = 0;
  for (const m of h.matchAll(/<(h[1-4]|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = limpio(m[2]); if (!t) continue;
    if (/^h/i.test(m[1])) { if (FIN.test(t)) break; if (t.length < 140) out.push("## " + t); continue; }
    if (t.length < 60 || /cookies|subscribe|sign in|log in|rights and permissions|reprints and permissions/i.test(t)) continue;
    out.push(t); largo += t.length; if (largo > 140000) break;
  }
  return out.join("\n\n");
}
async function textoDePdf(env, b) {
  try {
    const r = await env.AI.toMarkdown({ name: "paper.pdf", blob: new Blob([b], { type: "application/pdf" }) });
    const x = Array.isArray(r) ? r[0] : r;
    if (x?.format === "error") return "";
    let t = String(x?.data || "").replace(/!\[[^\]]*\]\([^)]*\)/g, " ");
    const corte = t.search(/\n#*\s*(references|bibliography|acknowledg(e)?ments?)\s*\n/i); if (corte > 4000) t = t.slice(0, corte);
    return t.replace(/\n{3,}/g, "\n\n").trim().slice(0, 160000);
  } catch (e) { console.warn("papers: pdf", String(e?.message || e).slice(0, 160)); return ""; }
}
const esPdf = (r) => r && (/pdf/.test(r.tipo) || new Uint8Array(r.b.slice(0, 5)).join() === "37,80,68,70,45");
// · PubMed Central (biblioteca abierta de los NIH): texto completo en JATS, con su licencia y sus figuras
const desJats = (x) => x.replace(/<(table-wrap|fig|disp-formula|supplementary-material|ref-list|fn-group)\b[\s\S]*?<\/\1>/g, " ")
  .replace(/<title>([\s\S]*?)<\/title>/g, (_, t) => "\n\n## " + limpio(t) + "\n\n").replace(/<\/p>/g, "\n\n").replace(/<[^>]+>/g, "")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*(\n\s*)+/g, "\n\n").trim();
const deSpringer = (doi) => /^10\.(1038|1007|1186)\//.test(doi || "");
export async function desdePMC(doi) {
  if (!doi) return null;
  const j = await pedir(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent('DOI:"' + doi + '"')}&format=json&resultType=core&pageSize=1`, 20000);
  const x = j?.resultList?.result?.[0];
  if (!x?.pmcid || x.isOpenAccess !== "Y") return null;
  const num = x.pmcid.replace(/^PMC/i, "");
  const r = await bajar(`https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/?verb=GetRecord&identifier=oai:pubmedcentral.nih.gov:${num}&metadataPrefix=pmc`, 25000, 12_000_000);
  if (!r) return null;
  const xml = new TextDecoder().decode(r.b), cuerpo = xml.match(/<body[^>]*>([\s\S]*?)<\/body>/)?.[1] || "";
  const lic = licenciaDe([...xml.matchAll(/creativecommons\.org\/(?:licenses\/[a-z-]+\/[\d.]+|publicdomain\/zero\/[\d.]+)\/?/gi)].map((m) => ({ URL: "https://" + m[0] + (m[0].endsWith("/") ? "" : "/") })))
    || ({ "cc by": "cc-by", "cc by-sa": "cc-by-sa", "cc0": "cc0" })[String(x.license || "").toLowerCase()] || "";
  // Las figuras (solo si la licencia deja publicarlas): en alta calidad para poder hacer zoom
  const figuras = [];
  if (traducible(lic)) {
    const figs = [...xml.matchAll(/<fig\b[\s\S]*?<\/fig>/g)].slice(0, 6).map((m) => ({ n: limpio(m[0].match(/<label>([\s\S]*?)<\/label>/)?.[1] || ""), pie: recorta(limpio(m[0].match(/<caption>([\s\S]*?)<\/caption>/)?.[1] || ""), 600), href: m[0].match(/xlink:href="([^"]+)"/)?.[1] || "" })).filter((f) => f.href);
    let pag = "";
    if (figs.length && !deSpringer(doi)) pag = new TextDecoder().decode((await bajar(`https://pmc.ncbi.nlm.nih.gov/articles/PMC${num}/`, 20000, 6_000_000))?.b || new ArrayBuffer(0));
    for (const f of figs) {
      const base = f.href.replace(/\.[a-z]+$/i, "");
      const url = deSpringer(doi) ? `https://media.springernature.com/full/springer-static/image/art%3A${encodeURIComponent(doi)}/MediaObjects/${base}.png`
        : pag.match(new RegExp(`https://cdn\\.ncbi\\.nlm\\.nih\\.gov/pmc/blobs/[^"'\\s]*${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.(?:jpg|jpeg|png|webp|gif)`, "i"))?.[0] || "";
      if (url) figuras.push({ n: f.n, pie: f.pie, url });
    }
  }
  return { texto: util(desJats(cuerpo)), licencia: lic, figuras, fuente: "PubMed Central" };
}
// · arXiv (física, matemáticas, computación): el preprint, buscado por su título. Se lee para entenderlo; su versión
//   completa solo se publica reescrita si el preprint tiene licencia abierta.
const palabras = (s) => slug(s).split("-").filter((w) => w.length > 3);
async function desdeArxiv(env, titulo) {
  const ps = palabras(titulo).slice(0, 8); if (ps.length < 3) return null;
  await espera(Math.random() * 6000);   // arXiv pide no hacer muchas consultas juntas
  const xml = await pedir(`https://export.arxiv.org/api/query?search_query=${ps.map((w) => "ti:" + w).join("+AND+")}&max_results=3`, 20000, "texto");
  if (!xml) return null;
  const objetivo = new Set(palabras(titulo));
  let mejor = null, nota = 0;
  for (const e of xml.split("<entry>").slice(1)) {
    const id = e.match(/<id>https?:\/\/arxiv\.org\/abs\/([^<]+?)(v\d+)?<\/id>/)?.[1]; const t = sinEtiquetas(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "");
    if (!id) continue;
    const ws = palabras(t), comun = ws.filter((w) => objetivo.has(w)).length / Math.max(objetivo.size, ws.length);
    if (comun > nota) { nota = comun; mejor = id; }
  }
  if (!mejor || nota < 0.7) return null;
  await espera(3000);
  const oai = await pedir(`https://export.arxiv.org/oai2?verb=GetRecord&identifier=oai:arXiv.org:${mejor}&metadataPrefix=arXiv`, 20000, "texto");
  const lic = licenciaDe([{ URL: (oai || "").match(/<license>([^<]+)<\/license>/)?.[1] || "" }]);
  await espera(3000);
  const r = await bajar(`https://export.arxiv.org/pdf/${mejor}`, 30000, 30_000_000);
  if (!esPdf(r)) return null;
  return { texto: util(await textoDePdf(env, r.b)), licencia: lic, figuras: [], fuente: "arXiv (" + mejor + ")" };
}
// El texto, de la versión abierta que se pueda leer. «libre» dice si además se puede publicar reescrito completo.
async function textoCompleto(env, p) {
  const tras = (x) => (x && x.texto.length >= 6000 ? { ...x, libre: traducible(x.licencia) } : null);
  const pmc = tras(await desdePMC(p.doi).catch(() => null));
  if (pmc) return pmc;
  if (p.licencia && p.landing) {
    const r = await bajar(p.landing, 15000, 6_000_000);
    if (r && /html/.test(r.tipo)) { const x = tras({ texto: util(articuloDe(new TextDecoder().decode(r.b))), licencia: p.licencia, figuras: [], fuente: "la revista" }); if (x) return x; }
  }
  if (p.pdf) {
    const r = await bajar(p.pdf, 25000, 25_000_000);
    if (esPdf(r)) { const x = tras({ texto: util(await textoDePdf(env, r.b)), licencia: p.licencia, figuras: [], fuente: "el PDF abierto de la revista" }); if (x) return x; }
  }
  if (p.canal === "top" && (/Física|Astronomía|Matemáticas|Computación|Ingeniería|Energía/.test(p.area || "") || !p.area)) {
    const ax = await desdeArxiv(env, p.titulo_orig).catch(() => null);
    if (ax && ax.texto.length >= 6000) return { ...ax, libre: traducible(ax.licencia) };
  }
  return { texto: "", licencia: p.licencia, figuras: [], fuente: "", libre: false };
}
// En partes de ~5,000 letras (con 9,000 la respuesta se cortaba): se brincan las listas de autores, los bloques largos se
// parten por oraciones y el total tiene tope (~60,000 letras, unas 12 partes).
const esListaDeNombres = (p) => p.length > 1500 && (p.match(/,/g) || []).length / p.length > 0.03 && (p.match(/\d/g) || []).length / p.length > 0.05;
const util = (t) => partes(t || "").join("\n\n");
export function partes(texto) {
  const ps = [];
  for (const p of texto.split(/\n{2,}/)) {
    if (esListaDeNombres(p)) continue;
    if (p.length <= 5000) { ps.push(p); continue; }
    let cur = "";
    for (const o of p.split(/(?<=[.!?])\s+(?=[A-Z0-9(\[])/)) { if (cur && cur.length + o.length > 4500) { ps.push(cur); cur = ""; } cur += (cur ? " " : "") + o; }
    if (cur) ps.push(cur.slice(0, 6000));
  }
  const out = []; let cur = "", total = 0;
  for (const p of ps) {
    if (total + p.length > 60000) break;
    total += p.length;
    if (cur && cur.length + p.length > 5000) { out.push(cur); cur = ""; }
    cur += (cur ? "\n\n" : "") + p;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

// ── 5 · Reinterpretarlo ─────────────────────────────────────────────────────
const SIS_REINTERPRETA = `Eres un gran divulgador científico que escribe en español de México. Te paso un paper (título, revista, resumen y, si hay, su texto). NO lo traduzcas: REINTERPRÉTALO. Cuenta la misma idea más claro, con frases cortas y un tono cálido, una rayita menos denso que el original pero sin perder rigor: cifras, métodos y resultados concretos. Explica cada término técnico la primera vez que aparece. Cero exageración. Si algo no está en lo que te paso, no lo inventes; si solo tienes el resumen, no supongas detalles que no vienen.
El largo lo decide el material: si solo hay resumen, de 250 a 450 palabras en total; si hay texto completo, de 700 a 1,300 palabras.
En cada párrafo marca con **doble asterisco** la idea ancla (una frase o parte de frase; máximo dos por párrafo) para que quien lee la vea dos veces.
Contesta JSON con:
"titulo": título en español claro (máx. 120 caracteres),
"frase": el hallazgo en una sola frase, con su idea ancla en **negritas**,
"lectura": de 3 a 6 secciones [{"titulo":"…","parrafos":["…"]}] que cuenten la historia: qué problema había, qué hicieron, qué encontraron, qué significa y qué falta (títulos de sección cortos y propios, no genéricos),
"clave": de 3 a 6 puntos con lo esencial, cada uno con su dato o cifra,
"glosario": de 3 a 6 objetos {"termino","que_es"},
"etiquetas": de 1 a 3 de esta lista (usa el slug exacto): ${Object.keys(TEMAS_PAPERS).join(", ")},
"claves": de 5 a 8 palabras clave en español,
"area": una de ${AREAS.join(", ")},
"minutos": minutos de lectura de tu reinterpretación,
"imagenes": de 1 a 3 objetos {"prompt","pie"}: la primera es la portada (la idea central); agrega una o dos más SOLO si ayudan a entender (el mecanismo, cómo se hizo el experimento, la escala). "prompt" EN INGLÉS describe qué se ve y cómo se explica la idea (objetos, cortes, flechas, composición); nunca pidas letras, palabras, etiquetas, números, ejes ni gráficas con texto; "pie" en español dice qué muestra,
"figuras": si te paso figuras del paper, para cada una {"n": su número de la lista, "pie": su pie reinterpretado en español (1-2 frases)}.`;

export async function reinterpretar(env, p) {
  // Los citados (canal 'cita') se explican solo con su resumen: cortos y baratos
  const t = p.canal === "cita" ? {} : await textoCompleto(env, p);
  if (t.licencia && t.licencia !== p.licencia) p.licencia = t.licencia;
  const mx = p.canal !== "top";
  const figs = t.libre && !mx ? t.figuras : [];
  const usuario = `TÍTULO: ${p.titulo_orig}\nREVISTA: ${p.revista || ""} · ${p.fecha || ""}\nFIRMAN: ${(JSON.parse(p.lugares || "[]")).join(", ")}${p.otros ? ` y ${p.otros} instituciones más` : ""}\nRESUMEN: ${p.resumen_orig || "(sin resumen)"}\n`
    + (t.texto ? `\nTEXTO DEL PAPER (puede venir cortado):\n${t.texto.slice(0, mx ? 20000 : 45000)}\n` : "")
    + (figs.length ? `\nFIGURAS DEL PAPER:\n${figs.map((f, i) => `${i}|${f.n}|${f.pie}`).join("\n")}\n` : "");
  const d = await pedirJSON(env, SIS_REINTERPRETA, usuario, { tokens: 7000, ms: 170000, temp: 0.4 });
  if (!d?.frase || !Array.isArray(d.lectura) || !d.lectura.length) return false;
  const imgs = (Array.isArray(d.imagenes) ? d.imagenes : []).filter((x) => x?.prompt).slice(0, mx ? 1 : 3).map((x) => ({ prompt: recorta(x.prompt, 700), pie: recorta(x.pie, 220) }));
  const pies = new Map((Array.isArray(d.figuras) ? d.figuras : []).map((f) => [Number(f.n), recorta(f.pie, 400)]));
  const datos = {
    frase: recorta(d.frase, 420),
    lectura: d.lectura.slice(0, 6).map((s) => ({ titulo: recorta(s.titulo, 90), parrafos: (Array.isArray(s.parrafos) ? s.parrafos : [s.parrafos]).filter(Boolean).slice(0, 6).map((x) => recorta(x, 1800)) })).filter((s) => s.parrafos.length),
    clave: (Array.isArray(d.clave) ? d.clave : []).slice(0, 6).map((x) => recorta(x, 400)).filter(Boolean),
    glosario: (Array.isArray(d.glosario) ? d.glosario : []).slice(0, 6).map((g) => ({ t: recorta(g.termino, 60), d: recorta(g.que_es, 300) })).filter((g) => g.t && g.d),
    minutos: Math.max(2, Math.min(30, Math.round(Number(d.minutos) || 5))),
    imagenes: imgs.length ? imgs : [{ prompt: recorta(p.titulo_orig, 300), pie: "" }],
    completo: !!t.texto, fuente: t.fuente || "",
  };
  const etiquetas = [...new Set((Array.isArray(d.etiquetas) ? d.etiquetas : []).filter((x) => TEMAS_PAPERS[x]))].slice(0, 3);
  const claves = [...new Set((Array.isArray(d.claves) ? d.claves : []).map((x) => recorta(x, 40).toLowerCase()).filter(Boolean))].slice(0, 8);
  const figuras = figs.map((f, i) => ({ n: f.n, url: f.url, pie: pies.get(i) || "" }));
  let trozos = 0;
  if (t.texto && t.libre && !mx) { await env.FOTOS.put(llaveTexto(p.id), t.texto); trozos = partes(t.texto).length; }
  // El canal de México entra con el título en inglés: su liga pasa a ser la del título en español
  if (mx && d.titulo && /^[a-z0-9-]+$/.test(p.id)) {
    const nuevo = idDe(recorta(d.titulo, 140), p.openalex);
    if (nuevo !== p.id && !(await env.DB.prepare("SELECT 1 FROM papers WHERE id = ?").bind(nuevo).first())) {
      await env.DB.batch([env.DB.prepare("UPDATE papers SET id = ? WHERE id = ?").bind(nuevo, p.id), env.DB.prepare("UPDATE papers_archivo SET paper = ? WHERE paper = ?").bind(nuevo, p.id)]);
      p.id = nuevo;
    }
  }
  const sts = [env.DB.prepare("UPDATE papers SET datos = ?, titulo = COALESCE(?, titulo), area = ?, etiquetas = ?, claves = ?, figuras = ?, fuente = ?, licencia = ?, trozos = ?, estado = 'explicado', intentos = 0 WHERE id = ?")
    .bind(JSON.stringify(datos), d.titulo ? recorta(d.titulo, 140) : null, AREAS.includes(d.area) ? d.area : p.area, JSON.stringify(etiquetas), JSON.stringify(claves), JSON.stringify(figuras), t.fuente || null, p.licencia || null, trozos, p.id)];
  for (const e of etiquetas) sts.push(env.DB.prepare("INSERT OR IGNORE INTO papers_tema (tema, id, dia) VALUES (?, ?, ?)").bind(e, p.id, p.dia));
  await env.DB.batch(sts);
  return true;
}

// ── 6 · Sus imágenes: portada con IA (siempre), hasta dos más que explican y, con licencia abierta, sus figuras ──
const tipoImagen = (b) => { const x = new Uint8Array(b.slice(0, 4)); return x[0] === 0x89 && x[1] === 0x50 ? "image/png" : x[0] === 0xff && x[1] === 0xd8 ? "image/jpeg" : x[0] === 0x52 && x[1] === 0x49 ? "image/webp" : ""; };
const deBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function dibujar(env, modelo, prompt) {
  try {
    const form = new FormData();
    form.append("prompt", prompt + " " + ESTILO);
    form.append("width", "1024"); form.append("height", "640");
    const cuerpo = new Response(form);
    const r = await env.AI.run(modelo, { multipart: { body: cuerpo.body, contentType: cuerpo.headers.get("content-type") } });
    const img = r?.image || r?.result?.image;
    if (!img) return null;
    const b = deBase64(img).buffer;
    return tipoImagen(b) ? b : null;
  } catch (e) { console.warn("papers: dibujar", String(e?.message || e).slice(0, 160)); return null; }
}
const guardar = (env, llave, b, tipo) => env.FOTOS.put(llave, b, { httpMetadata: { contentType: tipo || tipoImagen(b) || "image/jpeg", cacheControl: "public, max-age=31536000, immutable" } });
export async function ilustrar(env, p) {
  const d = JSON.parse(p.datos || "{}"), imgs = d.imagenes || [];
  const portada = await dibujar(env, PORTADA, imgs[0]?.prompt || p.titulo_orig);
  if (!portada && (p.intentos || 0) < 3) return false;   // se reintenta en la siguiente vuelta; a la tercera se queda sin portada
  if (portada) await guardar(env, llaveImagen(p.id), portada);
  // Las que explican y las figuras, a la vez
  const extras = await Promise.all(imgs.slice(1, 3).map(async (x, k) => { const b = await dibujar(env, DIBUJO, x.prompt); if (b) await guardar(env, llaveImagen(p.id) + "-" + (k + 1), b); return b ? { pie: x.pie } : null; }));
  const figuras = JSON.parse(p.figuras || "[]");
  const guardadas = await Promise.all(figuras.map(async (f, k) => {
    const r = await bajar(f.url, 20000, 15_000_000);
    if (!r || !tipoImagen(r.b) || r.b.byteLength < 8000) return null;
    await guardar(env, llaveFigura(p.id, k), r.b);
    return { k, n: f.n, pie: f.pie };
  }));
  const hechas = extras.map((x, k) => (x ? { k: k + 1, pie: x.pie } : null)).filter(Boolean);
  await env.DB.prepare("UPDATE papers SET imagen = ?, imagenes = ?, figuras = ?, credito = ?, estado = ?, intentos = 0, listo = CASE WHEN ? THEN ? ELSE listo END WHERE id = ?")
    .bind(portada ? "ia" : null, JSON.stringify(hechas), JSON.stringify(guardadas.filter(Boolean)), "Ilustraciones hechas por Noticias con IA a partir del paper; no son figuras del paper.",
      p.trozos ? "ilustrado" : "listo", p.trozos ? 0 : 1, Date.now(), p.id).run();
  if (AUDIO_PAPERS) await vozPaper(env, { ...p, datos: p.datos }).catch(() => {});
  return true;
}

// ── 7 · El paper completo reescrito en español, parte por parte (solo licencias abiertas) ──
export const SIS_REESCRIBE = `Eres un divulgador científico que escribe en español de México. Te paso una parte de un paper con licencia abierta. REESCRÍBELA en español claro (no es traducción literal): frases más cortas, una rayita menos densa, explicando en pocas palabras los términos técnicos, pero SIN perder ningún dato, cifra, unidad, método, resultado ni matiz, y sin agregar nada que no esté. Conserva los nombres propios, de genes, proteínas, especies y siglas, y las citas como [12]. Las líneas que empiezan con "## " son títulos de sección: reescríbelos como títulos. Quita la basura de conversión (números de línea, encabezados repetidos, palabras partidas con guion). En cada párrafo marca con **doble asterisco** la idea ancla (máximo dos por párrafo).
Contesta JSON {"bloques":[{"t":"h" o "p","x":"…"}]}, un bloque por título o párrafo, en el orden del original.`;
async function reescribir(env, p) {
  const o = await env.FOTOS.get(llaveTexto(p.id)).catch(() => null);
  if (!o) { await env.DB.prepare("UPDATE papers SET estado = 'listo', listo = ? WHERE id = ?").bind(Date.now(), p.id).run(); return true; }
  const lista = partes(await o.text());
  // Tres partes a la vez; se guardan en orden y solo hasta la primera que falle
  const tanda = lista.slice(p.hecho, p.hecho + 3);
  const hechas = await Promise.all(tanda.map((trozo) => pedirJSON(env, SIS_REESCRIBE, trozo, { tokens: 8000, ms: 150000, temp: 0.2 })
    .then((r) => (r?.bloques || []).filter((b) => b && b.x).map((b) => ({ t: b.t === "h" ? "h" : "p", x: String(b.x).slice(0, 6000) }))).catch(() => [])));
  let bloques = [], n = 0;
  for (const b of hechas) { if (!b.length) break; bloques = bloques.concat(b); n++; }
  if (!n && tanda.length) {
    if (await editorSinSaldo(env)) return true;   // no es el paper, es el saldo: espera sin gastar intentos ni quedar con huecos
    if ((p.intentos || 0) < 2) return false;
    bloques = [{ t: "p", x: "[Esta parte no se pudo reescribir; está en el original.]" }]; n = 1;
  }
  const antes = JSON.parse(p.traduccion || "[]"), hecho = p.hecho + Math.max(n, tanda.length ? 0 : 1), fin = hecho >= lista.length;
  await env.DB.prepare("UPDATE papers SET traduccion = ?, hecho = ?, trozos = ?, intentos = 0, estado = ?, listo = CASE WHEN ? THEN ? ELSE listo END WHERE id = ?")
    .bind(JSON.stringify(antes.concat(bloques)), hecho, lista.length, fin ? "listo" : "ilustrado", fin ? 1 : 0, Date.now(), p.id).run();
  return true;
}

// ── 8 · El audio: hecho, pero apagado (AUDIO_PAPERS) ────────────────────────
const sinMarcas = (s) => String(s || "").replace(/\*\*/g, "");
export async function vozPaper(env, p) {
  if (!AUDIO_PAPERS) return null;
  const d = JSON.parse(p.datos || "{}");
  const texto = [p.titulo, sinMarcas(d.frase), ...(d.lectura || []).flatMap((s) => [s.titulo, ...s.parrafos.map(sinMarcas)])].filter(Boolean).join(". ").slice(0, 9000);
  const r = await env.AI.run("@cf/myshell-ai/melotts", { prompt: texto, lang: "es" });
  if (!r?.audio) return null;
  await env.FOTOS.put(llaveVoz(p.id), deBase64(r.audio), { httpMetadata: { contentType: "audio/mpeg", cacheControl: "public, max-age=31536000, immutable" } });
  return true;
}

// ── El reloj: cada cinco minutos avanza lo que falte. La edición se prepara desde las 4 y se publica a las 6 (México) ──
const A_LA_VEZ = 10;
export async function papersAlDia(env0, segundos = 240) {
  const gasto = { llamadas: 0, entrada: 0, cache: 0, salida: 0, suplente: 0, usd: 0 }, env = Object.assign(Object.create(env0), { gasto });
  const t0 = Date.now(), hay = () => Date.now() - t0 < segundos * 1000;
  let hechos = 0;
  try {
    const dia = diaMx();
    if (horaMx() >= HORA_PREPARA) {
      const ed = await env.DB.prepare("SELECT estado, creado, elegidos FROM papers_dias WHERE dia = ?").bind(dia).first();
      if (!ed || (ed.estado === "fallo" && Date.now() - ed.creado > 30 * 60e3)) {
        // Se aparta el día para que dos vueltas del reloj no escojan a la vez
        await env.DB.prepare("INSERT OR REPLACE INTO papers_dias (dia, estado, creado) VALUES (?, 'escogiendo', ?)").bind(dia, Date.now()).run();
        const ok = await elegir(env, dia).catch((e) => { console.error("papers: elegir", e?.message || e); return false; });
        if (ok) await completarDia(env, dia).catch((e) => console.warn("papers: completar", e?.message || e));
        else await env.DB.prepare("INSERT OR REPLACE INTO papers_dias (dia, estado, creado) VALUES (?, 'fallo', ?)").bind(dia, Date.now()).run();
      } else if (ed.estado === "escogiendo" && Date.now() - ed.creado > 20 * 60e3) {
        await env.DB.prepare("UPDATE papers_dias SET estado = 'fallo' WHERE dia = ?").bind(dia).run();   // se quedó a medias: se reintenta
      } else if (ed.estado === "listo" && ed.elegidos < POR_DIA) await completarDia(env, dia).catch((e) => console.warn("papers: completar", e?.message || e));
    }
    if (horaMx() >= HORA_EDICION || horaMx() < HORA_PREPARA) await rellenarMexico(env, dia).catch((e) => console.warn("papers: relleno", e?.message || e));
    await indexarAutores(env).catch((e) => console.warn("papers: autores", e?.message || e));
    // Los ya listos: se teje su bibliografía y se buscan sus videos (de a poquito por vuelta, antes de la fila para que el relleno no los deje sin tiempo)
    await tejerPendientes(env, hay).catch((e) => console.warn("papers: tejer", e?.message || e));
    await videosPendientes(env, hay).catch((e) => console.warn("papers: videos", e?.message || e));
    const vistos = new Set();
    while (hay()) {
      const pend = (await env.DB.prepare(`SELECT * FROM papers WHERE estado <> 'listo' AND intentos < 6 AND tomado < ?
        ORDER BY CASE canal WHEN 'top' THEN 0 WHEN 'cita' THEN 1 ELSE 2 END, CASE estado WHEN 'explicado' THEN 0 WHEN 'elegido' THEN 1 ELSE 2 END, dia DESC, orden LIMIT 40`).bind(Date.now() - 8 * 60e3).all()).results.filter((x) => !vistos.has(x.id));
      if (!pend.length) break;
      // Candado: cada paper lo toma una sola vuelta del reloj
      const mios = [];
      for (const p of pend) {
        if (mios.length >= A_LA_VEZ) break;
        vistos.add(p.id);
        const ahora = Date.now();
        const toma = await env.DB.prepare("UPDATE papers SET tomado = ? WHERE id = ? AND tomado < ?").bind(ahora, p.id, ahora - 8 * 60e3).run();
        if (toma.meta?.changes) mios.push(p);
      }
      if (!mios.length) break;
      await Promise.all(mios.map(async (p) => {
        let ok = false;
        try { ok = p.estado === "elegido" ? await reinterpretar(env, p) : p.estado === "explicado" ? await ilustrar(env, p) : await reescribir(env, p); }
        catch (e) { console.error("papers:", p.id, p.estado, e?.message || e); }
        await env.DB.prepare("UPDATE papers SET tomado = 0" + (ok ? "" : ", intentos = intentos + 1") + " WHERE id = ?").bind(p.id).run();
        if (ok) { hechos++; vistos.delete(p.id); }   // si salió bien, puede seguir con su siguiente paso en esta misma vuelta
      }));
    }
  } finally {
    if (gasto.llamadas) await env0.DB.prepare(`INSERT INTO gasto_etiquetas (dia, notas, llamadas, entrada, cache, salida, usd) VALUES ('papers ' || date('now', '-6 hours'), ?, ?, ?, ?, ?, ?)
      ON CONFLICT(dia) DO UPDATE SET notas = notas + excluded.notas, llamadas = llamadas + excluded.llamadas, entrada = entrada + excluded.entrada, cache = cache + excluded.cache, salida = salida + excluded.salida, usd = usd + excluded.usd`)
      .bind(hechos, gasto.llamadas, gasto.entrada, gasto.cache, gasto.salida, gasto.usd).run().catch(() => {});
  }
  return { hechos, usd: gasto.usd };
}

// ─────────────────────────────────────────────────────────────────────────────
// RLR · 8 · Papers tejidos. La bibliografía de cada paper sale de Crossref. De los 100 del día se escriben aquí (canal
// 'cita') los que más ayudan a entenderlo, hasta CITAS_POR_PAPER; de los citados ya no se escribe nada nuevo: su
// bibliografía liga a nuestra página si ya la tenemos o al original. Sin IA para la bibliografía; una llamada chica para escoger.
export const CITAS_POR_PAPER = 3;
const TEJER_POR_VUELTA = 4;
function deCita(x) {
  const titulo = sinEtiquetas((x.title || [])[0]); if (!titulo || !x.DOI) return null;
  const afi = (x.author || []).flatMap((a) => (a.affiliation || []).map((f) => f.name || ""));
  const p = x.published?.["date-parts"]?.[0] || [], doi = x.DOI.toLowerCase(), lic = licenciaDe(x.license);
  return { clave: "doi:" + doi, doi, titulo, revista: sinEtiquetas((x["container-title"] || [])[0]), fecha: p.length ? p.map((n) => String(n).padStart(2, "0")).join("-") : "",
    area: "", autores: (x.author || []).slice(0, 12).map((a) => [a.given, a.family].filter(Boolean).join(" ") || a.name).filter(Boolean), n_autores: (x.author || []).length,
    lugares: lugaresEn(afi), otros: 0, resumen: sinEtiquetas(x.abstract).replace(/^Abstract\s*/i, ""), licencia: lic, landing: "https://doi.org/" + x.DOI, pdf: "", tipo: x.type || "" };
}
const SIS_CITAS = `Eres el editor de una sección de ciencia en español. Te paso un paper (título y de qué trata) y una lista de papers que cita, cada uno con número, título, año y un pedazo de su resumen. Escoge los que MÁS ayudan a entender este paper: el trabajo en el que se apoya directamente, el método o el hallazgo previo que retoma, el antecedente clave. Nada de citas de relleno, de software, de bases de datos genéricas ni de libros de texto. Máximo ${CITAS_POR_PAPER}; si ninguno es de verdad importante, no escojas ninguno.
Contesta JSON {"citas":[{"n": número, "porque": "una frase en español: qué aporta para entender el paper"}]}.`;
async function tejer(env, p) {
  const doi = String(p.doi || p.openalex || "").replace(/^doi:/, "").toLowerCase();
  if (!/^10\./.test(doi)) { await env.DB.prepare("UPDATE papers SET tejido = -1 WHERE id = ?").bind(p.id).run(); return; }
  const w = await pedir(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, 20000);
  const refs = []; const ya = new Set();
  for (const r of w?.message?.reference || []) { const d = String(r.DOI || "").toLowerCase(); if (d && !ya.has(d) && d !== doi) { ya.add(d); refs.push({ n: refs.length + 1, doi: d, titulo: sinEtiquetas(r["article-title"] || ""), anio: r.year || "", revista: sinEtiquetas(r["journal-title"] || "") }); } }
  if (!refs.length) { await env.DB.prepare("UPDATE papers SET tejido = -1 WHERE id = ?").bind(p.id).run(); return; }
  const lista = refs.slice(0, 120), meta = new Map();
  // Los datos de cada citado, de 40 en 40
  for (let k = 0; k < lista.length; k += 40) {
    const t = lista.slice(k, k + 40), j = await pedir(`https://api.crossref.org/works?filter=${t.map((r) => "doi:" + encodeURIComponent(r.doi)).join(",")}&rows=40&select=${SEL_CR}`, 25000);
    for (const x of j?.message?.items || []) { const c = deCita(x); if (c) meta.set(c.doi, c); }
  }
  for (const r of lista) { const c = meta.get(r.doi); if (c) { r.titulo = c.titulo; r.revista = c.revista || r.revista; r.anio = (c.fecha || "").slice(0, 4) || r.anio; r.autores = c.autores.slice(0, 3).join(", ") + (c.n_autores > 3 ? " et al." : ""); } }
  const sts = lista.map((r) => env.DB.prepare("INSERT OR IGNORE INTO papers_citas (paper, doi, n, titulo, autores, anio, revista) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(p.id, r.doi, r.n, recorta(r.titulo, 300) || null, r.autores || null, String(r.anio || "") || null, recorta(r.revista, 120) || null));
  // Solo los 100 del día: se escogen y se escriben los que más ayudan a entenderlo
  if (p.canal === "top") {
    const cands = lista.map((r) => meta.get(r.doi)).filter((c) => c && /journal-article|proceedings-article|posted-content/.test(c.tipo || "journal-article"));
    await completarResumenes(cands, 40);
    const buenos = cands.filter((c) => c.resumen.length >= 200 && !NO_ES.test(c.titulo));
    if (buenos.length) {
      const d = JSON.parse(p.datos || "{}");
      const r = await pedirJSON(env, SIS_CITAS, `PAPER: ${p.titulo_orig}\nDE QUÉ TRATA: ${recorta(d.frase || p.resumen_orig, 600)}\n\nCITA:\n` + buenos.map((c, i) => `${i}|${c.titulo}|${(c.fecha || "").slice(0, 4)}|${recorta(c.resumen, 260)}`).join("\n"), { tokens: 800, ms: 90000 });
      const elegidas = (Array.isArray(r?.citas) ? r.citas : []).map((x) => ({ c: buenos[Number(x.n)], porque: recorta(x.porque, 300) })).filter((x) => x.c).slice(0, CITAS_POR_PAPER);
      for (const { c, porque } of elegidas) {
        sts.push(...guardarPaper(env, c, { dia: p.dia, orden: 0, puntos: 0, canal: "cita", porque: porque || null, area: p.area }, Date.now()));
        sts.push(env.DB.prepare("UPDATE papers_citas SET elegida = 1 WHERE paper = ? AND doi = ?").bind(p.id, c.doi));
      }
    }
  }
  sts.push(env.DB.prepare("UPDATE papers SET tejido = 1 WHERE id = ?").bind(p.id));
  for (let k = 0; k < sts.length; k += 80) await env.DB.batch(sts.slice(k, k + 80));
}
async function tejerPendientes(env, hay) {
  const ps = (await env.DB.prepare("SELECT id, doi, openalex, canal, dia, area, titulo_orig, resumen_orig, datos FROM papers WHERE estado = 'listo' AND tejido = 0 AND canal IN ('top', 'cita') ORDER BY canal = 'top' DESC, dia DESC, orden LIMIT ?").bind(TEJER_POR_VUELTA).all()).results;
  for (let k = 0; k < ps.length && hay(); k += 2) await Promise.all(ps.slice(k, k + 2).map((p) => tejer(env, p).catch((e) => console.warn("papers: tejer", p.id, e?.message || e))));
}

// ─────────────────────────────────────────────────────────────────────────────
// RLR · 9 · Para ver y escuchar: hasta 3 videos y, a lo mucho, UN podcast, de cualquier idioma, solo si de verdad son del tema.
// Videos: una búsqueda en YouTube por paper de los 100 del día. La cuota gratis es de 10,000 unidades diarias (la búsqueda
// cuesta 100 y se reinicia a medianoche de California), así que alcanzan VIDEOS_AL_DIA. Podcasts: el directorio público de
// Apple Podcasts (sin llave, gratis). Una llamada chica a la IA arma las búsquedas del podcast y otra escoge lo que vale la pena.
const VIDEOS_AL_DIA = 97, MEDIOS_POR_VUELTA = 6;
const diaCuota = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
const SIS_BUSCA = `Te paso un paper. Dame 2 búsquedas cortas en inglés (2 a 4 palabras cada una) para encontrar episodios de podcast sobre su tema exacto: la primera, lo más específica posible (el objeto, la técnica o el hallazgo, con su nombre propio si lo tiene); la segunda, el tema un poco más amplio pero todavía preciso. Nada genérico como "physics" o "cancer research".
Contesta JSON {"podcast":["…","…"]}.`;
const SIS_MEDIOS = `Eres el editor de una sección de ciencia en español. Te paso un paper y lo que encontré para acompañarlo, de cualquier idioma: VIDEOS de YouTube y EPISODIOS de podcast.
VIDEOS: escoge como máximo los 3 que sean SUMAMENTE relevantes para quien acaba de leer este paper: el video sobre este mismo hallazgo o paper (de sus autores, su universidad, la revista o un medio serio), o una explicación excelente y confiable del tema exacto. Descarta lo que sea solo parecido, genérico, de otro tema, clickbait, pseudociencia, anuncios, canales dudosos o de muy baja calidad.
PODCAST: escoge como máximo UNO, y solo si el episodio trata literalmente de este hallazgo o de su tema exacto (no de un tema vecino) en un programa serio: de una revista, universidad, sociedad científica, medio de ciencia o especialistas reconocidos. Descarta episodios hechos con IA o en serie automática, noticieros donde el tema es una mención de pasada, entretenimiento y todo lo dudoso. Lo normal es que no haya ninguno: no lo fuerces.
Es preferible no escoger nada a escoger algo flojo.
Contesta JSON {"videos":[{"n": número, "relevancia": 0-100, "porque": "una frase en español: qué vas a ver y por qué vale la pena", "idioma": "es|en|zh|…"}], "podcast": null o {"n": número, "relevancia": 0-100, "porque": "una frase en español: qué vas a oír y por qué vale la pena", "idioma": "es|en|…"}}.`;
const durISO = (d) => { const m = String(d || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
// Los candidatos de YouTube; null si YouTube no contestó (se reintenta en otra vuelta). Si se acabó la cuota, se cierra el día.
async function buscarVideos(env, p, llave) {
  const q = recorta(String(p.titulo_orig || "").replace(/[^\p{L}\p{N}\s-]/gu, " "), 120);
  let s = null;
  try {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=15&safeSearch=strict&q=${encodeURIComponent(q)}&key=${llave}`, { signal: AbortSignal.timeout(20000) });
    if (r.ok) s = await r.json();
    else {
      const t = await r.text().catch(() => "");
      console.warn("papers: youtube", r.status, /quotaExceeded|dailyLimitExceeded/.test(t) ? "sin cuota" : t.slice(0, 120));
      if (/quotaExceeded|dailyLimitExceeded/.test(t)) await env.DB.prepare("INSERT INTO papers_cuota (dia, busquedas) VALUES (?, ?) ON CONFLICT(dia) DO UPDATE SET busquedas = excluded.busquedas").bind(diaCuota(), VIDEOS_AL_DIA).run();
      return null;
    }
  } catch (e) { console.warn("papers: youtube", e?.name || e); return null; }
  await env.DB.prepare("INSERT INTO papers_cuota (dia, busquedas) VALUES (?, 1) ON CONFLICT(dia) DO UPDATE SET busquedas = busquedas + 1").bind(diaCuota()).run();
  const ids = (s?.items || []).map((x) => x.id?.videoId).filter(Boolean);
  if (!ids.length) return [];
  const v = await pedir(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${ids.join(",")}&key=${llave}`, 20000);
  return (v?.items || []).map((x) => ({ id: x.id, titulo: x.snippet?.title || "", canal: x.snippet?.channelTitle || "", desc: recorta(x.snippet?.description, 300), fecha: (x.snippet?.publishedAt || "").slice(0, 10), seg: durISO(x.contentDetails?.duration), vistas: +x.statistics?.viewCount || 0, idioma: x.snippet?.defaultAudioLanguage || x.snippet?.defaultLanguage || "" }))
    .filter((x) => x.seg >= 45);   // fuera los shorts
}
// Los episodios candidatos del directorio de Apple Podcasts; null si no contestó
async function buscarPodcasts(env, p, d) {
  let claves = []; try { claves = JSON.parse(p.claves || "[]"); } catch {}
  const q = await pedirJSON(env, SIS_BUSCA, `${p.titulo_orig}\n${recorta(d.frase || p.resumen_orig, 300)}\nPalabras clave: ${claves.join(", ")}`, { tokens: 120, ms: 40000 });
  const busquedas = (Array.isArray(q?.podcast) ? q.podcast : []).map((x) => recorta(x, 60)).filter(Boolean).slice(0, 2);
  if (!busquedas.length) return null;
  const vistos = new Set(), eps = []; let contesto = false;
  for (const t of busquedas) {
    const j = await pedir(`https://itunes.apple.com/search?media=podcast&entity=podcastEpisode&limit=10&term=${encodeURIComponent(t)}`, 15000);
    // Apple limita por dirección y la salida de Cloudflare es compartida: si dice que no, se espera un rato antes de volver
    if (!j) { await env.DB.prepare("INSERT INTO papers_cuota (dia, busquedas) VALUES ('apple-espera', ?) ON CONFLICT(dia) DO UPDATE SET busquedas = excluded.busquedas").bind(Date.now() + 20 * 60e3).run(); return null; }
    contesto = true;
    for (const x of j?.results || []) if (x.trackId && x.episodeUrl && !vistos.has(x.trackId)) {
      vistos.add(x.trackId);
      eps.push({ id: x.trackId, titulo: x.trackName || "", show: x.collectionName || "", fecha: (x.releaseDate || "").slice(0, 10), min: Math.round((x.trackTimeMillis || 0) / 60000), desc: recorta(sinEtiquetas(x.description || x.shortDescription || ""), 280), url: x.trackViewUrl || "", audio: x.episodeUrl });
    }
  }
  return contesto ? eps : null;
}
async function mediosDe(env, p, llave, conPodcast) {
  const d = JSON.parse(p.datos || "{}");
  const [vs, eps] = await Promise.all([!p.videos_ok && llave ? buscarVideos(env, p, llave) : null, !p.podcast_ok && conPodcast ? buscarPodcasts(env, p, d) : null]);
  if (!vs && !eps) return;
  let r = null;
  if (vs?.length || eps?.length) r = await pedirJSON(env, SIS_MEDIOS, `PAPER: ${p.titulo_orig}\nEN ESPAÑOL: ${p.titulo || ""}\nDE QUÉ TRATA: ${recorta(d.frase || p.resumen_orig, 500)}\nREVISTA: ${p.revista || ""} · ${p.fecha || ""}\nFIRMAN: ${(JSON.parse(p.lugares || "[]")).join(", ")}\n`
    + `\nVIDEOS:\n` + (vs?.length ? vs.map((x, i) => `${i}|${x.titulo}|canal: ${x.canal}|${x.fecha}|${Math.round(x.seg / 60)} min|${x.vistas} vistas|${x.idioma}|${x.desc}`).join("\n") : "(ninguno)")
    + `\n\nEPISODIOS DE PODCAST:\n` + (eps?.length ? eps.map((x, i) => `${i}|${x.titulo}|programa: ${x.show}|${x.fecha}|${x.min} min|${x.desc}`).join("\n") : "(ninguno)"), { tokens: 900, ms: 90000 });
  const sts = [];
  if (vs) {
    const elegidos = (Array.isArray(r?.videos) ? r.videos : []).filter((x) => Number(x.relevancia) >= 80 && vs[Number(x.n)]).sort((a, b) => b.relevancia - a.relevancia).slice(0, 3)
      .map((x) => { const v = vs[Number(x.n)]; return { id: v.id, titulo: recorta(v.titulo, 160), canal: recorta(v.canal, 80), min: Math.max(1, Math.round(v.seg / 60)), idioma: recorta(x.idioma || v.idioma, 8), porque: recorta(x.porque, 240) }; });
    sts.push(env.DB.prepare("UPDATE papers SET videos = ?, videos_ok = 1 WHERE id = ?").bind(elegidos.length ? JSON.stringify(elegidos) : null, p.id));
  }
  if (eps) {
    const x = r?.podcast, e = x && Number(x.relevancia) >= 85 ? eps[Number(x.n)] : null;
    const pod = e ? { titulo: recorta(e.titulo, 180), show: recorta(e.show, 90), fecha: e.fecha, min: e.min, url: e.url, audio: e.audio, idioma: recorta(x.idioma, 8), porque: recorta(x.porque, 240) } : null;
    sts.push(env.DB.prepare("UPDATE papers SET podcast = ?, podcast_ok = 1 WHERE id = ?").bind(pod ? JSON.stringify(pod) : null, p.id));
  }
  if (sts.length) await env.DB.batch(sts);
}
async function videosPendientes(env, hay) {
  // La llave vive en la bóveda (la 2, porque la 1 está llena); sin llave o sin cuota, solo podcasts
  let llave = "";
  try { llave = typeof env.YOUTUBE_KEY === "string" ? env.YOUTUBE_KEY : env.YOUTUBE_KEY?.get ? await env.YOUTUBE_KEY.get() : env.BOVEDA2 ? await env.BOVEDA2.leer("YOUTUBE_KEY") : ""; } catch {}
  const usadas = (await env.DB.prepare("SELECT busquedas FROM papers_cuota WHERE dia = ?").bind(diaCuota()).first())?.busquedas || 0;
  const cuota = llave ? Math.max(0, VIDEOS_AL_DIA - usadas) : 0;
  const conPodcast = ((await env.DB.prepare("SELECT busquedas FROM papers_cuota WHERE dia = 'apple-espera'").first())?.busquedas || 0) < Date.now();
  const falta = [conPodcast && "podcast_ok = 0", cuota && "videos_ok = 0"].filter(Boolean);
  if (!falta.length) return;
  const ps = (await env.DB.prepare(`SELECT * FROM papers WHERE estado = 'listo' AND canal = 'top' AND (${falta.join(" OR ")}) ORDER BY dia DESC, orden LIMIT ?`).bind(MEDIOS_POR_VUELTA).all()).results;
  let quedan = cuota;
  for (let k = 0; k < ps.length && hay(); k += 3) await Promise.all(ps.slice(k, k + 3).map((p) => {
    const conVideo = !p.videos_ok && quedan > 0; if (conVideo) quedan--;
    return mediosDe(env, p, conVideo ? llave : "", conPodcast).catch((e) => console.warn("papers: medios", p.id, e?.message || e));
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// RLR · 10 · Los autores: quién firma qué, para que cada uno tenga su portal. Sin IA. Solo papers ya explicados (antes
// de explicarse, los de México y los citados cambian de liga).
export const autorSlug = (n) => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 80);
async function indexarAutores(env) {
  const ps = (await env.DB.prepare("SELECT id, autores FROM papers WHERE autores_ok = 0 AND estado <> 'elegido' LIMIT 300").all()).results;
  const sts = [];
  for (const p of ps) {
    let a = []; try { a = JSON.parse(p.autores || "[]"); } catch {}
    a.forEach((n, i) => { const k = autorSlug(n); if (k.length >= 3 && k.includes("-")) sts.push(env.DB.prepare("INSERT OR IGNORE INTO papers_autores (slug, paper, nombre, orden) VALUES (?, ?, ?, ?)").bind(k, p.id, recorta(n, 120), i)); });
    sts.push(env.DB.prepare("UPDATE papers SET autores_ok = 1 WHERE id = ?").bind(p.id));
  }
  for (let k = 0; k < sts.length; k += 100) await env.DB.batch(sts.slice(k, k + 100));
}
