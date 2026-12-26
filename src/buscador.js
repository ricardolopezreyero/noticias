// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El buscador de una persona: sale por noticias un tiempo exacto (un minuto la primera vez, dos las siguientes, diez de madrugada), en ocho pasos a la vista
// (el mundo, Estados Unidos, su país, su ciudad, sus intereses, acomodar, revisar y publicar).
// Todo lo que trae se guarda una sola vez en el almacén de la casa: la siguiente persona ya no lo vuelve a traer
// ni a redactar; a cada quien solo se le califica lo que de verdad podría interesarle.
import { DurableObject } from "cloudflare:workers";
import { MEDIOS, LO_DEL_MUNDO, DE_ESTADOS_UNIDOS, busqueda, bajar } from "./fuentes.js";
import { leerFeed, claveTitulo, idDe } from "./rss.js";
import { LEER_NO } from "./unicornios_archivo.js";
import { calificar, soloAfinidad, afinar, masConsultas, loImportante, GUSTOS_DE_CASA, PERFIL_DE_CASA } from "./ia.js";
import { PORTADA, CORTE, CANDIDATA, gustoDe, puntajeBase } from "./puntaje.js";
import { fotoDe, descripcionDe, textoDe } from "./articulo.js";
import { llavesDe, avisarA } from "./empuje.js";
import { fuentesDe, PAISES } from "./lugar.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría

export { PORTADA };
const DIAS = 4;
const POR_RONDA = 8;             // medios y búsquedas que se revisan por ronda
const LOTE = 12, LOTE_CONOCIDAS = 30, EDITORES = 4, LOTE_FINO = 30;
const REDACTA = 4, TOPE_EXACTAS = 70; // fichas que se redactan desde la nota completa por ronda y por búsqueda
const NO_SIRVEN = /(^|\.)(msn\.com|youtube\.com|facebook\.com|x\.com|twitter\.com|instagram\.com|tiktok\.com)$/i;
const FOTO_CHICA = /(^|\.)bing\.(com|net)\/th/i;
const FRESCA = 15 * 60_000;      // una fuente que alguien revisó hace menos de esto no se vuelve a bajar: lo suyo ya está en el almacén
const CUPO_CONOCIDAS = 90;       // de lo que la casa ya tiene, solo las mejores candidatas de cada persona pasan por el editor

// RLR · los ocho pasos de la recarga y hasta qué parte del tiempo dura cada uno (siempre suman los cinco minutos)
export const ETAPAS = [["mundo", 0.12], ["eu", 0.22], ["pais", 0.34], ["ciudad", 0.44], ["perfil", 0.66], ["ranking", 0.83], ["revision", 0.95], ["publicar", 1]];
const DE_FUENTES = ETAPAS.slice(0, 5).map((e) => e[0]);
const etapaDe = (st, ahora = Date.now()) => { const x = (ahora - st.inicio) / Math.max(1, st.fin - st.inicio), k = ETAPAS.findIndex((e) => x < e[1]); return k < 0 ? ETAPAS.length - 1 : k; };
const cuentasVacias = () => ({ mundo: { f: 0, n: 0, nuevas: 0, ya: 0 }, eu: { f: 0, n: 0, nuevas: 0, ya: 0 }, pais: { f: 0, n: 0, nuevas: 0, ya: 0 }, ciudad: { f: 0, n: 0, nuevas: 0, ya: 0 }, perfil: { f: 0, n: 0, nuevas: 0, ya: 0 }, ranking: { ev: 0, ahorro: 0 }, revision: { red: 0, fotos: 0 }, publicar: {} });
// RLR · la edición del día: del almacén (unas 3,000 de las últimas 36 horas, sin malas) un filtro sin costo escoge
// las 1,000 más cercanas a la persona; esas pasan por el editor en tandas y la segunda vuelta compara las mejores
const SIEMBRA_EDICION = 3000, CUPO_EDICION = 1000, TANDA_EDICION = 300, HORAS_EDICION = 36;
export const SEGUNDOS_EDICION = 600;   // la que arma el reloj de madrugada: nadie la espera
// RLR · la persona está mirando: su primera edición sale en un minuto y las siguientes en dos. Ahí todo corre a la vez
// (sus fuentes, lo que la casa ya tiene, lo recién llegado y la segunda vuelta) en vez de ir paso por paso
export const SEGUNDOS_PRIMERA = 60, SEGUNDOS_SIGUIENTE = 120;
const VELOZ = 150, CUPO_VELOZ = { corta: 780, larga: 1000 }, TANDA_VELOZ = 180;
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const CUPO_CERCA = 180;          // recarga seguida (menos de una hora): más del almacén, lo más cercano a sus favoritas
const CERCA = 60 * 60_000;
// RLR · lo que tienen en común sus favoritas (y lo que abrió): las palabras que pesan, para medir qué tan cerca está otra nota
const VACIAS = new Set(["sobre", "entre", "desde", "hasta", "tiene", "tienen", "puede", "pueden", "porque", "cuando", "donde", "segun", "despues", "durante", "nuevo", "nueva", "nuevos", "nuevas", "parte", "estos", "estas", "otros", "otras", "mismo", "millones", "primer", "primera", "anuncia", "anuncio", "dijo", "hacer", "contra", "ahora", "todos", "todas", "mayor", "mejor", "tras"]);
const palabras = (t) => plano(t).split(" ").filter((w) => w.length >= 5 && !VACIAS.has(w)).map((w) => w.slice(0, 7));
function pesosDeFavoritas(votos) {
  const m = new Map();
  for (const t of votos?.si || []) for (const w of new Set(palabras(t))) m.set(w, (m.get(w) || 0) + 2);
  for (const t of (votos?.abrio || []).slice(0, 30)) for (const w of new Set(palabras(t))) m.set(w, (m.get(w) || 0) + 1);
  return m;
}
const cercania = (pesos, t) => { let s = 0; for (const w of new Set(palabras(t))) s += Math.min(3, pesos.get(w) || 0); return s; };
const plano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim();

