// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · La foto de cada ficha: la misma foto, a lo más de 960 de lado y siempre en JPG.
//   /foto/m/<noticia>~<versión>.jpg · /foto/m/p:<paper>~1.jpg · /foto/m/u:<unicornio>~<foto>-<versión>.jpg
// Las originales pesan hasta 2 MB y traen 1920×1440: un teléfono que enseña treinta a la vez se queda sin memoria y deja huecos.
// Se hace una sola vez y se guarda aquí, así que sigue saliendo aunque el medio borre la suya.
// Si la noticia no trae foto se usa una libre de Wikimedia Commons (fotos_libres), que su página presenta como foto de archivo.
// ─────────────────────────────────────────────────────────────────────────────
import { aPixeles, recorta, aJpgChico } from "./compartida.js";
import { traer, llaveMejorada } from "./fotos.js";
import { llaveImagen } from "./papers.js";
import { llaveUni } from "./unicornios.js";

const _RLR = "Ricardo López Reyero", LADO = 960;
export const ligaFicha = (id, v) => `/foto/m/${id}~${typeof v === "string" ? v : Math.max(0, v || 0)}.jpg`;
export const hayLibre = (a = "a") => `EXISTS (SELECT 1 FROM fotos_libres l WHERE l.art = ${a}.id)`;
const entrega = (b, seg = 31536000) => new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": `public, max-age=${seg}${seg > 1e7 ? ", immutable" : ""}`, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });

// De tres en tres: abrir muchas fotos grandes al mismo tiempo no cabe en la memoria. Cada petición revisa por su cuenta si hay lugar
// (Cloudflare cancela la que se queda esperando el aviso de otra) y un lugar que nadie devolvió se libera solo a los 15 segundos
const lugares = new Set(), duerme = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function turno(fn) {
  const fin = Date.now() + 9000, libre = () => { for (const l of lugares) if (l.t < Date.now() - 15000) lugares.delete(l); return lugares.size < 3; };
  while (!libre() && Date.now() < fin) await duerme(50 + Math.random() * 70);
  const yo = { t: Date.now() }; lugares.add(yo); try { return await fn(); } finally { lugares.delete(yo); }
}

// La primera vez Commons prepara la foto y a veces pide esperar: se le insiste una vez
async function deCommons(f, van = 0) {
  const r = await fetch(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${LADO}`, { headers: { "user-agent": "lector-de-archivo/1.0", accept: "image/jpeg,image/*;q=0.8" }, signal: AbortSignal.timeout(12000), cf: { cacheTtlByStatus: { "200-299": 2592000, "300-399": 86400, "400-599": 0 }, cacheEverything: true } }).catch(() => null);
  if (r?.ok && /^image\//.test(r.headers.get("content-type") || "")) return r.arrayBuffer().catch(() => null);
  console.warn("commons", r?.status, f.slice(0, 80)); if (van || r?.status === 404) return null;
  await new Promise((ok) => setTimeout(ok, Math.min(4, Number(r?.headers.get("retry-after")) || 1.5) * 1000)); return deCommons(f, 1);
}
// De dónde puede salir su foto, de la mejor a la última
async function* origenes(env, k, v) {
  const r2 = async (l) => { const o = await env.FOTOS.get(l); return o && o.arrayBuffer(); };
  if (k.startsWith("p:")) return yield await r2(llaveImagen(k.slice(2)));
  if (k.startsWith("u:")) return yield await r2(llaveUni(k.slice(2), Number(v.split("-")[0]) || 0));
  const lee = () => env.DB.prepare("SELECT a.imagen, a.foto_v, l.f FROM articulos a LEFT JOIN fotos_libres l ON l.art = a.id WHERE a.id = ?").bind(k).first();
  const a = await lee().catch(() => new Promise((ok) => setTimeout(ok, 400)).then(lee)); if (!a) return;
  if (a.foto_v >= 2) yield await r2(llaveMejorada(k));
  if (a.imagen) yield await traer(a.imagen, 9000);
  if (a.f) yield await deCommons(a.f);
}

export async function fotoFicha(env, ctx, url) {
  let ruta = ""; try { ruta = decodeURIComponent(url.pathname); } catch {}
  const m = ruta.match(/^\/foto\/m\/([0-9a-f]{18}|[pu]:[\w.()-]{2,140})~(\w{1,14}(?:-\w{1,14})?)\.jpg$/), nada = () => new Response(null, { status: 404, headers: { "cache-control": "public, max-age=60" } });
  if (!m) return nada();
  const llave = new Request(`${url.origin}/foto/m/${m[1]}~${m[2]}.jpg`), ya = await caches.default.match(llave); if (ya) return ya;
  const listo = (b, seg) => { const r = entrega(b, seg); ctx.waitUntil(caches.default.put(llave, r.clone())); return r; };
  const guardada = `c/${m[1]}~${m[2]}.jpg`, o = await env.FOTOS.get(guardada); if (o) return listo(await o.arrayBuffer());
  let b = null;
  for await (const x of origenes(env, m[1], m[2])) {
    if (x) b = await turno(async () => {
      const p = await aPixeles(env, new Uint8Array(x)); if (p.width < 90 || p.height < 60) return null;
      const e = Math.min(1, LADO / Math.max(p.width, p.height)); return aJpgChico(e < 1 ? recorta(p, Math.round(p.width * e), Math.round(p.height * e), 50, 50) : p, 76);
    }).catch((e) => { console.warn("ficha", m[1], String(e?.message || e).slice(0, 140)); return null; });
    if (b) break;
  }
  if (b) { ctx.waitUntil(env.FOTOS.put(guardada, b, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" } }).catch(() => null)); return listo(b); }
  // Ya no se puede abrir en ningún lado: queda su miniatura, si alguna vez la tuvo
  const mini = (await env.DB.prepare("SELECT b FROM minis WHERE k = ? AND b IS NOT NULL").bind(m[1]).first().catch(() => null))?.b;
  return mini ? listo(new Uint8Array(mini), 86400) : nada();
}
