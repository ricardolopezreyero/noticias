// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// La capa «A tu ritmo»: lo que ninguna otra app de noticias te deja decidir.
//  · Malas noticias por día: en «Buenas», cada día de la semana deja entrar un porcentaje de lo importante aunque sea malo
//    (y en la noche, si lo pide, nada malo).
//  · Nunca quiero ver: palabras o temas que no salen en su feed ni en sus resúmenes, y que el editor ya no le busca.
//  · Su dosis diaria: cuántas noticias le bastan al día (la página le dice «Ya estás al día»).

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const NIVELES = [0, 10, 20, 30, 50];
const DOSIS = [0, 10, 20, 30, 50];
export const TOPE_NUNCA = 30;

// Temas que la gente suele querer fuera, con las palabras que los delatan en un titular
export const GRUPOS = {
  politica: ["política", "político", "elecciones", "electoral", "senado", "senador", "senadora", "diputado", "diputada", "diputados", "congreso", "partido político", "morena", "campaña electoral", "candidato", "candidata", "parlamento", "oposición", "gabinete"],
  crimen: ["asesinato", "asesinan", "asesinado", "asesinada", "homicidio", "balacera", "narco", "cártel", "secuestro", "feminicidio", "violencia", "ataque armado", "ejecutado", "delincuencia", "sicario", "extorsión"],
  guerra: ["guerra", "bombardeo", "misil", "misiles", "ataque aéreo", "invasión", "tropas", "conflicto armado", "hamás", "frente de batalla", "ofensiva militar"],
  futbol: ["fútbol", "futbol", "liga mx", "champions", "gol", "goles", "fifa", "mundial de fútbol", "selección mexicana", "jornada", "delantero", "portero"],
  farandula: ["farándula", "celebridad", "celebridades", "kardashian", "reality", "influencer", "chisme", "espectáculos", "alfombra roja"],
  tragedias: ["tragedia", "fallecidos", "muertos", "accidente", "choque", "incendio", "derrumbe", "víctimas", "sismo", "terremoto", "huracán", "inundación"],
};
export const NOMBRES_GRUPOS = { politica: "Política", crimen: "Crimen y violencia", guerra: "Guerras", futbol: "Fútbol", farandula: "Farándula", tragedias: "Tragedias y accidentes" };

const plano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim();
const limpio = (t, n) => String(t || "").replace(/[<>"]/g, "").replace(/\s+/g, " ").trim().slice(0, n);

export const capaVacia = () => ({ malas: [0, 0, 0, 0, 0, 0, 0], noche: 0, nunca: [], dosis: 0, zona: "", cambiado: 0 });

export async function capaDe(env, quien) {
  if (!quien) return capaVacia();
  const r = await env.DB.prepare("SELECT datos, cambiado FROM capas WHERE quien = ?").bind(quien).first().catch(() => null);
  if (!r) return capaVacia();
  try { return { ...capaVacia(), ...JSON.parse(r.datos), cambiado: r.cambiado }; } catch { return capaVacia(); }
}

// Lo que manda la página se acomoda a lo permitido: nada fuera de rango llega a la base
export async function guardarCapa(env, quien, d) {
  // Se lee sin atrapar el error: si la lectura falla, no se guarda nada (antes, una falla dejaba en blanco «Nunca quiero ver»)
  const r = await env.DB.prepare("SELECT datos FROM capas WHERE quien = ?").bind(quien).first();
  let c = capaVacia(); if (r) { try { c = { ...c, ...JSON.parse(r.datos) }; } catch {} }
  if (Array.isArray(d.malas) && d.malas.length === 7) c.malas = d.malas.map((x) => (NIVELES.includes(Number(x)) ? Number(x) : 0));
  if (d.noche !== undefined) c.noche = [0, 20, 21, 22, 23].includes(Number(d.noche)) ? Number(d.noche) : 0;
  if (DOSIS.includes(Number(d.dosis))) c.dosis = Number(d.dosis);
  if (Array.isArray(d.nunca)) {
    const vistos = new Set(), lista = [];
    for (const x of d.nunca) {
      const t = String(x || "").startsWith("@") ? (GRUPOS[String(x).slice(1)] ? String(x) : "") : limpio(x, 40);
      const k = plano(t); if (!t || k.length < 2 || vistos.has(k)) continue;
      vistos.add(k); lista.push(t); if (lista.length >= TOPE_NUNCA) break;
    }
    c.nunca = lista;
  }
  if (typeof d.zona === "string" && /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(d.zona)) c.zona = d.zona.slice(0, 50);
  const ahora = Date.now();
  const datos = { malas: c.malas, noche: c.noche, nunca: c.nunca, dosis: c.dosis, zona: c.zona };
  await env.DB.prepare("INSERT INTO capas (quien, datos, cambiado) VALUES (?, ?, ?) ON CONFLICT (quien) DO UPDATE SET datos = excluded.datos, cambiado = excluded.cambiado").bind(quien, JSON.stringify(datos), ahora).run();
  return { ...datos, cambiado: ahora };
}

// RLR · ¿cuántas malas le tocan ahora? (el día y la hora de SU reloj)
export function malasAhora(c, ahora = Date.now()) {
  let dia = new Date(ahora).getUTCDay(), hora = new Date(ahora).getUTCHours();
  try {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: c.zona || "America/Monterrey", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date(ahora));
    dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.find((x) => x.type === "weekday").value);
    hora = Number(p.find((x) => x.type === "hour").value) % 24;
  } catch {}
  const noche = !!c.noche && (hora >= c.noche || hora < 6);
  return { pct: noche ? 0 : c.malas?.[dia] || 0, dia, nombreDia: DIAS[dia], noche };
}

// RLR · «nunca quiero ver»: una función que dice si una noticia toca algo de su lista (sin acentos, palabra completa)
export function vetoDe(c) {
  const palabras = [];
  for (const t of c?.nunca || []) {
    if (t.startsWith("@")) palabras.push(...(GRUPOS[t.slice(1)] || []));
    else palabras.push(t);
  }
  const limpias = [...new Set(palabras.map(plano).filter((x) => x.length >= 2))];
  if (!limpias.length) return null;
  const re = new RegExp("(?:^| )(?:" + limpias.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?: |$)");
  return (...textos) => re.test(" " + plano(textos.filter(Boolean).join(" ")) + " ");
}
export const claveVeto = (c) => (c?.nunca?.length ? c.nunca.map(plano).sort().join(",").slice(0, 300) : "");

// Lo que lee el editor: así ni siquiera se lo busca ni se lo califica alto
export function conCapa(gustos, c) {
  const n = (c?.nunca || []).map((t) => (t.startsWith("@") ? NOMBRES_GRUPOS[t.slice(1)] : t)).filter(Boolean);
  if (!n.length) return gustos;
  return `${gustos}\n\nNUNCA QUIERE VER (aunque toque sus temas, califícalo 0): ${n.join(", ")}.`;
}
