// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Las rondas de levantamiento de capital: de cada noticia que habla de dinero que entra a una empresa (o de un fondo que
// cierra), el editor saca quién levantó, cuánto, cuándo, en qué etapa, quién lo puso y de qué sector es. Se guarda por
// noticia en «rondas_notas»; juntar las notas de la misma ronda (diez medios, un solo levantamiento) se hace al sumar.

import { pedirJSON } from "./ia.js";
import { bajar } from "./fuentes.js";
import { textoDe } from "./articulo.js";

export const SECTORES = ["IA", "Software empresarial", "Fintech y pagos", "Cripto y blockchain", "Salud y biotecnología", "Clima y energía", "Espacio y defensa",
  "Robótica y manufactura", "Chips y hardware", "Ciberseguridad", "Movilidad y autos", "Comercio y consumo", "Educación", "Inmobiliario y construcción",
  "Agro y alimentos", "Logística", "Medios y entretenimiento", "Telecomunicaciones", "Otro"];

const SISTEMA = `Eres analista de capital de riesgo. Te doy una noticia. Devuelve SOLO un objeto JSON con esta forma:
{"tipo":"ronda|fondo|resumen|otro","rondas":[{"empresa":"","pais":"","sector":"","etapa":"","monto":0,"moneda":"USD","fecha":"AAAA-MM-DD","lideres":[""],"inversionistas":[""],"valuacion":0}],"personas":[{"nombre":"","cargo":"","firma":""}]}
- tipo: "ronda" si una o más empresas levantan capital (semilla, serie A/B/C…, deuda de riesgo, ronda estratégica, extensión); "fondo" si un fondo o firma de inversión cierra o lanza un fondo nuevo para invertir; "resumen" si son cifras agregadas de un mercado o de varias rondas sin detalle; "otro" si no trata de levantar capital (compras de empresas, salidas a bolsa, resultados, inversión de un gobierno, inversión de una empresa en su propia planta, etc.). Con "resumen" u "otro", "rondas" va vacío.
- Una entrada por cada ronda o fondo concreto que la noticia describa con nombre. En "fondo", "empresa" es la firma que levanta el fondo y "lideres" va vacío.
- empresa: el nombre propio de la empresa, como se escribe oficialmente (sin «Inc.», «S.A.», «la startup»).
- pais: país sede de la empresa, en español; "" si no se sabe.
- sector: uno de: ${SECTORES.join(", ")}.
- etapa: "Pre-semilla", "Semilla", "Serie A", "Serie B", "Serie C", "Serie D o más", "Deuda", "Estratégica", "Fondo" o "Sin decir".
- monto: la cifra de ESTA ronda como número completo (25 millones = 25000000), en la moneda en que lo dice la nota; 0 si no lo dice. moneda: código ISO (USD, MXN, EUR, GBP, BRL, INR, CNY, JPY, CAD, CHF, COP, CLP, ARS…).
- fecha: la del anuncio de la ronda si la nota la dice; si no, "".
- lideres: los inversionistas que encabezan la ronda. inversionistas: los demás que participan. Nombres oficiales de fondos, firmas o personas, completos y sin abreviar (a16z → Andreessen Horowitz, YC → Y Combinator, GV → GV, Softbank → SoftBank Vision Fund si así lo dice). Nunca inventes: solo los que la nota nombra.
- personas: la gente de los FONDOS o firmas que invierten que la nota nombra (socios, directores, quien habla por el fondo), con su cargo y la firma a la que pertenece, escrita igual que en "lideres" o "inversionistas". No incluyas a los fundadores ni empleados de la empresa que levanta. Vacío si no nombra a nadie.
- valuacion: la valuación que dice la nota tras la ronda (número completo, misma moneda); 0 si no la dice.`;

// v2 (17-dic-2026): además de las rondas, las personas de los fondos que salen en la nota. Las de ronda o fondo con v1 se vuelven a leer.
export const VERSION = 2;
const recorta = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) : s; };
const BUSCA = ["levant", "recaud", "ronda", "serie a", "serie b", "serie c", "series a", "series b", "series c", "raise", "funding", "seed", "capital de riesgo", "venture", "valuaci", "valoraci", "inversionistas", "investors", "fondo de"];
const COINCIDE = BUSCA.map((w) => `lower(a.titulo || ' ' || COALESCE(a.resumen, '') || ' ' || COALESCE(a.titulo_orig, '')) LIKE '%${w}%'`).join(" OR ");

async function textoPara(a) {
  let imp = ""; try { const o = JSON.parse(a.importante || "null"); imp = [...(o?.puntos || []), o?.porque || ""].map((x) => (typeof x === "string" ? x : x?.texto || "")).join("\n"); } catch {}
  let base = [a.titulo_orig, a.desc_orig, a.titulo, a.resumen, imp].filter(Boolean).join("\n");
  // Los inversionistas casi siempre vienen en el cuerpo: si no tenemos lo importante, se lee la nota en su medio
  if (imp.length < 200) { const html = await bajar(a.url, 8000, 1_200_000).catch(() => ""); const t = html ? textoDe(html) : ""; if (t.length > 400) base += "\n\nNOTA:\n" + t; }
  return recorta(base, 7000);
}

