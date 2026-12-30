// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Cruces: el motor que los mantiene solos.
// 1) Al nacer: un inversionista, una universidad o un paper nuevo se busca en todo el almacén de noticias, y se vuelve a revisar
//    cuando le toca. 2) Una noticia nueva se compara con lo que ya hay. 3) Cada página nueva se apunta y se avisa a los buscadores.
// 4) Cada noche se revisan todos los puentes: las ligas rotas se quitan solas y lo que se atoró queda apuntado.
// Los unicornios tienen su propio motor (unicornios_notas.js), porque cada nota la lee el editor.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON, editorSinSaldo } from "./ia.js";
import { LUGARES, LUGAR, lugarSlug, TEMAS_PAPERS } from "./papers.js";
import { mapaPaises, paisDe } from "./paises.js";
import { buscarNotasDeFondo, contar } from "./fondos.js";
import { esPersona } from "./reporteros.js";
import { SECTORES_UNI } from "./unicornios.js";
import { ENTIDADES, PUENTES } from "./cruces_mapa.js";
import { X, deP, deS } from "./cruces.js";
import { visibleHasta, LISTOS } from "./sitios.js";

const _RLR = "Ricardo López Reyero", DIA = 864e5, NUNCA = 9e15;
const filas = (q) => q.all().then((x) => x.results);
const trozos = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, k) => xs.slice(k * n, k * n + n));
const seguro = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const COLS = "a.id, a.titulo, a.resumen, a.titulo_orig, a.desc_orig, a.dominio, COALESCE(a.escrito, a.publicado) AS t";
const guarda = (db, k, v, nota = null) => db.prepare("INSERT INTO cruces_estado (k, v, nota, t) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, nota = excluded.nota, t = excluded.t").bind(k, v, nota, Date.now());

// ── Universidades y centros en las noticias ──
// El nombre completo basta. Las siglas o el nombre corto de una de México solo cuentan si la nota es de un medio de México o habla de
// México: «UAM» también es la Autónoma de Madrid. Una revista de la universidad no es la universidad
const NO_ES = /Harvard Business (Review|Publishing)|Stanford (Encyclopedia|Social Innovation Review)|Universidad Nacional Aut[oó]noma de M[eé]xico y? ?de Moquegua/gi;
const AMBIGUOS = new Set(["Sun Yat-sen", "Ibero", "Antonio Narro"]);   // también es una persona, un apellido o un pedazo de otro nombre
const REGLAS = LUGARES.map((l) => {
  const mx = l[4] === "mx", corto = l[1], largos = [...new Set([l[5], ...(/ /.test(l[1]) && !AMBIGUOS.has(l[1]) ? [l[1]] : []), ...(l[0] ? [l[2]] : [])])].filter(Boolean), sigla = AMBIGUOS.has(corto) || largos.includes(corto) ? "" : corto;
  const re = (xs) => xs.length ? new RegExp(`(?<![\\p{L}\\p{N}])(${xs.map(seguro).join("|")})(?![\\p{L}\\p{N}])`, "u") : null;
  return { id: lugarSlug(l[1]), mx, largo: re(mx ? largos : [...largos, ...(sigla ? [sigla] : [])]), sigla: mx && sigla ? re([sigla]) : null, busca: [...new Set([...largos, sigla].filter(Boolean))] };
});
export function lugaresEn(a, mapa) {
  const t = [a.titulo, a.resumen, a.titulo_orig, a.desc_orig].filter(Boolean).join(" . ").replace(NO_ES, " "), deMx = () => paisDe(mapa, a.dominio) === "MX" || /M[eé]xic/.test(t);
  return REGLAS.filter((r) => r.largo?.test(t) || (r.sigla?.test(t) && deMx())).map((r) => r.id);
}
const ligaLugares = (db, pares) => pares.length ? Promise.all(trozos(pares, 90).map((g) => db.batch(g.map(([l, a]) => db.prepare("INSERT OR IGNORE INTO lugar_noticias (lugar, art, t) VALUES (?, ?, ?)").bind(l, a.id, a.t))))) : null;
async function buscarLugar(env, id) {
  const db = env.DB, r = REGLAS.find((x) => x.id === id); if (!r) return;
  const mapa = await mapaPaises(env), q = r.busca.map((n) => `"${(n.match(/[\p{L}\p{N}]+/gu) || []).join(" ")}"`).join(" OR ");
  const as = await filas(db.prepare(`SELECT ${COLS} FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL LIMIT 8000`).bind(`{titulo resumen} : (${q})`));
  await ligaLugares(db, as.filter((a) => lugaresEn(a, mapa).includes(id)).map((a) => [id, a]));
}
async function lugaresAlDia(env) {
  const db = env.DB, m = await db.prepare("SELECT v FROM fondos_marca WHERE k = 'lugares'").first(); if (!m) return 0;
  const hasta = (await db.prepare("SELECT MAX(rowid) AS n FROM (SELECT rowid FROM articulos WHERE rowid > ? AND creado < ? ORDER BY rowid LIMIT 1500)").bind(m.v, Date.now() - 30 * 60_000).first())?.n || 0; if (hasta <= m.v) return 0;
  const mapa = await mapaPaises(env), as = await filas(db.prepare(`SELECT ${COLS} FROM articulos a WHERE a.rowid > ? AND a.rowid <= ? AND a.titulo IS NOT NULL`).bind(m.v, hasta)), van = as.flatMap((a) => lugaresEn(a, mapa).map((l) => [l, a]));
  await ligaLugares(db, van); await db.prepare("UPDATE fondos_marca SET v = ? WHERE k = 'lugares'").bind(hasta).run(); return van.length;
}

