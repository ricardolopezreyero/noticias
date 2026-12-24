// RLR · Ricardo López Reyero · ¿cada liga del sitio sale con su imagen? Entra como lo hace WhatsApp a cada clase de página y a
// noticias, papers y unicornios al azar, y revisa lo que esas apps piden: JPG o PNG de 1200×630, ligera, a tiempo, y que no se
// repita la misma imagen en páginas distintas. Uso: npm run ligas · npm run ligas -- 100 (cuántas de cada clase)
import { createHash } from "node:crypto";
const B = "https://noticias.capitaltorreon.com", N = Number(process.argv[2]) || 40, UA = { "user-agent": "WhatsApp/2.23.20.0" };
const texto = (u) => fetch(B + u, { headers: UA }).then((r) => (r.ok ? r.text() : ""));
const azar = (l, n) => { const a = [...new Set(l)]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a.slice(0, n); };
const mapa = await texto("/sitemap.xml"), hijos = [...mapa.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(B, ""));
const listas = await Promise.all(hijos.map(async (h) => [h, [...(await texto(h)).matchAll(/<loc>(https:\/\/noticias\.capitaltorreon\.com[^<]*)<\/loc>/g)].map((m) => m[1].replace(B, "").replace(/&amp;/g, "&")).filter((u) => !/\.(png|jpg|webp|xml)$|^\/(foto|og)\//.test(u))]));
const clase = (u) => { const p = u.split("?")[0].split("/").filter(Boolean); return p.length < 2 ? "secciones" : /^(lugares|autores|temas|anio|pais|sector)$/.test(p[1]) && p[2] ? p[0] + "/" + p[1] : p[0]; }, por = {};
for (const [, l] of listas) for (const u of l) (por[clase(u)] ||= []).push(u);
const van = Object.entries(por).flatMap(([k, l]) => azar(l, k === "noticia" ? N * 3 : N).map((u) => [k, u])), mal = [], vistas = new Map(), cuenta = {}, tiempos = [];
const medida = (b) => { if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)]; for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return [0, 0]; };
async function una([k, u]) {
  cuenta[k] = (cuenta[k] || 0) + 1; const h = await texto(u), og = (h.match(/property="og:image" content="([^"]+)"/) || [])[1]?.replace(/&amp;/g, "&"), di = (t) => mal.push(`${u}: ${t}`);
  if (!og) return di("sin imagen"); if (!/property="og:title" content="[^"]+/.test(h) || !/property="og:description" content="[^"]+/.test(h)) di("sin título o descripción");
  const t0 = Date.now(), r = await fetch(og, { headers: UA }), b = Buffer.from(await r.arrayBuffer()), ms = Date.now() - t0, [w, a] = medida(b); tiempos.push(ms);
  if (!r.ok || !/^image\/(jpeg|png)/.test(r.headers.get("content-type") || "")) return di(`${r.status} ${r.headers.get("content-type")} ${og}`);
  if (w !== 1200 || a < 628 || a > 630) di(`mide ${w}×${a}`); if (b.length > 3e5) di(`pesa ${Math.round(b.length / 1024)} KB`); if (ms > 8000) di(`tardó ${(ms / 1000).toFixed(1)} s`); if (/og\.jpg/.test(r.url) && u !== "/" && u !== "") di("salió la general");
  const f = createHash("sha1").update(b).digest("hex"); if (vistas.has(f) && vistas.get(f) !== u) di("misma imagen que " + vistas.get(f)); vistas.set(f, u);
}
const fila = [...van]; await Promise.all(Array.from({ length: 10 }, async () => { while (fila.length) { const x = fila.pop(); await una(x).catch((e) => mal.push(x[1] + ": " + e.message)); } }));
tiempos.sort((a, b) => a - b); console.log(Object.entries(cuenta).map(([k, n]) => `${k} ${n}/${por[k].length}`).join(" · "));
console.log(`${van.length} ligas · mitad en ${tiempos[tiempos.length >> 1]} ms, 95 % en ${tiempos[Math.floor(tiempos.length * 0.95)]} ms`); console.log(mal.length ? `✘ ${mal.length} por ver\n- ` + mal.slice(0, 40).join("\n- ") : "✔ todas con su imagen"); process.exit(mal.length ? 1 : 0);
