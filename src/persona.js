// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Las etiquetas de cada persona: lo que se nota de lo que lee, guardado para acomodarle todo mejor.
// Clases: tema, subtema, asunto (los temas finos con página), medio y empresa (de qué lee) · enfoque (desde dónde lo lee: dinero, técnica, vida pública, lo que sirve hoy…)
// · tono (buenas noticias o las duras) · ritmo (lee completo, hojea, abre la original, comparte) · momento · formato.
// El enfoque es desde qué ángulo lee, nunca su ideología política ni religiosa: eso no se deduce ni se guarda.
// Se usan en el orden de su lista (index.js), en su buscador (buscar.js) y la persona las ve y las borra en su retrato (lectura.js).
// ─────────────────────────────────────────────────────────────────────────────
import { TEMAS } from "./fuentes.js";
import { ETIQUETAS } from "./etiquetas.js";
import { TEMAS_FINOS, temasDeTexto } from "./temas-finos.js";
import { modeloDe, olvidosDe } from "./aprendizaje.js";
import { PESO } from "./puntaje.js";

const _RLR = "Ricardo López Reyero", _k = "TAG"; // firma de autoría
const DIA = 864e5;
const nombreFino = (e) => (Array.isArray(ETIQUETAS[e]) ? ETIQUETAS[e][0] : ETIQUETAS[e]) || "";

// Desde dónde lee: cada subtema cae en uno o dos ángulos
export const ENFOQUES = {
  dinero: ["Dinero y negocios", "empresas mercados economia levantamiento-capital comercio-aranceles inmobiliario finanzas-personales bitcoin-cripto"],
  tecnica: ["Cómo funciona la tecnología", "ia-modelos chips-computo software-apps ciberseguridad robots telecom celulares-gadgets"],
  ciencia: ["Ciencia y descubrimientos", "investigacion astronomia misiones-espaciales medicina naturaleza-animales historia-arqueologia medio-ambiente energia-limpia"],
  publico: ["Gobierno y vida pública", "politica-mexico justicia seguridad-crimen sistema-salud ia-regulacion petroleo-gas"],
  mundo: ["Lo que pasa en el mundo", "guerras-conflictos politica-internacional estados-unidos migracion desastres"],
  cerca: ["Lo de cerca", "la-laguna estados-municipios servicios-publicos clima-pronostico"],
  practico: ["Lo que sirve hoy", "ia-en-uso compras-ofertas bienestar salud-mental finanzas-personales becas-convocatorias comida viajes-turismo autos autos-electricos"],
  formacion: ["Educación", "educacion-basica universidades becas-convocatorias edtech"],
  ocio: ["Entretenimiento y deporte", "cine-series musica famosos libros-arte videojuegos futbol otros-deportes estilo-de-vida redes-sociales religion"],
};
const TONOS = { buena: "Buenas noticias", mala: "Las noticias duras" }, BASE_TONO = { buena: 0.26, mala: 0.2 };   // lo que hay de cada una en la casa
const RITMOS = { completo: "Lee completo", hojea: "Hojea y sigue", fuente: "Abre la nota original", comparte: "Comparte lo que lee" };
const MOMENTOS = { mañana: "Lee en la mañana", tarde: "Lee en la tarde", noche: "Lee en la noche" };
const FORMATOS = { noticia: "Noticias", historia: "Historias", paper: "Papers", unicornio: "Unicornios" };
export const CLASES = { tema: "Temas", subtema: "Subtemas", asunto: "Asuntos que sigue", empresa: "Empresas", medio: "Medios", enfoque: "Enfoque", tono: "Tono", ritmo: "Ritmo", momento: "Momento", formato: "Formato" };
const nombreDe = (clase, clave, marcas) => clase === "tema" ? TEMAS[clave] || "" : clase === "subtema" ? nombreFino(clave) : clase === "asunto" ? TEMAS_FINOS[clave]?.[0] || "" : clase === "empresa" ? marcas?.get(clave) || "" : clase === "medio" ? clave
  : clase === "enfoque" ? ENFOQUES[clave]?.[0] || "" : clase === "tono" ? TONOS[clave] || "" : clase === "ritmo" ? RITMOS[clave] || "" : clase === "momento" ? MOMENTOS[clave] || "" : clase === "formato" ? FORMATOS[clave] || "" : "";

