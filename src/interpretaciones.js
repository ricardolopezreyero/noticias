// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Varias IA interpretan el mismo paper.
// Con el mismo texto con que se hace la portada de la casa, se le pide la imagen a Nano Banana (Google) y a GPT Image
// (OpenAI) por sus API oficiales; Midjourney no tiene API y sus imágenes se suben a mano. En la página del paper salen
// en un carrusel, cada una con el nombre de la IA que la hizo. Se guardan en R2 como papers/img/<id>-<ia>.
// El modelo se escoge solo: el mejor de imagen que tenga disponible la llave (no hay que tocar código cuando salga otro).
// ─────────────────────────────────────────────────────────────────────────────
import { llaveImagen } from "./papers.js";

const _RLR = "Ricardo López Reyero";
export const IAS = {
  flux: { nombre: "FLUX.2", de: "Black Forest Labs" },
  nb: { nombre: "Nano Banana", de: "Google" },
  oa: { nombre: "GPT Image", de: "OpenAI" },
  mj: { nombre: "Midjourney", de: "Midjourney" },
};
const ESTILO = "Editorial scientific explainer illustration in one consistent house style: clean flat-shaded 3D shapes, soft studio light, subtle paper grain, palette of deep navy blue, warm amber orange, soft teal and off-white, generous negative space, one clear focal idea that explains the science at a glance, cutaway or diagram-like composition when it helps understanding. Absolutely no text, no letters, no numbers, no labels, no logos, no watermark.";
const secreto = async (x) => (typeof x === "string" ? x : x?.get ? await x.get() : "");
const deBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const tipo = (b) => { const x = new Uint8Array(b.slice(0, 4)); return x[0] === 0x89 ? "image/png" : x[0] === 0xff ? "image/jpeg" : x[0] === 0x52 ? "image/webp" : "image/png"; };

let modeloNb = null, modeloOa = null;
async function elegirNb(llave) {
  if (modeloNb) return modeloNb;
  const j = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=" + llave).then((r) => r.json()).catch(() => ({}));
  const ms = (j.models || []).filter((m) => /image/.test(m.name) && (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => m.name.replace("models/", ""));
  const orden = [/3[.-]?\d*-pro-image/, /3\.1-flash-image(?!.*lite)/, /3-flash-image/, /2\.5-flash-image(?!.*lite)/, /image/];
  for (const o of orden) { const m = ms.find((x) => o.test(x)); if (m) return (modeloNb = m); }
  return (modeloNb = "gemini-2.5-flash-image");
}
async function elegirOa(llave) {
  if (modeloOa) return modeloOa;
  const j = await fetch("https://api.openai.com/v1/models", { headers: { authorization: "Bearer " + llave } }).then((r) => r.json()).catch(() => ({}));
  const ms = (j.data || []).map((m) => m.id).filter((x) => /^gpt-image/.test(x) && !/mini/.test(x)).sort().reverse();
  return (modeloOa = ms[0] || "gpt-image-1");
}

async function conNanoBanana(env, prompt) {
  const llave = await secreto(env.GEMINI_API_KEY); if (!llave) throw new Error("sin GEMINI_API_KEY");
  const modelo = await elegirNb(llave);
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${llave}`, {
    method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(170000),
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } } }),
  });
  const j = await r.json().catch(() => ({}));
  const p = (j.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData?.data);
  if (!p) throw new Error("nano banana " + r.status + " " + JSON.stringify(j).slice(0, 200));
  return { b: deBase64(p.inlineData.data).buffer, modelo };
}
async function conOpenAI(env, prompt, size = "1536x1024", calidad = "high") {
  const llave = await secreto(env.OPENAI_API_KEY); if (!llave) throw new Error("sin OPENAI_API_KEY");
  const modelo = await elegirOa(llave);
  const r = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + llave }, signal: AbortSignal.timeout(170000),
    body: JSON.stringify({ model: modelo, prompt, size, quality: calidad, output_format: "jpeg", output_compression: 88, n: 1 }),
  });
  const j = await r.json().catch(() => ({}));
  const b64 = j.data?.[0]?.b64_json;
  if (!b64) throw new Error("openai " + r.status + " " + JSON.stringify(j).slice(0, 200));
  return { b: deBase64(b64).buffer, modelo };
}

// RLR · fondos de los anuncios (/ads): una imagen vertical con GPT Image
export const fondoAnuncio = (env, prompt) => conOpenAI(env, prompt, "1024x1536");

// RLR · la foto de una noticia del día que no trae: GPT Image y, si no contesta, Nano Banana
export async function fotoEditorial(env, prompt) {
  const fallas = [];
  for (const fn of [() => conOpenAI(env, prompt, "1536x1024", "high"), () => conNanoBanana(env, prompt)]) { try { return await fn(); } catch (e) { fallas.push(String(e?.message || e).slice(0, 180)); } }
  throw new Error(fallas.join(" | "));
}

// Las interpretaciones de un paper: las que falten, todas a la vez
export async function interpretar(env, id) {
  const p = await env.DB.prepare("SELECT id, titulo_orig, datos, interpretaciones FROM papers WHERE id = ?").bind(id).first();
  if (!p) return "no existe";
  const d = JSON.parse(p.datos || "{}"), ya = JSON.parse(p.interpretaciones || "[]");
  const prompt = ((d.imagenes || [])[0]?.prompt || p.titulo_orig) + " " + ESTILO;
  const faltan = [["nb", conNanoBanana], ["oa", conOpenAI]].filter(([k]) => !ya.some((x) => x.ia === k));
  const hechas = await Promise.all(faltan.map(async ([k, fn]) => {
    try { const r = await fn(env, prompt); await env.FOTOS.put(llaveImagen(id) + "-" + k, r.b, { httpMetadata: { contentType: tipo(r.b), cacheControl: "public, max-age=31536000, immutable" } }); return { ia: k, modelo: r.modelo, t: Date.now() }; }
    catch (e) { console.warn("interpretar", k, id, String(e?.message || e).slice(0, 300)); return null; }
  }));
  // Se vuelve a leer justo antes de guardar: otra IA (o las de Midjourney, que se suben a mano) pudo llegar mientras tanto
  const hoy = JSON.parse((await env.DB.prepare("SELECT interpretaciones FROM papers WHERE id = ?").bind(id).first())?.interpretaciones || "[]");
  const todas = [...hoy, ...hechas.filter((x) => x && !hoy.some((y) => y.ia === x.ia))];
  await env.DB.prepare("UPDATE papers SET interpretaciones = ? WHERE id = ?").bind(JSON.stringify(todas), id).run();
  return hechas.every(Boolean) ? "listo" : "a medias";
}
