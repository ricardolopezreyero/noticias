// RLR · Ricardo López Reyero · El pie de todas las páginas: cambia según lo que se está leyendo (una persona, un paper, una startup…) y
// según si ya se entró. La página se guarda igual para todos, así que trae las dos versiones y un renglón de JavaScript escoge
import { TEMAS } from "./fuentes.js";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ── A dónde se puede ir ── [emoji, nombre, para qué sirve, liga]
const V = {
  historias: ["📚", "Historias", "Cada tema grande, completo y en orden", "/historias"],
  temas: ["🧭", "Temas", "Escoge de qué quieres leer", "/temas"],
  medios: ["🗞️", "Medios", "Lo nuevo de cada periódico y revista", "/medios"],
  reporteros: ["✍️", "Reporteros", "Quién escribe y qué ha publicado", "/reporteros"],
  personas: ["👤", "Personas", "Todo lo que se publica de cada una", "/personas"],
  empresas: ["🏢", "Empresas", "Cada una con todas sus noticias", "/empresas"],
  torreon: ["🌵", "Nuevas en Torreón", "Las empresas que abrieron este año", "/empresas-nuevas-torreon"],
  papers: ["🔬", "Papers", "La ciencia del día, explicada en español", "/papers"],
  papersMx: ["🇲🇽", "Ciencia de México", "Papers de la UNAM, el IPN, el Tec y más", "/papers/mexico"],
  papersTemas: ["🧪", "Papers por tema", "Del cerebro al espacio", "/papers/temas"],
  papersLugares: ["🏛️", "Universidades", "Qué investiga cada una", "/papers/lugares"],
  papersArchivo: ["🗂️", "Archivo de papers", "Todos los días anteriores", "/papers/archivo"],
  unicornios: ["🦄", "Unicornios", "Las empresas de mil millones de dólares", "/unicornios"],
  uniMonitor: ["📈", "Unicornios en números", "Países, sectores y años en gráficas", "/unicornios/monitor"],
  reportes: ["📑", "Reportes de inversión", "Lo que cuentan los fondos", "/unicornios/reportes"],
  capital: ["💰", "Capital", "Los fondos que más unicornios han encontrado", "/capital"],
  paises: ["🌎", "Países", "Noticias, startups y ciencia de cada uno", "/paises"],
  linea: ["⏳", "Línea del tiempo", "Recorre las noticias hacia atrás", "/linea-del-tiempo"],
  lienzo: ["🖼️", "Lienzo", "Miles de noticias en una sola vista", "/lienzo"],
  dia: ["📅", "Por día", "Qué pasó en una fecha", "/dia"],
  semana: ["📊", "La semana en datos", "Lo más importante, en números", "/semana"],
  agenda: ["🗓️", "Agenda", "Lo que viene en los próximos meses", "/agenda"],
  top: ["🏆", "Top 2026", "Las 10 noticias del año", "/2026"],
  coahuila: ["🌵", "Coahuila 2026", "Las 10 noticias del estado", "/coahuila-2026"],
  datos: ["💾", "Datos abiertos", "Descárgalos gratis en CSV", "/datos"],
  insertar: ["🧩", "Ponlo en tu página", "Cuadros que se actualizan solos", "/insertar"],
  ia: ["🤖", "Para tu IA", "Conecta tu asistente a las noticias", "/agentes"],
  api: ["⚙️", "API y webhooks", "Gratis y sin llave", "/api"],
  como: ["🔎", "Cómo lo hacemos", "De dónde sale cada noticia", "/como-lo-hacemos"],
  numeros: ["🔢", "Los números, a la vista", "Todo lo que hay aquí adentro", "/monitor"],
  cruces: ["🔗", "Cómo se une todo", "", "/cruces"], gracias: ["🙌", "Quienes nos traen lectores", "", "/gracias"], manifiesto: ["📜", "Manifiesto", "En qué creemos", "/manifiesto"],
  ads: ["📣", "Ads", "", "/ads"], privacidad: ["🔒", "Privacidad", "", "/privacidad"],
};

