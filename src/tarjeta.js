// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// La imagen que sale cuando alguien comparte una liga (1200×630, PNG): la del reportero (su foto, su nombre, dónde escribe,
// cuántas noticias y sus temas) y la de una noticia sin foto (su medio, su tema y su titular). Se dibuja una sola vez
// con resvg (SVG → PNG, en el mismo Worker) y se guarda en R2: las siguientes veces sale directo.

import { initWasm, Resvg } from "@resvg/resvg-wasm";
import wasm from "@resvg/resvg-wasm/index_bg.wasm";
import inter500 from "./letras/inter-500.ttf";
import inter700 from "./letras/inter-700.ttf";
import grotesk700 from "./letras/grotesk-700.ttf";

const W = 1200, H = 630, VERSION = "v2";
let listo = null;
const arrancar = () => (listo ||= initWasm(wasm).catch((e) => { listo = null; throw e; }));
const LETRAS = () => [inter500, inter700, grotesk700].map((b) => new Uint8Array(b));

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cifra = (n) => Number(n || 0).toLocaleString("es-MX");

// Ancho aproximado de un texto (en «em»): resvg no parte renglones, así que se parten aquí
function ancho(t) {
  let w = 0;
  for (const c of String(t)) w += c === " " ? 0.27 : /[ilj.,:;'|!¡]/.test(c) ? 0.27 : /[mwMWÑ@]/.test(c) ? 0.86 : /[A-ZÁÉÍÓÚ]/.test(c) ? 0.68 : /[0-9]/.test(c) ? 0.6 : 0.56;
  return w;
}
function renglones(texto, tam, max, cuantos) {
  const palabras = String(texto || "").replace(/\s+/g, " ").trim().split(" "), out = [];
  let r = "";
  for (const p of palabras) {
    const prueba = r ? r + " " + p : p;
    if (ancho(prueba) * tam <= max || !r) r = prueba;
    else { out.push(r); r = p; if (out.length === cuantos) break; }
  }
  if (out.length < cuantos && r) out.push(r);
  else if (out.length === cuantos && palabras.join(" ").length > out.join(" ").length) {
    let u = out[cuantos - 1];
    while (u.length > 1 && ancho(u + "…") * tam > max) u = u.replace(/\s*\S+$/, "") || u.slice(0, -1);
    out[cuantos - 1] = u.replace(/[,.;:]$/, "") + "…";
  }
  return out;
}
const tono = (id) => { let h = 0; for (const c of id || "") h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

const FONDO = `<defs>
  <radialGradient id="g" cx="0.88" cy="0.05" r="0.85"><stop offset="0" stop-color="#3a2307"/><stop offset="0.55" stop-color="#0b0c10" stop-opacity="0"/></radialGradient>
  <radialGradient id="g2" cx="0.05" cy="1" r="0.7"><stop offset="0" stop-color="#10213f"/><stop offset="0.6" stop-color="#0b0c10" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="#0b0c10"/><rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#g2)"/>`;
// La marca de Noticias (la misma del ícono), arriba a la izquierda
const MARCA = (x, y) => `<g transform="translate(${x} ${y}) scale(0.75)"><rect width="64" height="64" rx="15" fill="#111318" stroke="#2b2f39"/><rect x="13" y="13" width="38" height="22" rx="6" fill="#f7931a"/><rect x="13" y="40" width="38" height="5" rx="2.5" fill="#f2f3f5"/><rect x="13" y="48" width="24" height="5" rx="2.5" fill="#5b6170"/><circle cx="43" cy="21" r="3.2" fill="#111318"/></g>
<text x="${x + 62}" y="${y + 34}" font-family="Space Grotesk" font-weight="700" font-size="30" fill="#f2f3f5" letter-spacing="-0.5">Noticias</text>`;
const PIE = (texto) => `<text x="76" y="${H - 46}" font-family="Inter" font-weight="500" font-size="22" fill="#858b98">${esc(texto)}</text>
<text x="${W - 76}" y="${H - 46}" text-anchor="end" font-family="Space Grotesk" font-weight="700" font-size="22" fill="#5b6170">CapitalTorreon</text>`;
function pastillas(lista, x, y, tam = 22) {
  let out = "", cx = x;
  for (const [t, color] of lista) {
    const w = Math.round(ancho(t) * tam + 40);
    if (cx + w > W - 76) break;
    out += `<rect x="${cx}" y="${y}" width="${w}" height="${tam + 26}" rx="${(tam + 26) / 2}" fill="${color ? color + "22" : "#161921"}" stroke="${color || "#2b2f39"}" stroke-opacity="${color ? 0.7 : 1}"/><text x="${cx + 20}" y="${y + tam + 6}" font-family="Inter" font-weight="700" font-size="${tam}" fill="${color || "#d6d9e0"}">${esc(t)}</text>`;
    cx += w + 12;
  }
  return out;
}

async function dibujar(svg) {
  await arrancar();
  const r = new Resvg(svg, { fitTo: { mode: "width", value: W }, font: { fontBuffers: LETRAS(), defaultFontFamily: "Inter", sansSerifFamily: "Inter", loadSystemFonts: false } });
  const png = r.render().asPng();
  r.free?.();
  return png;
}

// Los píxeles de un dibujo, para guardarlo como JPG (src/compartida.js)
export async function pixeles(svg, ancho) {
  await arrancar();
  const r = new Resvg(svg, { fitTo: { mode: "width", value: ancho }, font: { fontBuffers: LETRAS(), defaultFontFamily: "Inter", sansSerifFamily: "Inter", loadSystemFonts: false } }), i = r.render(), s = { data: new Uint8ClampedArray(i.pixels), width: i.width, height: i.height };
  i.free?.(); r.free?.(); return s;
}
// Frases completas: las que quepan; si ni la primera cabe, se corta con puntos
function frases(texto, tam, max, cuantos) {
  const roto = /…\s*$/.test(texto), llega = roto ? String(texto).replace(/^([\s\S]*[^\s])[.;:][^.;:]*…\s*$/, "$1.") : texto;   // si ya venía cortado, hasta donde cierra la idea
  const f = String(llega).trim().split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡0-9])/);
  for (let n = f.length; n > 0; n--) { const t = f.slice(0, n).join(" "), r = renglones(t, tam, max, cuantos); if (!r.at(-1)?.endsWith("…") && (/[.!?]$/.test(t) || f.length === 1)) return r; }
  return renglones(f[0], tam, max, cuantos);
}
// RLR · la imagen de una página: de qué es, su título y las fotos (o los logotipos) de lo que trae
export function svgPagina({ que, titulo, texto, fotos = [], logos = [] }) {
  const una = fotos.length === 1, x0 = logos.length ? 690 : fotos.length ? (una && !texto ? 720 : 640) : W, M = x0 - 76 - 40, largo = Math.max(...String(titulo).split(" ").map(ancho), 1);
  let tam = [72, 62, 54, 46, 40].find((t) => largo * t <= M && renglones(titulo, t, M, 9).length <= (t > 60 ? 3 : t > 50 ? 4 : 5)) || 36; const tl = renglones(titulo, tam, M, 5), alto = tam * 1.08;
  const lib = 470 - (tl.length * alto), en = texto && lib > 60 ? frases(texto, 25, M, Math.min(4, Math.floor(lib / 36))) : [], todo = tl.length * alto + (en.length ? 22 + en.length * 36 : 0), y0 = 128 + Math.max(0, (H - 128 - 90 - todo) / 2) + tam * 0.86;
  const t = tl.map((l, i) => `<text x="76" y="${(y0 + i * alto).toFixed(1)}" font-family="Space Grotesk" font-weight="700" font-size="${tam}" fill="#f2f3f5" letter-spacing="-1.4">${esc(l)}</text>`).join("") + en.map((l, i) => `<text x="76" y="${(y0 + (tl.length - 1) * alto + 58 + i * 36).toFixed(1)}" font-family="Inter" font-weight="500" font-size="25" fill="#b3b8c4">${esc(l)}</text>`).join("");
  const img = (h, x, y, w, l) => `<image href="${h}" x="${x}" y="${y}" width="${w}" height="${l}" preserveAspectRatio="xMidYMid slice"/>`;
  const lado = logos.length ? logos.slice(0, 12).map((h, i) => { const x = 700 + (i % 3) * 156, y = 27 + Math.floor(i / 3) * 146; return `<rect x="${x}" y="${y}" width="138" height="138" rx="30" fill="#ffffff"/><clipPath id="l${i}"><rect x="${x + 13}" y="${y + 13}" width="112" height="112" rx="18"/></clipPath><g clip-path="url(#l${i})">${img(h, x + 13, y + 13, 112, 112)}</g>`; }).join("")
    : fotos.length >= 3 ? img(fotos[0], 640, 0, 560, 365) + img(fotos[1], 640, 375, 275, 255) + img(fotos[2], 925, 375, 275, 255) : una ? img(fotos[0], x0, 0, W - x0, H) : "";
  const pie = `<text x="76" y="${H - 46}" font-family="Inter" font-weight="500" font-size="22" fill="#858b98">noticias.capitaltorreon.com</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${FONDO}${lado}${MARCA(76, 52)}${que ? `<text x="${x0 - 40}" y="86" text-anchor="end" font-family="Inter" font-weight="700" font-size="22" fill="#f7931a">${esc(que)}</text>` : ""}${t}${pie}</svg>`;
}

