// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Fotos v2: la casa controla cómo se ve cada tarjeta.
// 1) Se busca una versión más grande de la misma foto (la del medio en su tamaño completo o la de su página).
// 2) Una revisión con visión mira la foto: qué tan nítida está, si hay personas, qué es y dónde está lo importante.
// 3) Factor de decisión: si la del autor ya es buena, se respeta tal cual (solo se centra). Si no:
//    con personas, se mejora la misma foto (más nítida, sin inventar caras); sin personas, se recrea igualita en alta;
//    si lo que traía era un logo o un texto (o nada), y es de ciencia o tecnología, se hace una ilustración.
// Siempre se puede volver a la original con un botón en la tarjeta.
import { CORTE } from "./puntaje.js";
import { bajar } from "./fuentes.js";
import { fotoDe } from "./articulo.js";

const DIA = 864e5, TOPE_DIA = 400, POR_VUELTA = 3;
const VISION = "@cf/meta/llama-4-scout-17b-16e-instruct", PINTOR = "@cf/black-forest-labs/flux-2-klein-9b";
const NAVEGADOR = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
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

export async function traer(u, ms = 7000) {
  let x; try { x = new URL(u); } catch { return null; }
  if (!/^https?:$/.test(x.protocol)) return null;
  x.protocol = "https:";
  const r = await fetch(x.toString(), { headers: { "user-agent": NAVEGADOR, accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" }, signal: AbortSignal.timeout(ms), cf: { cacheTtl: 86400, cacheEverything: true } }).catch(() => null);
  if (!r?.ok) return null;
  const tipo = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(tipo)) return null;
  const b = await r.arrayBuffer().catch(() => null);
  return b && b.byteLength > 500 && b.byteLength < 9_000_000 ? b : null;
}

const flujo = (b) => new Response(b).body;
async function medidas(env, b) { try { const i = await env.IMAGES.info(flujo(b)); return i?.width ? { w: i.width, h: i.height } : null; } catch { return null; } }

async function aJpeg(env, b, transformar, calidad = 84) {
  const r = await (await env.IMAGES.input(flujo(b)).transform(transformar).output({ format: "image/jpeg", quality: calidad })).response();
  return r.arrayBuffer();
}

function base64(b) {
  const u = new Uint8Array(b); let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
const deBase64 = (s) => Uint8Array.from(atob(s.replace(/^data:[^,]+,/, "")), (c) => c.charCodeAt(0));

// La foto más grande que se encuentre de la misma nota
async function mejorFuente(env, art) {
  const vistas = [];
  const prueba = async (u) => { if (!u || vistas.some((v) => v.u === u)) return; const b = await traer(u); if (!b) return; const m = await medidas(env, b); if (m) vistas.push({ u, b, ...m }); };
  await prueba(art.imagen);
  for (const v of variantes(art.imagen)) await prueba(v);
  const ancho = () => Math.max(0, ...vistas.map((v) => Math.min(v.w, v.h * 1.6)));
  // Si aún queda chica, la de la página de la nota (la que el medio eligió para compartir)
  if (ancho() < 900 && !/(^|\.)news\.google\.com$/i.test(art.dominio || "")) {
    const html = await bajar(art.url, 6500, 450_000).catch(() => "");
    const og = html ? fotoDe(html, art.url) : "";
    if (og) { await prueba(og); for (const v of variantes(og)) await prueba(v); }
  }
  if (!vistas.length) return null;
  return vistas.sort((a, b) => Math.min(b.w, b.h * 1.6) - Math.min(a.w, a.h * 1.6))[0];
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

async function revisar(env, chica) {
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

async function pintar(env, prompt, referencia) {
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
  const fuente = art.imagen ? await mejorFuente(env, art).catch(() => null) : null;
  // La nota no trae foto que se pueda bajar: solo se ilustra lo de ciencia y tecnología; lo demás queda con su color
  if (!fuente) {
    if (!TEMAS_ILUSTRABLES.has(art.tema) || (art.calidad ?? 0) < 6) return { v: 0, info: { ...info, por: "sin foto" } };
    const pintada = await pintar(env, ilustracion(art), null);
    return pintada ? { v: 5, c: "50,50", jpg: await aJpeg(env, pintada, { width: 1280 }), info: { ...info, por: "ilustración sin foto" } } : { v: 0, info };
  }
  if (fuente.u !== art.imagen) info.antes = art.imagen;
  info.w = fuente.w; info.h = fuente.h;
  const chica = await aJpeg(env, fuente.b, { width: 511, height: 511, fit: "scale-down" }, 82);
  const rev = await revisar(env, chica).catch(() => null);
  if (!rev) return { v: 1, imagen: fuente.u, info: { ...info, por: "sin revisión" } };
  const factor = factorDe(fuente.w, fuente.h, rev), c = rev.cx + "," + rev.cy;
  Object.assign(info, { factor, nitidez: rev.nitidez, tipo: rev.tipo, personas: rev.personas });
  // La del autor ya está bien: se respeta, solo se centra
  if (factor >= 68) return { v: 1, imagen: fuente.u, c, info };
  const ancho = Math.min(fuente.w, fuente.h * 1.6), queda = { v: 1, imagen: fuente.u, c, info };
  const mejorada = async () => { const jpg = await mejorar(env, fuente.b, fuente.w).catch(() => null); return jpg ? { v: 2, imagen: fuente.u, c, jpg, info } : queda; };
  // Un logo, un texto o una captura chicos o borrosos no dicen nada de la nota: en ciencia y tecnología se ilustra.
  // Si se ven bien (una foto profesional de una marca, por ejemplo), son del autor y se quedan.
  if (["logo", "texto", "captura"].includes(rev.tipo)) {
    if (rev.personas || !TEMAS_ILUSTRABLES.has(art.tema) || factorDe(fuente.w, fuente.h, rev, true) >= 60) return queda;
    const pintada = await pintar(env, ilustracion(art), null).catch(() => null);
    return pintada ? { v: 4, imagen: fuente.u, c: "50,50", jpg: await aJpeg(env, pintada, { width: 1280 }), info } : queda;
  }
  // Ya es grande: lo que le falte de nitidez no lo arregla nada sin inventar; se respeta
  if (ancho >= 1100) return queda;
  // Con personas nunca se recrea una cara, y un gráfico o un mapa traen datos y letras que no se deben inventar:
  // se mejora la misma imagen (más grande y nítida). Igual si es tan chica que recrearla sería imaginarla.
  if (rev.personas || rev.tipo === "grafico" || ancho < 320) return ancho >= 150 ? mejorada() : queda;
  // Sin personas: la misma foto, recreada en alta definición, con la misma composición
  const rara = TEMAS_ILUSTRABLES.has(art.tema);
  const prompt = `Recreate image 0 as the same photograph in high definition: same subject, same composition and framing, same colors and lighting. ${rev.escena} Sharp focus, crisp fine detail${rara ? ", rich scientific and technical detail" : ""}, photorealistic, natural. No text, no letters, no watermark, no logos, no borders.`;
  const pintada = await pintar(env, prompt, chica).catch(() => null);
  if (!pintada) return mejorada();
  return { v: 3, imagen: fuente.u, c, jpg: await aJpeg(env, pintada, { width: 1280 }), info };
}

function ilustracion(art) {
  return `Editorial photograph for a science and technology news story titled: "${String(art.titulo || "").slice(0, 200)}". ${String(art.resumen || "").slice(0, 300)} Show the object, place or phenomenon itself in high definition with rich detail, cinematic natural light, photorealistic. No people, no faces, no text, no letters, no logos, no watermark.`;
}

// RLR · cada vuelta del reloj revisa unas cuantas de las que están saliendo en el feed (las más nuevas primero), con tope diario
export async function mejorarFotos(env, n = POR_VUELTA) {
  if (!env.IMAGES || !env.FOTOS) return 0;
  const db = env.DB, dia = new Date().toISOString().slice(0, 10);
  const uso = await db.prepare("SELECT n FROM fotos_uso WHERE dia = ?").bind(dia).first().catch(() => null);
  if ((uso?.n || 0) >= TOPE_DIA) return 0;
  const r = await db.prepare(`SELECT a.id, a.url, a.imagen, a.titulo, a.resumen, a.tema, a.calidad, a.dominio FROM articulos a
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
      try { await env.FOTOS.put(llaveMejorada(a.id), res.jpg, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" } }); }
      catch { res = { v: res.imagen ? 1 : 0, imagen: res.imagen, c: res.c, info: { ...res.info, error: "r2" } }; }
    }
    await db.prepare("UPDATE articulos SET foto_v = ?, foto_c = ?, foto_info = ?, imagen = COALESCE(NULLIF(?, ''), imagen) WHERE id = ?")
      .bind(res.v, res.c || null, JSON.stringify(res.info || {}), res.imagen || "", a.id).run();
    return res.v;
  }));
  const cuenta = (v) => hechos.filter((x) => (Array.isArray(v) ? v.includes(x) : x === v)).length;
  await db.prepare(`INSERT INTO fotos_uso (dia, n, buenas, mejoradas, recreadas, ilustradas) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (dia) DO UPDATE SET n = n + excluded.n, buenas = buenas + excluded.buenas, mejoradas = mejoradas + excluded.mejoradas, recreadas = recreadas + excluded.recreadas, ilustradas = ilustradas + excluded.ilustradas`)
    .bind(dia, hechos.length, cuenta(1), cuenta(2), cuenta(3), cuenta([4, 5])).run();
  return hechos.length;
}

// La columna que viaja a las tarjetas: 0 sin foto, 1 la del autor, 2-5 la de la casa (y su centro)
export const FOTO_SQL = "CASE WHEN a.foto_v >= 2 THEN a.foto_v WHEN a.imagen IS NOT NULL AND a.imagen <> '' THEN 1 ELSE 0 END AS foto, a.foto_c AS fc";
