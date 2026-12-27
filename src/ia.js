// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El editor: lee titulares, los pasa a español, dice si la noticia es buena o mala y qué tanto le va a gustar a la persona.
import { TEMAS } from "./fuentes.js";

const LISTA_TEMAS = Object.keys(TEMAS).join(", ");

export const GUSTOS_DE_CASA = "Buenas noticias de tecnología: inteligencia artificial, inventos, robots, ciencia, espacio, avances médicos, energía limpia y empresas que construyen cosas nuevas. Me interesa lo que avanza y lo que se logra. Poco de política, crimen, farándula y tragedias.";

export const PERFIL_DE_CASA = {
  temas: ["tecnologia", "ia", "ciencia", "espacio", "energia", "salud", "negocios"],
  consultas: [
    { q: "avance inteligencia artificial", i: "es" }, { q: "descubrimiento científico", i: "es" }, { q: "nueva tecnología logra", i: "es" },
    { q: "energía limpia récord", i: "es" }, { q: "AI breakthrough", i: "en" }, { q: "scientists develop new", i: "en" },
    { q: "robotics milestone", i: "en" }, { q: "space mission success", i: "en" }, { q: "medical breakthrough trial", i: "en" }, { q: "startup lanza tecnología México", i: "es" },
  ],
  resumen: "Buenas noticias de tecnología, ciencia e inteligencia artificial",
  intereses: ["Inteligencia artificial", "Inventos y robots", "Ciencia", "Espacio", "Salud", "Energía limpia", "Empresas que construyen"],
};

const secreto = async (x) => (typeof x === "string" ? x : x && typeof x.get === "function" ? await x.get().catch(() => "") : "");

function aObjeto(texto) {
  if (texto && typeof texto === "object") return texto;
  if (typeof texto !== "string") return null;
  try { return JSON.parse(texto); } catch {}
  const a = texto.indexOf("{"), b = texto.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(texto.slice(a, b + 1)); } catch {} }
  return null;
}

// RLR · una pregunta, una respuesta en JSON; si el primer editor no contesta, entran los suplentes en orden
let descansaHasta = 0;
// RLR · cuando el editor dice que no hay saldo, queda anotado para todos (tabla marcas, clave editor_sin_saldo): las filas largas
// se detienen solas en vez de gastar sus intentos, y siguen cuando vuelve a contestar. Se anota a lo más una vez cada cinco minutos
let sinSaldoVisto = 0;
const anotarSinSaldo = (env) => { if (!env.DB || Date.now() - sinSaldoVisto < 5 * 60000) return; sinSaldoVisto = Date.now(); env.DB.prepare("INSERT INTO marcas (k, v) VALUES ('editor_sin_saldo', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v").bind(String(sinSaldoVisto)).run().catch(() => {}); };
const yaHaySaldo = (env) => { if (!sinSaldoVisto || !env.DB) return; sinSaldoVisto = 0; env.DB.prepare("DELETE FROM marcas WHERE k = 'editor_sin_saldo'").run().catch(() => {}); };
export const editorSinSaldo = (env, minutos = 20) => env.DB.prepare("SELECT v FROM marcas WHERE k = 'editor_sin_saldo'").first().then((x) => !!x && Date.now() - Number(x.v) < minutos * 60000).catch(() => false);
const SUPLENTES = [
  ["@cf/deepseek-ai/deepseek-v4.1-flash-1017", { reasoning_effort: "none" }],
  ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", {}],
];

// RLR · lo que cuesta cada pregunta (dólares por millón de tokens, horario caro; el resto del día va a mitad de precio)
const MODELO = "deepseek-flash";
const PRECIO = { entrada: 0.3, cache: 0.006, salida: 1.2 };
// Horas pico de DeepSeek (precio completo): lun–vie 01–04 y 06–10 UTC = 19–22 h y 00–04 h en México. El resto, mitad de precio.
export const horaCara = (d = new Date()) => { const h = d.getUTCHours(), s = d.getUTCDay(); return s >= 1 && s <= 5 && ((h >= 1 && h < 4) || (h >= 6 && h < 10)); };
export function costoDe(u, d = new Date()) {
  const f = horaCara(d) ? 1 : 0.5;
  return f * ((u.entrada - u.cache) * PRECIO.entrada + u.cache * PRECIO.cache + u.salida * PRECIO.salida) / 1e6;
}
// Quien quiera llevar la cuenta pasa env.gasto = { llamadas, entrada, cache, salida, suplente, usd }
function anotar(env, j) {
  const g = env.gasto; if (!g) return;
  const u = j?.usage || {}, x = { entrada: u.prompt_tokens || 0, cache: u.prompt_cache_hit_tokens || 0, salida: u.completion_tokens || 0 };
  g.llamadas++; g.entrada += x.entrada; g.cache += x.cache; g.salida += x.salida; g.usd += costoDe(x);
}

