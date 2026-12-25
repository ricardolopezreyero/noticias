// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Papers para cada quien.
// Los 10 primeros del día son para todos (los más importantes). Los otros 90 se acomodan por la probabilidad de que
// a esta persona le interesen: lo que ha abierto, guardado y quitado en Papers, y lo que ya sabemos que le gusta en
// Noticias (sus temas, sus intereses y lo que escribió). Sin IA: cuentas sencillas, gratis y al instante.
// También guarda su filtro (las áreas que quiere ver) y sus favoritos.
// ─────────────────────────────────────────────────────────────────────────────
import { AREAS } from "./papers.js";

const ID = /^[a-z0-9-]{3,130}$/;
const PESO = { abrir: 1, leer: 2.5, favorita: 3, quitar: -3 };
// Los temas de Noticias y las áreas de Papers que les corresponden
const DE_TEMA = {
  tecnologia: ["Computación e IA", "Ingeniería y materiales"], ia: ["Computación e IA"], ciencia: ["Física", "Química", "Biología", "Matemáticas"],
  espacio: ["Astronomía y espacio"], salud: ["Medicina y salud", "Biología"], energia: ["Energía", "Ingeniería y materiales"],
  educacion: ["Ciencias sociales"], negocios: ["Ciencias sociales"], mundo: ["Ciencias de la Tierra y clima", "Ciencias sociales"],
};
const VACIAS = new Set("para como con los las del una uno que por sus mas más sobre entre desde este esta estos estas the and for with from of in on to new nuevo nueva noticias".split(" "));
const palabras = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !VACIAS.has(w));
const lista = (s) => { try { const v = JSON.parse(s || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const rasgos = (p) => [
  ...(p.area ? ["a:" + p.area] : []), ...lista(p.etiquetas).map((e) => "e:" + e), ...lista(p.lugares).map((l) => "l:" + l), ...lista(p.claves).map((k) => "k:" + String(k).toLowerCase()),
];
const FACTOR = { a: 1, e: 1.5, l: 0.7, k: 1 };

export async function apiPapers(ruta, metodo, url, cuerpo, quien, env, json) {
  const db = env.DB;
  if (ruta === "papers/yo" && metodo === "GET") {
    const dia = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("dia") || "") ? url.searchParams.get("dia") : "";
    if (!quien.id || !dia) return json({ orden: null, favoritas: [], quitadas: [], filtro: null });
    const [senales, pref, persona, delDia] = await Promise.all([
      db.prepare("SELECT s.id, s.tipo, p.area, p.etiquetas, p.claves, p.lugares FROM papers_senales s JOIN papers p ON p.id = s.id WHERE s.quien = ? ORDER BY s.creado DESC LIMIT 400").bind(quien.id).all().then((x) => x.results).catch(() => []),
      db.prepare("SELECT filtro, cambiado FROM papers_prefs WHERE quien = ?").bind(quien.id).first().catch(() => null),
      db.prepare("SELECT gustos, perfil FROM personas WHERE quien = ?").bind(quien.id).first().catch(() => null),
      db.prepare("SELECT id, orden, puntos, area, etiquetas, claves, lugares, titulo FROM papers WHERE dia = ? AND canal = 'top'").bind(dia).all().then((x) => x.results).catch(() => []),
    ]);
    // Lo aprendido en Papers
    const w = new Map();
    for (const s of senales) for (const r of rasgos(s)) w.set(r, (w.get(r) || 0) + (PESO[s.tipo] || 0) * (FACTOR[r[0]] || 1));
    // Lo que ya sabemos de Noticias
    let perfil = {}; try { perfil = JSON.parse(persona?.perfil || "{}") || {}; } catch {}
    for (const t of perfil.temas || []) for (const a of DE_TEMA[t] || []) w.set("a:" + a, (w.get("a:" + a) || 0) + 1.5);
    const gusta = new Set(palabras([persona?.gustos, ...(perfil.intereses || []), ...(perfil.consultas || []).map((c) => c?.q)].join(" ")));
    const puntaje = (p) => {
      let x = (p.puntos || 0) / 10;
      for (const r of rasgos(p)) x += Math.max(-8, Math.min(8, w.get(r) || 0)) * 0.6;
      if (gusta.size) { let k = 0; for (const t of new Set(palabras(p.titulo + " " + lista(p.claves).join(" ")))) if (gusta.has(t)) k++; x += Math.min(3, k) * 1.5; }
      return x;
    };
    const top = delDia.filter((p) => p.orden <= 10).sort((a, b) => a.orden - b.orden);
    const resto = delDia.filter((p) => p.orden > 10).map((p) => [p, puntaje(p)]).sort((a, b) => b[1] - a[1] || a[0].orden - b[0].orden).map(([p]) => p);
    const mias = senales.filter((s) => s.tipo === "favorita").map((s) => s.id), fuera = senales.filter((s) => s.tipo === "quitar").map((s) => s.id);
    let filtro = null; try { filtro = pref?.filtro ? JSON.parse(pref.filtro) : null; } catch {}
    return json({ orden: [...top, ...resto].map((p) => p.id), favoritas: mias, quitadas: fuera, filtro, cambiado: pref?.cambiado || 0, aprendido: senales.length });
  }
  if (ruta === "papers/senal" && metodo === "POST") {
    const id = String(cuerpo.id || ""), tipo = String(cuerpo.tipo || "");
    if (!quien.id || !ID.test(id) || !PESO[tipo]) return json({ ok: false }, 400);
    if (cuerpo.on === false) await db.prepare("DELETE FROM papers_senales WHERE quien = ? AND id = ? AND tipo = ?").bind(quien.id, id, tipo).run();
    else await db.prepare("INSERT OR REPLACE INTO papers_senales (quien, id, tipo, creado) SELECT ?, id, ?, ? FROM papers WHERE id = ?").bind(quien.id, tipo, Date.now(), id).run();
    return json({ ok: true });
  }
  if (ruta === "papers/filtro" && metodo === "POST") {
    if (!quien.id) return json({ ok: false }, 400);
    const fuera = (Array.isArray(cuerpo.fuera) ? cuerpo.fuera : []).filter((a) => AREAS.includes(a));
    const filtro = { fuera, mexico: !!cuerpo.mexico };
    await db.prepare("INSERT OR REPLACE INTO papers_prefs (quien, filtro, cambiado) VALUES (?, ?, ?)").bind(quien.id, JSON.stringify(filtro), Date.now()).run();
    return json({ ok: true, filtro });
  }
  if (ruta === "papers/favoritas" && metodo === "GET") {
    if (!quien.id) return json({ ids: [] });
    const r = await db.prepare("SELECT id FROM papers_senales WHERE quien = ? AND tipo = 'favorita' ORDER BY creado DESC LIMIT 200").bind(quien.id).all().then((x) => x.results).catch(() => []);
    return json({ ids: r.map((x) => x.id) });
  }
  return null;
}
