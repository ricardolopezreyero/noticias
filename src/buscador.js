// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El buscador de una persona: sale por noticias durante cinco minutos, en rondas, y va dejando
// en la base lo que encuentra ya leído, traducido y calificado contra sus gustos.
import { DurableObject } from "cloudflare:workers";
import { MEDIOS, LO_DEL_MUNDO, busqueda, bajar } from "./fuentes.js";
import { leerFeed, claveTitulo, idDe } from "./rss.js";
import { calificar, soloAfinidad, afinar, masConsultas, loImportante, GUSTOS_DE_CASA, PERFIL_DE_CASA } from "./ia.js";
import { PORTADA, CORTE, CANDIDATA, gustoDe, puntajeBase } from "./puntaje.js";
import { fotoDe, descripcionDe, textoDe } from "./articulo.js";
import { llavesDe, avisarA } from "./empuje.js";
import { fuentesDe } from "./lugar.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría

export { PORTADA };
const DIAS = 4;
const POR_RONDA = 8;             // medios y búsquedas que se revisan por ronda
const LOTE = 12, LOTE_CONOCIDAS = 30, EDITORES = 4, LOTE_FINO = 30;
const REDACTA = 4, TOPE_EXACTAS = 70; // fichas que se redactan desde la nota completa por ronda y por búsqueda
const NO_SIRVEN = /(^|\.)(msn\.com|youtube\.com|facebook\.com|x\.com|twitter\.com|instagram\.com|tiktok\.com)$/i;
const FOTO_CHICA = /(^|\.)bing\.(com|net)\/th/i;

const trozos = (a, n) => { const r = []; for (let i = 0; i < a.length; i += n) r.push(a.slice(i, i + n)); return r; };
const marcas = (n) => Array(n).fill("?").join(",");

// RLR · el orden en que se revisa: una búsqueda por cada dos medios, y cada vuelta empieza en otro lado
function armarCola(perfil, esPortada, vuelta, larga = false, propios = [], aprendidas = [], lugar = null) {
  const temas = perfil.temas?.length ? perfil.temas : PERFIL_DE_CASA.temas;
  if (larga) esPortada = false;
  let medios = esPortada ? [...MEDIOS] : MEDIOS.filter((m) => temas.includes(m.t) || m.t === "otros").sort((a, b) => ((temas.indexOf(a.t) + 99) % 99) - ((temas.indexOf(b.t) + 99) % 99));
  if (esPortada) { const g = (vuelta * 20) % medios.length; medios = medios.slice(g).concat(medios.slice(0, g)).slice(0, 22); }
  else if (medios.length > 8) { const g = (vuelta * 7) % medios.length; medios = medios.slice(g).concat(medios.slice(0, g)); }
  let frases = (perfil.consultas || []).map((c) => busqueda(c.q, c.i));
  if (esPortada) { const g = (vuelta * 2) % Math.max(1, frases.length); frases = frases.slice(g).concat(frases.slice(0, g)).slice(0, 3); }
  // Lo más importante del mundo, primero para todos; cada vuelta empieza por otra portada
  const g0 = (vuelta * 3) % LO_DEL_MUNDO.length;
  const cola = LO_DEL_MUNDO.slice(g0).concat(LO_DEL_MUNDO.slice(0, g0));
  // Lo de su país y su ciudad: sus medios y sus intereses buscados ahí, justo después de lo del mundo
  const intereses0 = (perfil.intereses?.length ? perfil.intereses : (perfil.consultas || []).filter((c) => c.i === "es").map((c) => c.q));
  if (!esPortada && lugar) for (const f of fuentesDe(lugar, intereses0)) if (!cola.some((m) => m.u === f.u)) cola.push(f);
  medios = medios.filter((x) => !cola.some((m) => m.u === x.u));
  // Sus medios favoritos van primero, y dentro de ellos se busca lo que le gusta
  if (!esPortada && propios.length) {
    const intereses = (perfil.intereses?.length ? perfil.intereses : (perfil.consultas || []).map((c) => c.q)).slice(0, 3);
    for (const m of propios) if (m.feed) cola.push({ n: m.nombre, u: m.feed, t: "", i: "es", propio: true });
    for (const m of propios.slice(0, 6)) for (const q of intereses.slice(0, propios.length > 3 ? 1 : 2)) cola.push(busqueda(`site:${m.dominio} ${q}`, "es"));
    medios = medios.filter((x) => !propios.some((m) => m.feed === x.u));
  }
  // Lo que aprendió de sus favoritas y de lo que abre: «más como esto», al principio y repartido
  const mas = esPortada ? [] : aprendidas.map((c) => busqueda(c.q, c.i));
  cola.push(...mas.splice(0, 4));
  for (let k = 0; mas.length; k++) frases.splice(Math.min(frases.length, 2 + k * 3), 0, mas.shift());
  while (medios.length || frases.length) { if (frases.length) cola.push(frases.shift()); cola.push(...medios.splice(0, 2)); }
  return cola;
}

