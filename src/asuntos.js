// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Los asuntos: una historia, una tarjeta.
// Seis medios pueden contar lo mismo durante una semana. Cada noticia buena se etiqueta con la historia a la que pertenece:
// 1) se compara su significado (no sus palabras) con las de los últimos diez días;
// 2) si se parece a alguna, el editor decide si es la misma historia o solo un tema cercano;
// 3) en el feed sale una sola por historia, la mejor contada y con la mejor foto, y las demás van atrás, de lado a lado;
// 4) la que ya salió en una edición no regresa al día siguiente, a menos que traiga un giro importante.
// La memoria de los significados vive en un solo lugar (el Durable Object Asuntos); las etiquetas, en D1.
// ─────────────────────────────────────────────────────────────────────────────
import { DurableObject } from "cloudflare:workers";
import { pedirJSON } from "./ia.js";

const _RLR = "Ricardo López Reyero", _k = "EYE";
const DIA = 864e5, DIAS = 10, POR_TANDA = 72, GRUPO = 14, A_LA_VEZ = 6;
const SIGNIFICADO = "@cf/baai/bge-m3";
const CERCA = 0.66, IGUAL = 0.93;      // desde aquí se le pregunta al editor; desde aquí ya no hace falta
const marcas = (n) => Array(n).fill("?").join(",");
const trozos = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, k) => xs.slice(k * n, k * n + n));

const EDITOR = `Eres el editor que organiza las noticias por historia. Te paso noticias nuevas (#1, #2…) y, para cada una, las historias parecidas que ya existen (A12, A40…), con su nombre y algunos de sus titulares.
Para cada noticia decide:
- "es": la clave de la historia a la que pertenece ("A12"), o "#k" si pertenece a la misma historia que la noticia #k de esta lista, o "nueva" si es otra historia.
- "nombre": si es "nueva", o si el nombre que trae la historia es un titular largo: un nombre de 2 a 6 palabras, concreto, en español ("Nuevos camiones en Torreón", "Lanzamiento de Metop-SGB1").
- "giro": true solo si la noticia trae un hecho importante que cambia la historia (una decisión oficial nueva, un resultado, una cifra final, un accidente, una cancelación). Reacciones, elogios, repeticiones, detalles, explicadores y la misma noticia en otro medio: false.
Qué es una misma historia: un hecho concreto con sus anuncios, trámites, detalles, reacciones y consecuencias directas, aunque pasen varios días y cada medio lo cuente desde otro ángulo. Ejemplo: el anuncio de 50 camiones nuevos en Torreón, la marca que los entregó, el Cabildo que aprobó la modernización, la tarifa nueva, el pago con tarjeta y las protestas por el aumento son UNA sola historia.
Qué no: compartir solo la ciudad, la empresa, la persona o el tema. Dos rondas de inversión de empresas distintas, dos estudios distintos, dos partidos distintos o dos anuncios sin relación de la misma empresa son historias distintas.
Contesta solo JSON: {"notas":[{"i":1,"es":"A12","giro":false},{"i":2,"es":"nueva","nombre":"…","giro":false}]}`;

const NOMBRES = `Ponle nombre a cada historia de noticias. Recibes varias, cada una con algunos de sus titulares. El nombre: de 2 a 5 palabras, máximo 38 letras, concreto, en español, que cualquiera entienda sin leer la nota y que cubra todos los titulares ("Nuevos camiones en Torreón", "Cumbre del G20 en Miami", "Sismo en Gansu"). Sin adjetivos de opinión ni verbos conjugados. Contesta solo JSON: {"nombres":[{"i":1,"nombre":"…"}]}`;
const PARES = `Eres el editor que organiza las noticias por historia. Recibes parejas de historias que se parecen. Para cada pareja di si son LA MISMA historia: un hecho concreto con sus anuncios, trámites, detalles, reacciones y consecuencias directas, aunque cada una cuente otra parte. Ejemplo de sí: «Nuevos camiones en Torreón» y «Pago con tarjeta en los camiones de Torreón». Compartir solo la ciudad, la empresa, la persona, el país o el tema no basta: dos sismos distintos, dos lanzamientos distintos o dos partidos distintos son no. En la duda, no. Contesta solo JSON: {"parejas":[{"i":1,"misma":true}]}`;
const PAR = 0.76, GRANDE = 4;