// La foto del reportero, cuadrada y ligera, para meterla en la imagen (Images la recorta; si no se puede, van sus iniciales)
async function fotoCuadrada(env, url) {
  if (!/^https?:\/\//.test(url || "") || !env.IMAGES) return null;
  try {
    const r = await fetch(url.replace(/^http:/, "https:"), { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" }, cf: { cacheTtl: 604800, cacheEverything: true } });
    if (!r.ok || !/^image\//.test(r.headers.get("content-type") || "")) return null;
    const out = await (await env.IMAGES.input(r.body).transform({ width: 440, height: 440, fit: "cover" }).output({ format: "image/jpeg", quality: 86 })).response();
    const b = new Uint8Array(await out.arrayBuffer());
    if (b.length < 600) return null;
    let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return "data:image/jpeg;base64," + btoa(s);
  } catch { return null; }
}

const COLOR_TEMA = { ia: "#a78bfa", tecnologia: "#60a5fa", ciencia: "#34d399", espacio: "#818cf8", negocios: "#f7931a", bitcoin: "#f59e0b", educacion: "#f472b6", mexico: "#4ade80", salud: "#2dd4bf", energia: "#facc15" };
export { COLOR_TEMA };

// RLR · la imagen del reportero: foto (o iniciales), nombre, dónde escribe, sus cifras y sus temas
export function svgReportero({ id, nombre, medios, notas, dias, temas, foto, linea, desde, base = "reporteros" }) {
  const iniciales = String(nombre || "").split(" ").filter((w) => /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w[0]).join("") || "·";
  const h = tono(id), X = 360;
  const cara = foto
    ? `<clipPath id="c"><circle cx="190" cy="282" r="122"/></clipPath><image href="${foto}" x="68" y="160" width="244" height="244" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>`
    : `<circle cx="190" cy="282" r="122" fill="hsl(${h},45%,22%)"/><text x="190" y="${282 + 30}" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="86" fill="hsl(${h},80%,82%)">${esc(iniciales)}</text>`;
  const tamN = ancho(nombre) * 66 <= W - X - 76 ? 66 : 54;
  const lineas = renglones(nombre, tamN, W - X - 76, 2);
  let y = 214;
  const nombreSvg = lineas.map((l, i) => `<text x="${X}" y="${y + i * (tamN + 4)}" font-family="Space Grotesk" font-weight="700" font-size="${tamN}" fill="#f2f3f5" letter-spacing="-1.2">${esc(l)}</text>`).join("");
  y += (lineas.length - 1) * (tamN + 4) + 50;
  const donde = linea !== undefined ? renglones(linea || " ", 26, W - X - 76, 1)[0] : renglones("Periodista · " + (medios.length > 2 ? medios.slice(0, 2).join(", ") + ` y ${medios.length - 2} más` : medios.join(" y ")), 26, W - X - 76, 1)[0];
  const cifras = desde ? [[cifra(notas), "noticias"], [cifra(medios), medios === 1 ? "medio" : "medios"], [desde, "desde"]] : [[cifra(notas), notas === 1 ? "noticia" : "noticias"], [cifra(medios.length), medios.length === 1 ? "medio" : "medios"], [cifra(dias), dias === 1 ? "día con notas" : "días con notas"]];
  let cx = X; const cifrasSvg = cifras.map(([n, t]) => { const s = `<text x="${cx}" y="${y + 74}" font-family="Inter" font-weight="700" font-size="46" fill="#f7931a" letter-spacing="-1">${esc(n)}</text><text x="${cx}" y="${y + 104}" font-family="Inter" font-weight="500" font-size="20" fill="#858b98">${esc(t)}</text>`; cx += Math.max(ancho(n) * 46, ancho(t) * 20) + 44; return s; }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${FONDO}${MARCA(76, 52)}
<circle cx="190" cy="282" r="132" fill="none" stroke="#f7931a" stroke-width="5"/>${cara}
${nombreSvg}
<text x="${X}" y="${y}" font-family="Inter" font-weight="500" font-size="26" fill="#b3b8c4">${esc(donde)}</text>
${cifrasSvg}
${pastillas(temas.slice(0, 4).map(([k, t]) => [t, COLOR_TEMA[k]]), 76, 452)}
${PIE(`noticias.capitaltorreon.com/${base}/${id}`)}
</svg>`;
}

// RLR · la imagen de una noticia sin foto: medio, tema, titular y la entrada
export function svgNoticia({ medio, tema, temaClave, titulo, entrada, fecha }) {
  const tam = ancho(titulo) * 58 <= (W - 152) * 3 ? 58 : 48;
  const tl = renglones(titulo, tam, W - 152, tam === 58 ? 3 : 4);
  const y0 = 210;
  const tit = tl.map((l, i) => `<text x="76" y="${y0 + i * (tam + 8)}" font-family="Space Grotesk" font-weight="700" font-size="${tam}" fill="#f2f3f5" letter-spacing="-1">${esc(l)}</text>`).join("");
  const ye = y0 + (tl.length - 1) * (tam + 8) + 62;
  const en = entrada && ye < 500 ? renglones(entrada, 25, W - 152, ye < 420 ? 2 : 1).map((l, i) => `<text x="76" y="${ye + i * 36}" font-family="Inter" font-weight="500" font-size="25" fill="#b3b8c4">${esc(l)}</text>`).join("") : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${FONDO}${MARCA(76, 52)}
${pastillas([[medio, null], ...(tema ? [[tema, COLOR_TEMA[temaClave] || null]] : []), ...(fecha ? [[fecha, null]] : [])], 330, 54, 20)}
${tit}${en}
${PIE("noticias.capitaltorreon.com")}
</svg>`;
}

// RLR · la lámina de un estudio con el nombre de quien lo firma: para que la comparta
export function svgEstudio({ titulo, nombre, mas, revista, etiqueta = "Un estudio, explicado en español", pie = "/papers" }) {
  const M = W - 152, tam = [60, 54, 48, 42].find((t) => renglones(titulo, t, M, 9).length <= (t > 50 ? 3 : 4)) || 38, tl = renglones(titulo, tam, M, 4), alto = tam * 1.12;
  const tn = ancho(nombre) * 40 <= M - 26 ? 40 : 32, y0 = 200 + Math.max(0, (270 - tl.length * alto) / 2) + tam * 0.6;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${FONDO}${MARCA(76, 52)}<text x="${W - 76}" y="86" text-anchor="end" font-family="Inter" font-weight="700" font-size="22" fill="#f7931a">${esc(etiqueta)}</text>
${tl.map((l, i) => `<text x="76" y="${(y0 + i * alto).toFixed(1)}" font-family="Space Grotesk" font-weight="700" font-size="${tam}" fill="#f2f3f5" letter-spacing="-1.2">${esc(l)}</text>`).join("")}
<rect x="76" y="484" width="5" height="70" rx="2.5" fill="#f7931a"/><text x="102" y="516" font-family="Space Grotesk" font-weight="700" font-size="${tn}" fill="#f2f3f5" letter-spacing="-.6">${esc(renglones(nombre, tn, M - 26, 1)[0])}</text>
<text x="102" y="550" font-family="Inter" font-weight="500" font-size="22" fill="#b3b8c4">${esc(renglones([mas, revista].filter(Boolean).join(" · "), 22, M - 26, 1)[0] || "")}</text><text x="${W - 76}" y="${H - 34}" text-anchor="end" font-family="Inter" font-weight="500" font-size="19" fill="#858b98">noticias.capitaltorreon.com${esc(pie)}</text></svg>`;
}

// Se sirve guardada en R2 (y en la caché del borde); si no existe, se dibuja y se guarda
export async function servirTarjeta(env, ctx, req, llave, armar) {
  const k = "og/" + VERSION + "/" + llave + ".png", cache = caches.default, ck = new Request(new URL(req.url).origin + "/" + k);
  const enCache = await cache.match(ck);
  if (enCache) return enCache;
  const resp = (b) => new Response(b, { headers: { "content-type": "image/png", "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff" } });
  const o = await env.FOTOS.get(k).catch(() => null);
  if (o) { const r = resp(o.body); ctx.waitUntil(cache.put(ck, r.clone())); return r; }
  const svg = await armar();
  if (!svg) return null;
  const png = await dibujar(svg);
  ctx.waitUntil(env.FOTOS.put(k, png, { httpMetadata: { contentType: "image/png" } }).catch(() => {}));
  const r = resp(png); ctx.waitUntil(cache.put(ck, r.clone()));
  return r;
}
export { fotoCuadrada };