// ── Un paper y las noticias que cuentan ese mismo estudio ──
// Se buscan las notas que más palabras raras comparten con él y el editor dice cuáles hablan de ESE estudio, no solo del mismo tema
const JUEZ = `Te paso un ESTUDIO científico y varias NOTAS numeradas de prensa. Di cuáles cuentan ESE MISMO estudio: el mismo hallazgo, hecho por el mismo equipo. Contesta SOLO JSON: {"si":[números]}.
No entra una nota que trate del mismo tema pero cuente otro estudio, otro material, otra población, otra cifra u otro equipo. Tampoco una nota general que no cuente un hallazgo, ni una de otro paso de la misma línea de trabajo. Fíjate en los detalles: qué se midió, en quién, con qué y qué salió. Si dudas, no entra. Si ninguna entra: {"si":[]}.`;
const COMUNES = new Set("para como sobre entre desde hasta tras contra ante segun esta este estos estas pero porque cuando donde tambien mas menos nuevo nueva nuevos nuevas estudio estudios analisis revision datos resultados mediante modelo modelos sistema sistemas efecto efectos riesgo uso caso casos tiene pueden puede ayuda ayudan mejora mejoran forma mayor menor partir estan".split(" "));
const limpia = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
async function buscarPaper(env, id) {
  const db = env.DB, p = await db.prepare(`SELECT id, titulo, titulo_orig, claves, revista, fecha, json_extract(datos, '$.frase') AS frase FROM papers p WHERE id = ? AND p.${LISTOS}`).bind(id).first(); if (!p?.titulo) return;
  const claves = (() => { try { return JSON.parse(p.claves || "[]").join(" "); } catch { return ""; } })();
  const ws = [...new Set(limpia(`${p.titulo} ${claves} ${p.frase || ""}`).match(/[a-z0-9]{4,}/g) || [])].filter((w) => !COMUNES.has(w)).slice(0, 26); if (ws.length < 4) return;
  const t = Date.parse(p.fecha || "") || Date.now();
  const as = await filas(db.prepare(`SELECT a.id, a.titulo, a.resumen, a.dominio, COALESCE(a.escrito, a.publicado) AS t FROM (SELECT rowid AS r FROM articulos_fts WHERE articulos_fts MATCH ? ORDER BY bm25(articulos_fts, 3, 1, 0) LIMIT 50) f JOIN articulos a ON a.rowid = f.r WHERE a.titulo IS NOT NULL AND a.publicado BETWEEN ? AND ? LIMIT 14`).bind(`{titulo resumen} : (${ws.map((w) => `"${w}"`).join(" OR ")})`, t - 60 * DIA, t + 120 * DIA));
  // Con menos de tres palabras en común no vale la pena preguntar
  const mias = new Set(ws), van = as.filter((a) => new Set((limpia(`${a.titulo} ${a.resumen || ""}`).match(/[a-z0-9]{4,}/g) || []).filter((w) => mias.has(w))).size >= 3); if (!van.length) return;
  const r = await pedirJSON(env, JUEZ, `ESTUDIO: ${p.titulo}\nTítulo original: ${p.titulo_orig}\n${p.revista || ""}, ${p.fecha || ""}\nHallazgo: ${String(p.frase || "").replace(/\*\*/g, "")}\n\n${van.map((a, i) => `#${i + 1} ${a.titulo}${a.resumen ? ` — ${String(a.resumen).slice(0, 320)}` : ""}`).join("\n")}`, { tokens: 200, ms: 60000, temp: 0 });
  if (!Array.isArray(r?.si)) throw new Error("no contestó");
  const si = [...new Set(r.si.map(Number))].map((i) => van[i - 1]).filter(Boolean);
  if (si.length) await db.batch(si.map((a) => db.prepare("INSERT OR IGNORE INTO paper_noticias (paper, art, t) VALUES (?, ?, ?)").bind(id, a.id, a.t)));
}

// ── El turno: quién falta de buscar y a quién le toca otra vez ──
// Un paper se repasa a los 2, 9 y 30 días (la prensa tarda en contarlo); un inversionista o una universidad, cada mes, por si cambió su nombre
const TURNOS = {
  fondo: { lote: 20, porVuelta: 200, nuevos: "SELECT id FROM fondos WHERE (unicornios > 0 OR rondas > 0 OR propios > 0)", busca: buscarNotasDeFondo, sigue: () => Date.now() + 30 * DIA + Math.random() * 5 * DIA },
  lugar: { lote: 1, porVuelta: 10, nuevos: `SELECT value AS id FROM json_each('${JSON.stringify(REGLAS.map((r) => r.id))}') WHERE 1`, busca: buscarLugar, sigue: () => Date.now() + 30 * DIA + Math.random() * 5 * DIA },
  paper: { lote: 1, porVuelta: 18, nuevos: () => `SELECT id FROM papers p WHERE p.${LISTOS} AND p.dia <= '${visibleHasta()}' AND p.fecha >= '2026-10-01'`, busca: buscarPaper, sigue: (creado) => { const d = (Date.now() - creado) / DIA; return d < 1.5 ? creado + 2 * DIA : d < 8 ? creado + 9 * DIA : d < 29 ? creado + 30 * DIA : NUNCA; } },
};
const id0 = (sql) => sql.startsWith("SELECT value") ? "value" : "id";
async function repartir(env, k) {
  if (k === "paper" && await editorSinSaldo(env)) return 0;   // sin saldo no contesta: repartir los mismos cada minuto solo satura la base
  const db = env.DB, T = TURNOS[k], sql = typeof T.nuevos === "function" ? T.nuevos() : T.nuevos, ahora = Date.now();
  const r = await filas(db.prepare(`SELECT * FROM (${sql} AND ${id0(sql)} NOT IN (SELECT id FROM cruces_turno WHERE e = ?1) LIMIT ?2) UNION ALL SELECT * FROM (SELECT id FROM cruces_turno WHERE e = ?1 AND sigue <= ?3 ORDER BY sigue LIMIT ?2) LIMIT ?2`).bind(k, T.porVuelta, ahora)); if (!r.length) return 0;
  const ids = r.map((x) => x.id);   // se aparta media hora: si el trabajo se cae, le vuelve a tocar
  await db.prepare("INSERT INTO cruces_turno (e, id, hecho, sigue) SELECT ?1, value, NULL, ?3 FROM json_each(?2) WHERE 1 ON CONFLICT (e, id) DO UPDATE SET sigue = excluded.sigue").bind(k, JSON.stringify(ids), ahora + 30 * 60_000).run();
  // Repartidos en el minuto: buscar muchos a la vez satura la base y la siente todo el sitio
  const gs = trozos(ids, T.lote), ms = gs.map((g, i) => ({ body: { k: "cruce", e: k, ids: g }, delaySeconds: Math.floor(i * 54 / gs.length) })); for (const g of trozos(ms, 100)) await env.FABRICA.sendBatch(g);
  return ids.length;
}
// Un trabajo de la fábrica
export async function trabajoCruce(env, e, ids) {
  const T = TURNOS[e]; if (!T) return true;
  if (e === "paper" && await editorSinSaldo(env)) return true;   // le vuelve a tocar solo, en su turno
  for (const id of ids || []) {
    const creado = e === "paper" ? (await env.DB.prepare("SELECT COALESCE(listo, creado) AS t FROM papers WHERE id = ?").bind(id).first())?.t || Date.now() : 0;
    await T.busca(env, id); await env.DB.prepare("UPDATE cruces_turno SET hecho = ?, sigue = ? WHERE e = ? AND id = ?").bind(Date.now(), Math.round(T.sigue(creado)), e, id).run();
  }
  return true;
}

// ── Cada página que ya merece existir queda apuntada; la que aparece se avisa a los buscadores (buscadores.js) ──
export async function apuntarPaginas(env) {
  const db = env.DB, ahora = Date.now(); let nuevas = 0;
  for (const [k, e] of Object.entries(ENTIDADES)) {
    if (!e.paginas) continue;
    try {
      const q = typeof e.paginas === "function" ? await e.paginas(env) : e.paginas, esSql = typeof q === "string" ? q : "";
      const us = !esSql ? q : e.soloPersonas ? (await filas(db.prepare(esSql))).filter((x) => esPersona(x.nombre)).map((x) => x.u) : null;
      const r = us ? await Promise.all(trozos([...new Set(us)], 1500).map((g) => db.prepare("INSERT OR IGNORE INTO cruces_paginas (u, e, creada) SELECT value, ?, ? FROM json_each(?)").bind(k, ahora, JSON.stringify(g)).run()))
        : [await db.prepare(`INSERT OR IGNORE INTO cruces_paginas (u, e, creada) SELECT u, ?, ? FROM (${esSql}) WHERE 1`).bind(k, ahora).run()];
      nuevas += r.reduce((n, x) => n + (x.meta?.changes || 0), 0);
    } catch (x) { console.warn("cruces: páginas de", k, x?.message); }
  }
  return nuevas;
}

// ── La revisión de cada noche ──
async function contarTodo(env) {
  const db = env.DB, sts = [];
  const cuenta = async (q) => { if (typeof q === "function") q = await q(); return typeof q === "number" ? q : (await db.prepare(q).first())?.n || 0; };
  for (const [k, e] of Object.entries(ENTIDADES)) sts.push(guarda(db, "entidad:" + k, await cuenta(e.n).catch(() => 0)));
  for (const p of PUENTES) if (p.cuenta || p.tabla) sts.push(guarda(db, "puente:" + p.k, await cuenta(p.cuenta || `SELECT COUNT(*) AS n FROM ${p.tabla}`).catch(() => 0)));
  await db.batch(sts);
}
export async function revisarCruces(env) {
  const db = env.DB, mal = [], hecho = [], ahora = Date.now(); let ligas = 0;
  // Ligas que apuntan a algo que ya no existe: se quitan. Si de golpe son muchas, algo anda mal: no se toca nada y queda apuntado
  for (const p of PUENTES) for (const [col, a] of Object.entries(p.cabos || {})) {
    const [t, c] = a.split("."), sin = `${p.tabla} WHERE NOT EXISTS (SELECT 1 FROM ${t} z WHERE z.${c} = ${p.tabla}.${col})`;
    try {
      const [tot, n] = [(await db.prepare(`SELECT COUNT(*) AS n FROM ${p.tabla}`).first()).n, (await db.prepare(`SELECT COUNT(*) AS n FROM ${sin}`).first()).n]; ligas += tot; if (!n) continue;
      if (n > Math.max(300, tot * 0.03)) mal.push(`${p.k}: ${n} ligas rotas de ${tot} (${col}), no se tocaron`);
      else { await db.prepare(`DELETE FROM ${sin}`).run(); hecho.push(`${p.k}: ${n} ligas rotas quitadas`); }
    } catch (x) { mal.push(`${p.k}: no se pudo revisar (${x?.message})`); }
  }
  await contar(db).catch((x) => mal.push("cuentas de inversionistas: " + x?.message));   // sus cifras, desde cero
  const uno = async (sql, ...v) => (await db.prepare(sql).bind(...v).first())?.n || 0, aviso = (n, t) => n && mal.push(`${t}: ${n}`);
  for (const m of await filas(db.prepare("SELECT k, v FROM fondos_marca"))) aviso(await uno("SELECT COUNT(*) AS n FROM articulos WHERE rowid > ? AND creado < ?", m.v, ahora - 6 * 36e5), `noticias sin comparar hace más de 6 horas (${m.k})`);
  aviso(await uno("SELECT COUNT(*) AS n FROM cruces_turno WHERE sigue < ?", ahora - DIA), "búsquedas atrasadas más de un día");
  aviso(await uno("SELECT COUNT(*) AS n FROM cruces_paginas WHERE avisada IS NULL AND creada < ?", ahora - 5 * DIA), "páginas sin avisar a los buscadores hace más de 5 días");
  aviso(await uno("SELECT COUNT(*) AS n FROM unicornios WHERE estado = 'listo' AND (notas_rev IS NULL OR notas_rev < 0) AND listo < ?", ahora - DIA), "unicornios sin buscar en las noticias");
  // Dos inversionistas con el mismo sitio pueden ser el mismo con dos nombres, o dos brazos de la misma firma: se apuntan, no se juntan solos (se juntan en fondos_alias.js)
  const pares = await filas(db.prepare("SELECT GROUP_CONCAT(nombre, ' = ') AS x FROM fondos WHERE sitio <> '' AND (unicornios > 0 OR rondas > 0) GROUP BY LOWER(RTRIM(REPLACE(REPLACE(REPLACE(sitio, 'https://', ''), 'http://', ''), 'www.', ''), '/')) HAVING COUNT(*) > 1 LIMIT 40")); if (pares.length) hecho.push("inversionistas que podrían ser el mismo: " + pares.map((x) => x.x).join(" · "));
  // Las equivalencias escritas a mano: que no quede suelto un sector o un tema de papers nuevo
  const ps = new Set(Object.values(X).flatMap(deP)), ss = new Set(Object.values(X).flatMap(deS));
  const sueltos = [...SECTORES_UNI.filter((s) => s !== "Otro" && !ss.has(s)), ...Object.keys(TEMAS_PAPERS).filter((t) => !ps.has(t))]; if (sueltos.length) hecho.push("sin tema de noticias que les toque: " + sueltos.join(", "));
  await contarTodo(env);
  await db.batch([guarda(db, "revision", mal.length, JSON.stringify({ mal, hecho })), guarda(db, "ligas", ligas)]);
  (mal.length ? console.error : console.log)("cruces: revisión", JSON.stringify({ ligas, mal, hecho })); return { ligas, mal, hecho };
}

// El reloj: cada minuto lo que nació o le toca; cada cinco, las noticias nuevas; cada hora, las páginas; cada noche, la revisión
export async function crucesAlDia(env, d) {
  const m = d.getUTCMinutes(), x = {};
  for (const k of Object.keys(TURNOS)) { const n = await repartir(env, k).catch((e) => { console.warn("cruces: turno", k, e?.message); return 0; }); if (n) x[k] = n; }
  if (m % 5 === 4) { const n = await lugaresAlDia(env).catch((e) => { console.warn("cruces: lugares", e?.message); return 0; }); if (n) x.lugares = n; }
  if (m === 13) { const n = await apuntarPaginas(env); if (n) x.paginas = n; }
  // De madrugada; y si una noche no se pudo, en la siguiente hora
  if (m === 43) { const u = await env.DB.prepare("SELECT t FROM cruces_estado WHERE k = 'revision'").first(); if (!u || Date.now() - u.t > 25 * 36e5 || (d.getUTCHours() === 9 && Date.now() - u.t > 12 * 36e5)) await revisarCruces(env); }
  return Object.keys(x).length ? x : null;
}
