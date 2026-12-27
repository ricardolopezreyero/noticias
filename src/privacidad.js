// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Privacidad: qué se guarda, para qué, por cuánto tiempo y cómo borrarlo. En palabras de todos los días, y con los
// controles aquí mismo (los mismos de Ajustes → Gustos). Si cambia lo que se guarda en src/uso.js o src/lectura.js, cambia aquí.
// ─────────────────────────────────────────────────────────────────────────────
import { pagina, cabeceras, BASE, INDEXAR } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE";
export function paginaPrivacidad(claro) {
  const canonica = BASE + "/privacidad";
  const partes = [
    ["Qué guardamos cuando lees", `<p>Qué noticias abres, cuánto tiempo pasas leyéndolas, hasta dónde bajas, qué botones tocas y qué buscas. También de qué página llegaste, tu país y tu ciudad aproximados, y el tipo de equipo y navegador.</p><p>En las páginas del sitio no guardamos tu dirección IP. En la app sí, junto con tu compañía de internet y tu código postal aproximado, para detectar abusos y separar a las personas de los robots.</p><p>Si entras con tu cuenta, guardamos también tu nombre y tu correo, para que tus gustos te sigan a todos tus equipos.</p>`],
    ["Para qué lo usamos", `<p>Para ordenar las noticias a tu medida: lo que terminas de leer sube y lo que cierras luego luego baja, aunque no pongas ni un corazón. Y para arreglar lo que no funciona.</p><p>De lo que lees sacamos etiquetas: tus temas, las empresas y los medios que sigues, desde qué ángulo lees (dinero, tecnología, vida pública, lo práctico), si prefieres las buenas noticias y a qué ritmo lees. Las ves en la app, en «Lo que voy aprendiendo de ti», y ahí las borras. No deducimos ni guardamos tu postura política, tu religión ni tu salud.</p><p>Siempre dejamos entrar noticias de otros temas, para que no te quedes encerrado en lo mismo.</p>`],
    ["Lo que no hacemos", `<p>No vendemos tus datos, no ponemos anuncios y no grabamos tu pantalla. Solo se guarda lo que tú nos mandas: tus búsquedas, tus gustos o un aviso de error.</p>`],
    ["Quién más interviene", `<p>Usamos servicios de otras empresas para alojar el sitio, para el login con Google, para el tipo de letra y para la inteligencia artificial. A la inteligencia artificial le pasamos tus gustos y los títulos de lo que te interesó, sin tu nombre ni tu correo.</p>`],
    ["Si te apuntas con tu correo", `<p>Guardamos tu correo, lo que pediste recibir y si abriste alguna liga del correo, para mandarte lo que sirve. No te llega nada hasta que lo confirmas desde tu buzón. Cada correo trae cómo cambiar lo que recibes o quitarte con un toque. Si nunca confirmas, tu correo se borra a los 30 días.</p>`],
    ["Cuánto tiempo", `<p>El detalle de lo que lees y tocas se borra a los 400 días. Se conservan el registro de cada visita, tus búsquedas y lo que guardas o quitas. Puedes borrar lo aprendido cuando quieras.</p>`],
    ["Tú decides", `<p>Apaga el aprendizaje o borra lo que ya sabemos de lo que lees. Vale para este equipo y, si entraste con tu cuenta, para todos los tuyos.</p>
      <div class="v-mando"><label class="palanca"><input type="checkbox" id="v-aprende" checked disabled><i></i><span class="oculto">Aprender de lo que leo</span></label><b>Aprender de lo que leo</b><button type="button" class="boton" id="v-borra" disabled>Borrar lo aprendido</button></div><p class="s-cuenta" id="v-dice" role="status">Revisando…</p>
      <p>Si tu navegador pide no ser seguido (con «Global Privacy Control» o «Do Not Track»), en las páginas del sitio no guardamos lo que lees. Para pedir que borremos todo lo de tu cuenta, escríbelo en <a href="/como-lo-hacemos#c-error">este formulario</a>.</p>
      <script>${CONTROL_JS}</script>`],
  ];
  const cuerpo = `<section class="s-hero s-hero-fino"><h1>Privacidad</h1><p>Qué guardamos de lo que lees, para qué sirve y cómo borrarlo.</p></section>
  <article class="s-ficha c-casa">${partes.map(([t, x]) => `<h2 class="s-h2">${t}</h2>${x}`).join("")}<p class="s-cuenta">Al día: 27 de diciembre de 2026.</p></article>`;
  const ld = { "@context": "https://schema.org", "@type": "WebPage", "@id": canonica, url: canonica, name: "Privacidad", inLanguage: "es-MX", about: { "@id": BASE + "/#casa" }, dateModified: "2026-12-27" };
  return new Response(pagina({ titulo: "Privacidad: qué guardamos y cómo borrarlo · Noticias CapitalTorreon", descripcion: "Qué guardamos de lo que lees en Noticias, para qué se usa, por cuánto tiempo y cómo apagarlo o borrarlo.", canonica, robots: INDEXAR, migas: [["Privacidad", canonica]], claro, cuerpo, ld }), { headers: cabeceras() });
}

const CONTROL_JS = `(function(){var a=document.getElementById('v-aprende'),b=document.getElementById('v-borra'),d=document.getElementById('v-dice'),seguro=0;
function lee(k,x){try{var v=localStorage.getItem(k);return v?JSON.parse(v):x}catch(e){return x}}
function cab(){var h={'content-type':'application/json','x-equipo':lee('noticias_equipo','')};try{var p=localStorage.getItem('ct_sesion')||'',c=p&&JSON.parse(atob(p.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(c&&c.exp>Date.now()/1000)h.authorization='Bearer '+p}catch(e){}return h}
function pinta(r,dice){a.checked=r.aprende;a.disabled=b.disabled=false;try{localStorage.setItem('noticias_no_aprender',r.aprende?'0':'1')}catch(e){}d.textContent=dice||(!r.aprende?'Está apagado: no aprendemos de lo que lees.':r.leidas?'Hasta hoy has leído '+r.leidas+(r.leidas===1?' noticia.':' noticias.'):'Todavía no hay nada tuyo guardado.')}
function pide(x,dice){return fetch('/api/retrato',x?{method:'POST',headers:cab(),body:JSON.stringify(x)}:{headers:cab()}).then(function(r){return r.json()}).then(function(r){if(r.error)throw 0;pinta(r,dice)}).catch(function(){if(x)d.textContent='No se pudo guardar. Intenta otra vez.';else pinta({aprende:!lee('noticias_no_aprender',0),leidas:0})})}
a.onchange=function(){pide({aprende:a.checked},a.checked?'Listo: aprendemos de lo que lees.':'Listo: ya no aprendemos de lo que lees.')};
b.onclick=function(){if(Date.now()-seguro>6000){seguro=Date.now();b.textContent='Toca otra vez para borrar';setTimeout(function(){b.textContent='Borrar lo aprendido'},6000);return}seguro=0;b.textContent='Borrar lo aprendido';pide({olvida:'todo'},'Listo: borramos lo aprendido.')};
addEventListener('load',function(){pide()})})()`;
