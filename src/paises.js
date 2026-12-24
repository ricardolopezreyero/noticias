// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El país de cada medio: donde se ESCRIBE la noticia (el país del medio), no el país del que habla. Sale de su dominio
// (.mx, .cn, .com.hk…), de lo que ya sabemos de los medios evaluados y, para los .com, de una sola pregunta al editor.
// Cada persona puede quitar países de su feed (tabla paises_fuera).
import { pedirJSON, horaCara } from "./ia.js";

export const NOMBRE_PAIS = {
  MX: "México", US: "Estados Unidos", ES: "España", AR: "Argentina", CO: "Colombia", CL: "Chile", PE: "Perú", VE: "Venezuela", EC: "Ecuador", GT: "Guatemala",
  CR: "Costa Rica", PA: "Panamá", DO: "República Dominicana", UY: "Uruguay", PY: "Paraguay", BO: "Bolivia", HN: "Honduras", SV: "El Salvador", NI: "Nicaragua",
  CU: "Cuba", PR: "Puerto Rico", BR: "Brasil", CA: "Canadá", GB: "Reino Unido", IE: "Irlanda", FR: "Francia", DE: "Alemania", IT: "Italia", PT: "Portugal",
  NL: "Países Bajos", BE: "Bélgica", CH: "Suiza", AT: "Austria", SE: "Suecia", NO: "Noruega", DK: "Dinamarca", FI: "Finlandia", PL: "Polonia", UA: "Ucrania",
  RU: "Rusia", CZ: "Chequia", GR: "Grecia", TR: "Turquía", IL: "Israel", AE: "Emiratos Árabes", SA: "Arabia Saudita", QA: "Catar", EG: "Egipto", ZA: "Sudáfrica",
  NG: "Nigeria", KE: "Kenia", IN: "India", PK: "Pakistán", CN: "China", HK: "Hong Kong", TW: "Taiwán", SG: "Singapur", JP: "Japón", KR: "Corea del Sur",
  VN: "Vietnam", TH: "Tailandia", MY: "Malasia", ID: "Indonesia", PH: "Filipinas", AU: "Australia", NZ: "Nueva Zelanda", LV: "Letonia", EE: "Estonia", LT: "Lituania",
  RO: "Rumania", HU: "Hungría", RS: "Serbia", HR: "Croacia", LU: "Luxemburgo", MT: "Malta", IR: "Irán", IQ: "Irak", LB: "Líbano", JO: "Jordania",
  BG: "Bulgaria", CY: "Chipre", IS: "Islandia", LI: "Liechtenstein", SI: "Eslovenia", SK: "Eslovaquia", BY: "Bielorrusia", AM: "Armenia", GE: "Georgia", AZ: "Azerbaiyán", KZ: "Kazajistán", UZ: "Uzbekistán",
  BD: "Bangladesh", NP: "Nepal", LK: "Sri Lanka", KH: "Camboya", KW: "Kuwait", OM: "Omán", BH: "Baréin", GH: "Ghana", SN: "Senegal", ET: "Etiopía", TZ: "Tanzania", RW: "Ruanda", MA: "Marruecos", TN: "Túnez", ZW: "Zimbabue",
  JM: "Jamaica", HT: "Haití", BS: "Bahamas", KY: "Islas Caimán", BM: "Bermudas", SC: "Seychelles",
};
// Un país se escribe de varias maneras según la fuente: todas llevan al mismo código y a la misma página (/paises/<slug>)
const OTRAS_FORMAS = { "Emiratos Árabes Unidos": "AE", "EE. UU.": "US", "EE.UU.": "US", "Estados Unidos de América": "US", "República Checa": "CZ", "Inglaterra": "GB", "Arabia Saudí": "SA", "Taiwan": "TW", "Holanda": "NL", "Bangladés": "BD", "Qatar": "QA", "Bahréin": "BH", "Kazajstán": "KZ" };
const POR_NOMBRE = new Map([...Object.entries(NOMBRE_PAIS).map(([cc, n]) => [n, cc]), ...Object.entries(OTRAS_FORMAS)]);
const llanoPais = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const ccDe = (nombre) => POR_NOMBRE.get(String(nombre || "").trim()) || "";
export const nombresPais = (cc) => [...POR_NOMBRE].filter(([, c]) => c === cc).map(([n]) => n);
export const slugPais = (cc) => llanoPais(NOMBRE_PAIS[cc]);
const POR_SLUG = new Map([...POR_NOMBRE].map(([n, cc]) => [llanoPais(n), cc]));
export const ccDeSlug = (s) => POR_SLUG.get(s) || "";
export const ligaPais = (nombre) => { const cc = ccDe(nombre); return cc ? "/paises/" + slugPais(cc) : ""; };
// La bandera es el código del país escrito con letras regionales (🇲🇽, 🇨🇳…)
export const bandera = (cc) => /^[A-Z]{2}$/.test(cc || "") ? String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "";

const TLD = { mx: "MX", es: "ES", ar: "AR", co: "CO", cl: "CL", pe: "PE", ve: "VE", ec: "EC", gt: "GT", cr: "CR", pa: "PA", do: "DO", uy: "UY", py: "PY", bo: "BO",
  hn: "HN", sv: "SV", ni: "NI", cu: "CU", pr: "PR", br: "BR", ca: "CA", uk: "GB", ie: "IE", fr: "FR", de: "DE", it: "IT", pt: "PT", nl: "NL", be: "BE", ch: "CH",
  at: "AT", se: "SE", no: "NO", dk: "DK", fi: "FI", pl: "PL", ua: "UA", ru: "RU", cz: "CZ", gr: "GR", tr: "TR", il: "IL", ae: "AE", sa: "SA", qa: "QA", eg: "EG",
  za: "ZA", ng: "NG", ke: "KE", in: "IN", pk: "PK", cn: "CN", hk: "HK", tw: "TW", sg: "SG", jp: "JP", kr: "KR", vn: "VN", th: "TH", my: "MY", id: "ID", ph: "PH",
  au: "AU", nz: "NZ", lv: "LV", ee: "EE", lt: "LT", ro: "RO", hu: "HU", rs: "RS", hr: "HR", lu: "LU", mt: "MT", ir: "IR", iq: "IQ", lb: "LB", jo: "JO" };
