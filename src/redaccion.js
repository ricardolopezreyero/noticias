// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El aviso de cada noticia: título correcto y lo esencial de la nota. Se redacta una vez y se guarda.
import { bajar } from "./fuentes.js";
import { textoDe, descripcionDe } from "./articulo.js";
import { redactarAviso } from "./ia.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const corta = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; };

export async function avisoDeNoticia(env, id, persona = "") {
  const db = env.DB;
  const a = await db.prepare("SELECT id, url, titulo, titulo_orig, resumen, desc_orig, fuente, dominio, importante, aviso FROM articulos WHERE id = ?").bind(id).first();
  if (!a) return null;
  if (a.aviso) { try { const o = JSON.parse(a.aviso); if (o?.t) return { ...o, f: a.fuente || a.dominio, u: a.url }; } catch {} }

  // Lo que se le da al redactor: lo importante ya leído, o el texto de la nota, o lo que trajo el medio
  let texto = "";
  try { const imp = JSON.parse(a.importante || "null"); if (imp?.puntos?.length) texto = imp.puntos.join("\n") + (imp.dato ? "\nDato: " + imp.dato : ""); } catch {}
  if (!texto && !/(^|\.)news\.google\.com$/.test(a.dominio || "")) {
    const html = await bajar(a.url, 7000, 900_000);
    if (html) { const t = textoDe(html); texto = t.length >= 400 ? t : [a.desc_orig, descripcionDe(html), t].filter(Boolean).join("\n"); }
  }
  if (!texto) texto = [a.resumen, a.desc_orig].filter(Boolean).join("\n");

  const r = texto.length > 40 ? await redactarAviso(env, a, texto, persona).catch(() => null) : null;
  // Si el redactor no contesta, va el titular tal cual y la descripción del medio: nunca un texto inventado
  const aviso = r || { t: corta(a.titulo || a.titulo_orig, 100), b: corta(a.resumen || a.desc_orig || "", 180) };
  if (r) await db.prepare("UPDATE articulos SET aviso = ? WHERE id = ?").bind(JSON.stringify(r), id).run();
  return { ...aviso, f: a.fuente || a.dominio, u: a.url };
}

// Cómo se ve en el teléfono: el título arriba y abajo lo esencial con el medio al final
export const cuerpoDe = (x) => [x.b, x.f ? "— " + corta(x.f, 40) : ""].filter(Boolean).join(" ");