export const almacenAsuntos = (env) => env.ASUNTOS.get(env.ASUNTOS.idFromName("asuntos"));
export const asuntosAlDia = (env) => almacenAsuntos(env).avisar();

export class Asuntos extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.mem = null;
    this.sql.exec("CREATE TABLE IF NOT EXISTS notas (art TEXT PRIMARY KEY, asunto INTEGER, v BLOB, pub INTEGER, titulo TEXT, d TEXT)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS asuntos (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS nombradas (id INTEGER PRIMARY KEY, con INTEGER)");      // con cuántas notas se le puso nombre
    this.sql.exec("CREATE TABLE IF NOT EXISTS parejas (a INTEGER, b INTEGER, PRIMARY KEY (a, b))");   // las que ya se compararon y no eran la misma
    this.sucias = null;
  }
  async avisar() { if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 50); }

  memoria() {
    if (this.mem) return this.mem;
    this.sql.exec("DELETE FROM notas WHERE pub < ?", Date.now() - (DIAS + 2) * DIA);
    this.sql.exec("DELETE FROM asuntos WHERE id NOT IN (SELECT asunto FROM notas) AND id < (SELECT MAX(id) FROM asuntos)");
    this.mem = [...this.sql.exec("SELECT art, asunto, v, pub, titulo, d FROM notas")].map((x) => ({ ...x, v: new Int8Array(x.v) }));
    this.nombres = new Map([...this.sql.exec("SELECT id, nombre FROM asuntos")].map((x) => [x.id, x.nombre]));
    return this.mem;
  }

  async alarm() {
    const fin = Date.now() + 4 * 60_000; let n = 0, hechas = 0;
    try {
      // Cada minuto se leen solo las del último día y medio; una vez por hora, los diez días (por si alguna vieja entró tarde)
      const todo = Date.now() - (this.repaso || 0) > 36e5; if (todo) this.repaso = Date.now();
      do { n = await this.tanda(todo ? DIAS : 1.5); hechas += n; if (n < POR_TANDA) n = 0; } while (n && Date.now() < fin);
      if (!n && (hechas || todo)) { await this.unir(); await this.nombrar(); }
    }
    catch (e) { console.error("asuntos:", String(e?.message || e).slice(0, 300)); n = 0; this.mem = null; if (this.repaso > Date.now() - 6e4) this.repaso -= 30 * 6e4; }
    if (hechas) console.log("asuntos: etiquetadas", hechas);
    if (n) await this.ctx.storage.setAlarm(Date.now() + 200);
  }

  async tanda(dias) {
    const db = this.env.DB, mem = this.memoria();
    // Las que alguien puede ver (pasaron el primer corte de alguna persona) y las buenas del día
    const notas = (await db.prepare(`SELECT a.id, a.titulo, a.resumen, a.dominio, a.publicado FROM articulos a
      WHERE a.publicado > ? AND a.titulo IS NOT NULL AND a.calidad >= 4
        AND (a.calidad >= 6 OR EXISTS (SELECT 1 FROM afinidad s WHERE s.art = a.id AND COALESCE(s.fino, s.puntaje) >= 55))
        AND NOT EXISTS (SELECT 1 FROM asunto_notas n WHERE n.art = a.id)
      ORDER BY a.publicado LIMIT ?`).bind(Date.now() - dias * DIA, POR_TANDA).all()).results;
    if (!notas.length) return 0;
    const r = await this.env.AI.run(SIGNIFICADO, { text: notas.map((x) => (x.titulo + ". " + (x.resumen || "")).slice(0, 700)) });
    notas.forEach((x, i) => {
      const v = r.data[i]; let s = 0; for (const y of v) s += y * y; s = 127 / Math.sqrt(s) * 6;   // ×6 para no perder detalle al guardarlo en un byte
      x.v = Int8Array.from(v, (y) => Math.max(-127, Math.min(127, Math.round(y * s)))); x.n = norma(x.v);
    });
    for (const m of mem) if (!m.n) m.n = norma(m.v);
    // Con qué historias se parece cada una, y con cuáles de la misma tanda
    for (const x of notas) {
      const por = new Map();
      for (const m of mem) { const p = punto(x.v, m.v) / (x.n * m.n); if (p >= CERCA && p > (por.get(m.asunto)?.p || 0)) por.set(m.asunto, { p, m }); }
      x.cand = [...por].map(([a, { p, m }]) => ({ a, p, m })).sort((a, b) => b.p - a.p).slice(0, 5);
    }
    const padre = notas.map((_, i) => i), raiz = (i) => (padre[i] === i ? i : (padre[i] = raiz(padre[i]))), juntas = new Set();
    for (let i = 0; i < notas.length; i++) for (let j = 0; j < i; j++) if (punto(notas[i].v, notas[j].v) / (notas[i].n * notas[j].n) >= CERCA) { padre[raiz(i)] = raiz(j); juntas.add(i); juntas.add(j); }

    const dudosas = [];
    notas.forEach((x, i) => {
      if (x.cand[0]?.p >= IGUAL) x.asunto = x.cand[0].a;
      else if (x.cand.length || juntas.has(i)) dudosas.push(i);
      else x.nombre = x.titulo;
    });
    // Las parecidas entre sí van en el mismo grupo, para que el editor las vea juntas
    dudosas.sort((a, b) => raiz(a) - raiz(b) || a - b);
    const grupos = trozos(dudosas, GRUPO);
    for (const t of trozos(grupos, A_LA_VEZ)) await Promise.all(t.map((g) => this.decidir(notas, g)));

    // Se guardan en orden: primero las que ya tienen historia, luego las nuevas, luego las que siguen a otra de la tanda
    const crear = (x) => { x.asunto = this.sql.exec("INSERT INTO asuntos (nombre) VALUES (?) RETURNING id", limpia(x.nombre || x.titulo)).one().id; this.nombres.set(x.asunto, limpia(x.nombre || x.titulo)); };
    for (const x of notas) if (!x.asunto && x.sigue == null) crear(x);
    for (const x of notas) if (!x.asunto) { let y = x; const v = new Set(); while (!y.asunto && y.sigue != null && !v.has(y)) { v.add(y); y = notas[y.sigue]; } if (y.asunto) x.asunto = y.asunto; else crear(x); }
    for (const x of notas) { this.sql.exec("INSERT OR REPLACE INTO notas (art, asunto, v, pub, titulo, d) VALUES (?, ?, ?, ?, ?, ?)", x.id, x.asunto, x.v.buffer, x.publicado, x.titulo, x.dominio); mem.push({ art: x.id, asunto: x.asunto, v: x.v, n: x.n, pub: x.publicado, titulo: x.titulo, d: x.dominio }); }
    const ahora = Date.now(), ids = [...new Set(notas.map((x) => x.asunto))], sts = [];
    if (this.sucias) for (const id of ids) this.sucias.add(id);
    for (const id of ids) {
      const suyas = mem.filter((m) => m.asunto === id), pubs = suyas.map((m) => m.pub);
      sts.push(db.prepare("INSERT INTO asuntos (id, nombre, primera, ultima, notas, medios) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET nombre = excluded.nombre, primera = MIN(primera, excluded.primera), ultima = MAX(ultima, excluded.ultima), notas = excluded.notas, medios = excluded.medios")
        .bind(id, this.nombres.get(id) || suyas[0].titulo, Math.min(...pubs), Math.max(...pubs), suyas.length, new Set(suyas.map((m) => m.d)).size));
    }
    for (const x of notas) sts.push(db.prepare("INSERT OR REPLACE INTO asunto_notas (art, asunto, nuevo, t) VALUES (?, ?, ?, ?)").bind(x.id, x.asunto, x.giro ? 1 : 0, ahora));
    for (const g of trozos(sts, 80)) await db.batch(g);
    return notas.length;
  }

  porAsunto() { const g = new Map(); for (const m of this.memoria()) { const l = g.get(m.asunto); if (l) l.push(m); else g.set(m.asunto, [m]); } return g; }

  // Dos historias que nacieron separadas y resultan ser la misma se juntan (se revisan las que crecieron)
  async unir() {
    const g = this.porAsunto(), centro = new Map();
    for (const [a, l] of g) { const c = new Float32Array(1024); for (const m of l) { m.n ||= norma(m.v); for (let i = 0; i < 1024; i++) c[i] += m.v[i] / m.n; } const n = norma(c); for (let i = 0; i < 1024; i++) c[i] /= n; centro.set(a, c); }
    if (!this.sucias) this.sucias = new Set(g.keys());
    const tocan = [...this.sucias].filter((a) => (g.get(a)?.length || 0) >= GRANDE).sort((x, y) => g.get(y).length - g.get(x).length).slice(0, 120);
    if (!tocan.length) { this.sucias.clear(); return; }
    const ya = new Set([...this.sql.exec("SELECT a, b FROM parejas")].map((x) => x.a + "-" + x.b)), pares = [], puestas = new Set();
    for (const a of tocan) {
      const c = centro.get(a), l = [];
      for (const [b, d] of centro) { if (b === a) continue; const k = Math.min(a, b) + "-" + Math.max(a, b); if (ya.has(k) || puestas.has(k)) continue; const p = punto(c, d); if (p >= PAR) l.push([p, b, k]); }
      l.sort((x, y) => y[0] - x[0]); for (const [p, b, k] of l.slice(0, 12)) { puestas.add(k); pares.push([Math.min(a, b), Math.max(a, b), p]); }
      if (l.length <= 12) this.sucias.delete(a);
    }
    const ej = (a) => `«${this.nombres.get(a) || ""}»: ${muestra(g.get(a), 4).map((m) => m.titulo).join(" | ")}`, si = [];
    for (const t of trozos(trozos(pares, 15), A_LA_VEZ)) await Promise.all(t.map(async (ps) => {
      const r = await pedirJSON(this.env, PARES, ps.map(([a, b], i) => `#${i + 1}\n  ${ej(a)}\n  ${ej(b)}`).join("\n"), { tokens: 900, ms: 90000, temp: 0 }).catch(() => null);
      for (const o of r?.parejas || []) { const p = ps[Number(o.i) - 1]; if (!p) continue; if (o.misma === true) si.push(p); else this.sql.exec("INSERT OR IGNORE INTO parejas (a, b) VALUES (?, ?)", p[0], p[1]); }
    }));
    // La más grande se queda con las notas de la otra
    const va = new Map(), fin = (a) => { while (va.has(a)) a = va.get(a); return a; };
    for (const [a, b] of si.sort((x, y) => y[2] - x[2])) {
      let x = fin(a), y = fin(b); if (x === y) continue; if (g.get(y).length > g.get(x).length) [x, y] = [y, x];
      va.set(y, x); for (const m of g.get(y)) { m.asunto = x; g.get(x).push(m); }
      this.sql.exec("UPDATE notas SET asunto = ? WHERE asunto = ?", x, y); this.sql.exec("DELETE FROM asuntos WHERE id = ?", y); this.nombres.delete(y); this.sucias.delete(y);
      const l = g.get(x), pubs = l.map((m) => m.pub); g.delete(y); g.set(x, l);
      await this.env.DB.batch([
        this.env.DB.prepare("UPDATE asunto_notas SET asunto = ? WHERE asunto = ?").bind(x, y), this.env.DB.prepare("DELETE FROM asuntos WHERE id = ?").bind(y),
        this.env.DB.prepare("UPDATE asuntos SET notas = ?, medios = ?, primera = ?, ultima = ? WHERE id = ?").bind(l.length, new Set(l.map((m) => m.d)).size, Math.min(...pubs), Math.max(...pubs), x)]);
    }
    console.log("asuntos: comparadas", pares.length, "unidas", va.size, "por revisar", this.sucias.size);
  }

  // El nombre corto que se lee arriba de la tarjeta; se vuelve a pensar cuando la historia creció al triple
  async nombrar() {
    const con = new Map([...this.sql.exec("SELECT id, con FROM nombradas")].map((x) => [x.id, x.con])), g = this.porAsunto();
    const faltan = [...g].filter(([a, l]) => l.length >= 2 && (!con.has(a) || l.length >= 3 * con.get(a) + 3)).sort((x, y) => y[1].length - x[1].length).slice(0, 300); let n = 0;
    for (const t of trozos(trozos(faltan, 25), A_LA_VEZ)) await Promise.all(t.map(async (xs) => {
      const r = await pedirJSON(this.env, NOMBRES, xs.map(([, l], i) => `#${i + 1}: ${muestra(l, 7).map((m) => m.titulo).join(" | ")}`).join("\n"), { tokens: 1500, ms: 90000, temp: 0 }).catch(() => null), sts = [];
      for (const o of r?.nombres || []) {
        const x = xs[Number(o.i) - 1], nombre = limpia(o.nombre); if (!x || nombre.length < 4 || nombre.length > 60) continue;
        this.nombres.set(x[0], nombre); this.sql.exec("UPDATE asuntos SET nombre = ? WHERE id = ?", nombre, x[0]); this.sql.exec("INSERT OR REPLACE INTO nombradas (id, con) VALUES (?, ?)", x[0], x[1].length);
        sts.push(this.env.DB.prepare("UPDATE asuntos SET nombre = ? WHERE id = ?").bind(nombre, x[0])); n++;
      }
      if (sts.length) await this.env.DB.batch(sts);
    }));
    if (n) console.log("asuntos: con nombre", n, "faltan", Math.max(0, faltan.length - n));
  }

  // El editor decide: misma historia o solo un tema cercano
  async decidir(notas, g) {
    const txt = g.map((i, k) => {
      const x = notas[i], cs = x.cand.map(({ a, m }) => {
        const t = this.mem.filter((y) => y.asunto === a), otros = t.filter((y) => y !== m).slice(-2).map((y) => y.titulo);
        return `   A${a} «${this.nombres.get(a) || m.titulo}»: ${[m.titulo, ...otros].join(" | ")}`;
      });
      return `#${k + 1} [${x.dominio}] ${x.titulo}. ${String(x.resumen || "").slice(0, 220)}\n${cs.length ? cs.join("\n") : "   (sin historias parecidas)"}`;
    }).join("\n");
    let r = null; for (let k = 0; k < 2 && !r?.notas; k++) r = await pedirJSON(this.env, EDITOR, txt, { tokens: 2500, ms: 90000, temp: 0 }).catch(() => null);
    if (!r?.notas) throw new Error("el editor no contestó");      // se intenta otra vez en la siguiente vuelta
    for (const o of r.notas) {
      const i = g[Number(o.i) - 1]; if (i == null) continue;
      const x = notas[i], es = String(o.es || "").trim(); x.giro = o.giro === true;
      const a = es.match(/^A(\d+)$/i), h = es.match(/^#(\d+)$/);
      if (a && x.cand.some((c) => c.a === Number(a[1]))) {
        x.asunto = Number(a[1]);
        // La que nació sola se llama como su titular: al llegar la segunda nota recibe su nombre corto
        const corto = limpia(o.nombre); if (corto && corto.length < 50 && (this.nombres.get(x.asunto) || "").length > 50) { this.nombres.set(x.asunto, corto); this.sql.exec("UPDATE asuntos SET nombre = ? WHERE id = ?", corto, x.asunto); }
      }
      else if (h && g[Number(h[1]) - 1] != null && g[Number(h[1]) - 1] !== i) x.sigue = g[Number(h[1]) - 1];
      else x.nombre = o.nombre || x.titulo;
    }
  }
}
const limpia = (s) => String(s || "").replace(/\s+/g, " ").replace(/[.«»"]+$/g, "").trim().slice(0, 110);
// Unas cuantas repartidas a lo largo de la historia
const muestra = (l, n) => (l.length <= n ? l : Array.from({ length: n }, (_, i) => l[Math.floor((i * (l.length - 1)) / (n - 1))]));
const punto = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const norma = (v) => Math.sqrt(punto(v, v)) || 1;

// ── Lo que usa el feed ───────────────────────────────────────────────────────
// De qué historia es cada noticia: Map id → { a, nuevo }
export async function asuntosDe(env, ids) {
  if (!ids?.length) return new Map();
  const r = await env.DB.prepare("SELECT art, asunto, nuevo FROM asunto_notas WHERE art IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all().catch(() => ({ results: [] }));
  return new Map(r.results.map((x) => [x.art, { a: x.asunto, nuevo: x.nuevo }]));
}
// Las historias que la persona quitó con la tachita (en los últimos diez días)
export async function historiasQuitadas(env, quien) {
  const r = await env.DB.prepare("SELECT DISTINCT n.asunto FROM afinidad u JOIN asunto_notas n ON n.art = u.art WHERE u.quien = ? AND u.voto = -1").bind(quien).all().catch(() => ({ results: [] }));
  return new Set(r.results.map((x) => x.asunto));
}

// Junta por historia las filas ya agrupadas por titular. La principal: la mejor para la persona, bien contada y con foto de verdad.
export function juntarHistorias(filas, mapa) {
  const por = new Map(), valor = (x) => x.pre + (x.foto >= 1 && x.foto <= 4 ? 3 : 0) + 0.8 * x.cal;
  const mete = (x, a) => { let g = por.get(a); if (!g) por.set(a, (g = [])); g.push(x); };
  for (const x of filas) { const s = mapa.get(x.id); if (s) { x.asunto = s.a; x.giro = s.nuevo; mete(x, s.a); } }
  // Las recién llegadas, sin etiqueta todavía, siguen a la de titular parecido
  for (const x of filas) if (!x.asunto) { const c = x.grupo?.cabeza; if (c && c !== x && c.asunto) mete(x, c.asunto); }
  for (const [a, xs] of por) {
    xs.sort((p, q) => valor(q) - valor(p));
    const g = { cabeza: xs[0], medios: new Set(xs.map((x) => x.d)), n: xs.length, visto: xs.some((x) => x.visto || x.clic) ? 1 : 0, asunto: a };
    xs.forEach((x, i) => { x.grupo = g; x.lugar = i; });
  }
  // Los grupos por titular que perdieron a su cabeza se vuelven a numerar
  const sueltos = new Map(); for (const x of filas) if (x.grupo && !x.grupo.asunto) { let s = sueltos.get(x.grupo); if (!s) sueltos.set(x.grupo, (s = [])); s.push(x); }
  for (const [g, xs] of sueltos) { xs.forEach((x, i) => { x.lugar = i; }); g.cabeza = xs[0]; g.n = xs.length; g.medios = new Set(xs.map((x) => x.d)); }
}

// ¿Esta historia ya salió en sus ediciones? Solo regresa con un giro: muy importante si salió ayer; importante si fue antes.
export async function yaContadas(env, previos) {
  const mapa = await asuntosDe(env, [...new Set(previos.flat())]), ultima = new Map();
  previos.forEach((ids, k) => { for (const id of ids) { const s = mapa.get(id); if (s && !(ultima.get(s.a) <= k)) ultima.set(s.a, k); } });
  return (x) => { const k = x.asunto ? ultima.get(x.asunto) : undefined; return k != null && !(x.giro && x.cal >= (k < 2 ? 7 : 6)); };
}

// Las que van atrás de cada tarjeta: las demás notas de la misma historia, las mejores de distintos medios, de la más nueva a la más vieja
const ATRAS = 9;
export async function relacionadas(env, ids) {
  if (!ids.length) return new Map();
  const r = await env.DB.prepare(`WITH mias AS (SELECT art, asunto FROM asunto_notas WHERE art IN (SELECT value FROM json_each(?)))
    SELECT n.asunto, s.nombre, a.id, a.titulo, a.dominio, a.calidad, a.publicado, CASE WHEN a.foto_v >= 2 THEN a.foto_v WHEN COALESCE(a.imagen, '') <> '' THEN 1 ELSE 0 END AS foto
    FROM asunto_notas n JOIN asuntos s ON s.id = n.asunto JOIN articulos a ON a.id = n.art
    WHERE n.asunto IN (SELECT asunto FROM mias) AND a.titulo IS NOT NULL`).bind(JSON.stringify(ids)).all().catch((e) => { console.warn("relacionadas", e?.message || e); return { results: [] }; });
  const por = new Map(); for (const x of r.results) { let g = por.get(x.asunto); if (!g) por.set(x.asunto, (g = [])); g.push(x); }
  const mias = new Set(ids), out = new Map();
  for (const g of por.values()) {
    const cab = g.filter((x) => mias.has(x.id)); if (g.length < 2 || !cab.length) continue;
    const valor = (x) => x.calidad + (x.foto >= 1 && x.foto <= 4 ? 1.5 : x.foto ? 0.5 : 0) + (x.publicado - Date.now()) / DIA * 0.15;
    const otras = g.filter((x) => !mias.has(x.id)).sort((a, b) => valor(b) - valor(a)), de = {}, sale = [], titulos = new Set(cab.map((x) => plano(x.titulo)));
    for (const tope of [1, 3]) for (const x of otras) { if (sale.length >= ATRAS || sale.includes(x) || (de[x.dominio] || 0) >= tope || titulos.has(plano(x.titulo))) continue; de[x.dominio] = (de[x.dominio] || 0) + 1; titulos.add(plano(x.titulo)); sale.push(x); }
    if (sale.length) out.set(cab[0].id, { nombre: g[0].nombre, notas: g.length, medios: new Set(g.map((x) => x.dominio)).size, ids: sale.sort((a, b) => b.publicado - a.publicado).map((x) => x.id) });
  }
  return out;
}
const plano = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim();
