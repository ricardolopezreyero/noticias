// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Fotos v3: la foto de la nota siempre manda.
// 1) Se busca la foto del medio en su mejor tamaño: la del feed, sus versiones grandes y, si no trae, la de su página.
// 2) Una revisión con visión mira la foto: qué tan nítida está y dónde está lo importante (para centrarla).
// 3) Si la del medio ya se ve bien, se respeta tal cual. Si es chica o borrosa, se amplía la misma foto (sin inventar nada).
//    Cuando la nota de verdad no trae ninguna, la casa le hace una (garantia.js): ninguna de las 100 del día sale sin foto.
// 4) Las demás fotos que el medio puso dentro de la nota se guardan como galería (hasta cuatro más).
// Siempre se puede volver a la original con un botón en la tarjeta.
import { CORTE } from "./puntaje.js";
import { bajar } from "./fuentes.js";
import { fotoDe, fotoDeclarada, fotosDe } from "./articulo.js";

// RLR · 19-dic-2026: el tope subió de 400 a 3,000 por día (+15,000 para lo que se enseña y la fábrica: puso al día ~11,750 fotos atrasadas), para que las noticias salgan completas el mismo día
const DIA = 864e5, TOPE_DIA = 3000, MARGEN_EXPUESTAS = 15000, POR_VUELTA = 3, GALERIAS_POR_VUELTA = 6, EXTRAS = 4;
const VISION = "@cf/meta/llama-4-scout-17b-16e-instruct", PINTOR = "@cf/black-forest-labs/flux-2-klein-9b";
export const NAVEGADOR = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
// Donde «cosas extrañas» se ven mejor con detalle: ahí sí se ilustra cuando no hay foto que sirva
const TEMAS_ILUSTRABLES = new Set(["ciencia", "espacio", "tecnologia", "ia", "energia", "salud", "autos"]);

export const llaveMejorada = (id) => "m/" + id + ".jpg";
const limita = (n, a, b) => Math.max(a, Math.min(b, n));

// RLR · versiones más grandes de la misma foto, por cómo los medios nombran sus tamaños
export function variantes(u) {
  const out = [];
  let x; try { x = new URL(u); } catch { return out; }
  if (/(^|\.)bing\.(com|net)$/i.test(x.hostname) && x.pathname === "/th") {
    const y = new URL(x); y.searchParams.set("w", "1600"); y.searchParams.set("h", "1000"); y.searchParams.set("c", "14"); y.searchParams.set("rs", "2"); out.push(y.toString());
    return out;
  }
  // WordPress y parecidos: foto-300x200.jpg → foto.jpg
  const sinTam = x.pathname.replace(/-\d{2,4}x\d{2,4}(?=\.(jpe?g|png|webp)$)/i, "").replace(/\/(thumb|thumbnail|small|medium)(?=\/)/i, "/large").replace(/\/news\/tmb\//, "/news/800a/");
  if (sinTam !== x.pathname) { const y = new URL(x); y.pathname = sinTam; out.push(y.toString()); }
  // Parámetros de tamaño en la liga: se pide grande
  const y = new URL(x); let cambio = false;
  for (const k of ["w", "width", "imwidth", "resize-w"]) if (y.searchParams.has(k)) { y.searchParams.set(k, "1600"); cambio = true; }
  for (const k of ["h", "height", "resize", "fit", "crop"]) if (y.searchParams.has(k)) { y.searchParams.delete(k); cambio = true; }
  if (cambio) out.push(y.toString());
  return out;
}

export async function traer(u, ms = 7000, tope = 9_000_000) {
  let x; try { x = new URL(u); } catch { return null; }
  if (!/^https?:$/.test(x.protocol)) return null;
  x.protocol = "https:";
  const r = await fetch(x.toString(), { headers: { "user-agent": NAVEGADOR, accept: "image/webp,image/png,image/jpeg,image/*;q=0.8" }, signal: AbortSignal.timeout(ms), cf: { cacheTtl: 86400, cacheEverything: true } }).catch(() => null);
  if (!r?.ok) return null;
  const tipo = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(tipo)) return null;
  const b = await r.arrayBuffer().catch(() => null);
  return b && b.byteLength > 500 && b.byteLength < tope ? b : null;
}

