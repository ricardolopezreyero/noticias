// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// La noticia narrada: la voz de Camila lee el título y la noticia como la contamos nosotros (titular, entrada,
// lo importante y por qué importa), nunca el texto del autor. Se hace una sola vez por noticia: el audio y los tiempos
// de cada palabra se guardan en R2 y de ahí en adelante se sirven tal cual. La página pinta en amarillo la palabra que va.
import { importanteDe } from "./buscador.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const CAMILA = "spPXlKT5a4JMfbhPRAzA";               // la voz de la casa para narrar (biblioteca de ElevenLabs, mexicana)
// El modelo más nuevo de ElevenLabs en su versión turbo (cuesta la mitad por carácter que el anterior). En esta
// generación solo cuentan dos ajustes: estabilidad (alta = entrega pareja, de noticiero) y parecido a la voz.
// El tono se le pide con una indicación entre corchetes al principio del guion: no se lee en voz alta.
const MODELO = "eleven_v4_turbo";
const AJUSTES = { stability: 0.8, similarity_boost: 0.8 };
const TONO = "[calm, warm news anchor narration, smooth and steady]";
const TOPE_CARACTERES = 1800;                          // una narración nunca pasa de aquí (unos dos minutos)
export const NUEVAS_AL_DIA = { persona: 25, casa: 120 };   // narraciones NUEVAS por día (las ya hechas no cuentan)
const secreto = async (x) => (typeof x === "string" ? x : x && typeof x.get === "function" ? await x.get().catch(() => "") : "");
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const llaveDe = (id, ext) => `voz/${id}.${ext}`;

// Lo que se lee, parte por parte. Cada parte es un pedazo de la pantalla del lector (k): t título · r entrada ·
// h «Lo importante» · p un punto · qh «Por qué importa» · q su texto
function partesDe(a, n) {
  const limpio = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const partes = [{ k: "t", x: limpio(a.titulo || a.titulo_orig) }];
  if (limpio(a.resumen)) partes.push({ k: "r", x: limpio(a.resumen) });
  const puntos = (n?.puntos || []).map(limpio).filter(Boolean);
  if (puntos.length) { partes.push({ k: "h", x: "Lo importante" }); for (const p of puntos) partes.push({ k: "p", x: p }); }
  if (limpio(n?.porque)) partes.push({ k: "qh", x: "Por qué importa" }, { k: "q", x: limpio(n.porque) });
  // Si se pasa del tope, se quitan puntos del final (el título y la entrada siempre van)
  const largo = () => partes.reduce((s, p) => s + p.x.length + 3, 0);
  while (largo() > TOPE_CARACTERES && partes.length > 2) partes.pop();
  if (partes.at(-1).k === "h" || partes.at(-1).k === "qh") partes.pop();
  return partes;
}

