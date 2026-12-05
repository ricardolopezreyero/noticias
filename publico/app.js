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
  let ajustes = Object.assign({ tono: "buena", temas: [], guardadas: false, saludo: false }, guarda.lee("noticias_ajustes", {}));
  const ponAjustes = () => guarda.pon("noticias_ajustes", ajustes);

  const E = { fichas: [], porId: new Map(), desde: 0, sigue: true, cargando: false, serie: 0, t0: 0, yo: null, vistos: new Set(), cola: [], paraTiVisto: 0, buscando: false, finLocal: 0, total: 300, abierta: null, autoBusca: false };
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
    cont.append(crea("b", "", f.f), crea("i", "", "·"), crea("span", "", hace(f.p)));
    const tema = f.por || (f.tema !== "otros" && E.yo && E.yo.temas[f.tema]);
    if (tema) cont.append(crea("i", "", "·"), crea("span", f.por ? "por" : "", tema));
    if (f.medios > 1) cont.append(crea("i", "", "·"), crea("span", "", f.medios + " medios"));
  }

  function fotoDe(f, perezosa) {
    const caja = crea("div", "foto");
    const sinFoto = () => { caja.classList.add("sin"); caja.style.setProperty("--tinte", TINTES[f.tema] || TINTES.otros); caja.querySelector("img")?.remove(); if (!caja.querySelector("span")) caja.prepend(crea("span", "", (E.yo && E.yo.temas[f.tema]) || "Noticias")); };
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
    const a = crea("article", "ficha" + (f.visto ? " vista" : "") + (entra ? " entra" : ""));
    a.dataset.id = f.id;
    if (f.foto && k % 7 === 0) a.classList.add("grande");
    if (entra) a.style.animationDelay = Math.min(k, 8) * 45 + "ms";
    const cuerpo = crea("div", "cuerpo"), meta = crea("div", "meta"); metaDe(f, meta);
    const pie = crea("div", "pie");
    const boton = (clase, svg, titulo, fn) => { const b = crea("button", "icono " + clase); b.type = "button"; b.innerHTML = svg; b.title = titulo; b.setAttribute("aria-label", titulo); b.onclick = (ev) => { ev.stopPropagation(); fn(b); }; return b; };
    const leer = crea("button", "leer"); leer.type = "button"; leer.textContent = "Lo importante"; leer.title = "Leer lo importante aquí mismo"; leer.onclick = (ev) => { ev.stopPropagation(); abrir(f.id); };
    const gusta = boton("gusta" + (f.voto > 0 ? " on" : ""), SVG.corazon, "Guardar", () => votar(f, f.voto > 0 ? 0 : 1));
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
    const v = crea("div", "vacio");
    v.append(crea("h2", "", ajustes.guardadas ? "Aún no guardas ninguna" : E.buscando ? "Ya salimos a buscar" : "Nada por aquí todavía"));
    v.append(crea("p", "", ajustes.guardadas ? "Toca el corazón de una noticia y aquí se queda." : E.buscando ? "En unos segundos empiezan a llegar tus noticias." : "Toca Recargar y salimos a buscar lo mejor para ti."));
    if (!ajustes.guardadas && !E.buscando) { const b = crea("button", "boton principal", "Recargar"); b.type = "button"; b.onclick = recargar; v.append(b); }
    feed.replaceChildren(v);
  }

  function consulta(desde, t0) {
    const q = new URLSearchParams({ desde, t0 });
    if (ajustes.guardadas) q.set("guardadas", "1");
    else { if (ajustes.tono) q.set("tono", ajustes.tono); if (ajustes.temas.length) q.set("temas", ajustes.temas.join(",")); }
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
      if (!fin.hidden) fin.textContent = ajustes.guardadas ? "Eso es todo lo que has guardado." : "Llegaste al final. Toca Recargar y salimos por más.";
      if (deNuevo && !E.fichas.length && !ajustes.guardadas && !E.buscando && !E.autoBusca && !ajustes.temas.length) { E.autoBusca = true; recargar(); }
    } catch { if (serie === E.serie && deNuevo) { vacio(); aviso("No pude traer las noticias. Revisa tu conexión."); } }
    finally { if (serie === E.serie) E.cargando = false; }
  }

  // Lo recién encontrado entra arriba sin mover lo que ya se está leyendo
  async function traerNuevas() {
    if (ajustes.guardadas || E.cargando) return;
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
  const arriba = () => scrollY < 140 && !lector.open && !$("#gustos").open;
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
    document.querySelectorAll(".tonos button").forEach((b) => b.classList.toggle("on", !ajustes.guardadas && b.dataset.tono === ajustes.tono));
    const nav = $("#temas"); nav.replaceChildren();
    const chip = (texto, activo, fn, svg) => { const b = crea("button", activo ? "on" : ""); b.type = "button"; if (svg) b.innerHTML = svg; b.append(texto); b.setAttribute("aria-pressed", activo ? "true" : "false"); b.onclick = fn; nav.append(b); };
    chip("Guardadas", ajustes.guardadas, () => { ajustes.guardadas = !ajustes.guardadas; aplicar(); }, SVG.corazon);
    chip("Todo", !ajustes.guardadas && !ajustes.temas.length, () => { ajustes.guardadas = false; ajustes.temas = []; aplicar(); });
    const temas = (E.yo && E.yo.temas) || {};
    for (const k of Object.keys(temas)) { if (k === "otros") continue; chip(temas[k], !ajustes.guardadas && ajustes.temas.includes(k), () => { ajustes.guardadas = false; ajustes.temas = ajustes.temas.includes(k) ? ajustes.temas.filter((x) => x !== k) : ajustes.temas.concat(k); aplicar(); }); }
  }
  function aplicar() { ponAjustes(); pintarFiltros(); pildora.hidden = true; scrollTo({ top: 0 }); cargar(true); }
  document.querySelectorAll(".tonos button").forEach((b) => { b.onclick = () => { ajustes.tono = b.dataset.tono; ajustes.guardadas = false; aplicar(); }; });

  // RLR · mis gustos
  const hoja = $("#gustos"), texto = $("#g-texto");
  function abrirGustos() { texto.value = (E.yo && E.yo.gustos) || ""; $("#g-casa").hidden = !(E.yo && E.yo.propio); hoja.showModal(); if (matchMedia("(min-width:700px)").matches) texto.focus(); }
  $("#abrir-gustos").onclick = abrirGustos;
  hoja.querySelector("[data-cerrar]").onclick = () => hoja.close();
  hoja.addEventListener("click", (ev) => { if (ev.target === hoja) hoja.close(); });
  $("#g-ideas").append(...IDEAS.map((t) => { const b = crea("button", "", t); b.type = "button"; b.onclick = () => { const v = texto.value.trim(); texto.value = v ? v.replace(/[.,;\s]+$/, "") + ", " + t.toLowerCase() : t; b.remove(); }; return b; }));
  async function guardarGustos(valor) {
    const b = $("#g-guardar"), rotulo = b.textContent; b.disabled = true; b.textContent = "Guardando…";
    try {
      const r = await api("gustos", { gustos: valor });
      E.yo = Object.assign(E.yo || {}, { propio: r.propio, gustos: r.gustos, resumen: r.resumen });
      hoja.close(); ajustes.saludo = true; ponAjustes();
      E.paraTiVisto = 0; $("#busca-avance").style.width = "0%";
      if (r.busqueda && r.busqueda.activa) { pintarBusca(r.busqueda); sondear(); aviso("Anotado. Ya salí a buscar lo que te gusta."); } else aviso("Anotado.");
      scrollTo({ top: 0 }); cargar(true);
    } catch { aviso("No se pudo guardar. Intenta otra vez."); }
    finally { b.disabled = false; b.textContent = rotulo; }
  }
  $("#g-forma").addEventListener("submit", (ev) => { ev.preventDefault(); guardarGustos(texto.value.trim()); });
  $("#g-casa").onclick = () => guardarGustos("");

  // Atajos y cabecera que se recoge al bajar
  addEventListener("keydown", (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || /^(TEXTAREA|INPUT)$/.test(ev.target.tagName)) return;
    if (lector.open) { if (ev.key === "ArrowRight") vecina(1); else if (ev.key === "ArrowLeft") vecina(-1); return; }
    if (hoja.open) return;
    if (ev.key === "r" || ev.key === "R") recargar(); else if (ev.key === "g" || ev.key === "G") abrirGustos();
  });
  let yAntes = 0;
  addEventListener("scroll", () => { const y = scrollY; if (Math.abs(y - yAntes) > 12) { document.body.classList.toggle("baja", y > yAntes && y > 320); yAntes = y; } }, { passive: true });
  addEventListener("resize", altoCabeza);

  // RLR · arranque
  async function arrancar(alEntrar) {
    try { E.yo = await api("yo"); } catch { E.yo = E.yo || { temas: {}, gustos: "", propio: false }; }
    pintarFiltros(); altoCabeza();
    await cargar(true);
    sondear();
    if (!alEntrar && !ajustes.saludo && !E.yo.propio) {
      ajustes.saludo = true; ponAjustes();
      setTimeout(() => { if (!hoja.open && !lector.open) aviso("Dime qué te gusta y armo tu feed.", "Elegir mis gustos", abrirGustos); }, 2600);
    }
  }
  let sesion = !!(window.LoginCT && LoginCT.pase && LoginCT.pase());
  if (window.LoginCT && LoginCT.al) LoginCT.al(async () => {
    const ahora = !!LoginCT.pase();
    if (ahora === sesion) return; sesion = ahora;
    if (ahora) { try { await api("adoptar", { equipo: EQUIPO }); } catch {} }
    arrancar(true);
  });
  if (window.LoginCT && LoginCT.alPrefs) LoginCT.alPrefs(() => { ajustes = Object.assign(ajustes, guarda.lee("noticias_ajustes", {})); pintarFiltros(); cargar(true); });
  arrancar(false);
})();
