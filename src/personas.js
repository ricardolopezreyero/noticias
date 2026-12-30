// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Personas que se siguen: se busca su nombre completo y exacto, se guarda cada nota donde salen
// y, si la nota es nueva, se le avisa en ese momento a quien las sigue.
import { bajar } from "./fuentes.js";
import { leerFeed, claveTitulo, idDe } from "./rss.js";
import { clavesDe, parecidas } from "./puntaje.js";
import { fotoDe, descripcionDe, textoDe } from "./articulo.js";
import { avisarA } from "./empuje.js";
import { conocida, altaGente, formasDe, encolar } from "./gente.js";
const AL_INSTANTE = false;   // Ricardo, 8-dic-2026: «solamente dos avisos al día»
import { FOTO_SQL } from "./fotos.js";
import { CLAVES_SQL, clavesEn } from "./claves.js";
import { FIRMA_SQL, conFirma } from "./reporteros.js";
import { avisoDeNoticia, cuerpoDe } from "./redaccion.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const DIA = 864e5;
export const TOPE_SEGUIDAS = { cuenta: 25, equipo: 5 };
const POR_VUELTA = 6;          // nombres que se revisan en cada vuelta del reloj (cada cinco minutos)
const AVISOS_POR_NOMBRE = 2;   // de ahí en adelante llega un solo aviso con la cuenta

const plano = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
export const claveDe = plano;

// Un nombre sirve si trae nombre y apellido; se guarda como la persona lo escribió
export function nombreDe(n) {
  const t = String(n || "").replace(/[^\p{L}\p{M}.'’ -]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const palabras = t.split(" ").filter((w) => w.replace(/[.'’-]/g, "").length > 1);
  return palabras.length >= 2 && palabras.length <= 6 && plano(t).length >= 6 ? t : "";
}

function dondeBuscar(nombre, siembra, formas = []) {
  const q = encodeURIComponent('"' + nombre + '"');
  return [
    ...[nombre, ...formas.filter((f) => f !== plano(nombre)).slice(0, 2)].map((f) => ({ u: `https://www.bing.com/news/search?q=${encodeURIComponent('"' + f + '"')}&format=rss&setlang=es&cc=MX`, buscador: true, i: "es", directa: true })),
    { u: `https://news.google.com/rss/search?q=${q}%20when%3A${siembra ? "90d" : "7d"}&hl=es-419&gl=MX&ceid=MX:es-419`, buscador: true, i: "es", directa: false },
  ];
}

// Las palabras de peso del titular, sin el nombre de la persona (si no, todas sus notas se parecerían)
function pesoDe(titulo, clave) {
  const s = clavesDe(titulo);
  for (const w of clave.split(" ")) { const r = w.length > 6 ? w.slice(0, 6) : w; s.delete(r); s.e.delete(r); }
  return s;
}

