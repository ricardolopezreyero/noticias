// RLR · El pie: cada mundo tiene el suyo, nunca manda a la página donde ya se está y sus categorías existen
import assert from "node:assert/strict";
import { pie, tipoDePie } from "../src/pie.js";
import { TEMAS_PAPERS } from "../src/papers.js";
import { SECTOR_SLUG, slug } from "../src/capital.js";
const casos = { "/personas/x": "persona", "/papers/mexico": "paper", "/unicornios/openai": "startup", "/capital/accel": "capital", "/empresas/apple": "empresa", "/empresas-nuevas-torreon": "empresa", "/medios/zocalo.com.mx": "medio", "/reporteros": "medio", "/temas/ia": "tema", "/paises/mexico": "tema", "/2026": "fecha", "/api": "herramienta", "/noticia/algo": "noticia", "/historias/x": "noticia", "/buscar": "casa", "/privacidad": "casa", "/": "casa" };
for (const [r, t] of Object.entries(casos)) {
  assert.equal(tipoDePie(r)[0], t, r); const h = pie(r), cartas = h.match(/pie-sigue[\s\S]*?<\/section>/)[0];
  assert.equal((cartas.match(/<li>/g) || []).length, 4, r); assert.ok(!cartas.includes(`href="${r}"`), r + " se recomienda sola"); assert.ok(!/undefined|null|NaN/.test(h), r);
  assert.ok(h.includes("data-entrar") && h.includes("data-cinco") && h.includes("pie-tuyo") && h.includes("pie-nombre"));
}
for (const m of pie("/papers").match(/\/papers\/temas\/[a-z-]+/g)) assert.ok(TEMAS_PAPERS[m.split("/").pop()], m);
const sectores = new Set(Object.keys(SECTOR_SLUG).map(slug)); for (const m of pie("/unicornios").match(/\/unicornios\/sector\/[a-z-]+/g)) assert.ok(sectores.has(m.split("/").pop()), m);
assert.ok(pie("/personas/a", { titulo: "Más personas", todas: "/personas", l: [["·", "Ana <b>", "/personas/ana"]] }).includes("Ana &lt;b&gt;"));
console.log("✔ el pie: 11 versiones, con cuenta y sin cuenta");
