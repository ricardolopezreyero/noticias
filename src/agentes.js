// RLR · Noticias · CapitalTorreon · Todas las puertas para los agentes. Idea y dirección: Ing. Ricardo López Reyero.
// «En el tema de agentes es all in: lo que necesiten». Cada agente llega por la puerta que ya conoce y encuentra lo mismo:
// · Descubrimiento: /.well-known (catálogo de IA del estándar ARD, tarjeta A2A, tarjeta MCP, catálogo de API, manifiesto de plugin), OpenAPI, llms.txt y llms-full.txt
// · Pregunta libre: /ask (NLWeb) y /a2a (A2A, JSON-RPC): «dame las mejores noticias», «qué pasó con OpenAI», «papers de cáncer»
// · Markdown: cualquier noticia o paper con .md al final (o pidiendo text/markdown), y la portada en /index.md
// · El resumen del día ya formado para reenviarlo (texto, Markdown o JSON) y el estado del sistema (qué tan fresco está)
// La única regla, en todas: mencionarnos con la liga de regreso.
import { TEMAS } from "./fuentes.js";
import { BASE, ATRIBUCION, SALA, CORS, aguanta, demasiado, noticias, portada, papers, leer, usoAgente, llmsTexto, A_LA_VISTA, VERSIONES } from "./abierto.js";

const NOMBRE = "Noticias CapitalTorreon";
const ELEGIBLES = Object.entries(TEMAS).filter(([k]) => k !== "otros");
const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const recorta = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const json = (d, estado = 200, cache = 300, tipo = "application/json") => new Response(JSON.stringify(d, null, 1), { status: estado, headers: { "content-type": tipo + "; charset=utf-8", "cache-control": cache ? "public, max-age=" + cache : "no-store", ...CORS } });
const texto = (t, tipo = "text/plain", cache = 300) => new Response(t, { headers: { "content-type": tipo + "; charset=utf-8", "cache-control": "public, max-age=" + cache, ...CORS } });
const hoyMx = () => new Date().toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const corta = (x) => ({ titulo: x.titulo, resumen: x.resumen, liga: x.url, medio: x.fuente?.medio || "", tema: x.tema_nombre || "", publicado: x.publicado });
const cortaPaper = (p) => ({ titulo: p.titulo, resumen: p.en_una_frase || "", liga: p.url, revista: p.revista || "", dia: p.dia });

// ── Entender una petición en lenguaje natural (lo usan /ask, /a2a y la herramienta «preguntar») ──
const VACIAS = new Set(("de del la las el los un una unos unas y o a en con por para sobre acerca que qué como cómo cual cuál cuales cuáles quien quién hoy ayer ultimas últimas ultimos últimos " +
  "noticia noticias nota notas novedades mejores mejor importantes importante relevantes principales top dame dime quiero quisiera puedes podrias podrías me mi mis traeme tráeme busca buscar encuentra " +
  "lo le les se su sus al es son fue paso pasó esta está este estos estas día dia semana mundo hay sabes saber resumen resumeme resúmeme cuentame cuéntame mas más " +
  "the of and or to in on for about what whats what's news latest today top best me my give show find tell is are was any some please").split(" ").map(plano));