// RLR · revisa un nombre. La primera vez solo guarda lo que ya existía; después, lo nuevo se avisa.
export async function revisarNombre(env, v, llaves) {
  const db = env.DB, ahora = Date.now(), siembra = !v.sembrada;
  const formas = await formasDe(db, v.clave), sale = (t) => formas.some((f) => t.includes(f));   // «Miguel Riquelme» y «Miguel Ángel Riquelme» son la misma persona
  const sitios = dondeBuscar(v.nombre, siembra, formas);
  const paginas = await Promise.all(sitios.map((f) => bajar(f.u, 9000)));
  const contestaron = paginas.filter(Boolean).length;
  if (!contestaron || (siembra && contestaron < sitios.length)) {
    await db.prepare("UPDATE vigiladas SET revisada = ? WHERE clave = ?").bind(ahora, v.clave).run();
    return { nombre: v.nombre, nuevas: 0, avisos: 0, pendiente: true };
  }

  const previas = (await db.prepare("SELECT m.art, m.vale, m.historia, m.creado, a.publicado, a.titulo_orig FROM menciones m LEFT JOIN articulos a ON a.id = m.art WHERE m.clave = ? ORDER BY m.creado DESC LIMIT 600").bind(v.clave).all()).results;
  const ya = new Set(previas.map((x) => x.art)), historias = new Set(previas.filter((x) => x.vale && x.historia).map((x) => x.historia));
  const recientes = previas.filter((x) => x.vale && x.titulo_orig && x.publicado > ahora - 2 * DIA).map((x) => pesoDe(x.titulo_orig, v.clave));

  const buenas = [], malas = [];
  let lecturas = 0;
  for (let k = 0; k < sitios.length; k++) {
    for (const f of leerFeed(paginas[k], sitios[k])) {
      if (!sitios[k].directa) {
        if (f.fuente && f.titulo.endsWith(" - " + f.fuente)) f.titulo = f.titulo.slice(0, -(f.fuente.length + 3)).trim();
        f.desc = ""; f.imagen = "";
      }
      f.id = await idDe(f.url);
      if (ya.has(f.id)) continue;
      f.historia = claveTitulo(f.titulo);
      if (!sitios[k].directa && historias.has(f.historia)) continue;   // la misma nota, que ya está con su liga directa
      let vale = !sitios[k].directa || sale(plano(f.titulo + " " + f.desc));
      if (!vale) {
        if (lecturas >= 3) continue;                                    // se revisa en la siguiente vuelta
        lecturas++;
        const html = await bajar(f.url, 6000, 700_000);
        vale = !!html && sale(plano(descripcionDe(html) + " " + textoDe(html)));
        if (vale && !f.imagen) f.imagen = fotoDe(html, f.url);
      }
      ya.add(f.id);
      if (vale) { historias.add(f.historia); buenas.push(f); } else malas.push(f);
    }
  }

  // Foto para las notas nuevas que llegaron sin ella
  if (!siembra) await Promise.all(buenas.filter((f) => !f.imagen && !/(^|\.)news\.google\.com$/.test(f.dominio)).slice(0, 2).map(async (f) => { const html = await bajar(f.url, 6000, 450_000); if (html) { f.imagen = fotoDe(html, f.url); f.desc ||= descripcionDe(html); } }));

  const alta = db.prepare("INSERT OR IGNORE INTO articulos (id, url, titulo_orig, desc_orig, imagen, fuente, dominio, idioma, tema_medio, publicado, creado, clave) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)");
  const cita = db.prepare("INSERT OR IGNORE INTO menciones (clave, art, vale, historia, creado, t, peso) VALUES (?, ?, ?, ?, ?, ?, ?)");
  const ordenes = [];
  for (const f of buenas) ordenes.push(alta.bind(f.id, f.url, f.titulo, f.desc || "", f.imagen || "", f.fuente || f.dominio, f.dominio, f.idioma || "es", f.publicado || ahora, ahora, f.historia), cita.bind(v.clave, f.id, 1, f.historia, ahora, f.publicado || ahora, /(^|\.)news\.google\.com$/.test(f.dominio) ? 0 : sale(plano(f.titulo)) ? 3 : sale(plano(f.desc)) ? 2 : 1));
  for (const f of malas) ordenes.push(cita.bind(v.clave, f.id, 0, null, ahora, null, null));
  if (buenas.length) ordenes.push(encolar(db, v.clave, buenas.map((f) => f.id)));
  ordenes.push(db.prepare("UPDATE vigiladas SET revisada = ?, sembrada = 1 WHERE clave = ?").bind(ahora, v.clave));
  for (let i = 0; i < ordenes.length; i += 60) await db.batch(ordenes.slice(i, i + 60));

  // Avisar: solo lo de estos días y una vez por historia, aunque la cuenten varios medios
  let avisos = 0;
  if (!siembra && buenas.length && llaves?.privada) {
    // Para avisar al instante, el nombre (o sus dos apellidos) tiene que venir en el titular o la entrada de la nota
    const partes = v.clave.split(" "), apellidos = partes.length >= 3 ? partes.slice(-2).join(" ") : v.clave;
    const frescas = [];
    for (const f of buenas) {
      if (f.publicado && f.publicado < ahora - 3 * DIA) continue;
      const t = plano(f.titulo + " " + (f.desc || ""));
      if (!t.includes(v.clave) && !t.includes(apellidos)) continue;
      const k = pesoDe(f.titulo, v.clave);
      if (recientes.some((r) => parecidas(k, r))) continue;
      recientes.push(k); frescas.push(f);
    }
    // RLR · ya no se avisa al instante: lo de las personas que sigue entra en su aviso de las dos horas (avisos.js)
    if (frescas.length && AL_INSTANTE) {
      const siguen = (await db.prepare("SELECT s.quien FROM seguidas s JOIN avisos a ON a.quien = s.quien AND a.personas = 1 WHERE s.clave = ? AND EXISTS (SELECT 1 FROM dispositivos d WHERE d.quien = s.quien) LIMIT 200").bind(v.clave).all()).results;
      const marca = db.prepare("INSERT OR IGNORE INTO avisadas (quien, art, creado) VALUES (?, ?, ?)");
      // El texto se redacta una vez por nota, aunque la sigan muchas personas
      const textos = siguen.length ? await Promise.all(frescas.slice(0, AVISOS_POR_NOMBRE).map((f) => avisoDeNoticia(env, f.id, v.nombre).catch(() => null))) : [];
      for (const s of siguen) {
        if (frescas.length <= AVISOS_POR_NOMBRE) {
          for (let i = 0; i < frescas.length; i++) {
            const f = frescas[i], x = textos[i] || { t: f.titulo, b: f.desc || "", f: f.fuente };
            await avisarA(env, llaves, s.quien, { t: x.t, b: cuerpoDe(x), u: f.url, e: "p-" + f.id, i: f.imagen ? "/foto/" + f.id : "" }, { urgente: true, vigencia: 86400 }); avisos++;
          }
        } else {
          const x = textos[0] || { t: frescas[0].titulo, b: "", f: frescas[0].fuente };
          await avisarA(env, llaves, s.quien, { t: x.t, b: [x.b, "Y " + (frescas.length - 1) + (frescas.length === 2 ? " nota más" : " notas más") + " de " + v.nombre + "."].filter(Boolean).join(" "), u: "/?ver=personas", e: "p-" + v.clave.replace(/ /g, "-") }, { urgente: true, vigencia: 86400 }); avisos++;
        }
        await db.batch(frescas.map((f) => marca.bind(s.quien, f.id, ahora)));
      }
    }
  }
  return { nombre: v.nombre, nuevas: buenas.length, descartadas: malas.length, avisos, siembra };
}

