// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La imagen que sale al compartir cualquier liga del sitio (WhatsApp, Facebook, X, LinkedIn, iMessage).
// Siempre JPG de 1200×630 y ligera: es lo único que todas esas apps enseñan sin fallar (varias no abren AVIF ni WebP ni fotos pesadas).
//   /og/n/<id>.jpg  una noticia: su foto, recortada donde está lo importante; si no tiene o ya no carga, su titular dibujado
//   /og/p/<id>.jpg  un paper, y /og/u/<id>.jpg un unicornio: su imagen
//   /og/l/<ruta>.jpg  cualquier otra página: su título, de qué trata y tres fotos de lo que trae hoy. Se arma leyendo la propia
//   página, así que una sección nueva sale con su imagen sin hacer nada. Se rehace cada día.
// Se hace una vez y se guarda en R2. Todo el dibujo corre aquí; solo lo muy raro (AVIF, fotos gigantes) pasa por Images.
// ─────────────────────────────────────────────────────────────────────────────
import encode, { init as iniciaEnc } from "@jsquash/jpeg/encode.js";
import decodeJpg, { init as iniciaJpg } from "@jsquash/jpeg/decode.js";
import decodeWebp, { init as iniciaWebp } from "@jsquash/webp/decode.js";
import ENC from "@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm";
import DEC from "@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm";
import WEBP from "@jsquash/webp/codec/dec/webp_dec.wasm";
import { pixeles, svgNoticia, svgPagina } from "./tarjeta.js";
import { NAVEGADOR, llaveMejorada, flujo } from "./fotos.js";
import { TEMAS } from "./fuentes.js";
import { nombreMedio } from "./sitios.js";

const _RLR = "Ricardo López Reyero", W = 1200, H = 630, SERIE = "og/4/", TEXTO = "2";
let motor = null;
const arranca = () => (motor ||= Promise.all([iniciaEnc(ENC), iniciaJpg(DEC), iniciaWebp(WEBP)]).catch((e) => { motor = null; throw e; }));
const hoy = () => new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10);