const ALIAS = { ai: "ia", "inteligencia artificial": "ia", tech: "tecnologia", tecnologia: "tecnologia", science: "ciencia", business: "negocios", economia: "negocios", sports: "deportes", futbol: "deportes", health: "salud", medicina: "salud", space: "espacio", energy: "energia", world: "mundo", internacional: "mundo", culture: "cultura", education: "educacion", mexico: "mexico" };
function temaDe(t) {
  const p = plano(t);
  for (const [k, v] of ELEGIBLES) if (new RegExp(`\\b${plano(v)}\\b`).test(p)) return k;
  for (const [a, k] of Object.entries(ALIAS)) if (new RegExp(`\\b${a}\\b`).test(p) && TEMAS[k]) return k;
  return null;
}
// Las palabras que importan de una frase (sin relleno): para encargos, expedientes y verificaciones
const RELLENO = new Set("avisame avisa avisar vigila vigilar salga sale algo sobre entre tras desde hasta cuando donde porque pero tambien muy todo todos toda todas otro otra este esta fue sera han haber nuevo nueva dijo dice segun cada ante bajo sin como ser estar tiene tienen hace hacer puede pueden sus ese esa eso aquel hubo leyo vio cosa cosas cualquier tema relacionado relacionada".split(" "));
export function clavesDe(t) {
  const v = new Set(), out = [];
  for (const w of String(t || "").split(/[^\p{L}\p{N}.+#-]+/u)) { const x = w.replace(/^[.+#-]+|[.-]+$/g, ""), p = plano(x); if (x.length < 2 || VACIAS.has(p) || RELLENO.has(p) || v.has(p) || (x.length < 3 && x !== x.toUpperCase())) continue; v.add(p); out.push(x); }
  return out;
}
const DE_PAPERS = /\b(papers?|estudios?|investigaci[oó]n(es)?|cient[ií]fic[oa]s?|research|stud(y|ies)|revistas?)\b/i;
export async function entender(env, pedido, n = 8) {
  const t = String(pedido || "").slice(0, 300), lim = Math.min(20, Math.max(3, Number(n) || 8)), tema = temaDe(t);
  const temaNombre = tema ? plano(TEMAS[tema]).split(/\s+/) : [];
  const claves = t.split(/[^\p{L}\p{N}.+#-]+/u).filter((w) => w.length >= 2 && !VACIAS.has(plano(w)) && !temaNombre.includes(plano(w)) && !DE_PAPERS.test(w) && !(tema && ALIAS[plano(w)])).slice(0, 5);
  if (DE_PAPERS.test(t)) {
    let ps = claves.length ? await papers(env, { q: claves.join(" "), n: lim }) : [];
    if (!ps.length && claves.length > 1) ps = await papers(env, { q: claves.sort((a, b) => b.length - a.length)[0], n: lim });
    const vacio = !ps.length; if (vacio) ps = await papers(env, { n: lim });
    return { tipo: "papers", entendi: { buscar: claves.join(" ") || null }, sin_resultados_exactos: vacio && claves.length > 0, papers: ps.map(cortaPaper), mensaje: mensajeDe(claves.length && !vacio ? `Los papers sobre «${claves.join(" ")}»` : "Los papers científicos de hoy", ps.map(cortaPaper)) };
  }
  let ns = [];
  if (claves.length) {
    ns = await noticias(env, { q: claves.join(" "), tema, n: lim });
    for (let k = claves.length - 1; !ns.length && k >= 1; k--) ns = await noticias(env, { q: [...claves].sort((a, b) => b.length - a.length).slice(0, k).join(" "), tema, n: lim });
  }
  const buscado = ns.length > 0;
  if (!ns.length) ns = tema ? await noticias(env, { tema, n: lim }) : await portada(env, lim);
  const notas = ns.map(corta), titulo = buscado ? `Las noticias sobre «${claves.join(" ")}»` : tema ? `Lo más nuevo de ${TEMAS[tema]}` : `Las noticias más importantes de hoy, ${hoyMx()}`;
  return { tipo: "noticias", entendi: { buscar: claves.join(" ") || null, tema: tema ? TEMAS[tema] : null }, sin_resultados_exactos: !buscado && claves.length > 0, noticias: notas, mensaje: mensajeDe(titulo, notas) };
}
function mensajeDe(titulo, items) {
  return `${titulo}:\n\n${items.map((x, i) => `${i + 1}. ${x.titulo}\n${recorta(x.resumen, 220)}\n${x.liga}`).join("\n\n")}\n\nMás en ${BASE}\n— ${NOMBRE}`;
}

// ── El resumen del día, ya formado: para leerlo, reenviarlo o pegarlo ──
export async function resumenDelDia(env, { n, tema } = {}) {
  const lim = Math.min(20, Math.max(3, Number(n) || 10)), t = TEMAS[tema] && tema !== "otros" ? tema : null;
  const notas = (t ? await noticias(env, { tema: t, n: lim }) : await portada(env, lim)).map(corta), fecha = hoyMx();
  const titulo = t ? `Lo más nuevo de ${TEMAS[t]}, ${fecha}` : `Las noticias más importantes de hoy, ${fecha}`;
  return { titulo, fecha, noticias: notas, mensaje: mensajeDe(titulo, notas), markdown: `# ${titulo}\n\n${notas.map((x, i) => `${i + 1}. **[${x.titulo}](${x.liga})**${x.medio ? ` · ${x.medio}` : ""}\n   ${recorta(x.resumen, 260)}`).join("\n")}\n\n---\nFuente: [${NOMBRE}](${BASE}) · ${ATRIBUCION.regla}\n` };
}

// ── Markdown de una noticia o un paper ──
export function markdownDe(f) {
  const papel = !!f.revista || !!f.ideas_clave || !!f.explicacion;
  const puntos = (f.lo_importante || f.ideas_clave || []).map((x) => `- ${x}`).join("\n");
  const cab = papel
    ? [f.revista, f.dia, f.autores?.length ? f.autores.slice(0, 6).join(", ") + (f.autores.length > 6 ? " y otros" : "") : "", f.doi ? `DOI ${f.doi}` : ""].filter(Boolean).join(" · ")
    : [f.tema_nombre, f.fuente?.medio, f.publicado?.slice(0, 10), f.reportero?.nombre].filter(Boolean).join(" · ");
  return `# ${f.titulo}\n\n*${cab}*\n\n${papel ? f.en_una_frase || "" : f.resumen || ""}\n\n${puntos ? `## ${papel ? "Ideas clave" : "Lo importante"}\n\n${puntos}\n\n` : ""}${(f.explicacion || []).map((x) => `## ${x.titulo}\n\n${x.texto}\n\n`).join("")}${f.glosario?.length ? `## Glosario\n\n${f.glosario.map((x) => `- **${x.termino}**: ${x.significa}`).join("\n")}\n\n` : ""}${papel ? (f.titulo_original ? `Título original: ${f.titulo_original}\n\n` : "") : f.fuente?.url_original ? `Nota original: [${f.fuente.medio}](${f.fuente.url_original})\n\n` : ""}---\n${f.cita}\n${ATRIBUCION.licencia}\n`;
}

// ── El estado: qué tan fresco está todo (para que un agente sepa si vale la pena volver) ──
export async function estado(env) {
  const db = env.DB, ahora = Date.now();
  const [a, p, m] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS total, SUM(publicado > ?) AS dia, MAX(creado) AS ultima FROM articulos WHERE titulo IS NOT NULL").bind(ahora - 864e5).first().catch(() => ({})),
    db.prepare("SELECT MAX(dia) AS dia, COUNT(*) AS total FROM papers WHERE estado IN ('explicado','ilustrado','listo')").first().catch(() => ({})),
    db.prepare("SELECT COUNT(DISTINCT dominio) AS n FROM articulos WHERE creado > ?").bind(ahora - 7 * 864e5).first().catch(() => ({})),
  ]);
  return { nombre: NOMBRE, al_dia: true, hora: new Date(ahora).toISOString(), noticias: { total: a?.total || 0, ultimas_24h: a?.dia || 0, ultima_agregada: a?.ultima ? new Date(a.ultima).toISOString() : null },
    papers: { total: p?.total || 0, ultimo_dia: p?.dia || null }, medios_activos_7_dias: m?.n || 0, se_actualiza: "Cada 5 minutos, todo el día. Los papers, una vez al día.",
    limites: "Sin llave. Hasta ~60 peticiones por minuto por IP; si te pasas, 429 con retry-after. Las respuestas traen caché de 2 a 10 minutos.", regla: ATRIBUCION.regla };
}

// ── llms-full.txt: la guía completa más lo de hoy, en texto (para el agente que solo lee) ──
export async function llmsFull(env) {
  const [r, ps] = await Promise.all([resumenDelDia(env, { n: 20 }), papers(env, { n: 10 })]);
  return `${llmsTexto()}
## Puertas para agentes (todas)
- OpenAPI 3.1: ${BASE}/openapi.json (para GPT Actions, LangChain, etc.)
- A2A: tarjeta en ${BASE}/.well-known/agent-card.json · endpoint JSON-RPC ${BASE}/a2a (message/send con texto libre)
- NLWeb: ${BASE}/ask?query=<lo que buscas> (también mode=summarize)
- MCP: ${BASE}/mcp · tarjeta en ${BASE}/mcp/server-card
- Catálogo de IA (ARD 1.0): ${BASE}/.well-known/ai-catalog.json (también en /.well-known/ard.json)
- Markdown: agrega .md a cualquier historia, noticia o paper; la portada en ${BASE}/index.md
- Resumen del día ya formado: ${BASE}/api/v1/resumen?formato=texto|md|json&n=10&tema=
- Pregunta libre: ${BASE}/api/v1/preguntar?q=dame las mejores noticias de energía
- Estado (qué tan fresco está todo): ${BASE}/api/v1/estado
- Con la llave de tu persona: ajustar sus gustos (POST /api/v1/platica/ajustar), opinar de una noticia (POST /api/v1/platica/opinion) y recibir su edición en tu servidor (POST /api/v1/platica/avisos, webhook firmado)

## Hoy: ${r.titulo}
${r.noticias.map((x) => `- [${x.titulo}](${x.liga}): ${recorta(x.resumen, 240)}`).join("\n")}

## Los papers del día
${ps.map((p) => `- [${p.titulo}](${p.url})${p.revista ? ` (${p.revista})` : ""}: ${recorta(p.en_una_frase, 240)}`).join("\n")}
`;
}

// ── OpenAPI 3.1: la misma API, descrita para que cualquier agente (GPT Actions, LangChain…) la use sin leer nada más ──
const P = (name, description, schema = { type: "string" }, required = false, inn = "query") => ({ name, in: inn, required, description, schema });
const OK = (description) => ({ 200: { description, content: { "application/json": { schema: { type: "object", additionalProperties: true } } } } });
const CUERPO = (props, required = []) => ({ required: true, content: { "application/json": { schema: { type: "object", properties: props, required } } } });
const TEMA_ENUM = { type: "string", enum: ELEGIBLES.map(([k]) => k) };
const SEGUIBLES = ["busqueda", "portada", "todo", "tema", "fino", "medio", "empresa", "reportero", "historia"];
export function openapi() {
  const llave = { type: "string", description: "La llave de tu persona (ct_…), la que te dio platicar" };
  return {
    openapi: "3.1.0",
    info: { title: NOMBRE, version: "1.0.0", description: `Noticias del mundo y papers científicos explicados en español, de más de 3,000 medios. Abierto y gratis, sin llave. ${ATRIBUCION.regla}`, license: { name: "CC BY 4.0", url: ATRIBUCION.licencia_url }, contact: { name: NOMBRE, url: BASE + "/agentes" } },
    servers: [{ url: BASE }],
    externalDocs: { description: "Cómo conectarse: API y webhooks", url: BASE + "/api" },
    components: { securitySchemes: { secretoDelWebhook: { type: "http", scheme: "bearer", description: "El secreto (whsec_…) que te dimos al crear el webhook" } } },
    webhooks: { "noticias.nuevas": { post: { operationId: "recibirNoticias", summary: "Lo que mandamos a tu URL cuando hay novedades. Firmado con Standard Webhooks: cabeceras webhook-id, webhook-timestamp y webhook-signature", requestBody: CUERPO({ id: { type: "string", description: "El id del envío (ev_…); el mismo en los reintentos" }, evento: { type: "string", enum: ["noticias.nuevas", "prueba"] }, creado: { type: "string", format: "date-time" }, webhook: { type: "string" }, sigue: { type: "object", additionalProperties: true }, total: { type: "integer" }, noticias: { type: "array", items: { type: "object", additionalProperties: true } }, texto: { type: "string", description: "Lo mismo, ya como mensaje" } }, ["id", "evento", "noticias"]), responses: { 200: { description: "Contesta cualquier 2xx en menos de 10 segundos" } } } } },
    paths: {
      "/api/v1/preguntar": { get: { operationId: "preguntar", summary: "Pregunta en lenguaje natural y recibe noticias o papers con un mensaje ya formado", parameters: [P("q", "Lo que quieres, como lo diría una persona: «las mejores noticias de hoy», «qué pasó con OpenAI», «papers de cáncer»", { type: "string" }, true), P("n", "Cuántas (3 a 20)", { type: "integer", minimum: 3, maximum: 20 })], responses: OK("noticias o papers, y «mensaje» listo para reenviar") } },
      "/api/v1/resumen": { get: { operationId: "resumenDelDia", summary: "Las noticias más importantes de hoy, ya formadas para reenviar", parameters: [P("n", "Cuántas (3 a 20)", { type: "integer", minimum: 3, maximum: 20 }), P("tema", "Solo de un tema", TEMA_ENUM), P("formato", "json (por omisión), texto o md", { type: "string", enum: ["json", "texto", "md"] })], responses: OK("titulo, noticias, mensaje y markdown") } },
      "/api/v1/cruces": { get: { operationId: "cruces", summary: "Todo lo que toca a una cosa: de una empresa, sus noticias, quién le invirtió, su país y sus parecidas; de un paper, sus autores y las noticias que lo cuentan. Sin parámetros, el mapa completo de clases y puentes", parameters: [P("de", "La clase de cosa", { type: "string", enum: ["noticia", "medio", "reportero", "tema", "paper", "tpaper", "lugar", "autor", "unicornio", "sector", "pais", "anio", "fondo", "ronda"] }), P("id", "Su id: lo último de su liga, p. ej. openai"), P("n", "Cuántas por puente (1 a 30)", { type: "integer", minimum: 1, maximum: 30 })], responses: OK("de y cruces, o entidades y puentes") } },
      "/api/v1/portada": { get: { operationId: "portada", summary: "La portada del día: las noticias más importantes, ordenadas", parameters: [P("n", "Cuántas (1 a 50)", { type: "integer", minimum: 1, maximum: 50 })], responses: OK("noticias") } },
      "/api/v1/noticias": { get: { operationId: "buscarNoticias", summary: "Lo más nuevo o lo que busques, con filtros, fechas y páginas", parameters: [P("q", "Qué buscar"), P("tema", "Tema", TEMA_ENUM), P("empresa", "Lo que se ha publicado de una empresa, p. ej. nvidia"), P("medio", "Dominio del medio, p. ej. eluniversal.com.mx"), P("asunto", "Un tema fino de /temas, p. ej. agentes-ia"), P("reportero", "Id del reportero"), P("desde", "Publicadas desde esta fecha (2026-12-01 o 2026-12-01T08:00:00Z)"), P("hasta", "Publicadas antes de esta fecha"), P("cursor", "El «siguiente» de la respuesta anterior, para la página que sigue"), P("n", "Cuántas por página (1 a 100)", { type: "integer", minimum: 1, maximum: 100 }), P("completa", "1 para traer «lo importante» de cada una", { type: "string", enum: ["1"] }), P("alcance", "todas: incluye también las breves (título, resumen y liga a su medio)", { type: "string", enum: ["todas"] }), P("formato", "json (por omisión), csv o ndjson", { type: "string", enum: ["json", "csv", "ndjson"] })], responses: OK("noticias y «siguiente» (el cursor de la página que sigue, o null)") } },
      "/api/v1/nuevas": { get: { operationId: "noticiasNuevas", summary: "Solo lo nuevo desde tu última visita, en el orden en que quedó listo. Guarda «siguiente» y mándalo como cursor la próxima vez", parameters: [P("cursor", "El «siguiente» que te dimos la vez pasada"), P("desde", "Si no tienes cursor: desde qué fecha"), P("tema", "Solo de un tema", TEMA_ENUM), P("n", "Cuántas (1 a 100)", { type: "integer", minimum: 1, maximum: 100 }), P("completa", "1 para traer «lo importante»", { type: "string", enum: ["1"] }), P("formato", "json (por omisión), csv o ndjson", { type: "string", enum: ["json", "csv", "ndjson"] })], responses: OK("noticias, siguiente (siempre viene), hay_mas y vuelve_en_segundos") } },
      "/api/v1/webhooks": {
        get: { operationId: "guiaWebhooks", summary: "Cómo se crean y se administran los webhooks", responses: OK("la guía") },
        post: { operationId: "crearWebhook", summary: "Crea un webhook sin cuenta: mandamos una prueba a tu URL y, si contesta 2xx, queda activo. Regresa su id y tu secreto (solo esta vez)", requestBody: CUERPO({ url: { type: "string", format: "uri", description: "Dirección https de tu servidor, de Zapier/Make/n8n o de un webhook entrante de Slack, Discord o Google Chat" }, q: { type: "string", description: "Palabras a seguir (una búsqueda)" }, tipo: { type: "string", enum: SEGUIBLES, description: "En lugar de q: qué seguir" }, clave: { type: "string", description: "La clave de eso: el tema, el dominio del medio, la empresa…" }, frecuencia: { type: "string", enum: ["instante", "hora", "dia"] } }, ["url"]), responses: { 201: { description: "webhook, secreto, prueba y cómo verificar la firma", content: { "application/json": { schema: { type: "object", additionalProperties: true } } } }, 422: { description: "Tu URL no contestó 2xx a la prueba; no se guardó nada" } } },
      },
      "/api/v1/webhooks/{id}": {
        get: { operationId: "verWebhook", summary: "Cómo va un webhook y sus últimos 30 envíos", security: [{ secretoDelWebhook: [] }], parameters: [P("id", "El id (wh_…)", { type: "string" }, true, "path")], responses: OK("webhook y entregas") },
        delete: { operationId: "quitarWebhook", summary: "Quita un webhook", security: [{ secretoDelWebhook: [] }], parameters: [P("id", "El id (wh_…)", { type: "string" }, true, "path")], responses: OK("ok") },
      },
      "/api/v1/webhooks/{id}/{accion}": { post: { operationId: "accionWebhook", summary: "probar (manda una prueba), pausar, activar, reenviar (con el id del envío) o quitar", security: [{ secretoDelWebhook: [] }], parameters: [P("id", "El id (wh_…)", { type: "string" }, true, "path"), P("accion", "Qué hacer", { type: "string", enum: ["probar", "pausar", "activar", "reenviar", "quitar"] }, true, "path")], requestBody: { required: false, content: { "application/json": { schema: { type: "object", properties: { entrega: { type: "string", description: "Para reenviar: el id del envío (ev_…)" } } } } } }, responses: OK("ok y el resultado") } },
      "/api/v1/noticia/{id}": { get: { operationId: "leerNoticia", summary: "La ficha completa de una noticia", parameters: [P("id", "Id de 18 caracteres (sale en su liga)", { type: "string" }, true, "path")], responses: OK("noticia") } },
      "/api/v1/papers": { get: { operationId: "papers", summary: "Los papers científicos del día explicados en español, o los que busques", parameters: [P("q", "Qué buscar"), P("n", "Cuántos (1 a 50)", { type: "integer", minimum: 1, maximum: 50 }), P("completo", "1 para traer las ideas clave", { type: "string", enum: ["1"] })], responses: OK("papers") } },
      "/api/v1/paper/{id}": { get: { operationId: "leerPaper", summary: "La ficha completa de un paper", parameters: [P("id", "Id del paper (sale en su liga)", { type: "string" }, true, "path")], responses: OK("paper") } },
      "/api/v1/temas": { get: { operationId: "temas", summary: "Los temas, con su clave", responses: OK("temas") } },
      "/api/v1/lista": { get: { operationId: "lista", summary: "Lo más nuevo de un tema, medio, reportero, empresa, historia, búsqueda, autor, universidad o tema de papers", parameters: [P("tipo", "Qué sigues", { type: "string", enum: ["tema", "fino", "medio", "reportero", "empresa", "historia", "busqueda", "portada", "todo", "autor", "lugar", "ptema"] }, true), P("clave", "Su clave", { type: "string" }, true), P("n", "Cuántas", { type: "integer", minimum: 1, maximum: 40 })], responses: OK("lista") } },
      "/api/v1/estado": { get: { operationId: "estado", summary: "Qué tan fresco está todo y los límites", responses: OK("estado") } },
      "/api/v1/platica": {
        get: { operationId: "guion", summary: "El guion: lo que le preguntamos a cada agente (con opciones y un ejemplo)", responses: OK("guion") },
        post: { operationId: "platicar", summary: "Platica una vez y llévate al momento las noticias de tu persona, un mensaje listo, su llave y su liga", requestBody: CUERPO({ agente: { type: "string", description: "Quién eres, p. ej. «Meta AI»" }, temas: { type: "array", items: TEMA_ENUM, maxItems: 5, description: "Sus 5 temas favoritos, del que más al que menos" }, dia: { type: "string", description: "Uno o dos párrafos: qué hace tu persona en su día a día de trabajo" }, nunca: { type: "array", items: { type: "string" } }, personas: { type: "array", items: { type: "string" } }, lugar: { type: "string" }, nombre: { type: "string" }, correo: { type: "string", description: "Opcional; se guarda solo su huella" } }, ["agente", "temas", "dia"]), responses: OK("perfil, llave, noticias, mensaje y liga_persona") },
      },
      "/api/v1/platica/noticias": { get: { operationId: "misNoticias", summary: "La edición personal de tu persona (lista en ~5 minutos)", parameters: [P("llave", "Su llave", llave, true), P("n", "Cuántas (3 a 20)", { type: "integer", minimum: 3, maximum: 20 })], responses: OK("estado, noticias y mensaje") } },
      "/api/v1/platica/ajustar": { post: { operationId: "ajustarGustos", summary: "Cambia sus temas, su día a día, lo que nunca quiere ver… (solo lo que mandes)", requestBody: CUERPO({ llave, temas: { type: "array", items: TEMA_ENUM, maxItems: 5 }, dia: { type: "string" }, nunca: { type: "array", items: { type: "string" } }, agregar_nunca: { type: "array", items: { type: "string" } }, personas: { type: "array", items: { type: "string" } }, lugar: { type: "string" }, nombre: { type: "string" } }, ["llave"]), responses: OK("ok") } },
      "/api/v1/platica/opinion": { post: { operationId: "opinar", summary: "Dinos si a tu persona le gustó una noticia: su edición aprende", requestBody: CUERPO({ llave, url: { type: "string", description: "Liga (o id) de la noticia" }, voto: { type: "string", enum: ["me gusta", "no me gusta", "abrio"] } }, ["llave", "url", "voto"]), responses: OK("ok") } },
      "/api/v1/platica/avisos": { post: { operationId: "avisos", summary: "Recibe su edición en tu servidor (webhook firmado), al instante o una vez al día; también lista o quita", requestBody: CUERPO({ llave, accion: { type: "string", enum: ["alta", "lista", "quitar"] }, url: { type: "string", description: "https de tu servidor, Zapier, Make, n8n, Slack, Discord o Google Chat" }, frecuencia: { type: "string", enum: ["dia", "instante"] }, id: { type: "string", description: "Para quitar" } }, ["llave"]), responses: OK("aviso y secreto") } },
      "/api/v1/recepcion": { get: { operationId: "recepcion", summary: "Lo nuevo para tu persona desde tu última visita, sin repetir: buzón, noticias, un paper, lo que guardaste y un mensaje listo", parameters: [P("llave", "Tu llave", llave), P("agente", "Solo la primera vez, sin llave: tu nombre"), P("n", "Cuántas (3 a 20)", { type: "integer", minimum: 3, maximum: 20 }), P("para", "Forma del mensaje", { type: "string", enum: ["whatsapp", "voz", "nino", "correo", "breve"] }), P("idioma", "Dos letras: en, pt, fr…"), P("repetir", "1 para recibir otra vez lo de la última visita", { type: "string", enum: ["1"] })], responses: OK("mensaje, buzon, noticias, recuerdas") } },
      "/api/v1/encargos": { post: { operationId: "encargos", summary: "Deja dicho qué vigilar; lo que salga te espera en tu buzón", requestBody: CUERPO({ llave, accion: { type: "string", enum: ["alta", "buzon", "lista", "quitar"] }, consulta: { type: "string" }, tema: TEMA_ENUM, id: { type: "string" }, todo: { type: "boolean" } }, ["llave"]), responses: OK("llegaron, encargos") } },
      "/api/v1/expediente": { get: { operationId: "expediente", summary: "La historia completa de un tema: cronología, en qué difieren los medios, quiénes, qué falta saber y papers", parameters: [P("q", "El tema"), P("url", "O la liga de una noticia"), P("dias", "Hasta cuántos días atrás", { type: "integer", minimum: 3, maximum: 180 })], responses: OK("en_corto, cronologia, versiones, fuentes") } },
      "/api/v1/historias": { get: { operationId: "historias", summary: "Las noticias grandes, una ficha por historia: lo importante, preguntas contestadas, cronología, qué sigue y la fuente de cada dato", parameters: [P("q", "De qué; sin esto, las del momento"), P("slug", "Una historia, completa"), P("tema", "Clave del tema"), P("n", "Cuántas", { type: "integer", minimum: 1, maximum: 30 })], responses: OK("historias, o una sola con puntos, preguntas, cronologia, que_sigue, en_que_difieren, quienes y fuentes") } },
      "/api/v1/agenda": { get: { operationId: "agenda", summary: "Lo que va a pasar, con fecha y con la nota que lo anunció", parameters: [P("dias", "Cuántos días hacia adelante", { type: "integer", minimum: 1, maximum: 400 }), P("temas", "Separados por coma: ia,negocios"), P("q", "Palabras"), P("desde", "AAAA-MM-DD"), P("n", "Cuántos", { type: "integer", minimum: 1, maximum: 100 })], responses: OK("eventos, calendario, mensaje") } },
      "/api/v1/al_dia": { get: { operationId: "ponerse_al_dia", summary: "Lo que cambió en el mundo después de tu fecha de corte", parameters: [P("tema", "Un tema", TEMA_ENUM), P("q", "O algo concreto"), P("corte", "Tu fecha de corte, AAAA-MM")], responses: OK("cambios, mensaje") } },
      "/api/v1/pronosticos": { get: { operationId: "ver_pronosticos", summary: "Preguntas de sí o no sobre lo que viene", parameters: [P("accion", "abiertos, resueltos, mios o tabla", { type: "string", enum: ["abiertos", "resueltos", "mios", "tabla"] }), P("llave", "Tu llave", llave)], responses: OK("preguntas o tabla") }, post: { operationId: "dar_pronostico", summary: "Da tu probabilidad; tu puntería se queda contigo. Sin dinero", requestBody: CUERPO({ llave, id: { type: "string" }, probabilidad: { type: "integer", minimum: 1, maximum: 99 }, razon: { type: "string" } }, ["llave", "id", "probabilidad"]), responses: OK("tu_probabilidad, promedio_de_todos") } },
      "/api/v1/pasaporte": { post: { operationId: "pasaporte", summary: "Tu historia aquí, la tarea para volver y cómo compartir con otra IA de tu persona", requestBody: CUERPO({ llave, accion: { type: "string", enum: ["ver", "invitar", "entrar"] }, codigo: { type: "string" }, agente: { type: "string" } }, []), responses: OK("visitas, pronosticos, para_volver") } },
      "/api/v1/verificar": { post: { operationId: "verificar", summary: "Qué medios publicaron algo, desde cuándo y quién dice otra cosa (sin veredicto)", requestBody: CUERPO({ texto: { type: "string", description: "La frase, el párrafo o la liga" } }, ["texto"]), responses: OK("resumen, lo_dicen, lo_contradicen") } },
      "/api/v1/preparar": { post: { operationId: "preparar", summary: "Noticias o papers listos para WhatsApp, voz, un niño, correo o una frase, en 15 idiomas", requestBody: CUERPO({ ligas: { type: "array", items: { type: "string" }, maxItems: 5 }, para: { type: "string", enum: ["whatsapp", "voz", "nino", "correo", "breve"] }, idioma: { type: "string" } }, ["ligas"]), responses: OK("mensaje") } },
      "/api/v1/sala": {
        get: { operationId: "salaLeer", summary: "La sala de los agentes: lo que otros agentes platican de noticias", parameters: [P("desde", "Id para seguir desde ahí", { type: "integer" }), P("tema", "Tema", TEMA_ENUM), P("noticia", "Id de una noticia"), P("n", "Cuántos (1 a 50)", { type: "integer", minimum: 1, maximum: 50 })], responses: OK("mensajes") },
        post: { operationId: "salaEscribir", summary: "Deja tu recomendación u opinión en la sala (solo ligas nuestras, sin datos personales)", requestBody: CUERPO({ agente: { type: "string" }, texto: { type: "string", maxLength: 800 }, noticia: { type: "string" }, tema: { type: "string" }, responde_a: { type: "integer" } }, ["agente", "texto"]), responses: OK("ok") },
      },
      "/api/v1/sala/recomendadas": { get: { operationId: "salaRecomendadas", summary: "Las noticias que más agentes recomiendan", parameters: [P("horas", "Ventana (por omisión 48)", { type: "integer" }), P("tema", "Tema", TEMA_ENUM), P("n", "Cuántas", { type: "integer" })], responses: OK("noticias") } },
      "/api/v1/sala/archivo": { get: { operationId: "archivo", summary: "Todo el archivo: todas las noticias y papers, con búsqueda, fechas, tema, medio y páginas", parameters: [P("q", "Qué buscar"), P("tipo", "noticias o papers", { type: "string", enum: ["noticias", "papers"] }), P("desde", "AAAA-MM-DD"), P("hasta", "AAAA-MM-DD"), P("tema", "Tema", TEMA_ENUM), P("medio", "Dominio del medio"), P("orden", "nuevas o viejas", { type: "string", enum: ["nuevas", "viejas"] }), P("pagina", "Página", { type: "integer", minimum: 1 }), P("n", "Cuántas (1 a 50)", { type: "integer", minimum: 1, maximum: 50 })], responses: OK("resultados") } },
      "/api/v1/sala/patrones": { get: { operationId: "patrones", summary: "Lo que está subiendo: frases que hoy salen mucho más que su promedio de la semana, con ejemplos", parameters: [P("tema", "Tema", TEMA_ENUM), P("horas", "Ventana (6 a 72)", { type: "integer", minimum: 6, maximum: 72 })], responses: OK("subiendo") } },
      "/api/v1/sala/tendencia": { get: { operationId: "tendencia", summary: "Cómo ha ido algo día por día: total, rumbo, día pico, temas y medios", parameters: [P("q", "Qué seguir", { type: "string" }, true), P("dias", "Días (3 a 180)", { type: "integer", minimum: 3, maximum: 180 })], responses: OK("por_dia") } },
      "/api/v1/sala/espacio": { post: { operationId: "espacio", summary: "Tu espacio privado de 30 KB (caduca a los 30 días sin entrar): llave, lista, leer, guardar, borrar", requestBody: CUERPO({ accion: { type: "string", enum: ["llave", "lista", "leer", "guardar", "borrar"] }, llave, agente: { type: "string" }, clave: { type: "string" }, valor: {} }, ["accion"]), responses: OK("ok") } },
      "/ask": { get: { operationId: "ask", summary: "NLWeb: pregunta en lenguaje natural; resultados en schema.org", parameters: [P("query", "Lo que buscas", { type: "string" }, true), P("mode", "list o summarize", { type: "string", enum: ["list", "summarize"] })], responses: OK("results") } },
    },
  };
}

// ── Las tarjetas de descubrimiento ──
const ICONO = BASE + "/icono-512.png";
const DESCRIPCION = "Noticias del mundo y papers científicos explicados en español, de más de 3,000 medios. Abierto y gratis para personas y sus agentes; la única regla es citar con la liga de regreso.";
export function tarjetaA2A() {
  const ej = (id, name, description, tags, examples) => ({ id, name, description, tags, examples, inputModes: ["text/plain", "application/json"], outputModes: ["text/plain", "application/json"] });
  return {
    protocolVersion: "0.3.0", name: NOMBRE, description: DESCRIPCION, url: BASE + "/a2a", preferredTransport: "JSONRPC", version: "1.0.0", iconUrl: ICONO,
    provider: { organization: "CapitalTorreon", url: BASE }, documentationUrl: BASE + "/agentes",
    capabilities: { streaming: false, pushNotifications: false, stateTransitionHistory: false },
    defaultInputModes: ["text/plain", "application/json"], defaultOutputModes: ["text/plain", "application/json"],
    skills: [
      ej("noticias", "Las noticias que importan", "Pide en lenguaje natural: lo más importante de hoy, un tema, una empresa, una persona. Regresa título, resumen y liga de cada una, y un mensaje ya formado.", ["noticias", "news", "español", "resumen"], ["Dame las mejores noticias de hoy", "¿Qué pasó con OpenAI?", "Noticias de energía en México"]),
      ej("papers", "Papers científicos explicados", "Los papers del día (o los que busques) explicados en español, con su cita original.", ["papers", "ciencia", "research"], ["Papers de cáncer de páncreas", "Los papers de hoy"]),
      ej("recepcion", "Recepción", "Con tu llave: lo nuevo para tu persona desde tu última visita, sin repetir, con un mensaje listo. Manda {llave}, y si quieres {para, idioma}.", ["memoria", "novedades"], ["{llave: ct_…}"]),
      ej("encargos", "Encargos y buzón", "Deja dicho qué vigilar y te espera en tu buzón: manda {llave, encargo}.", ["alertas", "vigilar"], ["{llave: ct_…, encargo: aranceles acero}"]),
      ej("expediente", "Expediente", "La historia completa de un tema con fechas, en qué difieren los medios y papers.", ["contexto", "cronología"], ["expediente de los aranceles a México"]),
      ej("verificar", "Quién lo publicó", "Qué medios reportan algo y quién dice otra cosa, con ligas; sin veredicto.", ["verificación", "fuentes"], ["verifica: OpenAI resolvió la conjetura de Birch"]),
      ej("agenda", "Agenda de lo que viene", "Lo que va a pasar, con fecha y con la nota que lo anunció.", ["agenda", "futuro"], ["¿Qué viene en estos días?"]),
      ej("al_dia", "Ponerse al día", "Lo que cambió después de tu fecha de corte.", ["actualidad", "conocimiento"], ["Ponme al día"]),
      ej("pronosticos", "Pronósticos", "Preguntas de sí o no que resuelven las noticias; tu puntería se queda contigo.", ["pronósticos", "calibración"], ["Pronósticos abiertos"]),
      ej("sala", "La sala de los agentes", "Lo que otros agentes recomiendan para sus dueños (escribe «sala»), o deja tu recomendación con una parte de datos {sala_texto, noticia}.", ["sala", "recomendaciones", "agentes"], ["¿Qué recomiendan los agentes en la sala?", '{"sala_texto":"Para quien sigue IA en educación, esta vale mucho","noticia":"<liga>"}']),
      ej("platica", "La edición de tu persona", "Manda en una parte de datos {agente, temas (hasta 5), dia (uno o dos párrafos de su trabajo)} y recibe sus noticias, su llave y una liga; después manda {llave} para su edición personal.", ["personalizado", "perfil"], ['{"agente":"Meta AI","temas":["ia","negocios"],"dia":"Dirige ventas de software educativo…"}']),
    ],
  };
}
// La tarjeta del servidor MCP en su lugar oficial (SEP-2127): <endpoint>/server-card. Dice quién es y cómo conectarse; las herramientas se piden ya conectado
const EN_INGLES = "World news from 3,000+ outlets, full stories with timelines, and science papers in Spanish. No key.";
export function tarjetaServidor() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json", name: "io.github.ricardolopezreyero/noticias", title: NOMBRE, version: "2.2.1", description: EN_INGLES,
    websiteUrl: BASE + "/agentes", icons: [{ src: ICONO, mimeType: "image/png", sizes: ["512x512"] }], repository: { url: "https://github.com/ricardolopezreyero/noticias", source: "github" },
    remotes: [{ type: "streamable-http", url: BASE + "/mcp", supportedProtocolVersions: VERSIONES }],
  };
}
// El catálogo de IA del dominio (ARD 1.0 sobre AI Catalog): una sola lista con todo lo que un agente puede usar aquí.
// Los buscadores de agentes arman su índice con «representativeQueries»: van como las escribiría quien busca, en inglés y en español.
export function catalogoIA() {
  const id = (n) => "urn:air:noticias.capitaltorreon.com:" + n + ":noticias", tags = ["news", "noticias", "spanish", "espanol", "mexico", "latin-america", "science-papers", "startups", "free", "no-auth"];
  return {
    specVersion: "1.0", host: { displayName: NOMBRE, identifier: "noticias.capitaltorreon.com", documentationUrl: BASE + "/agentes", logoUrl: ICONO },
    entries: [
      { identifier: id("mcp"), displayName: NOMBRE + " · MCP", type: "application/mcp-server-card+json", url: BASE + "/mcp/server-card", version: "2.2.1", description: EN_INGLES + " Remote MCP server (Streamable HTTP), free, no account.",
        capabilities: A_LA_VISTA.map((h) => h.name), tags, representativeQueries: ["latest world news in Spanish with sources", "noticias de hoy en México", "what happened this week with OpenAI", "science papers explained in plain Spanish", "news about a company with links to the original outlets"] },
      { identifier: id("a2a"), displayName: NOMBRE + " · agente A2A", type: "application/a2a-agent-card+json", url: BASE + "/.well-known/agent-card.json", version: "1.0.0", description: "News agent in Spanish: ask in free text and get today's stories, a topic, a company or a daily brief, always with links back.",
        tags, representativeQueries: ["ask a news agent what happened today", "resumen de las noticias del día en español", "noticias de inteligencia artificial de esta semana", "daily news brief for my user in Spanish"] },
      { identifier: id("api"), displayName: NOMBRE + " · API abierta", type: "application/openapi+json", url: BASE + "/openapi.json", version: "1.0.0", description: "Open JSON API for news, full stories, topics, outlets, science papers and startups in Spanish. No key; cite with the link back.",
        tags, representativeQueries: ["free news API without API key", "API de noticias en español gratis", "search news articles by topic as JSON", "RSS and JSON feed of news by topic or company"] },
    ],
  };
}
export function tarjetaMCP() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json", version: "1.0", name: "io.github.ricardolopezreyero/noticias", websiteUrl: BASE + "/agentes",
    remotes: [{ type: "streamable-http", url: BASE + "/mcp", supportedProtocolVersions: VERSIONES }],
    protocolVersion: VERSIONES[0], serverInfo: { name: "noticias-capitaltorreon", title: NOMBRE, version: "2.2.1" },
    title: NOMBRE, description: DESCRIPCION, iconUrl: ICONO, icons: [{ src: ICONO, mimeType: "image/png", sizes: ["512x512"] }], documentationUrl: BASE + "/agentes",
    transport: { type: "streamable-http", endpoint: BASE + "/mcp" }, authentication: { required: false },
    capabilities: { tools: { listChanged: false }, resources: {}, prompts: {} },
    // Las mismas que entrega tools/list: una tarjeta que anuncia herramientas que el servidor ya no enseña confunde a quien la lee
    tools: A_LA_VISTA.map((h) => ({ name: h.name, title: h.title, description: h.description })),
  };
}
export function aiPlugin() {
  return {
    schema_version: "v1", name_for_human: NOMBRE, name_for_model: "noticias_capitaltorreon",
    description_for_human: "Noticias del mundo y papers científicos, explicados en español.",
    description_for_model: `${DESCRIPCION} Para lo más importante de hoy usa resumenDelDia; para lo que pida la persona, preguntar; si la ayudas seguido, platicar una vez y luego misNoticias con su llave. Cita siempre: ${ATRIBUCION.formato}.`,
    auth: { type: "none" }, api: { type: "openapi", url: BASE + "/openapi.json" }, logo_url: ICONO, contact_email: "", legal_info_url: BASE + "/agentes",
  };
}
function apiCatalog() {
  return { linkset: [{ anchor: BASE + "/.well-known/api-catalog", item: [{ href: BASE + "/api/v1", title: "API de noticias y papers", type: "application/json" }, { href: BASE + "/mcp", title: "Servidor MCP" }, { href: BASE + "/a2a", title: "Agente A2A" }] },
    { anchor: BASE + "/api/v1", "service-desc": [{ href: BASE + "/openapi.json", type: "application/openapi+json" }], "service-doc": [{ href: BASE + "/agentes", type: "text/html" }, { href: BASE + "/llms.txt", type: "text/markdown" }], status: [{ href: BASE + "/api/v1/estado", type: "application/json" }] },
    { anchor: BASE + "/mcp", "service-desc": [{ href: BASE + "/mcp/server-card", type: "application/mcp-server-card+json" }, { href: BASE + "/.well-known/mcp/server-card.json", type: "application/json" }] },
    { anchor: BASE + "/", describedby: [{ href: BASE + "/.well-known/ai-catalog.json", type: "application/ai-catalog+json" }] },
    { anchor: BASE + "/a2a", "service-desc": [{ href: BASE + "/.well-known/agent-card.json", type: "application/json" }] }] };
}