// ── Las categorías de cada mundo ── [emoji, nombre, liga]
const EMOJI = { tecnologia: "📱", ia: "🤖", ciencia: "🔬", espacio: "🚀", negocios: "💼", bitcoin: "🪙", mexico: "🇲🇽", mundo: "🌍", salud: "💊", energia: "⚡", educacion: "✏️", deportes: "⚽", cultura: "🎭", autos: "🚗", juegos: "🕹️", otros: "✨" };
const deNoticias = { titulo: "Noticias por tema", todas: "/temas", l: Object.entries(TEMAS).map(([k, v]) => [EMOJI[k] || "📰", v, "/temas/" + k]) };
const dePapers = { titulo: "Papers por tema", todas: "/papers/temas", l: [["🧠", "Cerebro", "neurociencia"], ["🎗️", "Cáncer", "cancer"], ["🫀", "Corazón", "corazon"], ["🧘", "Salud mental", "salud-mental"], ["🧬", "Genética", "genetica"], ["🥗", "Nutrición", "nutricion"], ["🔭", "Astronomía", "astronomia"], ["⚛️", "Física cuántica", "fisica-cuantica"], ["🤖", "IA", "ia"], ["🦾", "Robótica", "robotica"], ["🌦️", "Clima", "clima"], ["🌊", "Océanos", "oceanos"], ["🌱", "Ecología", "ecologia"], ["🦕", "Evolución", "evolucion"], ["🔋", "Baterías", "baterias"], ["⚗️", "Química", "quimica"]].map(([e, n, k]) => [e, n, "/papers/temas/" + k]) };
const deStartups = { titulo: "Startups por sector", todas: "/unicornios", l: [["🤖", "IA", "ia"], ["🗄️", "Software", "software-empresarial"], ["💳", "Fintech y pagos", "fintech-y-pagos"], ["🪙", "Cripto", "cripto-y-blockchain"], ["🧬", "Salud", "salud-y-biotecnologia"], ["⚡", "Clima y energía", "clima-y-energia"], ["🚀", "Espacio y defensa", "espacio-y-defensa"], ["🦾", "Robótica", "robotica-y-manufactura"], ["💾", "Chips", "chips-y-hardware"], ["🛡️", "Ciberseguridad", "ciberseguridad"], ["🚗", "Movilidad", "movilidad-y-autos"], ["🛍️", "Comercio", "comercio-y-consumo"], ["✏️", "Educación", "educacion"], ["🏗️", "Inmobiliario", "inmobiliario-y-construccion"], ["📦", "Logística", "logistica"], ["🎬", "Entretenimiento", "medios-y-entretenimiento"]].map(([e, n, k]) => [e, n, "/unicornios/sector/" + k]) };

// ── Qué sigue según dónde está ── (sobra una por si ya está parado en alguna)
const TIPOS = [
  ["persona", /^\/personas/, "Sigue conociendo a quien hace noticia", "personas coahuila empresas reporteros historias medios"],
  ["paper", /^\/papers/, "Sigue con la ciencia", "papers papersMx papersTemas papersLugares papersArchivo unicornios"],
  ["startup", /^\/unicornios/, "Sigue con las startups", "unicornios capital uniMonitor reportes empresas paises"],
  ["capital", /^\/capital/, "Sigue el dinero", "capital unicornios reportes uniMonitor empresas paises"],
  ["empresa", /^\/empresas/, "Sigue con las empresas", "empresas torreon unicornios capital personas historias"],
  ["medio", /^\/(medios|reporteros)/, "Sigue a quien lo cuenta", "medios reporteros historias temas personas dia"],
  ["tema", /^\/(temas|paises|cruces)/, "Sigue explorando", "historias temas paises papers unicornios linea"],
  ["fecha", /^\/(dia|semana|agenda|2026|coahuila-2026)/, "Sigue moviéndote en el tiempo", "top coahuila semana agenda dia linea"],
  ["herramienta", /^\/(datos|insertar|api|agentes|gracias|ads)/, "Llévate las noticias contigo", "api insertar datos ia como numeros"],
  ["noticia", /^\/(noticia|historias?)(\/|$)/, "Sigue leyendo", "historias linea agenda papers temas dia"],
  ["casa", /./, "Por dónde empezar", "historias papers unicornios personas lienzo temas"],
];
export const tipoDePie = (ruta) => TIPOS.find((t) => t[1].test(ruta));
const CATEGORIAS = { paper: dePapers, startup: deStartups, capital: deStartups };

// ── El sitio completo, en orden ──
const MAPA = [["Leer", "historias dia agenda semana top linea lienzo"], ["Explorar", "temas medios reporteros personas paises cruces"], ["Negocios y ciencia", "empresas torreon unicornios capital papers papersMx"], ["Para llevar", "datos insertar ia api"], ["La casa", "como numeros gracias manifiesto ads privacidad"]];
const TUYO = [["⭐", "Para ti", "/"], ["👤", "Personas que sigues", "/?ver=personas"], ["❤️", "Guardadas", "/?ver=guardadas"], ["🔔", "Notificaciones", "/notificaciones"], ["🎯", "Ajustar mis gustos", "/?ajustes=gustos"]];