export async function importanteDe(env, id) {
  const db = env.DB;
  const f = await db.prepare("SELECT id, url, titulo, titulo_orig, desc_orig, fuente, dominio, imagen, importante FROM articulos WHERE id = ?").bind(id).first();
  if (!f) return null;
  if (f.importante) { try { return JSON.parse(f.importante); } catch {} }
  const html = await bajar(f.url, 8000, 1_200_000);
  let texto = html ? textoDe(html) : "";
  const completo = texto.length >= 600;
  if (!completo) texto = [f.desc_orig, html ? descripcionDe(html) : "", texto].filter(Boolean).join("\n");
  const r = await loImportante(env, f, texto || f.titulo_orig);
  if (!r) return null;
  r.breve = !completo;
  const foto = !f.imagen && html ? fotoDe(html, f.url) : "";
  // RLR · con la nota completa, la tarjeta queda con su título y su ficha exactos (con un resumen corto, se deja la del feed)
  const exacta = completo && r.titulo && r.ficha;
  const { titulo, ficha, ...guardar } = r;
  await db.prepare(`UPDATE articulos SET importante = ?, imagen = COALESCE(NULLIF(imagen, ''), NULLIF(?, ''))${exacta ? ", titulo = ?, resumen = ?" : ""} WHERE id = ?`)
    .bind(JSON.stringify(guardar), foto, ...(exacta ? [titulo, ficha] : []), id).run();
  return exacta ? { ...guardar, titulo, ficha } : guardar;
}