// RLR · la vuelta del reloj: primero los nombres recién agregados, luego los que llevan más tiempo sin revisarse
export async function vigilar(env, llaves, cuantos = POR_VUELTA) {
  const r = await env.DB.prepare("SELECT v.clave, v.nombre, v.sembrada FROM vigiladas v WHERE EXISTS (SELECT 1 FROM seguidas s WHERE s.clave = v.clave) OR EXISTS (SELECT 1 FROM gente g WHERE g.clave = v.clave AND g.publica = 1) ORDER BY v.sembrada ASC, v.revisada ASC LIMIT ?").bind(cuantos).all();
  const hechas = [];
  for (const v of r.results) hechas.push(await revisarNombre(env, v, llaves).catch((e) => ({ nombre: v.nombre, error: String(e?.message || e).slice(0, 160) })));
  return hechas;
}

export async function seguidasDe(env, quien) {
  if (!quien) return [];
  return (await env.DB.prepare("SELECT s.clave, COALESCE(g.nombre, s.nombre) AS nombre, s.aviso, CASE WHEN g.publica = 1 THEN g.slug END AS slug, COALESCE(g.notas, 0) AS notas FROM seguidas s LEFT JOIN gente g ON g.clave = s.clave WHERE s.quien = ? ORDER BY s.creado, s.nombre").bind(quien).all()).results;
}

// RLR · seguir a alguien. Devuelve la fila por vigilar si el nombre es nuevo para la casa.
export async function seguir(env, quien, nombre, tope) {
  let limpio = nombreDe(nombre); if (!limpio) return { error: "nombre" };
  const db = env.DB, ahora = Date.now(), ya = await conocida(db, claveDe(limpio)).catch(() => null), clave = ya?.clave || claveDe(limpio); if (ya) limpio = ya.nombre;
  const n = await db.prepare("SELECT COUNT(*) AS n FROM seguidas WHERE quien = ?").bind(quien.id).first();
  if ((n?.n || 0) >= (tope || (quien.cuenta ? TOPE_SEGUIDAS.cuenta : TOPE_SEGUIDAS.equipo))) return { error: "tope" };
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO seguidas (quien, clave, nombre, creado) VALUES (?, ?, ?, ?)").bind(quien.id, clave, limpio, ahora),
    db.prepare("INSERT OR IGNORE INTO vigiladas (clave, nombre) VALUES (?, ?)").bind(clave, limpio),
  ]);
  await altaGente(env, clave, limpio, ahora);   // su lista empieza a juntarse en ese momento (src/gente.js)
  const v = await db.prepare("SELECT clave, nombre, sembrada FROM vigiladas WHERE clave = ?").bind(clave).first();
  return { ok: true, nueva: v && !v.sembrada ? v : null };
}

