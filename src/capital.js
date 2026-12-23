// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Capital: de lo que el editor sacó de cada noticia (src/rondas.js) se arman las RONDAS, cada una una sola vez aunque la
// publiquen diez medios (misma empresa, monto parecido y fechas cercanas), y los FONDOS que las ponen, con sus cifras.
// Corre solo en cada vuelta del reloj: una nota nueva de capital cae en su ronda (o abre una) y su fondo se actualiza.
// Los fondos nuevos se investigan solos: su sitio (comprobado entrando), su LinkedIn y X (las ligas que el propio sitio publica)
// y quién lo encabeza (solo si su nombre aparece en el sitio). Lo que no se puede comprobar, se deja en blanco.

import { pedirJSON } from "./ia.js";
import { bajar } from "./fuentes.js";

const INICIO = "2026-11-01";   // antes de esto el almacén tiene notas sueltas y viejas: no se cuentan
// Tipos de cambio a dólares de referencia (diciembre 2026)
export const TC = { USD: 1, MXN: 1 / 18.2, EUR: 1.08, GBP: 1.27, BRL: 0.18, INR: 0.0118, CNY: 0.138, JPY: 0.0067, CAD: 0.72, CHF: 1.13, COP: 0.00025, CLP: 0.00105, ARS: 0.001,
  AUD: 0.65, KRW: 0.00071, SGD: 0.75, ILS: 0.27, SEK: 0.095, HKD: 0.128, NOK: 0.092, DKK: 0.145, PLN: 0.25, AED: 0.272, SAR: 0.267, NGN: 0.00065, KES: 0.0077, ZAR: 0.055,
  PEN: 0.27, IDR: 0.000062, TWD: 0.031, NZD: 0.6, TRY: 0.029, EGP: 0.02, PHP: 0.017, VND: 0.00004, THB: 0.029, MYR: 0.22, CZK: 0.043, HUF: 0.0027, UYU: 0.025 };

export const SECTOR_SLUG = { "IA": "ia", "Software empresarial": "software", "Fintech y pagos": "fintech", "Cripto y blockchain": "cripto", "Salud y biotecnología": "salud",
  "Clima y energía": "clima", "Espacio y defensa": "espacio", "Robótica y manufactura": "robotica", "Chips y hardware": "chips", "Ciberseguridad": "ciberseguridad",
  "Movilidad y autos": "movilidad", "Comercio y consumo": "comercio", "Educación": "educacion", "Inmobiliario y construcción": "inmobiliario", "Agro y alimentos": "agro",
  "Logística": "logistica", "Medios y entretenimiento": "medios", "Telecomunicaciones": "telecom", "Otro": "otro" };

const sinAcentos = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
export function llaveEmpresa(n) {
  let k = sinAcentos(n).toLowerCase();
  k = k.replace(/\b(inc|incorporated|corp|corporation|ltd|limited|llc|s\.?a\.?(\s?de\s?c\.?v\.?)?|sapi|gmbh|ag|plc|co|company|technologies|technology|labs?|holdings?|ai|robotics|therapeutics|bio)\b\.?/g, " ");
  return k.replace(/[^a-z0-9]/g, "");
}
const VACIOS = new Set(["capital", "ventures", "venture", "partners", "management", "fund", "funds", "the", "llc", "lp", "inc", "group", "investments", "investment", "advisors", "asset", "vc", "co", "holdings", "fondo", "de", "y", "and", "global"]);
const ALIAS = { "a16z": "andreessen horowitz", "andreessen horowitz a16z": "andreessen horowitz", "yc": "y combinator", "gc": "general catalyst", "kpcb": "kleiner perkins",
  "softbank vision": "softbank", "softbank group": "softbank", "softbank vision fund 2": "softbank", "google ventures": "gv", "nvidia nventures": "nvidia", "nventures": "nvidia",
  "microsoft m12": "microsoft", "m12": "microsoft", "salesforce ventures": "salesforce", "intel capital": "intel", "amazon alexa fund": "amazon", "amazon industrial innovation fund": "amazon",
  "sequoia capital": "sequoia", "sequoia china": "sequoia", "tiger global management": "tiger global", "nea": "new enterprise associates", "peak xv partners": "peak xv",
  "lightspeed venture partners": "lightspeed", "lsvp": "lightspeed", "iconiq growth": "iconiq", "iconiq capital": "iconiq", "bvp": "bessemer", "bessemer venture partners": "bessemer", "avenir growth": "avenir", "avenir growth capital": "avenir" };