export class Buscador extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.st = null; }

  async leer() { if (!this.st) this.st = (await this.ctx.storage.get("st")) || null; return this.st; }

  vista(st) {
    const ahora = Date.now();
    if (!st) return { activa: false, restante: 0, total: 0, fase: "", fuentes: 0, revisadas: 0, paraTi: 0, inicio: 0 };
    const activa = !!st.activa && ahora < st.fin + 90_000;
    return { activa, restante: activa ? Math.max(0, Math.ceil((st.fin - ahora) / 1000)) : 0, total: st.total, fase: activa ? st.fase : "", fuentes: st.fuentes, revisadas: st.revisadas, paraTi: st.paraTi, inicio: st.inicio };
  }

  // Mientras la persona tiene la app abierta, la página pregunta cada pocos segundos: así se sabe si sigue ahí
  async estado(mira = false) { if (mira) this.mira = Date.now(); return this.vista(await this.leer()); }

  // El editor lleva la cuenta de lo que gasta esta búsqueda
  conGasto(st) {
    st.gasto ||= { llamadas: 0, entrada: 0, cache: 0, salida: 0, suplente: 0, usd: 0 };
    const e = Object.create(this.env); e.gasto = st.gasto; return e;
  }

  // RLR · arranca una búsqueda (o entrega la que ya va corriendo)
  async iniciar({ quien, gustos, perfil, segundos = 300, forzar = false, alargar = false, medios = [], aprendido = null, avisar = false, lugar = null }) {
    const previa = await this.leer(), ahora = Date.now();
    const vuelta = ((await this.ctx.storage.get("vuelta")) || 0) + 1;
    const esPortada = quien === PORTADA;
    const p = perfil?.temas?.length || perfil?.consultas?.length ? perfil : PERFIL_DE_CASA;
    if (previa?.activa && ahora < previa.fin + 90_000 && !forzar) {
      // Una búsqueda corta que alguien pide alargar: sigue la misma, con más tiempo y más por revisar
      if (alargar && ahora + segundos * 1000 > previa.fin + 20_000) {
        const ya = new Set([...(previa.hechas || []), ...previa.cola.map((f) => f.u)]);
        previa.cola.push(...armarCola(p, esPortada, vuelta, true).filter((f) => !ya.has(f.u)));
        previa.fin = ahora + segundos * 1000; previa.total = Math.round((previa.fin - previa.inicio) / 1000); previa.larga = true;
        await this.ctx.storage.put("st", previa);
        if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(ahora + 200);
        return { ...this.vista(previa), nueva: true };
      }
      return { ...this.vista(previa), nueva: false };
    }
    const larga = esPortada && segundos >= 240;
    const st = {
      quien, gustos: gustos || GUSTOS_DE_CASA, temas: p.temas || [], intereses: p.intereses || [], activa: true, inicio: ahora, fin: ahora + segundos * 1000, total: segundos, larga,
      cola: armarCola(p, esPortada, vuelta, larga, medios, aprendido?.consultas || [], lugar), usadas: (p.consultas || []).concat(aprendido?.consultas || []).map((c) => c.q), avisar, pend: [], hechas: [], sembrado: false,
      fuentes: 0, revisadas: 0, calificadas: 0, afinadas: 0, paraTi: 0, ronda: 0, mas: 0, fallos: 0, fase: "saliendo", votos: null, id: ahora,
    };
    this.st = st; this.mira = avisar ? Date.now() : 0;
    await this.ctx.storage.put({ st, vuelta, alto: 0 });
    await this.ctx.storage.setAlarm(ahora + 50);
    return { ...this.vista(st), nueva: true };
  }

  async detener() {
    const st = await this.leer();
    if (st?.activa) { st.activa = false; st.fin = Date.now(); st.fase = ""; await this.ctx.storage.put({ st, alto: st.id }); await this.ctx.storage.deleteAlarm(); }
    return this.vista(st);
  }

  async cerrar(st) {
    st.activa = false; st.fase = ""; st.cola = []; st.pend = []; await this.ctx.storage.put("st", st);
    const g = st.gasto || {}, db = this.env.DB;
    await db.prepare("INSERT INTO recargas (quien, inicio, segundos, llamadas, entrada, cache, salida, suplente, fuentes, revisadas, para_ti, usd) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(st.quien, st.inicio, Math.round((Date.now() - st.inicio) / 1000), g.llamadas || 0, g.entrada || 0, g.cache || 0, g.salida || 0, g.suplente || 0, st.fuentes, st.revisadas, st.paraTi, g.usd || 0).run().catch(() => {});
    // RLR · si la pidió y ya no está viendo la app, le llega un aviso: sus noticias están listas
    if (st.avisar && st.paraTi > 0 && Date.now() - (this.mira || 0) > 25_000) {
      const top = await db.prepare("SELECT a.titulo FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND u.creado >= ? AND u.visto = 0 AND a.titulo IS NOT NULL ORDER BY COALESCE(u.fino, u.puntaje) DESC LIMIT 1").bind(st.quien, st.inicio).first().catch(() => null);
      const n = st.paraTi;
      await avisarA(this.env, await llavesDe(this.env), st.quien, { t: n === 1 ? "Tu noticia nueva está lista" : `Tus ${n} noticias nuevas están listas`, b: top?.titulo ? "La primera: " + top.titulo : "Ya están en tu feed, en orden.", u: "/?recarga=1", e: "recarga" }, { vigencia: 6 * 3600 }).catch((e) => console.warn("aviso de recarga", e?.message || e));
    }
  }

  async alarm() {
    const st = await this.leer();
    if (!st || !st.activa) return;
    const id = st.id;
    if (Date.now() >= st.fin - 4000) return this.cerrar(st);
    let sigue = true;
    try { sigue = await this.ronda(st); } catch (e) { st.fallos++; st.error = String(e?.message || e).slice(0, 200); }
    st.ronda++;
    // Si la persona la detuvo o lanzó otra a media ronda, esta ya no escribe nada
    if ((await this.ctx.storage.get("alto")) === id || this.st?.id !== id) return;
    if (!sigue && st.cola.length && Date.now() < st.fin - 30_000) sigue = true; // la alargaron a media ronda
    if (!sigue || st.fallos > 12 || Date.now() >= st.fin - 4000) return this.cerrar(st);
    await this.ctx.storage.put("st", st);
    await this.ctx.storage.setAlarm(Date.now() + (st.calma ? 5000 : 400));
  }

  // RLR · una ronda: traer, guardar lo nuevo, calificar y ponerle foto a lo mejor
  async ronda(st) {
    const env = this.conGasto(st), db = env.DB, ahora = Date.now();
    const queda = st.fin - ahora;
    st.calma = false;
    if (!st.votos) st.votos = await this.votosDe(st.quien);
    if (!st.sembrado) { st.sembrado = true; await this.sembrar(st); }

    if (queda > 25_000) {
      const fuentes = st.cola.splice(0, POR_RONDA);
      if (fuentes.length) {
        st.fase = "buscando";
        const paginas = await Promise.all(fuentes.map((f) => bajar(f.u, 9000)));
        let fichas = [];
        paginas.forEach((x, k) => fichas.push(...leerFeed(x, fuentes[k])));
        st.fuentes += fuentes.length; (st.hechas ||= []).push(...fuentes.map((f) => f.u));
        const desde = ahora - DIAS * 864e5;
        fichas = fichas.filter((f) => (!f.publicado || f.publicado > desde) && !NO_SIRVEN.test(f.dominio));
        st.revisadas += fichas.length;
        await this.guardar(st, fichas);
      }
    }

    if (st.pend.length && queda > 12_000) {
      st.fase = "leyendo";
      await Promise.all([this.calificarLote(st), queda > 20_000 ? this.afinar(st, 18) : 0, queda > 30_000 ? this.redactar(st) : 0]);
      return true;
    }
    if (st.cola.length && queda > 25_000) return true;
    if (queda < 20_000) return false;

    // Ya se leyó todo lo que había: la segunda vuelta deja en su lugar a las candidatas…
    st.fase = "puliendo";
    const [afinadas, redactadas] = await Promise.all([this.afinar(st, 1), queda > 30_000 ? this.redactar(st) : 0]);
    if (afinadas || redactadas) return true;
    // …y si queda tiempo, se abren ángulos nuevos
    if (queda > 45_000 && (st.quien !== PORTADA || st.larga) && st.mas < 10) {
      st.fase = "ampliando"; st.mas++;
      const top = await db.prepare("SELECT a.titulo FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND COALESCE(u.fino, u.puntaje) >= 75 ORDER BY (u.clic + u.voto) DESC, COALESCE(u.fino, u.puntaje) DESC, u.creado DESC LIMIT 10").bind(st.quien).all();
      const nuevas = await masConsultas(env, st.gustos, st.usadas, top.results.map((x) => x.titulo));
      if (nuevas.length) { st.usadas.push(...nuevas.map((c) => c.q)); st.cola.push(...nuevas.map((c) => busqueda(c.q, c.i))); return true; }
    }
    return false;
  }

  // RLR · las que sí van a salir se leen completas y se redacta su ficha exacta: título correcto y lo esencial,
  // para que la persona se entere sin abrirla (y para el lector «Lo importante», que queda listo y sin internet)
  async redactar(st) {
    if ((st.exactas || 0) >= TOPE_EXACTAS) return 0;
    const env = this.conGasto(st), ahora = Date.now(), ya = new Set(st.intentos || []);
    const r = await env.DB.prepare(`SELECT a.id FROM afinidad u JOIN articulos a ON a.id = u.art
      WHERE u.quien = ? AND (COALESCE(u.fino, u.puntaje) >= 72 OR a.calidad >= 8) AND u.voto >= 0 AND a.importante IS NULL AND a.titulo IS NOT NULL AND a.calidad >= 3 AND a.publicado > ?
      ORDER BY COALESCE(u.fino, u.puntaje) + a.calidad * 2 DESC, a.publicado DESC LIMIT 16`).bind(st.quien, ahora - DIAS * 864e5).all();
    const ids = r.results.map((x) => x.id).filter((id) => !ya.has(id)).slice(0, REDACTA);
    if (!ids.length) return 0;
    (st.intentos ||= []).push(...ids); if (st.intentos.length > 300) st.intentos = st.intentos.slice(-300);
    const hechas = await Promise.all(ids.map((id) => importanteDe(env, id).catch(() => null)));
    const n = hechas.filter(Boolean).length; st.exactas = (st.exactas || 0) + n;
    return n;
  }

  // RLR · la segunda vuelta: las candidatas de la persona se comparan entre sí y cada una recibe su puntaje fino
  async afinar(st, minimo) {
    const env = this.conGasto(st), db = env.DB, ahora = Date.now();
    const r = await db.prepare(`SELECT a.id, a.titulo, a.resumen, a.fuente, a.dominio, a.publicado, a.calidad, u.puntaje FROM afinidad u JOIN articulos a ON a.id = u.art
      WHERE u.quien = ? AND u.fino IS NULL AND u.puntaje >= ? AND u.visto = 0 AND u.voto = 0 AND a.titulo IS NOT NULL AND a.calidad >= 3 AND a.publicado > ?
      ORDER BY u.puntaje DESC, a.publicado DESC LIMIT ${LOTE_FINO}`).bind(st.quien, CANDIDATA, ahora - DIAS * 864e5).all();
    const filas = r.results;
    if (filas.length < minimo) return 0;
    const p = await afinar(env, st.gustos, st.votos, filas, ahora).catch(() => null);
    if (!p) { st.fallos++; return 0; }
    const pon = db.prepare("UPDATE afinidad SET fino = ? WHERE quien = ? AND art = ?");
    const pide = db.prepare("UPDATE afinidad SET fino = puntaje WHERE quien = ? AND art = ?");
    await db.batch(filas.map((f, i) => (p[i] == null ? pide.bind(st.quien, f.id) : pon.bind(p[i], st.quien, f.id))));
    // El contador «para ti» se queda solo con las que pasan el corte ya con su puntaje fino
    const pasa = (g, c) => puntajeBase(g, c) >= CORTE;
    filas.forEach((f, i) => { if (p[i] != null) st.paraTi += (pasa(gustoDe(f.puntaje, p[i]), f.calidad) ? 1 : 0) - (pasa(gustoDe(f.puntaje, null), f.calidad) ? 1 : 0); });
    st.paraTi = Math.max(0, st.paraTi);
    st.afinadas = (st.afinadas || 0) + filas.length;
    return filas.length;
  }

  async votosDe(quien) {
    if (quien === PORTADA) return { si: [], no: [], abrio: [] };
    // Sus señales de siempre (corazón, lo que abrió, la tachita), las más recientes primero
    const r = await this.env.DB.prepare("SELECT titulo, tipo FROM senales WHERE quien = ? ORDER BY creado DESC LIMIT 90").bind(quien).all();
    return { si: r.results.filter((x) => x.tipo === 1).map((x) => x.titulo), no: r.results.filter((x) => x.tipo === -1).map((x) => x.titulo), abrio: r.results.filter((x) => x.tipo === 2).map((x) => x.titulo) };
  }

  // Lo que la casa ya tiene leído de los temas de la persona entra primero: resultados en segundos
  async sembrar(st) {
    if (st.quien === PORTADA) return;
    const temas = st.temas?.length ? st.temas : PERFIL_DE_CASA.temas;
    const r = await this.env.DB.prepare(`SELECT a.id FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.titulo IS NOT NULL AND a.publicado > ? AND a.calidad >= 4 AND u.art IS NULL AND a.tema IN (${marcas(temas.length)}) ORDER BY a.publicado DESC LIMIT 260`).bind(st.quien, Date.now() - 3 * 864e5, ...temas).all();
    st.pend.push(...r.results.map((x) => x.id));
  }

  async guardar(st, fichas) {
    const db = this.env.DB, ahora = Date.now();
    const vistos = new Set(), unicas = [];
    for (const f of fichas) {
      f.id = await idDe(f.url); f.clave = claveTitulo(f.titulo);
      if (vistos.has(f.id) || (f.clave.length > 24 && vistos.has("c:" + f.clave))) continue;
      vistos.add(f.id); vistos.add("c:" + f.clave); unicas.push(f);
    }
    const hay = new Set(), porClave = new Map();
    for (const g of trozos(unicas, 45)) {
      const r = await db.prepare(`SELECT id, clave FROM articulos WHERE id IN (${marcas(g.length)}) OR clave IN (${marcas(g.length)})`).bind(...g.map((f) => f.id), ...g.map((f) => f.clave)).all();
      for (const x of r.results) { hay.add(x.id); if (x.clave) porClave.set(x.clave, x.id); }
    }
    const nuevas = [], ids = [];
    for (const f of unicas) {
      if (hay.has(f.id)) ids.push(f.id);
      else if (f.clave.length > 24 && porClave.has(f.clave)) ids.push(porClave.get(f.clave));
      else { nuevas.push(f); ids.push(f.id); }
    }
    const alta = db.prepare("INSERT OR IGNORE INTO articulos (id, url, titulo_orig, desc_orig, imagen, fuente, dominio, idioma, tema_medio, publicado, creado, clave) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (const g of trozos(nuevas, 40)) await db.batch(g.map((f) => alta.bind(f.id, f.url, f.titulo, f.desc || "", f.imagen || "", f.fuente || f.dominio, f.dominio, f.idioma || "", f.tema || "", f.publicado || ahora, ahora, f.clave)));
    // ¿Cuáles no ha calificado todavía el editor para esta persona?
    const faltan = [], enCola = new Set(st.pend);
    for (const g of trozos([...new Set(ids)], 80)) {
      const r = await db.prepare(`SELECT art FROM afinidad WHERE quien = ? AND art IN (${marcas(g.length)})`).bind(st.quien, ...g).all();
      const ya = new Set(r.results.map((x) => x.art));
      for (const id of g) if (!ya.has(id) && !enCola.has(id)) faltan.push(id);
    }
    const fecha = new Map(unicas.map((f) => [f.id, f.publicado || ahora]));
    faltan.sort((a, b) => (fecha.get(b) || 0) - (fecha.get(a) || 0));
    st.pend = faltan.concat(st.pend).slice(0, 700);
  }

  async calificarLote(st) {
    const env = this.conGasto(st), db = env.DB, ahora = Date.now();
    const ids = st.pend.splice(0, 2 * LOTE_CONOCIDAS + EDITORES * LOTE);
    const filas = [];
    for (const g of trozos(ids, 90)) {
      const r = await db.prepare(`SELECT id, url, titulo_orig, desc_orig, fuente, dominio, tema_medio, titulo, resumen, tema, calidad, imagen, foto_intento FROM articulos WHERE id IN (${marcas(g.length)})`).bind(...g).all();
      const porId = new Map(r.results.map((x) => [x.id, x]));
      for (const id of g) if (porId.has(id)) filas.push(porId.get(id));
    }
    const conocidas = filas.filter((f) => f.titulo), nuevas = filas.filter((f) => !f.titulo);
    const grupos = [];
    for (const g of trozos(conocidas, LOTE_CONOCIDAS)) { if (grupos.length >= 2) break; grupos.push({ tipo: "a", g }); }
    for (const g of trozos(nuevas, LOTE).slice(0, EDITORES)) grupos.push({ tipo: "n", g });
    const tomadas = new Set(grupos.flatMap((x) => x.g.map((f) => f.id)));
    st.pend = filas.filter((f) => !tomadas.has(f.id)).map((f) => f.id).concat(st.pend);

    const respuestas = await Promise.all(grupos.map((x) => (x.tipo === "a" ? soloAfinidad(env, st.gustos, st.votos, x.g, st.intereses) : calificar(env, st.gustos, st.votos, x.g, st.intereses)).catch(() => null)));
    const ficha = db.prepare("UPDATE articulos SET titulo = ?, resumen = ?, tema = ?, tono = ?, calidad = ?, pais = ? WHERE id = ? AND titulo IS NULL");
    const punto = db.prepare("INSERT INTO afinidad (quien, art, puntaje, interes, creado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (quien, art) DO UPDATE SET puntaje = excluded.puntaje, interes = excluded.interes, fino = NULL");
    const ordenes = [], buenas = [], devueltas = [];
    grupos.forEach((x, k) => {
      const r = respuestas[k];
      if (!r) { st.fallos++; devueltas.push(...x.g.map((f) => f.id)); return; }
      x.g.forEach((f, i) => {
        const c = r[i]; if (!c) return;
        let puntaje = c.afinidad, calidad;
        if (x.tipo === "a") calidad = f.calidad ?? 5;
        else { ordenes.push(ficha.bind(c.titulo, c.resumen, c.tema, c.tono, c.calidad, c.pais, f.id)); calidad = c.calidad; }
        if (calidad <= 2) puntaje = Math.min(puntaje, 12);
        ordenes.push(punto.bind(st.quien, f.id, puntaje, c.interes, ahora));
        st.calificadas++;
        if (calidad >= 3 && puntajeBase(gustoDe(puntaje, null), calidad) >= CORTE) { st.paraTi++; buenas.push(f); }
        else if (calidad >= 8) buenas.push(f); // lo más importante del mundo también lleva foto
      });
    });
    for (const g of trozos(ordenes, 60)) await db.batch(g);
    if (devueltas.length && st.fallos < 8) st.pend.push(...devueltas);

    // Foto de portada para lo que sí va a salir en el feed
    const sinFoto = buenas.filter((f) => !f.foto_intento && (!f.imagen || FOTO_CHICA.test(f.imagen))).slice(0, 8);
    if (sinFoto.length && st.fin - Date.now() > 9000) {
      const pon = db.prepare("UPDATE articulos SET imagen = COALESCE(NULLIF(?, ''), imagen), desc_orig = COALESCE(NULLIF(desc_orig, ''), ?), foto_intento = 1 WHERE id = ?");
      const hechas = await Promise.all(sinFoto.map(async (f) => {
        const html = await bajar(f.url, 6500, 450_000);
        return pon.bind(html ? fotoDe(html, f.url) : "", html ? descripcionDe(html) : "", f.id);
      }));
      await db.batch(hechas);
    }
  }
}