export async function pedirJSON(env, sistema, usuario, { tokens = 2000, ms = 60000, temp = 0.2 } = {}) {
  const mensajes = [{ role: "system", content: sistema }, { role: "user", content: usuario }];
  // La fábrica no acepta suplentes (calidad primero): si DeepSeek pidió calma, espera y vuelve a intentar
  if (env.sinSuplente && Date.now() < descansaHasta) await new Promise((ok) => setTimeout(ok, Math.min(60000, descansaHasta - Date.now()) + Math.random() * 3000));
  const llave = env.sinSuplente || Date.now() > descansaHasta ? await secreto(env.DEEPSEEK_API_KEY) : "";
  if (llave) {
    const corte = new AbortController(); const reloj = setTimeout(() => corte.abort(), ms);
    try {
      const r = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST", signal: corte.signal,
        headers: { "content-type": "application/json", authorization: "Bearer " + llave },
        // Sin «pensar»: el editor contesta directo (pensando tarda más, cuesta más y se le corta el JSON)
        body: JSON.stringify({ model: MODELO, messages: mensajes, thinking: { type: "disabled" }, response_format: { type: "json_object" }, temperature: temp, max_tokens: tokens }),
      });
      if (r.ok) { const j = await r.json(); anotar(env, j); yaHaySaldo(env); const o = aObjeto(j?.choices?.[0]?.message?.content); if (o) return o; console.warn("editor: respuesta sin forma", j?.choices?.[0]?.finish_reason || ""); }
      else {
        console.warn("editor: estado", r.status, (await r.text().catch(() => "")).slice(0, 160));
        if (r.status === 401 || r.status === 402 || r.status === 403) descansaHasta = Date.now() + 15 * 60000;
        if (r.status === 402) anotarSinSaldo(env);
        else if (r.status === 429) descansaHasta = Date.now() + 60000;
      }
    } catch (e) { console.warn("editor:", e?.name || e); } finally { clearTimeout(reloj); }
  }
  if (env.AI && !env.sinSuplente) {
    for (const [modelo, extra] of SUPLENTES) {
      try {
        if (env.gasto) env.gasto.suplente++;
        const r = await env.AI.run(modelo, { messages: mensajes, max_tokens: tokens, temperature: temp, ...extra });
        const o = aObjeto(r?.choices?.[0]?.message?.content ?? r?.response ?? r?.result?.response);
        if (o) return o;
        console.warn("suplente: respuesta sin forma", modelo, JSON.stringify(r).slice(0, 200));
      } catch (e) { console.warn("suplente:", modelo, String(e?.message || e).slice(0, 200)); }
    }
  }
  return null;
}