// De una tabla de (clave → {s, n}) salen las etiquetas: la tasa de cada una frente a la más fuerte, con tope de cuántas
function deMapa(clase, mapa, { k = 8, min = 0.12, mas = 10, menos = 4 } = {}) {
  const l = [...(mapa || [])].map(([clave, v]) => ({ clase, clave, v: v.s / (v.n + k), n: v.n })).filter((x) => x.clave && Math.abs(x.v) >= min);
  const max = Math.max(1e-6, ...l.map((x) => Math.abs(x.v)));
  for (const x of l) x.f = Math.round((100 * x.v) / max);
  return [...l.filter((x) => x.f > 0).sort((a, b) => b.f - a.f).slice(0, mas), ...l.filter((x) => x.f < -20).sort((a, b) => a.f - b.f).slice(0, menos)];
}

// Todo lo que se nota de una persona. Devuelve null si pidió que no se aprenda de ella
export async function etiquetasDe(env, quien, { modelo, ahora = Date.now() } = {}) {
  if (!quien) return null;
  const db = env.DB, ols = await olvidosDe(env, quien);
  if (ols.has("no")) return null;
  const lista = (sql, ...a) => db.prepare(sql).bind(...a).all().then((r) => r.results).catch(() => []);
  const [m, deMarcas, deTono, leidas, horas] = await Promise.all([
    modelo === undefined ? modeloDe(env, quien, ahora) : modelo,
    lista("SELECT m.clave, s.art, s.tipo, s.peso, s.creado FROM senales s JOIN marcas_arts m ON m.art = s.art WHERE s.quien = ? ORDER BY s.creado DESC LIMIT 1500", quien),
    lista("SELECT a.tono, s.art, s.tipo, s.peso, s.titulo, s.creado FROM senales s LEFT JOIN articulos a ON a.id = s.art WHERE s.quien = ? ORDER BY s.creado DESC LIMIT 900", quien),
    lista("SELECT tipo, COUNT(*) AS n, SUM(completa) AS c, SUM(fuente) AS f, SUM(compartio) AS k FROM lecturas WHERE quien = ? AND ms >= 3500 GROUP BY tipo", quien),
    lista("SELECT CAST(strftime('%H', ultima / 1000 - 21600, 'unixepoch') AS INTEGER) AS h, COUNT(*) AS n FROM lecturas WHERE quien = ? AND ms >= 3500 GROUP BY 1", quien),
  ]);
  const out = [];
  if (m && m.n >= 3) {
    out.push(...deMapa("tema", new Map([...m.temas].filter(([k]) => k !== "otros" && TEMAS[k])), { mas: 8 }));
    out.push(...deMapa("subtema", new Map([...m.etiquetas].filter(([k]) => nombreFino(k))), { mas: 14, menos: 6 }));
    out.push(...deMapa("medio", m.medios, { mas: 8, menos: 3 }));
    // El enfoque: lo que suman sus subtemas en cada ángulo
    const ang = new Map();
    for (const [k, [, finos]] of Object.entries(ENFOQUES)) { let s = 0, n = 0; for (const e of finos.split(" ")) { const v = m.etiquetas.get(e); if (v) { s += v.s; n += v.n; } } if (n) ang.set(k, { s, n }); }
    out.push(...deMapa("enfoque", ang, { k: 6, min: 0.1, mas: 5, menos: 2 }));
  }
  // Las empresas: lo que hizo con cada noticia cuenta una vez por empresa, con tope, y lo reciente pesa más
  const porNota = new Map();
  for (const x of deMarcas) {
    if (ols.get("m:" + x.clave) >= (x.creado || 0)) continue;
    const k = x.clave + "|" + x.art, y = porNota.get(k) || { clave: x.clave, p: 0, creado: 0 };
    y.p += x.peso ?? PESO[x.tipo] ?? 0; y.creado = Math.max(y.creado, x.creado || 0); porNota.set(k, y);
  }
  const marcas = new Map();
  for (const y of porNota.values()) { const w = Math.pow(0.5, Math.max(0, ahora - y.creado) / (30 * DIA)), v = marcas.get(y.clave) || { s: 0, n: 0, notas: 0 }; v.s += Math.max(-6, Math.min(6, y.p)) * w; v.n += w; v.notas++; marcas.set(y.clave, v); }
  out.push(...deMapa("empresa", new Map([...marcas].filter(([, v]) => v.notas >= 2 || v.s >= 3)), { k: 3, min: 0.3, mas: 12, menos: 3 }));
  // Los asuntos: los temas finos (con página) de los que hablan los títulos de lo que leyó, guardó o quitó
  const notas = new Map();
  for (const x of deTono) { const y = notas.get(x.art) || { p: 0, creado: 0, titulo: x.titulo, tono: x.tono }; y.p += x.peso ?? PESO[x.tipo] ?? 0; y.creado = Math.max(y.creado, x.creado || 0); notas.set(x.art, y); }
  const asuntos = new Map();
  for (const y of notas.values()) {
    const pts = Math.max(-6, Math.min(6, y.p)); if (Math.abs(pts) < 1) continue;
    const w = Math.pow(0.5, Math.max(0, ahora - y.creado) / (30 * DIA));
    for (const k of temasDeTexto(y.titulo)) { if (ols.get("a:" + k) >= y.creado) continue; const v = asuntos.get(k) || { s: 0, n: 0, notas: 0 }; v.s += pts * w; v.n += w; v.notas++; asuntos.set(k, v); }
  }
  out.push(...deMapa("asunto", new Map([...asuntos].filter(([, v]) => v.notas >= 2 || v.s >= 3)), { k: 3, min: 0.3, mas: 12, menos: 3 }));
  // El tono: cuánto de lo que abre y guarda es bueno o duro, frente a lo que hay
  const tono = { buena: 0, mala: 0, neutra: 0 }; let tt = 0, tn = 0;
  for (const y of notas.values()) { if (y.p <= 0 || !(y.tono in tono)) continue; tono[y.tono] += Math.min(6, y.p); tt += Math.min(6, y.p); tn++; }
  if (tn >= 8) for (const k of ["buena", "mala"]) { const extra = tono[k] / tt - BASE_TONO[k]; if (extra >= 0.12) out.push({ clase: "tono", clave: k, f: Math.min(100, Math.round((100 * extra) / (1 - BASE_TONO[k]))), n: tn }); }
  // El ritmo, el momento y el formato salen de lo que de verdad leyó
  const tot = leidas.reduce((s, x) => s + x.n, 0), suma = (c) => leidas.reduce((s, x) => s + (x[c] || 0), 0);
  if (tot >= 5) {
    const c = suma("c") / tot, f = suma("f") / tot, k = suma("k");
    if (c >= 0.55) out.push({ clase: "ritmo", clave: "completo", f: Math.round(100 * c), n: tot }); else if (c <= 0.2) out.push({ clase: "ritmo", clave: "hojea", f: Math.round(100 * (1 - c)), n: tot });
    if (f >= 0.3) out.push({ clase: "ritmo", clave: "fuente", f: Math.round(100 * f), n: tot });
    if (k >= 2) out.push({ clase: "ritmo", clave: "comparte", f: Math.min(100, Math.round((100 * k) / tot) + 20), n: k });
    const partes = { mañana: 0, tarde: 0, noche: 0 }; for (const x of horas) partes[x.h < 5 || x.h >= 19 ? "noche" : x.h < 12 ? "mañana" : "tarde"] += x.n;
    const [mk, mn] = Object.entries(partes).sort((a, b) => b[1] - a[1])[0]; if (mn >= 5 && mn / tot >= 0.45) out.push({ clase: "momento", clave: mk, f: Math.round((100 * mn) / tot), n: mn });
    for (const x of leidas) if (FORMATOS[x.tipo] && x.tipo !== "noticia" && x.n >= 2 && x.n / tot >= 0.15) out.push({ clase: "formato", clave: x.tipo, f: Math.round((100 * x.n) / tot), n: x.n });
  }
  const claves = out.filter((x) => x.clase === "empresa").map((x) => x.clave);
  const nombres = new Map(claves.length ? (await lista("SELECT clave, nombre FROM marcas_sitios WHERE clave IN (SELECT value FROM json_each(?))", JSON.stringify(claves))).map((x) => [x.clave, x.nombre]) : []);
  return out.map((x) => ({ clase: x.clase, clave: x.clave, nombre: nombreDe(x.clase, x.clave, nombres), f: x.f, n: Math.round((x.n || 0) * 10) / 10 })).filter((x) => x.nombre);
}