const trozos = (a, n) => { const r = []; for (let i = 0; i < a.length; i += n) r.push(a.slice(i, i + n)); return r; };
const marcas = (n) => Array(n).fill("?").join(",");

// RLR · el orden en que se revisa: una búsqueda por cada dos medios, y cada vuelta empieza en otro lado
function armarCola(perfil, esPortada, vuelta, larga = false, propios = [], aprendidas = [], lugar = null, seguidas = []) {
  const temas = perfil.temas?.length ? perfil.temas : PERFIL_DE_CASA.temas;
  if (larga) esPortada = false;
  let medios = esPortada ? [...MEDIOS] : MEDIOS.filter((m) => temas.includes(m.t) || m.t === "otros").sort((a, b) => ((temas.indexOf(a.t) + 99) % 99) - ((temas.indexOf(b.t) + 99) % 99));
  if (esPortada) { const g = (vuelta * 20) % medios.length; medios = medios.slice(g).concat(medios.slice(0, g)).slice(0, 22); }
  else if (medios.length > 8) { const g = (vuelta * 7) % medios.length; medios = medios.slice(g).concat(medios.slice(0, g)); }
  let frases = (perfil.consultas || []).map((c) => busqueda(c.q, c.i));
  if (esPortada) { const g = (vuelta * 2) % Math.max(1, frases.length); frases = frases.slice(g).concat(frases.slice(0, g)).slice(0, 3); }
  // Lo más importante del mundo, primero para todos; cada vuelta empieza por otra portada
  const g0 = (vuelta * 3) % LO_DEL_MUNDO.length;
  const cola = LO_DEL_MUNDO.slice(g0).concat(LO_DEL_MUNDO.slice(0, g0)).map((f) => ({ ...f, e: "mundo" }));
  cola.push(...DE_ESTADOS_UNIDOS.map((f) => ({ ...f, e: "eu" })));
  // Lo de su país y su ciudad: sus medios y sus intereses buscados ahí (sin lugar dicho, México)
  const intereses0 = (perfil.intereses?.length ? perfil.intereses : (perfil.consultas || []).filter((c) => c.i === "es").map((c) => c.q));
  const locales = !esPortada && lugar?.pais ? fuentesDe(lugar, intereses0) : MEDIOS.filter((m) => m.t === "mexico").concat(esPortada ? [] : [busqueda("México hoy", "es", "MX")]).map((f) => ({ ...f, e: "pais" }));
  for (const f of locales) if (!cola.some((m) => m.u === f.u)) cola.push(f);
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
  // Las personas que sigue también se buscan en su paso
  if (!esPortada) for (const n of seguidas.slice(0, 6)) cola.push(busqueda(`"${n}"`, "es"));
  // RLR · cada fuente en su paso, en orden: primero el mundo, al final sus intereses
  const conPaso = cola.map((f) => ({ ...f, e: DE_FUENTES.includes(f.e) ? f.e : f.t === "mexico" ? "pais" : "perfil" }));
  return conPaso.sort((a, b) => DE_FUENTES.indexOf(a.e) - DE_FUENTES.indexOf(b.e));
}

