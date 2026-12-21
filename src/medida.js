// RLR · Noticias · CapitalTorreon · Respuestas a la medida: el agente dice cuántos tokens tiene y la respuesta cabe.
// Se quita primero lo que se repite, luego lo que adorna, y al final notas completas (de abajo hacia arriba). Lo que queda conserva su liga.
export const pesa = (d) => Math.ceil(JSON.stringify(d).length / 3.4);
const corto = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…");
const recorre = (o, f) => { if (Array.isArray(o)) o.forEach((x) => recorre(x, f)); else if (o && typeof o === "object") for (const k of Object.keys(o)) { f(o, k); if (o[k] && typeof o[k] === "object") recorre(o[k], f); } };
const listas = (o, out = []) => { recorre(o, (x, k) => { if (Array.isArray(x[k]) && x[k].length > 1 && typeof x[k][0] === "object") out.push([x, k]); }); return out; };
export function aLaMedida(d, tokens) {
  const tope = Math.min(20000, Math.max(120, Number(tokens) || 0)); if (!Number(tokens) || !d || d.error) return d;
  const o = JSON.parse(JSON.stringify(d)), quite = [], cabe = () => pesa(o) <= tope - 25, paso = (nombre, f) => { if (!cabe()) { f(); quite.push(nombre); } };
  const conListas = listas(o).length > 0 || Object.values(o).some((x) => Array.isArray(x) && x.length);
  paso("avisos y ayudas", () => { for (const k of ["atribucion", "sala", "servicios", "sobre_la_ventana", "ideas", "reglas", "como", "apoyo", "siguiente", "quitarlo", "en_la_sala", "tope"]) delete o[k]; });
  paso("el mensaje ya armado (lo mismo va en las listas)", () => { if (conListas) delete o.mensaje; else if (o.mensaje) o.mensaje = corto(o.mensaje, tope * 3); });
  paso("detalles", () => recorre(o, (x, k) => { if (["original", "url_original", "imagen", "cita", "reportero", "dominio", "preparado", "calendario", "tambien_en", "id_original", "lugar", "palabras", "publicado_texto", "foto", "tema", "quienes", "sigue"].includes(k)) delete x[k]; }));
  for (const n of [160, 80]) paso(`resúmenes a ${n} letras`, () => recorre(o, (x, k) => { if (typeof x[k] === "string" && !/^https?:/.test(x[k]) && !["titulo", "pregunta", "llave", "bienvenida", "en_corto", "resumen_general", "aviso", "regla", "ventana_de_tu_persona"].includes(k)) x[k] = corto(x[k], n); }));
  paso("resúmenes", () => recorre(o, (x, k) => { if (["resumen", "por_que", "por_que_importa"].includes(k)) delete x[k]; }));
  for (let i = 0; i < 40 && !cabe(); i++) { const l = listas(o).sort((a, b) => JSON.stringify(b[0][b[1]]).length - JSON.stringify(a[0][a[1]]).length)[0]; if (!l) break; l[0][l[1]].pop(); if (i === 0) quite.push("las últimas de cada lista"); }
  // Si ni así cabe, se van listas enteras, de lo menos a lo más importante
  for (const k of ["papers", "quienes", "falta_saber", "versiones", "relacionadas", "recuerdas", "lo_que_viene", "pregunta_para_ti", "fuentes", "regla", "nota", "alcance"]) if (!cabe() && k in o) { delete o[k]; if (!quite.includes("secciones completas")) quite.push("secciones completas"); }
  return { ...o, medida: { pediste: tope, pesa: pesa(o) + 20, ...(quite.length ? { quite } : {}) } };
}
