// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Los reporteros: de cada nota se lee quién la escribió y cuándo (lo que el propio medio declara en su página:
// datos estructurados, metas y la firma), su foto y sus perfiles públicos. Se juntan por nombre, sin importar el medio,
// para que cada reportero tenga su página con todo lo que ha escrito.
// Solo se guarda lo que el medio publica. El correo (si el medio lo pone) se queda en la casa; no sale en la página.
import { bajar } from "./fuentes.js";
import { entidades } from "./rss.js";

const DIA = 864e5, POR_VUELTA = 40, A_LA_VEZ = 8, PERFILES_POR_VUELTA = 10;
const NO_SE_LEEN = /(^|\.)(news\.google\.com|bing\.com|msn\.com)$/i;

// Firmas que no son de una persona
const NO_SON_PERSONAS = new Set(["redaccion", "la redaccion", "staff", "agencia", "agencias", "afp", "efe", "ap", "reuters", "europa press", "notimex", "editorial", "newsroom", "admin", "administrador", "editor", "editores", "equipo", "the associated press", "associated press", "bloomberg", "xinhua", "dpa", "ansa", "sputnik", "news desk", "web", "digital", "contenido", "colaborador", "colaboradores", "invitado", "corresponsal", "corresponsales", "agencia efe", "agencia afp", "ap news", "cnn", "bbc", "bbc news", "bbc news mundo", "el universal", "milenio", "infobae", "redaccion digital", "mesa de redaccion", "medio tiempo", "la jornada", "plaza mayor", "goal mexico", "sin autor", "anonimo", "guest", "guest author", "press release", "comunicado", "sponsored", "patrocinado", "wire", "wires", "news service"]);
const norma = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9ñ]+/g, " ").trim();
export const idReportero = (nombre) => norma(nombre).replace(/ñ/g, "n").replace(/\s+/g, "-").slice(0, 80);
export const idValido = (id) => /^[a-z0-9]+(-[a-z0-9]+){1,7}$/.test(id || "");