// RLR · otra oportunidad para las que Google ya enseña y salieron de un texto corto: si ahora sí abre la nota completa, se vuelve a escribir
// con ella. No cambia el título, para que su dirección siga siendo la misma. Un solo intento más por nota; lo que es de paga se queda como está
export async function repasarBreves(env, cuantas = 8) {
  const db = env.DB, r = (await db.prepare("SELECT a.id, a.url, a.titulo, a.titulo_orig, a.desc_orig, a.fuente, a.dominio, a.importante FROM google_ya g JOIN articulos a ON a.id = g.art WHERE json_extract(a.importante, '$.breve') = 1 AND json_extract(a.importante, '$.repaso') IS NULL LIMIT ?").bind(cuantas).all()).results, c = { completas: 0, igual: 0 };
  await Promise.all(r.map(async (f) => {
    const h = new URL(f.url).hostname, html = LEER_NO.test(h) ? "" : await bajar(f.url, 9000, 1_200_000), texto = html ? textoDe(html) : "";
    const n = texto.length >= 600 ? await loImportante(env, f, texto).catch(() => null) : null;
    if (!n?.puntos?.length) { c.igual++; return db.prepare("UPDATE articulos SET importante = json_set(importante, '$.repaso', 1) WHERE id = ?").bind(f.id).run(); }
    const { titulo, ficha, ...g } = n, t = Date.now(), ligas = JSON.parse(f.importante)?.ligas; c.completas++;
    return db.prepare("UPDATE articulos SET importante = ?, resumen = COALESCE(NULLIF(?, ''), resumen), lista = CASE WHEN lista < 0 THEN -? ELSE ? END WHERE id = ?").bind(JSON.stringify({ ...g, breve: false, repaso: 1, ...(ligas ? { ligas } : {}) }), ficha || "", t, t, f.id).run();
  }));
  return r.length ? c : null;
}

export async function importanteDe(env, id) {
  const db = env.DB;
  const f = await db.prepare("SELECT id, url, titulo, titulo_orig, desc_orig, fuente, dominio, imagen, importante FROM articulos WHERE id = ?").bind(id).first();
  if (!f) return null;
  const conLigas = async (o) => (o.ligas ? o : { ...o, ligas: await import("./marcas.js").then((M) => M.ligasCortas(db, id)) });   // «Ir a <marca>» de cuando solo tenía título y resumen
  if (f.importante) { try { return await conLigas(JSON.parse(f.importante)); } catch {} }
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
  return conLigas(exacta ? { ...guardar, titulo, ficha } : guardar);
}