export const avisarDe = (env, quien, clave, si) => env.DB.prepare("UPDATE seguidas SET aviso = ? WHERE quien = ? AND clave = ?").bind(si ? 1 : 0, quien, String(clave || "")).run();
export const dejarDeSeguir = (env, quien, clave) => env.DB.prepare("DELETE FROM seguidas WHERE quien = ? AND clave = ?").bind(quien, String(clave || "")).run();

// Los nombres que alguien dejó listos para una cuenta se le ponen la primera vez que entra
export async function sembrarSeguidas(env, quien) {
  if (!quien.cuenta || !quien.correo) return [];
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(quien.correo.trim().toLowerCase())))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const r = await env.DB.prepare("SELECT nombre FROM siembras WHERE huella = ?").bind(h).all();
  if (!r.results.length) return [];
  const nuevas = [];
  for (const x of r.results) { const s = await seguir(env, quien, x.nombre); if (s.nueva) nuevas.push(s.nueva); }
  await env.DB.prepare("DELETE FROM siembras WHERE huella = ?").bind(h).run();
  return nuevas;
}

// RLR · la sección «Personas»: todo lo que ha salido de quienes sigue, lo más nuevo primero
export async function feedPersonas(env, quien, desde, n, de = "") {
  const r = await env.DB.prepare(`SELECT a.id, a.url, COALESCE(a.titulo, a.titulo_orig) AS t, COALESCE(a.resumen, a.desc_orig, '') AS r, a.fuente, a.dominio, a.publicado, a.tono,
      ${FOTO_SQL}, ${FIRMA_SQL}, (a.importante IS NOT NULL) AS lista, ${CLAVES_SQL}, GROUP_CONCAT(DISTINCT s.nombre) AS quienes,
      COALESCE(u.voto, 0) AS voto, COALESCE(u.visto, 0) AS visto, COALESCE(u.clic, 0) AS clic
    FROM seguidas s JOIN menciones m ON m.clave = s.clave AND m.vale = 1 JOIN articulos a ON a.id = m.art
    LEFT JOIN afinidad u ON u.art = a.id AND u.quien = s.quien
    WHERE s.quien = ?1 AND (?4 = '' OR s.clave = ?4) AND COALESCE(u.voto, 0) >= 0 GROUP BY a.id ORDER BY a.publicado DESC LIMIT ?2 OFFSET ?3`).bind(quien, n + 1, desde, String(de || "")).all();
  const fichas = r.results.slice(0, n).map((a) => conFirma({ id: a.id, t: a.t, r: a.r, f: a.fuente || a.dominio, d: a.dominio || "", u: a.url, p: a.publicado, tema: "otros", tono: a.tono || "", foto: a.foto || 0, fc: a.fc || undefined, fn: (a.foto && a.fn) || undefined, cl: clavesEn(a.claves, a.r), lista: a.lista ? 1 : 0, voto: a.voto, visto: a.visto || a.clic ? 1 : 0, pts: 0, por: String(a.quienes || "").split(",").join(" · "), medios: 1, persona: 1 }, a.firma));
  return { fichas, sigue: r.results.length > n };
}

export async function nuevasDePersonas(env, quien) {
  if (!quien) return 0;
  const r = await env.DB.prepare(`SELECT COUNT(DISTINCT m.art) AS n FROM seguidas s JOIN menciones m ON m.clave = s.clave AND m.vale = 1 JOIN articulos a ON a.id = m.art
    LEFT JOIN afinidad u ON u.art = m.art AND u.quien = s.quien WHERE s.quien = ? AND s.aviso = 1 AND a.publicado > ? AND COALESCE(u.visto, 0) = 0 AND COALESCE(u.clic, 0) = 0 AND COALESCE(u.voto, 0) = 0`).bind(quien, Date.now() - 7 * DIA).first();
  return r?.n || 0;
}