// Se guardan completas cada vez: lo que ya no se nota, se va
export async function guardarEtiquetas(env, quien, lista, ahora = Date.now()) {
  const db = env.DB, st = [db.prepare("DELETE FROM persona_etiquetas WHERE quien = ?").bind(quien)], l = (lista || []).slice(0, 96);
  for (let i = 0; i < l.length; i += 16) { const t = l.slice(i, i + 16); st.push(db.prepare("INSERT OR REPLACE INTO persona_etiquetas (quien, clase, clave, fuerza, n, t) VALUES " + t.map(() => "(?, ?, ?, ?, ?, ?)").join(", ")).bind(...t.flatMap((x) => [quien, x.clase, x.clave, x.f, x.n || 0, ahora]))); }
  st.push(db.prepare("INSERT INTO persona_al_dia (quien, t, n) VALUES (?, ?, ?) ON CONFLICT (quien) DO UPDATE SET t = excluded.t, n = excluded.n").bind(quien, ahora, l.length));
  await db.batch(st);
  return l;
}
export const borrarEtiquetas = (env, quien) => env.DB.batch([env.DB.prepare("DELETE FROM persona_etiquetas WHERE quien = ?").bind(quien), env.DB.prepare("DELETE FROM persona_al_dia WHERE quien = ?").bind(quien)]);
export async function ponerEtiquetas(env, quien, o = {}) { const l = await etiquetasDe(env, quien, o); await guardarEtiquetas(env, quien, l || [], o.ahora); return l; }