export function llaveFondo(n) {
  let k = sinAcentos(n).toLowerCase().replace(/&/g, " and ").replace(/\(.*?\)/g, " ").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).join(" ");
  if (ALIAS[k]) k = ALIAS[k];
  const k2 = k.split(" ").filter((w) => !VACIOS.has(w)).join(" ") || k;
  return ALIAS[k2] || k2;
}
const NO_INVERSIONISTA = /^(otros|others|inversionistas?|investors?|existing investors|inversionistas existentes|varios|angel investors|business angels|inversionistas [aá]ngeles?|inversionistas [aá]ngel|family offices|undisclosed|no revelados?)$/i;
const NEGOCIA = /\b(busca|buscan|negocia|negocian|negociaci|planea|en pl[aá]ticas|en conversaciones|conversaciones para|podr[ií]a|estar[ií]a|explora|prepara una ronda|seeks?|in talks|considering|plans? to raise|looking to raise|aims? to raise|eyes?)\b/i;
const CIERRA = /\b(recaud|levant|cierr|obtien|consigu|capt|asegur|suma|raises?d?|secures?d?|closes?d?|lands?)/i;
const slug = (s) => sinAcentos(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "fondo";
const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(Date.parse(s));
const dias = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
const parecido = (a, b) => {   // Dice sobre pares de letras: «prepia» y «preapia» se parecen 0.8
  const pares = (s) => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const p = s.slice(i, i + 2); m.set(p, (m.get(p) || 0) + 1); } return m; };
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const A = pares(a), B = pares(b); let comun = 0;
  for (const [p, n] of A) comun += Math.min(n, B.get(p) || 0);
  return (2 * comun) / (a.length - 1 + b.length - 1);
};
const mediana = (xs) => { xs = xs.filter((x) => x > 0).sort((a, b) => a - b); if (!xs.length) return 0; const m = xs.length >> 1; return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2; };
const moda = (xs, vacio) => { const c = new Map(); for (const x of xs) if (x && x !== vacio) c.set(x, (c.get(x) || 0) + 1); let mejor = "", n = 0; for (const [k, v] of c) if (v > n) { mejor = k; n = v; } return mejor; };
const lista = (s) => { try { const x = JSON.parse(s || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };

// RLR · las notas que el editor ya leyó y aún no entran a su ronda
export async function agruparRondas(env, tope = 400) {
  const db = env.DB;
  const r = await db.prepare(`SELECT r.art, r.tipo, r.datos, r.publicada, r.personas, a.titulo FROM rondas_notas r JOIN articulos a ON a.id = r.art WHERE r.agrupada IS NULL ORDER BY r.publicada, r.creado LIMIT ?`).bind(tope).all();
  if (!r.results.length) return 0;
  const tocadas = new Set(), ahora = Date.now();
  for (const n of r.results) {
    // Lo que esta nota decía antes (si se volvió a leer) se quita, y sus rondas se recalculan
    const antes = await db.prepare("SELECT DISTINCT ronda FROM ronda_notas WHERE art = ?").bind(n.art).all();
    antes.results.forEach((x) => tocadas.add(x.ronda));
    await db.batch([db.prepare("DELETE FROM ronda_notas WHERE art = ?").bind(n.art), db.prepare("DELETE FROM capital_personas WHERE art = ?").bind(n.art)]);
    const datos = lista(n.datos), fp = n.publicada;
    if ((n.tipo === "ronda" || n.tipo === "fondo") && esFecha(fp) && fp >= INICIO && !(NEGOCIA.test(n.titulo || "") && !CIERRA.test(n.titulo || ""))) {
      const llavesNota = new Set();
      for (let i = 0; i < datos.length; i++) {
        const x = datos[i], k = llaveEmpresa(x.empresa);
        if (!k) continue;
        const propia = esFecha(x.fecha) && dias(x.fecha, fp) <= 60;   // la fecha de la ronda, si es de estos días
        if (datos.length >= 3 && !propia) continue;   // en un repaso de varias rondas, la que no trae fecha propia puede ser vieja
        let usd = x.monto > 0 ? x.monto * (TC[x.moneda] || 0) : 0; if (usd > 60e9) usd = 0;
        const f = propia ? x.fecha : fp;
        if (f < INICIO) continue;
        const val = x.valuacion > 0 ? x.valuacion * (TC[x.moneda] || 0) : 0;
        // ¿Ya existe esta ronda? Misma empresa a ±30 días y monto parecido; o nombre casi igual, mismo monto y ±10 días
        const cand = (await db.prepare("SELECT id, llave, usd, fecha FROM rondas WHERE tipo = ? AND fecha BETWEEN date(?, '-30 days') AND date(?, '+30 days')").bind(n.tipo, f, f).all()).results;
        const igual = (c) => c.llave === k && (!usd || !c.usd || Math.abs(usd - c.usd) / Math.max(usd, c.usd) <= 0.25);
        const casi = (c) => usd && c.usd && Math.abs(usd - c.usd) / Math.max(usd, c.usd) <= 0.05 && dias(c.fecha, f) <= 10 &&
          (parecido(c.llave, k) >= 0.8 || (Math.min(c.llave.length, k.length) >= 4 && (c.llave.includes(k) || k.includes(c.llave))));
        let id = (cand.find(igual) || cand.find(casi))?.id;
        if (!id) id = (await db.prepare("INSERT INTO rondas (tipo, empresa, llave, usd, fecha, cambiado) VALUES (?, ?, ?, ?, ?, ?) RETURNING id").bind(n.tipo, x.empresa, k, usd, f, ahora).first()).id;
        const lid = (x.lideres || []).filter((y) => !NO_INVERSIONISTA.test(y.trim())), inv = (x.inversionistas || []).filter((y) => !NO_INVERSIONISTA.test(y.trim()));
        [...lid, ...inv].forEach((y) => llavesNota.add(llaveFondo(y)));
        if (n.tipo === "fondo") llavesNota.add(llaveFondo(x.empresa));
        await db.prepare("INSERT OR REPLACE INTO ronda_notas (ronda, art, idx, empresa, pais, sector, etapa, usd, monto_orig, valuacion_usd, fecha, lideres, inversionistas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(id, n.art, i, x.empresa, x.pais || "", x.sector || "Otro", x.etapa || "", usd, x.monto ? `${Math.round(x.monto).toLocaleString("en-US")} ${x.moneda}` : "", val, f, JSON.stringify(lid), JSON.stringify(inv)).run();
        tocadas.add(id);
      }
      // Las personas de los fondos que nombra la nota (solo si su firma es una de las que invierten aquí)
      const pers = lista(n.personas).filter((p) => llavesNota.has(llaveFondo(p.firma)));
      for (const p of pers) await db.prepare("INSERT OR IGNORE INTO capital_personas (fondo, nombre, cargo, art) SELECT id, ?, ?, ? FROM fondos WHERE llave = ?").bind(p.nombre, p.cargo || "", n.art, llaveFondo(p.firma)).run().catch(() => {});
    }
    await db.prepare("UPDATE rondas_notas SET agrupada = ? WHERE art = ?").bind(ahora, n.art).run();
  }
  const fondos = await recalcularRondas(env, [...tocadas]);
  await recalcularFondos(env, fondos);
  await personasPendientes(env);
  return r.results.length;
}

// Cada ronda tocada se rehace con lo que dicen todas sus notas; sus fondos y menciones también
async function recalcularRondas(env, ids) {
  const db = env.DB, fondos = new Set();
  for (const id of ids) {
    const notas = (await db.prepare("SELECT * FROM ronda_notas WHERE ronda = ?").bind(id).all()).results;
    const viejos = (await db.prepare("SELECT fondo FROM ronda_fondos WHERE ronda = ?").bind(id).all()).results;
    viejos.forEach((x) => fondos.add(x.fondo));
    const borrar = [db.prepare("DELETE FROM ronda_fondos WHERE ronda = ?").bind(id), db.prepare("DELETE FROM fondo_menciones WHERE ronda = ?").bind(id)];
    if (!notas.length) { await db.batch([...borrar, db.prepare("DELETE FROM rondas WHERE id = ?").bind(id)]); continue; }
    const ronda = await db.prepare("SELECT tipo FROM rondas WHERE id = ?").bind(id).first();
    const arts = new Set(notas.map((x) => x.art));
    const fechas = notas.map((x) => x.fecha).filter(esFecha).sort();
    const vals = notas.map((x) => x.valuacion_usd).filter((v) => v > 0);
    const ops = [...borrar, db.prepare("UPDATE rondas SET empresa = ?, pais = ?, sector = ?, etapa = ?, usd = ?, monto_orig = ?, valuacion_usd = ?, fecha = ?, notas = ?, cambiado = ? WHERE id = ?")
      .bind(moda(notas.map((x) => x.empresa)), moda(notas.map((x) => x.pais)), moda(notas.map((x) => x.sector), "Otro") || "Otro", moda(notas.map((x) => x.etapa), "Sin decir") || "Sin decir",
        mediana(notas.map((x) => x.usd)), moda(notas.map((x) => x.monto_orig)), mediana(vals), fechas[0], arts.size, Date.now(), id)];
    // Quién entró: el que encabeza en alguna nota, encabeza
    const rol = new Map(), nombres = new Map(), menciones = [];
    const ver = (nombre, lidera, art) => { const k = llaveFondo(nombre); if (!k) return; rol.set(k, Math.max(rol.get(k) ?? 0, lidera)); const c = nombres.get(k) || new Map(); c.set(nombre.trim(), (c.get(nombre.trim()) || 0) + 1); nombres.set(k, c); menciones.push([k, art]); };
    for (const x of notas) { lista(x.lideres).forEach((y) => ver(y, 1, x.art)); lista(x.inversionistas).forEach((y) => ver(y, 0, x.art)); }
    if (ronda.tipo === "fondo") for (const x of notas) ver(x.empresa, 2, x.art);
    for (const [k, c] of nombres) {
      const nombre = [...c.entries()].sort((a, b) => b[1] - a[1])[0][0];
      ops.push(db.prepare("INSERT OR IGNORE INTO fondos (id, llave, nombre) VALUES (?, ?, ?)").bind(slug(nombre) + (await idOcupado(db, slug(nombre), k) ? "-" + slug(k) : ""), k, nombre));
    }
    await db.batch(ops);
    const ids2 = new Map((await db.prepare(`SELECT id, llave FROM fondos WHERE llave IN (${[...rol.keys()].map(() => "?").join(",") || "''"})`).bind(...rol.keys()).all()).results.map((x) => [x.llave, x.id]));
    const ops2 = [];
    for (const [k, l] of rol) if (ids2.get(k)) { fondos.add(ids2.get(k)); ops2.push(db.prepare("INSERT OR REPLACE INTO ronda_fondos (ronda, fondo, lidera) VALUES (?, ?, ?)").bind(id, ids2.get(k), l)); }
    for (const [k, art] of menciones) if (ids2.get(k)) ops2.push(db.prepare("INSERT OR IGNORE INTO fondo_menciones (fondo, art, ronda) VALUES (?, ?, ?)").bind(ids2.get(k), art, id));
    for (let i = 0; i < ops2.length; i += 80) await db.batch(ops2.slice(i, i + 80));
  }
  return [...fondos];
}
// Dos fondos distintos con el mismo nombre para la liga (raro): el segundo lleva su llave
const idOcupado = async (db, id, llave) => { const x = await db.prepare("SELECT llave FROM fondos WHERE id = ?").bind(id).first(); return !!x && x.llave !== llave; };

async function recalcularFondos(env, ids) {
  const db = env.DB;
  for (let i = 0; i < ids.length; i += 60) {
    const parte = ids.slice(i, i + 60), q = parte.map(() => "?").join(",");
    await db.prepare(`UPDATE fondos SET
      rondas = (SELECT COUNT(*) FROM ronda_fondos rf JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = fondos.id AND r.tipo = 'ronda'),
      lidera = (SELECT COUNT(*) FROM ronda_fondos rf JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = fondos.id AND r.tipo = 'ronda' AND rf.lidera = 1),
      propios = (SELECT COUNT(*) FROM ronda_fondos rf JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = fondos.id AND r.tipo = 'fondo' AND rf.lidera = 2),
      usd = (SELECT COALESCE(SUM(r.usd), 0) FROM ronda_fondos rf JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = fondos.id AND r.tipo = 'ronda'),
      usd_lidera = (SELECT COALESCE(SUM(r.usd), 0) FROM ronda_fondos rf JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = fondos.id AND r.tipo = 'ronda' AND rf.lidera = 1),
      notas = (SELECT COUNT(DISTINCT art) FROM fondo_menciones m WHERE m.fondo = fondos.id),
      ultima = (SELECT MAX(r.fecha) FROM ronda_fondos rf JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = fondos.id)
      WHERE id IN (${q})`).bind(...parte).run();
  }
}

// Las personas que llegaron antes que su fondo existiera: se vuelven a intentar
async function personasPendientes(env) {
  const db = env.DB;
  const r = (await db.prepare("SELECT r.art, r.personas FROM rondas_notas r WHERE r.personas IS NOT NULL AND r.personas <> '[]' AND r.tipo IN ('ronda','fondo') AND NOT EXISTS (SELECT 1 FROM capital_personas p WHERE p.art = r.art) LIMIT 200").all()).results;
  for (const n of r) {
    const enNota = new Set((await db.prepare("SELECT DISTINCT fondo FROM fondo_menciones WHERE art = ?").bind(n.art).all()).results.map((x) => x.fondo));
    for (const p of lista(n.personas)) {
      const f = await db.prepare("SELECT id FROM fondos WHERE llave = ?").bind(llaveFondo(p.firma)).first();
      if (f && enNota.has(f.id)) await db.prepare("INSERT OR IGNORE INTO capital_personas (fondo, nombre, cargo, art) VALUES (?, ?, ?, ?)").bind(f.id, p.nombre, p.cargo || "", n.art).run();
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// RLR · Investigar un fondo nuevo. El editor propone su sitio; se entra a comprobarlo (que el nombre aparezca en la página).
// Del propio sitio salen su LinkedIn y su X (las ligas que publica), su descripción (la que el sitio da de sí mismo) y,
// si el editor sabe quién lo encabeza, solo se guarda cuando ese nombre aparece en el sitio.
const SISTEMA_FONDO = `Eres analista de capital de riesgo. Te doy el nombre de un fondo, firma o persona que invierte en startups, con las rondas en que aparece. Devuelve SOLO JSON:
{"sitio":"https://...","tipo":"Fondo de capital de riesgo|Aceleradora|Corporativo|Banco o gestora de inversiones|Persona (inversionista ángel)|Red de ángeles","promotor":"","promotor_cargo":"","sede":"Ciudad, País","fundado":0}
- sitio: su página oficial (la raíz). "" si no la sabes con seguridad. Nunca inventes una dirección.
- promotor: su fundador o quien lo encabeza hoy; cargo en español. "" si no sabes.
- sede en español. fundado: año o 0.`;
const SISTEMA_DESC = `Escribe en español UNA oración de máximo 30 palabras sobre en qué invierte esta firma y en qué etapa, a partir SOLO del texto de su propio sitio. Sin adjetivos de venta. Devuelve JSON {"descripcion":""}; "" si el texto no lo dice.`;

const textoPlano = (html) => String(html || "").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ");
const metaDe = (html, n) => (html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${n}["'][^>]+content=["']([^"']{10,400})`, "i")) || html.match(new RegExp(`<meta[^>]+content=["']([^"']{10,400})["'][^>]+(?:name|property)=["']${n}["']`, "i")) || [])[1] || "";
const ligaDe = (html, re) => { const m = html.match(re); return m ? m[0].replace(/["'<>\s].*$/, "").replace(/\/+$/, "") : ""; };

export const INVESTIGAR = true;
export async function investigarFondos(env0, cuantos = 6) {
  if (!INVESTIGAR) return 0;
  const gasto = { llamadas: 0, entrada: 0, cache: 0, salida: 0, suplente: 0, usd: 0 }, env = Object.assign(Object.create(env0), { gasto }), db = env.DB;
  const r = (await db.prepare("SELECT id, nombre, llave FROM fondos WHERE investigado IS NULL AND (rondas >= 2 OR notas >= 3 OR propios >= 1) ORDER BY rondas DESC, notas DESC LIMIT ?").bind(cuantos).all()).results;
  for (const f of r) {
    const contexto = (await db.prepare("SELECT r.empresa, r.sector, r.fecha FROM ronda_fondos rf JOIN rondas r ON r.id = rf.ronda WHERE rf.fondo = ? ORDER BY r.fecha DESC LIMIT 6").bind(f.id).all()).results.map((x) => `${x.empresa} (${x.sector}, ${x.fecha})`).join("; ");
    const o = await pedirJSON(env, SISTEMA_FONDO, `NOMBRE: ${f.nombre}\nRONDAS: ${contexto}`, { tokens: 300, ms: 30000, temp: 0 }).catch(() => null) || {};
    const datos = { sitio: "", linkedin: "", x: "", promotor: "", promotor_cargo: "", tipo: typeof o.tipo === "string" ? o.tipo.slice(0, 40) : "", sede: typeof o.sede === "string" ? o.sede.slice(0, 60) : "", fundado: o.fundado > 1800 && o.fundado < 2030 ? Math.round(o.fundado) : null, descripcion: "" };
    if (typeof o.sitio === "string" && /^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(o.sitio)) {
      const base = o.sitio.match(/^https?:\/\/[^/]+/i)[0];
      const html = await bajar(base, 9000, 800_000).catch(() => "");
      const palabras = sinAcentos(f.nombre).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !VACIOS.has(w));
      const plano = sinAcentos(textoPlano(html)).toLowerCase();
      if (html && palabras.length && palabras.every((w) => plano.includes(w) || base.toLowerCase().includes(w))) {
        datos.sitio = base;
        datos.linkedin = ligaDe(html, /https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/(?:company|school|in)\/[A-Za-z0-9_%-]+/i);
        datos.x = ligaDe(html, /https?:\/\/(?:www\.)?(?:x|twitter)\.com\/(?!intent|share|home)[A-Za-z0-9_]{2,30}/i);
        if (typeof o.promotor === "string" && o.promotor.split(" ").length >= 2) {
          const extra = plano.includes(sinAcentos(o.promotor).toLowerCase()) ? plano : sinAcentos(textoPlano(await bajar(base + "/team", 9000, 800_000).catch(() => "") + " " + await bajar(base + "/about", 9000, 800_000).catch(() => ""))).toLowerCase();
          if (extra.includes(sinAcentos(o.promotor).toLowerCase())) { datos.promotor = o.promotor.slice(0, 70); datos.promotor_cargo = String(o.promotor_cargo || "").slice(0, 80); }
        }
        const suyo = [metaDe(html, "description"), metaDe(html, "og:description"), textoPlano(html).slice(0, 1500)].filter(Boolean).join("\n");
        const d = await pedirJSON(env, SISTEMA_DESC, `FIRMA: ${f.nombre}\nTEXTO DE SU SITIO:\n${suyo}`, { tokens: 120, ms: 20000, temp: 0.1 }).catch(() => null);
        if (d && typeof d.descripcion === "string") datos.descripcion = d.descripcion.slice(0, 260);
      }
    }
    await db.prepare("UPDATE fondos SET sitio = ?, linkedin = ?, x = ?, promotor = ?, promotor_cargo = ?, tipo = ?, sede = ?, fundado = ?, descripcion = ?, fuentes = ?, investigado = ? WHERE id = ? AND investigado IS NULL")
      .bind(datos.sitio, datos.linkedin, datos.x, datos.promotor, datos.promotor_cargo, datos.tipo, datos.sede, datos.fundado, datos.descripcion, datos.sitio ? JSON.stringify([datos.sitio]) : "[]", Date.now(), f.id).run();
  }
  if (gasto.llamadas) await db.prepare(`INSERT INTO gasto_etiquetas (dia, notas, llamadas, entrada, cache, salida, usd) VALUES ('fondos ' || date('now', '-6 hours'), ?, ?, ?, ?, ?, ?)
    ON CONFLICT (dia) DO UPDATE SET notas = notas + excluded.notas, llamadas = llamadas + excluded.llamadas, entrada = entrada + excluded.entrada, cache = cache + excluded.cache, salida = salida + excluded.salida, usd = usd + excluded.usd`)
    .bind(r.length, gasto.llamadas, gasto.entrada, gasto.cache, gasto.salida, gasto.usd).run().catch(() => {});
  return r.length;
}

// En cada vuelta del reloj: primero se juntan las notas nuevas en sus rondas, luego se investigan los fondos que falten
export async function capitalAlDia(env) {
  const n = await agruparRondas(env).catch((e) => { console.log("agrupar", e?.message); return 0; });
  const f = await investigarFondos(env).catch((e) => { console.log("investigar", e?.message); return 0; });
  return { n, f };
}
