// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · /api: la página para conectarse a Noticias. Una sola hoja, tres formas:
//   Pide (la API), Recibe (los webhooks) y Conversa (tu IA). Con un probador en vivo y el alta de un webhook ahí mismo
//   (publico/api.js). Lo que promete esta página lo cumplen src/abierto.js, src/ganchos.js y src/webhooks.js.
// ─────────────────────────────────────────────────────────────────────────────
import { pagina, cabeceras, AG_CSS } from "./sitios.js";
import { BASE } from "./abierto.js";
import { TEMAS } from "./fuentes.js";
import { ESPERAS, INTENTOS_MAX } from "./webhooks.js";

const _RLR = "Ricardo López Reyero";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cifra = (n) => Number(n || 0).toLocaleString("es-MX");
const CSS = `<style>
.ap-tres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:6px 0 26px}
.ap-tres a{display:block;background:var(--carta);border:1px solid var(--borde);border-radius:16px;padding:16px 18px;color:var(--tx);text-decoration:none}
.ap-tres a:hover{border-color:var(--borde2)}
.ap-tres b{display:block;font:700 20px/1.2 var(--titulos);margin-bottom:4px}
.ap-tres span{color:var(--su);font-size:14.5px;line-height:1.4;display:block}
.ap-tres code{display:block;margin-top:10px;font-size:12.5px;color:var(--ac);overflow-wrap:anywhere}
.ap-forma{display:flex;flex-wrap:wrap;gap:10px;align-items:end;background:var(--carta);border:1px solid var(--borde);border-radius:16px;padding:14px 16px;margin:8px 0 12px}
.ap-forma label{display:flex;flex-direction:column;gap:5px;font-size:13px;color:var(--te);flex:1 1 150px;min-width:0}
.ap-forma label.ancho{flex:3 1 280px}
.ap-forma input,.ap-forma select{height:42px;border-radius:10px;border:1px solid var(--borde);background:var(--fondo,transparent);color:var(--tx);font:inherit;font-size:16px;padding:0 12px;min-width:0;width:100%}
.ap-forma input:focus,.ap-forma select:focus{outline:2px solid var(--ac);outline-offset:1px}
.ap-forma .boton{height:42px;flex:0 0 auto}
.ap-pre{position:relative}
.ap-pre button{position:absolute;top:8px;right:8px;height:28px;padding:0 10px;border-radius:8px;border:1px solid #2a2f3a;background:#141720;color:#d6dae2;font:inherit;font-size:12px;cursor:pointer}
.ap-pre .ag-pre{margin-top:0;max-height:420px}
.ap-res{white-space:pre-wrap;overflow-wrap:anywhere}
.ap-tabla{width:100%;border-collapse:collapse;margin:8px 0 22px;font-size:14.5px}
.ap-tabla th,.ap-tabla td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--borde);vertical-align:top}
.ap-tabla th{color:var(--te);font-weight:600;font-size:12.5px;text-transform:uppercase;letter-spacing:.05em}
.ap-tabla td:first-child{white-space:nowrap}
.ap-tabla code{color:var(--ac);font-size:13px}
.ap-bien{color:#22c55e;font-weight:600}.ap-mal{color:#f87171;font-weight:600}
.ap-lista{margin:6px 0 22px;padding-left:20px;display:grid;gap:7px;color:var(--su);font-size:15.5px;line-height:1.45}
.ap-lista b{color:var(--tx)}
.s-h2{scroll-margin-top:76px}
.ag-preg li,.ad-nota,.ap-lista li,.ap-tabla td{overflow-wrap:anywhere}
.ag-preg code,.ad-nota code,.ap-lista code,.ap-tabla code{white-space:normal;overflow-wrap:anywhere}
.ag-preg code a{color:inherit}
@media (max-width:760px){.ap-tres{grid-template-columns:1fr}.ap-tabla td:first-child{white-space:normal}.ap-forma .boton{flex:1 1 100%}}
</style>`;
const pre = (t) => `<div class="ap-pre"><button type="button" data-copiar>Copiar</button><pre class="ag-pre">${esc(t)}</pre></div>`;
const horas = (ms) => (ms < 36e5 ? Math.round(ms / 60e3) + " min" : Math.round(ms / 36e5) + " h");