// El reloj: se rehacen las de quien leyó, guardó o quitó algo desde la última vez (unas cuantas por minuto)
export async function etiquetasAlDia(env, { tope = 6, dias = 3 } = {}) {
  const db = env.DB, ahora = Date.now(), desde = ahora - dias * DIA;
  const r = await db.prepare(`SELECT x.quien AS quien, MAX(x.u) AS u FROM (SELECT quien, MAX(creado) AS u FROM senales WHERE creado > ? GROUP BY quien UNION ALL SELECT quien, MAX(ultima) AS u FROM lecturas WHERE ultima > ? GROUP BY quien) x
    LEFT JOIN persona_al_dia p ON p.quien = x.quien WHERE x.quien <> '' AND (p.t IS NULL OR p.t < x.u) GROUP BY x.quien ORDER BY u DESC LIMIT ?`).bind(desde, desde, tope).all();
  let n = 0;
  for (const x of r.results) { try { await ponerEtiquetas(env, x.quien, { ahora }); n++; } catch (e) { console.warn("etiquetas de persona", e?.message || e); } }
  return n;
}

// Las noticias de estos días que hablan de las empresas que sigue: suben un poco en su lista (art → puntos)
export async function deSusEmpresas(env, quien, desde) {
  if (!quien) return new Map();
  const r = await env.DB.prepare("SELECT m.art AS art, MAX(p.fuerza) AS f FROM persona_etiquetas p JOIN marcas_arts m ON m.clave = p.clave AND m.t > ? WHERE p.quien = ? AND p.clase = 'empresa' AND p.fuerza >= 30 GROUP BY m.art LIMIT 800").bind(desde, quien).all();
  return new Map(r.results.map((x) => [x.art, Math.round(10 + 30 * (x.f / 100)) / 10]));   // de +1 a +4
}

// Lo suyo para el buscador: sus subtemas, empresas y medios con su fuerza (solo lo que le gusta)
export async function susEtiquetas(env, quien) {
  const o = { subtema: new Map(), asunto: new Map(), empresa: new Map(), medio: new Map(), tema: new Map() };
  if (!quien) return o;
  const r = await env.DB.prepare("SELECT clase, clave, fuerza FROM persona_etiquetas WHERE quien = ? AND fuerza > 0 AND clase IN ('subtema', 'asunto', 'empresa', 'medio', 'tema')").bind(quien).all().catch(() => ({ results: [] }));
  for (const x of r.results) o[x.clase].set(x.clave, x.fuerza / 100);
  return o;
}

// Para el tablero privado: qué le gusta a la gente, por clase (cuántas personas llevan cada etiqueta)
export async function etiquetasTablero(env, todos = false) {
  const db = env.DB, G = todos ? "" : "AND e.quien NOT IN (SELECT quien FROM uso_visitas WHERE ajena > 0 AND quien IS NOT NULL)";
  const [r, p] = await Promise.all([
    db.prepare(`SELECT e.clase, e.clave, COUNT(*) AS personas, AVG(e.fuerza) AS f FROM persona_etiquetas e WHERE e.fuerza > 0 ${G} GROUP BY 1, 2 ORDER BY personas DESC, f DESC LIMIT 400`).all(),
    db.prepare(`SELECT COUNT(DISTINCT e.quien) AS n FROM persona_etiquetas e WHERE 1 = 1 ${G}`).first(),
  ]);
  const claves = r.results.filter((x) => x.clase === "empresa").map((x) => x.clave);
  const nombres = new Map(claves.length ? (await db.prepare("SELECT clave, nombre FROM marcas_sitios WHERE clave IN (SELECT value FROM json_each(?))").bind(JSON.stringify(claves)).all()).results.map((x) => [x.clave, x.nombre]) : []);
  const clases = {};
  for (const x of r.results) { const nombre = nombreDe(x.clase, x.clave, nombres); if (!nombre) continue; (clases[x.clase] ||= []).push({ clave: x.clave, nombre, personas: x.personas, f: Math.round(x.f) }); }
  for (const k in clases) clases[k] = clases[k].slice(0, 10);
  return { personas: p?.n || 0, clases };
}
