// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Cómo lo hacemos: quién, de dónde salen las noticias, qué hace la inteligencia artificial y cómo se
// corrige un error. Es lo que un lector (y un buscador) necesita para saber si confiar. El aviso de un error se guarda en la base.
// ─────────────────────────────────────────────────────────────────────────────
import { pagina, esc, cifra, cabeceras, BASE, INDEXAR } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE";
export async function paginaCasa(env, url, claro) {
  const n = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM medios WHERE total > 0) AS m, (SELECT COUNT(*) FROM historias_sitio WHERE estado = 'lista') AS h, (SELECT COUNT(*) FROM papers WHERE estado = 'listo') AS p").first().catch(() => ({})) || {};
  const canonica = BASE + "/como-lo-hacemos", de = String(url.searchParams.get("de") || "").slice(0, 300);
  const partes = [
    ["Quiénes somos", `<p>Noticias es un proyecto de CapitalTorreon, hecho en Torreón, Coahuila, México. La idea y la dirección son de Ricardo López Reyero. No es de ningún medio, partido ni gobierno, y no cobra por leer.</p>`],
    ["De dónde salen las noticias", `<p>De lo que publican ${cifra(n.m)} medios de todo el mundo en sus propias páginas y canales abiertos. Cada noticia dice qué medio la publicó, cuándo y quién la firma, y lleva la liga a la nota original. No copiamos la nota completa: para leerla entera vas a su medio, que es quien hizo el trabajo.</p>`],
    ["Qué hace la inteligencia artificial", `<p>Lee las notas, las pasa a español, escribe lo importante en pocas líneas y junta las que cuentan la misma historia. Trabaja solo con lo que dicen las notas. En las páginas de historias, una frase con una cifra que no aparezca en esas notas no se publica.</p><p>Puede equivocarse. Por eso cada dato lleva el nombre del medio y su liga: lo puedes comprobar con un toque.</p>`],
    ["Los papers", `<p>Explicamos en español ${cifra(n.p)} estudios científicos, cada uno con su cita, sus autores y la liga al original. Las ilustraciones son nuestras. Un paper explicado no sustituye al estudio ni es consejo médico.</p>`],
    ["Las fotos", `<p>Las de las noticias son de cada medio y llevan su nombre. Si una es tuya y quieres que la quitemos, avísanos aquí abajo.</p>`],
    ["Qué puedes usar", `<p>Los textos y las ilustraciones que hacemos nosotros se pueden usar libremente. Lo único que pedimos es que nos menciones con la liga de regreso.</p>`],
    ["Si ves un error", `<p>Dinos cuál y dónde. Se revisa contra las notas originales y, si está mal, se corrige.</p>
      <form class="c-error" id="c-error"><label>Página <input name="liga" type="text" maxlength="300" value="${esc(de)}" placeholder="La liga donde está el error"></label><label>Qué está mal <textarea name="texto" rows="4" maxlength="1500" required placeholder="Por ejemplo: la fecha correcta es el 4 de enero"></textarea></label><button class="boton principal" type="submit">Avisar</button><p class="s-cuenta" role="status" hidden></p></form>
      <script>(function(){var f=document.getElementById('c-error');f.addEventListener('submit',function(e){e.preventDefault();var b=f.querySelector('button'),p=f.querySelector('[role=status]');b.disabled=true;fetch('/api/correccion',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({liga:f.liga.value,texto:f.texto.value})}).then(function(r){return r.ok}).catch(function(){return false}).then(function(ok){p.hidden=false;p.textContent=ok?'Gracias. Ya quedó anotado.':'No se pudo mandar. Intenta otra vez en un minuto.';b.disabled=false;if(ok)f.texto.value=''})})})()</script>`],
  ];
  const cuerpo = `<section class="s-hero s-hero-fino"><h1>Cómo lo hacemos</h1><p>De dónde sale cada noticia, qué parte hace la inteligencia artificial y cómo se corrige un error.</p></section>
  <article class="s-ficha c-casa">${partes.map(([t, x]) => `<h2 class="s-h2">${t}</h2>${x}`).join("")}</article>`;
  const ld = { "@context": "https://schema.org", "@type": "AboutPage", "@id": canonica, url: canonica, name: "Cómo lo hacemos", inLanguage: "es-MX", about: { "@id": BASE + "/#casa" }, mainEntity: { "@type": "NewsMediaOrganization", "@id": BASE + "/#casa", name: "Noticias CapitalTorreon", url: BASE + "/", logo: BASE + "/icono-512.png", publishingPrinciples: canonica, correctionsPolicy: canonica, ownershipFundingInfo: canonica, founder: { "@type": "Person", name: "Ricardo López Reyero" }, foundingLocation: { "@type": "Place", name: "Torreón, Coahuila, México" }, sameAs: ["https://capitaltorreon.com", "https://github.com/ricardolopezreyero/noticias"] } };
  return new Response(pagina({ titulo: "Cómo lo hacemos: de dónde salen las noticias y quién las hace · Noticias CapitalTorreon", descripcion: "Quiénes somos, de dónde sale cada noticia, qué parte hace la inteligencia artificial, de quién son las fotos y cómo avisar de un error.", canonica, robots: INDEXAR, migas: [["Cómo lo hacemos", canonica]], claro, cuerpo, ld }), { headers: cabeceras() });
}
export async function guardarCorreccion(env, c) {
  const texto = String(c?.texto || "").replace(/[\u0000-\u0008]/g, "").trim().slice(0, 1500), liga = String(c?.liga || "").trim().slice(0, 300);
  if (texto.length < 6) return false;
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM correcciones WHERE creado > ?").bind(Date.now() - 864e5).first(); if ((n?.n || 0) > 300) return false;
  await env.DB.prepare("INSERT INTO correcciones (liga, texto, creado) VALUES (?, ?, ?)").bind(liga, texto, Date.now()).run(); return true;
}
