/* RLR · Ricardo López Reyero · Noticias · CapitalTorreon */
(() => {
  "use strict";
  const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218;
  const $ = (s, r = document) => r.querySelector(s);
  const crea = (etq, clase, texto) => { const e = document.createElement(etq); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; };
  const SVG = {
    flecha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
    corazon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    menos: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg>',
    compartir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/></svg>',
  };
  const TINTES = { tecnologia: "#27406b", ia: "#4a2f73", ciencia: "#1f5a52", espacio: "#2b2f6e", negocios: "#5a4a1f", bitcoin: "#6b4413", mexico: "#1f5a35", mundo: "#234a63", salud: "#5a2440", energia: "#3d5a1f", educacion: "#23506b", deportes: "#6b2a22", cultura: "#5a2a5f", autos: "#3a4150", juegos: "#3a2a6b", otros: "#2f3440" };
  const SELLOS = { buena: "Buena noticia", mala: "Mala noticia" };
  const FASES = { saliendo: "Saliendo a buscar", buscando: "Buscando lo mejor para ti", leyendo: "Leyendo y escogiendo", ampliando: "Buscando por más lados", puliendo: "Dejando listo lo importante" };
  const IDEAS = ["Inteligencia artificial", "Robots", "Espacio", "Bitcoin", "Energía limpia", "Autos eléctricos", "Salud y longevidad", "Startups", "Educación", "Ping pong", "Torreón y La Laguna", "Videojuegos", "Cine y series", "Solo buenas noticias", "Nada de política"];

  const guarda = { lee(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, pon(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const EQUIPO = (() => { let e = guarda.lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36); guarda.pon("noticias_equipo", e); } return e; })();
  let ajustes = Object.assign({ tono: "buena", temas: [], ver: "", saludo: false, visitas: 0, invitoApp: false, invitoAvisos: false }, guarda.lee("noticias_ajustes", {}));
  if (ajustes.guardadas) { ajustes.ver = "guardadas"; delete ajustes.guardadas; }
  if (!["", "personas", "guardadas"].includes(ajustes.ver)) ajustes.ver = "";
  const ponAjustes = () => guarda.pon("noticias_ajustes", ajustes);

  // RLR · lo que trae la dirección: de un aviso (sus tres noticias, o la sección Personas) o de abrir la app
  const PIDE = new URLSearchParams(location.search);
  const HOY = (PIDE.get("hoy") || "").split(".").filter((x) => /^[0-9a-f]{18}$/.test(x)).slice(0, 3);
  if (HOY.length) ajustes.ver = "";
  if (["personas", "guardadas"].includes(PIDE.get("ver"))) ajustes.ver = PIDE.get("ver");
  if (PIDE.get("ajustes")) ajustes._abrir = PIDE.get("ajustes");
  if (location.search) history.replaceState(history.state, "", "/");
  ajustes.visitas = (ajustes.visitas || 0) + 1; ponAjustes();
  const COMO_APP = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ANDROID = /Android/i.test(navigator.userAgent);
  const IOS = !ANDROID && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

  const E = { fichas: [], porId: new Map(), desde: 0, sigue: true, cargando: false, serie: 0, t0: 0, yo: null, vistos: new Set(), cola: [], paraTiVisto: 0, buscando: false, finLocal: 0, total: 300, abierta: null, autoBusca: false, hoy: HOY };
  const feed = $("#feed"), fin = $("#fin");

  // RLR · hablar con la casa
  async function api(ruta, datos, vivo) {
    const h = { "x-equipo": EQUIPO };
    const pase = window.LoginCT && LoginCT.pase && LoginCT.pase();
    if (pase) h.authorization = "Bearer " + pase;
    const o = datos === undefined ? { headers: h } : { method: "POST", headers: Object.assign(h, { "content-type": "application/json" }), body: JSON.stringify(datos), keepalive: !!vivo };
    const r = await fetch("/api/" + ruta, o);
    if (!r.ok) throw new Error("api " + r.status);
    return r.json();
  }

  let relojAviso = 0;
  function aviso(texto, accion, alTocar) {
    const a = $("#aviso"); a.textContent = texto;
    if (accion) { const b = crea("button", "", accion); b.type = "button"; b.onclick = () => { a.hidden = true; alTocar(); }; a.append(b); }
    a.hidden = false; a.style.animation = "none"; void a.offsetWidth; a.style.animation = "";
    clearTimeout(relojAviso); relojAviso = setTimeout(() => { a.hidden = true; }, accion ? 6500 : 3200);
  }

  function hace(t) {
    const m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return "ahora"; if (m < 60) return "hace " + m + " min";
    const h = Math.round(m / 60); if (h < 24) return "hace " + h + " h";
    const d = Math.round(h / 24); return d === 1 ? "ayer" : "hace " + d + " días";
  }

  function metaDe(f, cont) {
    cont.textContent = "";
    if (f.hoy) cont.append(crea("span", "hoy", "En tu resumen"));
    cont.append(crea("b", "", f.f), crea("i", "", "·"), crea("span", "", hace(f.p)));
    const tema = (f.persona && !f.foto ? "" : f.por) || (!f.persona && f.tema !== "otros" && E.yo && E.yo.temas[f.tema]);
    if (tema) cont.append(crea("i", "", "·"), crea("span", tema === f.por ? "por" : "", tema));
    if (f.medios > 1) cont.append(crea("i", "", "·"), crea("span", "", f.medios + " medios"));
  }

  function fotoDe(f, perezosa) {
    const caja = crea("div", "foto");
    const sinFoto = () => { caja.classList.add("sin"); caja.style.setProperty("--tinte", TINTES[f.tema] || TINTES.otros); caja.querySelector("img")?.remove(); if (!caja.querySelector("span")) caja.prepend(crea("span", "", f.persona ? f.por.split(" · ")[0] : (E.yo && E.yo.temas[f.tema]) || "Noticias")); };
    if (f.foto) {
      const img = new Image(); img.alt = ""; img.decoding = "async"; if (perezosa) img.loading = "lazy";
      img.onload = () => { if (img.naturalWidth < 80) sinFoto(); else img.classList.add("ya"); };
      img.onerror = sinFoto; img.src = "/foto/" + f.id; caja.append(img);
    } else sinFoto();
    if (SELLOS[f.tono]) { const s = crea("span", "sello"); s.append(crea("i", "punto " + f.tono), SELLOS[f.tono]); caja.append(s); }
    if (f.pts) { const p = crea("span", "pts" + (f.pts >= 85 ? " alto" : "")); p.title = "Puntaje para ti: " + f.pts + " de 100"; p.append(crea("b", "", String(f.pts)), " pts"); caja.append(p); }
    return caja;
  }

  // RLR · una tarjeta
  // Tocar una tarjeta lleva directo a la nota en su medio, y eso enseña qué le interesa
  function anotarClic(f) {
    if (!E.vistos.has(f.id)) E.vistos.add(f.id);
    f.visto = 1; feed.querySelector('[data-id="' + f.id + '"]')?.classList.add("vista");
    api("clic", { id: f.id }, true).catch(() => {});
  }

  function tarjeta(f, k, entra) {
    const a = crea("article", "ficha" + (f.visto ? " vista" : "") + (f.hoy ? " hoy" : "") + (f.persona ? " persona" : "") + (entra ? " entra" : ""));
    a.dataset.id = f.id;
    if (f.foto && k % 7 === 0) a.classList.add("grande");
    if (entra) a.style.animationDelay = Math.min(k, 8) * 45 + "ms";
    const cuerpo = crea("div", "cuerpo"), meta = crea("div", "meta"); metaDe(f, meta);
    const pie = crea("div", "pie");
    const boton = (clase, svg, titulo, fn) => { const b = crea("button", "icono " + clase); b.type = "button"; b.innerHTML = svg; b.title = titulo; b.setAttribute("aria-label", titulo); b.onclick = (ev) => { ev.stopPropagation(); fn(b); }; return b; };
    const leer = crea("button", "leer"); leer.type = "button"; leer.textContent = "Lo importante"; leer.title = "Leer lo importante aquí mismo"; leer.onclick = (ev) => { ev.stopPropagation(); abrir(f.id); };
    const gusta = boton("gusta" + (f.voto > 0 ? " on" : ""), SVG.corazon, "Guardar", () => votar(f, f.voto > 0 ? 0 : 1));
    if (/(^|\.)news\.google\.com\//.test(f.u.replace(/^https?:\/\//, ""))) leer.hidden = true;
    pie.append(leer, crea("span", "esp"), gusta, boton("", SVG.menos, "Menos así", () => votar(f, -1)), boton("", SVG.compartir, "Compartir", () => compartir(f)));
    const liga = crea("a", "", f.t); liga.href = f.u; liga.target = "_blank"; liga.rel = "noopener";
    liga.onclick = (ev) => { ev.stopPropagation(); anotarClic(f); };
    const h = crea("h2"); h.append(liga);
    cuerpo.append(meta, h); if (f.r) cuerpo.append(crea("p", "", f.r)); cuerpo.append(pie);
    a.append(fotoDe(f, k > 2), cuerpo);
    a.onclick = (ev) => { if (ev.target.closest("a,button")) return; liga.click(); };
    ojo.observe(a);
    return a;
  }

  function esqueletos(n) { const fr = document.createDocumentFragment(); for (let i = 0; i < n; i++) { const h = crea("div", "hueso"); h.append(crea("i", "h1"), crea("i", "h2"), crea("i", "h3"), crea("i", "h4")); fr.append(h); } return fr; }

  function vacio() {
    const v = crea("div", "vacio"), boton = (t, fn) => { const b = crea("button", "boton principal", t); b.type = "button"; b.onclick = fn; v.append(b); };
    if (ajustes.ver === "personas") {
      const hay = !!(E.yo && E.yo.seguidas && E.yo.seguidas.length);
      v.append(crea("h2", "", hay ? "Todavía no sale nada nuevo" : "Sigue a quien te importa"), crea("p", "", hay ? "En cuanto se publique algo de ellas, aparece aquí y te llega al instante." : "Escribe su nombre y te llega todo lo que se publique de esa persona."));
      boton(hay ? "Seguir a alguien más" : "Seguir a alguien", () => abrirAjustes("personas"));
    } else if (ajustes.ver === "guardadas") {
      v.append(crea("h2", "", "Aún no guardas ninguna"), crea("p", "", "Toca el corazón de una noticia y aquí se queda."));
    } else {
      v.append(crea("h2", "", E.buscando ? "Ya salimos a buscar" : "Nada por aquí todavía"), crea("p", "", E.buscando ? "En unos segundos empiezan a llegar tus noticias." : "Toca Recargar y salimos a buscar lo mejor para ti."));
      if (!E.buscando) boton("Recargar", recargar);
    }
    feed.replaceChildren(v);
  }

  function consulta(desde, t0) {
    const q = new URLSearchParams({ desde, t0 });
    if (ajustes.ver === "guardadas") q.set("guardadas", "1");
    else if (ajustes.ver === "personas") q.set("personas", "1");
    else { if (ajustes.tono) q.set("tono", ajustes.tono); if (ajustes.temas.length) q.set("temas", ajustes.temas.join(",")); if (!desde && E.hoy.length) q.set("hoy", E.hoy.join(".")); }
    return "feed?" + q;
  }

  // RLR · traer el feed: desde arriba o la página que sigue
  async function cargar(deNuevo) {
    if (!deNuevo && (E.cargando || !E.sigue)) return;
    const serie = deNuevo ? ++E.serie : E.serie;
    if (deNuevo) { E.desde = 0; E.t0 = Date.now(); E.sigue = true; E.fichas = []; E.porId.clear(); fin.hidden = true; feed.replaceChildren(esqueletos(6)); }
    E.cargando = true;
    try {
      const r = await api(consulta(E.desde, E.t0));
      if (serie !== E.serie) return;
      if (deNuevo) feed.replaceChildren();
      const nuevas = r.fichas.filter((f) => !E.porId.has(f.id));
      const base = E.fichas.length;
      nuevas.forEach((f, i) => { E.porId.set(f.id, f); E.fichas.push(f); feed.append(tarjeta(f, base + i, true)); });
      E.desde += 12; E.sigue = r.sigue;
      if (!E.fichas.length) vacio();
      fin.hidden = E.sigue || !E.fichas.length;
      if (!fin.hidden) fin.textContent = ajustes.ver === "guardadas" ? "Eso es todo lo que has guardado." : ajustes.ver === "personas" ? "Eso es todo lo que ha salido de ellas." : "Llegaste al final. Toca Recargar y salimos por más.";
      if (deNuevo && !E.fichas.length && !ajustes.ver && !E.buscando && !E.autoBusca && !ajustes.temas.length) { E.autoBusca = true; recargar(); }
      if (deNuevo && ajustes.ver === "personas" && E.yo && E.yo.nuevasPersonas) { E.yo.nuevasPersonas = 0; pintarCuentaPersonas(); }
    } catch { if (serie === E.serie && deNuevo) { vacio(); aviso("No pude traer las noticias. Revisa tu conexión."); } }
    finally { if (serie === E.serie) E.cargando = false; }
  }

  // Lo recién encontrado entra arriba sin mover lo que ya se está leyendo
  async function traerNuevas() {
    if (ajustes.ver || E.cargando) return;
    try {
      const r = await api(consulta(0, Date.now()));
      const nuevas = r.fichas.filter((f) => !E.porId.has(f.id));
      if (!nuevas.length) return;
      feed.querySelector(".vacio")?.remove();
      feed.querySelectorAll(".hueso").forEach((h) => h.remove());
      const fr = document.createDocumentFragment();
      nuevas.forEach((f, i) => { E.porId.set(f.id, f); fr.append(tarjeta(f, i === 0 && !E.fichas.length ? 0 : 1 + i, true)); });
      E.fichas = nuevas.concat(E.fichas); E.desde += nuevas.length;
      feed.prepend(fr);
    } catch {}
  }

  // RLR · lo que ya pasó frente a los ojos se anota para no repetirlo
  const ojo = new IntersectionObserver((entradas) => {
    for (const en of entradas) {
      const id = en.target.dataset.id;
      if (en.isIntersecting && en.intersectionRatio >= 0.6) { if (!E.vistos.has(id)) en.target._t = setTimeout(() => { E.vistos.add(id); E.cola.push(id); ojo.unobserve(en.target); }, 1300); }
      else clearTimeout(en.target._t);
    }
  }, { threshold: [0, 0.6] });
  function mandarVistos(vivo) { if (!E.cola.length) return; const ids = E.cola.splice(0, 40); api("vistas", { ids }, vivo).catch(() => {}); }
  setInterval(() => mandarVistos(false), 6000);
  addEventListener("pagehide", () => mandarVistos(true));
  document.addEventListener("visibilitychange", () => { if (document.hidden) mandarVistos(true); });

  new IntersectionObserver((en) => { if (en[0].isIntersecting) cargar(false); }, { rootMargin: "1200px 0px" }).observe($("#centinela"));

  function pintarCuentaPersonas() {
    const n = (E.yo && E.yo.nuevasPersonas) || 0, el = $("#n-personas");
    el.hidden = !n || ajustes.ver === "personas"; el.textContent = n > 9 ? "9+" : String(n);
  }

  async function votar(f, v) {
    const antes = f.voto; f.voto = v;
    const carta = feed.querySelector('[data-id="' + f.id + '"]');
    carta?.querySelector(".gusta")?.classList.toggle("on", v > 0);
    if (E.abierta === f.id) pintarVotoLector(f);
    if (v < 0) {
      if (E.abierta === f.id) cerrarLector();
      if (carta) { carta.classList.add("sale"); setTimeout(() => carta.remove(), 280); }
      E.fichas = E.fichas.filter((x) => x.id !== f.id);
      aviso("Listo, verás menos como esta.", "Deshacer", () => { f.voto = antes; api("voto", { id: f.id, voto: antes }).catch(() => {}); E.porId.delete(f.id); cargar(true); });
    } else if (v > 0) aviso("Guardada. Verás más como esta.");
    try { await api("voto", { id: f.id, voto: v }); } catch { aviso("No se pudo guardar. Intenta otra vez."); }
  }

  async function compartir(f) {
    try {
      if (navigator.share) await navigator.share({ title: f.t, text: f.t, url: f.u });
      else { await navigator.clipboard.writeText(f.u); aviso("Liga copiada."); }
    } catch {}
  }

  // RLR · el lector: lo importante de una noticia
  const lector = $("#lector");
  function pintarVotoLector(f) { const b = $("#l-gusta"); b.classList.toggle("on", f.voto > 0); b.querySelector("span").textContent = f.voto > 0 ? "Guardada" : "Guardar"; }
  async function abrir(id, sinHistoria) {
    const f = E.porId.get(id); if (!f) return;
    E.abierta = id;
    const foto = $("#l-foto"), img = $("#l-img");
    foto.hidden = !f.foto; if (f.foto) { img.onerror = () => { foto.hidden = true; }; img.src = "/foto/" + f.id; }
    metaDe(f, $("#l-meta"));
    $("#l-titulo").textContent = f.t; $("#l-resumen").textContent = f.r || "";
    $("#l-dato").hidden = true; $("#l-porque").hidden = true;
    const liga = $("#l-liga"); liga.href = f.u; liga.firstChild.textContent = "Leer la nota completa en " + f.f; liga.onclick = () => anotarClic(f);
    pintarVotoLector(f);
    const puntos = $("#l-puntos"); puntos.replaceChildren(...[92, 100, 84, 96].map((w) => { const li = crea("li", "hueso-l"); li.style.width = w + "%"; return li; }));
    const k = E.fichas.findIndex((x) => x.id === id); $("#l-sig").hidden = k < 0 || k >= E.fichas.length - 1;
    if (!lector.open) { lector.showModal(); if (!sinHistoria) history.pushState({ lector: 1 }, ""); }
    lector.querySelector("article").scrollTop = 0;
    if (!E.vistos.has(id)) { E.vistos.add(id); E.cola.push(id); }
    feed.querySelector('[data-id="' + id + '"]')?.classList.add("vista");
    try {
      const n = f.nota || (f.nota = await api("nota/" + id));
      if (E.abierta !== id) return;
      puntos.replaceChildren(...n.puntos.map((p) => crea("li", "", p)));
      if (n.dato) { $("#l-dato").textContent = n.dato; $("#l-dato").hidden = false; }
      if (n.porque) { $("#l-porque").querySelector("span").textContent = n.porque; $("#l-porque").hidden = false; }
    } catch {
      if (E.abierta !== id) return;
      puntos.replaceChildren(crea("li", "nota", "No pude sacar lo importante de esta nota. Ábrela completa con el botón de abajo."));
    }
  }
  function cerrarLector() { if (!lector.open) return; if (history.state && history.state.lector) history.back(); else lector.close(); }
  lector.addEventListener("close", () => { E.abierta = null; $("#l-img").removeAttribute("src"); });
  lector.addEventListener("cancel", (ev) => { ev.preventDefault(); cerrarLector(); });
  lector.addEventListener("click", (ev) => { if (ev.target === lector) cerrarLector(); });
  addEventListener("popstate", () => { if (lector.open) lector.close(); });
  lector.querySelector("[data-cerrar]").onclick = cerrarLector;
  function vecina(paso) { const k = E.fichas.findIndex((x) => x.id === E.abierta); const f = E.fichas[k + paso]; if (f) abrir(f.id, true); if (k + paso >= E.fichas.length - 3) cargar(false); }
  $("#l-sig").onclick = () => vecina(1);
  $("#l-gusta").onclick = () => { const f = E.porId.get(E.abierta); if (f) votar(f, f.voto > 0 ? 0 : 1); };
  $("#l-menos").onclick = () => { const f = E.porId.get(E.abierta); if (f) votar(f, -1); };
  $("#l-compartir").onclick = () => { const f = E.porId.get(E.abierta); if (f) compartir(f); };

  // RLR · la búsqueda de cinco minutos
  const busca = $("#busca"), btnRecargar = $("#recargar"), pildora = $("#nuevas");
  let relojSondeo = 0;
  const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const arriba = () => scrollY < 140 && !lector.open && !$("#ajustes").open && !ajustes.ver;
  function altoCabeza() { document.documentElement.style.setProperty("--alto-cabeza", $("#cabeza").offsetHeight + "px"); }

  function pintarBusca(e) {
    const antes = E.buscando; E.buscando = !!e.activa;
    busca.hidden = !e.activa; btnRecargar.classList.toggle("gira", !!e.activa);
    if (e.activa) {
      E.finLocal = Date.now() + e.restante * 1000; E.total = e.total || 300;
      $("#busca-fase").textContent = FASES[e.fase] || FASES.buscando;
      $("#busca-cifras").textContent = e.revisadas ? e.revisadas.toLocaleString("es-MX") + " revisadas · " + e.paraTi.toLocaleString("es-MX") + " para ti" : "";
      if (e.paraTi > E.paraTiVisto) { E.paraTiVisto = e.paraTi; if (arriba()) traerNuevas(); else pildora.hidden = false; }
    } else if (antes) {
      const n = Math.max(0, e.paraTi || 0);
      aviso(n ? "Listo: encontré " + n.toLocaleString("es-MX") + " noticias para ti." : "Listo. Por ahora no hay nada nuevo.");
      if (arriba()) traerNuevas(); else if (n) pildora.hidden = false;
    }
    if (antes !== E.buscando) { altoCabeza(); if (feed.querySelector(".vacio")) vacio(); }
  }
  setInterval(() => {
    if (!E.buscando) return;
    const s = Math.max(0, (E.finLocal - Date.now()) / 1000);
    $("#busca-reloj").textContent = s > 0.5 ? mmss(s) : "0:00";
    $("#busca-avance").style.width = Math.min(100, 100 - (s / E.total) * 100) + "%";
  }, 500);
  async function sondear() {
    clearTimeout(relojSondeo);
    try { const e = await api("busqueda"); pintarBusca(e); if (e.activa) relojSondeo = setTimeout(sondear, 2500); }
    catch { relojSondeo = setTimeout(sondear, 6000); }
  }
  async function recargar() {
    if (ajustes.ver) { ajustes.ver = ""; aplicar(); }
    if (E.buscando) { aviso("Ya estoy buscando. Las noticias van llegando solas."); return; }
    btnRecargar.classList.add("gira");
    try {
      const e = await api("recargar", {});
      if (e.tope) { btnRecargar.classList.remove("gira"); aviso("Hoy ya buscamos muchas veces. Mañana salimos por más."); return; }
      E.paraTiVisto = 0; $("#busca-avance").style.width = "0%"; pintarBusca(e); sondear();
    } catch { btnRecargar.classList.remove("gira"); aviso("No pude salir a buscar. Intenta otra vez."); }
  }
  btnRecargar.onclick = recargar;
  $("#detener").onclick = async () => { try { await api("detener", {}); } catch {} E.buscando = false; busca.hidden = true; btnRecargar.classList.remove("gira"); clearTimeout(relojSondeo); altoCabeza(); traerNuevas(); };
  pildora.onclick = () => { pildora.hidden = true; scrollTo({ top: 0, behavior: "smooth" }); cargar(true); };

  // RLR · filtros: buenas, todas, malas y temas; se quedan como la persona los dejó
  function pintarFiltros() {
    document.querySelectorAll("#secciones [data-ver]").forEach((b) => { const on = b.dataset.ver === ajustes.ver; b.classList.toggle("on", on); b.setAttribute("aria-current", on ? "page" : "false"); });
    $("#filtros").hidden = !!ajustes.ver;
    document.querySelectorAll(".tonos button").forEach((b) => b.classList.toggle("on", b.dataset.tono === ajustes.tono));
    const nav = $("#temas"); nav.replaceChildren();
    const chip = (texto, activo, fn) => { const b = crea("button", activo ? "on" : "", texto); b.type = "button"; b.setAttribute("aria-pressed", activo ? "true" : "false"); b.onclick = fn; nav.append(b); };
    chip("Todo", !ajustes.temas.length, () => { ajustes.temas = []; aplicar(); });
    const temas = (E.yo && E.yo.temas) || {};
    for (const k of Object.keys(temas)) { if (k === "otros") continue; chip(temas[k], ajustes.temas.includes(k), () => { ajustes.temas = ajustes.temas.includes(k) ? ajustes.temas.filter((x) => x !== k) : ajustes.temas.concat(k); aplicar(); }); }
    pintarCuentaPersonas(); altoCabeza();
  }
  function aplicar() { E.hoy = []; ponAjustes(); pintarFiltros(); pildora.hidden = true; scrollTo({ top: 0 }); cargar(true); }
  document.querySelectorAll(".tonos button").forEach((b) => { b.onclick = () => { ajustes.tono = b.dataset.tono; aplicar(); }; });
  document.querySelectorAll("#secciones [data-ver]").forEach((b) => { b.onclick = () => { if (ajustes.ver === b.dataset.ver) { scrollTo({ top: 0, behavior: "smooth" }); return; } ajustes.ver = b.dataset.ver; aplicar(); }; });

  // RLR · ajustes: Gustos · Personas · Avisos · App, en una sola hoja que recuerda dónde se quedó
  const hoja = $("#ajustes"), texto = $("#g-texto");
  function panel(p) {
    if (!["gustos", "personas", "avisos", "app"].includes(p)) p = "gustos";
    hoja.querySelectorAll(".a-pestanas button").forEach((b) => { const on = b.dataset.p === p; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    hoja.querySelectorAll(".a-panel").forEach((x) => { x.hidden = x.dataset.panel !== p; });
    ajustes.panel = p; ponAjustes();
    if (p === "personas") pintarPersonas();
    if (p === "avisos") pintarAvisos();
    if (p === "app") pintarApp();
  }
  function abrirAjustes(p) {
    texto.value = (E.yo && E.yo.gustos) || ""; $("#g-casa").hidden = !(E.yo && E.yo.propio);
    panel(p || ajustes.panel || "gustos");
    if (!hoja.open) hoja.showModal();
    if (matchMedia("(min-width:700px)").matches) { if ((p || ajustes.panel) === "personas") $("#p-nombre").focus(); else if (!p || p === "gustos") texto.focus(); }
  }
  document.querySelectorAll("[data-ajustes]").forEach((b) => { b.onclick = () => abrirAjustes(); });
  hoja.querySelectorAll(".a-pestanas button").forEach((b) => { b.onclick = () => panel(b.dataset.p); });
  hoja.querySelector("[data-cerrar]").onclick = () => hoja.close();
  hoja.addEventListener("click", (ev) => { if (ev.target === hoja) hoja.close(); });
  $("#g-ideas").append(...IDEAS.map((t) => { const b = crea("button", "", t); b.type = "button"; b.onclick = () => { const v = texto.value.trim(); texto.value = v ? v.replace(/[.,;\s]+$/, "") + ", " + t.toLowerCase() : t; b.remove(); }; return b; }));
  async function guardarGustos(valor) {
    const b = $("#g-guardar"), rotulo = b.textContent; b.disabled = true; b.textContent = "Guardando…";
    try {
      const r = await api("gustos", { gustos: valor });
      E.yo = Object.assign(E.yo || {}, { propio: r.propio, gustos: r.gustos, resumen: r.resumen });
      hoja.close(); ajustes.saludo = true; ajustes.ver = ""; ponAjustes(); pintarFiltros();
      E.paraTiVisto = 0; $("#busca-avance").style.width = "0%";
      if (r.busqueda && r.busqueda.activa) { pintarBusca(r.busqueda); sondear(); aviso("Anotado. Ya salí a buscar lo que te gusta."); } else aviso("Anotado.");
      scrollTo({ top: 0 }); cargar(true);
    } catch { aviso("No se pudo guardar. Intenta otra vez."); }
    finally { b.disabled = false; b.textContent = rotulo; }
  }
  $("#g-forma").addEventListener("submit", (ev) => { ev.preventDefault(); guardarGustos(texto.value.trim()); });
  $("#g-casa").onclick = () => guardarGustos("");

  // RLR · personas que sigue
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function iniciales(n) { const p = n.split(" ").filter(Boolean); return ((p[0] || "")[0] + ((p[1] || "")[0] || "")).toUpperCase(); }
  function pintarPersonas() {
    const lista = $("#p-lista"), gente = (E.yo && E.yo.seguidas) || [];
    lista.replaceChildren(...gente.map((s) => {
      const li = crea("li"); li.append(crea("span", "ini", iniciales(s.nombre)), crea("b", "", s.nombre));
      const q = crea("button"); q.type = "button"; q.innerHTML = X; q.title = "Dejar de seguir"; q.setAttribute("aria-label", "Dejar de seguir a " + s.nombre);
      q.onclick = async () => { li.style.opacity = ".4"; try { const r = await api("personas", { quitar: s.clave }); E.yo.seguidas = r.seguidas; E.yo.nuevasPersonas = r.nuevasPersonas; pintarPersonas(); pintarCuentaPersonas(); if (ajustes.ver === "personas") cargar(true); } catch { li.style.opacity = ""; aviso("No se pudo. Intenta otra vez."); } };
      li.append(q); return li;
    }));
    if (!gente.length) lista.append(crea("li", "vacia", "Aún no sigues a nadie"));
    $("#p-pie").hidden = !gente.length;
    $("#p-cuenta").textContent = gente.length + (gente.length === 1 ? " persona" : " personas") + " de " + ((E.yo && E.yo.topeSeguidas) || 25);
  }
  $("#p-forma").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const campo = $("#p-nombre"), nombre = campo.value.trim(), b = $("#p-seguir");
    if (nombre.split(/\s+/).length < 2) { aviso("Escribe nombre y apellido."); campo.focus(); return; }
    b.disabled = true; b.textContent = "Buscando…";
    try {
      const r = await api("personas", { nombre });
      if (r.error === "nombre") aviso("Escribe nombre y apellido.");
      else if (r.error === "tope") aviso("Ya sigues al máximo de personas.");
      else {
        campo.value = ""; E.yo.seguidas = r.seguidas; E.yo.nuevasPersonas = r.nuevasPersonas; pintarPersonas(); pintarCuentaPersonas();
        const corto = nombre.split(/\s+/)[0];
        aviso(r.encontradas ? "Listo. Encontré " + r.encontradas + (r.encontradas === 1 ? " noticia" : " noticias") + " de " + corto + "." : "Listo. En cuanto salga algo de " + corto + ", te llega.");
        if (ajustes.ver === "personas") cargar(true);
      }
    } catch { aviso("No se pudo. Intenta otra vez."); }
    finally { b.disabled = false; b.textContent = "Seguir"; }
  });
  $("#p-ver").onclick = () => { hoja.close(); ajustes.ver = "personas"; aplicar(); };

  // RLR · avisos: el resumen de dos horas y lo de las personas, en este equipo
  const PUEDE_AVISAR = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const aHora = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const aMin = (v) => { const [h, m] = String(v || "").split(":").map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null; };
  const zona = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } };
  const llaveDe = (b) => { const s = atob(b.replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
  let registro = null;
  async function registrar() {
    if (!("serviceWorker" in navigator)) return null;
    try { registro = await navigator.serviceWorker.register("/sw.js", { scope: "/" }); caches.open("noticias-equipo").then((c) => c.put("/equipo", new Response(EQUIPO))).catch(() => {}); } catch { registro = null; }
    return registro;
  }
  async function suscripcion() { if (!PUEDE_AVISAR) return null; const r = registro || (await navigator.serviceWorker.ready); return r.pushManager.getSubscription().catch(() => null); }
  function horasTexto(a) { return aHora(a.hora1) + " y a las " + aHora(a.hora2); }

  async function pintarAvisos() {
    const a = (E.yo && E.yo.avisos) || { resumen: 1, personas: 1, hora1: 480, hora2: 1140 };
    const hero = $("#av-hero"), filas = $("#av-filas"), nota = $("#av-nota"), btn = $("#av-activar");
    const sub = await suscripcion();
    btn.hidden = false; btn.disabled = false;
    if (sub && Notification.permission === "granted") {
      hero.hidden = true; filas.hidden = false;
      $("#av-resumen").checked = !!a.resumen; $("#av-personas").checked = !!a.personas;
      $("#av-h1").value = aHora(a.hora1); $("#av-h2").value = aHora(a.hora2);
      $("#av-horas").classList.toggle("apagado", !a.resumen);
      return;
    }
    hero.hidden = false; filas.hidden = true;
    nota.textContent = "A las " + horasTexto(a) + ". Y al instante si sale algo de las personas que sigues.";
    btn.textContent = "Activar avisos"; btn.onclick = activarAvisos;
    if (IOS && !COMO_APP) { nota.textContent = "En iPhone los avisos llegan a la app. Instálala primero en tu pantalla de inicio; toma diez segundos."; btn.textContent = "Ver cómo instalarla"; btn.onclick = () => panel("app"); }
    else if (!PUEDE_AVISAR) { nota.textContent = "Este navegador no recibe avisos. Ábrela en Chrome, Edge o Safari."; btn.hidden = true; }
    else if (Notification.permission === "denied") { nota.textContent = "Los avisos están bloqueados para esta página. Permítelos en los ajustes del navegador y vuelve aquí."; btn.hidden = true; }
  }

  async function activarAvisos() {
    const btn = $("#av-activar"); btn.disabled = true; btn.textContent = "Activando…";
    try {
      if (!E.yo || !E.yo.llave) throw new Error("llave");
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") { aviso(permiso === "denied" ? "Quedaron bloqueados. Se pueden permitir en los ajustes del navegador." : "Cuando quieras, aquí los activas."); return; }
      const r = registro || (await registrar()) || (await navigator.serviceWorker.ready);
      let sub = await r.pushManager.getSubscription();
      if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llaveDe(E.yo.llave) });
      const a = E.yo.avisos || {};
      const res = await api("avisos", { sub: sub.toJSON(), zona: zona(), hora1: a.hora1 ?? 480, hora2: a.hora2 ?? 1140, resumen: 1, personas: 1 });
      E.yo.avisos = res.avisos; ajustes.avisos = res.avisos; ponAjustes(); guarda.pon("noticias_avisos_aqui", true);
      aviso("Listo. Te llegan a las " + horasTexto(res.avisos) + ".");
    } catch { aviso("No pude activar los avisos en este equipo. Intenta otra vez."); }
    finally { btn.disabled = false; pintarAvisos(); }
  }

  let relojAvisos = 0;
  function guardarAvisos() {
    const h1 = aMin($("#av-h1").value), h2 = aMin($("#av-h2").value);
    const c = { resumen: $("#av-resumen").checked ? 1 : 0, personas: $("#av-personas").checked ? 1 : 0, zona: zona() };
    if (h1 != null) c.hora1 = h1; if (h2 != null) c.hora2 = h2;
    $("#av-horas").classList.toggle("apagado", !c.resumen);
    E.yo.avisos = Object.assign(E.yo.avisos || {}, c);
    clearTimeout(relojAvisos);
    relojAvisos = setTimeout(async () => { try { const r = await api("avisos", c); E.yo.avisos = r.avisos; ajustes.avisos = r.avisos; ponAjustes(); aviso(c.resumen ? "Guardado. Tus noticias llegan a las " + horasTexto(r.avisos) + "." : "Guardado."); } catch { aviso("No se pudo guardar. Intenta otra vez."); } }, 700);
  }
  ["#av-resumen", "#av-personas", "#av-h1", "#av-h2"].forEach((s) => $(s).addEventListener("change", guardarAvisos));
  $("#av-apagar").onclick = async () => {
    const sub = await suscripcion();
    guarda.pon("noticias_avisos_aqui", false);
    if (sub) { const punto = sub.endpoint; await sub.unsubscribe().catch(() => {}); api("avisos", { baja: punto }).catch(() => {}); }
    aviso("Listo. Este equipo ya no recibe avisos."); pintarAvisos();
  };
  $("#av-probar").onclick = async () => {
    const b = $("#av-probar"); b.disabled = true;
    try { const r = await api("avisos/prueba", {}); aviso(r.tope ? "Por hoy ya van muchas pruebas." : r.ok ? "Enviado. Revisa tus avisos." : "No llegó. Apaga y vuelve a activar los avisos."); }
    catch { aviso("No se pudo enviar. Intenta otra vez."); } finally { b.disabled = false; }
  };
  // Si el equipo tiene avisos pero la casa ya no lo tiene anotado (o cambió de zona), se pone al día solo
  async function cuidarAvisos() {
    if (!PUEDE_AVISAR || Notification.permission !== "granted" || !E.yo) return;
    let sub = await suscripcion();
    const a = E.yo.avisos || {};
    // Los activó en este equipo y el navegador los perdió: se piden de nuevo (el permiso ya lo dio)
    if (!sub && guarda.lee("noticias_avisos_aqui", false) && E.yo.llave) { try { sub = await (registro || (await navigator.serviceWorker.ready)).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llaveDe(E.yo.llave) }); a.equipos = 0; } catch { return; } }
    if (!sub) return;
    try {
      // La casa lo dio de baja (el servicio dijo que ya no existía): se pide uno nuevo, sin preguntar otra vez
      if (!a.equipos && E.yo.llave) { await sub.unsubscribe().catch(() => {}); sub = await (registro || (await navigator.serviceWorker.ready)).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llaveDe(E.yo.llave) }); }
      if (!a.equipos || (zona() && a.zona !== zona())) { const r = await api("avisos", { sub: sub.toJSON(), zona: zona() }); E.yo.avisos = r.avisos; }
    } catch {}
  }

  // RLR · la app: instalarla en la pantalla de inicio
  let invitacion = null;
  addEventListener("beforeinstallprompt", (ev) => { ev.preventDefault(); invitacion = ev; if (hoja.open && ajustes.panel === "app") pintarApp(); });
  addEventListener("appinstalled", () => { invitacion = null; ajustes.invitoApp = true; ponAjustes(); aviso("Listo. Noticias ya está en tu pantalla de inicio."); if (hoja.open) pintarApp(); });
  const COMPARTIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';
  function pasos(lista) { const ol = $("#app-pasos"); ol.replaceChildren(...lista.map((h) => { const li = crea("li"); li.innerHTML = "<span>" + h + "</span>"; return li; })); ol.hidden = !lista.length; }
  function pintarApp() {
    const t = $("#app-titulo"), n = $("#app-nota"), b = $("#app-instalar");
    b.hidden = true; pasos([]);
    if (COMO_APP) { t.textContent = "Ya la tienes instalada"; n.textContent = "Estás usando Noticias como app. Los avisos llegan aquí."; return; }
    t.textContent = "Noticias en tu pantalla de inicio"; n.textContent = "Se abre como cualquier app, a pantalla completa y sin barra del navegador.";
    if (invitacion) { b.hidden = false; b.onclick = async () => { invitacion.prompt(); const r = await invitacion.userChoice.catch(() => null); invitacion = null; if (r && r.outcome !== "accepted") pintarApp(); }; return; }
    if (IOS) pasos(["Toca <b>Compartir</b> " + COMPARTIR + " en la barra del navegador", "Elige <b>Agregar a pantalla de inicio</b>", "Toca <b>Agregar</b>. Listo: ábrela desde su ícono"]);
    else if (ANDROID) pasos(["Toca el menú <b>⋮</b> del navegador", "Elige <b>Instalar app</b> o <b>Agregar a pantalla principal</b>", "Confirma. Listo: ábrela desde su ícono"]);
    else pasos(["En Chrome o Edge, toca el ícono de <b>instalar</b> al final de la barra de direcciones", "En Safari de Mac: menú <b>Archivo → Agregar al Dock</b>"]);
  }

  // Atajos y cabecera que se recoge al bajar
  addEventListener("keydown", (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || /^(TEXTAREA|INPUT)$/.test(ev.target.tagName)) return;
    if (lector.open) { if (ev.key === "ArrowRight") vecina(1); else if (ev.key === "ArrowLeft") vecina(-1); return; }
    if (hoja.open) return;
    if (ev.key === "r" || ev.key === "R") recargar(); else if (ev.key === "g" || ev.key === "G") abrirAjustes("gustos");
  });
  let yAntes = 0;
  addEventListener("scroll", () => { const y = scrollY; if (Math.abs(y - yAntes) > 12) { document.body.classList.toggle("baja", y > yAntes && y > 320); yAntes = y; } }, { passive: true });
  addEventListener("resize", altoCabeza);

  // RLR · arranque
  async function arrancar(alEntrar) {
    try { E.yo = await api("yo"); } catch { E.yo = E.yo || { temas: {}, gustos: "", propio: false, seguidas: [], avisos: null, llave: "" }; }
    pintarFiltros(); altoCabeza();
    await cargar(true);
    sondear(); cuidarAvisos();
    if (hoja.open) panel(ajustes.panel);
    if (ajustes._abrir) { const p = ajustes._abrir; delete ajustes._abrir; ponAjustes(); abrirAjustes(p); return; }
    if (alEntrar || hoja.open || lector.open) return;
    // Una sugerencia a la vez, y cada una una sola vez
    const suave = (fn) => setTimeout(() => { if (!hoja.open && !lector.open) fn(); }, 2600);
    if (!ajustes.saludo && !E.yo.propio) { ajustes.saludo = true; ponAjustes(); suave(() => aviso("Dime qué te gusta y armo tu feed.", "Elegir mis gustos", () => abrirAjustes("gustos"))); }
    else if (!COMO_APP && (IOS || ANDROID) && !ajustes.invitoApp && ajustes.visitas >= 3) { ajustes.invitoApp = true; ponAjustes(); suave(() => aviso("Ten Noticias en tu pantalla de inicio.", "Cómo", () => abrirAjustes("app"))); }
    else if (COMO_APP && PUEDE_AVISAR && !ajustes.invitoAvisos && Notification.permission === "default") { ajustes.invitoAvisos = true; ponAjustes(); suave(() => aviso("¿Te llegan tus 3 noticias dos veces al día?", "Activar", () => abrirAjustes("avisos"))); }
  }
  registrar();
  let sesion = !!(window.LoginCT && LoginCT.pase && LoginCT.pase());
  if (window.LoginCT && LoginCT.al) LoginCT.al(async () => {
    const ahora = !!LoginCT.pase();
    if (ahora === sesion) return; sesion = ahora;
    if (ahora) { try { await api("adoptar", { equipo: EQUIPO }); } catch {} }
    arrancar(true);
  });
  if (window.LoginCT && LoginCT.alPrefs) LoginCT.alPrefs(() => { ajustes = Object.assign(ajustes, guarda.lee("noticias_ajustes", {})); if (!["", "personas", "guardadas"].includes(ajustes.ver)) ajustes.ver = ""; pintarFiltros(); cargar(true); });
  arrancar(false);
})();