// ── De la foto como venga a píxeles ──
const formato = (b) => b[0] === 0xff && b[1] === 0xd8 ? "jpg" : b[0] === 0x89 && b[1] === 0x50 ? "png" : b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 ? "webp" : "otro";
function medidasDe(b, f) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (f === "png") return [v.getUint32(16), v.getUint32(20)];
  if (f === "jpg") for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [v.getUint16(i + 7), v.getUint16(i + 5)]; i += 2 + v.getUint16(i + 2); }
  if (f === "webp") { const t = String.fromCharCode(...b.subarray(12, 16)); if (t === "VP8X") return [1 + b[24] + (b[25] << 8) + (b[26] << 16), 1 + b[27] + (b[28] << 8) + (b[29] << 16)]; if (t === "VP8 ") return [v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff]; if (t === "VP8L") { const n = v.getUint32(21, true); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; } }
  return null;
}
const base64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
export async function aPixeles(env, b) {
  await arranca(); let f = formato(b), m = medidasDe(b, f);
  if (f === "otro" || !m || m[0] * m[1] > 9e6) {   // AVIF, GIF o una foto gigante: Images la entrega ya chica
    const r = await (await env.IMAGES.input(flujo(b)).transform({ width: 1600, height: 1600, fit: "scale-down" }).output({ format: "image/jpeg", quality: 90 })).response();
    b = new Uint8Array(await r.arrayBuffer()); f = "jpg"; m = medidasDe(b, f);
  }
  const justo = b.byteOffset === 0 && b.byteLength === b.buffer.byteLength ? b.buffer : b.slice().buffer;
  if (f === "jpg") return decodeJpg(justo, { preserveOrientation: true });
  if (f === "webp") return decodeWebp(justo);
  return pixeles(`<svg xmlns="http://www.w3.org/2000/svg" width="${m[0]}" height="${m[1]}"><rect width="100%" height="100%" fill="#ffffff"/><image href="data:image/png;base64,${base64(b)}" width="${m[0]}" height="${m[1]}"/></svg>`, m[0]);
}
// Llena w×h sin deformar; (cx, cy) es el punto que no se debe cortar, en porcentaje. Promedia al achicar: sin dientes ni ruido
export function recorta({ data, width: a, height: l }, w, h, cx = 50, cy = 40) {
  const e = Math.min(a / w, l / h), aw = w * e, ah = h * e, x0 = (a - aw) * cx / 100, y0 = (l - ah) * cy / 100, out = new Uint8ClampedArray(w * h * 4);
  if (e <= 1.05) {   // casi del tamaño, o hay que crecerla: suave entre vecinos
    for (let y = 0; y < h; y++) { const sy = Math.min(l - 1, Math.max(0, y0 + (y + 0.5) * e - 0.5)), y1 = sy | 0, y2 = Math.min(l - 1, y1 + 1), fy = sy - y1;
      for (let x = 0; x < w; x++) { const sx = Math.min(a - 1, Math.max(0, x0 + (x + 0.5) * e - 0.5)), x1 = sx | 0, x2 = Math.min(a - 1, x1 + 1), fx = sx - x1, o = (y * w + x) * 4, p = (y1 * a + x1) * 4, q = (y1 * a + x2) * 4, r = (y2 * a + x1) * 4, s = (y2 * a + x2) * 4;
        for (let c = 0; c < 3; c++) out[o + c] = (data[p + c] * (1 - fx) + data[q + c] * fx) * (1 - fy) + (data[r + c] * (1 - fx) + data[s + c] * fx) * fy; out[o + 3] = 255; } }
    return { data: out, width: w, height: h };
  }
  for (let y = 0; y < h; y++) { const ya = Math.floor(y0 + y * e), yb = Math.min(l, Math.max(ya + 1, Math.ceil(y0 + (y + 1) * e)));
    for (let x = 0; x < w; x++) { const xa = Math.floor(x0 + x * e), xb = Math.min(a, Math.max(xa + 1, Math.ceil(x0 + (x + 1) * e))); let r = 0, g = 0, b = 0, n = 0;
      for (let v = ya; v < yb; v++) for (let u = xa; u < xb; u++) { const i = (v * a + u) * 4; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
      const o = (y * w + x) * 4; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255; } }
  return { data: out, width: w, height: h };
}
// Que no pase de 280 KB: WhatsApp no enseña las pesadas
async function aJpg(p, q = 82) { await arranca(); let b = new Uint8Array(await encode(p, { quality: q })); if (b.length > 28e4) b = new Uint8Array(await encode(p, { quality: 66 })); if (b.length > 28e4) b = new Uint8Array(await encode(p, { quality: 50 })); return b; }
export const aJpgChico = async (p, q) => { await arranca(); return new Uint8Array(await encode(p, { quality: q })); };
const enData = async (p) => "data:image/jpeg;base64," + base64(new Uint8Array(await encode(p, { quality: 90 })));
const dibuja = async (svg) => aJpg(await pixeles(svg, W), 86);

// Una foto útil: que abra y que no sea un ícono ni una raya
async function lee(env, bytes, minimo = 380) { if (!bytes || bytes.length < 1200) return null; const p = await aPixeles(env, bytes); return p.width >= minimo && p.height >= minimo * 0.5 ? p : null; }
async function deInternet(liga) {   // primero se pide en JPG: casi todos los medios la tienen y así no hay que convertirla
  const u = String(liga || "").replace(/^http:/, "https:"); if (!u.startsWith("https://")) return null;
  const r = await fetch(u, { headers: { "user-agent": NAVEGADOR, accept: "image/jpeg,image/png;q=0.9,image/webp;q=0.8,image/*;q=0.5" }, signal: AbortSignal.timeout(7000), cf: { cacheTtl: 86400 } }).catch(() => null);
  return r?.ok && /^image\/|octet-stream/.test(r.headers.get("content-type") || "") && Number(r.headers.get("content-length") || 0) < 12e6 ? new Uint8Array(await r.arrayBuffer()) : null;
}
// Muy vertical o muy ancha: se ve completa junto al titular, en lugar de cortarle la cabeza a alguien
const cabe = (p) => p.width / p.height > 1.15 && p.width / p.height < 3.2 && p.width >= 560;

async function deNoticia(env, id) {
  const a = await env.DB.prepare("SELECT id, titulo, titulo_orig, resumen, desc_orig, fuente, dominio, tema, publicado, escrito, imagen, foto_c, foto_v FROM articulos WHERE id = ? AND titulo IS NOT NULL").bind(id).first(); if (!a) return null;
  const mejor = a.foto_v != null ? await env.FOTOS.get(llaveMejorada(id)).then((o) => o?.arrayBuffer()).catch(() => null) : null, [cx, cy] = /^\d+,\d+$/.test(a.foto_c || "") ? a.foto_c.split(",").map(Number) : [50, 35];
  let p = null; for (const saca of [() => mejor && new Uint8Array(mejor), () => a.imagen && deInternet(a.imagen)]) { p = await Promise.resolve(saca()).then((b) => b && lee(env, b, 300)).catch((e) => { console.warn("og foto", id, e?.message || e); return null; }); if (p) break; }
  if (p && cabe(p)) return aJpg(recorta(p, W, H, cx, cy));
  const f = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", day: "numeric", month: "short", year: "numeric" }).format(new Date(a.escrito || a.publicado)).replace(/\./g, ""), medio = nombreMedio(a.fuente, a.dominio);
  if (p) return dibuja(svgPagina({ que: medio, titulo: a.titulo || a.titulo_orig, texto: a.resumen || "", fotos: [await enData(recorta(p, 480, 630, cx, cy))] }));
  return dibuja(svgNoticia({ medio, tema: TEMAS[a.tema] || "", temaClave: a.tema, titulo: a.titulo || a.titulo_orig, entrada: a.resumen || a.desc_orig || "", fecha: f }));
}

// Una captura de puro texto (casi todo blanco) va al final: se ve mal en chico
const esHoja = (p) => { if (p.hoja == null) { let n = 0, t = 0; for (let i = 0; i < p.data.length; i += 4 * 97) { t++; if (p.data[i] > 243 && p.data[i + 1] > 243 && p.data[i + 2] > 243) n++; } p.hoja = n / t > 0.5 ? 1 : 0; } return p.hoja; };

// ── Una página cualquiera: se lee como la vería una persona ──
const limpio = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&(#39|quot|amp|lt|gt|nbsp);/g, (_, x) => ({ "#39": "'", quot: '"', amp: "&", lt: "<", gt: ">", nbsp: " " })[x]).replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s+/g, " ").trim();
const SECCION = [[/^\/historias?/, "Historia"], [/^\/semana/, "La semana en datos"], [/^\/agenda/, "Agenda"], [/^\/datos/, "Datos abiertos"], [/^\/papers\/lugares\/./, "Universidad"], [/^\/papers\/autores\/./, "Investigador"], [/^\/papers/, "Papers"], [/^\/unicornios/, "Unicornios"], [/^\/capital\/./, "Quién invierte"], [/^\/capital/, "Capital"], [/^\/medios\/./, "Medio"], [/^\/paises/, "País"], [/^\/temas/, "Tema"], [/^\/noticia/, "Noticia"]];
async function dePagina(env, trae, ruta, busca) {
  const r = await trae(ruta + busca), html = r?.status === 200 && /text\/html/.test(r.headers.get("content-type") || "") ? await r.text() : ""; if (!html) return null;
  const titulo = limpio(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]) || limpio(html.match(/<title>([\s\S]*?)<\/title>/)?.[1]).split(" · ")[0], texto = limpio(html.match(/<meta name="description" content="([^"]*)"/)?.[1]);
  const junta = (h) => { const v = new Set(), l = []; for (const m of h.matchAll(/(?:src|data-src)="(\/(?:foto\/[0-9a-f]{18}|papers\/img\/[^"?]+|unicornios\/img\/[^"?]+)(?:\?[^"]*)?)"/g)) { const k = m[1].replace(/\?.*$/, "").replace(/-\d+\.jpg$/, ""); if (!v.has(k)) { v.add(k); l.push(m[1].replace(/&amp;/g, "&")); } } return l; };
  const notas = [...new Set([...html.matchAll(/href="\/noticia\/(?:[^"?]*-)?([0-9a-f]{18})"/g)].map((m) => "/foto/" + m[1]))];
  let ligas = /^\/paises\/./.test(ruta) && notas.length > 2 ? notas : junta(html), logos = [...new Set([...html.matchAll(/src="(\/medio\/[a-z0-9.-]+)"/g)].map((m) => m[1]))];
  const bytes = (u) => trae(u).then(async (x) => x?.status === 200 ? new Uint8Array(await x.arrayBuffer()) : null).catch(() => null);
  // Una página que es puro directorio (medios, inversionistas) se reconoce por sus logotipos
  if (!ligas.length && logos.length >= 9) {
    const van = (await Promise.all(logos.slice(0, 20).map((u) => bytes(u).then((b) => b && aPixeles(env, b)).then((p) => p?.width >= 48 ? p : null).catch(() => null)))).filter(Boolean).slice(0, 12);
    if (van.length >= 9) return dibuja(svgPagina({ que: SECCION.find(([x]) => x.test(ruta))?.[1] || "", titulo, texto, logos: await Promise.all(van.map((p) => enData(recorta(p, 112, 112, 50, 50)))) }));
  }
  if (/^\/monitor/.test(ruta)) ligas = [];
  if (!ligas.length && !/^\/(agentes|manifiesto|monitor|ads)/.test(ruta)) ligas = junta(await trae(/^\/papers/.test(ruta) ? "/papers" : /^\/(unicornios|capital)/.test(ruta) ? "/unicornios" : "/temas/ciencia").then((x) => x?.text() || "").catch(() => ""));
  const ps = (await Promise.all(ligas.slice(0, 6).map((u) => bytes(u).then((b) => lee(env, b)).catch(() => null)))).filter(Boolean).sort((a, b) => esHoja(a) - esHoja(b)), tres = ps.length >= 3;
  const fotos = await Promise.all((tres ? [[ps[0], 560, 365], [ps[1], 275, 255], [ps[2], 275, 255]] : ps.slice(0, 1).map((p) => [p, 560, 630])).map(([p, w, h]) => enData(recorta(p, w, h, 50, 35))));
  return dibuja(svgPagina({ que: SECCION.find(([x]) => x.test(ruta))?.[1] || "", titulo, texto, fotos }));
}

// trae: pide una dirección de la propia casa sin salir a internet
export async function imagenCompartida(req, env, ctx, url, trae) {
  const m = url.pathname.match(/^\/og\/([npul])\/([\p{L}\p{N}a-z0-9%_./-]{1,200})\.jpg$/u); if (!m) return null;
  const [, clase, id] = m, busca = clase === "l" && /^[a-z0-9-]{2,60}$/.test(url.searchParams.get("etiqueta") || "") ? "?etiqueta=" + url.searchParams.get("etiqueta") : "";
  const v = clase === "l" ? "" : (url.searchParams.get("v") || "").replace(/[^\w]/g, "").slice(0, 14);   // al cambiar la foto cambia su v, y se hace otra vez
  const k = SERIE + clase + "/" + id + busca.replace("?", "~") + (v ? "~" + v : "") + ".jpg", dia = hoy(), cambia = clase === "l", ck = new Request(url.origin + "/" + encodeURI(k) + (cambia ? "?" + dia + TEXTO : "")), cache = caches.default;
  const sale = (b) => new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": `public, max-age=${cambia ? 86400 : 2592000}`, "x-content-type-options": "nosniff" } });
  const ya = await cache.match(ck).catch(() => null); if (ya) return ya;
  const o = await env.FOTOS.get(k).catch(() => null), guardada = o ? await o.arrayBuffer() : null;
  let b = guardada && (!cambia || o.customMetadata?.dia === dia + TEXTO) ? guardada : null;
  if (!b) {
    try {
      if (clase === "n") b = /^[0-9a-f]{18}$/.test(id) ? await deNoticia(env, id) : null;
      else if (clase === "l") b = !/^(api|sala|og|correos|pdf|qr|voz|mcp|ventana|insertar|a2a|ask|r)(\/|$)/.test(id) ? await dePagina(env, trae, "/" + id, busca) : null;
      else {
        const x = clase === "p" ? await env.DB.prepare("SELECT imagen FROM papers WHERE id = ? AND estado = 'listo'").bind(id).first() : await env.DB.prepare("SELECT fotos FROM unicornios WHERE id = ?").bind(id).first(); if (!x) return null;
        const f = clase === "u" ? JSON.parse(x.fotos || "[]")[0] : null, liga = clase === "p" ? x.imagen && `/papers/img/${id}.jpg` : f && `/unicornios/img/${id}-${f.k || 0}.jpg`;
        const p = liga ? await trae(liga).then(async (r) => r.status === 200 ? lee(env, new Uint8Array(await r.arrayBuffer())) : null).catch(() => null) : null, [cx, cy] = String(f?.c || "50,45").split(",").map(Number);
        b = p ? await aJpg(recorta(p, W, H, cx, cy)) : await dePagina(env, trae, (clase === "p" ? "/papers/" : "/unicornios/") + id, "");
      }
    } catch (e) { console.error("og", url.pathname, e?.message || e); }
    if (b) ctx.waitUntil(env.FOTOS.put(k, b, { httpMetadata: { contentType: "image/jpeg" }, customMetadata: { dia: dia + TEXTO } }).catch(() => {}));
    else if (guardada) return sale(guardada);
    else return clase === "l" ? Response.redirect(url.origin + "/og.jpg?v=1", 302) : null;   // ninguna liga se queda sin imagen
  }
  const r = sale(b); ctx.waitUntil(cache.put(ck, r.clone()).catch(() => {})); return r;
}