export async function paginaApi(env, claro) {
  const { estado } = await import("./agentes.js"), E = await estado(env).catch(() => null);
  const api = BASE + "/api/v1", temas = Object.entries(TEMAS).filter(([k]) => k !== "otros");
  const ejemploEvento = { id: "ev_600566d34a20d2bdd7e60e95", evento: "noticias.nuevas", creado: "2027-01-04T15:05:00.000Z", webhook: "wh_7d8a0c5d4194a2e7e9f1", sigue: { tipo: "busqueda", clave: "nvidia", nombre: "«nvidia»", url: BASE + "/buscar?q=nvidia" }, total: 1,
    noticias: [{ tipo: "noticia", id: "5c73c370c91198ff02", titulo: "Nvidia libera un agente de IA que convierte código en escenas 3D editables", resumen: "El sistema armó un auto completo en Blender, con chasis y simulación de llantas.", url: BASE + "/noticia/nvidia-libera-un-agente-de-ia-5c73c370c91198ff02", imagen: BASE + "/foto/5c73c370c91198ff02?m=1", tema: "ia", tema_nombre: "Inteligencia artificial", publicado: "2027-01-04T14:58:30.000Z", fuente: { medio: "cnBeta", dominio: "cnbeta.com.tw", url_original: "https://…" }, reportero: null, cita: "Fuente: Noticias CapitalTorreon — https://…" }],
    texto: "1 novedad de «nvidia» · Noticias CapitalTorreon\n• Nvidia libera un agente de IA… — https://…" };
  const cuerpo = `<section class="s-hero"><h1>Conéctate a Noticias</h1>
  <p>El internet de las noticias es muy ruidoso. Aquí ya está revisado, condensado y en español: cada noticia con su resumen, su foto y la liga a quien la publicó. Llévatelo a tu sistema como quieras. Gratis, sin llave y sin registrarte. La única regla: mencionarnos con la liga.</p></section>
  ${E ? `<div class="ag-num"><div><b>${cifra(E.noticias.total)}</b><span>noticias guardadas</span></div><div><b>${cifra(E.noticias.ultimas_24h)}</b><span>en las últimas 24 horas</span></div><div><b>${cifra(E.medios_activos_7_dias)}</b><span>medios esta semana</span></div><div><b>5 min</b><span>cada cuánto se actualiza</span></div></div>` : ""}
  <div class="ap-tres">
    <a href="#pide"><b>Pide</b><span>Tú preguntas cuando quieras: lo último, una búsqueda, un tema, una empresa, un rango de fechas.</span><code>GET /api/v1/noticias</code></a>
    <a href="#webhooks"><b>Recibe</b><span>Nosotros te avisamos: en cuanto sale algo de lo que te importa, llega a tu servidor, a Slack o a Zapier.</span><code>POST /api/v1/webhooks</code></a>
    <a href="/agentes"><b>Conversa</b><span>Tu inteligencia artificial lo usa sola: Claude, ChatGPT, Cursor y cualquier agente.</span><code>${esc(BASE.replace("https://", ""))}/mcp</code></a>
  </div>

  <h2 class="s-h2" id="prueba">Pruébalo aquí</h2>
  <p class="ad-nota">Es la misma API, en vivo. Lo que veas aquí es lo que recibe tu programa.</p>
  <form class="ap-forma" data-api-prueba>
    <label class="ancho">Busca<input name="q" placeholder="nvidia, aranceles, Torreón…" autocomplete="off"></label>
    <label>Tema<select name="tema"><option value="">Todos</option>${temas.map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join("")}</select></label>
    <label>Cuántas<select name="n"><option>3</option><option>10</option><option>50</option></select></label>
    <button class="boton principal" type="submit">Pedir</button>
  </form>
  <div class="ap-pre"><button type="button" data-copiar>Copiar</button><pre class="ag-pre" data-api-url>curl '${esc(api)}/noticias?n=3'</pre></div>
  <div class="ap-pre"><pre class="ag-pre ap-res" data-api-res>Toca «Pedir» para ver la respuesta.</pre></div>

  <h2 class="s-h2" id="pide">1 · Pide: la API</h2>
  <p class="ad-nota">Una dirección y listo. No hay llave ni registro; funciona desde un servidor, desde el navegador (CORS abierto) o desde una hoja de cálculo.</p>
  ${pre(`curl '${api}/noticias?q=nvidia&n=5'`)}
  <table class="ap-tabla"><thead><tr><th>Parámetro</th><th>Qué hace</th></tr></thead><tbody>
    <tr><td><code>q</code></td><td>Palabras a buscar en el título y el resumen.</td></tr>
    <tr><td><code>tema</code></td><td>Uno de los ${temas.length} temas: ${temas.slice(0, 6).map(([k]) => `<code>${esc(k)}</code>`).join(" ")}… La lista completa está en <a href="/api/v1/temas">/api/v1/temas</a>.</td></tr>
    <tr><td><code>empresa</code></td><td>Lo que se ha publicado de una empresa: <code>empresa=nvidia</code>.</td></tr>
    <tr><td><code>medio</code></td><td>Solo de un medio, por su dominio: <code>medio=elpais.com</code>.</td></tr>
    <tr><td><code>asunto</code></td><td>Un tema fino de los que tienen página en <a href="/temas">/temas</a>: <code>asunto=agentes-ia</code>.</td></tr>
    <tr><td><code>desde</code> · <code>hasta</code></td><td>Rango de fechas: <code>2026-12-01</code> o con hora, <code>2026-12-01T08:00:00Z</code>.</td></tr>
    <tr><td><code>n</code></td><td>Cuántas por página, de 1 a 100. Si no lo pones, 20.</td></tr>
    <tr><td><code>cursor</code></td><td>Para la página que sigue: manda el <code>siguiente</code> que te dimos.</td></tr>
    <tr><td><code>completa=1</code></td><td>Agrega <code>lo_importante</code>: los puntos clave de cada nota.</td></tr>
    <tr><td><code>alcance=todas</code></td><td>Incluye también las noticias breves (título, resumen y liga a su medio). Sin esto van solo las que ya tienen nuestra nota.</td></tr>
    <tr><td><code>formato</code></td><td><code>json</code> (el normal), <code>csv</code> para hojas de cálculo o <code>ndjson</code>, una noticia por renglón.</td></tr>
  </tbody></table>
  <h3 class="s-h2" id="paginas">Páginas</h3>
  <p class="ad-nota">Cada respuesta trae <code>siguiente</code>. Mándalo como <code>cursor</code> y recibes la página que sigue; cuando llega vacío, ya no hay más. Así puedes recorrer todo el archivo, desde 2004.</p>
  <h3 class="s-h2" id="nuevas">Solo lo nuevo</h3>
  <p class="ad-nota">Para tener tu copia siempre al día sin bajar nada dos veces: <code>/api/v1/nuevas</code> te da las noticias en el orden en que quedaron listas. Guarda el <code>siguiente</code> y mándalo la próxima vez. Siempre viene, aunque no haya nada nuevo.</p>
  ${pre(`let cursor = null;                        // guárdalo donde quieras
async function loNuevo() {
  const r = await fetch("${api}/nuevas" + (cursor ? "?cursor=" + cursor : ""));
  const d = await r.json();
  for (const n of d.noticias) console.log(n.titulo, n.url);
  cursor = d.siguiente;
  setTimeout(loNuevo, d.hay_mas ? 0 : 300000);   // cada 5 minutos basta
}
loNuevo();`)}
  ${pre(`import requests, time                     # lo mismo en Python
cursor = None
while True:
    d = requests.get("${api}/nuevas", params={"cursor": cursor} if cursor else {}).json()
    for n in d["noticias"]:
        print(n["titulo"], n["url"])
    cursor = d["siguiente"]
    if not d["hay_mas"]:
        time.sleep(300)`)}
  <h3 class="s-h2" id="hoja">Sin programar: en tu hoja de cálculo</h3>
  <p class="ad-nota">En Google Sheets, pega esto en una celda y se llena sola. En Excel: Datos → Desde la web, con la misma dirección.</p>
  ${pre(`=IMPORTDATA("${api}/noticias?q=nvidia&formato=csv")`)}
  <h3 class="s-h2" id="mas">Lo demás que puedes pedir</h3>
  <ul class="ag-preg">
    <li><code><a href="/api/v1/portada">/api/v1/portada</a></code>Lo más importante de este momento.</li>
    <li><code>/api/v1/noticia/&lt;id&gt;</code>Una noticia completa, con sus puntos clave.</li>
    <li><code><a href="/api/v1/lista?tipo=empresa&amp;clave=nvidia">/api/v1/lista?tipo=&amp;clave=</a></code>Lo más nuevo de un tema, medio, reportero, empresa, historia o búsqueda.</li>
    <li><code><a href="/api/v1/historias">/api/v1/historias</a></code>Lo que muchos medios cuentan por separado, junto: qué pasó, en qué no coinciden y qué sigue.</li>
    <li><code><a href="/api/v1/resumen?formato=texto">/api/v1/resumen</a></code>El resumen del día, en texto, Markdown o JSON.</li>
    <li><code><a href="/api/v1/papers">/api/v1/papers</a></code>Los papers de ciencia del día, explicados en español.</li>
    <li><code><a href="/api/v1/estado">/api/v1/estado</a></code>Qué tan al día está todo.</li>
    <li><code><a href="/rss.xml">/rss.xml</a></code>RSS y JSON Feed, también por tema, medio o búsqueda: <code>/rss.xml?q=nvidia</code>.</li>
  </ul>

  <h2 class="s-h2" id="webhooks">2 · Recibe: los webhooks</h2>
  <p class="ad-nota">Dinos a dónde y qué te interesa. Te mandamos una prueba en ese momento y, de ahí en adelante, cada noticia nueva. No necesitas cuenta.</p>
  <form class="ap-forma" data-api-webhook>
    <label class="ancho">Tu URL (https)<input name="url" type="url" required placeholder="https://tu-servidor.com/noticias" autocomplete="off"></label>
    <label>Qué quieres recibir<select name="que"><option value="q">Una búsqueda</option><option value="portada">Lo más importante</option><option value="tema">Un tema</option><option value="empresa">Una empresa</option><option value="medio">Un medio</option><option value="todo">Todas las noticias</option></select></label>
    <label data-de="q">Palabras<input name="q" placeholder="nvidia" autocomplete="off"></label>
    <label data-de="tema" hidden>Tema<select name="tema">${temas.map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join("")}</select></label>
    <label data-de="empresa" hidden>Empresa<input name="empresa" placeholder="nvidia" autocomplete="off"></label>
    <label data-de="medio" hidden>Dominio del medio<input name="medio" placeholder="elpais.com" autocomplete="off"></label>
    <label>Cada cuánto<select name="frecuencia"><option value="instante">En cuanto salga</option><option value="hora">Cada hora</option><option value="dia">Una vez al día</option></select></label>
    <button class="boton principal" type="submit">Crear y mandar una prueba</button>
  </form>
  <div data-api-webhook-res aria-live="polite"></div>
  <p class="ad-nota">O con una llamada:</p>
  ${pre(`curl -X POST ${api}/webhooks \\
  -H 'content-type: application/json' \\
  -d '{"url":"https://tu-servidor.com/noticias","q":"nvidia"}'`)}
  <p class="ad-nota">En lugar de <code>q</code> puedes seguir algo: <code>{"tipo":"tema","clave":"ia"}</code>, <code>{"tipo":"empresa","clave":"nvidia"}</code>, <code>{"tipo":"medio","clave":"elpais.com"}</code>, <code>{"tipo":"portada"}</code> o <code>{"tipo":"todo"}</code>. Con <code>"frecuencia"</code> eliges <code>instante</code>, <code>hora</code> o <code>dia</code>. Te regresamos su <code>id</code> y tu <code>secreto</code>: guárdalo, solo se muestra esa vez.</p>
  <h3 class="s-h2" id="llega">Lo que te llega</h3>
  ${pre(JSON.stringify(ejemploEvento, null, 2))}
  <p class="ad-nota"><b>Slack, Discord y Google Chat:</b> pega la URL de su webhook entrante y las noticias se publican solas en tu canal, ya como texto. <b>Zapier, Make y n8n:</b> usa la URL de su disparador «webhook».</p>
  <h3 class="s-h2" id="promesas">Lo que prometemos</h3>
  <ul class="ap-lista">
    <li><b>Cada noticia te llega una sola vez.</b></li>
    <li><b>Si tu servidor falla, insistimos.</b> El mismo mensaje, con el mismo <code>id</code>, hasta ${INTENTOS_MAX} veces en dos días: a los ${ESPERAS.map(horas).join(", ")}.</li>
    <li><b>Al volver, te pones al día.</b> Te llega lo que se juntó del último día. Lo demás lo tienes en <a href="#nuevas">/api/v1/nuevas</a>.</li>
    <li><b>Todo queda anotado.</b> Puedes ver cada envío, qué contestó tu servidor y volver a mandarlo durante tres días.</li>
    <li><b>Contesta rápido.</b> Tu URL tiene 10 segundos para contestar 200. Lo pesado, hazlo después de contestar.</li>
    <li>Si dos mensajes seguidos nunca llegan, el webhook se pone en pausa. Lo reactivas cuando quieras.</li>
  </ul>
  <h3 class="s-h2" id="firma">Verifica que somos nosotros</h3>
  <p class="ad-nota">Cada envío va firmado con el estándar abierto <a href="https://www.standardwebhooks.com" target="_blank" rel="noopener">Standard Webhooks</a>: tres cabeceras (<code>webhook-id</code>, <code>webhook-timestamp</code>, <code>webhook-signature</code>) y tu secreto. Hay librería para casi cualquier lenguaje.</p>
  ${pre(`import express from "express";
import { Webhook } from "standardwebhooks";        // npm install standardwebhooks
const wh = new Webhook(process.env.NOTICIAS_SECRETO); // whsec_…

express().post("/noticias", express.raw({ type: "application/json" }), (req, res) => {
  let evento;
  try { evento = wh.verify(req.body.toString(), req.headers); }  // si la firma no es nuestra, lanza error
  catch { return res.status(400).end(); }
  res.status(200).end();                                           // contesta primero
  for (const n of evento.noticias) console.log(n.titulo, n.url);
}).listen(3000);`)}
  ${pre(`import base64, hashlib, hmac, time                   # Python, sin librerías

def es_nuestra(secreto: str, cabeceras: dict, cuerpo: bytes) -> bool:
    llave = base64.b64decode(secreto.removeprefix("whsec_"))
    mid, ts = cabeceras["webhook-id"], cabeceras["webhook-timestamp"]
    if abs(time.time() - int(ts)) > 300:               # más de 5 minutos: no
        return False
    firma = base64.b64encode(hmac.new(llave, f"{mid}.{ts}.".encode() + cuerpo, hashlib.sha256).digest()).decode()
    return any(hmac.compare_digest("v1," + firma, f) for f in cabeceras["webhook-signature"].split())`)}
  <h3 class="s-h2" id="administrar">Administrarlo</h3>
  <p class="ad-nota">Con tu secreto en la cabecera <code>Authorization: Bearer whsec_…</code></p>
  <ul class="ag-preg">
    <li><code>GET /api/v1/webhooks/&lt;id&gt;</code>Cómo va y sus últimos 30 envíos: cuándo, cuántas noticias, qué contestó tu servidor y en cuánto tiempo.</li>
    <li><code>POST /api/v1/webhooks/&lt;id&gt;/probar</code>Manda una prueba ahora.</li>
    <li><code>POST /api/v1/webhooks/&lt;id&gt;/reenviar</code>Vuelve a mandar un envío: <code>{"entrega":"ev_…"}</code>.</li>
    <li><code>POST /api/v1/webhooks/&lt;id&gt;/pausar</code>Lo detiene. Con <code>/activar</code> sigue.</li>
    <li><code>DELETE /api/v1/webhooks/&lt;id&gt;</code>Lo quita.</li>
  </ul>

  <h2 class="s-h2" id="reglas">3 · Las reglas del servicio</h2>
  <ul class="ap-lista">
    <li><b>Es gratis y sin llave.</b> Hasta unas 60 peticiones por minuto por dirección IP. Si te pasas, contestamos <code>429</code> y en la cabecera <code>retry-after</code> cuánto esperar.</li>
    <li><b>La versión 1 no se rompe.</b> Podemos agregar campos y rutas; no quitamos ni cambiamos los que ya usas.</li>
    <li><b>Los errores siempre vienen igual:</b> <code>{"error":"qué pasó","codigo":"palabra_fija","guia":"dónde leer"}</code>, con su código HTTP (400, 404, 405, 422 o 429).</li>
    <li><b>Las fechas</b> van en ISO 8601, hora universal: <code>2027-01-04T15:05:00.000Z</code>.</li>
    <li><b>La única regla:</b> al mostrar una noticia, pon «Fuente: Noticias CapitalTorreon» con la liga de esa nota. Cada noticia ya trae ese texto en <code>cita</code>. Los textos van con licencia <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY 4.0</a>; las fotos son de cada medio.</li>
  </ul>

  <h2 class="s-h2" id="puertas">Otras puertas</h2>
  <ul class="ag-preg">
    <li><code><a href="/openapi.json">OpenAPI 3.1</a></code>La especificación completa, para generar tu cliente o importarla en Postman.</li>
    <li><code><a href="/agentes">Para tu IA</a></code>MCP, A2A y lo que hay para agentes.</li>
    <li><code><a href="/agentes/codigo">En tu lenguaje</a></code>Ejemplos listos para correr en Python, JavaScript, Go, Rust, Java y más.</li>
    <li><code><a href="/datos">Datos abiertos</a></code>Unicornios, rondas, inversionistas, papers y medios en CSV y JSON.</li>
    <li><code><a href="/insertar">En tu página</a></code>Un recuadro con las noticias de tu tema, para pegar en tu sitio.</li>
  </ul>
  <script src="/api.js?v=1" defer></script>`;
  return new Response(pagina({ titulo: "API y webhooks de noticias en español, gratis y sin llave · Noticias CapitalTorreon", descripcion: "Conéctate a Noticias: pide noticias ya condensadas y en español con una API sin llave, o recíbelas por webhook en tu servidor, Slack o Zapier. Gratis.", canonica: BASE + "/api", migas: [["API", BASE + "/api"]], claro, cuerpo, cabeza: AG_CSS + CSS,
    ld: { "@context": "https://schema.org", "@type": "WebAPI", name: "API de Noticias CapitalTorreon", description: "Noticias de miles de medios, condensadas y en español. API abierta y webhooks, gratis y sin llave.", url: BASE + "/api", documentation: BASE + "/api", termsOfService: BASE + "/api#reglas", provider: { "@type": "Organization", name: "Noticias CapitalTorreon", url: BASE }, inLanguage: "es", isAccessibleForFree: true } }),
    { headers: { ...cabeceras(), "cache-control": "public, max-age=300" } });
}