const PIE_JS = `(function(){var p=document.currentScript.previousElementSibling,s=0;try{var t=localStorage.getItem("ct_sesion");s=!!t&&JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).exp>Date.now()/1e3}catch(e){}if(s){p.classList.add("con-cuenta");p.querySelector(".pie-mapa").open=true}
var b=p.querySelector("[data-entrar]");b.onclick=function(){function va(){window.LoginCT&&LoginCT.entrar?LoginCT.entrar():location.href="/"}if(window.LoginCT)return va();b.disabled=true;var l=document.createElement("script");l.src="https://login.capitaltorreon.com/login.js";l.dataset.prefs="noticias_ajustes";l.onload=va;l.onerror=va;document.head.append(l)}})()`;

// grupo: las categorías propias de esa página (en una persona, las demás personas): { titulo, todas, l: [[emoji o HTML, nombre, liga]] }
export function pie(ruta, grupo) {
  const aqui = (u) => (u === ruta ? ' aria-current="page"' : ""), [tipo, , titulo, siguen] = tipoDePie(ruta), g = grupo?.l?.length ? grupo : CATEGORIAS[tipo] || deNoticias;
  const cartas = siguen.split(" ").map((k) => V[k]).filter((v) => v[3] !== ruta).slice(0, 4);
  return `<footer class="s-pie" data-pie="${tipo}"><div class="pie-ancho">
<div class="pie-arriba">
<section class="pie-sigue" aria-labelledby="pie-s"><h2 id="pie-s">${titulo}</h2><ul>${cartas.map(([e, n, d, u]) => `<li><a href="${u}"><i aria-hidden="true">${e}</i><span><b>${n}</b><small>${d}</small></span></a></li>`).join("")}</ul></section>
<div class="pie-tu"><section class="pie-entra" aria-labelledby="pie-e"><h2 id="pie-e">Hazlas tuyas</h2><p>Entra gratis y arma tus noticias: tus temas, las personas que sigues y lo que guardas.</p><button type="button" class="boton principal" data-entrar>Entrar con Google</button></section>
<nav class="pie-tuyo" aria-labelledby="pie-t"><h2 id="pie-t">Lo tuyo</h2><ul>${TUYO.map(([e, n, u]) => `<li><a href="${u}"${aqui(u)}><i aria-hidden="true">${e}</i>${n}</a></li>`).join("")}</ul></nav>
<section class="cinco" aria-label="Las 5 noticias del día por correo"><form class="cinco-f" data-cinco novalidate><div><b>Las 5 noticias del día, en tu correo</b><small>Gratis, sin cuenta y se quita con un toque.</small></div><p><input type="email" name="correo" autocomplete="email" inputmode="email" placeholder="tu@correo.com" aria-label="Tu correo" required><input class="av-miel" name="sitio" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="boton">Recibirlas</button></p></form></section></div>
</div>
<nav class="pie-temas" aria-labelledby="pie-c"><div class="pie-tit"><h2 id="pie-c">${esc(g.titulo)}</h2><a href="${g.todas}">${g.ver || "Ver todos"}</a></div><ul class="n${g.l.length}">${g.l.map(([e, n, u]) => `<li><a href="${esc(u)}"${aqui(u)}><i aria-hidden="true">${e}</i><span>${esc(n)}</span></a></li>`).join("")}</ul></nav>
<details class="pie-mapa"><summary>Todo el sitio</summary><div>${MAPA.map(([t, ks]) => `<nav aria-label="${t}"><h3>${t}</h3><ul>${ks.split(" ").map((k) => `<li><a href="${V[k][3]}"${aqui(V[k][3])}><i aria-hidden="true">${V[k][0]}</i>${V[k][1]}</a></li>`).join("")}</ul></nav>`).join("")}</div></details>
<div class="pie-cierre"><p>Todas las noticias, juntas. <span>Cada una te lleva a su medio.</span></p><a class="pie-nombre" href="/" aria-label="Noticias CapitalTorreon, inicio"><b>Noticias</b> <span>CapitalTorreon</span></a></div>
</div></footer><script>${PIE_JS}</script>`;
}