export const flujo = (b) => new Response(b).body;
export async function medidas(env, b) { try { const i = await env.IMAGES.info(flujo(b)); return i?.width ? { w: i.width, h: i.height } : null; } catch { return null; } }

export async function aJpeg(env, b, transformar, calidad = 84) {
  const r = await (await env.IMAGES.input(flujo(b)).transform(transformar).output({ format: "image/jpeg", quality: calidad })).response();
  return r.arrayBuffer();
}

// Huella visual de 64 puntos: dos copias de la misma foto (otro tamaño, otra liga) dan casi la misma
export async function huellaFoto(env, b) {
  try {
    const u = new Uint8Array(await (await env.IMAGES.input(flujo(b)).transform({ width: 9, height: 8, fit: "squeeze" }).output({ format: "rgb" })).response().arrayBuffer()), n = u.length / 72; if (n !== 3 && n !== 4) return null;
    const g = (x, y) => { const i = (y * 9 + x) * n; return u[i] * 0.3 + u[i + 1] * 0.6 + u[i + 2] * 0.1; }, h = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h.push(g(x, y) > g(x + 1, y) + 1 ? 1 : 0);
    return h;
  } catch { return null; }
}
export const mismaFoto = (a, b) => !!a && !!b && a.reduce((n, x, i) => n + (x !== b[i]), 0) <= 7;

