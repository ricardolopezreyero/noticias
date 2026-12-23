// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La garantía de foto: ninguna noticia de las 100 del día sale sin foto.
// Cada minuto se comprueba, una por una, que la foto de cada noticia de las ediciones de verdad se pueda ver:
// 1) la del medio, tal como se le entrega a quien lee;  2) si el medio ya no la entrega, otra de la misma nota;
// 3) si de plano no hay, la casa le hace una: un director de arte lee la nota, describe la escena y se pinta.
// Las hechas por la casa salen con su letrero de «Ilustración»: nunca se hacen pasar por la foto del hecho.
// Al terminar con las ediciones sigue, poco a poco, con las demás noticias completas del almacén.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON } from "./ia.js";
import { bajar } from "./fuentes.js";
import { fotoEditorial } from "./interpretaciones.js";
import { otraFuente, pintar, aJpeg, llaveMejorada, pedirFoto } from "./fotos.js";

const _RLR = "Ricardo López Reyero";
const REVISAR = 100, A_LA_VEZ = 12, PINTAR = 9, PINTORES = 3, MEJORES_AL_DIA = 40, ATORADA = 12 * 60_000;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function aLaVez(xs, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, xs.length) }, async () => { while (i < xs.length) { const x = xs[i++]; await fn(x).catch((e) => console.warn("garantía:", x.id, String(e?.message || e).slice(0, 200))); } }));
}

// ¿La foto del medio se puede ver? Se pide igual que para quien lee; basta con el principio (así no pesa en memoria)
async function seVe(liga) {
  for (let k = 0; k < 2; k++) {
    if (k) await espera(1500);
    const r = await pedirFoto(liga, AbortSignal.timeout(12000)).catch(() => null);
    if (!r?.body) continue;
    let n = 0; const lector = r.body.getReader();
    try { while (n < 2000) { const { done, value } = await lector.read(); if (done) break; n += value.byteLength; } } catch { n = 0; }
    lector.cancel().catch(() => {});
    if (n >= 1500) return true;
  }
  return false;
}

const DIRECTOR = `Eres el director de fotografía de un periódico. Lees una noticia que no tiene foto y describes la mejor imagen editorial para acompañarla.
Reglas:
- Una sola escena concreta y fotografiable que haga entender de qué trata la noticia de un vistazo: el lugar, el objeto, el trabajo o el fenómeno. Nada de collages, símbolos trillados, robots humanoides, cerebros brillantes ni hologramas.
- Específica: si la noticia es de una ciudad o país, que se note en la arquitectura, la luz y los objetos.
- Nunca muestres a una persona real ni a alguien que pueda confundirse con ella. Si hace falta gente, que sea anónima: de espaldas, a lo lejos o solo las manos.
- Nunca recrees el hecho como si hubiera una foto de él: en accidentes, delitos, guerras o muertes, muestra el lugar o un objeto en calma, sin víctimas ni violencia.
- Sin texto, letras, números, banderas inventadas, logotipos ni marcas.
Contesta solo JSON: {"escena": "descripción en inglés de 40 a 80 palabras: sujeto, lugar, encuadre, luz y lente"}`;

export async function escenaDe(env, a) {
  let imp = ""; try { const o = JSON.parse(a.importante || "null"); imp = JSON.stringify(o?.puntos || o?.texto || o || "").slice(0, 1500); } catch {}
  const r = await pedirJSON(env, DIRECTOR, `TÍTULO: ${a.titulo}\nRESUMEN: ${a.resumen || ""}\nTEMA: ${a.tema || ""}\nPAÍS DEL MEDIO: ${a.pais || ""}\n${imp}`, { tokens: 2000, ms: 60000 }).catch(() => null);
  return String(r?.escena || "").slice(0, 900) || `The place or object at the heart of this news story, seen in real life: "${String(a.titulo).slice(0, 200)}"`;
}
export const CAMARA = " Award-winning editorial photograph for a newspaper, photorealistic, natural light, rich real texture, clear focal point, horizontal framing with the subject near the center. Any people are anonymous and seen from behind or far away. Absolutely no text, letters, numbers, logos or watermarks.";

// La foto hecha por la casa. Para las ediciones, primero los mejores pintores (con tope diario); si no contestan, el de siempre.
async function hacerFoto(env, a, mejor) {
  const escena = await escenaDe(env, a), prompt = escena + CAMARA;
  let r = mejor ? await fotoEditorial(env, prompt).catch((e) => { console.warn("garantía: mejores pintores", String(e?.message || e).slice(0, 400)); return null; }) : null;
  if (!r) {
    // Si el pintor rechaza la escena, se pide una más tranquila antes de rendirse
    for (const p of [prompt, `A calm, empty real-world place related to ${a.tema || "current events"}, early morning light, wide shot.` + CAMARA]) {
      const b = await pintar(env, p, null).catch((e) => { console.warn("garantía: flux", String(e?.message || e).slice(0, 160)); return null; });
      if (b) { r = { b, modelo: "flux" }; break; }
    }
  }
  if (!r) return null;
  const jpg = await aJpeg(env, r.b, { width: 1280 }, 86).catch(() => r.b);
  await env.FOTOS.put(llaveMejorada(a.id), jpg, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { v: "5" } });
  await env.DB.prepare("UPDATE articulos SET foto_v = 5, foto_c = '50,50', foto_info = ?, fotos = COALESCE(fotos, '[]') WHERE id = ?").bind(JSON.stringify({ t: Date.now(), por: "hecha por la casa", con: r.modelo, escena: escena.slice(0, 300) }), a.id).run();
  return r.modelo;
}