// El texto que oye ElevenLabs: cada parte termina en punto y va en su propio párrafo (respira entre una y otra).
// Se anota dónde empieza cada parte para regresar del tiempo por carácter al tiempo por palabra.
function guionDe(partes) {
  let texto = TONO + "\n";
  for (const p of partes) {
    if (texto.length > TONO.length + 1) texto += "\n\n";
    p.desde = texto.length;
    texto += p.x + (/[.!?…:»"”)]$/.test(p.x) ? "" : ".");
  }
  return texto;
}

async function hablar(env, texto) {
  const proxy = env.ELEVEN_PROXY_URL, llave = proxy ? "" : (await secreto(env.ELEVENLABS_API_KEY)).trim();
  if (!proxy && !llave) throw new Error("sin llave de voz");
  const r = await fetch(`${proxy || "https://api.elevenlabs.io"}/v1/text-to-speech/${CAMILA}/with-timestamps?output_format=mp3_44100_96`, {
    method: "POST",
    headers: { ...(proxy ? { "x-video-token": env.ELEVEN_PROXY_TOKEN || "" } : { "xi-api-key": llave }), "content-type": "application/json" },
    body: JSON.stringify({ text: texto, model_id: MODELO, language_code: "es", voice_settings: AJUSTES }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!r.ok) throw new Error(`voz ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

const deBase64 = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

// Cada palabra con su tiempo: [texto, desde, hasta] (segundos, con dos decimales)
function tiempos(partes, texto, al) {
  const ini = al.character_start_times_seconds, fin = al.character_end_times_seconds, tope = ini.length - 1;
  const t2 = (x) => Math.round(x * 100) / 100;
  return partes.map((p) => {
    const palabras = [];
    for (const m of p.x.matchAll(/\S+/g)) {
      const a = Math.min(p.desde + m.index, tope), b = Math.min(p.desde + m.index + m[0].length - 1, tope);
      palabras.push([m[0], t2(ini[a]), t2(fin[b])]);
    }
    return { k: p.k, w: palabras };
  });
}

// RLR · la narración de una noticia: si ya existe, sale de R2; si no, se hace (una sola vez, con candado)
// RLR · interruptor de la voz narrada. Apagada el 16-dic-2026 por decisión de Ricardo («ahorita no quiero gastar en cosas
// innecesarias»): no se genera ninguna narración nueva. Para volver a prenderla: true aquí y VOZ_ACTIVA en publico/app.js.
export const VOZ_ACTIVA = false;

export async function vozDe(env, id, puede) {
  const db = env.DB, r2 = env.FOTOS;
  const lista = async () => { const o = await r2.get(llaveDe(id, "json")); return o ? await o.json() : null; };
  let v = await lista();
  // Las narraciones hechas con una voz anterior se rehacen una sola vez, la siguiente vez que alguien las pide,
  // para que todas las noticias suenen igual. Si no se puede (tope del día, falla), se sirve la que ya había.
  const vieja = v && v.m !== MODELO ? v : null;
  if (v && !vieja) { db.prepare("UPDATE voces SET oidas = oidas + 1 WHERE art = ?").bind(id).run().catch(() => {}); return v; }
  if (!VOZ_ACTIVA) return vieja || { error: "apagada" };     // apagada: solo se sirve lo que ya estaba hecho, nada nuevo se paga
  // ¿Alguien más la está haciendo en este momento? Se le espera (hasta 40 s) en lugar de pagarla dos veces
  const ahora = Date.now();
  const fila = await db.prepare("SELECT estado, creado FROM voces WHERE art = ?").bind(id).first();
  if (fila && fila.estado === 0 && ahora - fila.creado < 90_000) {
    for (let i = 0; i < 20; i++) { await espera(2000); if ((v = await lista())) return v; }
    return { error: "tarda" };
  }
  if (!(await puede())) return vieja || { error: "tope" };
  const a = await db.prepare("SELECT id, titulo, titulo_orig, resumen FROM articulos WHERE id = ? AND titulo IS NOT NULL").bind(id).first();
  if (!a) return vieja || { error: "no" };
  await db.prepare("INSERT INTO voces (art, estado, creado) VALUES (?, 0, ?) ON CONFLICT (art) DO UPDATE SET estado = 0, creado = excluded.creado").bind(id, ahora).run();
  try {
    const n = await importanteDe(env, id).catch(() => null);
    const partes = partesDe(a, n), texto = guionDe(partes);
    const j = await hablar(env, texto);
    const al = j.alignment;
    if (!j.audio_base64 || !al?.character_start_times_seconds?.length) throw new Error("voz sin tiempos");
    const dur = Math.round(al.character_end_times_seconds.at(-1) * 100) / 100;
    v = { id, dur, m: MODELO, partes: tiempos(partes, texto, al) };
    await r2.put(llaveDe(id, "mp3"), deBase64(j.audio_base64), { httpMetadata: { contentType: "audio/mpeg" } });
    await r2.put(llaveDe(id, "json"), JSON.stringify(v), { httpMetadata: { contentType: "application/json" } });
    await db.prepare("UPDATE voces SET estado = 1, caracteres = ?, dur = ?, modelo = ?, oidas = oidas + 1 WHERE art = ?").bind(texto.length, dur, MODELO, id).run();
    return v;
  } catch (e) {
    console.error("voz", id, e?.message || e);
    if (vieja) { await db.prepare("UPDATE voces SET estado = 1 WHERE art = ?").bind(id).run().catch(() => {}); return vieja; }
    await db.prepare("DELETE FROM voces WHERE art = ? AND estado = 0").bind(id).run().catch(() => {});
    return { error: "fallo" };
  }
}

// Cuántas narraciones nuevas se han hecho hoy en toda la casa
export const nuevasHoy = async (env) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM voces WHERE creado > ?").bind(Date.now() - 86_400_000).first().catch(() => null))?.n || 0;

// RLR · /voz/<id>.mp3: el audio, por pedazos (Range) para que el teléfono pueda adelantar y regresar
export async function audioVoz(env, req, id) {
  const cab = { "content-type": "audio/mpeg", "accept-ranges": "bytes", "cache-control": "public, max-age=2592000", "x-content-type-options": "nosniff" };
  const rango = req.headers.get("range");
  let o = null;
  try { o = await env.FOTOS.get(llaveDe(id, "mp3"), rango ? { range: req.headers } : undefined); } catch { o = await env.FOTOS.get(llaveDe(id, "mp3")); }
  if (!o) return new Response("No existe", { status: 404, headers: { "cache-control": "no-store" } });
  if (rango && o.range && (o.range.offset != null || o.range.suffix != null)) {
    const largo = o.range.length ?? (o.range.suffix != null ? Math.min(o.range.suffix, o.size) : o.size - (o.range.offset || 0));
    const desde = o.range.offset ?? o.size - largo;
    return new Response(o.body, { status: 206, headers: { ...cab, "content-range": `bytes ${desde}-${desde + largo - 1}/${o.size}`, "content-length": String(largo) } });
  }
  return new Response(o.body, { headers: { ...cab, "content-length": String(o.size) } });
}