export function paisPorDominio(d) {
  const p = String(d || "").toLowerCase().split(".");
  const t = p[p.length - 1];
  return TLD[t] || "";
}

// El mapa dominio → país, en memoria unos minutos (se usa en cada feed y en cada página)
let mapa = null, cuando = 0;
export async function mapaPaises(env) {
  if (mapa && Date.now() - cuando < 10 * 60e3) return mapa;
  const r = await env.DB.prepare("SELECT dominio, pais FROM medios WHERE pais IS NOT NULL AND pais <> ''").all().catch(() => ({ results: [] }));
  mapa = new Map(r.results.map((x) => [x.dominio, x.pais])); cuando = Date.now();
  return mapa;
}
// El último mapa cargado (las páginas lo usan sin esperar; el fetch lo carga antes de armar cualquier página)
export const mapaYa = () => mapa;
export const paisDe = (m, d) => (d && (m?.get(d) || m?.get(String(d).replace(/^www\./, "")) || paisPorDominio(d))) || "";

// RLR · el reloj (horario barato): a los medios sin país se les pone el suyo. Primero lo seguro (dominio, medios evaluados);
// los .com que quedan se le preguntan al editor de una vez, de 150 en 150, empezando por los que más notas tienen.
const SIS_PAIS = `Te paso una lista de medios de noticias (dominio y nombre). Para cada uno dime el país donde está la redacción del medio: el país desde donde se escribe y publica, no el país del que habla la nota. Usa el código ISO de dos letras ("US", "MX", "CN", "HK", "SG", "GB"…). Si de verdad no lo sabes, pon "". Contesta JSON {"p":{"dominio":"XX",…}}.`;
export async function paisesPendientes(env) {
  if (horaCara()) return 0;
  const db = env.DB;
  const r = await db.prepare("SELECT m.dominio, m.nombre, c.pais AS pc FROM medios m LEFT JOIN medios_candidatos c ON c.dominio = m.dominio WHERE m.pais IS NULL ORDER BY m.total DESC LIMIT 150").all().catch(() => ({ results: [] }));
  if (!r.results.length) return 0;
  const fijo = new Map(), preguntar = [];
  for (const m of r.results) { const p = (m.pc && /^[A-Z]{2}$/.test(m.pc) ? m.pc : "") || paisPorDominio(m.dominio); if (p) fijo.set(m.dominio, p); else preguntar.push(m); }
  if (preguntar.length) {
    const o = await pedirJSON(env, SIS_PAIS, preguntar.map((m) => `${m.dominio} · ${m.nombre || ""}`).join("\n"), { tokens: 60 + preguntar.length * 14, ms: 60000 }).catch(() => null);
    if (!o?.p) return 0;   // se intenta en la siguiente vuelta
    for (const m of preguntar) { const v = String(o.p[m.dominio] || "").toUpperCase(); fijo.set(m.dominio, /^[A-Z]{2}$/.test(v) ? v : ""); }
  }
  const sts = [...fijo].map(([d, p]) => db.prepare("UPDATE medios SET pais = ? WHERE dominio = ?").bind(p, d));
  for (let i = 0; i < sts.length; i += 80) await db.batch(sts.slice(i, i + 80));
  mapa = null;
  return sts.length;
}

// Los países que cada quien quitó de su feed
export async function paisesFuera(env, quien) {
  if (!quien) return [];
  const r = await env.DB.prepare("SELECT paises FROM paises_fuera WHERE quien = ?").bind(quien).first().catch(() => null);
  try { return JSON.parse(r?.paises || "[]").filter((x) => /^[A-Z]{2}$/.test(x)); } catch { return []; }
}
export async function guardarPaisesFuera(env, quien, lista) {
  const l = [...new Set((Array.isArray(lista) ? lista : []).map((x) => String(x).toUpperCase()).filter((x) => /^[A-Z]{2}$/.test(x)))].slice(0, 80);
  await env.DB.prepare("INSERT INTO paises_fuera (quien, paises, cambiado) VALUES (?, ?, ?) ON CONFLICT (quien) DO UPDATE SET paises = excluded.paises, cambiado = excluded.cambiado").bind(quien, JSON.stringify(l), Date.now()).run();
  return l;
}
// Los países que de verdad tenemos en estos días, con cuántas noticias trae cada uno (para el filtro)
let lista = null, listaT = 0;
export async function paisesConNoticias(env) {
  if (lista && Date.now() - listaT < 30 * 60e3) return lista;
  const m = await mapaPaises(env);
  const r = await env.DB.prepare("SELECT dominio, COUNT(*) AS n FROM articulos WHERE titulo IS NOT NULL AND calidad >= 3 AND publicado > ? GROUP BY dominio").bind(Date.now() - 7 * 864e5).all().catch(() => ({ results: [] }));
  const cuenta = new Map();
  for (const x of r.results) { const p = paisDe(m, x.dominio); if (p) cuenta.set(p, (cuenta.get(p) || 0) + x.n); }
  lista = [...cuenta].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).map(([cc, n]) => ({ cc, nombre: NOMBRE_PAIS[cc] || cc, b: bandera(cc), n }));
  listaT = Date.now();
  return lista;
}
