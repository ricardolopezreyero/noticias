// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Dónde vive la persona: su país y su ciudad. Con eso se buscan los medios y las noticias de cerca,
// el editor sabe qué le toca de cerca, y en el feed lo de su país y su ciudad pesa más.
import { MEDIOS, busqueda } from "./fuentes.js";

// Código → nombre y el idioma en que se busca allá
export const PAISES = {
  MX: ["México", "es"], US: ["Estados Unidos", "en"], ES: ["España", "es"], AR: ["Argentina", "es"], CO: ["Colombia", "es"], CL: ["Chile", "es"],
  PE: ["Perú", "es"], VE: ["Venezuela", "es"], EC: ["Ecuador", "es"], GT: ["Guatemala", "es"], CR: ["Costa Rica", "es"], PA: ["Panamá", "es"],
  DO: ["República Dominicana", "es"], UY: ["Uruguay", "es"], PY: ["Paraguay", "es"], BO: ["Bolivia", "es"], HN: ["Honduras", "es"], SV: ["El Salvador", "es"],
  NI: ["Nicaragua", "es"], CU: ["Cuba", "es"], PR: ["Puerto Rico", "es"], CA: ["Canadá", "en"], GB: ["Reino Unido", "en"], BR: ["Brasil", "es"],
  FR: ["Francia", "es"], DE: ["Alemania", "es"], IT: ["Italia", "es"], PT: ["Portugal", "es"],
};

// Medios del país que se suman a los del catálogo (los de tema «mexico» ya están allá)
const DEL_PAIS = {
  MX: [
    { n: "La Jornada", u: "https://www.jornada.com.mx/rss/edicion.xml", t: "mexico", i: "es" },
    { n: "Infobae · México", u: "https://www.infobae.com/arc/outboundfeeds/rss/category/mexico/?outputType=xml", t: "mexico", i: "es" },
    { n: "El Universal · Estados", u: "https://www.eluniversal.com.mx/arc/outboundfeeds/rss/category/estados/?outputType=xml", t: "mexico", i: "es" },
    { n: "La Razón", u: "https://www.razon.com.mx/arc/outboundfeeds/rss/?outputType=xml", t: "mexico", i: "es" },
    { n: "El Heraldo de México", u: "https://heraldodemexico.com.mx/rss/feed.html?r=4", t: "mexico", i: "es" },
    { n: "El Informador", u: "https://www.informador.mx/rss/ultimas-noticias.xml", t: "mexico", i: "es" },
    { n: "Expansión", u: "https://expansion.mx/rss", t: "negocios", i: "es" },
    { n: "El Economista", u: "https://www.eleconomista.com.mx/rss/ultimas-noticias", t: "negocios", i: "es" },
    { n: "El Financiero", u: "https://www.elfinanciero.com.mx/arc/outboundfeeds/rss/?outputType=xml", t: "negocios", i: "es" },
  ],
};
// El periódico de la ciudad, cuando lo hay (por nombre de ciudad sin acentos)
const DE_LA_CIUDAD = {
  torreon: ["https://www.elsiglodetorreon.com.mx/index.xml"], gomezpalacio: ["https://www.elsiglodetorreon.com.mx/index.xml"], lerdo: ["https://www.elsiglodetorreon.com.mx/index.xml"],
  guadalajara: ["https://www.informador.mx/rss/ultimas-noticias.xml"], zapopan: ["https://www.informador.mx/rss/ultimas-noticias.xml"],
};

export const plano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
const limpio = (t, n) => String(t || "").replace(/[<>"]/g, "").replace(/\s+/g, " ").trim().slice(0, n);

export const nombrePais = (c) => (PAISES[c] ? PAISES[c][0] : "");

// Lo que dice el navegador por la red de dónde viene (solo para proponerlo; la persona lo confirma o lo cambia)
export function sugeridoDe(req) {
  const cf = req.cf || {}, pais = String(cf.country || "").toUpperCase();
  return PAISES[pais] ? { pais, ciudad: limpio(cf.city, 60), region: limpio(cf.region, 60) } : null;
}

export async function lugarDe(env, quien) {
  if (!quien) return null;
  return env.DB.prepare("SELECT pais, ciudad, region FROM lugares WHERE quien = ?").bind(quien).first().catch(() => null);
}

export async function ponerLugar(env, quien, datos, sugerido) {
  const pais = String(datos?.pais || "").toUpperCase();
  if (!PAISES[pais]) return null;
  const ciudad = limpio(datos?.ciudad, 60);
  // El estado se sabe solo si la ciudad es la misma que trae la red
  const region = sugerido && sugerido.pais === pais && plano(sugerido.ciudad) === plano(ciudad) ? sugerido.region : "";
  await env.DB.prepare("INSERT INTO lugares (quien, pais, ciudad, region, cambiado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (quien) DO UPDATE SET pais = excluded.pais, ciudad = excluded.ciudad, region = excluded.region, cambiado = excluded.cambiado")
    .bind(quien, pais, ciudad, region, Date.now()).run();
  return { pais, ciudad, region };
}

// La línea que lee el editor junto con sus gustos
export function conLugar(gustos, l) {
  if (!l?.pais) return gustos;
  const donde = [l.ciudad, l.region, nombrePais(l.pais)].filter(Boolean).join(", ");
  return `${gustos}\n\nDÓNDE VIVE: ${donde}. Lo de su país y, más todavía, lo de su ciudad le importa más: búscalo y súbelo cuando toque sus temas o le afecte directamente.`;
}

// RLR · lo de cerca: los medios de su país y de su ciudad, y búsquedas de sus intereses ahí
export function fuentesDe(l, intereses = []) {
  if (!l?.pais || !PAISES[l.pais]) return [];
  const [nombre, idioma] = PAISES[l.pais], cc = l.pais;
  const medios = [...(DEL_PAIS[l.pais] || []), ...(l.pais === "MX" ? MEDIOS.filter((m) => m.t === "mexico") : [])];
  // RLR · cada fuente dice en qué paso de la recarga va: su país o su ciudad
  const deCiudad = (f) => ({ ...f, e: "ciudad" });
  for (const u of DE_LA_CIUDAD[plano(l.ciudad)] || []) if (!medios.some((m) => m.u === u)) medios.unshift({ n: l.ciudad, u, t: "mexico", i: "es", e: "ciudad" });
  const frases = [], temas = intereses.slice(0, 4);
  if (l.ciudad) {
    frases.push(deCiudad(busqueda(`${l.ciudad} noticias`, idioma, cc)));
    if (l.region) frases.push(deCiudad(busqueda(`${l.region} ${l.ciudad}`, idioma, cc)));
    for (const q of temas.slice(0, 3)) frases.push(deCiudad(busqueda(`${q} ${l.ciudad}`, idioma, cc)));
  }
  for (const q of temas) frases.push(busqueda(`${q} ${nombre}`, idioma, cc));
  frases.push(busqueda(`${nombre} hoy`, idioma, cc));
  // Una búsqueda por cada medio: lo de cerca entra pronto en la búsqueda, sin tapar lo demás
  const cola = [];
  while (medios.length || frases.length) { if (frases.length) cola.push(frases.shift()); if (medios.length) cola.push(medios.shift()); }
  return cola.map((f) => (f.e ? f : { ...f, e: "pais" }));
}

// ¿La noticia es de su ciudad? (el nombre de la ciudad en el título o la ficha)
export function esDeSuCiudad(l, texto) {
  const c = plano(l?.ciudad);
  return c.length >= 4 && plano(texto).includes(c);
}