function base64(b) {
  const u = new Uint8Array(b); let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
const deBase64 = (s) => Uint8Array.from(atob(s.replace(/^data:[^,]+,/, "")), (c) => c.charCodeAt(0));

// La foto más grande que se encuentre de la misma nota
async function mejorFuente(env, art, html) {
  const vistas = [];
  const prueba = async (u) => { if (!u || vistas.some((v) => v.u === u)) return; const b = await traer(u); if (!b) return; const m = await medidas(env, b); if (m) vistas.push({ u, b, ...m }); };
  const conVariantes = async (u) => { if (!u) return; await prueba(u); for (const v of variantes(u)) await prueba(v); };
  await conVariantes(art.imagen);
  const ancho = () => Math.max(0, ...vistas.map((v) => Math.min(v.w, v.h * 1.6)));
  // Si no trae o queda chica, la de la página de la nota: la que el medio eligió para compartir, la que declara en sus datos…
  if (ancho() < 900 && html) {
    await conVariantes(fotoDe(html, art.url));
    if (!vistas.length) await conVariantes(fotoDeclarada(html, art.url));
    // …y, si ni así, la primera foto de verdad dentro del texto
    if (!vistas.length) for (const f of fotosDe(html, art.url).slice(0, 3)) { await prueba(f.u); if (ancho() >= 500) break; }
  }
  if (!vistas.length) return null;
  return vistas.sort((a, b) => Math.min(b.w, b.h * 1.6) - Math.min(a.w, a.h * 1.6))[0];
}

// Otra foto de la misma nota, sin contar la que ya no llega
export const otraFuente = (env, art, html) => mejorFuente(env, { ...art, imagen: null }, html).then((f) => (f && f.w >= 300 ? f : null));

// La foto del medio, pedida como se le entrega a quien lee. Si no llega o no es una imagen, null
export async function pedirFoto(liga, signal) {
  let u; try { u = new URL(liga); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  u.protocol = "https:";
  if (/(^|\.)bing\.(com|net)$/i.test(u.hostname) && u.pathname === "/th") { u.searchParams.set("w", "800"); u.searchParams.set("h", "500"); u.searchParams.set("c", "14"); u.searchParams.set("rs", "2"); }
  const r = await fetch(u.toString(), { headers: { "user-agent": NAVEGADOR, accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" }, signal, cf: { cacheTtl: 86400, cacheEverything: true } }).catch(() => null);
  const tipo = (r?.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  return r?.ok && /^image\/(jpeg|png|webp|avif|gif)$/.test(tipo) && Number(r.headers.get("content-length") || 0) <= 8_000_000 ? r : null;
}

// RLR · la galería: las demás fotos que el medio puso dentro de la nota, medidas una por una.
// Dos ligas a la misma foto (en otro tamaño) cuentan como una sola.
export function llaveFoto(u) {
  try {
    const x = new URL(u), partes = decodeURIComponent(x.pathname).toLowerCase().replace(/-\d{2,4}x\d{2,4}(?=\.\w+$)/, "").replace(/-scaled(?=\.\w+$)/, "").replace(/(\.(?:jpe?g|png|webp|avif))[^/]+$/, "$1").split("/").filter(Boolean);
    const archivo = partes.pop() || "";
    // Medios que nombran el archivo por su tamaño (…/foto-3/1366_2000.jpeg): la foto es la carpeta
    if (/^[\dx_-]+\.\w+$/.test(archivo) || archivo.replace(/\.\w+$/, "").length < 6) return x.hostname + "/" + (partes.pop() || "") + (/^[\dx_-]+\.\w+$/.test(archivo) ? "" : "/" + archivo);
    return archivo;
  } catch { return u; }
}
async function huella(b) { const h = new Uint8Array(await crypto.subtle.digest("SHA-1", b)); let s = ""; for (let i = 0; i < 8; i++) s += h[i].toString(16).padStart(2, "0"); return s; }

export async function galeria(env, html, art, portada) {
  if (!html) return [];
  const vistos = new Set(), bytes = new Set(), out = [];
  for (const u of [portada?.u, art.imagen, fotoDe(html, art.url), fotoDeclarada(html, art.url)]) if (u) vistos.add(llaveFoto(u));
  if (portada?.b) bytes.add(await huella(portada.b));
  let intentos = 0;
  for (const f of fotosDe(html, art.url)) {
    if (out.length >= EXTRAS || intentos >= 7) break;
    const k = llaveFoto(f.u); if (vistos.has(k)) continue; vistos.add(k);
    intentos++;
    let u = f.u, b = await traer(u, 5000, 4_500_000), m = b && await medidas(env, b);
    // Si la del texto viene chica, se pide su versión grande
    if (!m || m.w < 900) for (const v of variantes(f.u)) { const b2 = await traer(v, 5000, 4_500_000), m2 = b2 && await medidas(env, b2); if (m2 && (!m || m2.w > m.w)) { u = v; b = b2; m = m2; break; } }
    if (!m || m.w < 600 || m.h < 320 || m.w / m.h > 2.6 || m.w / m.h < 0.65) continue;
    const h = await huella(b); if (bytes.has(h)) continue; bytes.add(h);
    out.push({ u, w: m.w, h: m.h });
  }
  return out;
}

const ESQUEMA = {
  type: "object",
  properties: {
    personas: { type: "boolean", description: "true if real human people or faces are clearly visible" },
    nitidez: { type: "integer", description: "1 = very blurry, pixelated or low quality; 10 = tack sharp, professional" },
    tipo: { type: "string", enum: ["foto", "grafico", "logo", "texto", "captura", "ilustracion"] },
    centro_x: { type: "integer", description: "horizontal position of the main subject, 0 (left) to 100 (right)" },
    centro_y: { type: "integer", description: "vertical position of the main subject, 0 (top) to 100 (bottom)" },
    escena: { type: "string", description: "one English sentence describing what is shown, for an artist" },
  },
  required: ["personas", "nitidez", "tipo", "centro_x", "centro_y", "escena"],
};

export async function revisar(env, chica) {
  const r = await env.AI.run(VISION, {
    messages: [{ role: "user", content: [
      { type: "text", text: "You review the cover photo of a news story. Answer only with JSON: are real people visible, how sharp and high quality the photo looks (1-10, be strict: blur, noise, pixelation, compression artifacts and tiny thumbnails score low), what kind of image it is (foto, grafico for charts/maps, logo, texto for images that are mostly text, captura for screenshots, ilustracion), where the main subject is (0-100 on each axis; for people, the faces), and one sentence describing the scene." },
      { type: "image_url", image_url: { url: "data:image/jpeg;base64," + base64(chica) } },
    ] }],
    response_format: { type: "json_schema", json_schema: ESQUEMA },
    max_tokens: 300, temperature: 0,
  });
  let o = r?.response ?? r;
  if (typeof o === "string") { try { o = JSON.parse(o.slice(o.indexOf("{"), o.lastIndexOf("}") + 1)); } catch { return null; } }
  if (!o || typeof o !== "object") return null;
  return { personas: !!o.personas, nitidez: limita(Number(o.nitidez) || 5, 1, 10), tipo: String(o.tipo || "foto"), cx: limita(Math.round(Number(o.centro_x) || 50), 0, 100), cy: limita(Math.round(Number(o.centro_y) || 45), 0, 100), escena: String(o.escena || "").slice(0, 300) };
}

// RLR · el factor de decisión, de 0 a 100: la mitad es el tamaño real (a 900 px de ancho ya llena bien una tarjeta),
// la otra mitad, qué tan nítida se ve. Un logo, un texto o una captura nunca son buena portada.
export function factorDe(w, h, rev, crudo = false) {
  const ancho = Math.min(w, h * 1.6);
  let f = 0.5 * limita((ancho - 240) / 660, 0, 1) * 100 + 0.5 * rev.nitidez * 10;
  if (!crudo && ["logo", "texto", "captura"].includes(rev.tipo)) f = Math.min(f, 25);
  return Math.round(f);
}

export async function pintar(env, prompt, referencia) {
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("width", "1280"); form.append("height", "800");
  if (referencia) form.append("input_image_0", new Blob([referencia], { type: "image/jpeg" }));
  const cuerpo = new Response(form);
  const r = await env.AI.run(PINTOR, { multipart: { body: cuerpo.body, contentType: cuerpo.headers.get("content-type") } });
  const img = r?.image || r?.result?.image;
  return img ? deBase64(img).buffer : null;
}

export async function mejorar(env, b, w) {
  // La misma foto, más grande y nítida con IA (sin inventar nada que no esté)
  const ancho = limita(w * 2, 1200, 1800);
  try { return await aJpeg(env, b, { width: ancho, fit: { mode: "scale-up", upscale: "generate" } }, 86); }
  catch { return aJpeg(env, b, { width: ancho, fit: "scale-up", upscale: "generate" }, 86); }
}

async function procesar(env, art) {
  const info = { t: Date.now() };
  const html = /(^|\.)news\.google\.com$/i.test(art.dominio || "") ? "" : await bajar(art.url, 7000, 900_000).catch(() => "");
  const fuente = await mejorFuente(env, art, html).catch(() => null);
  // La nota de verdad no trae foto que se pueda bajar: solo se ilustra lo de ciencia y tecnología; lo demás queda con su color
  if (!fuente) {
    if (!TEMAS_ILUSTRABLES.has(art.tema) || (art.calidad ?? 0) < 6) return { v: 0, fotos: [], info: { ...info, por: "sin foto" } };
    const pintada = await pintar(env, ilustracion(art), null);
    return pintada ? { v: 5, c: "50,50", fotos: [], jpg: await aJpeg(env, pintada, { width: 1280 }), info: { ...info, por: "ilustración sin foto" } } : { v: 0, fotos: [], info };
  }
  const fotos = await galeria(env, html, art, fuente).catch(() => []);
  if (fuente.u !== art.imagen) info.antes = art.imagen || "";
  info.w = fuente.w; info.h = fuente.h; if (fotos.length) info.mas = fotos.length;
  const chica = await aJpeg(env, fuente.b, { width: 511, height: 511, fit: "scale-down" }, 82);
  const rev = await revisar(env, chica).catch(() => null);
  if (!rev) return { v: 1, imagen: fuente.u, fotos, info: { ...info, por: "sin revisión" } };
  const factor = factorDe(fuente.w, fuente.h, rev), c = rev.cx + "," + rev.cy;
  Object.assign(info, { factor, nitidez: rev.nitidez, tipo: rev.tipo, personas: rev.personas });
  const ancho = Math.min(fuente.w, fuente.h * 1.6), queda = { v: 1, imagen: fuente.u, c, fotos, info };
  // La del medio ya se ve bien, o ya es grande (lo que le falte de nitidez no se arregla sin inventar): se respeta, solo se centra
  if (factor >= 68 || ancho >= 1100 || ancho < 150) return queda;
  // Chica o borrosa: la misma foto, más grande y nítida. Nunca se recrea ni se cambia por otra.
  const jpg = await mejorar(env, fuente.b, fuente.w).catch(() => null);
  return jpg ? { v: 2, imagen: fuente.u, c, fotos, jpg, info } : queda;
}

function ilustracion(art) {
  return `Editorial photograph for a science and technology news story titled: "${String(art.titulo || "").slice(0, 200)}". ${String(art.resumen || "").slice(0, 300)} Show the object, place or phenomenon itself in high definition with rich detail, cinematic natural light, photorealistic. No people, no faces, no text, no letters, no logos, no watermark.`;
}

// RLR · cada vuelta del reloj revisa unas cuantas de las que están saliendo en el feed (las más nuevas primero), con tope diario
// Con `ids`: justo esas noticias (las que se le están enseñando a alguien), sin los filtros de «las que van saliendo»
export async function mejorarFotos(env, n = POR_VUELTA, ids = null) {
  if (!env.IMAGES || !env.FOTOS) return 0;
  const hechas = await fotosNuevas(env, n, ids).catch(() => 0);
  await galeriasPendientes(env, ids ? ids.length : undefined, ids).catch(() => 0);
  return hechas;
}

// Las notas que ya tenían su foto desde antes: solo se les busca la galería (no gasta revisión ni ampliación)
export async function galeriasPendientes(env, n = GALERIAS_POR_VUELTA, ids = null) {
  const db = env.DB;
  const r = ids?.length ? await db.prepare(`SELECT a.id, a.url, a.imagen, a.dominio FROM articulos a
      WHERE a.id IN (${ids.map(() => "?").join(",")}) AND a.fotos IS NULL AND a.imagen IS NOT NULL AND a.imagen <> '' AND a.foto_v IS NOT NULL
        AND a.dominio NOT LIKE '%news.google.com'`).bind(...ids).all()
  : await db.prepare(`SELECT a.id, a.url, a.imagen, a.dominio FROM articulos a
      WHERE a.fotos IS NULL AND a.imagen IS NOT NULL AND a.imagen <> '' AND a.titulo IS NOT NULL AND a.creado > ? AND COALESCE(a.foto_v, 1) >= 1
        AND a.dominio NOT LIKE '%news.google.com'
        AND EXISTS (SELECT 1 FROM afinidad s WHERE s.art = a.id AND COALESCE(s.fino, s.puntaje) >= ?)
      ORDER BY a.creado DESC LIMIT ?`).bind(Date.now() - 2 * DIA, CORTE, n).all();
  if (!r.results.length) return 0;
  await db.batch(r.results.map((a) => db.prepare("UPDATE articulos SET fotos = '[]' WHERE id = ? AND fotos IS NULL").bind(a.id)));
  const listas = await Promise.all(r.results.map(async (a) => {
    const html = await bajar(a.url, 7000, 900_000).catch(() => "");
    return { id: a.id, fotos: await galeria(env, html, a, { u: a.imagen }).catch(() => []) };
  }));
  const con = listas.filter((x) => x.fotos.length);
  if (con.length) await db.batch(con.map((x) => db.prepare("UPDATE articulos SET fotos = ? WHERE id = ?").bind(JSON.stringify(x.fotos), x.id)));
  return r.results.length;
}

async function fotosNuevas(env, n, ids = null) {
  const db = env.DB, dia = new Date().toISOString().slice(0, 10);
  const uso = await db.prepare("SELECT n FROM fotos_uso WHERE dia = ?").bind(dia).first().catch(() => null);
  // Las que ya se están enseñando tienen su propio margen sobre el tope del día
  if ((uso?.n || 0) >= TOPE_DIA + (ids?.length ? MARGEN_EXPUESTAS : 0)) return 0;
  const r = ids?.length ? await db.prepare(`SELECT a.id, a.url, a.imagen, a.titulo, a.resumen, a.tema, a.calidad, a.dominio FROM articulos a
      WHERE a.id IN (${ids.map(() => "?").join(",")}) AND a.foto_v IS NULL AND a.titulo IS NOT NULL`).bind(...ids).all()
  : await db.prepare(`SELECT a.id, a.url, a.imagen, a.titulo, a.resumen, a.tema, a.calidad, a.dominio FROM articulos a
      WHERE a.foto_v IS NULL AND a.titulo IS NOT NULL AND a.creado > ? AND a.calidad >= 3
        AND EXISTS (SELECT 1 FROM afinidad s WHERE s.art = a.id AND COALESCE(s.fino, s.puntaje) >= ?)
      ORDER BY a.creado DESC LIMIT ?`).bind(Date.now() - 1.5 * DIA, CORTE, n).all();
  if (!r.results.length) return 0;
  // Se apartan primero para que dos vueltas no tomen la misma
  await db.batch(r.results.map((a) => db.prepare("UPDATE articulos SET foto_v = 0 WHERE id = ? AND foto_v IS NULL").bind(a.id)));
  const hechos = await Promise.all(r.results.map(async (a) => {
    let res;
    try { res = await procesar(env, a); } catch (e) { res = { v: 0, info: { t: Date.now(), error: String(e?.message || e).slice(0, 160) } }; }
    if (res.jpg) {
      try { await env.FOTOS.put(llaveMejorada(a.id), res.jpg, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { v: res.v === 5 ? "5" : "foto" } }); }
      catch { res = { v: res.imagen ? 1 : 0, imagen: res.imagen, c: res.c, info: { ...res.info, error: "r2" } }; }
    }
    await db.prepare("UPDATE articulos SET foto_v = ?, foto_c = ?, foto_info = ?, imagen = COALESCE(NULLIF(?, ''), imagen), fotos = ? WHERE id = ?")
      .bind(res.v, res.c || null, JSON.stringify(res.info || {}), res.imagen || "", JSON.stringify(res.fotos || []), a.id).run();
    return res.v;
  }));
  const cuenta = (v) => hechos.filter((x) => (Array.isArray(v) ? v.includes(x) : x === v)).length;
  await db.prepare(`INSERT INTO fotos_uso (dia, n, buenas, mejoradas, recreadas, ilustradas) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (dia) DO UPDATE SET n = n + excluded.n, buenas = buenas + excluded.buenas, mejoradas = mejoradas + excluded.mejoradas, recreadas = recreadas + excluded.recreadas, ilustradas = ilustradas + excluded.ilustradas`)
    .bind(dia, hechos.length, cuenta(1), cuenta(2), cuenta(3), cuenta([4, 5])).run();
  return hechos.length;
}

// La columna que viaja a las tarjetas: 0 sin foto, 1 la del autor, 2-5 la de la casa (y su centro)
// fn = cuántas fotos más trae la nota (la galería)
export const FOTO_SQL = "CASE WHEN a.foto_v >= 2 THEN a.foto_v WHEN a.imagen IS NOT NULL AND a.imagen <> '' THEN 1 ELSE 0 END AS foto, a.foto_c AS fc, CASE WHEN a.fotos IS NOT NULL AND a.fotos <> '[]' THEN json_array_length(a.fotos) ELSE 0 END AS fn";
