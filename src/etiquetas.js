// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Las etiquetas finas: debajo de los 17 temas, de qué trata de verdad cada noticia (una principal y hasta dos más).
// Sirven para saber de qué se escribe en el día a día y para filtrar más cómodo. Las pone el editor (DeepSeek) en tandas,
// las nuevas en cada vuelta del reloj y las viejas hasta que no quede ninguna sin etiqueta.

import { pedirJSON } from "./ia.js";

// slug: [nombre, tema al que pertenece]
export const ETIQUETAS = {
  "guerras-conflictos": ["Guerras y conflictos", "mundo"],
  "politica-internacional": ["Política internacional", "mundo"],
  "estados-unidos": ["Política de Estados Unidos", "mundo"],
  "migracion": ["Migración", "mundo"],
  "desastres": ["Desastres y accidentes", "mundo"],
  "politica-mexico": ["Política en México", "mexico"],
  "seguridad-crimen": ["Seguridad y crimen", "mexico"],
  "justicia": ["Justicia y tribunales", "mexico"],
  "estados-municipios": ["Estados y ciudades", "mexico"],
  "servicios-publicos": ["Servicios y obras públicas", "mexico"],
  "la-laguna": ["Torreón y La Laguna", "mexico"],
  "empresas": ["Empresas", "negocios"],
  "mercados": ["Bolsa y mercados", "negocios"],
  "economia": ["Economía, empleo e inflación", "negocios"],
  "levantamiento-capital": ["Startups y levantamiento de capital", "negocios"],
  "comercio-aranceles": ["Comercio y aranceles", "negocios"],
  "inmobiliario": ["Vivienda e inmobiliario", "negocios"],
  "compras-ofertas": ["Compras, ofertas y precios", "negocios"],
  "finanzas-personales": ["Finanzas personales", "negocios"],
  "celulares-gadgets": ["Celulares y gadgets", "tecnologia"],
  "software-apps": ["Software y apps", "tecnologia"],
  "redes-sociales": ["Redes sociales e internet", "tecnologia"],
  "ciberseguridad": ["Ciberseguridad", "tecnologia"],
  "chips-computo": ["Chips y cómputo", "tecnologia"],
  "telecom": ["Telecomunicaciones", "tecnologia"],
  "robots": ["Robots y automatización", "tecnologia"],
  "ia-modelos": ["Modelos y empresas de IA", "ia"],
  "ia-en-uso": ["La IA en el trabajo y la vida", "ia"],
  "ia-regulacion": ["Reglas, riesgos y ética de la IA", "ia"],
  "investigacion": ["Investigación científica", "ciencia"],
  "medio-ambiente": ["Medio ambiente y clima", "ciencia"],
  "naturaleza-animales": ["Naturaleza y animales", "ciencia"],
  "historia-arqueologia": ["Historia y arqueología", "ciencia"],
  "misiones-espaciales": ["Misiones y cohetes", "espacio"],
  "astronomia": ["Astronomía", "espacio"],
  "medicina": ["Medicina y enfermedades", "salud"],
  "bienestar": ["Nutrición y bienestar", "salud"],
  "salud-mental": ["Salud mental", "salud"],
  "sistema-salud": ["Sistema de salud", "salud"],
  "energia-limpia": ["Energía limpia", "energia"],
  "petroleo-gas": ["Petróleo, gas y luz", "energia"],
  "educacion-basica": ["Educación básica", "educacion"],
  "universidades": ["Universidades", "educacion"],
  "becas-convocatorias": ["Becas y convocatorias", "educacion"],
  "edtech": ["Tecnología educativa", "educacion"],
  "futbol": ["Futbol", "deportes"],
  "otros-deportes": ["Otros deportes", "deportes"],
  "cine-series": ["Cine y series", "cultura"],
  "musica": ["Música", "cultura"],
  "famosos": ["Famosos y espectáculos", "cultura"],
  "libros-arte": ["Libros, arte y museos", "cultura"],
  "comida": ["Comida y restaurantes", "cultura"],
  "estilo-de-vida": ["Estilo de vida y curiosidades", "cultura"],
  "religion": ["Religión", "cultura"],
  "viajes-turismo": ["Viajes y turismo", "cultura"],
  "autos-electricos": ["Autos eléctricos", "autos"],
  "autos": ["Autos", "autos"],
  "bitcoin-cripto": ["Bitcoin y cripto", "bitcoin"],
  "videojuegos": ["Videojuegos", "juegos"],
  "clima-pronostico": ["Pronóstico del clima", "otros"],
};
const LISTA = Object.entries(ETIQUETAS).map(([k, [n]]) => `${k} (${n})`).join("; ");
const SISTEMA = `Eres el editor de un archivo de noticias. Le pones a cada noticia las etiquetas de lo que de verdad trata, SOLO de esta lista (usa el slug exacto, lo que va antes del paréntesis): ${LISTA}.
Devuelve SOLO un objeto JSON con esta forma: {"e":[[0,"slug"],[1,"slug","slug"]]}: por cada noticia, su número y de 1 a 3 slugs, el principal primero. Sin saltarte ninguna.
- La principal es de qué trata sobre todo (una nota de una startup de IA que levanta capital: levantamiento-capital, ia-modelos).
- Agrega otra solo si de verdad también trata de eso. Ofertas, descuentos y «el mejor precio de…» van en compras-ofertas. Horóscopos, trucos de casa y curiosidades en estilo-de-vida.`;