const MINUSCULAS = new Set(["de", "del", "la", "las", "los", "y", "e", "da", "do", "dos", "van", "von", "der", "di", "le"]);
function bonito(n) {
  // TODO EN MAYÚSCULAS o todo en minúsculas se pone como nombre propio
  if (n !== n.toUpperCase() && n !== n.toLowerCase()) return n;
  return n.toLowerCase().split(" ").map((w, i) => (i && MINUSCULAS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
}

// Un nombre de persona: de 2 a 6 palabras, letras, sin el nombre del medio ni de agencias
const INSTITUCION = /^(el|la|los|las|diario|periodico|revista|noticias|grupo|canal|radio|tv|semanario)\b|\b(university|universidad|universitat|institute|instituto|college|center|centre|centro|hospital|inc|llc|ltd|agency|agencia|press|news|noticias|media|medios|ministerio|ministry|gobierno|government|secretaria|department|departamento|foundation|fundacion|association|asociacion|company|corporation|group|team|desk|staff|magazine|online|digital|editorial|redaccion|newsroom|journal|times|post|herald|tribune|observer|daily)\b/;
export function limpiarNombre(crudo, medio, dominio) {
  let n = entidades(String(crudo || "")).replace(/\s+/g, " ").trim();
  n = n.replace(/^(por|by|de|from|escrito por|texto|textos|redacción:?)\s*:?\s+/i, "").replace(/^(dr|dra|lic|ing|mtro|mtra|prof|profa|arq|c\.?p|mr|mrs|ms|sr|sra)\.?\s+/i, "").replace(/\s+[–—-]\s+.*$|\s*\|.*$/, "").replace(/\s*\(.*?\)\s*/g, " ").replace(/[.,;:]+$/, "").trim();
  if (n.length < 5 || n.length > 60 || /[0-9@/\\=<>{}_#]|https?:|www\./i.test(n)) return "";
  const palabras = n.split(" ");
  if (palabras.length < 2 || palabras.length > 6) return "";
  if (!palabras.every((w) => /^[\p{L}][\p{L}'’.-]*$/u.test(w))) return "";
  const k = norma(n);
  if (NO_SON_PERSONAS.has(k) || [...NO_SON_PERSONAS].some((x) => x.length > 3 && (k.startsWith(x + " ") || k.endsWith(" " + x)))) return "";
  if (medio) { const m = norma(medio); if (m && (k === m || k.includes(m) || m.includes(k))) return ""; }
  // Instituciones y medios que firman como si fueran personas
  if (INSTITUCION.test(k)) return "";
  if (dominio) { const d = norma(dominio.replace(/^www\./, "").split(".")[0]).replace(/\s/g, ""), junto = k.replace(/\s/g, ""); if (d.length > 3 && (junto.includes(d) || d.includes(junto))) return ""; }
  return bonito(n);
}

// RLR · ¿es una persona? (para indexar su página y ponerla en el directorio). Las firmas viejas que se colaron
// antes de los filtros (razones sociales, «autor desconocido») no se borran: solo no se presumen.
export const esPersona = (n) => !!limpiarNombre(n) && !/desconocid|an[oó]nim|s\.?\s?a\.? de c\.?\s?v|\bstaff\b|redacci[oó]n/i.test(String(n || ""));

const separar = (s) => String(s || "").split(/\s*(?:,|;|&|\by\b|\band\b|\be\b(?=\s+[A-ZÁÉÍÓÚÑ]))\s*/).map((x) => x.trim()).filter(Boolean);

function metas(html, nombres) {
  const out = [];
  for (const n of nombres) {
    const re = new RegExp("<meta\\b[^>]*?(?:property|name|itemprop)\\s*=\\s*[\"']" + n.replace(/[.:]/g, "\\$&") + "[\"'][^>]*>", "gi");
    for (const m of html.matchAll(re)) { const c = m[0].match(/content\s*=\s*["']([^"']*)["']/i); if (c && c[1].trim()) out.push(entidades(c[1].trim())); }
  }
  return out;
}
const textoLimpio = (s) => entidades(entidades(String(s || "").replace(/<[^>]+>/g, " "))).replace(/&nbsp;|\u00a0/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const fechaDe = (s) => { const t = Date.parse(String(s || "").trim()); return Number.isFinite(t) && t > Date.UTC(1995, 0, 1) && t < Date.now() + 2 * DIA ? t : null; };
const absoluta = (u, base) => { if (!u || typeof u !== "string") return ""; try { const x = new URL(u, base); return /^https?:$/.test(x.protocol) ? x.toString() : ""; } catch { return ""; } };

function jsonLd(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { out.push(JSON.parse(m[1].trim().replace(/^<!--|-->$/g, ""))); } catch {}
  }
  const plano = [];
  const anda = (x) => { if (!x || typeof x !== "object") return; if (Array.isArray(x)) return x.forEach(anda); plano.push(x); if (x["@graph"]) anda(x["@graph"]); };
  anda(out);
  return plano;
}
const tipos = (o) => [].concat(o?.["@type"] || []).map(String);
const ES_NOTA = /Article|BlogPosting|Report|NewsArticle|LiveBlogPosting/i;

function personaDe(a, porId, base) {
  if (!a) return null;
  if (typeof a === "string") return { nombre: a };
  if (a["@id"] && porId.has(a["@id"]) && !a.name) a = porId.get(a["@id"]);
  if (tipos(a).some((t) => /Organization/i.test(t))) return null;
  const imagen = typeof a.image === "string" ? a.image : a.image?.url || (Array.isArray(a.image) ? (typeof a.image[0] === "string" ? a.image[0] : a.image[0]?.url) : "");
  const mismos = [].concat(a.sameAs || []).map(String);
  return { nombre: a.name || "", url: absoluta(a.url || "", base), foto: absoluta(imagen || "", base), mismos, correo: String(a.email || "").replace(/^mailto:/i, ""), bio: textoLimpio(a.description).slice(0, 400) };
}

// RLR · de la página de una nota: quién la escribió y cuándo
export function firmaDe(html, base, medio) {
  const cabeza = html.slice(0, 600_000);
  let dominio = ""; try { dominio = new URL(base).hostname; } catch {}
  const ld = jsonLd(cabeza), porId = new Map(ld.filter((o) => o["@id"]).map((o) => [o["@id"], o]));
  const nota = ld.find((o) => tipos(o).some((t) => ES_NOTA.test(t))) || ld.find((o) => o.author && o.datePublished);
  let personas = [];
  if (nota?.author) personas = [].concat(nota.author).map((a) => personaDe(a, porId, base)).filter(Boolean);
  // Si los datos estructurados no lo dicen: las metas de autor que usan los medios
  if (!personas.length) personas = metas(cabeza, ["author", "article:author", "parsely-author", "sailthru.author", "dc.creator", "DC.creator", "byl", "cXenseParse:author", "twitter:creator:name"]).filter((x) => !/^https?:/i.test(x)).map((n) => ({ nombre: n }));
  // Y la firma con rel="author"
  const rel = [...cabeza.matchAll(/<a\b[^>]*rel\s*=\s*["'][^"']*\bauthor\b[^"']*["'][^>]*>([\s\S]{1,120}?)<\/a>/gi)].map((m) => ({ nombre: m[1].replace(/<[^>]+>/g, " ").trim(), url: absoluta((m[0].match(/href\s*=\s*["']([^"']+)["']/i) || [])[1] || "", base) }));
  if (!personas.length) personas = rel;
  // Página de autor del medio cuando solo vino el nombre
  for (const p of personas) if (!p.url) { const r = rel.find((x) => norma(x.nombre) === norma(p.nombre)); if (r) p.url = r.url; }
  if (!personas.some((p) => p.url)) {
    const liga = cabeza.match(/<a\b[^>]*href\s*=\s*["']([^"']*\/(?:autor|autores|author|authors|columnista|columnistas|perfil|periodista|por)\/[^"'#?]+)["'][^>]*>/i);
    if (liga && personas.length === 1) personas[0].url = absoluta(liga[1], base);
  }
  const autores = [], vistos = new Set();
  for (const p of personas) for (const parte of separar(p.nombre)) {
    const nombre = limpiarNombre(parte, medio, dominio), id = idReportero(nombre);
    if (!nombre || !idValido(id) || vistos.has(id)) continue;
    vistos.add(id);
    const solo = personas.length === 1 && separar(p.nombre).length === 1;   // la foto y las ligas solo son suyas si firma solo
    const de = (re) => (p.mismos || []).find((u) => re.test(u)) || "";
    autores.push({ id, nombre, url: solo ? p.url || "" : "", foto: solo ? p.foto || "" : "", x: solo ? de(/^https?:\/\/(www\.)?(x|twitter)\.com\/[^/?#]+/i) : "", linkedin: solo ? de(/^https?:\/\/([a-z]+\.)?linkedin\.com\/in\//i) : "", correo: solo && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(p.correo || "") ? p.correo.toLowerCase() : "", bio: solo ? p.bio || "" : "", redes: solo ? (p.mismos || []).filter((u) => /^https?:\/\//.test(u)).slice(0, 8) : [] });
    if (autores.length >= 4) break;
  }
  const escrito = fechaDe(nota?.datePublished) || fechaDe(metas(cabeza, ["article:published_time", "og:article:published_time", "datePublished", "publish-date", "pubdate", "date", "dc.date", "DC.date.issued", "sailthru.date", "parsely-pub-date"])[0]) || fechaDe((cabeza.match(/<time\b[^>]*datetime\s*=\s*["']([^"']+)["']/i) || [])[1]);
  const modificado = fechaDe(nota?.dateModified) || fechaDe(metas(cabeza, ["article:modified_time", "og:updated_time", "dateModified"])[0]);
  return { autores, escrito, modificado };
}

// RLR · guarda la firma de una nota y pone al día a sus reporteros
export async function guardarFirma(env, art, firma) {
  const db = env.DB, ahora = Date.now(), o = [];
  o.push(db.prepare("UPDATE articulos SET escrito = COALESCE(?, escrito), modificado = COALESCE(?, modificado), autor_rev = 1 WHERE id = ?").bind(firma.escrito, firma.modificado, art.id));
  // Si la página dice que se escribió días antes de que llegara (pasa con lo que se encuentra buscando), manda su fecha real:
  // así no se cuela como reciente en el feed, en «lo más importante» ni en los avisos
  if (firma.escrito) o.push(db.prepare("UPDATE articulos SET publicado = ? WHERE id = ? AND publicado > ? + 3 * 86400000").bind(firma.escrito, art.id, firma.escrito));
  firma.autores.forEach((a, i) => {
    o.push(db.prepare(`INSERT INTO reporteros (id, nombre, foto, bio, perfil, x, linkedin, correo, redes, creado, cambiado) VALUES (?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, '[]'), ?, ?)
      ON CONFLICT (id) DO UPDATE SET foto = COALESCE(reporteros.foto, excluded.foto), bio = COALESCE(reporteros.bio, excluded.bio), perfil = COALESCE(reporteros.perfil, excluded.perfil),
        x = COALESCE(reporteros.x, excluded.x), linkedin = COALESCE(reporteros.linkedin, excluded.linkedin), correo = COALESCE(reporteros.correo, excluded.correo), redes = COALESCE(reporteros.redes, excluded.redes), cambiado = excluded.cambiado`)
      .bind(a.id, a.nombre, a.foto, a.bio, a.url, a.x, a.linkedin, a.correo, JSON.stringify(a.redes || []), ahora, ahora));
    o.push(db.prepare("INSERT INTO notas_reportero (art, reportero, dominio, orden, perfil) VALUES (?, ?, ?, ?, NULLIF(?, '')) ON CONFLICT (art, reportero) DO UPDATE SET perfil = COALESCE(notas_reportero.perfil, excluded.perfil)").bind(art.id, a.id, art.dominio || "", i, a.url));
    o.push(db.prepare(`UPDATE reporteros SET total = (SELECT COUNT(*) FROM notas_reportero WHERE reportero = ?1), medios = (SELECT COUNT(DISTINCT dominio) FROM notas_reportero WHERE reportero = ?1),
        primera = (SELECT MIN(COALESCE(a.escrito, a.publicado)) FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = ?1),
        ultima = (SELECT MAX(COALESCE(a.escrito, a.publicado)) FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = ?1) WHERE id = ?1`).bind(a.id));
  });
  await db.batch(o);
}

// RLR · Las firmas que da el propio archivo de un medio de México (src/gente.js): muchas a la vez y sin abrir cada página.
// En sus cuentas casi nadie se pone el acento; aquí se le devuelve
const ACENTO = { angel: "Ángel", cesar: "César", maria: "María", oscar: "Óscar", victor: "Víctor", julian: "Julián", lopez: "López", rios: "Ríos", jose: "José", martin: "Martín", raul: "Raúl", hector: "Héctor", ines: "Inés", sofia: "Sofía", garcia: "García", martinez: "Martínez", hernandez: "Hernández", rodriguez: "Rodríguez", gonzalez: "González", perez: "Pérez", sanchez: "Sánchez", ramirez: "Ramírez", gomez: "Gómez", jimenez: "Jiménez", nunez: "Núñez", "nuñez": "Núñez" };
export function firmaDeArchivo(crudo, medio, dominio) { const n = limpiarNombre(String(crudo || "").replace(/\s+['‘"“][^'’"”]+['’"”]$/, ""), medio, dominio); return n && esPersona(n) ? n.split(" ").map((w) => ACENTO[norma(w)] || w).join(" ") : ""; }
export async function guardarFirmas(db, notas, ahora = Date.now()) {
  const l = notas.map((x) => ({ art: x.id, dominio: x.dominio, nombre: firmaDeArchivo(x.autor, x.fuente, x.dominio) })).filter((x) => x.nombre).map((x) => ({ ...x, r: idReportero(x.nombre) })).filter((x) => idValido(x.r)); if (!l.length) return 0;
  const j = JSON.stringify(l), v = (k) => `json_extract(value, '$.${k}')`, suyas = "FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = reporteros.id";
  await db.batch([
    db.prepare(`INSERT OR IGNORE INTO reporteros (id, nombre, creado, cambiado) SELECT ${v("r")}, ${v("nombre")}, ?2, ?2 FROM json_each(?1) WHERE 1`).bind(j, ahora),
    db.prepare(`INSERT OR IGNORE INTO notas_reportero (art, reportero, dominio, orden) SELECT ${v("art")}, ${v("r")}, ${v("dominio")}, 0 FROM json_each(?1) WHERE EXISTS (SELECT 1 FROM articulos a WHERE a.id = ${v("art")}) AND NOT EXISTS (SELECT 1 FROM notas_reportero y WHERE y.art = ${v("art")})`).bind(j),
    db.prepare(`UPDATE reporteros SET total = (SELECT COUNT(*) FROM notas_reportero WHERE reportero = reporteros.id), medios = (SELECT COUNT(DISTINCT dominio) FROM notas_reportero WHERE reportero = reporteros.id), primera = (SELECT MIN(COALESCE(a.escrito, a.publicado)) ${suyas}), ultima = (SELECT MAX(COALESCE(a.escrito, a.publicado)) ${suyas}), cambiado = ?2 WHERE id IN (SELECT ${v("r")} FROM json_each(?1))`).bind(j, ahora)]);
  return l.length;
}

// Una <img> que es su foto: la que lleva su nombre en el alt, o la de la firma o el avatar del autor
function fotoEnImg(html, nombre, base) {
  const k = norma(nombre);
  for (const m of html.slice(0, 500_000).matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0], alt = norma((tag.match(/\balt\s*=\s*["']([^"']*)["']/i) || [])[1] || ""), clase = (tag.match(/\bclass\s*=\s*["']([^"']*)["']/i) || [])[1] || "";
    const src = entidades((tag.match(/\b(?:data-src|src)\s*=\s*["']([^"']+)["']/i) || [])[1] || "");
    if (!src || src.startsWith("data:") || /logo|placeholder|default|sprite|icon/i.test(src)) continue;
    if ((alt && alt === k) || /\b(byline-author|author-image|author-avatar|author__image|autor-foto|author-photo|avatar)\b/i.test(clase)) return absoluta(src, base);
  }
  return "";
}

// La foto y los perfiles desde su página de autor en el medio (lo que el medio publica de él)
async function completarPerfil(env, r) {
  const html = await bajar(r.perfil, 6000, 400_000).catch(() => "");
  let foto = "", x = "", linkedin = "", bio = "", redes = [];
  if (html) {
    const yo = jsonLd(html).find((o) => tipos(o).some((t) => /Person|ProfilePage/i.test(t)));
    const p = yo && (tipos(yo).some((t) => /ProfilePage/i.test(t)) ? yo.mainEntity : yo);
    if (p && (!p.name || norma(p.name) === norma(r.nombre))) {
      const pp = personaDe(p, new Map(), r.perfil);
      foto = pp?.foto || ""; bio = pp?.bio || ""; redes = pp?.mismos || [];
    }
    if (!foto) foto = fotoEnImg(html, r.nombre, r.perfil);
    if (!foto) { const og = metas(html, ["og:image"])[0]; if (og && !/logo|default|placeholder|share|social/i.test(og)) foto = absoluta(og, r.perfil); }
    const ligas = [...html.matchAll(/href\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].map((m) => m[1]);
    linkedin = redes.find((u) => /linkedin\.com\/in\//i.test(u)) || "";
    x = redes.find((u) => /(x|twitter)\.com\/[^/?#]+/i.test(u)) || "";
    // Ligas a perfiles cerca del nombre en su página: solo si hay una sola de cada una (si hay varias, son las del medio)
    if (!linkedin) { const l = [...new Set(ligas.filter((u) => /linkedin\.com\/in\//i.test(u)))]; if (l.length === 1) linkedin = l[0]; }
  }
  // La cuenta de X que ya trae otro reportero es la del medio o su sección (@Univ_Metropoli), no la suya
  if (x && (await env.DB.prepare("SELECT 1 FROM reporteros WHERE x = ? AND id <> ? LIMIT 1").bind(x, r.id).first().catch(() => null))) x = "";
  await env.DB.prepare("UPDATE reporteros SET foto = COALESCE(foto, NULLIF(?, '')), bio = COALESCE(bio, NULLIF(?, '')), x = COALESCE(x, NULLIF(?, '')), linkedin = COALESCE(linkedin, NULLIF(?, '')), perfil_rev = 1, cambiado = ? WHERE id = ?")
    .bind(foto, bio.slice(0, 400), x, linkedin, Date.now(), r.id).run();
}

// RLR · cada vuelta del reloj: se leen notas que aún no se leen (las nuevas primero, y así hasta repasar todo el almacén)
// Con `ids`: justo esas noticias (las que se le están enseñando a alguien)
export async function repasarFirmas(env, n = POR_VUELTA, ids = null) {
  const db = env.DB;
  const r = ids?.length ? await db.prepare(`SELECT id, url, dominio, fuente FROM articulos WHERE id IN (${ids.map(() => "?").join(",")}) AND autor_rev IS NULL AND titulo IS NOT NULL`).bind(...ids).all()
    : await db.prepare("SELECT id, url, dominio, fuente FROM articulos WHERE autor_rev IS NULL AND titulo IS NOT NULL ORDER BY creado DESC LIMIT ?").bind(n).all();
  const filas = r.results;
  if (filas.length) {
    const nolee = filas.filter((a) => NO_SE_LEEN.test(a.dominio || "") || !/^https?:\/\//.test(a.url || ""));
    if (nolee.length) await db.batch(nolee.map((a) => db.prepare("UPDATE articulos SET autor_rev = 2 WHERE id = ?").bind(a.id)));
    const cola = filas.filter((a) => !nolee.includes(a));
    let hechas = 0;
    const trabaja = async () => {
      for (let a = cola.shift(); a; a = cola.shift()) {
        const html = await bajar(a.url, 6500, 600_000).catch(() => "");
        if (!html) { await db.prepare("UPDATE articulos SET autor_rev = 2 WHERE id = ?").bind(a.id).run(); continue; }
        const medio = String(a.fuente || "").split(" · ")[0] || a.dominio;
        await guardarFirma(env, a, firmaDe(html, a.url, medio)).catch(() => db.prepare("UPDATE articulos SET autor_rev = 2 WHERE id = ?").bind(a.id).run());
        hechas++;
      }
    };
    await Promise.all(Array.from({ length: A_LA_VEZ }, trabaja));
  }
  if (ids?.length) return filas.length;
  // Sus fotos y perfiles, de los que tienen página de autor y aún no se visita (los que más escriben, primero)
  const p = await db.prepare("SELECT id, nombre, perfil FROM reporteros WHERE perfil IS NOT NULL AND perfil_rev IS NULL ORDER BY total DESC LIMIT ?").bind(PERFILES_POR_VUELTA).all();
  await Promise.all(p.results.map((x) => completarPerfil(env, x).catch(() => db.prepare("UPDATE reporteros SET perfil_rev = 2 WHERE id = ?").bind(x.id).run())));
  return filas.length;
}

// La columna que viaja a las tarjetas: el primer reportero de la nota ("id|nombre|1 si tiene foto")
export const FIRMA_SQL = "(SELECT r.id || '|' || r.nombre || '|' || (r.foto IS NOT NULL) FROM notas_reportero n JOIN reporteros r ON r.id = n.reportero WHERE n.art = a.id ORDER BY n.orden LIMIT 1) AS firma";
export function conFirma(o, firma) {
  if (!firma) return o;
  const [id, nombre, foto] = String(firma).split("|");
  return Object.assign(o, { au: nombre, as: id, af: foto === "1" ? 1 : undefined });
}