async function extraer(env, a) {
  const texto = await textoPara(a);
  const fecha = new Date(a.escrito || a.publicado).toISOString().slice(0, 10);
  const o = await pedirJSON(env, SISTEMA, `MEDIO: ${a.fuente || a.dominio}\nPUBLICADA: ${fecha}\n\n${texto}`, { tokens: 900, ms: 45000, temp: 0.1 }).catch(() => null);
  if (!o || typeof o.tipo !== "string") return false;
  const rondas = (Array.isArray(o.rondas) ? o.rondas : []).filter((r) => r && typeof r.empresa === "string" && r.empresa.trim()).slice(0, 8).map((r) => ({
    empresa: recorta(r.empresa, 80), pais: recorta(r.pais, 40), sector: SECTORES.includes(r.sector) ? r.sector : "Otro", etapa: recorta(r.etapa, 30),
    monto: Number(r.monto) > 0 ? Number(r.monto) : 0, moneda: recorta(r.moneda || "USD", 4).toUpperCase(), fecha: /^\d{4}-\d{2}-\d{2}$/.test(r.fecha || "") ? r.fecha : "",
    lideres: (Array.isArray(r.lideres) ? r.lideres : []).filter((x) => typeof x === "string" && x.trim()).map((x) => recorta(x, 80)).slice(0, 8),
    inversionistas: (Array.isArray(r.inversionistas) ? r.inversionistas : []).filter((x) => typeof x === "string" && x.trim()).map((x) => recorta(x, 80)).slice(0, 25),
    valuacion: Number(r.valuacion) > 0 ? Number(r.valuacion) : 0,
  }));
  const personas = (Array.isArray(o.personas) ? o.personas : []).filter((p) => p && typeof p.nombre === "string" && p.nombre.trim().split(/\s+/).length >= 2 && typeof p.firma === "string" && p.firma.trim())
    .slice(0, 12).map((p) => ({ nombre: recorta(p.nombre, 70), cargo: recorta(p.cargo, 80), firma: recorta(p.firma, 80) }));
  await env.DB.prepare("INSERT OR REPLACE INTO rondas_notas (art, tipo, datos, publicada, creado, version, personas) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(a.id, recorta(o.tipo, 10), JSON.stringify(rondas), fecha, Date.now(), VERSION, JSON.stringify(personas)).run();
  return true;
}

// RLR · cada vuelta del reloj: las noticias de capital que aún no se leen (las nuevas primero), hasta ~4 minutos.
// Solo las de estos días: recorrer también el archivo tomaba 7 segundos y mientras tanto nadie más podía leer la base
export async function leerRondas(env0, cuantas = 480, aLaVez = 24) {
  const gasto = { llamadas: 0, entrada: 0, cache: 0, salida: 0, suplente: 0, usd: 0 }, env = Object.assign(Object.create(env0), { gasto });
  const fin = Date.now() + 230_000;
  let hechas = 0;
  while (hechas < cuantas && Date.now() < fin) {
    const r = await env.DB.prepare(`SELECT a.id, a.url, a.titulo, a.titulo_orig, a.desc_orig, a.resumen, a.importante, a.fuente, a.dominio, a.publicado, a.escrito FROM articulos a
      WHERE a.publicado > ? AND +a.creado > ? AND a.titulo IS NOT NULL AND COALESCE(a.origen, '') NOT LIKE 'archivo:%' AND NOT EXISTS (SELECT 1 FROM rondas_notas x WHERE x.art = a.id AND (x.version >= ${VERSION} OR x.tipo NOT IN ('ronda', 'fondo')))
        AND (EXISTS (SELECT 1 FROM etiquetas e WHERE e.art = a.id AND e.etiqueta = 'levantamiento-capital') OR ${COINCIDE})
      ORDER BY +a.creado DESC LIMIT ?`).bind(Date.now() - 12 * 864e5, Date.now() - 3 * 864e5, aLaVez).all();
    if (!r.results.length) break;
    const n = (await Promise.all(r.results.map((a) => extraer(env, a).catch(() => false)))).filter(Boolean).length;
    if (!n) break;
    hechas += n;
  }
  if (gasto.llamadas) await env0.DB.prepare(`INSERT INTO gasto_etiquetas (dia, notas, llamadas, entrada, cache, salida, usd) VALUES ('rondas ' || date('now', '-6 hours'), ?, ?, ?, ?, ?, ?)
    ON CONFLICT (dia) DO UPDATE SET notas = notas + excluded.notas, llamadas = llamadas + excluded.llamadas, entrada = entrada + excluded.entrada, cache = cache + excluded.cache, salida = salida + excluded.salida, usd = usd + excluded.usd`)
    .bind(hechas, gasto.llamadas, gasto.entrada, gasto.cache, gasto.salida, gasto.usd).run().catch(() => {});
  return hechas;
}