const recorta = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) : s; };
const POR_LLAMADA = 50, A_LA_VEZ = 24;

async function etiquetarTanda(env, notas) {
  const usuario = notas.map((a, i) => `${i}. ${recorta(a.titulo, 160)} — ${recorta(a.resumen, 170)}`).join("\n");
  const o = await pedirJSON(env, SISTEMA, usuario, { tokens: 1400, ms: 45000, temp: 0.1 }).catch(() => null);
  if (!Array.isArray(o?.e)) return 0;
  const db = env.DB, qs = [];
  for (const fila of o.e) {
    if (!Array.isArray(fila)) continue;
    const a = notas[Number(fila[0])];
    const ets = [...new Set(fila.slice(1).filter((x) => typeof x === "string" && ETIQUETAS[x]))].slice(0, 3);
    if (!a || !ets.length) continue;
    qs.push(db.prepare("UPDATE articulos SET etiquetas = ? WHERE id = ?").bind(ets.join(","), a.id));
    qs.push(db.prepare("DELETE FROM etiquetas WHERE art = ?").bind(a.id));
    ets.forEach((e, k) => qs.push(db.prepare("INSERT OR IGNORE INTO etiquetas (art, etiqueta, orden) VALUES (?, ?, ?)").bind(a.id, e, k)));
  }
  // Las que el editor dejó sin etiqueta válida quedan en «» (ya se intentó) para no pedirlas una y otra vez
  const hechas = new Set(o.e.filter((f) => Array.isArray(f) && f.slice(1).some((x) => ETIQUETAS[x])).map((f) => Number(f[0])));
  notas.forEach((a, i) => { if (!hechas.has(i)) qs.push(db.prepare("UPDATE articulos SET etiquetas = '' WHERE id = ? AND etiquetas IS NULL").bind(a.id)); });
  for (let i = 0; i < qs.length; i += 90) await db.batch(qs.slice(i, i + 90));
  return qs.length ? o.e.length : 0;
}

// RLR · cada vuelta del reloj: las que no tienen etiqueta, las más nuevas primero (hasta `cuantas` y sin pasarse de ~4 min)
export async function etiquetarPendientes(env0, cuantas = 3600) {
  const gasto = { llamadas: 0, entrada: 0, cache: 0, salida: 0, suplente: 0, usd: 0 }, env = Object.assign(Object.create(env0), { gasto });
  const fin = Date.now() + 240_000;
  let hechas = 0;
  while (hechas < cuantas && Date.now() < fin) {
    const r = await env.DB.prepare("SELECT id, titulo, resumen FROM articulos WHERE etiquetas IS NULL AND titulo IS NOT NULL ORDER BY creado DESC LIMIT ?").bind(POR_LLAMADA * A_LA_VEZ).all();
    if (!r.results.length) break;
    const tandas = [];
    for (let i = 0; i < r.results.length; i += POR_LLAMADA) tandas.push(r.results.slice(i, i + POR_LLAMADA));
    const n = (await Promise.all(tandas.map((t) => etiquetarTanda(env, t).catch(() => 0)))).reduce((a, b) => a + b, 0);
    if (!n) break;   // el editor no contestó: se sigue en la siguiente vuelta
    hechas += n;
  }
  if (gasto.llamadas) await env0.DB.prepare(`INSERT INTO gasto_etiquetas (dia, notas, llamadas, entrada, cache, salida, usd) VALUES (date('now', '-6 hours'), ?, ?, ?, ?, ?, ?)
    ON CONFLICT (dia) DO UPDATE SET notas = notas + excluded.notas, llamadas = llamadas + excluded.llamadas, entrada = entrada + excluded.entrada, cache = cache + excluded.cache, salida = salida + excluded.salida, usd = usd + excluded.usd`)
    .bind(hechas, gasto.llamadas, gasto.entrada, gasto.cache, gasto.salida, gasto.usd).run().catch(() => {});
  return hechas;
}