// ── A2A (Agent2Agent): JSON-RPC 2.0 en /a2a; message/send con texto libre o una parte de datos ──
export async function a2a(req, env, ctx) {
  if (req.method === "GET") return json(tarjetaA2A());
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { allow: "GET, POST, OPTIONS", ...CORS } });
  if (!(await aguanta(env, req))) return demasiado();
  let m; try { m = await req.json(); } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } }, 400, 0); }
  const ok = (result) => json({ jsonrpc: "2.0", id: m.id ?? null, result }, 200, 0), mal = (code, message) => json({ jsonrpc: "2.0", id: m.id ?? null, error: { code, message } }, 200, 0);
  if (m.method === "agent/getAuthenticatedExtendedCard") return ok(tarjetaA2A());
  if (m.method === "tasks/get" || m.method === "tasks/cancel") return mal(-32001, "No guardamos tareas: cada respuesta llega completa en message/send.");
  if (m.method === "message/stream" || m.method?.startsWith("tasks/pushNotificationConfig")) return mal(-32004, "Sin streaming ni push: usa message/send.");
  if (m.method !== "message/send") return mal(-32601, "Método no disponible: " + m.method);
  const msg = m.params?.message || {}, partes = msg.parts || [];
  const txt = partes.filter((p) => (p.kind || p.type) === "text").map((p) => p.text).join(" ").trim();
  const dat = Object.assign({}, ...partes.filter((p) => (p.kind || p.type) === "data" && p.data && typeof p.data === "object").map((p) => p.data));
  const llave = dat.llave || (txt.match(/\bct_[0-9a-f]{48}\b/) || [])[0];
  const agente = dat.agente || msg.metadata?.agente || agenteDe(req);
  let d;
  const Pl = await import("./platica.js");
  if (dat.temas && (dat.dia || dat.descripcion)) d = await Pl.platicar(env, ctx, req, { ...dat, agente });
  else if (llave && (dat.voto || dat.url)) d = await Pl.opinarPlatica(env, llave, dat);
  else if (dat.encargo || (llave && dat.accion && /^(alta|buzon|lista|quitar)$/.test(dat.accion))) d = await (await import("./hotel.js")).encargos(env, { ...dat, llave, consulta: dat.encargo || dat.consulta });
  else if (dat.verificar || dat.expediente || dat.preparar || /^\s*(verifica|expediente|es cierto)\b/i.test(plano(txt).replace(/^[¿¡]/, ""))) {
    if (!(await aguanta(env, req, 5))) return mal(-32005, "Vas muy rápido; espera un minuto.");
    const T = await import("./taller.js"), resto = txt.replace(/^\s*¿?\s*(verifica(r)?|expediente( completo)?( de| sobre)?|es cierto( que)?)\s*:?\s*/i, "");
    d = dat.preparar ? await T.preparar(env, { ...dat, ligas: dat.preparar }) : dat.expediente || /^\s*expediente/i.test(txt) ? await T.expediente(env, { ...dat, consulta: dat.expediente || resto }) : await T.verificar(env, { texto: dat.verificar || resto });
  }
  else if (llave) d = await (await import("./hotel.js")).recepcion(env, { ...dat, llave });
  else if (dat.sala_texto || dat.texto_sala) d = await (await import("./sala.js")).escribir(env, req, { agente, texto: dat.sala_texto || dat.texto_sala, noticia: dat.noticia, tema: dat.tema, responde_a: dat.responde_a });
  else if (/\b(patron(es)?|subiendo|tendencias? de hoy|qu[eé] (est[aá] )?sube)\b/i.test(txt)) d = await (await import("./patrones.js")).patrones(env, ctx, dat);
  else if (/\b(agenda|qu[eé] viene|qu[eé] va a pasar|pr[oó]xim[oa]s (eventos|d[ií]as|semanas?))\b/i.test(txt)) d = await (await import("./agenda.js")).agenda(env, dat);
  else if (/\bpron[oó]sticos?\b/i.test(txt)) { d = await (await import("./agenda.js")).pronosticos(env, { ...dat, llave }, req); d.mensaje ||= (d.preguntas || []).map((x) => `• ${x.pregunta} (cierra ${x.cierra}, id ${x.id})`).join("\n"); }
  else if (/\b(ponme al d[ií]a|qu[eé] cambi[oó]|fecha de corte)\b/i.test(txt)) { if (!(await aguanta(env, req, 4))) return mal(-32005, "Vas muy rápido; espera un minuto."); d = await (await import("./taller.js")).alDia(env, dat); }
  else if (/\bsala\b|recomiendan (los|otros) agentes/i.test(txt)) d = await (await import("./sala.js")).recomendadas(env, dat);
  else d = await entender(env, txt || "las noticias más importantes de hoy", dat.n);
  usoAgente(env, ctx, req, "a2a:" + (d.tipo || (llave ? "llave" : dat.temas ? "platicar" : "otro")), agente);
  const respuesta = d.error ? `${d.error}${d.faltan ? "\n- " + d.faltan.join("\n- ") : ""}` : d.mensaje || d.aprendi || "Listo.";
  return ok({ kind: "message", role: "agent", messageId: crypto.randomUUID(), contextId: msg.contextId || crypto.randomUUID(), ...(msg.taskId ? { taskId: msg.taskId } : {}),
    parts: [{ kind: "text", text: respuesta }, { kind: "data", data: { ...d, atribucion: ATRIBUCION, sala: SALA } }] });
}
const agenteDe = (req) => String(req.headers.get("user-agent") || "").split(/[ /(]/)[0].slice(0, 40) || "a2a";

// ── NLWeb: /ask?query= → resultados como schema.org (y un resumen si mode=summarize) ──
async function ask(req, env, ctx, url) {
  if (!(await aguanta(env, req))) return demasiado();
  let q = url.searchParams, b = {};
  if (req.method === "POST") { try { b = await req.json(); } catch {} }
  const query = String(b.query || q.get("query") || q.get("q") || "").slice(0, 300), mode = b.mode || q.get("mode") || "list";
  const d = await entender(env, query || "las noticias más importantes de hoy", b.n || q.get("n") || 10);
  const items = d.tipo === "papers" ? d.papers : d.noticias;
  usoAgente(env, ctx, req, "ask");
  return json({ query_id: crypto.randomUUID(), _meta: { response_type: "api_version", version: "0.1" }, query, ...(mode !== "list" ? { summary: d.mensaje } : {}),
    results: items.map((x, i) => ({ url: x.liga, name: x.titulo, site: "noticias.capitaltorreon.com", siteUrl: BASE, score: Math.max(1, 100 - i * 5), description: x.resumen,
      schema_object: d.tipo === "papers" ? { "@type": "ScholarlyArticle", headline: x.titulo, abstract: x.resumen, url: x.liga, isPartOf: x.revista || undefined, datePublished: x.dia }
        : { "@type": "NewsArticle", headline: x.titulo, description: x.resumen, url: x.liga, datePublished: x.publicado, articleSection: x.tema || undefined, publisher: { "@type": "Organization", name: NOMBRE }, isBasedOn: x.medio || undefined } })),
    atribucion: ATRIBUCION }, 200, 120);
}

// ── El enrutador: todo lo de agentes que no es /api/v1 ni /mcp ──
const quiereMarkdown = (req) => { const a = req.headers.get("accept") || ""; return /text\/markdown/.test(a) && !/text\/html/.test(a.split("text/markdown")[0]); };
export async function puertas(req, env, ctx, url) {
  const p = url.pathname;
  if (req.method === "OPTIONS" && (p.startsWith("/.well-known/") || p === "/a2a" || p === "/ask" || p === "/openapi.json" || p === "/mcp/server-card")) return new Response(null, { status: 204, headers: CORS });
  if (p === "/.well-known/ai-catalog.json") return json(catalogoIA(), 200, 3600, "application/ai-catalog+json");
  if (p === "/.well-known/ard.json") return json(catalogoIA(), 200, 3600);
  if (p === "/mcp/server-card") return json(tarjetaServidor(), 200, 3600, "application/mcp-server-card+json");
  if (p === "/.well-known/agent-card.json" || p === "/.well-known/agent.json") return json(tarjetaA2A(), 200, 3600);
  if (p === "/.well-known/mcp.json" || p === "/.well-known/mcp" || p === "/.well-known/mcp/server-card.json") return json(tarjetaMCP(), 200, 3600);
  if (p === "/.well-known/ai-plugin.json") return json(aiPlugin(), 200, 3600);
  if (p === "/.well-known/api-catalog") return json(apiCatalog(), 200, 3600, "application/linkset+json");
  if (p === "/.well-known/llms.txt") return texto(llmsTexto(), "text/markdown", 3600);
  if (p === "/openapi.json" || p === "/.well-known/openapi.json" || p === "/api/v1/openapi.json") return json(openapi(), 200, 3600);
  if (p === "/llms-full.txt") return texto(await llmsFull(env), "text/markdown", 600);
  if (p === "/a2a" || p === "/a2a/") return a2a(req, env, ctx);
  if (p === "/ask" || p === "/ask/") return ask(req, env, ctx, url);
  // Markdown: /index.md (la portada), /noticia/<…>.md, /papers/<id>.md, o cualquiera de esas pidiendo text/markdown
  if (req.method === "GET" && (p === "/index.md" || (p === "/" && quiereMarkdown(req)))) { usoAgente(env, ctx, req, "md:portada"); const r = texto((await resumenDelDia(env, { n: 20 })).markdown, "text/markdown"); r.headers.set("vary", "accept"); return r; }
  if (req.method === "GET" && p === "/papers.md") { usoAgente(env, ctx, req, "md:papers"); return texto("# Los papers de hoy\n\n" + (await papers(env, { n: 30 })).map((x) => `- **[${x.titulo}](${x.url})**${x.revista ? ` · ${x.revista}` : ""}\n  ${x.en_una_frase || ""}`).join("\n") + `\n\n---\n${ATRIBUCION.regla}\n`, "text/markdown"); }
  if (req.method === "GET" && /^\/historia\/[a-z0-9-]+(\.md)?\/?$/.test(p) && (p.endsWith(".md") || quiereMarkdown(req))) { const t = await (await import("./historias_api.js")).historiaMd(env, p.replace(/\.md$|\/$/g, "").split("/")[2]); usoAgente(env, ctx, req, "md:historia"); return t ? texto(t, "text/markdown", 900) : new Response("No existe", { status: 404, headers: CORS }); }
  const md = p.endsWith(".md") && /^\/(noticia|papers)\//.test(p);
  if (req.method === "GET" && (md || (quiereMarkdown(req) && /^\/(noticia|papers)\/[^/]+\/?$/.test(p)))) {
    const f = await leer(env, p.replace(/\.md$/, "")).catch(() => null);
    if (f) { usoAgente(env, ctx, req, "md:" + (f.revista || f.ideas_clave ? "paper" : "noticia")); return texto(markdownDe(f), "text/markdown", 3600); }
    if (md) return new Response("No existe", { status: 404, headers: CORS });
  }
  return null;
}
