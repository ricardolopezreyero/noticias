// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Los fondos: quién invirtió en cada unicornio, qué noticias lo nombran y sus datos públicos.
// Un unicornio nuevo cae solo en el micrositio de cada uno de sus inversionistas; una noticia nueva, en el de cada fondo que nombra.
// Los correos que un fondo publica en su propio sitio se guardan para uso interno: nunca salen en una página.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON } from "./ia.js";
import { bajar } from "./fuentes.js";
import { llaveFondo, slug, idOcupado, textoPlano, metaDe, ligaDe, VACIOS, sinAcentos } from "./capital.js";
import { nombreFondo } from "./fondos_alias.js";

const _RLR = "Ricardo López Reyero";
const lista = (s) => { try { const x = JSON.parse(s || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };
const SIN_NOMBRE = /^(otros|others|varios|inversionistas?\b.*|investors?|angel investors?|business angels|family offices?|undisclosed|no (revelados?|identificad[oa]s?)|management|founders?|employees|empleados|existing investors?|fondos? locales?|gobierno local|private equity|venture capital|(una |un )?(firma|empresa|fondo|grupo) (de|global|local|estatal).{0,40})$/i;

// Da de alta al fondo si no existe y devuelve su dirección
export async function fondoDe(db, nombre) {
  nombre = String(nombre || "").trim(); const k = llaveFondo(nombre); if (!k || nombre.length < 2 || SIN_NOMBRE.test(nombre)) return null;
  const ya = await db.prepare("SELECT id FROM fondos WHERE llave = ?").bind(k).first(); if (ya) return ya.id;
  const n = nombreFondo(k, nombre), corto = slug(n.replace(/\(.*?\)/g, "")), base = corto.length > 2 ? corto : slug(k), id = base + (await idOcupado(db, base, k) ? "-" + slug(k) : "");
  await db.prepare("INSERT OR IGNORE INTO fondos (id, llave, nombre) VALUES (?, ?, ?)").bind(id, k, n).run();
  return (await db.prepare("SELECT id FROM fondos WHERE llave = ?").bind(k).first())?.id || null;
}

// ── Un unicornio y quienes le pusieron dinero ──
export async function ligarUnicornio(env, id, inv) {
  const db = env.DB, ids = new Set();
  for (const x of inv || []) {
    const f = await fondoDe(db, x.n); if (!f) continue;
    await db.prepare("INSERT INTO unicornio_fondos (unicornio, fondo, lidera, u) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET lidera = MAX(lidera, excluded.lidera), u = CASE WHEN u = '' THEN excluded.u ELSE u END").bind(id, f, x.l ? 1 : 0, x.u || "").run(); ids.add(f);
  }
  if (ids.size) await contar(db, [...ids]); return ids.size;
}
export async function contar(db, ids) {
  const con = ids ? "WHERE id IN (SELECT value FROM json_each(?))" : "", q = `UPDATE fondos SET unicornios = (SELECT COUNT(*) FROM unicornio_fondos x CROSS JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' WHERE x.fondo = fondos.id),
    noticias = (SELECT COUNT(*) FROM fondo_noticias n WHERE n.fondo = fondos.id) ${con}`;
  await (ids ? db.prepare(q).bind(JSON.stringify(ids)) : db.prepare(q)).run();
}

// ── Las noticias que nombran a cada fondo ──
// Un nombre propio de dos palabras («Index Ventures») basta. Una empresa conocida por otra cosa, una persona o un nombre de una
// sola palabra (Google, Goldman Sachs, Accel) solo cuenta si junto a él se habla de invertir
const palabras = (t) => { const o = [], r = /[\p{L}\p{N}]+/gu; let m; while ((m = r.exec(t))) o.push([m[0], m.index]); return o; };
let dic = null, dicT = 0;
async function diccionario(db) {
  if (dic && Date.now() - dicT < 5 * 60_000) return dic;
  const r = (await db.prepare("SELECT id, nombre, nombres, tipo FROM fondos WHERE unicornios > 0 OR rondas > 0 OR propios > 0").all()).results, m = new Map();
  for (const f of r) {
    const otro = !/capital de riesgo|Capital privado|Aceleradora|Red de|Oficina familiar/i.test(f.tipo || "");   // una empresa, un banco, una persona o quien no se sabe: solo si la nota lo nombra invirtiendo
    for (const n of new Set([f.nombre.replace(/\(.*?\)/g, "").trim(), ...lista(f.nombres)])) {
      const w = palabras(n).map((x) => x[0]); if (!w.length || w.join("").length < 3) continue;
      const propias = w.filter((x) => !VACIOS.has(x.toLowerCase())), k = w[0].toLowerCase(); if (!propias.length) continue;
      if (!m.has(k)) m.set(k, []); m.get(k).push({ id: f.id, w: w.map((x) => x.toLowerCase()), may: w.map((x) => /^\p{Lu}/u.test(x)), junto: otro ? 2 : w.length < 2 || propias.length === w.length ? 1 : 0 });   // «Green Bay» sin «Ventures» también pide que se hable de invertir
    }
  }
  dic = m; dicT = Date.now(); return m;
}
// El nombre más largo gana («Long Journey» no es «Journey»). Un nombre de una palabra, una empresa o una persona cuentan solo si
// en esa misma frase se habla de invertir, para que «Visa» o «Time» no jalen notas que nada tienen que ver
const INVIERTE = /(?<!\p{L})(invirti|invert|invierte|inversión de|(inversionistas|inversores) (como|ángel)|como (inversionista|inversor)|respaldad[ao]s? por|ronda|serie [a-k](?!\p{L})|encabezad[ao]s? por|lider(ó|ada|ado|adas|ados|an)(?!\p{L})|codirig|colider|capital semilla|backed by|led by|funding round|series [a-k](?!\p{L}))/iu;
// De dinero habla la nota: una «primera ronda» del Mundial no es una ronda de inversión
const DINERO = /(?<!\p{L})(ronda (de (inversión|financia|capital|usd|us\$|\$|€|\d|serie)|semilla|pre|puente|serie|inicial de|ángel|sobresuscrita|externa)|(primera|segunda|tercera|nueva|última) ronda (externa|de (financ|inversión|capital))|serie [a-k](?!\p{L})|recaud|levanta|capta|startup|valuación|valoración|capital (de riesgo|semilla|privado)|venture|unicornio|inversionistas?|inversores|invierte|invirti|invertir)/iu;
// Una empresa grande, una universidad o una persona cuenta solo cuando es ella quien pone el dinero
const PONE_ANTES = /(?<!\p{L})((lider|codirig|encabez|respald|financi|apoy|incub)[\p{L}]* por|(participación|respaldo|apoyo|inversión|aporte|capital|dinero|financiamiento) (de|del)|participa\p{L}*|invirtieron|lideraron|contó con|sumó a|(inversionistas|inversores|socios|respaldos)( \p{L}+)? (como|son|incluyen|están|figuran|ángel)|entre (ellos|sus (inversionistas|inversores))|(ronda|serie [a-k])[^.;¦]{0,60} (con|de)|(led|backed) by|participation from|investors include)(?!\p{L})[^.;¦]{0,85}$/iu;
const PONE_LUEGO = /^[^.;¦]{0,40}?(?<!\p{L})(inviert\p{L}+|invirti\p{L}+|invertir\p{L}*|(lider|encabez|codirig)\p{L}+ (la|una|su|esta) (ronda|serie|inversión|semilla)|particip(ó|aron|a|an) (en|como)|como (inversionista|inversor|socio)|(compr|adquir|tom)\p{L}+ una? (participación|parte)|respald(ó|a|an|aron) (a|la)|lanza\p{L}* (un )?fondo|aport(ó|a|an|aron)|también invirti|invest(s|ed) in)/iu;
export function nombrados(d, texto, orig = Infinity) {   // orig: donde empieza el texto en su idioma, con sus Títulos En Mayúsculas
  const ws = palabras(texto), van = [], ids = new Set(), dinero = DINERO.test(texto);
  for (let i = 0; i < ws.length; i++) for (const f of d.get(ws[i][0].toLowerCase()) || [])
    if (f.w.every((w, j) => { const x = ws[i + j]?.[0]; return x && x.toLowerCase() === w && (!f.may[j] || /^\p{Lu}/u.test(x)); })) van.push([i, f.w.length, f]);
  for (const [i, n, f] of van) {
    if (ids.has(f.id) || van.some(([k, m, g]) => g.id !== f.id && m > n && k <= i && k + m >= i + n)) continue;
    if (f.junto) {
      if (!dinero) continue;
      if (n < 2 && ws[i][1] >= orig) continue;
      const a = ws[i][1], b = ws[i + n - 1][1] + ws[i + n - 1][0].length, antes = texto.slice(Math.max(0, a - 90), a).split(/[.;] /).pop(), luego = texto.slice(b, b + 70).split(/[.;] /)[0];
      if (f.junto > 1 ? !PONE_ANTES.test(antes) && !PONE_LUEGO.test(luego) : !INVIERTE.test(antes + " ¦ " + luego)) continue;
    }
    ids.add(f.id);
  }
  return ids;
}
function textoDeNota(a) {   // todo lo que se sabe de la nota, y dónde empieza su texto original
  let imp = ""; try { const x = JSON.parse(a.importante || "null"); if (x) imp = [...(x.puntos || []), x.porque || ""].join(" . "); } catch { /* sin lo importante */ }
  const es = [a.titulo, a.resumen, imp].filter(Boolean).join(" . "); return [[es, a.titulo_orig, a.desc_orig].filter(Boolean).join(" . "), es.length];
}
export async function ligarNoticias(env, desde, hasta) {
  const db = env.DB, d = await diccionario(db);
  const r = (await db.prepare("SELECT id, titulo, resumen, titulo_orig, desc_orig, importante, COALESCE(escrito, publicado) AS t FROM articulos WHERE rowid > ? AND rowid <= ? AND titulo IS NOT NULL AND COALESCE(tema, '') <> 'deportes'").bind(desde, hasta).all()).results, q = [], tocados = new Set();
  for (const a of r) {
    const [texto, orig] = textoDeNota(a);
    for (const f of nombrados(d, texto, orig)) { q.push(db.prepare("INSERT OR IGNORE INTO fondo_noticias (fondo, art, t) VALUES (?, ?, ?)").bind(f, a.id, a.t)); tocados.add(f); }
  }
  for (let i = 0; i < q.length; i += 90) await db.batch(q.slice(i, i + 90));
  if (tocados.size) await contar(db, [...tocados]);
  return { leidas: r.length, ligas: q.length };
}
// Un inversionista recién dado de alta: se busca en todo el almacén con las mismas reglas (cruces_motor.js le da su turno)
export async function buscarNotasDeFondo(env, id) {
  const db = env.DB, f = await db.prepare("SELECT id, nombre, nombres FROM fondos WHERE id = ?").bind(id).first(); if (!f) return;
  const ns = [...new Set([f.nombre.replace(/\(.*?\)/g, "").trim(), ...lista(f.nombres)])].map((n) => palabras(n).map((x) => x[0]).join(" ")).filter((n) => n.replace(/ /g, "").length >= 3); if (!ns.length) return;
  const d = await diccionario(db), r = (await db.prepare("SELECT a.id, a.titulo, a.resumen, a.titulo_orig, a.desc_orig, a.importante, COALESCE(a.escrito, a.publicado) AS t FROM articulos_fts x JOIN articulos a ON a.rowid = x.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND COALESCE(a.tema, '') <> 'deportes' LIMIT 4000").bind(`{titulo resumen} : (${ns.map((n) => `"${n}"`).join(" OR ")})`).all()).results;
  const q = r.filter((a) => { const [t, o] = textoDeNota(a); return nombrados(d, t, o).has(id); }).map((a) => db.prepare("INSERT OR IGNORE INTO fondo_noticias (fondo, art, t) VALUES (?, ?, ?)").bind(id, a.id, a.t));
  for (let i = 0; i < q.length; i += 90) await db.batch(q.slice(i, i + 90)); if (q.length) await contar(db, [id]);
}
// El reloj: lo nuevo desde la última vuelta (con media hora de reposo, para que ya tenga escrito lo importante)
export async function fondosAlDia(env) {
  const db = env.DB, m = await db.prepare("SELECT v FROM fondos_marca WHERE k = 'noticias'").first(); if (!m) return null;
  const h = (await db.prepare("SELECT MAX(rowid) AS n FROM articulos WHERE creado < ?").bind(Date.now() - 30 * 60_000).first())?.n || 0; if (h <= m.v) return null;
  const hasta = Math.min(h, m.v + 600), x = await ligarNoticias(env, m.v, hasta);
  await db.prepare("UPDATE fondos_marca SET v = ? WHERE k = 'noticias'").bind(hasta).run(); return x;
}

// ── Los datos de un fondo: su sitio (comprobado entrando), su LinkedIn, qué es y los correos que él mismo publica ──
const TIPOS = "Fondo de capital de riesgo|Capital privado y crecimiento|Aceleradora|Corporativo|Banco o gestora de inversiones|Gobierno o fondo soberano|Persona (inversionista ángel)|Red de ángeles|Oficina familiar";
const SISTEMA = `Eres analista de capital de riesgo. Te doy el nombre de alguien que ha invertido en startups y en cuáles. Devuelve SOLO JSON:
{"es":true,"tipo":"${TIPOS}","sitios":["https://..."],"sede":"Ciudad, País","fundado":0,"promotor":"","promotor_cargo":"","mismo":""}
- es: false solo si el nombre no es de un inversionista concreto (un grupo sin nombre, un pedazo de frase, un producto).
- sitios: su página oficial, de la más segura a la menos, máximo 3. Si es un corporativo, la de su brazo de inversión y luego la suya. [] si no la conoces. Nunca inventes una dirección.
- sede en español; "" si no estás seguro. fundado: año o 0.
- promotor: su fundador o quien lo encabeza hoy, nombre y apellido; su cargo en español. "" si no sabes.
- mismo: si hoy es otra firma con otro nombre porque se cambió o se fusionó, el nombre actual; "" si no.`;
const DESCRIBE = `Escribe en español UNA oración de máximo 28 palabras sobre qué es esta firma, en qué invierte y en qué etapa, a partir SOLO del texto de su propio sitio. Sin adjetivos de venta y sin repetir su nombre; empieza con verbo («Invierte en…»). Devuelve JSON {"descripcion":"","suyo":true}. suyo: false si el texto no es de esta firma (otra con el mismo nombre, un dominio en venta). descripcion "" si el texto no lo dice. No digas «escuelas»: colegios o universidades.`;
const CORREO = /[a-z0-9][a-z0-9._%+-]{0,40}@[a-z0-9.-]{2,60}\.[a-z]{2,12}/gi;
const correosDe = (html, casa) => [...new Set((String(html).replace(/&#64;|&commat;|\s?\[at\]\s?|\s?\(at\)\s?/gi, "@").replace(/%40/g, "@").match(CORREO) || []).map((x) => x.toLowerCase().replace(/^(u003e|x22)/, "")))].filter((x) => { const d = x.split("@")[1]; return casa.endsWith(d) || d.endsWith(casa); }).filter((x) => !/\.(png|jpe?g|svg|webp|gif|css|js)$/.test(x) && !/^(noreply|no-reply|example|name|nombre|email|user|test|you)@/.test(x));
export async function investigarFondo(env, d) {
  const db = env.DB, f = await db.prepare("SELECT * FROM fondos WHERE id = ?").bind(d.id).first(); if (!f) return "no está";
  const en = (await db.prepare("SELECT u.empresa, u.pais, u.sector FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio WHERE x.fondo = ? ORDER BY u.usd DESC LIMIT 8").bind(f.id).all()).results.map((x) => `${x.empresa} (${x.sector}, ${x.pais})`).join("; ");
  const o = await pedirJSON(env, SISTEMA, `NOMBRE: ${f.nombre}\nINVIRTIÓ EN: ${en || "sin dato"}`, { tokens: 400, ms: 60000, temp: 0 }); if (typeof o?.es !== "boolean") throw new Error("no contestó");
  const tipo = String(o.tipo || "").split("|")[0].slice(0, 40), persona = /Persona/.test(tipo), propias = sinAcentos(f.nombre.replace(/\(.*?\)/g, "")).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !VACIOS.has(w));
  let sitio = "", linkedin = "", x = "", descripcion = "", promotor = "", visto = 0; const correos = new Map();
  const cand = [...new Set([f.sitio, ...(Array.isArray(o.sitios) ? o.sitios : [])].filter((u) => /^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(u || "")).map((u) => new URL(u).origin))].slice(0, 3);
  for (const c of persona ? [] : cand) {
    const html = await bajar(c, 9000, 900_000).catch(() => ""); if (html.length < 400) continue;
    const casa = new URL(c).hostname.replace(/^www\./, ""), plano = sinAcentos(textoPlano(html) + " " + metaDe(html, "og:title") + " " + (html.match(/<title[^>]*>([^<]{2,200})/i)?.[1] || "")).toLowerCase();
    if (!propias.length || !propias.every((w) => plano.includes(w) || casa.includes(w))) continue;
    const suyo = [html.match(/<title[^>]*>([^<]{2,200})/i)?.[1], metaDe(html, "description"), metaDe(html, "og:description"), textoPlano(html).slice(0, 2200)].filter(Boolean).join("\n");
    const e = await pedirJSON(env, DESCRIBE, `FIRMA: ${f.nombre} (${tipo})\nSITIO: ${casa}\nTEXTO DE SU SITIO:\n${suyo}`, { tokens: 200, ms: 40000, temp: 0.1 }).catch(() => null); if (!e || e.suyo === false) continue;
    sitio = c; descripcion = String(e.descripcion || "").slice(0, 260); visto = 1;
    linkedin = ligaDe(html, /https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/(?:company|school)\/[A-Za-z0-9_%.-]+/i); x = ligaDe(html, /https?:\/\/(?:www\.)?(?:x|twitter)\.com\/(?!intent|share|home|search|hashtag)[A-Za-z0-9_]{2,30}/i);
    correosDe(html, casa).forEach((y) => correos.set(y, c));
    // Su página de contacto, si la enlaza: ahí suelen publicar su correo (y a veces el LinkedIn)
    const otras = [...new Set([...html.matchAll(/href=["']([^"'#?]{2,160})/gi)].map((y) => y[1]).filter((y) => /contact|about|team|people|impressum|imprint|nosotros|contato/i.test(y)).map((y) => { try { return new URL(y, c).href; } catch { return ""; } }).filter((y) => { try { return new URL(y).hostname.endsWith(casa); } catch { return false; } }))].sort((a, b) => /contact|contato|impr/i.test(b) - /contact|contato|impr/i.test(a)).slice(0, 4);
    let todo = plano;
    for (const h of await Promise.all(otras.map(async (y) => [y, await bajar(y, 8000, 700_000).catch(() => "")]))) { todo += " " + sinAcentos(textoPlano(h[1])).toLowerCase(); correosDe(h[1], casa).forEach((y) => { if (!correos.has(y)) correos.set(y, h[0]); }); if (!linkedin) linkedin = ligaDe(h[1], /https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/company\/[A-Za-z0-9_%.-]+/i); }
    // Quien lo encabeza solo se guarda si su propio sitio lo nombra
    if (/^\S+ \S+/.test(o.promotor || "") && todo.includes(sinAcentos(o.promotor).toLowerCase())) promotor = String(o.promotor).slice(0, 70);
    break;
  }
  const viejo = f.descripcion && f.sitio;   // los que se revisaron a mano se quedan como están
  await db.prepare("UPDATE fondos SET tipo = ?, sitio = ?, linkedin = ?, x = ?, sede = ?, fundado = ?, descripcion = ?, promotor = ?, promotor_cargo = ?, fuentes = ?, investigado = ? WHERE id = ?")
    .bind(f.tipo && viejo ? f.tipo : tipo, f.sitio || sitio, f.linkedin || linkedin, f.x || x, f.sede || (visto ? String(o.sede || "").replace(/, (EE\. ?UU\.|USA)$/, ", Estados Unidos").slice(0, 60) : ""), f.fundado || (visto && o.fundado > 1600 && o.fundado < 2030 ? Math.round(o.fundado) : null), f.descripcion || descripcion, f.promotor || promotor, f.promotor ? f.promotor_cargo : promotor ? String(o.promotor_cargo || "").slice(0, 80) : "", f.fuentes && f.fuentes !== "[]" ? f.fuentes : sitio ? JSON.stringify([sitio]) : "[]", Date.now(), f.id).run();
  for (const [c, de] of [...correos].slice(0, 25)) await db.prepare("INSERT OR IGNORE INTO fondo_correos (fondo, correo, de, t) VALUES (?, ?, ?, ?)").bind(f.id, c, de, Date.now()).run();
  return { es: o.es, tipo, sitio, li: !!linkedin, correos: correos.size, mismo: String(o.mismo || "").slice(0, 80) };
}