export class Buscador extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.st = null; }

  async leer() { if (!this.st) this.st = (await this.ctx.storage.get("st")) || null; return this.st; }

  vista(st) {
    const ahora = Date.now();
    if (!st) return { activa: false, restante: 0, total: 0, fase: "", fuentes: 0, revisadas: 0, paraTi: 0, inicio: 0 };
    const activa = !!st.activa && ahora < st.fin + 90_000;
    return { activa, restante: activa ? Math.max(0, Math.ceil((st.fin - ahora) / 1000)) : 0, total: st.total, fase: activa ? st.fase : "", fuentes: st.fuentes, revisadas: st.revisadas, paraTi: st.paraTi, inicio: st.inicio,
      etapa: activa ? etapaDe(st, ahora) : ETAPAS.length, pasos: st.et || null, donde: st.donde || null, ya: st.ya || 0, ahorro: st.ahorro || 0,
      edicion: !!st.edicion, candidatas: st.candidatas || 0 };
  }

  // Mientras la persona tiene la app abierta, la página pregunta cada pocos segundos: así se sabe si sigue ahí
  async estado(mira = false) { if (mira) this.mira = Date.now(); return this.vista(await this.leer()); }

  // El editor lleva la cuenta de lo que gasta esta búsqueda
  conGasto(st) {
    st.gasto ||= { llamadas: 0, entrada: 0, cache: 0, salida: 0, suplente: 0, usd: 0 };
    const e = Object.create(this.env); e.gasto = st.gasto; return e;
  }

  // RLR · arranca una búsqueda (o entrega la que ya va corriendo)
  async iniciar({ quien, gustos, perfil, segundos = 300, forzar = false, alargar = false, medios = [], aprendido = null, avisar = false, lugar = null, seguidas = [], edicion = false }) {
    const previa = await this.leer(), ahora = Date.now();
    const vuelta = ((await this.ctx.storage.get("vuelta")) || 0) + 1;
    const esPortada = quien === PORTADA;
    const p = perfil?.temas?.length || perfil?.consultas?.length ? perfil : PERFIL_DE_CASA;
    // Si ya va una, se comparte; solo una corta de la casa (la del reloj) cede su lugar a una recarga completa
    if (previa?.activa && ahora < previa.fin + 90_000 && !forzar && !(alargar && (previa.total || 0) < segundos)) return { ...this.vista(previa), nueva: false };
    const larga = esPortada && (segundos >= 240 || alargar);
    const st = {
      quien, gustos: gustos || GUSTOS_DE_CASA, temas: p.temas || [], intereses: p.intereses || [], activa: true, inicio: ahora, fin: ahora + segundos * 1000, total: segundos, larga,
      cerca: !edicion && !esPortada && previa?.quien === quien && ahora - (previa.inicio || 0) < CERCA, edicion: !!edicion, veloz: !!edicion && segundos <= VELOZ,
      cola: armarCola(p, esPortada, vuelta, larga, medios, aprendido?.consultas || [], lugar, seguidas), usadas: (p.consultas || []).concat(aprendido?.consultas || []).map((c) => c.q), avisar, pend: [], conocidas: [], hechas: [], sembrado: false,
      fuentes: 0, revisadas: 0, calificadas: 0, afinadas: 0, paraTi: 0, ronda: 0, mas: 0, fallos: 0, fase: "mundo", votos: null, id: ahora,
      et: cuentasVacias(), ya: 0, ahorro: 0, saltadas: 0, donde: { pais: lugar?.pais && PAISES[lugar.pais] ? PAISES[lugar.pais][0] : "México", ciudad: (!esPortada && lugar?.ciudad) || "" },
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
    st.activa = false; st.fase = ""; st.cola = []; st.pend = []; st.conocidas = []; if (st.et) st.et.publicar = { paraTi: st.paraTi }; await this.ctx.storage.put("st", st);
    const g = st.gasto || {}, db = this.env.DB;
    await db.prepare("INSERT INTO recargas (quien, inicio, segundos, llamadas, entrada, cache, salida, suplente, fuentes, revisadas, para_ti, usd, ya, ahorro, saltadas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(st.quien, st.inicio, Math.round((Date.now() - st.inicio) / 1000), g.llamadas || 0, g.entrada || 0, g.cache || 0, g.salida || 0, g.suplente || 0, st.fuentes, st.revisadas, st.paraTi, g.usd || 0, st.ya || 0, st.ahorro || 0, st.saltadas || 0).run().catch((e) => console.warn("recargas", e?.message || e));
    // RLR · si la pidió y ya no está viendo la app, le llega un aviso: sus noticias están listas
    if (st.avisar && st.paraTi > 0 && Date.now() - (this.mira || 0) > 25_000) {
      const top = await db.prepare("SELECT a.titulo FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND u.creado >= ? AND u.visto = 0 AND a.titulo IS NOT NULL ORDER BY COALESCE(u.fino, u.puntaje) DESC LIMIT 1").bind(st.quien, st.inicio).first().catch(() => null);
      const n = st.edicion ? Math.min(100, st.paraTi) : st.paraTi;
      const t = st.edicion ? "Tu edición de hoy está lista" : n === 1 ? "Tu noticia nueva está lista" : `Tus ${n} noticias nuevas están listas`;
      await avisarA(this.env, await llavesDe(this.env), st.quien, { t, b: top?.titulo ? "La primera: " + top.titulo : "Ya están en tu feed, en orden.", u: "/?recarga=1", e: "recarga" }, { vigencia: 6 * 3600 }).catch((e) => console.warn("aviso de recarga", e?.message || e));
    }
  }

  // RLR · la recarga dura siempre lo mismo: si un paso termina antes, se espera al siguiente; al final, se publica
  async alarm() {
    const st = await this.leer();
    if (!st || !st.activa) return;
    const id = st.id;
    if (Date.now() >= st.fin - 1500) return this.cerrar(st);
    if (st.veloz) return this.correrVeloz(st);
    let hubo = false;
    if (st.fallos <= 12) { try { hubo = await this.ronda(st); } catch (e) { st.fallos++; st.error = String(e?.message || e).slice(0, 200); } }
    st.ronda++;
    // Si la persona la detuvo o lanzó otra a media ronda, esta ya no escribe nada
    if ((await this.ctx.storage.get("alto")) === id || this.st?.id !== id) return;
    const ahora = Date.now();
    if (ahora >= st.fin - 1500) return this.cerrar(st);
    st.etapa = etapaDe(st, ahora); st.fase = ETAPAS[st.etapa][0];
    await this.ctx.storage.put("st", st);
    const siguiente = st.inicio + (ETAPAS[st.etapa][1]) * (st.fin - st.inicio);
    const espera = hubo ? 400 : Math.max(250, Math.min(3000, siguiente - ahora + 50));
    await this.ctx.storage.setAlarm(Math.min(ahora + espera, st.fin - 1000));
  }

  // RLR · la edición que alguien está esperando: cinco líneas de trabajo al mismo tiempo y un reloj que no perdona.
  // Lo que no alcanzó a llegar se queda fuera; lo que ya se calificó sale en orden
  async correrVeloz(st) {
    const id = st.id, largo = st.fin - st.inicio, en = (x) => st.inicio + x * largo;
    const sigue = () => this.st?.id === id && st.activa;
    const linea = async (desde, hasta, paso) => {
      while (sigue() && Date.now() < en(desde)) await dormir(200);
      while (sigue() && Date.now() < en(hasta) && st.fallos <= 20) {
        let n = 0; try { n = await paso(); } catch (e) { st.fallos++; st.error = String(e?.message || e).slice(0, 200); }
        if (!n) await dormir(300);
      }
    };
    st.et ||= cuentasVacias(); st.conocidas ||= [];
    if (!st.votos) st.votos = await this.votosDe(st.quien);
    if (!st.sembrado) { st.sembrado = true; await this.sembrar(st); }
    const fuentes = () => {
      const k = etapaDe(st); if (k >= DE_FUENTES.length) return 0;
      const listas = st.cola.filter((f) => DE_FUENTES.indexOf(f.e) <= k).sort((a, b) => (b.e === DE_FUENTES[k]) - (a.e === DE_FUENTES[k])).slice(0, POR_RONDA + 2);
      if (!listas.length) return 0;
      const van = new Set(listas); st.cola = st.cola.filter((f) => !van.has(f));
      return this.traer(st, listas);
    };
    const guardadas = () => {
      if (st.porCalificar && !st.porCalificar.length && st.conocidas.length && (st.candidatas || 0) < st.cupo) st.porCalificar = null;   // llegó más de sus fuentes: también cuenta
      return st.porCalificar?.length || st.conocidas.length ? this.calificarConocidas(st) : 0;
    };
    st.cupo = largo <= 75_000 ? CUPO_VELOZ.corta : CUPO_VELOZ.larga;
    const trabajo = Promise.all([
      linea(0, 0.66, fuentes), linea(0.06, 0.66, fuentes),
      linea(0, 0.78, guardadas), linea(0.04, 0.78, guardadas),
      linea(0.05, 0.62, () => (st.pend.length ? this.calificarLote(st) : 0)),
      linea(0.42, 0.88, async () => (await Promise.all(this.afinarVarias(st))).some((x) => x)),
      linea(0.5, 0.85, async () => { const n = await this.redactar(st); st.et.revision.red += n; return n; }),
    ]);
    trabajo.catch(() => {});
    while (sigue() && Date.now() < st.fin - 1500) {
      st.etapa = etapaDe(st); st.fase = ETAPAS[st.etapa][0];
      await this.ctx.storage.put("st", st);
      await dormir(Math.max(100, Math.min(1500, st.fin - 1500 - Date.now())));
    }
    if (sigue()) return this.cerrar(st);
  }

  // RLR · una ronda dentro de su paso: traer lo de este paso (y lo que quedó pendiente de los anteriores) y calificar lo nuevo;
  // después, acomodar su feed con lo mejor, revisar y dejar listo
  async ronda(st) {
    const ahora = Date.now(), k = etapaDe(st, ahora);
    st.etapa = k; st.fase = ETAPAS[k][0];
    st.et ||= cuentasVacias(); st.conocidas ||= [];
    if (!st.votos) st.votos = await this.votosDe(st.quien);
    if (!st.sembrado) { st.sembrado = true; await this.sembrar(st); }
    const tareas = [];
    if (k < DE_FUENTES.length) {
      const toma = [], deja = [];
      for (const f of st.cola) (toma.length < POR_RONDA && DE_FUENTES.indexOf(f.e) <= k ? toma : deja).push(f);
      st.cola = deja;
      if (toma.length) tareas.push(this.traer(st, toma));
      // Al empezar un paso, sus fuentes salen solas: así lo que encuentra se ve desde el primer momento
      const estreno = toma.some((f) => f.e === ETAPAS[k][0]) && !st.et[ETAPAS[k][0]].f;
      if (st.pend.length && !estreno) tareas.push(this.calificarLote(st));
      // Ya se revisó todo lo suyo y queda tiempo en este paso: se abren ángulos nuevos con lo que más le gustó
      const finPaso = st.inicio + ETAPAS[k][1] * (st.fin - st.inicio);
      if (!toma.length && !st.pend.length && k === DE_FUENTES.length - 1 && finPaso - ahora > 25_000 && (st.quien !== PORTADA || st.larga) && st.mas < 6) tareas.push(this.ampliar(st));
    } else if (ETAPAS[k][0] === "ranking") {
      if (!st.rankeado) { st.rankeado = true; tareas.push(this.calificarConocidas(st)); }
      else if (st.edicion && st.porCalificar?.length) tareas.push(this.calificarConocidas(st));
      if (st.pend.length) tareas.push(this.calificarLote(st));
      else if (st.rankeado) tareas.push(...this.afinarVarias(st));
    } else if (ETAPAS[k][0] === "revision") {
      if (st.edicion && st.porCalificar?.length) tareas.push(this.calificarConocidas(st));
      tareas.push(this.redactar(st).then((n) => { st.et.revision.red += n; return n; }), ...this.afinarVarias(st));
    }
    if (!tareas.length) return false;
    return (await Promise.all(tareas)).some((x) => x);
  }

  async ampliar(st) {
    const env = this.conGasto(st);
    st.mas++;
    const top = await env.DB.prepare("SELECT a.titulo FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.quien = ? AND COALESCE(u.fino, u.puntaje) >= 75 ORDER BY (u.clic + u.voto) DESC, COALESCE(u.fino, u.puntaje) DESC, u.creado DESC LIMIT 10").bind(st.quien).all();
    const nuevas = await masConsultas(env, st.gustos, st.usadas, top.results.map((x) => x.titulo)).catch(() => []);
    if (!nuevas.length) { st.mas = 99; return 0; }
    st.usadas.push(...nuevas.map((c) => c.q)); st.cola.push(...nuevas.map((c) => ({ ...busqueda(c.q, c.i), e: "perfil" })));
    return nuevas.length;
  }

  // RLR · traer un puñado de fuentes. La que alguien ya revisó hace unos minutos no se vuelve a bajar: lo suyo se toma del almacén
  async traer(st, fuentes) {
    const db = this.env.DB, ahora = Date.now(), desde = ahora - DIAS * 864e5;
    const recientes = new Set();
    const r0 = await db.prepare(`SELECT u FROM fuentes_vistas WHERE u IN (${marcas(fuentes.length)}) AND t > ?`).bind(...fuentes.map((f) => f.u), ahora - FRESCA).all().catch(() => ({ results: [] }));
    for (const x of r0.results) recientes.add(x.u);
    const bajan = fuentes.filter((f) => !recientes.has(f.u)), guardadas = fuentes.filter((f) => recientes.has(f.u));
    const paginas = await Promise.all(bajan.map((f) => bajar(f.u, st.veloz ? 4000 : 9000)));
    const fichas = [], marcar = [];
    paginas.forEach((x, k) => {
      const l = leerFeed(x, bajan[k]);
      for (const f of l) { f.origen = bajan[k].u; f.e = bajan[k].e; fichas.push(f); }
      if (x) marcar.push([bajan[k].u, l.length]);
    });
    st.fuentes += fuentes.length; (st.hechas ||= []).push(...fuentes.map((f) => f.u));
    for (const f of fuentes) if (st.et[f.e]) st.et[f.e].f++;
    const sirven = fichas.filter((f) => (!f.publicado || f.publicado > desde) && !NO_SIRVEN.test(f.dominio));
    st.revisadas += sirven.length;
    const nuevas = await this.guardar(st, sirven);
    for (const f of sirven) { const c = st.et[f.e]; if (!c) continue; c.n++; if (nuevas.has(f.id)) c.nuevas++; else { c.ya++; st.ya++; } }
    // Lo de las fuentes recién revisadas por alguien más ya está guardado, con su ficha: no se vuelve a traer ni a redactar
    if (guardadas.length) {
      const r = await db.prepare(`SELECT id, origen FROM articulos WHERE origen IN (${marcas(guardadas.length)}) AND publicado > ? ORDER BY publicado DESC LIMIT 400`).bind(...guardadas.map((f) => f.u), desde).all();
      const pasoDe = new Map(guardadas.map((f) => [f.u, f.e]));
      for (const x of r.results) { const c = st.et[pasoDe.get(x.origen)]; if (c) { c.n++; c.ya++; } }
      st.revisadas += r.results.length; st.ya += r.results.length; st.saltadas = (st.saltadas || 0) + guardadas.length;
      await this.apartar(st, r.results.map((x) => x.id));
    }
    if (marcar.length) await db.batch(marcar.map(([u, n]) => db.prepare("INSERT INTO fuentes_vistas (u, t, n) VALUES (?, ?, ?) ON CONFLICT (u) DO UPDATE SET t = excluded.t, n = excluded.n").bind(u, ahora, n))).catch(() => {});
    return true;
  }

  // RLR · de lo que la casa ya tiene, ¿qué le toca calificar a esta persona? Solo sus mejores candidatas pasan por el editor;
  // el resto se queda fuera sin gastar (el filtro mira sus temas, sus intereses en el titular, lo que la casa ya calificó, la calidad y la frescura)
  async calificarConocidas(st) {
    const env = this.conGasto(st), db = env.DB, ahora = Date.now();
    if (st.edicion && st.porCalificar) return this.calificarTanda(st);
    const ids = [...new Set(st.conocidas)]; st.conocidas = [];
    if (!ids.length) return 0;
    const filas = [];
    for (const juego of trozos(trozos(ids, 90), 6)) {
      const rs = await Promise.all(juego.map((g) => db.prepare(`SELECT a.id, a.titulo, a.resumen, a.tema, a.tono, a.calidad, a.publicado, COALESCE(p.fino, p.puntaje) AS casa FROM articulos a
        LEFT JOIN afinidad p ON p.art = a.id AND p.quien = '${PORTADA}' LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ?
        WHERE a.id IN (${marcas(g.length)}) AND a.titulo IS NOT NULL AND a.calidad >= 3 AND u.art IS NULL`).bind(st.quien, ...g).all()));
      for (const r of rs) filas.push(...r.results);
    }
    const temas = new Set(st.temas || []), pesos = pesosDeFavoritas(st.votos);
    const claves = (st.intereses || []).map((i) => plano(i).split(" ").filter((w) => w.length >= 4).map((w) => w.slice(0, 7))).filter((l) => l.length);
    for (const f of filas) {
      const t = " " + plano(f.titulo + " " + (f.resumen || ""));
      const toca = claves.filter((l) => l.some((w) => t.includes(" " + w))).length;
      f.s = (f.casa ?? 50) * 0.4 + (temas.has(f.tema) ? 18 : 0) + Math.min(36, 18 * toca) + 2 * (f.calidad ?? 5) - Math.min(20, (ahora - f.publicado) / 144e5)
        + Math.min(st.cerca ? 40 : 24, 6 * cercania(pesos, f.titulo + " " + (f.resumen || "")))   // qué tan cerca está de sus favoritas
        + (st.edicion ? (f.tono === "buena" ? 10 : f.tono === "mala" ? -40 : 0) : 0);             // la edición es de buenas noticias
    }
    filas.sort((a, b) => b.s - a.s);
    // RLR · la edición: las 1,000 mejores candidatas quedan apartadas y pasan por el editor en tandas
    if (st.edicion) {
      const antes = st.veloz ? st.candidatas || 0 : 0, caben = st.veloz ? Math.max(0, st.cupo - antes) : CUPO_EDICION;
      const van = filas.slice(0, caben), sobran = filas.length - van.length;
      st.porCalificar = (st.porCalificar || []).concat(van.map((f) => f.id)); st.candidatas = antes + van.length;
      st.ahorro = (st.ahorro || 0) + sobran; st.et.ranking.ahorro += sobran;
      return this.calificarTanda(st);
    }
    const van = filas.slice(0, st.cerca ? CUPO_CERCA : CUPO_CONOCIDAS), sobran = filas.length - van.length;
    st.ahorro = (st.ahorro || 0) + sobran; st.et.ranking.ahorro += sobran;
    const grupos = trozos(van, LOTE_CONOCIDAS);
    const resp = await Promise.all(grupos.map((g) => soloAfinidad(env, st.gustos, st.votos, g, st.intereses).catch(() => null)));
    const punto = db.prepare("INSERT INTO afinidad (quien, art, puntaje, interes, creado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (quien, art) DO UPDATE SET puntaje = excluded.puntaje, interes = excluded.interes, fino = NULL");
    const ordenes = [];
    grupos.forEach((g, k) => {
      const r = resp[k]; if (!r) { st.fallos++; return; }
      g.forEach((f, i) => {
        const c = r[i]; if (!c) return;
        ordenes.push(punto.bind(st.quien, f.id, c.afinidad, c.interes, ahora));
        st.calificadas++; st.et.ranking.ev++;
        if (puntajeBase(gustoDe(c.afinidad, null), f.calidad) >= CORTE) st.paraTi++;
      });
    });
    for (const g of trozos(ordenes, 60)) await db.batch(g);
    return van.length;
  }

  // RLR · una tanda de la edición: unas 300 candidatas, en grupos de 30 al mismo tiempo
  async calificarTanda(st) {
    const env = this.conGasto(st), db = env.DB, ahora = Date.now();
    const ids = st.porCalificar.splice(0, st.veloz ? TANDA_VELOZ : TANDA_EDICION);
    if (!ids.length) return 0;
    const filas = [];
    for (const g of trozos(ids, 90)) {
      const r = await db.prepare(`SELECT a.id, a.titulo, a.resumen, a.tema, a.calidad FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.id IN (${marcas(g.length)}) AND a.titulo IS NOT NULL AND u.art IS NULL`).bind(st.quien, ...g).all();
      const porId = new Map(r.results.map((x) => [x.id, x]));
      for (const id of g) if (porId.has(id)) filas.push(porId.get(id));
    }
    const grupos = trozos(filas, LOTE_CONOCIDAS);
    const resp = await Promise.all(grupos.map((g) => soloAfinidad(env, st.gustos, st.votos, g, st.intereses).catch(() => null)));
    const punto = db.prepare("INSERT INTO afinidad (quien, art, puntaje, interes, creado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (quien, art) DO UPDATE SET puntaje = excluded.puntaje, interes = excluded.interes, fino = NULL");
    const ordenes = [];
    grupos.forEach((g, k) => {
      const r = resp[k]; if (!r) { st.fallos++; return; }
      g.forEach((f, i) => {
        const c = r[i]; if (!c) return;
        ordenes.push(punto.bind(st.quien, f.id, c.afinidad, c.interes, ahora));
        st.calificadas++; st.et.ranking.ev++;
        if (puntajeBase(gustoDe(c.afinidad, null), f.calidad) >= CORTE) st.paraTi++;
      });
    });
    for (const g of trozos(ordenes, 60)) await db.batch(g);
    return filas.length;
  }

  // En la edición, la segunda vuelta va de tres en tres grupos (cada uno con otras 30 candidatas)
  afinarVarias(st) { return st.edicion ? [0, 1, 2].map((k) => this.afinar(st, 1, k)) : [this.afinar(st, 1)]; }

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
  async afinar(st, minimo, parte = 0) {
    const env = this.conGasto(st), db = env.DB, ahora = Date.now();
    const r = await db.prepare(`SELECT a.id, a.titulo, a.resumen, a.fuente, a.dominio, a.publicado, a.calidad, u.puntaje FROM afinidad u JOIN articulos a ON a.id = u.art
      WHERE u.quien = ? AND u.fino IS NULL AND u.puntaje >= ? AND u.visto = 0 AND u.voto = 0 AND a.titulo IS NOT NULL AND a.calidad >= 3 AND a.publicado > ?
      ORDER BY u.puntaje DESC, a.publicado DESC LIMIT ${LOTE_FINO} OFFSET ${parte * LOTE_FINO}`).bind(st.quien, CANDIDATA, ahora - DIAS * 864e5).all();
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
    // La edición del día: todo lo reciente del almacén que no es mala noticia entra a la cuenta; el filtro escoge las 1,000
    if (st.edicion) {
      const r = await this.env.DB.prepare("SELECT a.id FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.titulo IS NOT NULL AND a.publicado > ? AND a.calidad >= 3 AND COALESCE(a.tono, '') <> 'mala' AND u.art IS NULL ORDER BY a.publicado DESC LIMIT ?").bind(st.quien, Date.now() - HORAS_EDICION * 36e5, SIEMBRA_EDICION).all();
      st.conocidas.push(...r.results.map((x) => x.id));
      return;
    }
    // Recarga seguida: las fuentes casi no traen nada nuevo, así que entra todo lo reciente del almacén y el filtro escoge lo más cercano a sus favoritas
    if (st.cerca) {
      const r = await this.env.DB.prepare("SELECT a.id FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.titulo IS NOT NULL AND a.publicado > ? AND a.calidad >= 4 AND u.art IS NULL ORDER BY a.publicado DESC LIMIT 900").bind(st.quien, Date.now() - 4 * 864e5).all();
      st.conocidas.push(...r.results.map((x) => x.id));
      return;
    }
    const temas = st.temas?.length ? st.temas : PERFIL_DE_CASA.temas;
    const r = await this.env.DB.prepare(`SELECT a.id FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.titulo IS NOT NULL AND a.publicado > ? AND a.calidad >= 4 AND u.art IS NULL AND a.tema IN (${marcas(temas.length)}) ORDER BY a.publicado DESC LIMIT 400`).bind(st.quien, Date.now() - 3 * 864e5, ...temas).all();
    st.conocidas.push(...r.results.map((x) => x.id));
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
      else if (f.clave.length > 24 && porClave.has(f.clave)) { const id = porClave.get(f.clave); ids.push(id); f.id = id; }
      else { nuevas.push(f); ids.push(f.id); }
    }
    // Solo lo que la casa no tenía se escribe: imagen, título, descripción, liga, fecha y de qué fuente llegó
    const alta = db.prepare("INSERT OR IGNORE INTO articulos (id, url, titulo_orig, desc_orig, imagen, fuente, dominio, idioma, tema_medio, publicado, creado, clave, origen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (const g of trozos(nuevas, 40)) await db.batch(g.map((f) => alta.bind(f.id, f.url, f.titulo, f.desc || "", f.imagen || "", f.fuente || f.dominio, f.dominio, f.idioma || "", f.tema || "", f.publicado || ahora, ahora, f.clave, f.origen || null)));
    await this.apartar(st, ids);
    return new Set(nuevas.map((f) => f.id));
  }

  // RLR · lo que todavía no se califica para esta persona: lo recién llegado (sin ficha) va al editor ya;
  // lo que la casa ya tenía redactado espera al paso de acomodar, donde solo pasan sus mejores candidatas
  async apartar(st, ids) {
    const db = this.env.DB, faltan = [], enCola = new Set([...st.pend, ...st.conocidas]);
    for (const g of trozos([...new Set(ids)], 80)) {
      const r = await db.prepare(`SELECT a.id, (a.titulo IS NOT NULL) AS fichada, a.publicado FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.id IN (${marcas(g.length)}) AND u.art IS NULL`).bind(st.quien, ...g).all();
      for (const x of r.results) if (!enCola.has(x.id)) { enCola.add(x.id); faltan.push(x); }
    }
    faltan.sort((a, b) => (b.publicado || 0) - (a.publicado || 0));
    st.pend = faltan.filter((x) => !x.fichada).map((x) => x.id).concat(st.pend).slice(0, 700);
    st.conocidas = st.conocidas.concat(faltan.filter((x) => x.fichada).map((x) => x.id)).slice(st.edicion ? -SIEMBRA_EDICION - 500 : -900);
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
    const calificadas = ordenes.length;

    // Foto de portada para lo que sí va a salir en el feed
    const sinFoto = buenas.filter((f) => !f.foto_intento && (!f.imagen || FOTO_CHICA.test(f.imagen))).slice(0, 8);
    if (sinFoto.length && st.fin - Date.now() > 9000) {
      const pon = db.prepare("UPDATE articulos SET imagen = COALESCE(NULLIF(?, ''), imagen), desc_orig = COALESCE(NULLIF(desc_orig, ''), ?), foto_intento = 1 WHERE id = ?");
      const hechas = await Promise.all(sinFoto.map(async (f) => {
        const html = await bajar(f.url, 6500, 450_000), foto = html ? fotoDe(html, f.url) : "";
        if (foto && st.et) st.et.revision.fotos++;
        return pon.bind(foto, html ? descripcionDe(html) : "", f.id);
      }));
      await db.batch(hechas);
    }
    return calificadas;
  }
}
