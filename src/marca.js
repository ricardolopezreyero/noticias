// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La marca chiquita «noticias.capitaltorreon.com» abajo a la izquierda de las imágenes
// que hacemos nosotros (portadas de papers, sus interpretaciones y las ilustraciones de noticias sin foto).
// Se pone sola la primera vez que alguien pide la imagen: se guarda el original en orig/<llave> y la marcada
// queda en su lugar (customMetadata.marca = "1"), así cada imagen se marca una sola vez. Las fotos de los medios no se tocan.
// ─────────────────────────────────────────────────────────────────────────────
const _RLR = "Ricardo López Reyero";
const flujo = (b) => new Response(b).body;
let firma = null;
// Versión de la marca: al cambiar su tamaño se sube y las ya marcadas se rehacen desde orig/<llave>
export const MARCA = "2";

// Devuelve los bytes para servir (marcados si se pudo; si no, los de siempre) y su tipo
export async function conMarca(env, llave, o) {
  let b = await o.arrayBuffer(), tipo = o.httpMetadata?.contentType || "image/jpeg";
  if (o.customMetadata?.marca === MARCA || !env.IMAGES) return { b, tipo, por: "ya o sin IMAGES" };
  // Ya traía una marca anterior: se parte del original guardado
  const previa = !!o.customMetadata?.marca;
  if (previa) { const g = await env.FOTOS.get("orig/" + llave); if (!g) return { b, tipo, por: "sin original" }; b = await g.arrayBuffer(); }
  try {
    const info = await env.IMAGES.info(flujo(b));
    const W = info?.width || 0; if (W < 320) return { b, tipo, por: "chica " + JSON.stringify(info) };
    if (!firma) { const f = await env.FOTOS.get("marca/firma.png"); if (!f) return { b, tipo, por: "sin firma" }; firma = await f.arrayBuffer(); }
    const ancho = Math.round(Math.min(Math.max(W * 0.1, 110), 170)), m = Math.max(6, Math.round(W * 0.008));
    const r = await (await env.IMAGES.input(flujo(b)).draw(env.IMAGES.input(flujo(firma)).transform({ width: ancho }), { left: m, bottom: m, opacity: 0.75 }).output({ format: "image/jpeg", quality: 88 })).response();
    const out = await r.arrayBuffer();
    if (!previa) await env.FOTOS.put("orig/" + llave, b, { httpMetadata: o.httpMetadata, customMetadata: o.customMetadata || {} });
    await env.FOTOS.put(llave, out, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { ...(o.customMetadata || {}), marca: MARCA } });
    return { b: out, tipo: "image/jpeg", por: "marcada" };
  } catch (e) { console.warn("marca", llave, String(e?.message || e).slice(0, 200)); return { b, tipo, por: "error " + String(e?.message || e).slice(0, 120) }; }
}