const recorta = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const entero = (x, a, b, d) => { const n = Math.round(Number(x)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };

function contexto(gustos, votos, intereses) {
  let t = "GUSTOS DE LA PERSONA:\n" + recorta(gustos || GUSTOS_DE_CASA, 900);
  if (intereses?.length) t += "\n\nINTERESES:\n" + intereses.slice(0, 8).map((x, i) => i + ". " + recorta(x, 40)).join("\n");
  if (votos?.abrio?.length) t += "\n\nABRIÓ PARA LEER:\n" + votos.abrio.slice(0, 10).map((x) => "- " + recorta(x, 110)).join("\n");
  if (votos?.si?.length) t += "\n\nLE GUSTARON:\n" + votos.si.slice(0, 12).map((x) => "- " + recorta(x, 110)).join("\n");
  if (votos?.no?.length) t += "\n\nPIDIÓ MENOS DE ESTO:\n" + votos.no.slice(0, 12).map((x) => "- " + recorta(x, 110)).join("\n");
  return t;
}

const REGLA_AFINIDAD = 'afinidad de 0 a 100: qué tanto querría leerla ESTA persona. Guíate solo por lo que dijo en sus gustos: de 85 a 100 si trata justo de algo que pidió; de 60 a 84 si es de un tema que pidió pero no lo central; de 30 a 55 si se relaciona de lejos; de 0 a 25 si no trata de nada de lo que pidió o es de lo que evita. Que una noticia sea interesante, importante o positiva NO sube la afinidad si no es de sus temas. Califica el tema, no si la noticia es buena o mala. Si dice DÓNDE VIVE: lo de sus temas que pasa en su país sube de 5 a 10 puntos y lo de su ciudad de 10 a 20; lo de su ciudad que le afecta directamente (servicios, obras, seguridad, empleo, economía local) vale por lo menos 55 aunque no sea de sus temas.';

const SISTEMA_COMPLETO = `Eres el editor de un lector personal de noticias. Recibes los GUSTOS de una persona y una lista de NOTICIAS numeradas (medio, titular y descripción). Devuelve SOLO un objeto JSON con esta forma: {"n":[{"i":0,"t":"","r":"","tema":"","tono":"","a":0,"g":-1,"c":0,"p":""}]}, un elemento por noticia y en el mismo orden.
- i: el número de la noticia.
- t: titular en español de México: una oración completa, con sujeto y verbo, que diga quién hizo qué; de 55 a 95 caracteres, clara y sin sensacionalismo. Traduce si viene en otro idioma. Sin el nombre del medio. Ejemplo: "Una empresa de Texas perfora un metro de basalto con láser para llegar a la energía geotérmica".
- r: una o dos frases en español, de 90 a 170 caracteres, que agreguen lo que el titular no dice: el dato, la cifra con su unidad, el contexto o lo que sigue. No repitas el titular.
- tema: uno solo de esta lista: ${LISTA_TEMAS}.
- tono: "buena" (avance, logro, descubrimiento, solución, lanzamiento útil, récord positivo, rescate), "mala" (tragedia, crimen, guerra, crisis, despidos, fraude, escándalo, amenaza, accidente) o "neutra".
- a: ${REGLA_AFINIDAD}
- g: el número del interés de la lista INTERESES que toca la noticia, o -1 si no toca ninguno.
- p: el código de dos letras del país donde ocurre la noticia o al que más afecta ("MX", "US", "ES"…), o "" si es global o no se sabe.
- c: calidad de 0 a 10 por sustancia e importancia. De 0 a 2 para ofertas, descuentos, rebajas, publirreportajes, promociones, guías de compra, horóscopos, sorteos y contenido patrocinado. De 3 a 4 para notas menores o repetidas. De 7 a 8 para hechos importantes y bien sustentados. 9 solo para lo que hoy está en la portada de los grandes diarios del mundo o de México (guerras y acuerdos de paz, elecciones, decisiones de gobiernos y bancos centrales, desastres, descubrimientos de primer nivel, movimientos que cambian una industria). 10 solo para lo histórico, lo que todo el mundo va a comentar hoy.`;

const SISTEMA_AFINIDAD = `Eres el editor de un lector personal de noticias. Recibes los GUSTOS de una persona y una lista de NOTICIAS numeradas. Devuelve SOLO un objeto JSON con esta forma: {"n":[[0,0,-1],[1,0,-1]]}: una terna [i, a, g] por cada noticia, sin saltarte ninguna.
- i: el número de la noticia.
- a: la ${REGLA_AFINIDAD}
- g: el número del interés de la lista INTERESES que toca la noticia, o -1 si no toca ninguno.`;

const SISTEMA_FINO = `Eres el editor en jefe de un lector personal de noticias. Recibes los GUSTOS de una persona y una lista de NOTICIAS candidatas que ya pasaron un primer filtro. Tu trabajo es separar las que de verdad le van a encantar de las que solo se parecen a lo que pidió. Devuelve SOLO un objeto JSON con esta forma: {"p":[[0,0],[1,0]]}: un par [i, puntaje] por cada noticia, sin saltarte ninguna; i es el número de la noticia y el puntaje final va de 0 a 100.
- de 90 a 100: es justo lo que pidió y trae un hecho concreto, nuevo e importante.
- de 75 a 89: es de lo que pidió y vale la pena leerla.
- de 55 a 74: toca su tema pero es menor, vaga, de opinión, o lo toca de lado.
- de 0 a 54: no es de lo que pidió, es de lo que evita, es promoción o no dice nada nuevo.
Compáralas entre sí para desempatar y no repitas el mismo número en más de tres noticias. Baja las que cuentan lo mismo que otra de la lista (deja arriba la más completa), las especulativas (predicciones de precio, rumores, lo que «podría» pasar), las que no traen un hecho y las que llevan varios días. Si pidió buenas noticias, una mala noticia no pasa de 50. Lo que le gustó y lo que abrió dicen más que cualquier regla: lo parecido sube; lo parecido a lo que pidió ver menos, baja.`;

// RLR · a veces el editor contesta en el idioma de la noticia: aquí se nota y se pasa a español (si ni así, se queda para la siguiente vuelta)
export const AJENO = /[\u0400-\u04ff\u0590-\u06ff\u0900-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
export async function aEspanol(env, pares) {
  const o = await pedirJSON(env, `Eres traductor al español de México. Recibes titulares en chino, japonés, coreano, ruso u otro idioma y escribes su traducción al español: natural, clara, sin exagerar y sin agregar nada. Copiar el original está mal: cada palabra va en español y los nombres propios en letras latinas (黄仁勋 es Jensen Huang, 英伟达 es Nvidia, 京东 es JD.com).
Devuelve SOLO un objeto JSON: {"n":[{"i":0,"titular_en_espanol":"","resumen_en_espanol":""}]}, uno por cada noticia.
Ejemplo. Entrada: 0. 台积电宣布在德国建厂 — 投资额达100亿欧元。
Salida: {"n":[{"i":0,"titular_en_espanol":"TSMC anuncia que construirá una fábrica en Alemania","resumen_en_espanol":"La inversión será de 10 mil millones de euros."}]}`, "Traduce al español:\n" + pares.map((p, i) => `${i}. ${recorta(p.t, 200)} — ${recorta(p.r, 260)}`).join("\n") + "\n\nEscribe todo en español.", { tokens: 200 + pares.length * 150 }).catch(() => null);
  const por = new Map((Array.isArray(o?.n) ? o.n : []).map((x) => [x?.i, x])); // El nombre original entre paréntesis o entre comillas al lado del nombre en español sobra
  const limpio = (t) => String(t || "").replace(/\s*[（(【「『][^（()）】」』]*[）)】」』]/g, (m) => (AJENO.test(m) ? "" : m)).trim();
  return pares.map((_, i) => { const x = por.get(i) || por.get(String(i)), t = limpio(x?.titular_en_espanol), r = limpio(x?.resumen_en_espanol); if (t && !AJENO.test(t)) return { t, r: AJENO.test(r) ? "" : r }; if (x) console.warn("títulos: no quedó en español", String(x.titular_en_espanol).slice(0, 90)); return null; });
}

// RLR · noticias nuevas: titular, descripción, tema, tono, afinidad y calidad
export async function calificar(env, gustos, votos, fichas, intereses) {
  const lista = fichas.map((f, i) => `${i}. [${recorta(f.fuente || f.dominio, 30)}] ${recorta(f.titulo_orig, 200)}${f.desc_orig ? " — " + recorta(f.desc_orig, 260) : ""}`).join("\n");
  const o = await pedirJSON(env, SISTEMA_COMPLETO, contexto(gustos, votos, intereses) + "\n\nNOTICIAS:\n" + lista, { tokens: 260 + fichas.length * 142 });
  const filas = Array.isArray(o?.n) ? o.n : null; if (!filas) return null;
  // Por su número; solo si no trae ninguno y vienen todas, por posición (así una ficha nunca cae en otra noticia)
  const conI = filas.some((x) => Number.isInteger(x?.i));
  if (!conI && filas.length !== fichas.length) return null;
  const porI = new Map(filas.map((x, k) => [conI ? x?.i : k, x]));
  const otras = [...porI.values()].filter((x) => x?.t && AJENO.test(x.t + (x.r || "")));
  if (otras.length) (await aEspanol(env, otras)).forEach((y, k) => { otras[k].t = y?.t || ""; otras[k].r = y?.r || ""; });
  return fichas.map((f, i) => {
    const x = porI.get(i); if (!x || !x.t) return null;
    const tema = TEMAS[x.tema] ? x.tema : f.tema_medio && TEMAS[f.tema_medio] ? f.tema_medio : "otros";
    const tono = x.tono === "buena" || x.tono === "mala" ? x.tono : "neutra";
    const pais = /^[A-Z]{2}$/.test(String(x.p || "").toUpperCase()) ? String(x.p).toUpperCase() : "";
    return { titulo: recorta(x.t, 120), resumen: recorta(x.r, 200), tema, tono, afinidad: entero(x.a, 0, 100, 40), calidad: entero(x.c, 0, 10, 5), interes: interesDe(x.g, intereses), pais };
  });
}

// Noticias que ya tienen su ficha: solo falta saber qué tanto le gustan a esta persona
const interesDe = (g, intereses) => { const n = Number(g); return Number.isInteger(n) && n >= 0 && n < (intereses?.length || 0) ? n : null; };

export async function soloAfinidad(env, gustos, votos, fichas, intereses) {
  const lista = fichas.map((f, i) => `${i}. [${TEMAS[f.tema] || "Otros"}] ${recorta(f.titulo, 120)}${f.resumen ? " — " + recorta(f.resumen, 150) : ""}`).join("\n");
  const o = await pedirJSON(env, SISTEMA_AFINIDAD, contexto(gustos, votos, intereses) + "\n\nNOTICIAS:\n" + lista, { tokens: 200 + fichas.length * 14, ms: 40000 });
  const porI = paresDe(o?.n, fichas.length);
  if (porI.size < fichas.length * 0.8) { console.warn("afinidad: sin forma", fichas.length, JSON.stringify(o ?? null).slice(0, 300)); return null; }
  return fichas.map((_, i) => { const x = porI.get(i); return x ? { afinidad: entero(x[1], 0, 100, 40), interes: interesDe(x[2], intereses) } : null; });
}

// Lee respuestas del tipo [[i, valor, …], …] sin depender de que vengan completas ni en orden
function paresDe(lista, n) {
  const m = new Map();
  for (const x of Array.isArray(lista) ? lista : []) if (Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < n && x[1] !== null && Number.isFinite(Number(x[1]))) m.set(x[0], x);
  return m;
}

// RLR · la segunda vuelta: las candidatas se comparan entre sí y sale el puntaje fino de cada una
export async function afinar(env, gustos, votos, fichas, ahora = Date.now()) {
  const hace = (t) => { const h = Math.max(0, Math.round((ahora - t) / 36e5)); return h < 24 ? "hace " + h + " h" : "hace " + Math.round(h / 24) + " d"; };
  const lista = fichas.map((f, i) => `${i}. [${recorta(f.fuente || f.dominio, 28)} · ${hace(f.publicado)}] ${recorta(f.titulo, 120)}${f.resumen ? " — " + recorta(f.resumen, 170) : ""}`).join("\n");
  const o = await pedirJSON(env, SISTEMA_FINO, contexto(gustos, votos) + "\n\nNOTICIAS:\n" + lista, { tokens: 200 + fichas.length * 10, ms: 40000, temp: 0.1 });
  const porI = paresDe(o?.p, fichas.length);
  if (porI.size < fichas.length * 0.8) { console.warn("fino: sin forma", fichas.length, JSON.stringify(o ?? null).slice(0, 300)); return null; }
  return fichas.map((_, i) => (porI.has(i) ? entero(porI.get(i)[1], 0, 100, 60) : null));
}

// RLR · de «lo que me gusta» a un plan: temas, frases para buscar y una línea que lo resume
export async function perfilDe(env, gustos) {
  const sistema = `Conviertes lo que una persona dice que le gusta leer en un plan para buscarle noticias. Devuelve SOLO un objeto JSON con esta forma: {"temas":[],"intereses":[],"consultas":[{"q":"","i":"es"}],"resumen":""}.
- temas: de 2 a 7 de esta lista, del más al menos importante para la persona: ${LISTA_TEMAS}.
- intereses: de 2 a 7 etiquetas de una a tres palabras, una por cada cosa que pidió, con sus palabras y de la más a la menos importante (ejemplo: ["Ping pong", "Bitcoin", "Robots"]). Lo que pidió evitar no va aquí.
- consultas: de 10 a 12 frases cortas (de 2 a 5 palabras) para encontrar noticias de esta semana sobre lo que le gusta. Variadas y concretas; cubre cada interés que mencionó. La mitad en español con "i":"es" y la mitad en inglés con "i":"en".
- resumen: una frase de máximo 80 caracteres que diga qué va a encontrar, sin punto final.`;
  const o = await pedirJSON(env, sistema, "LO QUE LE GUSTA:\n" + recorta(gustos, 900), { tokens: 800, ms: 30000, temp: 0.4 });
  if (!o) return null;
  const intereses = [...new Set((Array.isArray(o.intereses) ? o.intereses : []).map((x) => recorta(x, 32)).filter((x) => x.length >= 2))].slice(0, 7);
  const temas = (Array.isArray(o.temas) ? o.temas : []).filter((t) => TEMAS[t] && t !== "otros").slice(0, 7);
  const consultas = limpiarConsultas(o.consultas).slice(0, 12);
  if (!temas.length && !consultas.length) return null;
  return { temas: temas.length ? temas : PERFIL_DE_CASA.temas, consultas, resumen: recorta(o.resumen || "", 90), intereses };
}

function limpiarConsultas(c) {
  const vistas = new Set();
  return (Array.isArray(c) ? c : []).map((x) => ({ q: recorta(typeof x === "string" ? x : x?.q, 60).replace(/["“”]/g, ""), i: x?.i === "en" ? "en" : "es" }))
    .filter((x) => x.q.length >= 3 && !vistas.has(x.q.toLowerCase()) && vistas.add(x.q.toLowerCase()));
}

// Cuando ya se revisó todo, frases nuevas para seguir buscando por otro lado
export async function masConsultas(env, gustos, usadas, mejores) {
  const sistema = `Ayudas a encontrar más noticias para una persona. Con sus GUSTOS, los titulares que mejor le quedaron y las frases que YA se buscaron, propone frases nuevas y distintas. Devuelve SOLO un objeto JSON con esta forma: {"consultas":[{"q":"","i":"es"}]} con 8 frases cortas (de 2 a 5 palabras), concretas, la mitad en español ("i":"es") y la mitad en inglés ("i":"en"). No repitas ninguna frase ya buscada ni sus sinónimos directos; abre ángulos nuevos dentro de lo que le gusta.`;
  const usuario = contexto(gustos) + "\n\nLO QUE MEJOR LE QUEDÓ:\n" + (mejores || []).slice(0, 10).map((t) => "- " + recorta(t, 100)).join("\n") + "\n\nYA SE BUSCÓ:\n" + (usadas || []).slice(-40).join(" · ");
  const o = await pedirJSON(env, sistema, usuario, { tokens: 500, ms: 30000, temp: 0.8 });
  const ya = new Set((usadas || []).map((x) => x.toLowerCase()));
  return limpiarConsultas(o?.consultas).filter((x) => !ya.has(x.q.toLowerCase())).slice(0, 8);
}

// RLR · lo que la persona enseña sin decirlo: con sus favoritas, lo que abrió y lo que quitó, frases para buscarle
// más de lo que le gustó y una línea que dice qué se va entendiendo de ella
export async function aprenderDe(env, gustos, votos) {
  const sistema = `Eres el editor de un lector personal de noticias y estás aprendiendo de una persona por lo que hace, no por lo que dice. Recibes sus GUSTOS (si los dijo), las noticias que marcó como FAVORITAS, las que ABRIÓ para leer y las que QUITÓ. Devuelve SOLO un objeto JSON con esta forma: {"consultas":[{"q":"","i":"es"}],"mas":[""],"menos":[""],"resumen":""}.
- consultas: 8 frases cortas (de 2 a 5 palabras) para encontrar esta semana noticias PARECIDAS a sus favoritas y a lo que abre: mismos temas, empresas, personas, lugares o ángulos. Concretas, la mitad en español ("i":"es") y la mitad en inglés ("i":"en"). Nada de lo que quitó.
- mas: de 2 a 5 etiquetas de una a cuatro palabras con lo que más le interesa según lo que hace (ejemplo: "Robots en fábricas").
- menos: de 0 a 4 etiquetas con lo que no quiere ver según lo que quitó.
- resumen: una frase de máximo 140 caracteres, en segunda persona y en español de México, que diga qué estás entendiendo de sus gustos (ejemplo: "Te quedas con lo de robots y energía; lo de criptomonedas casi siempre lo quitas").
Las favoritas pesan más que lo abierto. No inventes intereses que no se vean en las noticias.`;
  const o = await pedirJSON(env, sistema, contexto(gustos || "(No los ha dicho: apréndelo solo de lo que hace.)", votos), { tokens: 700, ms: 30000, temp: 0.5 });
  if (!o) return null;
  const lista = (x, n) => [...new Set((Array.isArray(x) ? x : []).map((y) => recorta(y, 40)).filter((y) => y.length >= 2))].slice(0, n);
  const consultas = limpiarConsultas(o.consultas).slice(0, 8);
  if (!consultas.length) return null;
  return { consultas, mas: lista(o.mas, 5), menos: lista(o.menos, 4), resumen: recorta(o.resumen || "", 160) };
}

// RLR · lo importante de una noticia, para leerla en medio minuto
export async function loImportante(env, ficha, texto) {
  const sistema = `Eres un editor que le ahorra tiempo al lector. Con el texto de una noticia devuelve SOLO un objeto JSON con esta forma: {"titulo":"","ficha":"","puntos":[""],"porque":"","dato":"","claves":[""]}.
- titulo: el título exacto de la noticia en español de México, como lo escribiría un buen periódico: una oración con sujeto y verbo que diga quién hizo qué, con el dato concreto si cabe; de 55 a 100 caracteres. Informativo, nunca llamativo: sin preguntas, sin exclamaciones, sin «esto es lo que» ni intriga. Sin el nombre del medio.
- ficha: una o dos oraciones (de 110 a 200 caracteres) con lo que la persona necesita saber además del título: la cifra con su unidad, el cuándo, quién lo dijo o qué sigue. Que con el título y la ficha ya no tenga que abrir la nota. No repitas el título.
- puntos: de 3 a 5 oraciones completas en español de México (de 80 a 160 caracteres cada una) con lo esencial: qué pasó, quién, cuánto, cuándo y qué sigue. Cada una se entiende sola. Sin relleno ni opinión. Con tus propias palabras: no copies frases del texto.
- porque: una frase (máximo 150 caracteres) que diga por qué le importa a quien lo lee.
- dato: la cifra más llamativa junto con lo que mide, en máximo 60 caracteres (ejemplo: "1 metro de basalto perforado con láser"), o "" si no hay.
- claves: ${REGLA_CLAVES}
Las cifras llevan siempre su unidad; convierte pies, millas, libras y grados Fahrenheit al sistema métrico, y el dinero dilo con su moneda (USD, MXN, EUR).
Usa solo lo que dice el texto. Si el texto es corto, resume lo que haya sin inventar nada.`;
  const usuario = `TITULAR: ${recorta(ficha.titulo_orig || ficha.titulo, 220)}\nMEDIO: ${ficha.fuente || ficha.dominio}\n\nTEXTO:\n${String(texto || "").slice(0, 7000)}`;
  // RLR · si el editor contesta en el idioma de la noticia (chino, japonés, ruso…), eso no se guarda: se le pide una vez más, en español;
  // si ni así, la nota se queda con su título y su resumen y se intenta en otra vuelta
  for (const refuerzo of ["", "\n\nIMPORTANTE: escribe TODO en español de México, aunque el texto venga en otro idioma. Los nombres propios y las marcas, en letras latinas."]) {
    const o = await pedirJSON(env, sistema, usuario + refuerzo, { tokens: 1000, ms: 45000, temp: 0.2 });
    const puntos = (Array.isArray(o?.puntos) ? o.puntos : []).map((p) => recorta(p, 190)).filter((p) => p.length > 12).slice(0, 5);
    if (!puntos.length) return null;
    const titulo = recorta(String(o.titulo || "").replace(/[¡!¿?]+/g, "").trim(), 120), corta = recorta(o.ficha || "", 220), porque = recorta(o.porque || "", 170), dato = recorta(o.dato || "", 70);
    if (enOtroIdioma([titulo, corta, ...puntos, porque, dato])) continue;
    return { puntos, porque, dato, claves: clavesValidas(o.claves, [corta, ...puntos, porque]), ...(titulo.length > 20 && corta.length > 40 && !AJENO.test(titulo) ? { titulo, ficha: corta } : {}) };   // un título con letras de otra escritura no entra: se queda el del feed
  }
  console.warn("lo importante: no quedó en español", ficha.id || "");
  return null;
}
// Más de cinco letras de otra escritura (sin contar lo que va entre paréntesis, donde cabe el nombre original) ya no es español
export const enOtroIdioma = (textos) => ((Array.isArray(textos) ? textos.join(" ") : String(textos || "")).replace(/[（(][^（()）]*[）)]/g, "").match(new RegExp(AJENO.source, "g")) || []).length > 5;

// RLR · las ideas centrales: las cuatro o cinco frases en las que todo se amarra. Van en negrita para quien solo escanea.
// El editor las copia tal cual del resumen; aquí se revisa que de verdad estén ahí, completas, y que no sean demasiadas.
const REGLA_CLAVES = `de 4 a 5 fragmentos copiados LITERALMENTE, letra por letra, del resumen (de la ficha y de los puntos): las ideas centrales en las que todo se amarra —el hecho, la cifra con su unidad, quién, la consecuencia o lo que sigue—, de modo que quien lea ÚNICAMENTE esos fragmentos se lleve la noticia. Cada uno de 3 a 9 palabras seguidas que formen una idea completa y se entiendan solas (nunca cortado a media idea, como «a cientos o miles» sin decir de qué), sin cortar palabras y sin signos al inicio ni al final. Uno de la ficha y los demás de puntos distintos. Pocos y certeros: nunca frases de relleno, nunca datos secundarios (dónde se publicó, a qué institución pertenece alguien), nunca una oración entera. Si solo hay tres ideas de verdad centrales, marca tres.`;
export function clavesValidas(lista, textos, max = 5) {
  const donde = textos.map((t) => String(t || "")).filter(Boolean), total = donde.join(" ").length, out = [];
  let suma = 0;
  for (let c of Array.isArray(lista) ? lista : []) {
    c = String(c ?? "").replace(/\s+/g, " ").trim().replace(/^[\s.,;:…«»"“”¡!¿?—–-]+|[\s.,;:…«»"“”¡!¿?—–-]+$/g, "");
    if (c.length < 8 || c.length > 110 || c.split(" ").length > 12) continue;
    const t = donde.find((x) => x.includes(c)); if (!t) continue;
    // Completa: no empieza ni termina a media palabra
    const i = t.indexOf(c), letra = /[\p{L}\p{N}]/u;
    if ((i > 0 && letra.test(t[i - 1]) && letra.test(c[0])) || (i + c.length < t.length && letra.test(t[i + c.length]) && letra.test(c[c.length - 1]))) continue;
    if (out.some((x) => x.includes(c) || c.includes(x))) continue;
    // Si todo va en negrita, nada resalta: a lo más, cuatro de cada diez letras
    if (suma + c.length > total * 0.4) continue;
    out.push(c); suma += c.length;
    if (out.length >= max) break;
  }
  return out;
}
// Para las noticias que ya estaban redactadas: solo se marcan sus ideas centrales, sin tocar el texto
export async function ideasCentrales(env, { titulo, resumen, puntos, porque }) {
  const sistema = `Eres un editor. Te doy el resumen ya redactado de una noticia. Devuelve SOLO un objeto JSON con esta forma: {"claves":[""]}.
- claves: ${REGLA_CLAVES}
No cambies ni una letra: cada fragmento debe poder encontrarse tal cual en el resumen.`;
  const usuario = `TÍTULO: ${recorta(titulo, 200)}\n\nFICHA:\n${resumen || ""}\n\nPUNTOS:\n${(puntos || []).map((p) => "- " + p).join("\n")}${porque ? "\n\nPOR QUÉ IMPORTA:\n" + porque : ""}`;
  const o = await pedirJSON(env, sistema, usuario, { tokens: 350, ms: 30000, temp: 0.1 });
  return o ? clavesValidas(o.claves, [resumen, ...(puntos || []), porque]) : null;
}

// RLR · lo que la persona dictó, puesto en limpio: con sus palabras, bien escrito y sin muletillas
export async function pulirDictado(env, texto) {
  const crudo = recorta(texto, 1500);
  if (crudo.length < 3) return "";
  const sistema = `Pasas en limpio lo que una persona dictó en voz alta sobre las noticias que le gusta leer. Devuelve SOLO un objeto JSON con esta forma: {"texto":""}.
- Escribe en primera persona y en español de México, como si la persona lo hubiera escrito con calma: ortografía, acentos y puntuación correctos.
- Quita muletillas, repeticiones y titubeos («eh», «este», «o sea», «bueno»), pero conserva TODO lo que pidió y lo que pidió evitar, con sus palabras.
- Nombres propios, marcas, equipos, empresas y lugares bien escritos (ejemplo: «bitcoin» → «Bitcoin», «open ai» → «OpenAI»).
- No agregues gustos que no dijo ni expliques nada. Máximo 600 caracteres.`;
  const o = await pedirJSON(env, sistema, "LO QUE DICTÓ:\n" + crudo, { tokens: 500, ms: 25000, temp: 0.2 });
  return recorta(o?.texto || "", 700) || crudo;
}

// RLR · de un archivo que la persona sube (un PDF, una foto, una presentación) se sacan sus intereses y los medios que menciona
export async function interesesDeArchivo(env, nombre, texto) {
  const sistema = `Una persona subió un archivo para que su lector de noticias entienda mejor qué le interesa. Puede ser su currículum, un reporte de su trabajo, una lista, una captura de pantalla o un artículo que le gustó. Devuelve SOLO un objeto JSON con esta forma: {"gustos":"","medios":[]}.
- gustos: una o dos frases en primera persona y en español de México que digan de qué temas le conviene leer noticias según el archivo (su industria, su nicho, empresas, tecnologías, lugares, personas públicas). Concreto, máximo 300 caracteres. Sin datos personales (nada de teléfonos, correos, direcciones ni cifras privadas).
- medios: los nombres de medios o sitios de noticias que aparezcan en el archivo (máximo 5), o [] si no hay.
Si el archivo no dice nada útil, devuelve {"gustos":"","medios":[]}.`;
  const o = await pedirJSON(env, sistema, `ARCHIVO: ${recorta(nombre, 80)}\n\nCONTENIDO:\n${String(texto || "").slice(0, 9000)}`, { tokens: 400, ms: 30000, temp: 0.2 });
  const medios = (Array.isArray(o?.medios) ? o.medios : []).map((x) => recorta(x, 60)).filter((x) => x.length >= 2).slice(0, 5);
  return { gustos: recorta(o?.gustos || "", 320), medios };
}

// RLR · el texto de un aviso: el título correcto de la noticia y lo más relevante que dice, para enterarse sin abrirla
export async function redactarAviso(env, ficha, texto, persona = "") {
  const sistema = `Redactas el aviso que llega al teléfono con una noticia. El objetivo es que la persona se entere de lo que pasó solo con leer el aviso, sin tener que abrirlo. Devuelve SOLO un objeto JSON con esta forma: {"t":"","b":""}.
- t: el título correcto de la noticia, como lo escribiría un buen periódico: qué pasó y quién, en español de México, máximo 90 caracteres. Informativo, nunca llamativo: sin preguntas, sin exclamaciones, sin «esto es lo que», «lo que debes saber» ni frases que dejen intriga.${persona ? ` Si la noticia trata de ${persona}, su nombre va en el título.` : ""}
- b: lo más relevante que dice la nota, en una o dos oraciones (máximo 170 caracteres): el dato central, la cifra con su unidad, quién lo dijo o qué sigue. No repitas el título con otras palabras.
Usa solo lo que dice el texto, sin inventar ni opinar. El dinero va con su moneda (USD, MXN, EUR) y las medidas en sistema métrico.`;
  const usuario = `TITULAR: ${recorta(ficha.titulo_orig || ficha.titulo, 220)}\nMEDIO: ${ficha.fuente || ficha.dominio || ""}\n\nTEXTO:\n${String(texto || "").slice(0, 5000)}`;
  const o = await pedirJSON(env, sistema, usuario, { tokens: 300, ms: 30000, temp: 0.2 });
  const t = recorta(String(o?.t || "").replace(/[¡!¿?]+/g, "").trim(), 100), b = recorta(o?.b || "", 190);
  return t.length > 8 ? { t, b } : null;
}

// RLR · los titulares que ya estaban guardados en otro idioma: la lista vive en marcas ('titulos_es') y se vacía de 20 en 20
export async function titulosEnEspanol(env) {
  const db = env.DB, m = await db.prepare("SELECT v FROM marcas WHERE k = 'titulos_es'").first(); if (!m) return 0;
  const ids = JSON.parse(m.v || "[]"), van = ids.slice(0, 20), quedan = ids.slice(20);
  await (quedan.length ? db.prepare("UPDATE marcas SET v = ? WHERE k = 'titulos_es'").bind(JSON.stringify(quedan)) : db.prepare("DELETE FROM marcas WHERE k = 'titulos_es'")).run(); if (!van.length) return 0;
  const l = (await db.prepare("SELECT id, titulo, resumen FROM articulos WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(van)).all()).results, r = await aEspanol(env, l.map((a) => ({ t: a.titulo, r: a.resumen || "" })));
  const st = l.map((a, i) => r[i] && db.prepare("UPDATE articulos SET titulo = ?, resumen = ? WHERE id = ?").bind(recorta(r[i].t, 120), recorta(r[i].r, 200), a.id)).filter(Boolean); if (st.length) await db.batch(st); if (st.length < l.length) console.warn("títulos sin traducir", l.length - st.length); return st.length;
}