const marca = (env, id, r, con = null) => env.DB.prepare("INSERT INTO fotos_ok (art, r, con, t) VALUES (?, ?, ?, ?) ON CONFLICT (art) DO UPDATE SET r = excluded.r, con = excluded.con, t = excluded.t").bind(id, r, con, Date.now()).run();

// Si a quien lee no le llega la foto del medio, se vuelve a revisar en la siguiente vuelta. `con` cuenta sus caídas:
// a la segunda ya no se le cree al medio (a veces le contesta a la revisión y no al lector) y se busca otra o se hace
export const fotoCaida = (env, id) => env.DB.prepare("UPDATE fotos_ok SET r = 'caida', con = COALESCE(con, 0) + 1 WHERE art = ? AND r = 'medio'").bind(id).run().catch(() => null);

export async function asegurarFotos(env) {
  const db = env.DB, ahora = Date.now();
  await db.prepare("DELETE FROM fotos_ok WHERE (r = 'revisando' AND t < ?) OR (r = 'no' AND t < ?)").bind(ahora - ATORADA, ahora - 6 * 36e5).run();
  const COLS = "a.id, a.url, a.imagen, a.titulo, a.resumen, a.importante, a.tema, a.pais, a.dominio, a.foto_v, k.con AS caidas";
  let ed = true, r = (await db.prepare(`SELECT ${COLS}, MAX(l.dia) AS dia, MIN(j.key) AS lugar FROM lotes l, json_each(l.ids) j JOIN articulos a ON a.id = j.value LEFT JOIN fotos_ok k ON k.art = a.id
      WHERE l.ids IS NOT NULL AND (k.art IS NULL OR k.r = 'caida') GROUP BY a.id ORDER BY (COALESCE(a.imagen, '') = '' AND COALESCE(a.foto_v, 0) < 2) DESC, dia DESC, lugar LIMIT ?`).bind(REVISAR).all()).results;
  if (!r.length) { ed = false; r = (await db.prepare(`SELECT ${COLS} FROM articulos a LEFT JOIN fotos_ok k ON k.art = a.id WHERE a.lista > 0 AND (k.art IS NULL OR k.r = 'caida') ORDER BY a.creado DESC LIMIT ?`).bind(REVISAR).all()).results; }
  if (!r.length) return null;
  // Se apartan primero: dos vueltas no toman la misma
  await db.batch(r.map((a) => db.prepare("INSERT INTO fotos_ok (art, r, t) VALUES (?, 'revisando', ?) ON CONFLICT (art) DO UPDATE SET r = 'revisando', t = excluded.t WHERE r = 'caida'").bind(a.id, ahora)));
  const faltan = []; let bien = 0;
  await aLaVez(r, A_LA_VEZ, async (a) => {
    if ((a.foto_v || 0) >= 2 && await env.FOTOS.head(llaveMejorada(a.id))) { bien++; return marca(env, a.id, "casa"); }
    if (a.imagen && !(a.caidas >= 2) && await seVe(a.imagen)) { bien++; return marca(env, a.id, "medio", a.caidas); }
    faltan.push(a);
  });
  // Las que no caben en esta vuelta se sueltan para la siguiente
  const estas = faltan.slice(0, PINTAR), luego = faltan.slice(PINTAR);
  if (luego.length) await db.batch(luego.map((a) => db.prepare("DELETE FROM fotos_ok WHERE art = ? AND r = 'revisando'").bind(a.id)));
  let cupo = ed ? MEJORES_AL_DIA - ((await db.prepare("SELECT COUNT(*) AS n FROM fotos_ok WHERE r = 'pintada' AND con <> 'flux' AND t > ?").bind(ahora - 864e5).first())?.n || 0) : 0;
  let halladas = 0, hechas = 0;
  await aLaVez(estas, PINTORES, async (a) => {
    // Antes de hacer una, se busca otra vez en la página de la nota
    const html = /(^|\.)news\.google\.com$/i.test(a.dominio || "") ? "" : await bajar(a.url, 7000, 900_000).catch(() => "");
    const f = html ? await otraFuente(env, a, html).catch(() => null) : null;
    if (f && f.u !== a.imagen && await seVe(f.u)) {
      await db.prepare("UPDATE articulos SET imagen = ?, foto_v = 1, foto_c = NULL WHERE id = ?").bind(f.u, a.id).run();
      halladas++; return marca(env, a.id, "medio");
    }
    const con = await hacerFoto(env, a, cupo-- > 0);
    if (con) hechas++;
    await marca(env, a.id, con ? "pintada" : "no", con);
  });
  if (faltan.length) console.log("garantía de foto:", ed ? "ediciones" : "almacén", "revisadas", r.length, "bien", bien, "otra del medio", halladas, "hechas", hechas, "quedan", luego.length);
  return { ed, revisadas: r.length, bien, halladas, hechas };
}
