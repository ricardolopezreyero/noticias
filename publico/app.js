/* RLR · Ricardo López Reyero · Noticias · CapitalTorreon */
(() => {
  "use strict";
  const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218;
  const $ = (s, r = document) => r.querySelector(s);
  const crea = (etq, clase, texto) => { const e = document.createElement(etq); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; };
  const SVG = {
    flecha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
    corazon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    tacha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    compartir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/></svg>',
    oir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
    liga: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/></svg>',
    listo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>',
  };
  const TINTES = { tecnologia: "#27406b", ia: "#4a2f73", ciencia: "#1f5a52", espacio: "#2b2f6e", negocios: "#5a4a1f", bitcoin: "#6b4413", mexico: "#1f5a35", mundo: "#234a63", salud: "#5a2440", energia: "#3d5a1f", educacion: "#23506b", deportes: "#6b2a22", cultura: "#5a2a5f", autos: "#3a4150", juegos: "#3a2a6b", otros: "#2f3440" };
  const IDEAS = ["Inteligencia artificial", "Negocios", "Tecnología", "Bitcoin", "Torreón y La Laguna", "México", "El mundo", "Economía", "Finanzas personales", "Startups", "Emprendimiento", "Marketing",
    "Salud y longevidad", "Nutrición", "Ejercicio", "Psicología", "Ciencia", "Espacio", "Robots", "Ciberseguridad", "Celulares y gadgets", "Energía limpia", "Autos eléctricos", "Medio ambiente", "Campo y agricultura",
    "Educación", "Familia y crianza", "Bienes raíces", "Arquitectura", "Diseño y arte", "Moda", "Belleza", "Cocina y restaurantes", "Viajes", "Mascotas", "Cine y series", "Música", "Libros", "Historia", "Videojuegos",
    "Futbol", "Fórmula 1", "Béisbol", "Tenis", "Ping pong", "Política", "Solo buenas noticias", "Nada de política"];

  const guarda = { lee(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, pon(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const EQUIPO = (() => { let e = guarda.lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36); guarda.pon("noticias_equipo", e); } return e; })();
  let ajustes = Object.assign({ tono: "buena", temas: [], ver: "", saludo: false, visitas: 0, invitoApp: false, invitoAvisos: false }, guarda.lee("noticias_ajustes", {}));
  // RLR · la sección abierta (Para ti, Personas, Favoritas) no es un ajuste: entrar a Noticias siempre abre «Para ti», con sus
  // días y sus filtros. Solo se queda al recargar o al regresar en la misma pestaña (y nunca viaja a los otros equipos)
  delete ajustes.guardadas; ajustes.ver = "";
  const SECCION = "noticias_seccion";
  try { const n = performance.getEntriesByType("navigation")[0], s = sessionStorage.getItem(SECCION); if (n && ["reload", "back_forward"].includes(n.type) && ["personas", "guardadas"].includes(s)) ajustes.ver = s; } catch {}
  const ponAjustes = () => { guarda.pon("noticias_ajustes", { ...ajustes, ver: "" }); try { sessionStorage.setItem(SECCION, ajustes.ver); } catch {} };
  // Los filtros de Favoritas son de ese momento: empiezan en «todo» y no tocan los de «Para ti»
  let deSeccion = { tono: "", temas: [] };
  const filtro = () => (ajustes.ver ? deSeccion : ajustes);
  let alVerTarjeta = () => {};   // la racha escucha cada tarjeta vista (se conecta más abajo)

  // RLR · lo que trae la dirección: de un aviso (sus tres noticias, o la sección Personas) o de abrir la app
  const PIDE = new URLSearchParams(location.search);
  const HOY = (PIDE.get("hoy") || "").split(".").filter((x) => /^[0-9a-f]{18}$/.test(x)).slice(0, 3);
  if (HOY.length) ajustes.ver = "";
  if (["personas", "guardadas"].includes(PIDE.get("ver"))) ajustes.ver = PIDE.get("ver");
  if (PIDE.get("ajustes")) ajustes._abrir = PIDE.get("ajustes");
  if (PIDE.get("bienvenida") && PIDE.get("bienvenida") !== "medios") ajustes.bienvenida = 0;
  const DE_RECARGA = PIDE.get("recarga") === "1";
  if (DE_RECARGA) ajustes.ver = "";
  // RLR · la liga de invitación (/r/CÓDIGO → ?ref=CÓDIGO): solo cuenta en un equipo nuevo y solo la primera; se manda hasta que la casa la anota
  const REF = "noticias_ref";
  { const c = String(PIDE.get("ref") || "").toUpperCase(); if (/^[A-Z0-9]{5,12}$/.test(c) && !guarda.lee(REF, null) && !guarda.lee("noticias_yo", null)) guarda.pon(REF, { c, t: Date.now() }); }
  if (location.search) history.replaceState(history.state, "", "/");
  ajustes.visitas = (ajustes.visitas || 0) + 1; ponAjustes();
  const COMO_APP = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ANDROID = /Android/i.test(navigator.userAgent);
  const IOS = !ANDROID && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

  const E = { fichas: [], porId: new Map(), desde: 0, sigue: true, cargando: false, serie: 0, t0: 0, yo: null, vistos: new Set(), cola: [], paraTiVisto: 0, buscando: false, finLocal: 0, total: 300, tope: 30, abierta: null, autoBusca: false, hoy: HOY, lotes: [], lote: null };
  const feed = $("#feed"), fin = $("#fin");

  // RLR · hablar con la casa
  async function api(ruta, datos, vivo, ms) {
    const h = { "x-equipo": EQUIPO };
    const pase = window.LoginCT && LoginCT.pase && LoginCT.pase();
    if (pase) h.authorization = "Bearer " + pase;
    const ref = /^yo\b/.test(ruta) && guarda.lee(REF, null); if (ref && !ref.ok) h["x-ref"] = ref.c;
    const o = datos === undefined ? { headers: h } : { method: "POST", headers: Object.assign(h, { "content-type": "application/json" }), body: JSON.stringify(datos), keepalive: !!vivo };
    if (ms && window.AbortSignal && AbortSignal.timeout) o.signal = AbortSignal.timeout(ms);
    const r = await fetch("/api/" + ruta, o);
    if (!r.ok) throw new Error("api " + r.status);
    return r.json();
  }

  // Para el audio y los archivos: van tal cual, sin pasar por JSON
  async function apiCrudo(ruta, cuerpo, extra) {
    const h = Object.assign({ "x-equipo": EQUIPO }, extra || {});
    const pase = window.LoginCT && LoginCT.pase && LoginCT.pase();
    if (pase) h.authorization = "Bearer " + pase;
    const r = await fetch("/api/" + ruta, { method: "POST", headers: h, body: cuerpo });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error("api " + r.status); e.codigo = j.error || ""; throw e; }
    return j;
  }

  // RLR · la lectura: cuánto lee de verdad de cada noticia, aquí o en su medio. Es lo que acomoda lo que sigue, aunque no ponga corazones
  const LEE = (() => {
    const cola = new Map(); let hoy = null, ya = false, fuera = null, reloj = 0;    // `hoy`: la que está leyendo ahorita
    const suma = (id, x) => { const a = cola.get(id); if (!a) { cola.set(id, Object.assign({ t: "noticia", id }, x)); return; } a.ms += x.ms || 0; a.a = Math.max(a.a || 0, x.a || 0); a.w = Math.max(a.w || 0, x.w || 0); for (const k of ["f", "k", "n"]) a[k] = a[k] || x[k] ? 1 : 0; };
    const junta = () => { if (!hoy) return; const x = hoy.m.toma(); if (x) suma(hoy.id, x); };
    const luego = (ms) => { clearTimeout(reloj); reloj = setTimeout(acomodar, ms); };
    return {
      abre(id, caja, partes) {
        this.cierra(); if (!window.Lectura) return;
        ya = false; hoy = { id, m: Lectura.medidor(partes, caja, (m) => { if (!ya && m.completa()) { ya = true; USO.s.leidas++; luego(50); } }) };
      },
      // Al cerrarla o pasar a otra: se anota cuánto leyó y lo que sigue se acomoda
      cierra() {
        if (!hoy) return; const { id, m } = hoy, f = E.porId.get(id); junta(); m.fin(); hoy = null;
        if (f && m.ms > 400) { f.leida = m.completa() ? 2 : 1; USO.ev("leyo", f.t, id, m.ms, { a: m.a, c: m.completa() ? 1 : 0, p: E.fichas.indexOf(f), d: f.desc ? 1 : 0 }); if (m.ms < 2500) USO.ev("regreso", "lector", id, m.ms); }
        luego(300);
      },
      marca(id, que) { if (hoy && hoy.id === id) hoy.m[que] = 1; else suma(id, { ms: 0, [que]: 1 }); luego(900); },
      // Se fue a leerla a su medio: el rato que estuvo allá cuenta como lectura (hasta cuatro minutos; no sabemos si la terminó)
      sale(id) { fuera = id; if (hoy && hoy.id === id) hoy.m.f = 1; else suma(id, { ms: 0, f: 1, n: 1 }); },
      volvio(ms) { const id = fuera; fuera = null; if (!id || ms > 18e5) return; if (ms < 5000) { USO.ev("regreso", "su medio", id, ms); return; } suma(id, { ms: Math.min(ms, 24e4), a: Math.min(85, Math.round(ms / 900)), w: 450, f: 1 }); luego(200); },
      toma() { junta(); const l = [...cola.values()]; cola.clear(); return l; },
      regresa(l) { for (const x of l || []) suma(x.id, x); },
      luego,
    };
  })();

  // RLR · lo que sigue se acomoda solo con lo que acaba de leer, guardar o quitar. Lo que ya vio y lo que tiene en pantalla no se mueve
  let acomodando = false;
  async function acomodar() {
    if (acomodando) return LEE.luego(600);
    const l = LEE.toma(), abajo = (f) => { const c = !f.visto && !E.vistos.has(f.id) && cartaDe(f.id); return c && c.getBoundingClientRect().top > innerHeight + 30 ? c : null; };
    const faltan = ajustes.ver || E.deMuestra ? [] : E.fichas.filter(abajo).slice(0, 60);
    if (!l.length && faltan.length < 3) return;
    acomodando = true;
    try {
      const i = faltan.length ? E.fichas.indexOf(faltan[0]) : 0, serie = E.serie, r = await api("acomodar", { l, ids: faltan.map((f) => f.id), antes: E.fichas.slice(Math.max(0, i - 3), i).map((f) => f.id), desde: E.acomodo || E.t0 });
      if (r.ahora) E.acomodo = r.ahora;
      if (!r.orden || serie !== E.serie || ajustes.ver) return;
      // Mientras respondía pudo seguir bajando: solo se cambian de lugar las que siguen fuera de la vista
      const libres = faltan.filter((f) => E.fichas.includes(f) && abajo(f)), son = new Set(libres), nuevas = r.orden.map((id) => E.porId.get(id)).filter((f) => son.has(f));
      if (libres.length < 3 || nuevas.length !== libres.length) return;
      const marcas = libres.map((f) => { const m = document.createComment(""); cartaDe(f.id).before(m); return m; }), lugares = libres.map((f) => E.fichas.indexOf(f)); let movidas = 0;
      nuevas.forEach((f, k) => { if (f !== libres[k]) movidas++; marcas[k].replaceWith(cartaDe(f.id)); E.fichas[lugares[k]] = f; });
      if (movidas) { USO.ev("orden", "se acomodó", null, movidas); guardarMemoria(); pintarSiguiente(); }
    } catch { LEE.regresa(l); } finally { acomodando = false; }
  }

  // RLR · cómo se usa: se junta aquí y sale de un jalón cada ~20 s o al salir (pocas escrituras, muchos datos)
  const USO = (() => {
    const id = (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 24);
    const s = { visible: 0, clics: 0, vacios: 0, tarjetas: 0, abiertas: 0, lector: 0, scroll: 0, errores: 0, leidas: 0 };
    const inicio = Date.now() - Math.round(performance.now()), vistas = new Set(), enVista = new Map();
    let casa = 0, primero = true; try { casa = localStorage.getItem("pulso_no") ? 1 : 0; } catch {}   // el equipo que pidió no contarse se guarda aparte
    let cola = [], visDesde = document.hidden ? 0 : performance.now(), cambio = true, ch = {}, ultimo = 0, fueraDesde = 0;
    const nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
    const origen = HOY.length ? "aviso-resumen" : DE_RECARGA ? "aviso-recarga" : PIDE.get("ver") === "personas" ? "aviso-personas" : PIDE.get("utm_source") ? "utm-" + PIDE.get("utm_source").slice(0, 20)
      : PIDE.get("ver") || PIDE.get("ajustes") ? "liga-interna" : document.referrer && !document.referrer.startsWith(location.origin) ? "liga" : COMO_APP ? "app" : "directo";
    let referido = ""; try { referido = document.referrer ? new URL(document.referrer).hostname : ""; } catch {}
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) navigator.userAgentData.getHighEntropyValues(["model", "platformVersion", "fullVersionList"])
      .then((v) => { ch = { modelo: v.model || "", pv: v.platformVersion || "", marcas: (v.fullVersionList || []).slice(0, 5) }; }).catch(() => {});
    const datos = () => {
      const c = navigator.connection || {};
      return Object.assign({ inicio, pantalla: screen.width + "x" + screen.height, ventana: innerWidth + "x" + innerHeight, dpr: devicePixelRatio || 1, tactil: navigator.maxTouchPoints || 0,
        idioma: navigator.language || "", idiomas: (navigator.languages || []).slice(0, 4).join(","), zona: Intl.DateTimeFormat().resolvedOptions().timeZone || "", como_app: COMO_APP ? 1 : 0,
        tema: document.documentElement.getAttribute("data-tema") === "claro" ? "claro" : "oscuro", conexion: c.effectiveType || "", ahorro: c.saveData ? 1 : 0, memoria: navigator.deviceMemory || null,
        nucleos: navigator.hardwareConcurrency || null, origen, referido, utm: (PIDE.get("utm_source") || "").slice(0, 40), codigo: String(PIDE.get("ref") || "").toLowerCase() === "wa" ? "wa" : PIDE.get("ref") ? 1 : "", version: "v32", carga: Math.round(nav.loadEventEnd || nav.domContentLoadedEventEnd || 0) || null, ttfb: Math.round(nav.responseStart || 0) || null }, ch);
    };
    const tiempo = () => { if (visDesde) { const a = performance.now(); s.visible += a - visDesde; visDesde = a; } };
    function ev(tipo, que, art, valor, extra) {
      if (cola.length < 600) cola.push([Date.now(), tipo, que == null ? null : String(que).slice(0, 120), art || null, valor == null ? null : Math.round(valor), extra == null ? null : extra]);
      cambio = true;
      if (tipo === "compartir" && art && que !== (E.porId.get(art) || {}).t) LEE.marca(art, "k");   // de verdad la mandó, no solo abrió la hoja de compartir
    }
    async function mandar(saliendo) {
      tiempo();
      if (navigator.webdriver || (!cambio && !saliendo) || !navigator.onLine) return;   // las pruebas automáticas no cuentan como personas
      if (saliendo && !cambio && performance.now() - ultimo < 1500) return;
      ultimo = performance.now();
      const e = cola.splice(0, 150), l = LEE.toma(); cambio = cola.length > 0;
      try { await api("uso", { v: id, n: primero ? 1 : 0, casa, d: datos(), s: Object.assign({}, s, { visible: Math.round(s.visible) }), e, l }, saliendo); primero = false; }
      catch { cola = e.concat(cola).slice(0, 600); LEE.regresa(l); cambio = true; }
    }
    // Cuánto se queda cada tarjeta en pantalla (al menos 60 % visible y 1 s)
    function cerrar(id) {
      const v = enVista.get(id); if (!v) return; enVista.delete(id);
      const ms = performance.now() - v[0]; if (ms < 1000) return;
      if (!vistas.has(id)) { vistas.add(id); s.tarjetas++; alVerTarjeta(id); }
      ev("vio", v[2], id, ms, v[3]);
    }
    const pausa = () => { for (const k of [...enVista.keys()]) cerrar(k); };
    const ojo = new IntersectionObserver((en) => {
      for (const x of en) { const k = x.target.dataset.id; if (x.isIntersecting && x.intersectionRatio >= 0.6 && !document.hidden && !document.querySelector("dialog[open]")) { if (!enVista.has(k)) { const f = E.porId.get(k), p = E.fichas.indexOf(f); enVista.set(k, [performance.now(), x.target, f ? f.t.slice(0, 110) : null, f && f.desc ? { p, d: 1 } : p]); } } else cerrar(k); }
    }, { threshold: [0, 0.6] });
    const reanudar = () => { ojo.disconnect(); feed.querySelectorAll(".ficha[data-id]").forEach((a) => ojo.observe(a)); };
    // Cada toque: dónde y en qué (las tarjetas dicen cuál noticia y en qué parte de la pantalla)
    document.addEventListener("click", (x) => {
      if (!x.isTrusted) return;
      s.clics++; cambio = true;
      const el = x.target.closest && x.target.closest("button,a,input,select,textarea,label,summary,[role=tab],.ficha");
      if (!el) { s.vacios++; return; }
      const enFicha = el.closest(".ficha");
      const zona = (el.closest("dialog[open]") || {}).id || (el.closest("#secciones") ? "secciones" : el.closest("#cabeza") ? "cabeza" : enFicha ? "tarjeta" : "pagina");
      const nombre = el.matches(".ficha") ? "fondo" : enFicha && el.matches("a") ? "titular" : (el.getAttribute("aria-label") || el.title || el.textContent || el.id || el.tagName).replace(/\s+/g, " ").trim().slice(0, 50);
      ev("clic", zona + " · " + nombre, enFicha && enFicha.dataset.id, null, { x: Math.round((x.clientX / innerWidth) * 100), y: Math.round((x.clientY / innerHeight) * 100) });
    }, true);
    if (window.Lectura) Lectura.atoros((t, que, p) => { const d = document.querySelector("dialog[open]"); ev(t, (d ? d.id : "pagina") + " · " + que, null, null, p); });
    addEventListener("scroll", () => { const p = Math.round((scrollY + innerHeight) / Math.max(1, innerHeight)); if (p > s.scroll) { s.scroll = p; cambio = true; } }, { passive: true });
    addEventListener("error", (x) => { if (s.errores++ < 10) ev("error", x.message || "error", null, x.lineno, String(x.filename || "").split("/").pop() + ":" + x.lineno + ":" + x.colno); });
    addEventListener("unhandledrejection", (x) => { if (s.errores++ < 10) ev("error", "promesa: " + String((x.reason && x.reason.message) || x.reason)); });
    addEventListener("offline", () => ev("sinred", "se fue la señal"));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { tiempo(); visDesde = 0; pausa(); fueraDesde = Date.now(); ev("salir", "a segundo plano"); mandar(true); }
      else { visDesde = performance.now(); if (fueraDesde) { ev("entrar", "volvió", null, Date.now() - fueraDesde); LEE.volvio(Date.now() - fueraDesde); } reanudar(); }
    });
    addEventListener("pagehide", () => { pausa(); mandar(true); });
    setTimeout(() => mandar(false), 4000);
    setInterval(() => { if (!document.hidden) mandar(false); }, 20000);
    return { ev, s, ver: (a) => ojo.observe(a), pausa, reanudar };
  })();

  let relojAviso = 0;
  function aviso(texto, accion, alTocar, ms) {
    const a = $("#aviso"); a.textContent = texto;
    // Con una hoja o el lector abiertos, el aviso va dentro (lo de afuera queda detrás del velo)
    const arriba = [...document.querySelectorAll("dialog[open]")].pop() || document.body; if (a.parentNode !== arriba) arriba.append(a);
    if (accion) { const b = crea("button", "", accion); b.type = "button"; b.onclick = () => { a.hidden = true; alTocar(); }; a.append(b); }
    a.hidden = false; a.style.animation = "none"; void a.offsetWidth; a.style.animation = "";
    clearTimeout(relojAviso); relojAviso = setTimeout(() => { a.hidden = true; }, ms || (accion ? 6500 : 3200));
  }

  function hace(t) {
    const m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return "ahora"; if (m < 60) return "hace " + m + " min";
    const h = Math.round(m / 60); if (h < 24) return "hace " + h + " h";
    const d = Math.round(h / 24); return d === 1 ? "ayer" : "hace " + d + " días";
  }

  // RLR · el medio que la publica, en su propio lugar: su marca, su nombre y su sitio (gracias a ellos sabemos lo que pasa)
  const dominioDe = (f) => String(f.d || (() => { try { return new URL(f.u).hostname; } catch { return ""; } })()).toLowerCase().replace(/^www\./, "");
  function medioDe(f) {
    const d = dominioDe(f), nombre = (f.f || d || "").trim();
    const a = crea(d ? "a" : "span", "medio");
    // Tocar el medio lleva a su página aquí mismo (/medios/<dominio>): todas sus noticias, con fecha; desde ahí se va a su sitio
    if (d && !/(^|\.)(news\.google\.com|bing\.com|msn\.com)$/.test(d)) { a.href = "/medios/" + d; a.title = "Todas las noticias de " + nombre; a.onclick = (ev) => { ev.stopPropagation(); USO.ev("medios", nombre, f.id); if (!ajustes.ver) guardarMemoria(); }; }
    else if (d) { a.href = "https://" + (f.d || d); a.target = "_blank"; a.rel = "noopener"; a.title = "Visitar " + nombre; a.onclick = (ev) => { ev.stopPropagation(); USO.ev("sitio", nombre, f.id); }; }
    let h = 0; for (const c of d || nombre) h = (h * 31 + c.charCodeAt(0)) % 360;
    const ic = crea("span", "medio-ic"); ic.dataset.l = nombre.charAt(0).toUpperCase(); ic.style.setProperty("--tono", h);
    if (d) { const img = new Image(); img.alt = ""; img.decoding = "async"; img.loading = "lazy"; img.onload = () => { if (img.naturalWidth < 12) img.remove(); else ic.classList.add("ya"); }; img.onerror = () => img.remove(); img.src = "/medio/" + encodeURIComponent(d); ic.append(img); }
    const tx = crea("span", "medio-tx"); tx.append(crea("b", "", nombre));
    if (d && nombre.toLowerCase().replace(/\s+/g, "") !== d.replace(/\s+/g, "")) tx.append(crea("small", "", d));
    a.append(ic, tx);
    return a;
  }
  function fuenteDe(f, cont) {
    cont.textContent = "";
    const t = crea("time", "", hace(f.p)); t.dateTime = new Date(f.p).toISOString();
    const m = medioDe(f);
    // La bandera: el país donde se escribió (el del medio)
    if (f.pm && /^[A-Z]{2}$/.test(f.pm)) { const b = crea("span", "band", String.fromCodePoint(...[...f.pm].map((c) => 0x1f1a5 + c.charCodeAt(0)))); b.title = "Escrita en " + ((E.yo && E.yo.paises && E.yo.paises[f.pm]) || f.pm); m.prepend(b); }
    cont.append(m, t);
  }
  function metaDe(f, cont) {
    cont.textContent = "";
    const pon = (el) => { if (cont.children.length) cont.append(crea("i", "", "·")); cont.append(el); };
    if (f.mundo) cont.append(crea("span", "mundo", "Lo más importante"));
    if (f.hoy) cont.append(crea("span", "hoy", "En tu resumen"));
    if (f.desc) { const x = crea("span", "hoy", "Para descubrir"); x.title = "Muy buena, de un tema que casi no has leído"; cont.append(x); }
    const tema = (f.persona && !f.foto ? "" : f.por) || (!f.persona && f.tema !== "otros" && E.yo && E.yo.temas[f.tema]);
    if (tema) pon(crea("span", tema === f.por ? "por" : "", tema));
    if (f.medios > 1) pon(crea("span", "", "La cuentan " + f.medios + " medios"));
    if (f.cerca && E.yo && E.yo.lugar && E.yo.lugar.ciudad) pon(crea("span", "cerca", E.yo.lugar.ciudad));
    cont.hidden = !cont.children.length;
  }

  // RLR · Fotos v2: la casa elige la mejor versión (la del autor si ya es buena; si no, mejorada, recreada o ilustración),
  // siempre bien centrada, y con un botón para volver a la original (se recuerda por noticia)
  const ORIGINALES = "noticias-fotos-originales", NOMBRE_V = { 2: "Mejorada", 3: "Recreada", 4: "Ilustración", 5: "Ilustración" };
  const originales = new Set(guarda.lee(ORIGINALES, []));
  const conOriginal = (f) => f.foto >= 2 && f.foto <= 4;
  const verOriginal = (f) => f.foto === 1 || (conOriginal(f) && originales.has(f.id));
  const urlFoto = (f) => "/foto/" + f.id + (f.foto >= 2 && !verOriginal(f) ? "?m=1" : "");
  function centrar(img, f) { const c = String(f.fc || "").split(",").map(Number); if (c.length === 2 && c.every((n) => n >= 0 && n <= 100)) img.style.objectPosition = c[0] + "% " + c[1] + "%"; }
  function alternar(f) {
    if (originales.has(f.id)) originales.delete(f.id); else originales.add(f.id);
    guarda.pon(ORIGINALES, [...originales].slice(-300));
    USO.ev("foto", verOriginal(f) ? "original" : NOMBRE_V[f.foto], f.id);
    document.querySelectorAll('[data-id="' + f.id + '"] div.foto').forEach((caja) => pintarFoto(caja, f));
    if (E.abierta === f.id) { $("#l-img").src = urlFoto(f); centrar($("#l-img"), f); }
  }
  function pintarFoto(caja, f) {
    const img = caja.querySelector("img"); if (!img) return;
    img.src = urlFoto(f); centrar(img, f);
    const b = caja.querySelector(".v-foto"); if (!b) return;
    const orig = verOriginal(f);
    b.textContent = orig ? "Original" : NOMBRE_V[f.foto];
    b.title = orig ? "Ver la versión de Noticias" : "Ver la foto original del medio";
    b.setAttribute("aria-label", b.title); b.classList.toggle("orig", orig);
  }
  // RLR · las ideas centrales, en negrita: las cuatro o cinco frases en las que todo se amarra, para quien solo escanea.
  // Las marca el editor al redactar; aquí solo se pintan donde aparecen, tal cual.
  function tramos(texto, claves) {
    const t = [];
    for (const c of claves || []) { if (!c) continue; const i = texto.indexOf(c); if (i >= 0 && !t.some((x) => i < x[1] && i + c.length > x[0])) t.push([i, i + c.length]); }
    return t.sort((a, b) => a[0] - b[0]);
  }
  function resaltar(el, texto, claves) {
    texto = String(texto || ""); const t = tramos(texto, claves);
    if (!t.length) { el.textContent = texto; return el; }
    const fr = document.createDocumentFragment(); let k = 0;
    for (const [a, b] of t) { if (a > k) fr.append(texto.slice(k, a)); fr.append(crea("strong", "cl", texto.slice(a, b))); k = b; }
    if (k < texto.length) fr.append(texto.slice(k));
    el.replaceChildren(fr); return el;
  }
  const clavesDe = (f) => (f && f.nota && f.nota.claves) || (f && f.cl) || [];
  // El lector, con sus negritas: la entrada, cada punto y el «por qué importa»
  function negritasLector(f) {
    if (!f) return; const cl = clavesDe(f), n = f.nota;
    resaltar($("#l-resumen"), f.r || "", cl);
    if (!n) return;
    const lis = [...$("#l-puntos").querySelectorAll("li:not(.hueso-l):not(.nota)")];
    (n.puntos || []).forEach((p, i) => { if (lis[i]) resaltar(lis[i], p, cl); });
    if (n.porque) resaltar($("#l-porque").querySelector("span"), n.porque, cl);
  }

  // RLR · la galería: cuando la nota trae más fotos, la portada se vuelve un carrusel con puntitos.
  // Se desliza con el dedo; en computadora salen flechas al pasar el cursor. Las demás fotos se piden hasta que hacen falta.
  const veGalerias = "IntersectionObserver" in window ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { veGalerias.unobserve(e.target); e.target._pide && e.target._pide(1); } }, { rootMargin: "300px" }) : null;
  function galeriaEn(caja, f, portada) {
    caja.querySelectorAll(".puntos,.g-fl").forEach((x) => x.remove()); caja.classList.remove("otra", "con-mas", "al-inicio", "al-final");
    const vieja = caja.querySelector(".tira"); if (vieja) { vieja.replaceWith(portada); }
    if (!f.foto || !f.fn || !portada.parentNode) return;
    const tira = crea("div", "tira"); tira.setAttribute("role", "group"); tira.setAttribute("aria-label", "Fotos de la noticia");
    portada.replaceWith(tira); tira.append(portada);
    const puntos = crea("div", "puntos"); puntos.setAttribute("aria-hidden", "true"); puntos.append(crea("i", "on"));
    for (let k = 1; k <= Math.min(f.fn, 4); k++) {
      const img = new Image(); img.alt = ""; img.decoding = "async"; img.className = "mas"; img.dataset.src = "/foto/" + f.id + "?n=" + k;
      const fuera = () => { const i = [...tira.children].indexOf(img); img.remove(); puntos.children[i]?.remove(); if (tira.children.length < 2) { puntos.remove(); caja.querySelectorAll(".g-fl").forEach((x) => x.remove()); caja.classList.remove("con-mas", "otra"); } marca(); };
      img.onload = () => { if (img.naturalWidth < 300) fuera(); else img.classList.add("ya"); };
      img.onerror = fuera;
      tira.append(img); puntos.append(crea("i"));
    }
    const va = () => Math.max(0, Math.min(tira.children.length - 1, Math.round(tira.scrollLeft / (tira.clientWidth || 1))));
    const pide = (k) => { const img = tira.children[k]; if (img && img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } };
    let vista = false;
    function marca() {
      const k = va(); [...puntos.children].forEach((p, i) => p.classList.toggle("on", i === k));
      caja.classList.toggle("otra", k > 0); caja.classList.toggle("al-inicio", k === 0); caja.classList.toggle("al-final", k >= tira.children.length - 1);
      pide(k); pide(k + 1);
      if (k > 0 && !vista) { vista = true; USO.ev("foto", "galería", f.id); }
    }
    tira.addEventListener("scroll", marca, { passive: true });
    const flecha = (paso, nombre) => { const b = crea("button", "g-fl " + (paso < 0 ? "g-ant" : "g-sig")); b.type = "button"; b.title = nombre; b.setAttribute("aria-label", nombre); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (paso < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7") + '"/></svg>';
      b.onclick = (ev) => { ev.stopPropagation(); ev.preventDefault(); pide(va() + paso); tira.scrollTo({ left: (va() + paso) * tira.clientWidth, behavior: "smooth" }); }; return b; };
    caja.append(puntos, flecha(-1, "Foto anterior"), flecha(1, "Foto siguiente")); caja.classList.add("con-mas", "al-inicio");
    // La segunda foto se pide cuando la tarjeta ya está cerca de verse (o al tocarla), para que deslizar no espere
    tira._pide = pide; if (veGalerias) veGalerias.observe(tira); else pide(1);
    caja.addEventListener("pointerenter", () => pide(1), { once: true });
  }

  // RLR · el reportero de la nota (cuando el medio lo firma): su cara y su nombre, que llevan a su página con todo lo que ha escrito
  function firmaDe(f) {
    if (!f.as || !f.au) return null;
    const a = crea("a", "firma"); a.href = "/reporteros/" + f.as; a.title = "Todas las noticias de " + f.au;
    a.onclick = (ev) => { ev.stopPropagation(); USO.ev("reportero", f.au, f.id); if (!ajustes.ver) guardarMemoria(); };
    let h = 0; for (const c of f.as) h = (h * 31 + c.charCodeAt(0)) % 360;
    const av = crea("span", "firma-av"); av.style.setProperty("--tono", h);
    av.dataset.l = f.au.split(" ").filter((w) => /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w[0]).join("") || "·";
    if (f.af) { const img = new Image(); img.alt = ""; img.decoding = "async"; img.loading = "lazy"; img.onload = () => av.classList.add("ya"); img.onerror = () => img.remove(); img.src = "/firma/" + f.as; av.append(img); }
    a.append(av, crea("span", "", "Por "), crea("b", "", f.au));
    return a;
  }
  function fotoDe(f, perezosa, sinGaleria) {
    const caja = crea("div", "foto");
    const sinFoto = () => { caja.classList.add("sin"); caja.style.setProperty("--tinte", TINTES[f.tema] || TINTES.otros); caja.querySelector(".tira")?.remove(); caja.querySelectorAll(".puntos,.g-fl").forEach((x) => x.remove()); caja.classList.remove("con-mas", "otra"); caja.querySelector("img")?.remove(); caja.querySelector(".v-foto")?.remove(); if (!caja.querySelector("span")) caja.prepend(crea("span", "", f.persona ? f.por.split(" · ")[0] : (E.yo && E.yo.temas[f.tema]) || "Noticias")); };
    if (f.foto) {
      const img = new Image(); img.alt = ""; img.decoding = "async"; if (perezosa) img.loading = "lazy";
      img.onload = () => { if (img.naturalWidth < 80) sinFoto(); else img.classList.add("ya"); };
      // Si la de la casa no llega, se queda la del autor; si tampoco, el color del tema
      img.onerror = () => { if (/\?m=1$/.test(img.src) && f.foto <= 4) img.src = "/foto/" + f.id; else sinFoto(); };
      caja.append(img);
      if (f.foto >= 2) {
        const b = crea("button", "v-foto"); b.type = "button";
        if (conOriginal(f)) b.onclick = (ev) => { ev.stopPropagation(); alternar(f); };
        else { b.disabled = true; b.title = "Ilustración hecha por Noticias: la nota no traía foto"; }
        caja.append(b);
      }
      pintarFoto(caja, f);
      if (!sinGaleria) galeriaEn(caja, f, img);
    } else sinFoto();
    // (Sin etiqueta de «Buena noticia»: eso ya lo dice el filtro de arriba)
    if (f.pts) { const p = crea("span", "pts" + (f.pts >= 85 ? " alto" : "")); p.title = "Puntaje para ti: " + f.pts + " de 100"; p.append(crea("b", "", String(f.pts)), " pts"); caja.append(p); }
    return caja;
  }

  // RLR · una tarjeta
  // Tocar una tarjeta lleva directo a la nota en su medio, y eso enseña qué le interesa
  function anotarClic(f) {
    if (!E.vistos.has(f.id)) E.vistos.add(f.id);
    contarHoy(f.id); f.visto = 1; feed.querySelector('[data-id="' + f.id + '"]')?.classList.add("vista");
    if (!f.abierta) { f.abierta = 1; contar("abiertas", 1); }
    LEE.sale(f.id);
    USO.s.abiertas++; USO.ev("abrir", f.t, f.id, E.fichas.indexOf(f), { f: f.f, pts: f.pts, mundo: f.mundo || 0, cerca: f.cerca || 0, d: f.desc || 0, ver: ajustes.ver || "para-ti" });
    guardarMemoria();
    api("clic", { id: f.id }, true).catch(() => {});
  }

  // RLR · una historia, una tarjeta: si otros medios contaron lo mismo, sus notas van atrás y se pasan de lado a lado.
  // Hacia abajo se cambia de noticia; de izquierda a derecha, de versión de la misma.
  function tarjeta(f, k, entra) {
    if (!f.rel || !f.rel.length || ajustes.ver === "guardadas") return ficha(f, k, entra);
    const todas = [f, ...f.rel], m = crea("section", "mazo" + (entra ? " entra" : ""));
    m.setAttribute("aria-label", "Historia: " + (f.hist ? f.hist.n : f.t));
    if (entra) m.style.animationDelay = Math.min(k, 8) * 45 + "ms";
    const barra = crea("div", "mazo-barra"), cuenta = crea("span", "mazo-n"), tira = crea("div", "mazo-tira");
    barra.title = f.hist ? f.hist.n : "La misma historia";
    const flecha = (paso, titulo) => { const b = crea("button", "mazo-fl"); b.type = "button"; b.title = titulo; b.setAttribute("aria-label", titulo); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (paso < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7") + '"/></svg>'; b.onclick = (ev) => { ev.stopPropagation(); ir((meta ?? va()) + paso); }; return b; };
    const ant = flecha(-1, "Nota anterior de esta historia"), sig = flecha(1, "Siguiente nota de esta historia");
    barra.append(ant, cuenta, sig);
    // Las de atrás se arman hasta que hacen falta: primero la que sigue, y las demás al empezar a deslizar
    const hojas = todas.map((x, i) => { const h = crea("div", "mazo-hoja"); if (i < 2) h.append(ficha(x, i ? 9 : k, false, i > 0)); tira.append(h); return h; });
    const arma = (i) => { const h = hojas[i]; if (h && !h.firstChild) h.append(ficha(todas[i], 9, false, true)); };
    const paso = () => (hojas[1].offsetLeft - hojas[0].offsetLeft) || tira.clientWidth || 1;
    const va = () => tira.scrollLeft + tira.clientWidth >= tira.scrollWidth - 4 && tira.scrollLeft > 0 ? hojas.length - 1 : Math.max(0, Math.min(hojas.length - 1, Math.round(tira.scrollLeft / paso())));
    // `meta`: a dónde va mientras se desliza (dos toques seguidos a la flecha avanzan dos)
    let meta = null, relojMeta = 0;
    const ir = (i) => { i = Math.max(0, Math.min(hojas.length - 1, i)); meta = i; clearTimeout(relojMeta); relojMeta = setTimeout(() => { meta = null; marca(); }, 1200); arma(i); arma(i + 1); marca(); tira.scrollTo({ left: i * paso(), behavior: "smooth" }); };
    let visto = -1;
    const marca = () => { const i = meta ?? va(); if (i === visto) return; if (visto >= 0 && i > 0 && !m._usado) { m._usado = true; USO.ev("historia", f.hist ? f.hist.n : f.t, f.id, todas.length); } visto = i; cuenta.textContent = (i + 1) + " de " + todas.length; ant.disabled = i === 0; sig.disabled = i === hojas.length - 1; arma(i + 1); arma(i + 2); };
    tira.addEventListener("scroll", marca, { passive: true });
    for (const e of ["touchstart", "wheel"]) tira.addEventListener(e, () => { meta = null; }, { passive: true });
    m.append(barra, tira); cuenta.textContent = "1 de " + todas.length; ant.disabled = true; visto = 0;
    return m;
  }
  // La tarjeta completa de una noticia en pantalla: su mazo, si está en uno
  const cartaDe = (id) => { const c = feed.querySelector('[data-id="' + id + '"]'); return c ? c.closest(".mazo") || c : null; };
  const cabezaDe = (f) => E.fichas.find((x) => x.id === f.id) || E.fichas.find((x) => x.rel && x.rel.some((y) => y.id === f.id)) || f;
  const apuntar = (f) => { E.porId.set(f.id, f); for (const x of f.rel || []) if (!E.porId.has(x.id)) E.porId.set(x.id, x); };

  function ficha(f, k, entra, atras) {
    const a = crea("article", "ficha" + (f.visto ? " vista" : "") + (f.hoy ? " hoy" : "") + (f.persona ? " persona" : "") + (entra ? " entra" : ""));
    a.dataset.id = f.id;
    if (entra) a.style.animationDelay = Math.min(k, 8) * 45 + "ms";
    const cuerpo = crea("div", "cuerpo"), fuente = crea("div", "fuente"), meta = crea("div", "meta"); fuenteDe(f, fuente); metaDe(f, meta);
    const pie = crea("div", "pie");
    const boton = (clase, svg, titulo, fn) => { const b = crea("button", "icono " + clase); b.type = "button"; b.innerHTML = svg; b.title = titulo; b.setAttribute("aria-label", titulo); b.onclick = (ev) => { ev.stopPropagation(); fn(b); }; return b; };
    const leer = crea("button", "leer"); leer.type = "button"; leer.textContent = "Leer más"; leer.title = "Leer lo importante aquí mismo"; leer.onclick = (ev) => { ev.stopPropagation(); abrir(f.id); };
    // Escuchar: abre la noticia y la empieza a leer con la voz de la casa
    const oye = crea("button", "oir" + (VOZ.id === f.id ? " on" : enFila(f.id) >= 0 ? " fila" : "")); oye.type = "button"; oye.innerHTML = SVG.oir + "<span>" + (enFila(f.id) >= 0 ? "En fila" : "Escuchar") + "</span>"; oye.title = "Escuchar la noticia"; oye.setAttribute("aria-label", "Escuchar la noticia: " + f.t);
    // La primera abre la noticia y empieza a leerla; si ya suena otra, esta se forma en la fila y la persona sigue viendo su feed
    oye.onclick = (ev) => { ev.stopPropagation(); const otra = VOZ.id && VOZ.id !== f.id; oir(f.id, false); if (!otra) abrir(f.id); };
    const gusta = boton("gusta" + (f.voto > 0 ? " on" : ""), SVG.corazon, f.voto > 0 ? "En favoritas" : "Favorita", () => votar(f, f.voto > 0 ? 0 : 1));
    if (/(^|\.)news\.google\.com\//.test(f.u.replace(/^https?:\/\//, ""))) leer.hidden = oye.hidden = true;
    if (!VOZ_ACTIVA) oye.hidden = true;                                   // la voz narrada está apagada por ahora
    pie.append(leer, oye, crea("span", "esp"), gusta, boton("", SVG.liga, "Copiar la liga", (b) => copiarLiga(f, b)), boton("", SVG.compartir, "Compartir", () => compartir(f)));
    // La tachita: la quita del feed y enseña qué no le interesa
    if (ajustes.ver !== "guardadas") { const x = crea("button", "quitar"); x.type = "button"; x.innerHTML = SVG.tacha; x.title = "Quitar"; x.setAttribute("aria-label", "Quitar esta noticia"); x.onclick = (ev) => { ev.stopPropagation(); votar(atras ? cabezaDe(f) : f, -1); }; a.append(x); }
    const liga = crea("a", "", f.t); liga.href = f.u; liga.target = "_blank"; liga.rel = "noopener";
    liga.onclick = (ev) => { ev.stopPropagation(); if (!navigator.onLine) { ev.preventDefault(); abrir(f.id); return; } anotarClic(f); };
    const h = crea("h2"); h.append(liga);
    const firma = firmaDe(f);
    const ren = crea("div", "firma-ren"); if (firma) ren.append(firma);
    meta.hidden = false;                                                  // cada renglón guarda su lugar aunque venga vacío: así todas quedan parejas
    cuerpo.append(fuente, meta, h, resaltar(crea("p", ""), f.r || "", f.cl), ren, pie);
    a.append(fotoDe(f, k > 2, atras || !!(f.rel && f.rel.length && ajustes.ver !== "guardadas")), cuerpo);
    a.onclick = (ev) => { if (ev.target.closest("a,button")) return; liga.click(); };
    ojo.observe(a); USO.ver(a);
    return a;
  }

  function esqueletos(n) { const fr = document.createDocumentFragment(); for (let i = 0; i < n; i++) { const h = crea("div", "hueso"); h.append(crea("i", "h1"), crea("i", "h2"), crea("i", "h3"), crea("i", "h4")); fr.append(h); } return fr; }

  function vacio() {
    const v = crea("div", "vacio"), boton = (t, fn) => { const b = crea("button", "boton principal", t); b.type = "button"; b.onclick = fn; v.append(b); };
    const conFiltro = () => !!(filtro().tono || filtro().temas.length);
    if (ajustes.ver === "guardadas" && conFiltro()) {
      v.append(crea("h2", "", "Con este filtro no queda ninguna"), crea("p", "", "Prende otro botón o quita las categorías."));
      boton("Ver todas", () => { deSeccion = { tono: "", temas: [] }; aplicar(); });
    } else if (ajustes.ver === "personas") {
      const hay = !!(E.yo && E.yo.seguidas && E.yo.seguidas.length);
      v.append(crea("h2", "", hay ? "Todavía no sale nada nuevo" : "Sigue a quien te importa"), crea("p", "", hay ? "En cuanto se publique algo de ellas, aparece aquí y te llega en tu próximo aviso." : "Escribe su nombre y te llega todo lo que se publique de esa persona."));
      boton(hay ? "Seguir a alguien más" : "Seguir a alguien", () => abrirAjustes("personas"));
    } else if (ajustes.ver === "guardadas") {
      v.append(crea("h2", "", "Aún no tienes favoritas"), crea("p", "", "Toca el corazón de una noticia: aquí se queda, y te busco más como esa."));
    } else if (!E.buscando && edicionHoy() && conFiltro()) {
      v.append(crea("h2", "", "Con este filtro no queda ninguna"), crea("p", "", "Prende otro botón o quita las categorías."));
      boton("Ver todas", () => { ajustes.tono = ""; ajustes.temas = []; aplicar(); });
    } else {
      v.append(crea("h2", "", E.buscando ? "Estamos armando tu edición de hoy" : "Nada por aquí todavía"), crea("p", "", E.buscando ? "Revisamos unas 1,000 noticias y te dejamos las mejores. Van saliendo aquí." : "Cada mañana te dejamos hasta 100 buenas noticias, escogidas para ti."));
      if (!E.buscando && !edicionHoy()) boton("Armar mi edición de hoy", recargar);
    }
    feed.replaceChildren(v);
  }

  function consulta(desde, t0) {
    const q = new URLSearchParams({ desde, t0 });
    if (ajustes.ver === "guardadas") q.set("guardadas", "1");
    else if (ajustes.ver === "personas") { q.set("personas", "1"); if (dePersona()) q.set("de", dePersona().clave); }
    if (filtro().tono) q.set("tono", filtro().tono);
    if (filtro().temas.length) q.set("temas", filtro().temas.join(","));
    if (!ajustes.ver) { if (!desde && E.hoy.length) q.set("hoy", E.hoy.join(".")); if (E.lote) q.set("lote", E.lote); }
    if (cuantasPedir(desde) !== 12) q.set("cuantas", cuantasPedir(desde));
    return "feed?" + q;
  }

  // RLR · la portada de quien apenas llega: 30 noticias para que vea lo bonito antes de preguntarle nada. Cada 10, una llamada
  // para personalizar; al llegar a las 30 decide: personaliza o carga más. Se acaba cuando dice qué le gusta (o ya tiene su edición)
  const PRIMERAS = 30, CADA = 10;
  const enVitrina = () => !ajustes.ver && !!E.yo && !E.yo.propio && !(E.lotes || []).length;
  function ponerLlamadas() {
    feed.querySelectorAll(".llama").forEach((x) => x.remove());
    if (!enVitrina() || !E.fichas.length) return;
    const fichas = feed.querySelectorAll(":scope > .ficha, :scope > .mazo"), n = fichas.length;
    const llama = (titulo, texto, botones, clase) => {
      const el = crea("section", "llama" + (clase ? " " + clase : ""));
      el.append(crea("b", "", titulo), crea("p", "", texto));
      const pie = crea("div", "llama-pie");
      for (const [rotulo, principal, fn] of botones) { const b = crea("button", "boton" + (principal ? " principal" : ""), rotulo); b.type = "button"; b.onclick = fn; pie.append(b); }
      el.append(pie); return el;
    };
    const personaliza = (donde) => () => { USO.ev("vitrina", "personalizar", null, donde); abrirBienvenida(1); };
    const TEXTOS = [["Estas son las de todos", "Dime qué te gusta y en un minuto armo las tuyas."], ["¿Las quieres a tu medida?", "Elige tus temas y tus medios. Es un minuto y no hay que registrarse."], ["Hazla tuya", "Tus temas, tu ciudad y tus medios, en orden de lo que más te importa."]];
    for (let k = CADA; k < n; k += CADA) { const t = TEXTOS[(k / CADA - 1) % TEXTOS.length]; fichas[k - 1].after(llama(t[0], t[1], [["Personalizar", true, personaliza(k)]])); }
    if (!E.sigue) feed.append(llama("Eso es todo por ahora", "Personalízala para que salga a buscar lo tuyo, o genero más de portada.", [["Personalizar", true, personaliza(n)], ["Generar más", false, () => { USO.ev("vitrina", "generar más", null, n); recargar(); }]], "llama-fin"));
    else if (n >= E.tope) feed.append(llama("Ya viste " + n + " noticias", "Las que siguen pueden ser las tuyas.", [[n > PRIMERAS ? "Personalizar y cargar" : "Personalizar", true, personaliza(n)], ["Cargar más", false, () => { USO.ev("vitrina", "cargar más", null, n); E.tope = n + CADA; feed.querySelector(".llama-fin")?.remove(); cargar(false); }]], "llama-fin"));
  }

  // RLR · traer el feed: desde arriba o la página que sigue
  async function cargar(deNuevo) {
    if (!deNuevo && (E.cargando || !E.sigue || feed.classList.contains("cerrado"))) return;
    if (!deNuevo && enVitrina() && E.fichas.length >= E.tope) return;       // aquí decide la persona: personaliza o carga más
    if (!deNuevo && E.deMuestra) return;                                    // mientras se arma la suya, la portada solo hace compañía
    if (deNuevo) { E.tope = PRIMERAS; E.deMuestra = false; }
    const serie = deNuevo ? ++E.serie : E.serie;
    if (deNuevo) { E.desde = 0; E.t0 = Date.now(); E.sigue = true; E.fichas = []; E.porId.clear(); fin.hidden = true; feed.replaceChildren(esqueletos(6)); }
    E.cargando = true;
    try {
      const son = cuantasPedir(E.desde), r = await api(consulta(E.desde, E.t0));
      if (serie !== E.serie) return;
      if (deNuevo) { feed.replaceChildren(); E.t0 = r.t0 || E.t0; }
      const nuevas = r.fichas.filter((f) => !E.porId.has(f.id));
      const base = E.fichas.length;
      nuevas.forEach((f, i) => { apuntar(f); E.fichas.push(f); feed.append(tarjeta(f, base + i, true)); });
      E.desde += son; E.sigue = r.sigue; if (deNuevo || !E.acomodo) E.acomodo = r.ahora || Date.now();
      if (ajustes.ver === "guardadas" && !deSeccion.tono && !deSeccion.temas.length) guarda.pon(FAVORITAS, E.fichas.slice(0, 200));
      if (!E.fichas.length) vacio();
      ponerAlDia(); pintarFin();
      guardarMemoria();
      // Si toda la página ya estaba en pantalla, se pide la que sigue
      if (!deNuevo && !nuevas.length && E.sigue) setTimeout(() => cargar(false), 0);
      if (deNuevo && !E.fichas.length && !ajustes.ver && !E.buscando && !E.autoBusca && !ajustes.temas.length) { E.autoBusca = true; recargar(true); }
      if (deNuevo && ajustes.ver === "personas" && E.yo && E.yo.nuevasPersonas) { E.yo.nuevasPersonas = 0; pintarCuentaPersonas(); }
    } catch {
      if (serie === E.serie && deNuevo) {
        E.cargando = false;
        if (!ajustes.ver && restaurar()) aviso("Sin conexión: te dejo lo que ya tenías descargado.");
        else if (ajustes.ver === "guardadas" && pintarFavoritasGuardadas()) aviso("Sin conexión: tus favoritas descargadas.");
        else { vacio(); aviso(navigator.onLine ? "No pude traer las noticias. Revisa tu conexión." : "Sin conexión. Cuando vuelva la señal, aquí estarán."); }
      }
    }
    finally { if (serie === E.serie) E.cargando = false; }
  }
  const cuantasPedir = (desde) => (!enVitrina() ? 12 : desde ? CADA : PRIMERAS);
  function pintarFin() {
    ponerLlamadas();
    fin.hidden = E.sigue || enVitrina() || !E.fichas.length || feed.classList.contains("cerrado");
    if (!fin.hidden) fin.textContent = ajustes.ver === "guardadas" ? "Eso es todo lo de tus favoritas." : ajustes.ver === "personas" ? "Eso es todo lo que ha salido de ellas." : "Llegaste al final. Toca Recargar y salgo a buscar más.";
  }

  // RLR · la lista se queda como la dejó: al volver, las mismas noticias y a la misma altura. Solo cambia con Recargar.
  const MEMORIA = "noticias_lista2", FAVORITAS = "noticias_favoritas", PERFIL = "noticias_yo", DESCARGADAS = "noticias_descargadas";
  function pintarFavoritasGuardadas() {
    const l = guarda.lee(FAVORITAS, []); if (!l.length) return false;
    E.serie++; E.fichas = l.slice(); E.porId = new Map(l.map((f) => [f.id, f])); E.sigue = false;
    const fr = document.createDocumentFragment(); E.fichas.forEach((f, i) => fr.append(tarjeta(f, i, false)));
    feed.replaceChildren(fr); pintarFin(); return true;
  }
  const claveFiltro = () => [ajustes.tono || "", ajustes.temas.join(".")].join("|");
  // RLR · una memoria por recarga (y por filtro): al volver a una, salen las mismas noticias y a la misma altura
  const claveMemoria = () => MEMORIA + ":" + [(E.yo && E.yo.yo) || "", E.lote || 0, claveFiltro()].join("|");
  function guardarMemoria() {
    if (ajustes.ver || !E.fichas.length || !E.yo || E.deMuestra) return;
    const k = claveMemoria();
    guarda.pon(k, { t0: E.t0, desde: E.desde, sigue: E.sigue, fichas: E.fichas.slice(0, 220), y: Math.round(scrollY), cuando: Date.now() });
    // Se quedan las 8 más recientes: las tres recargas a la vista (con sus filtros) y la que va corriendo
    const indice = guarda.lee(MEMORIA + "s", []).filter((x) => x !== k); indice.unshift(k);
    for (const viejo of indice.splice(8)) { try { localStorage.removeItem(viejo); } catch {} }
    guarda.pon(MEMORIA + "s", indice);
  }
  function restaurar() {
    const m = E.yo ? guarda.lee(claveMemoria(), null) : null;
    if (!m || !Array.isArray(m.fichas) || !m.fichas.length) return false;
    if (enVitrina() && Date.now() - (m.cuando || 0) > 3 * 3600_000 && navigator.onLine) return false;   // sin edición propia, la portada se trae fresca
    E.tope = Math.max(PRIMERAS, m.fichas.length);
    E.serie++; E.cargando = false; E.deMuestra = false;
    E.fichas = m.fichas; E.porId = new Map(); m.fichas.forEach(apuntar); E.desde = m.desde; E.sigue = m.sigue; E.t0 = m.t0; E.acomodo = m.cuando || Date.now();
    const fr = document.createDocumentFragment();
    E.fichas.forEach((f, i) => fr.append(tarjeta(f, i, false)));
    feed.replaceChildren(fr); ponerAlDia(); pintarFin();
    const y = m.y || 0;
    requestAnimationFrame(() => { scrollTo(0, y); requestAnimationFrame(() => scrollTo(0, y)); });
    return true;
  }
  let relojMemoria = 0;
  addEventListener("scroll", () => { if (ajustes.ver) return; clearTimeout(relojMemoria); relojMemoria = setTimeout(guardarMemoria, 400); }, { passive: true });
  addEventListener("pagehide", guardarMemoria);
  document.addEventListener("visibilitychange", () => { if (document.hidden) guardarMemoria(); });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  // Las de su ciclo (al tocar el aviso) entran arriba de lo que ya tenía, sin rehacer la lista
  async function ponerArriba(ids) {
    try {
      const r = await api("fichas?ids=" + ids.join("."));
      if (!r.fichas.length) return;
      for (const f of r.fichas) { cartaDe(f.id)?.remove(); E.fichas = E.fichas.filter((x) => x.id !== f.id); E.porId.set(f.id, f); }
      E.fichas = r.fichas.concat(E.fichas);
      const fr = document.createDocumentFragment(); r.fichas.forEach((f, i) => fr.append(tarjeta(f, i + 1, true)));
      feed.querySelector(".vacio")?.remove(); feed.prepend(fr); scrollTo(0, 0); guardarMemoria();
    } catch {}
  }

  // Lo recién encontrado entra arriba sin mover lo que ya se está leyendo
  async function traerNuevas() {
    if (ajustes.ver || E.cargando) return;
    try {
      const r = await api(consulta(0, Date.now()));
      // Lo que sigue al bajar sale ya de la lista recién armada (lo que ya está en pantalla no se repite)
      E.t0 = r.t0 || E.t0; E.desde = cuantasPedir(0); E.sigue = r.sigue || E.sigue;
      const nuevas = r.fichas.filter((f) => !E.porId.has(f.id));
      if (!nuevas.length) { guardarMemoria(); return; }
      feed.querySelector(".vacio")?.remove();
      feed.querySelectorAll(".hueso").forEach((h) => h.remove());
      const fr = document.createDocumentFragment();
      nuevas.forEach((f, i) => { apuntar(f); fr.append(tarjeta(f, i === 0 && !E.fichas.length ? 0 : 1 + i, true)); });
      E.fichas = nuevas.concat(E.fichas);
      feed.prepend(fr); pintarFin(); guardarMemoria();
    } catch {}
  }

  // RLR · lo que ya pasó frente a los ojos se anota para no repetirlo
  const ojo = new IntersectionObserver((entradas) => {
    for (const en of entradas) {
      const id = en.target.dataset.id;
      if (en.isIntersecting && en.intersectionRatio >= 0.6) { if (!E.vistos.has(id)) en.target._t = setTimeout(() => { E.vistos.add(id); E.cola.push(id); contarHoy(id); ojo.unobserve(en.target); }, 1300); }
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

  function contar(campo, d) { const a = E.yo && E.yo.aprendido; if (a) a[campo] = Math.max(0, (a[campo] || 0) + d); }
  async function votar(f, v) {
    const antes = f.voto; f.voto = v;
    USO.ev(v < 0 ? "quitar" : "favorita", f.t, f.id, v);
    const carta = cartaDe(f.id), cabeza = cabezaDe(f);
    const gusta = feed.querySelector('[data-id="' + f.id + '"] .gusta');
    if (gusta) { gusta.classList.toggle("on", v > 0); gusta.title = v > 0 ? "En favoritas" : "Favorita"; gusta.setAttribute("aria-label", gusta.title); }
    if (E.abierta === f.id) pintarVotoLector(f);
    if (antes > 0 && v <= 0) contar("favoritas", -1);
    if (v > 0) contar("favoritas", 1);
    if (v < 0) {
      contar("quitadas", 1);
      if (E.abierta === f.id) cerrarLector();
      const k = E.fichas.indexOf(cabeza), sig = carta?.nextElementSibling;
      if (carta) { carta.classList.add("sale"); setTimeout(() => { carta.remove(); ponerAlDia(); }, 280); }
      E.fichas = E.fichas.filter((x) => x !== cabeza); guardarMemoria();
      aviso(cabeza.rel && cabeza.rel.length ? "Quité toda la historia. Aprendo de esto." : "Quitada. Aprendo de esto.", "Deshacer", () => {
        f.voto = antes; contar("quitadas", -1); api("voto", { id: f.id, voto: antes }).catch(() => {});
        if (ajustes.ver === "guardadas" || E.porId.get(f.id) !== f) return;
        E.fichas.splice(Math.max(0, Math.min(k, E.fichas.length)), 0, cabeza);
        const nueva = tarjeta(cabeza, k, true); if (sig && sig.isConnected) feed.insertBefore(nueva, sig); else feed.append(nueva);
        guardarMemoria();
      });
    } else if (v > 0) aviso("En tus favoritas. Te busco más como esta.");
    else if (antes > 0) { aviso("Ya no está en tus favoritas."); if (ajustes.ver === "guardadas" && carta) { carta.classList.add("sale"); setTimeout(() => carta.remove(), 280); E.fichas = E.fichas.filter((x) => x.id !== f.id); } }
    if (!ajustes.ver) guardarMemoria();
    try { await api("voto", { id: f.id, voto: v }); LEE.luego(250); } catch { aviso("No se pudo guardar. Intenta otra vez."); }
  }

// RLR · compartir: la liga de la noticia aquí en Noticias (con el código de quien la manda, para que quien llegue cuente como su invitado),
  // copiar con un toque y una imagen para WhatsApp: la foto, el resumen y un código QR que lleva a la noticia.
  const codigoMio = () => (E.yo && E.yo.invitacion && E.yo.invitacion.codigo) || "";
  const ligaDe = (f) => "https://noticias.capitaltorreon.com/noticia/" + f.id + (codigoMio() ? "?ref=" + codigoMio() : "");
  async function alPortapapeles(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch {}
    try { const t = crea("textarea"); t.value = texto; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0;left:-999px"; (document.querySelector("dialog[open]") || document.body).append(t); t.select(); const ok = document.execCommand("copy"); t.remove(); return ok; } catch { return false; }
  }
  function hecho(b, ms) { if (!b) return; const antes = b.innerHTML; b.classList.add("hecho"); const sv = b.querySelector("svg"); if (sv) sv.outerHTML = SVG.listo; clearTimeout(b._r); b._r = setTimeout(() => { b.classList.remove("hecho"); b.innerHTML = b._antes || antes; }, ms || 1600); if (!b._antes) b._antes = antes; }
  async function copiarLiga(f, b) {
    USO.ev("compartir", "copió la liga · " + f.t, f.id);
    if (await alPortapapeles(f.t + "\n" + ligaDe(f))) { hecho(b); aviso("Liga copiada. Pégala donde quieras."); } else aviso("No pude copiar. Mantén presionada la liga para copiarla.");
  }

  // La imagen: 1080 × 1440 (se ve completa en WhatsApp). Arriba la foto, luego el medio, el título y el resumen; abajo el QR y las marcas.
  const cargarImg = (src) => new Promise((ok) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i.naturalWidth > 20 ? i : null); i.onerror = () => ok(null); i.src = src; });
  async function imagenDe(f) {
    const W = 1080, H = 1440, M = 64, c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d"), TIT = '"Space Grotesk", system-ui, sans-serif', CUE = 'Inter, system-ui, -apple-system, sans-serif';
    if (document.fonts && document.fonts.load) await Promise.all(['700 60px "Space Grotesk"', "400 33px Inter", "600 33px Inter"].map((t) => document.fonts.load(t).catch(() => {})));
    const [foto, qr, marca, torre] = await Promise.all([f.foto ? cargarImg(urlFoto(f)) : null, cargarImg("/qr/" + f.id + ".svg" + (codigoMio() ? "?ref=" + codigoMio() : "")), cargarImg("/marca.svg"), cargarImg("/capitaltorreon.svg")]);
    const caja = (px, py, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, r); else x.rect(px, py, w, h); };
    x.fillStyle = "#0b0c10"; x.fillRect(0, 0, W, H);
    // Primero se mide el texto: la foto se queda con todo el alto que sobra (así nunca queda un hueco)
    const partir = (texto, fuente, ancho, max) => { x.font = fuente; const out = []; let r = ""; for (const p of String(texto).split(/\s+/)) { const t = r ? r + " " + p : p; if (x.measureText(t).width > ancho && r) { out.push(r); r = p; } else r = t; } if (r) out.push(r); if (out.length > max) { out.length = max; let u = out[max - 1]; while (u && x.measureText(u + "…").width > ancho) u = u.replace(/\s*\S+$/, ""); out[max - 1] = u + "…"; } return out; };
    const BY = H - 300, FT = "700 58px " + TIT, FR = "400 32px " + CUE, FN = "600 32px " + CUE, altoT = 66, alto = 46;
    const titulo = partir(f.t, FT, W - 2 * M, 4);
    const texto = String(f.r || ""), tr = tramos(texto, clavesDe(f)), palabras = []; { const re = /\S+/g; let m; while ((m = re.exec(texto))) palabras.push({ t: m[0], n: tr.some((q) => m.index < q[1] && m.index + m[0].length > q[0]) }); }
    x.font = FR; const esp = x.measureText(" ").width, lineas = [[]]; { let w = 0; for (const p of palabras) { x.font = p.n ? FN : FR; p.w = x.measureText(p.t).width; if (w + p.w > W - 2 * M && lineas[lineas.length - 1].length) { lineas.push([]); w = 0; } lineas[lineas.length - 1].push(p); w += p.w + esp; } }
    const corta = lineas.length > 5; if (corta) lineas.length = 5; if (!palabras.length) lineas.length = 0;
    const altoTexto = 52 + 26 + altoT * titulo.length + (lineas.length ? 30 + alto * lineas.length : 0);
    const FH = Math.max(500, Math.min(790, BY - 40 - altoTexto));
    // La foto, recortada donde está lo importante
    if (foto) {
      const e = Math.max(W / foto.naturalWidth, FH / foto.naturalHeight), sw = W / e, sh = FH / e, fc = String(f.fc || "50,45").split(",").map(Number);
      const sx = Math.max(0, Math.min(foto.naturalWidth - sw, (foto.naturalWidth * (fc[0] >= 0 ? fc[0] : 50)) / 100 - sw / 2)), sy = Math.max(0, Math.min(foto.naturalHeight - sh, (foto.naturalHeight * (fc[1] >= 0 ? fc[1] : 45)) / 100 - sh / 2));
      x.drawImage(foto, sx, sy, sw, sh, 0, 0, W, FH);
    } else { const g = x.createRadialGradient(0, 0, 0, 0, 0, W * 1.1); g.addColorStop(0, TINTES[f.tema] || TINTES.otros); g.addColorStop(1, "#12141a"); x.fillStyle = g; x.fillRect(0, 0, W, FH); }
    { const g = x.createLinearGradient(0, FH - 150, 0, FH); g.addColorStop(0, "rgba(11,12,16,0)"); g.addColorStop(1, "#0b0c10"); x.fillStyle = g; x.fillRect(0, FH - 150, W, 151); }
    // De dónde viene
    let y = FH + 52; x.textBaseline = "alphabetic";
    x.font = "600 28px " + CUE; x.fillStyle = "#f7931a";
    const tema = (E.yo && E.yo.temas && E.yo.temas[f.tema]) || "", medio = String(f.f || "").split(" · ")[0];
    x.fillText((medio + (tema && f.tema !== "otros" ? "  ·  " + tema : "")).toUpperCase().slice(0, 52), M, y);
    // El título (hasta 4 renglones)
    y += 26;
    for (const r of titulo) { y += altoT; x.font = FT; x.fillStyle = "#f2f3f5"; x.fillText(r, M, y); }
    // El resumen, con sus ideas centrales en blanco y negrita
    if (lineas.length) {
      y += 30;
      lineas.forEach((l, i) => { y += alto; let px = M; if (corta && i === lineas.length - 1) { let tot = l.reduce((a, p) => a + p.w + esp, 0); while (l.length > 1 && tot + 30 > W - 2 * M) { tot -= l.pop().w + esp; } l[l.length - 1] = { ...l[l.length - 1], t: l[l.length - 1].t.replace(/[.,;:]$/, "") + "…" }; }
        for (const p of l) { x.font = p.n ? FN : FR; x.fillStyle = p.n ? "#f2f3f5" : "#b3b8c4"; x.fillText(p.t, px, y); px += x.measureText(p.t).width + esp; } });
    }
    // La franja de abajo: el QR, a dónde lleva y las marcas
    caja(M - 24, BY, W - 2 * (M - 24), 300 - 44, 30); x.fillStyle = "#15171d"; x.fill(); x.lineWidth = 2; x.strokeStyle = "rgba(255,255,255,.09)"; x.stroke();
    const Q = 204, qx = M, qy = BY + 26;
    caja(qx, qy, Q, Q, 18); x.fillStyle = "#fff"; x.fill();
    if (qr) { x.imageSmoothingEnabled = false; x.drawImage(qr, qx + 8, qy + 8, Q - 16, Q - 16); x.imageSmoothingEnabled = true; }
    const tx = qx + Q + 34;
    x.fillStyle = "#f2f3f5"; x.font = "600 34px " + CUE; x.fillText("Escanea y lee la noticia", tx, qy + 44);
    x.fillStyle = "#8a909c"; x.font = "400 26px " + CUE; x.fillText("noticias.capitaltorreon.com", tx, qy + 86);
    let bx = tx; const by = qy + Q - 52;
    if (marca) { x.drawImage(marca, bx, by, 52, 52); bx += 66; }
    x.fillStyle = "#f2f3f5"; x.font = "700 34px " + TIT; x.fillText("Noticias", bx, by + 38); bx += x.measureText("Noticias").width + 22;
    x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(bx, by + 8, 2, 36); bx += 22;
    if (torre) { x.drawImage(torre, bx, by + 6, 40, 40); bx += 50; }
    x.fillStyle = "#c9ced8"; x.font = "600 30px " + TIT; x.fillText("CapitalTorreon", bx, by + 37);
    return new Promise((ok) => c.toBlob((b) => ok(b), "image/jpeg", 0.92));
  }

  const comparte = $("#comparte"); let cpImg = null;   // { id, blob, url, file }
  comparte.querySelector("[data-cerrar]").onclick = () => comparte.close();
  comparte.addEventListener("click", (ev) => { if (ev.target === comparte) comparte.close(); });
  comparte.addEventListener("close", () => { if (cpImg && cpImg.url) URL.revokeObjectURL(cpImg.url); cpImg = null; $("#cp-img").removeAttribute("src"); });
  const nombreArchivo = (f) => "noticia-" + (String(f.t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || f.id) + ".jpg";
  function compartir(f) {
    USO.ev("compartir", f.t, f.id);
    const liga = ligaDe(f), frase = f.t + "\n" + liga, enc = encodeURIComponent;
    const resumen = f.t + "\n\n" + (f.r ? f.r + "\n\n" : "") + liga;
    comparte._f = f; $("#cp-vista").classList.remove("lista"); $("#cp-bajar").disabled = true; $("#cp-imagen").hidden = true; $("#cp-peso").textContent = "JPG";
    $("#cp-dir").textContent = liga.replace(/^https:\/\//, ""); $("#cp-dir").href = liga;
    $("#cp-wa").href = "https://wa.me/?text=" + enc(frase);
    $("#cp-tg").href = "https://t.me/share/url?url=" + enc(liga) + "&text=" + enc(f.t);
    $("#cp-x").href = "https://x.com/intent/post?text=" + enc(f.t) + "&url=" + enc(liga);
    $("#cp-fb").href = "https://www.facebook.com/sharer/sharer.php?u=" + enc(liga);
    $("#cp-correo").href = "mailto:?subject=" + enc(f.t) + "&body=" + enc(resumen);
    $("#cp-otras").hidden = !navigator.share;
    $("#cp-liga").onclick = async () => { USO.ev("compartir", "copió la liga · " + f.t, f.id); if (await alPortapapeles(frase)) { hecho($("#cp-liga")); aviso("Liga copiada."); } else aviso("No pude copiar la liga."); };
    $("#cp-texto").onclick = async () => { USO.ev("compartir", "copió el resumen · " + f.t, f.id); if (await alPortapapeles(resumen)) { hecho($("#cp-texto")); aviso("Resumen copiado, con su liga."); } else aviso("No pude copiar el resumen."); };
    $("#cp-otras").onclick = () => { navigator.share({ title: f.t, text: f.t, url: liga }).then(() => USO.ev("compartir", "mandó la liga · " + f.t, f.id)).catch(() => {}); };
    for (const [id, red] of [["cp-wa", "WhatsApp"], ["cp-tg", "Telegram"], ["cp-x", "X"], ["cp-fb", "Facebook"], ["cp-correo", "correo"]]) $("#" + id).onclick = () => USO.ev("compartir", red + " · " + f.t, f.id);
    $("#cp-bajar").onclick = () => {
      if (!cpImg || cpImg.id !== f.id) return;
      const a = crea("a"); a.href = cpImg.url; a.download = cpImg.file.name; comparte.append(a); a.click(); a.remove();
      USO.ev("compartir", "descargó la imagen · " + f.t, f.id); hecho($("#cp-bajar")); aviso("Imagen descargada. Ya puedes mandarla.");
    };
    $("#cp-imagen").onclick = () => {
      if (!cpImg || cpImg.id !== f.id) return;
      navigator.share({ files: [cpImg.file], title: f.t, text: frase }).then(() => { USO.ev("compartir", "mandó la imagen · " + f.t, f.id); aviso("Listo, compartida."); }).catch(() => {});
    };
    if (!comparte.open) comparte.showModal();
    imagenDe(f).then((blob) => {
      if (!blob || comparte._f !== f || !comparte.open) return;
      const file = new File([blob], nombreArchivo(f), { type: "image/jpeg" });
      cpImg = { id: f.id, blob, file, url: URL.createObjectURL(blob) };
      $("#cp-img").src = cpImg.url; $("#cp-vista").classList.add("lista"); $("#cp-bajar").disabled = false;
      $("#cp-peso").textContent = "JPG · " + (blob.size > 1048576 ? (blob.size / 1048576).toFixed(1) + " MB" : Math.round(blob.size / 1024) + " KB");
      let puede = false; try { puede = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch {}
      $("#cp-imagen").hidden = !puede;
    }).catch(() => { $("#cp-espera").textContent = "No pude armar la imagen. La liga sí funciona."; });
  }

  // RLR · el lector: lo importante de una noticia
  const lector = $("#lector");
  function pintarVotoLector(f) { const b = $("#l-gusta"); const c = $('[data-l="gusta"]'); for (const x of [b, c]) { x.classList.toggle("on", f.voto > 0); x.setAttribute("aria-pressed", f.voto > 0 ? "true" : "false"); x.title = f.voto > 0 ? "En favoritas" : "Favorita"; } }
  // RLR · abrir y cerrar con calma. Al abrir se anota en qué punto de la página estabas; al cerrar, la hoja baja
  // (o se desvanece, en computadora), el velo se aclara y quedas exactamente en ese punto.
  const sinMovimiento = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("ct-quieto"); } catch { return false; } };
  let cerrando = false, yAlAbrir = 0;
  function cerrarYa() { cerrando = false; lector.classList.remove("cierra"); if (lector.open) lector.close(); }
  function cerrarSuave() {
    if (!lector.open || cerrando) return;
    if (Math.abs(scrollY - yAlAbrir) > 2) scrollTo(0, yAlAbrir);     // detrás de la hoja, antes de que se vaya: no se ve el ajuste
    if (sinMovimiento()) return cerrarYa();
    cerrando = true; lector.classList.add("cierra");
    const fin = (ev) => { if (ev && ev.target !== lector) return; lector.removeEventListener("animationend", fin); if (cerrando) cerrarYa(); };
    lector.addEventListener("animationend", fin); setTimeout(fin, 460);
  }
  // Lo que llega después de abrir (los puntos, el dato, el porqué) entra sin brinco: la lista crece a su tamaño y
  // cada renglón aparece uno tras otro
  function llegarSuave(puntos, altoAntes, extras) {
    if (sinMovimiento() || !puntos.animate) return;
    const curva = "cubic-bezier(.16,1,.3,1)", alto = puntos.offsetHeight;
    try {
      if (Math.abs(alto - altoAntes) > 4) { puntos.style.overflow = "hidden"; const a = puntos.animate([{ height: altoAntes + "px" }, { height: alto + "px" }], { duration: 460, easing: curva }); a.onfinish = a.oncancel = () => { puntos.style.overflow = ""; }; }
      [...puntos.children, ...extras.filter((x) => !x.hidden)].forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: 40 + i * 55, easing: curva, fill: "backwards" }));
    } catch {}
  }
  // La que sigue, con su título: la primera de su lista que todavía no abre
  const queSigue = () => { const k = E.fichas.findIndex((x) => x.id === E.abierta); return k < 0 ? null : E.fichas[k + 1] || null; };
  function pintarSiguiente() { if (!E.abierta) return; const f = queSigue(), b = $("#l-sig"); b.hidden = !f; $("#l-sig-t").textContent = f ? f.t : ""; }
  // RLR · «Ir a <marca>»: el sitio oficial de la empresa de la que habla la noticia (lo busca y lo comprueba src/marcas.js)
  const FLECHA = $("#l-liga").querySelector("svg");
  const alDia = new Set();
  function marcasEn(n, f) {
    const caja = $("#l-marcas"), l = ((n && n.ligas) || []).filter((x) => x && /^https:\/\//.test(x.u));
    caja.replaceChildren(...l.map((x) => {
      const a = crea("a", "boton dos-r"), t = crea("span"); a.href = x.u; a.target = "_blank"; a.rel = "noopener"; t.append(crea("b", "", "Ir a " + x.n), crea("small", "", x.u.replace(/^https:\/\/(www\.)?/, ""))); a.append(t, FLECHA.cloneNode(true));
      a.onclick = () => USO.ev("marca", x.n, f.id);
      const fila = crea("div", "fila-marca"), b = crea("button", "boton lapiz"); b.type = "button"; b.dataset.corrige = f.id; b.dataset.u = x.u; b.dataset.n = x.n; b.title = "Corregir esta liga"; b.setAttribute("aria-label", "Corregir la liga de " + x.n); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>'; fila.append(a, b); return fila;
    }));
    caja.hidden = !l.length;
  }
  document.addEventListener("liga-corregida", (ev) => { const f = E.porId.get(ev.detail.id), l = f && f.nota && f.nota.ligas; if (l) f.nota.ligas = l.map((x) => (x.u !== ev.detail.u ? x : ev.detail.nueva ? { ...x, u: ev.detail.nueva } : null)).filter(Boolean); });
  window.NoticiasAbrir = (id) => abrir(id);   // la lupa abre aquí mismo lo que tiene nuestra página
  async function abrir(id, sinHistoria) {
    const f = E.porId.get(id); if (!f) return;
    if (cerrando) cerrarYa();
    LEE.cierra(); E.abierta = id; USO.pausa(); USO.s.lector++; USO.ev("lector", f.t, id, E.fichas.indexOf(f));
    const foto = $("#l-foto"), img = $("#l-img");
    foto.hidden = !f.foto; if (f.foto) { img.onerror = () => { if (/\?m=1$/.test(img.src) && f.foto <= 4) img.src = "/foto/" + f.id; else foto.hidden = true; }; img.style.objectPosition = ""; img.src = urlFoto(f); centrar(img, f); }
    galeriaEn(foto, f, img);
    fuenteDe(f, $("#l-fuente")); metaDe(f, $("#l-meta"));
    $("#l-titulo").textContent = f.t; resaltar($("#l-resumen"), f.r || "", clavesDe(f)); { const c = $("#l-firma"), x = firmaDe(f); c.textContent = ""; if (x) c.append(x); c.hidden = !x; }
    $("#l-dato").hidden = true; $("#l-porque").hidden = true;
    const liga = $("#l-liga"); liga.href = f.u; $("#l-liga-m").textContent = f.f; marcasEn(f.nota, f); liga.onclick = () => anotarClic(f);
    pintarVotoLector(f);
    const puntos = $("#l-puntos"); puntos.replaceChildren(...[92, 100, 84, 96].map((w) => { const li = crea("li", "hueso-l"); li.style.width = w + "%"; return li; }));
    pintarSiguiente();
    if (!lector.open) { yAlAbrir = scrollY; lector.showModal(); if (!sinHistoria) history.pushState({ lector: 1 }, ""); }
    lector.querySelector("article").scrollTop = 0;
    $("#l-oir").hidden = !VOZ_ACTIVA || /(^|\.)news\.google\.com\//.test(f.u.replace(/^https?:\/\//, ""));
    LEE.abre(id, lector.querySelector("article"), () => [$("#l-titulo"), $("#l-resumen"), $("#l-dato"), ...$("#l-puntos").querySelectorAll("li:not(.hueso-l)"), $("#l-porque")].filter((x) => x && !x.hidden));
    ubicarVoz(); pintarVoz(); vestir();
    if (!E.vistos.has(id)) { E.vistos.add(id); E.cola.push(id); }
    contarHoy(id);
    feed.querySelector('[data-id="' + id + '"]')?.classList.add("vista");
    try {
      const yaEstaba = !!f.nota, n = f.nota || (f.nota = await api("nota/" + id));
      if (E.abierta !== id) return;
      const altoAntes = puntos.offsetHeight;
      puntos.replaceChildren(...n.puntos.map((p) => crea("li", "", p)));
      if (n.dato) { $("#l-dato").textContent = n.dato; $("#l-dato").hidden = false; }
      if (n.porque) { $("#l-porque").querySelector("span").textContent = n.porque; $("#l-porque").hidden = false; }
      marcasEn(n, f);
      negritasLector(f);
      vestir();
      if (!yaEstaba) { llegarSuave(puntos, altoAntes, [$("#l-dato"), $("#l-porque"), $("#l-marcas")]); alDia.add(id); }
      // La que ya venía guardada en el teléfono puede traer ligas de antes: se ponen al día por detrás, una vez por visita
      else if (!alDia.has(id)) { alDia.add(id); api("nota/" + id).then((v) => { if (JSON.stringify(v.ligas || []) === JSON.stringify(n.ligas || [])) return; f.nota = { ...n, ligas: v.ligas || [] }; if (E.abierta === id) marcasEn(f.nota, f); }).catch(() => alDia.delete(id)); }
    } catch {
      if (E.abierta !== id) return;
      puntos.replaceChildren(crea("li", "nota", navigator.onLine ? "No pude sacar lo importante de esta nota. Ábrela completa con el botón de abajo." : "Esta no alcanzó a descargarse. Con señal, la abres completa con el botón de abajo."));
    }
  }
  function cerrarLector() { if (!lector.open) return; if (history.state && history.state.lector) history.back(); else cerrarSuave(); }
  lector.addEventListener("close", () => { LEE.cierra(); USO.reanudar(); E.abierta = null; $("#l-img").removeAttribute("src"); ubicarVoz(); });
  lector.addEventListener("cancel", (ev) => { ev.preventDefault(); cerrarLector(); });
  lector.addEventListener("click", (ev) => { if (ev.target === lector) cerrarLector(); });
  addEventListener("popstate", () => { if (lector.open) cerrarSuave(); });
  lector.querySelector("[data-cerrar]").onclick = cerrarLector;
  function vecina(paso) { const k = E.fichas.findIndex((x) => x.id === E.abierta); const f = E.fichas[k + paso]; if (f) abrir(f.id, true); if (k + paso >= E.fichas.length - 3) cargar(false); }
  $("#l-sig").onclick = () => vecina(1);
  $("#l-gusta").onclick = () => { const f = E.porId.get(E.abierta); if (f) votar(f, f.voto > 0 ? 0 : 1); };
  $("#l-menos").onclick = () => { const f = E.porId.get(E.abierta); if (f) votar(f, -1); };
  $("#l-copiar").onclick = () => { const f = E.porId.get(E.abierta); if (f) copiarLiga(f, $("#l-copiar")); };
  // Los mismos tres, también arriba
  $("#l-tres").onclick = (ev) => { const b = ev.target.closest("button"), f = b && E.porId.get(E.abierta); if (!f) return; if (b.dataset.l === "gusta") votar(f, f.voto > 0 ? 0 : 1); else if (b.dataset.l === "copiar") copiarLiga(f, b); else compartir(f); };
  $("#l-compartir").onclick = () => { const f = E.porId.get(E.abierta); if (f) compartir(f); };

  // ───────────────────────────────────────────────────────────────────────────
  // RLR · la noticia narrada: la voz de la casa lee el título y la noticia como la contamos nosotros.
  // La palabra que va se pinta en amarillo. Si cierras la noticia, el audio sigue en la barra de abajo:
  // pausa, 15 s atrás, 15 s adelante y cerrar; tocar la barra vuelve a abrir esa noticia.
  const VOZ = { id: null, f: null, datos: null, w: [], k: -1, manual: 0, fila: [], listas: new Map() };
  // La fila: si ya suena una y la persona le pica a otra, no se interrumpe: se forma. Así arma su propio programa de noticias.
  const enFila = (id) => VOZ.fila.findIndex((x) => x.id === id);
  // Cada voz se pide una sola vez; la de la que sigue en la fila se pide por adelantado para que arranque sin esperar
  const pedirVoz = (id) => { let p = VOZ.listas.get(id); if (!p) { p = api("voz/" + id); VOZ.listas.set(id, p); p.catch(() => VOZ.listas.delete(id)); if (VOZ.listas.size > 30) VOZ.listas.delete(VOZ.listas.keys().next().value); } return p; };
  // RLR · interruptor de la voz narrada: apagada por ahora (16-dic-2026) para no gastar. Para prenderla: true aquí y en src/voz.js
  const VOZ_ACTIVA = false;
  $("#a-voz").hidden = !VOZ_ACTIVA;
  const audio = $("#voz-audio"), vozBarra = $("#voz");
  // Un instante de silencio: se toca dentro del clic para que el teléfono deje sonar el audio cuando llegue
  const SILENCIO = (() => { const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), t = (o, x) => { for (let i = 0; i < x.length; i++) b[o + i] = x.charCodeAt(i); };
    t(0, "RIFF"); v.setUint32(4, 36 + n, true); t(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, "data"); v.setUint32(40, n, true); b.fill(128, 44);
    try { return URL.createObjectURL(new Blob([b], { type: "audio/wav" })); } catch { return ""; } })();
  const reloj = (x) => { x = Math.max(0, Math.round(x || 0)); return Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0"); };
  const sonando = () => !!VOZ.datos && !audio.paused && !audio.ended;

  // La barra vive donde se vea: dentro del lector si está abierto, si no, pegada abajo de la página
  function ubicarVoz() {
    const destino = lector.open ? lector : document.body;
    if (vozBarra.parentNode !== destino) destino.append(vozBarra);
    document.body.classList.toggle("con-voz", !vozBarra.hidden);
    lector.classList.toggle("con-voz", !vozBarra.hidden);
  }
  function pintarVoz() {
    const activa = !!VOZ.id, espera = activa && !VOZ.datos, pausada = activa && !espera && !sonando();
    vozBarra.hidden = !activa; vozBarra.classList.toggle("espera", espera); vozBarra.classList.toggle("pausada", pausada);
    const bp = $("#voz-pausa"), t = espera ? "Preparando la voz" : pausada ? "Seguir escuchando" : "Pausar"; bp.title = t; bp.setAttribute("aria-label", t);
    if (activa) {
      $("#voz-titulo").textContent = VOZ.f.t;
      const img = $("#voz-img"), caja = img.parentNode, src = VOZ.f.foto ? urlFoto(VOZ.f) : "";
      caja.classList.toggle("sin", !src); if (src && img.getAttribute("src") !== src) { img.onerror = () => caja.classList.add("sin"); img.src = src; }
      if (espera) $("#voz-tiempo").textContent = "Preparando la voz…";
    }
    pintarFila();
    // El botón del lector
    const b = $("#l-oir"), mia = activa && E.abierta === VOZ.id;
    b.classList.toggle("on", mia && !espera && !pausada); b.classList.toggle("espera", mia && espera);
    const formada = !mia && E.abierta ? enFila(E.abierta) : -1;
    b.classList.toggle("fila", formada >= 0);
    b.querySelector("span").textContent = formada >= 0 ? "En fila · quitar" : !mia ? (activa ? "Escuchar después" : "Escuchar la noticia") : espera ? "Preparando la voz…" : pausada ? "Seguir escuchando" : "Pausar";
    b.querySelector("path").setAttribute("d", mia && !espera && !pausada ? "M8 5v14M16 5v14" : "M8 5.5v13l11-6.5z");
    b.querySelector("svg").style.cssText = mia && !espera && !pausada ? "fill:none;stroke:currentColor;stroke-width:2.6" : "";
    // Y el de su tarjeta
    feed.querySelectorAll(".oir.on,.oir.fila").forEach((x) => { x.classList.remove("on", "fila"); x.querySelector("span").textContent = "Escuchar"; });
    if (activa) feed.querySelector('[data-id="' + VOZ.id + '"] .oir')?.classList.add("on");
    for (const x of VOZ.fila) { const o = feed.querySelector('[data-id="' + x.id + '"] .oir'); if (o) { o.classList.add("fila"); o.querySelector("span").textContent = "En fila"; } }
    ubicarVoz(); tic();
  }

  // La fila, a la vista: cuántas faltan y cuáles (se abre desde el botón de la barra)
  function pintarFila() {
    const n = VOZ.fila.length, b = $("#voz-cuantas"), lista = $("#voz-lista");
    b.hidden = !n; b.querySelector("b").textContent = n; b.title = n === 1 ? "1 noticia en fila" : n + " noticias en fila"; b.setAttribute("aria-label", b.title);
    vozBarra.classList.toggle("con-fila", n > 0);
    if (!n) { lista.hidden = true; b.setAttribute("aria-expanded", "false"); }
    if (lista.hidden) return;
    const ol = $("#voz-lista-ol"); ol.textContent = "";
    VOZ.fila.forEach((f, i) => {
      const li = crea("li"), ya = crea("button", "vl-nota"), fuera = crea("button", "vl-x");
      ya.type = "button"; ya.title = "Escucharla ahora"; ya.append(crea("i", "", String(i + 1)), crea("span", "", f.t));
      ya.onclick = () => { VOZ.fila.splice(enFila(f.id), 1); VOZ.fila.unshift(f); siguienteVoz(true); };
      fuera.type = "button"; fuera.title = "Quitar de la fila"; fuera.setAttribute("aria-label", "Quitar de la fila: " + f.t); fuera.innerHTML = SVG.tacha;
      fuera.onclick = () => { VOZ.fila.splice(enFila(f.id), 1); pintarVoz(); };
      li.append(ya, fuera); ol.append(li);
    });
  }

  // Empezar; pausar o seguir si es la que ya suena (y `alterna` no es false); formarla en la fila si ya suena otra
  async function oir(id, alterna) {
    if (!VOZ_ACTIVA) return;
    const f = E.porId.get(id); if (!f) return;
    if (VOZ.id === id) {
      if (!VOZ.datos) return;
      if (audio.paused) audio.play().catch(() => {}); else if (alterna !== false) audio.pause();
      return;
    }
    if (!navigator.onLine) { aviso("Sin conexión. La voz necesita señal."); return; }
    if (VOZ.id) {
      const k = enFila(id);
      if (k >= 0) { VOZ.fila.splice(k, 1); aviso("Quitada de la fila."); }
      else {
        VOZ.fila.push(f); pedirVoz(id).catch(() => {});
        USO.ev("voz", "en fila · " + f.t, id, E.fichas.indexOf(f), { f: f.f });
        if ($("#voz-lista").hidden) aviso(VOZ.fila.length === 1 ? "En fila: sigue después de la que suena." : "En fila: " + VOZ.fila.length + " noticias por escuchar.", "Ver fila", () => { $("#voz-lista").hidden = false; $("#voz-cuantas").setAttribute("aria-expanded", "true"); pintarFila(); }, 3200);
      }
      pintarVoz(); return;
    }
    empezarVoz(f, true);
  }
  // `conToque`: viene de un toque de la persona (hay que destrabar el audio del teléfono); las de la fila ya lo tienen destrabado
  async function empezarVoz(f, conToque) {
    const id = f.id;
    soltarVoz(true);
    VOZ.id = id; VOZ.f = f; VOZ.datos = null; VOZ.w = []; VOZ.k = -1;
    if (conToque && SILENCIO) { audio.src = SILENCIO; audio.play().catch(() => {}); }   // dentro del toque: el teléfono ya deja sonar lo que sigue
    pintarVoz();
    USO.ev("voz", f.t, id, E.fichas.indexOf(f), { f: f.f });
    try {
      const d = await pedirVoz(id);
      if (VOZ.id !== id) return;
      VOZ.datos = d; VOZ.w = []; for (const p of d.partes) for (const x of p.w) VOZ.w.push({ a: x[1], b: x[2], el: null });
      audio.src = "/voz/" + id + ".mp3" + (d.m ? "?m=" + d.m : "");   // la voz con la que se hizo va en la liga: si se rehace, no suena la guardada
      if ("mediaSession" in navigator && window.MediaMetadata) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: f.t, artist: String(f.f || "").split(" · ")[0], album: "Noticias", artwork: f.foto ? [{ src: location.origin + "/foto/" + f.id, sizes: "512x512" }] : [{ src: location.origin + "/icono-512.png", sizes: "512x512", type: "image/png" }] });
        const m = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch {} };
        m("play", () => audio.play()); m("pause", () => audio.pause()); m("stop", () => cerrarVoz());
        m("seekbackward", () => brincar(-15)); m("seekforward", () => brincar(15)); m("previoustrack", () => brincar(-15));
        m("nexttrack", () => { if (VOZ.fila.length) siguienteVoz(true); else brincar(15); });
      }
      if (VOZ.fila[0]) pedirVoz(VOZ.fila[0].id).catch(() => {});
      vestir(); pintarVoz();
      await audio.play().catch(() => { pintarVoz(); });   // si el navegador no la deja arrancar sola, queda en pausa con su botón
    } catch (e) {
      if (VOZ.id !== id) return;
      const tope = /429/.test(String(e && e.message));
      aviso(tope ? "Hoy ya narramos muchas noticias nuevas. Mañana seguimos." : "No pude preparar la voz de esta noticia.");
      if (VOZ.fila.length && !tope) siguienteVoz(); else cerrarVoz(true);
    }
  }
  // Pasa a la siguiente de la fila; si ya no hay, se cierra el reproductor
  function siguienteVoz(pedida) {
    const f = VOZ.fila.shift();
    if (!f) { cerrarVoz(true); return; }
    if (pedida && VOZ.id) USO.ev("voz", "saltó a la siguiente", VOZ.id);
    $("#voz-lista").hidden = !VOZ.fila.length || $("#voz-lista").hidden;
    empezarVoz(f, !!pedida);
  }
  function brincar(s) { if (!VOZ.datos) return; audio.currentTime = Math.max(0, Math.min((audio.duration || VOZ.datos.dur) - 0.2, audio.currentTime + s)); tic(); }
  // Cerrar cancela todo: la que suena y las que estaban en fila
  function cerrarVoz(callada) {
    if (!VOZ.id) return;
    if (!callada) USO.ev("voz", "cerró · " + reloj(audio.currentTime) + " de " + reloj(VOZ.datos ? VOZ.datos.dur : 0) + (VOZ.fila.length ? " · " + VOZ.fila.length + " en fila" : ""), VOZ.id);
    VOZ.fila = []; $("#voz-lista").hidden = true; verVelocidades(false);
    soltarVoz(); pintarVoz();
  }
  // Suelta la que suena. `sigue`: viene otra enseguida, así que el reproductor del teléfono se queda abierto
  function soltarVoz(sigue) {
    if (!VOZ.id) return;
    try { audio.pause(); if (!sigue) { audio.removeAttribute("src"); audio.load(); } } catch {}
    desvestir();
    VOZ.id = null; VOZ.f = null; VOZ.datos = null; VOZ.w = []; VOZ.k = -1;
    if ("mediaSession" in navigator) { try { navigator.mediaSession.metadata = null; } catch {} }
    $("#voz-avance").style.width = "0%";
    pintarVoz();
  }

  // Vestir el lector: cada palabra en su propio pedazo, para poder pintar la que va (y tocarla para brincar ahí)
  const zonasDeVoz = () => ({ t: [$("#l-titulo")], r: [$("#l-resumen")], h: [$("#l-h3")], p: [...$("#l-puntos").querySelectorAll("li:not(.hueso-l):not(.nota)")], qh: [$("#l-porque").querySelector("b")], q: [$("#l-porque").querySelector("span")] });
  function vestir() {
    if (!VOZ.datos || !lector.open || E.abierta !== VOZ.id) return;
    const z = zonasDeVoz(), va = { t: 0, r: 0, h: 0, p: 0, qh: 0, q: 0 };
    let n = 0;
    for (const p of VOZ.datos.partes) {
      const el = z[p.k] && z[p.k][va[p.k]++];
      if (!el) { n += p.w.length; continue; }
      const fr = document.createDocumentFragment();
      const sps = [];
      p.w.forEach((x, i) => { const sp = crea("span", "w", x[0]); sp.dataset.k = n; if (VOZ.w[n]) VOZ.w[n].el = sp; n++; if (i) fr.append(" "); fr.append(sp); sps.push(sp); });
      if ("rpq".includes(p.k[0]) && p.k !== "qh") {
        const texto = p.w.map((x) => x[0]).join(" "), t = tramos(texto, clavesDe(VOZ.f));
        if (t.length) { let pos = 0; p.w.forEach((x, i) => { const a = pos, b = pos + x[0].length; pos = b + 1; if (t.some((y) => a < y[1] && b > y[0])) sps[i].classList.add("cl"); }); }
      }
      el.replaceChildren(fr);
    }
    VOZ.k = -1; tic();
  }
  function desvestir() {
    for (const x of VOZ.w) x.el = null;
    lector.querySelectorAll(".w").forEach((sp) => { const el = sp.parentNode; if (el && el.querySelector(".w")) el.textContent = el.textContent; });
    if (lector.open && E.abierta) negritasLector(E.porId.get(E.abierta));
  }
  lector.addEventListener("click", (ev) => { const sp = ev.target.closest && ev.target.closest(".w"); if (!sp || !VOZ.datos) return; const x = VOZ.w[Number(sp.dataset.k)]; if (!x) return; audio.currentTime = x.a + 0.01; if (audio.paused) audio.play().catch(() => {}); tic(); });
  { const art = lector.querySelector("article"), movio = () => { VOZ.manual = Date.now(); }; art.addEventListener("wheel", movio, { passive: true }); art.addEventListener("touchmove", movio, { passive: true }); }

  // El paso del tiempo: la línea de avance, el reloj y la palabra que va
  let cuadroVoz = 0;
  function tic() {
    cancelAnimationFrame(cuadroVoz);
    if (!VOZ.datos) return;
    const t = audio.currentTime || 0, dur = audio.duration && isFinite(audio.duration) ? audio.duration : VOZ.datos.dur;
    $("#voz-avance").style.width = Math.min(100, (t / dur) * 100) + "%";
    $("#voz-linea").setAttribute("aria-valuenow", String(Math.round((t / dur) * 100)));
    $("#voz-tiempo").textContent = reloj(t) + " / " + reloj(dur);
    const w = VOZ.w;
    let k = VOZ.k;
    if (k < 0 || k >= w.length || w[k].a > t || (w[k + 1] && w[k + 1].a <= t)) {   // búsqueda de la palabra que suena en t
      let a = 0, b = w.length - 1; k = -1;
      while (a <= b) { const m = (a + b) >> 1; if (w[m].a <= t) { k = m; a = m + 1; } else b = m - 1; }
    }
    if (k !== VOZ.k) {
      const antes = w[VOZ.k], ahora = w[k];
      if (antes && antes.el) antes.el.classList.remove("va");
      if (ahora && ahora.el) { ahora.el.classList.add("va"); seguirPalabra(ahora.el); }
      VOZ.k = k;
    }
    if (sonando()) cuadroVoz = requestAnimationFrame(tic);
  }
  // La palabra que va siempre queda a la vista (salvo que la persona esté moviendo la página)
  function seguirPalabra(el) {
    if (!lector.open || Date.now() - VOZ.manual < 3500) return;
    const art = lector.querySelector("article"), c = art.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (r.top < c.top + 70 || r.bottom > c.bottom - 130) art.scrollTo({ top: Math.max(0, art.scrollTop + (r.top - c.top) - art.clientHeight * 0.32), behavior: "smooth" });
  }
  ["play", "playing", "pause", "seeked", "timeupdate", "durationchange"].forEach((e) => audio.addEventListener(e, () => { if (!VOZ.datos) return; if (e === "timeupdate") { if (!cuadroVoz || !sonando()) tic(); } else pintarVoz(); }));
  audio.addEventListener("ended", () => { if (VOZ.datos) { USO.ev("voz", "terminó", VOZ.id); siguienteVoz(); } });
  audio.addEventListener("error", () => { if (VOZ.datos && audio.src && !audio.src.startsWith("blob:")) { aviso("Se cortó la voz de esta noticia."); if (VOZ.fila.length) siguienteVoz(); else cerrarVoz(true); } });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && VOZ.datos) tic(); });

  $("#l-oir").onclick = () => { if (E.abierta) oir(E.abierta); };
  $("#voz-pausa").onclick = () => { if (VOZ.id) oir(VOZ.id); };
  $("#voz-cuantas").onclick = () => { const l = $("#voz-lista"); l.hidden = !l.hidden; if (!l.hidden) verVelocidades(false); $("#voz-cuantas").setAttribute("aria-expanded", String(!l.hidden)); pintarFila(); };
  $("#voz-sig").onclick = () => siguienteVoz(true);
  $("#voz-atras").onclick = () => brincar(-15);
  $("#voz-adelante").onclick = () => brincar(15);
  // RLR · la velocidad de la voz, de 1x a 2x. La que elijas se queda para todas las noticias que siguen: vive en
  // tus ajustes (y con tu cuenta viaja a tus otros equipos). Se cambia aquí, en el reproductor, o en Ajustes.
  const VELOCIDADES = [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2];
  const velocidad = () => { const v = Math.round(Number(ajustes.velocidad) * 10) / 10; return VELOCIDADES.includes(v) ? v : 1; };
  function aplicarVelocidad() { const v = velocidad(); try { audio.preservesPitch = true; audio.webkitPreservesPitch = true; if (audio.defaultPlaybackRate !== v) audio.defaultPlaybackRate = v; if (audio.playbackRate !== v) audio.playbackRate = v; } catch {} }
  function pintarVelocidad() {
    const v = velocidad(), b = $("#voz-vel");
    b.querySelector("b").textContent = v + "x"; b.classList.toggle("on", v !== 1); b.setAttribute("aria-label", "Velocidad de la voz: " + v + "x");
    document.querySelectorAll("[data-vels] button").forEach((x) => { const on = Number(x.dataset.v) === v; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  function ponVelocidad(v) { ajustes.velocidad = v; ponAjustes(); aplicarVelocidad(); pintarVelocidad(); USO.ev("velocidad", v + "x"); }
  const verVelocidades = (si) => { $("#voz-vels").hidden = !si; $("#voz-vel").setAttribute("aria-expanded", String(si)); if (si) { $("#voz-lista").hidden = true; $("#voz-cuantas").setAttribute("aria-expanded", "false"); } };
  document.querySelectorAll("[data-vels]").forEach((caja) => { for (const v of VELOCIDADES) { const x = crea("button", "", v + "x"); x.type = "button"; x.dataset.v = v; x.onclick = () => { ponVelocidad(v); if (caja.closest("#voz-vels")) verVelocidades(false); }; caja.append(x); } });
  $("#voz-vel").onclick = () => verVelocidades($("#voz-vels").hidden);
  ["loadedmetadata", "play"].forEach((e) => audio.addEventListener(e, aplicarVelocidad));   // al cambiar de audio el teléfono regresa a 1x
  aplicarVelocidad(); pintarVelocidad();
  $("#voz-cerrar").onclick = () => cerrarVoz();
  $("#voz-nota").onclick = () => {
    if (!VOZ.id) return;
    if (!E.porId.has(VOZ.id)) E.porId.set(VOZ.id, VOZ.f);
    if (E.abierta !== VOZ.id) abrir(VOZ.id, lector.open);
    else { VOZ.manual = 0; const x = VOZ.w[VOZ.k]; if (x && x.el) seguirPalabra(x.el); }
  };
  // Tocar o arrastrar la línea de avance lleva la voz a ese punto
  { const linea = $("#voz-linea"); let jala = false;
    const a = (ev) => { if (!VOZ.datos) return; const r = linea.getBoundingClientRect(), dur = audio.duration && isFinite(audio.duration) ? audio.duration : VOZ.datos.dur; audio.currentTime = Math.max(0, Math.min(dur - 0.2, ((ev.clientX - r.left) / r.width) * dur)); tic(); };
    linea.addEventListener("pointerdown", (ev) => { jala = true; try { linea.setPointerCapture(ev.pointerId); } catch {} a(ev); });
    linea.addEventListener("pointermove", (ev) => { if (jala) a(ev); });
    ["pointerup", "pointercancel"].forEach((e) => linea.addEventListener(e, () => { jala = false; }));
    linea.addEventListener("keydown", (ev) => { if (ev.key === "ArrowLeft") brincar(-5); else if (ev.key === "ArrowRight") brincar(5); }); }

  // RLR · la búsqueda de cinco minutos
  const busca = $("#busca"), btnRecargar = $("#recargar") || document.createElement("button"), pildora = $("#nuevas");   // ya no hay botón Recargar: la edición sale sola cada día
  let relojSondeo = 0;
  const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const arriba = () => scrollY < 140 && !lector.open && !$("#ajustes").open && !ajustes.ver;
  function altoCabeza() { const r = document.documentElement.style; r.setProperty("--alto-cabeza", $("#cabeza").offsetHeight + "px"); r.setProperty("--alto-filtros", $("#filtros").offsetHeight + "px"); }

  // RLR · la recarga a la vista: ocho pasos, cada uno en su parte de los cinco minutos, con lo que va encontrando
  const PASOS = [["mundo", 0.12], ["eu", 0.22], ["pais", 0.34], ["ciudad", 0.44], ["perfil", 0.66], ["ranking", 0.83], ["revision", 0.95], ["publicar", 1]];
  const PALOMA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const cifra = (n) => Number(n || 0).toLocaleString("es-MX");
  function nombrePaso(k, e) {
    const d = (e && e.donde) || {};
    return ["Revisando el mundo", "Revisando Estados Unidos", "Revisando " + (d.pais || "México"), d.ciudad ? "Revisando " + d.ciudad : "Revisando tu ciudad", "Revisando tus intereses", "Escogiendo de las candidatas", "Revisando por última vez", "Publicando tu edición"][k];
  }
  function detallePaso(k, e, hecho) {
    const p = (e && e.pasos) || {}, c = p[PASOS[k][0]] || {};
    if (k < 5) {
      if (k === 3 && !(e.donde && e.donde.ciudad)) return hecho ? "Dinos tu ciudad en Ajustes y también la revisamos." : "";
      if (!c.f) return hecho ? "Sin novedades." : "";
      return cifra(c.f) + (c.f === 1 ? " fuente · " : " fuentes · ") + cifra(c.n) + " notas" + (c.nuevas ? " · " + cifra(c.nuevas) + " nuevas" : "");
    }
    if (k === 5) { const c = e.candidatas ? cifra(e.candidatas) + " candidatas · " : ""; return e.paraTi ? c + cifra(e.paraTi) + (e.paraTi === 1 ? " pasa el corte" : " pasan el corte") : (hecho ? "Tu edición quedó en orden." : c); }
    if (k === 6) { const r = p.revision || {}; const t = [r.red ? cifra(r.red) + " resúmenes listos" : "", r.fotos ? cifra(r.fotos) + " fotos" : ""].filter(Boolean).join(" · "); return t || (hecho ? "Todo en orden." : ""); }
    return hecho ? (e.paraTi ? "Hasta " + cifra(Math.min(100, e.paraTi)) + " noticias en tu edición, en orden" : "Hoy no hubo nada nuevo que pase el corte.") : "";
  }
  let rcCierre = 0;
  function pintarRecarga(e, listo) {
    const caja = $("#recarga"); if (!e) return;
    if (ajustes.ver && !listo) { caja.hidden = true; return; }
    clearTimeout(rcCierre); caja.classList.remove("sale");
    const lista = $("#rc-pasos");
    if (lista.children.length !== PASOS.length) lista.replaceChildren(...PASOS.map(() => { const li = crea("li"), ic = crea("span", "ic"); ic.innerHTML = PALOMA; li.append(ic, crea("span", "t"), crea("span", "d")); return li; }));
    const total = E.total || 120, falta = Math.max(0, (E.finLocal - Date.now()) / 1000), x = listo ? 1 : 1 - falta / total;
    const k = listo ? PASOS.length : Math.max(0, PASOS.findIndex((p) => x < p[1]));
    [...lista.children].forEach((li, i) => {
      li.className = i < k ? "ok" : i === k ? "va" : "";
      li.querySelector(".t").textContent = nombrePaso(i, e);
      li.querySelector(".d").textContent = i <= k ? detallePaso(i, e, i < k) : "";
      li.setAttribute("aria-label", nombrePaso(i, e) + (i < k ? ": listo" : i === k ? ": en curso" : ": pendiente"));
    });
    caja.classList.toggle("lista", !!listo);
    $("#rc-titulo").textContent = listo ? "Lista tu edición de hoy" : "Armando tu edición de hoy";
    $("#rc-reloj").textContent = listo ? mmss(total) : mmss(falta);
    $("#rc-avance").style.width = Math.min(100, x * 100) + "%";
    $("#rc-pie").textContent = listo ? "" : !viendoVivo() ? "Sigue leyendo: cuando esté lista, arriba aparece «Hoy»." : k < 5 ? "Puedes seguir leyendo: lo nuevo va saliendo arriba." : "";
    caja.hidden = false;
    if (listo) rcCierre = setTimeout(() => { caja.classList.add("sale"); setTimeout(() => { caja.hidden = true; caja.classList.remove("sale"); }, 500); }, 9000);
  }

  function pintarBusca(e) {
    const antes = E.buscando; E.buscando = !!e.activa;
    busca.hidden = !e.activa; $("#carga").hidden = !e.activa; btnRecargar.classList.toggle("gira", !!e.activa);
    if (e.activa) {
      E.finLocal = Date.now() + e.restante * 1000; E.total = e.total || 120; E.rc = e;
      const k = Math.max(0, PASOS.findIndex((p) => 1 - e.restante / E.total < p[1]));
      $("#busca-fase").textContent = nombrePaso(k, e);
      pintarRecarga(e);
      $("#busca-cifras").textContent = e.revisadas ? e.revisadas.toLocaleString("es-MX") + " revisadas · " + e.paraTi.toLocaleString("es-MX") + " para ti" : "";
      if (E.deMuestra) { if (e.paraTi >= 8 && viendoVivo()) { if (arriba()) cargar(true); else pildora.hidden = false; } }
      else if (e.paraTi > E.paraTiVisto) { E.paraTiVisto = e.paraTi; if (viendoVivo()) { if (arriba()) traerNuevas(); else pildora.hidden = false; } }
    } else if (antes) {
      const n = Math.max(0, e.paraTi || 0), v = vivoDe(), enVivo = viendoVivo();
      if (E.rc) pintarRecarga(Object.assign({}, E.rc, e, { donde: e.donde || E.rc.donde }), true);
      setTimeout(() => precargar(), 4000);
      if (enVivo) {
        aviso(n ? "Lista tu edición de hoy." : "Lista tu edición. Hoy casi no hubo nada nuevo para ti.");
        if (E.deMuestra) cargar(true); else if (!arriba() && n) pildora.hidden = false;
      }
      // El lote se congela al terminar: si estaba leyendo otra recarga, la nueva queda arriba con su puntito
      const listo = async (intento) => {
        await refrescarLotes();
        const l = v && E.lotes.find((x) => x.n === v.n);
        if (l && l.vivo && intento < 4) { setTimeout(() => listo(intento + 1), 2500); return; }
        // Ya está escogida y en su orden: si sigue arriba, se le pone así (si va leyendo abajo, no se le mueve)
        if (l && enVivo && E.lote === l.n && arriba() && !ajustes.ver && !lector.open) { pildora.hidden = true; cargar(true); }
        if (l && !enVivo && E.lote !== l.n) aviso("Tu edición de hoy está lista: " + cifra(l.total) + (l.total === 1 ? " noticia." : " noticias."), "Verla", () => verLote(l.n), 10000);
      };
      listo(0);
    }
    if (antes !== E.buscando) { altoCabeza(); if (feed.querySelector(".vacio")) vacio(); }
  }
  setInterval(() => {
    if (!E.buscando) return;
    const s = Math.max(0, (E.finLocal - Date.now()) / 1000);
    $("#busca-reloj").textContent = s > 0.5 ? mmss(s) : "0:00";
    $("#busca-avance").style.width = Math.min(100, 100 - (s / E.total) * 100) + "%";
    if (E.rc) { const x = 1 - s / E.total, k = Math.max(0, PASOS.findIndex((p) => x < p[1])); $("#busca-fase").textContent = nombrePaso(k, E.rc); pintarRecarga(E.rc); }
    const chip = lotesNav.querySelector(".vivo small"); if (chip) chip.textContent = "armándose · " + mmss(s);
  }, 500);
  // Solo se pregunta mientras la app está a la vista: si se sale, la casa sabe que tiene que avisarle al terminar
  async function sondear() {
    clearTimeout(relojSondeo);
    if (document.hidden || !navigator.onLine) return;
    try { const e = await api("busqueda?mira=1"); pintarBusca(e); if (e.activa) relojSondeo = setTimeout(sondear, 2500); }
    catch { relojSondeo = setTimeout(sondear, 6000); }
  }
  // Al abrir, el número del ícono se borra: ya está viendo lo nuevo
  const borrarInsignia = () => { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); };
  borrarInsignia();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { sondear(); borrarInsignia(); } });
  // RLR · la edición del día: una por día. Si ya está (armada o armándose), solo te lleva a ella; si no, se arma ahora
  async function recargar(solo) {
    solo = solo === true;
    USO.ev("recargar", solo ? "edición sola al abrir" : ajustes.ver || "para-ti");
    if (ajustes.ver && !solo) { ajustes.ver = ""; aplicar(); }
    if (E.buscando) { if (!solo) aviso("Ya estamos armando tu edición de hoy. Las noticias van saliendo solas."); return; }
    if (!navigator.onLine) { if (!solo) aviso("Sin conexión. Cuando vuelva la señal, armamos tu edición de hoy."); return; }
    try {
      const e = await api("recargar", {});
      if (e.yaHoy) { tomarLotes(e.lotes); const h = edicionHoy(); if (h && !solo && h.n !== E.lote) verLote(h.n); else if (!solo) aviso("Tu edición de hoy ya está aquí."); return; }
      E.paraTiVisto = 0; $("#busca-avance").style.width = "0%";
      // La edición nueva no te mueve: sigues en la que estás leyendo. Solo si no había nada que leer, se ve en vivo
      const antes = E.lote;
      tomarLotes(e.lotes, !E.lote || !E.fichas.length);
      pintarBusca(e); sondear();
      // Si estás leyendo una noticia, la lista no se rehace debajo de ti: espera a que la cierres
      if (E.lote !== antes) { const pon = () => { pintarFiltros(); scrollTo({ top: 0 }); cargar(true); }; if (lector.open) lector.addEventListener("close", pon, { once: true }); else pon(); }
      const avisa = PUEDE_AVISAR && Notification.permission === "granted" && !!(await suscripcion().catch(() => null));
      aviso((solo ? "Buenos días: estamos armando tu edición de hoy." : "Estamos armando tu edición de hoy.") + (e.total && e.total <= 75 ? " Queda en un minuto y va saliendo aquí." : " Son " + Math.max(1, Math.round((e.restante || 120) / 60)) + " minutos y va saliendo aquí.") + (avisa ? " Si te sales, te aviso al terminar." : ""), null, null, 7000);
    } catch { if (!solo) aviso("No pude armar tu edición. Intenta otra vez en un momento."); }
  }
  btnRecargar.onclick = () => recargar();
  // RLR · al abrir (o al volver después de un rato): si todavía no hay edición de hoy, se arma sola. Una vez por hora, a lo más.
  const SOLA = "noticias_recarga_sola";
  function recargaSola() {
    if (E.buscando || ajustes.ver || !navigator.onLine || document.hidden || hoja.open || lector.open) return;
    if ((ajustes.bienvenida || 0) < VERSION_B || enVitrina()) return;
    if (edicionHoy() || (E.lotes || []).some((x) => x.vivo)) return;
    if (Date.now() - guarda.lee(SOLA, 0) < 3600_000) return;
    guarda.pon(SOLA, Date.now()); recargar(true);
  }
  let escondida = 0;
  document.addEventListener("visibilitychange", () => { if (document.hidden) escondida = Date.now(); else if (escondida && Date.now() - escondida > 20 * 60_000) setTimeout(recargaSola, 2500); });
  $("#detener").onclick = async () => { USO.ev("detener"); try { const d = await api("detener", {}); tomarLotes(d.lotes); } catch {} E.buscando = false; E.rc = null; $("#recarga").hidden = true; busca.hidden = true; $("#carga").hidden = true; btnRecargar.classList.remove("gira"); clearTimeout(relojSondeo); altoCabeza(); traerNuevas(); };
  pildora.onclick = () => { pildora.hidden = true; scrollTo({ top: 0, behavior: "smooth" }); cargar(true); };

  // RLR · las ediciones: la de hoy y las dos anteriores, la más nueva a la izquierda. Cada una es su propio lote:
  // la nueva no te saca de la que estás leyendo; aparece con su puntito y entras cuando quieras, justo donde te quedaste
  const lotesNav = $("#lotes"), ABIERTOS = "noticias_lotes_abiertos", LOTE = "noticias_lote";
  const vivoDe = () => (E.lotes || []).find((x) => x.vivo);
  const viendoVivo = () => !E.lote || (vivoDe() || {}).n === E.lote;
  function marcarAbierto(n) { const a = guarda.lee(ABIERTOS, []); if (!a.includes(n)) { a.push(n); guarda.pon(ABIERTOS, a.slice(-20)); } }
  function tomarLotes(l, alVivo) {
    if (!Array.isArray(l)) return;
    // La que está leyendo no se le quita aunque ya no sea de las tres últimas: sigue ahí hasta que cambie
    const leyendo = E.lote && !l.some((x) => x.n === E.lote) && (E.lotes || []).find((x) => x.n === E.lote && !x.vivo);
    E.lotes = leyendo ? [leyendo].concat(l) : l; if (E.yo) { E.yo.lotes = l; guarda.pon(PERFIL, E.yo); }
    const v = vivoDe();
    if (alVivo && v) { E.lote = v.n; guarda.pon(LOTE, v.n); marcarAbierto(v.n); }
    else if (E.lote && !E.lotes.some((x) => x.n === E.lote)) elegirLote(true);
    pintarLotes();
  }
  function elegirLote(ultimo) {
    const l = E.lotes || [];
    if (!l.length) { E.lote = null; return; }
    const g = guarda.lee(LOTE, 0);
    E.lote = !ultimo && l.some((x) => x.n === g) ? g : l[l.length - 1].n;
    guarda.pon(LOTE, E.lote); marcarAbierto(E.lote);
  }
  function textoLote(x) {
    if (x.vivo) return (x.dia ? "armándose · " : "en curso · ") + mmss(Math.max(0, (E.finLocal || x.fin) - Date.now()) / 1000);
    if (x.dia) return x.total ? cifra(x.total) + (x.total === 1 ? " noticia" : " noticias") : "sin noticias";
    return (x.total ? cifra(x.total) + " · " : "") + hace(x.fin);
  }
  // RLR · cada edición se llama por su día: Hoy, Ayer o «lun 14»; las recargas de antes conservan su número
  const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  function nombreLote(x) {
    if (!x.dia) return "Recarga " + x.n;
    const hoy = fechaHoy(), d = new Date(x.dia + "T12:00:00"), ayer = new Date(Date.now() - 864e5);
    const ay = ayer.getFullYear() + "-" + String(ayer.getMonth() + 1).padStart(2, "0") + "-" + String(ayer.getDate()).padStart(2, "0");
    return x.dia === hoy ? "Hoy" : x.dia === ay ? "Ayer" : DIAS_CORTOS[d.getDay()] + " " + d.getDate();
  }
  const edicionHoy = () => (E.lotes || []).find((x) => x.dia === fechaHoy());
  function pintarLotes() {
    const l = E.lotes || [], abiertos = guarda.lee(ABIERTOS, []);
    lotesNav.hidden = !l.length;
    lotesNav.replaceChildren(...l.slice().reverse().map((x) => {
      const on = !ajustes.ver && x.n === E.lote, nuevo = !x.vivo && !on && !abiertos.includes(x.n);
      const b = crea("button", [on ? "on" : "", x.vivo ? "vivo" : "", nuevo ? "nuevo" : ""].filter(Boolean).join(" "));
      b.type = "button"; b.dataset.n = x.n; b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", (x.dia ? "Edición de " : "") + nombreLote(x) + (x.vivo ? ", armándose" : ", " + cifra(x.total) + " noticias") + (nuevo ? ", nueva, sin abrir" : ""));
      b.append(crea("b", "", nombreLote(x)), crea("small", "", textoLote(x)));
      if (nuevo) b.append(crea("i", "lote-punto"));
      b.onclick = () => verLote(x.n);
      return b;
    }));
    // Si no caben, se recorre hasta la que está leyendo (la nueva ya está a la vista, a la izquierda)
    const on = lotesNav.querySelector(".on");
    if (on && lotesNav.scrollWidth > lotesNav.clientWidth) { const a = lotesNav.getBoundingClientRect(), b = on.getBoundingClientRect(); if (b.left < a.left || b.right > a.right) lotesNav.scrollLeft += b.left - a.left - 8; }
    else lotesNav.scrollLeft = 0;
    altoCabeza();
  }
  function verLote(n) {
    if (n === E.lote && !ajustes.ver) { scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (!ajustes.ver) guardarMemoria();
    E.lote = n; guarda.pon(LOTE, n); marcarAbierto(n);
    const xl = (E.lotes || []).find((x) => x.n === n);
    USO.ev("lote", (xl && xl.dia ? "edición " + xl.dia : "recarga " + n) + (vivoDe() && vivoDe().n === n ? " · en curso" : ""));
    ajustes.ver = ""; E.hoy = []; ponAjustes(); pintarFiltros(); pintarSaludo(); pildora.hidden = true;
    if (restaurar()) return;
    scrollTo({ top: 0 }); cargar(true);
  }
  async function refrescarLotes() { try { const r = await api("lotes"); tomarLotes(r.lotes); } catch {} }

  // RLR · filtros: buenas, neutrales y malas (cada una se prende y se apaga) y temas; se quedan como la persona los dejó.
  // ajustes.tono guarda las prendidas ("buena,neutra"); vacío son las tres
  const TONOS = ["buena", "neutra", "mala"], NOMBRE_TONO = { buena: "buenas", neutra: "neutrales", mala: "malas" };
  const tonosDe = () => (filtro().tono ? filtro().tono.split(",") : TONOS);
  const dePersona = () => ((E.yo && E.yo.seguidas) || []).find((s) => s.clave === E.persona);
  function pintarFiltros() {
    document.querySelectorAll("#secciones [data-ver]").forEach((b) => { const on = b.dataset.ver === ajustes.ver; b.classList.toggle("on", on); b.setAttribute("aria-current", on ? "page" : "false"); });
    // En Personas no van tonos ni temas: van los días y la gente que sigue
    document.querySelector("#filtros .tonos").hidden = ajustes.ver === "personas";
    $("#temas").hidden = ajustes.ver === "personas" && !((E.yo && E.yo.seguidas) || []).length;
    document.querySelectorAll(".tonos button").forEach((b) => { const on = tonosDe().includes(b.dataset.tono); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    const nav = $("#temas"); nav.replaceChildren();
    const chip = (texto, activo, fn) => { const b = crea("button", activo ? "on" : "", texto); b.type = "button"; b.setAttribute("aria-pressed", activo ? "true" : "false"); b.onclick = fn; nav.append(b); };
    // En Personas los botones son la gente que sigue, y la liga a la lista completa de quien tenga página
    if (ajustes.ver === "personas") {
      const cual = dePersona(), elige = (k) => { E.persona = k; aplicar(); };
      chip("Todas", !cual, () => elige(""));
      for (const s of (E.yo && E.yo.seguidas) || []) chip(s.nombre.split(" ").slice(0, 3).join(" "), !!cual && cual.clave === s.clave, () => elige(s.clave));
      if (cual && cual.slug) { const a = crea("a", "p-toda", "Ver sus " + Number(cual.notas).toLocaleString("es-MX") + " noticias"); a.href = "/personas/" + cual.slug; nav.prepend(a); }
      pintarCuentaPersonas(); pintarLotes(); return;
    }
    const fl = filtro();
    chip("Todo", !fl.temas.length, () => { fl.temas = []; aplicar(); });
    const temas = (E.yo && E.yo.temas) || {};
    for (const k of Object.keys(temas)) { if (k === "otros") continue; chip(temas[k], fl.temas.includes(k), () => { fl.temas = fl.temas.includes(k) ? fl.temas.filter((x) => x !== k) : fl.temas.concat(k); aplicar(); }); }
    pintarCuentaPersonas(); pintarLotes();
  }
  // Al volver a «Para ti» (o a un filtro que ya tenía), la lista regresa tal como estaba
  function aplicar() { setTimeout(pintarSaludo, 0); USO.ev("filtro", [ajustes.ver || "para-ti", filtro().tono || "todas", filtro().temas.join("+") || "todo"].join(" · ")); E.hoy = []; ponAjustes(); pintarFiltros(); pildora.hidden = true; if (!ajustes.ver && restaurar()) return; scrollTo({ top: 0 }); cargar(true); }
  document.querySelectorAll(".tonos button").forEach((b) => { b.onclick = () => {
    const antes = tonosDe(), k = b.dataset.tono, van = TONOS.filter((t) => (t === k ? !antes.includes(t) : antes.includes(t)));
    if (!van.length) { aviso("Deja prendida al menos una."); return; }
    if (!ajustes.ver) guardarMemoria();
    filtro().tono = van.length === TONOS.length ? "" : van.join(","); aplicar();
    aviso(van.length === TONOS.length ? "Ves todas: buenas, neutrales y malas." : "Ves " + (van.length === 1 ? "solo " : "") + van.map((t) => NOMBRE_TONO[t]).join(" y ") + ".");
  }; });
  document.querySelectorAll("#secciones [data-ver]").forEach((b) => { b.onclick = () => { if (ajustes.ver === b.dataset.ver) { scrollTo({ top: 0, behavior: "smooth" }); return; } irA(b.dataset.ver); }; });
  function irA(ver) { if (!ajustes.ver) guardarMemoria(); ajustes.ver = ver; deSeccion = { tono: "", temas: [] }; aplicar(); }
  // «Noticias» (y la marca) llevan a «Para ti» aunque ya estés en la página: con sus días y sus filtros, sin recargar
  document.querySelectorAll('.barra .modo a[href="/"], .barra .marca').forEach((a) => a.addEventListener("click", (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault(); if (ajustes.ver) irA(""); else scrollTo({ top: 0, behavior: "smooth" });
  }));

  // RLR · ajustes: Gustos · Personas · Avisos · App, en una sola hoja que recuerda dónde se quedó
  const hoja = $("#ajustes"), texto = $("#g-texto");
  function panel(p) {
    if (!["gustos", "ritmo", "personas", "avisos", "invitar", "app"].includes(p)) p = "gustos";
    hoja.querySelectorAll(".a-pestanas button").forEach((b) => { const on = b.dataset.p === p; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    hoja.querySelectorAll(".a-panel").forEach((x) => { x.hidden = x.dataset.panel !== p; });
    ajustes.panel = p; ponAjustes(); USO.ev("ajustes", p);
    if (p === "personas") pintarPersonas();
    if (p === "gustos") { pintarMedios(); pintarAprende(); }
    if (p === "avisos") { pintarAvisos(); pintarSemanal(); }
    if (p === "app") pintarApp();
    if (p === "invitar") pintarInvitar(true);
    if (p === "ritmo") pintarRitmo();
  }
  // RLR · Tu ritmo: malas por día, noches tranquilas, lo que nunca quiere ver y su dosis diaria
  const DIA_C = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], DIA_L = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], NIVELES = [0, 10, 20, 30, 50];
  const capa = () => Object.assign({ malas: [0, 0, 0, 0, 0, 0, 0], noche: 0, nunca: [], dosis: 0, propia: false }, (E.yo && E.yo.capa) || {});
  const ICONO_VETO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></svg>';
  // Lo que toca ahora, con el reloj de este equipo
  function malasAhora(c) { const d = new Date(), h = d.getHours(), noche = !!c.noche && (h >= c.noche || h < 6); return { pct: noche ? 0 : c.malas[d.getDay()] || 0, dia: d.getDay(), noche }; }
  const unoDe = (p) => ({ 10: "1 de cada 10", 20: "1 de cada 5", 30: "3 de cada 10", 50: "la mitad" }[p] || "");
  let relojCapa = 0, capaCambio = false;
  function ponCapa(parte, tipo, que) {
    if (!E.yo) return;
    E.yo.capa = Object.assign(capa(), parte, { propia: true }); guarda.pon(PERFIL, E.yo);
    capaCambio = true; pintarRitmo(); pintarSaludo();
    USO.ev(tipo, que);
    clearTimeout(relojCapa);
    relojCapa = setTimeout(() => api("capa", Object.assign({ zona: zona() }, E.yo.capa)).then((r) => { E.yo.capa = r.capa; guarda.pon(PERFIL, E.yo); }).catch(() => aviso("No se pudo guardar. Revisa tu conexión.")), 450);
  }
  function pintarRitmo() {
    const c = capa(), hoy = new Date().getDay(), ahora = malasAhora(c);
    // La semana empieza en lunes
    const sem = $("#r-semana");
    if (!sem.children.length) [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
      const b = crea("button", "r-dia"); b.type = "button"; b.dataset.d = d;
      const tubo = crea("span", "tubo"); tubo.append(crea("i", "nivel"));
      b.append(crea("span", "v"), tubo, crea("span", "d", DIA_C[d]));
      b.onclick = () => { const m = capa().malas.slice(), k = NIVELES.indexOf(m[d]); m[d] = NIVELES[(k + 1) % NIVELES.length]; ponCapa({ malas: m }, "ritmo", DIA_L[d] + " " + m[d] + " %"); };
      sem.append(b);
    });
    sem.querySelectorAll(".r-dia").forEach((b) => {
      const d = Number(b.dataset.d), p = c.malas[d] || 0;
      b.classList.toggle("on", p > 0); b.classList.toggle("hoy", d === hoy);
      b.querySelector(".v").textContent = p + " %"; b.querySelector(".nivel").style.height = (p / 50) * 100 + "%";
      b.setAttribute("aria-label", DIA_L[d] + (d === hoy ? " (hoy)" : "") + ": " + (p ? "hasta " + p + " % de malas noticias" : "solo buenas") + ". Toca para cambiar.");
    });
    const linea = $("#r-hoy"); linea.textContent = "";
    if (ahora.noche) linea.append(crea("b", "", "Ahora es noche tranquila:"), " solo buenas hasta las 6:00.");
    else if (ahora.pct) linea.append(crea("b", "", "Hoy " + DIA_L[hoy] + ":"), " hasta " + unoDe(ahora.pct) + " puede ser mala, y solo si es importante.");
    else linea.append(crea("b", "", "Hoy " + DIA_L[hoy] + ":"), " solo buenas noticias.");
    $("#r-noche").value = String(c.noche || 0);
    // Nunca quiero ver: temas de un toque y palabras sueltas
    const grupos = (E.yo && E.yo.grupos) || {}, caja = $("#r-grupos");
    caja.replaceChildren(...Object.entries(grupos).map(([k, n]) => {
      const b = crea("button"), on = c.nunca.includes("@" + k); b.type = "button"; b.innerHTML = ICONO_VETO; b.append(n); b.setAttribute("aria-pressed", on ? "true" : "false");
      b.onclick = () => { const l = capa().nunca.filter((x) => x !== "@" + k); if (!on) l.push("@" + k); ponCapa({ nunca: l }, "nunca", (on ? "quitó " : "agregó ") + n); };
      return b;
    }));
    $("#r-palabras").replaceChildren(...c.nunca.filter((x) => !x.startsWith("@")).map((t) => {
      const li = crea("li"), x = crea("button"); li.append(t); x.type = "button"; x.innerHTML = SVG.tacha; x.setAttribute("aria-label", "Volver a ver «" + t + "»");
      x.onclick = () => ponCapa({ nunca: capa().nunca.filter((y) => y !== t) }, "nunca", "quitó " + t); li.append(x); return li;
    }));
    const dosis = $("#r-dosis");
    dosis.replaceChildren(...[0, 10, 20, 30, 50].map((n) => {
      const b = crea("button", "", n ? String(n) : "Sin límite"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", c.dosis === n ? "true" : "false");
      if (n) b.setAttribute("aria-label", n + " noticias al día");
      b.onclick = () => { if (capa().dosis !== n) ponCapa({ dosis: n }, "dosis", n ? n + " al día" : "sin límite"); };
      return b;
    }));
  }
  $("#r-noche").onchange = (ev) => ponCapa({ noche: Number(ev.target.value) }, "ritmo", "noches tranquilas " + (ev.target.value === "0" ? "no" : ev.target.value + ":00"));
  $("#r-forma").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const campo = $("#r-palabra"), t = campo.value.replace(/\s+/g, " ").trim(), c = capa();
    if (t.length < 2) return;
    const tope = (E.yo && E.yo.topeNunca) || 30;
    if (c.nunca.length >= tope) { aviso("Ya tienes " + tope + ". Quita alguna para agregar otra."); return; }
    if (c.nunca.some((x) => x.toLowerCase() === t.toLowerCase())) { campo.value = ""; return; }
    campo.value = ""; ponCapa({ nunca: c.nunca.concat(t) }, "nunca", "agregó " + t);
  });

  // RLR · una frase para cada hora del día, de la medianoche a las once de la noche; si la app sigue abierta, cambia sola en punto
  const SALUDOS = ["Feliz medianoche", "Buenas madrugadas", "La noche es tuya", "Qué calma a esta hora", "Ya casi amanece", "Buenos amaneceres",
    "Qué gusto madrugar", "Que el café te quede perfecto", "Buenos días", "Buen arranque de día", "Linda mañana", "Que rinda la mañana",
    "Feliz mediodía", "Buen provecho", "Buenas tardes", "Que rinda la tarde", "Buena tarde", "Date un respiro",
    "Lindo atardecer", "Bienvenida la noche", "Buenas noches", "Linda noche", "Que sea una noche tranquila", "Buen cierre de día"];
  (function cadaHora() { setTimeout(() => { pintarSaludo(); cadaHora(); }, 36e5 - Date.now() % 36e5 + 500); })();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) pintarSaludo(); });
  // RLR · el saludo de arriba: su nombre y lo que hoy le toca, sin más
  function pintarSaludo() {
    const el = $("#saludo");
    if (ajustes.ver || !E.yo) { el.hidden = true; return; }
    const q = window.LoginCT && LoginCT.quien && LoginCT.quien();
    const nombre = q && q.name ? (q.name.split(" ").find((w) => w && !/^(ing|lic|dr|dra|mtro|mtra|arq|sr|sra)\.?$/i.test(w)) || "") : "";
    const c = capa(), h = new Date().getHours(), ahora = malasAhora(c);
    const partes = [];
    if (c.propia && ajustes.tono === "buena") { if (ahora.noche) partes.push("noche tranquila: solo buenas"); else if (ahora.pct) partes.push("hoy " + DIA_L[ahora.dia] + " aceptas hasta " + ahora.pct + " % de malas"); }
    if (c.propia && c.dosis) partes.push("tu dosis: " + c.dosis);
    if (rachaDias() >= 2) partes.push("llevas " + rachaDias() + " días seguidos al día");
    if (!nombre && !partes.length) { el.hidden = true; return; }
    el.textContent = "";
    el.append(crea("b", "", SALUDOS[h] + (nombre ? ", " + nombre : "") + "."));
    if (partes.length) { const t = partes.join(" · "); el.append(t.charAt(0).toUpperCase() + t.slice(1) + "."); }
    el.hidden = false;
  }

  // RLR · «Ya estás al día»: al completar su dosis la lista se detiene (y si quiere, sigue)
  const HOY_K = "noticias_hoy";
  const diaLocal = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  function hoyLeido() { const h = guarda.lee(HOY_K, null); return h && h.dia === diaLocal() ? h : { dia: diaLocal(), ids: [], seguir: false }; }
  function contarHoy(id) { const h = hoyLeido(); if (h.ids.includes(id)) return; h.ids.push(id); if (h.ids.length > 500) h.ids = h.ids.slice(-500); guarda.pon(HOY_K, h); revisarRacha(); }

  // RLR · la racha: un día cuenta si abrió una noticia o vio al menos 10 tarjetas. Se anota una vez al día y se festeja desde el día 2.
  function fechaHoy() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  const rachaDias = () => (E.yo && E.yo.racha && E.yo.racha.dias) || 0;
  alVerTarjeta = () => { const h = hoyLeido(); h.vistas = (h.vistas || 0) + 1; guarda.pon(HOY_K, h); if (h.vistas === 10) revisarRacha(); };
  function revisarRacha() {
    const h = hoyLeido(); if (h.racha || !(h.ids.length >= 1 || (h.vistas || 0) >= 10)) return;
    h.racha = true; guarda.pon(HOY_K, h);
    api("racha", { dia: fechaHoy() }).then((r) => {
      if (!r || !r.racha || !E.yo) return;
      E.yo.racha = r.racha; guarda.pon(PERFIL, E.yo); pintarSaludo();
      if (r.racha.nuevo && r.racha.dias >= 2) { USO.ev("racha", r.racha.dias + " días", null, r.racha.dias); setTimeout(() => aviso(r.racha.dias >= r.racha.mejor && r.racha.dias > 2 ? "Llevas " + r.racha.dias + " días seguidos al día. Tu mejor racha." : "Llevas " + r.racha.dias + " días seguidos al día."), 900); }
    }).catch(() => { const x = hoyLeido(); x.racha = false; guarda.pon(HOY_K, x); });
  }
  let corteDia = null;
  function proximoResumen() {
    const a = E.yo && E.yo.avisos; if (!a || !a.resumen) return "";
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), hs = [1, 2].filter((n) => a["on" + n] !== 0).map((n) => a["hora" + n]).filter((x) => x != null).sort((x, y) => x - y);
    const sig = hs.find((x) => x > m); return sig != null ? aHora(sig) : hs.length ? "mañana a las " + aHora(hs[0]) : "";
  }
  function ponerAlDia(intento) {
    const viejo = feed.querySelector(".aldia"), d = capa().dosis, h = hoyLeido();
    if (ajustes.ver || !d || !E.fichas.length) { if (viejo) viejo.remove(); feed.classList.remove("cerrado"); return; }
    if (!corteDia || corteDia.serie !== E.serie || corteDia.dosis !== d) corteDia = { serie: E.serie, dosis: d, base: new Set(h.ids), id: undefined };
    if (corteDia.id === undefined) {
      let n = corteDia.base.size, id;
      if (n >= d) id = null;
      else for (const f of E.fichas) if (!corteDia.base.has(f.id) && ++n >= d) { id = f.id; break; }
      if (id === undefined) { if (viejo) viejo.remove(); feed.classList.remove("cerrado"); return; }   // aún no llega a su dosis
      corteDia.id = id;
    }
    const tras = corteDia.id && cartaDe(corteDia.id);
    if (corteDia.id && !tras) { if (!intento) { corteDia.id = undefined; ponerAlDia(true); } return; }
    if (!viejo || viejo.dataset.tras !== String(corteDia.id) || viejo.classList.contains("seguir") !== !!h.seguir) {
      if (viejo) viejo.remove();
      const el = crea("section", "aldia" + (h.seguir ? " seguir" : "")); el.dataset.tras = String(corteDia.id);
      if (h.seguir) el.textContent = "Aquí completaste tus " + d + " de hoy";
      else {
        const ic = crea("span", "aldia-ic"); ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        const sig = proximoResumen(), b = crea("button", "boton", "Seguir viendo de todos modos"); b.type = "button";
        b.onclick = () => { const x = hoyLeido(); x.seguir = true; guarda.pon(HOY_K, x); USO.ev("aldia", "siguió viendo", null, d); ponerAlDia(); };
        el.append(ic, crea("b", "", "Ya estás al día"), crea("p", "", "Estas eran tus " + d + " noticias de hoy. Lo demás puede esperar."));
        if (rachaDias() >= 2) el.append(crea("p", "aldia-sig", "Llevas " + rachaDias() + " días seguidos al día."));
        if (sig) el.append(crea("p", "aldia-sig", "Tu próximo resumen llega " + (/^mañana/.test(sig) ? sig : "a las " + sig) + "."));
        el.append(b);
        if (!h.vioAlDia) { h.vioAlDia = true; guarda.pon(HOY_K, h); USO.ev("aldia", "se mostró", null, d); }
      }
      if (tras) tras.after(el); else feed.prepend(el);
    }
    feed.classList.toggle("cerrado", !h.seguir);
    pintarFin();
  }

  // RLR · dónde vive: país y ciudad (lo que trae la conexión solo se propone)
  const lugarActual = () => (E.yo && (E.yo.lugar || E.yo.sugerido)) || { pais: "MX", ciudad: "Torreón" };
  const lugarEn = (c) => ({ pais: c.querySelector("[data-pais]").value, ciudad: c.querySelector("[data-ciudad]").value.replace(/\s+/g, " ").trim() });
  const mismoLugar = (a, b) => !!a && !!b && a.pais === b.pais && (a.ciudad || "").toLowerCase() === (b.ciudad || "").toLowerCase();
  function pintarLugar() {
    const l = lugarActual(), paises = (E.yo && E.yo.paises) || { MX: "México" };
    document.querySelectorAll("[data-lugar]").forEach((c) => {
      const sel = c.querySelector("[data-pais]");
      if (sel.options.length !== Object.keys(paises).length) sel.replaceChildren(...Object.entries(paises).map(([k, v]) => { const o = document.createElement("option"); o.value = k; o.textContent = v; return o; }));
      sel.value = paises[l.pais] ? l.pais : "MX";
      c.querySelector("[data-ciudad]").value = l.ciudad || "";
    });
  }
  async function guardarLugar(l, buscar) {
    USO.ev("lugar", [l.ciudad, l.pais].filter(Boolean).join(", "));
    const r = await api("lugar", { pais: l.pais, ciudad: l.ciudad, buscar });
    E.yo.lugar = r.lugar; E.yo.sugerido = null; guarda.pon(PERFIL, E.yo);
    if (r.busqueda && r.busqueda.activa) { E.paraTiVisto = 0; $("#busca-avance").style.width = "0%"; tomarLotes(r.busqueda.lotes, false); pintarBusca(r.busqueda); sondear(); }
    return r;
  }
  $("#g-lugar").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const l = lugarEn($("#g-lugar")), b = $("#g-lugar").querySelector("button[type=submit]");
    b.disabled = true;
    try { await guardarLugar(l, true); hoja.close(); aviso("Anotado. Ya salí a buscar lo de " + (l.ciudad || ((E.yo.paises || {})[l.pais]) || "tu país") + "."); }
    catch { aviso("No se pudo guardar. Intenta otra vez."); }
    finally { b.disabled = false; }
  });

  // RLR · su IA platicó con nosotros y le preseleccionó sus gustos (por su correo): aquí solo los confirma
  function confirmarIa(ia) {
    if (document.getElementById("ia-conf")) return;
    const e = (x) => String(x == null ? "" : x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const chips = (xs) => xs.map((x) => '<span class="ia-ch">' + e(x) + "</span>").join("");
    const d = document.createElement("dialog"); d.id = "ia-conf"; d.className = "ia-conf";
    d.innerHTML = '<p class="ia-tag">✦ Preseleccionado por tu IA · ' + e(ia.agente) + '</p><h2>Tu IA ya te armó tus noticias</h2><p class="ia-sub">Esto es lo que le contó de ti a Noticias. Si está bien, confírmalo y tu edición se arma con esto.</p>' +
      (ia.temas && ia.temas.length ? '<h3>Tus temas</h3><div class="ia-chs">' + chips(ia.temas) + "</div>" : "") +
      (ia.dia ? '<h3>Tu día a día</h3><p class="ia-dia">' + e(ia.dia.length > 320 ? ia.dia.slice(0, 319) + "…" : ia.dia) + "</p>" : "") +
      (ia.personas && ia.personas.length ? '<h3>A quién sigues</h3><div class="ia-chs">' + chips(ia.personas) + "</div>" : "") +
      (ia.nunca && ia.nunca.length ? '<h3>Nunca quieres ver</h3><div class="ia-chs ia-no">' + chips(ia.nunca) + "</div>" : "") +
      '<div class="ia-bots"><button type="button" class="ia-si">Confirmar mis gustos</button><button type="button" class="ia-cambia">Confirmar y cambiar algo</button><button type="button" class="ia-no-son">No son míos</button></div>';
    document.body.appendChild(d); d.showModal(); USO.ev("ia", "preseleccion", ia.agente);
    const listo = async (cambiar) => {
      d.querySelectorAll("button").forEach((b) => (b.disabled = true)); d.querySelector(".ia-si").textContent = "Armando tu edición…";
      try { await api("platica/confirmar", { id: ia.id }); ajustes.bienvenida = VERSION_B; if (cambiar) ajustes._abrir = "gustos"; ponAjustes(); USO.ev("ia", "confirmo", ia.agente); location.reload(); }
      catch { d.close(); d.remove(); aviso("No pude confirmarlos. Intenta de nuevo."); }
    };
    d.querySelector(".ia-si").onclick = () => listo(false);
    d.querySelector(".ia-cambia").onclick = () => listo(true);
    d.querySelector(".ia-no-son").onclick = () => { ajustes["iaNo_" + ia.id] = 1; ponAjustes(); api("platica/descartar", { id: ia.id }).catch(() => null); d.close(); d.remove(); };
    d.addEventListener("cancel", () => { ajustes["iaNo_" + ia.id] = 1; ponAjustes(); d.remove(); });
  }
  function abrirAjustes(p) {
    const gi = $("#g-ia"); if (gi) { gi.hidden = !(E.yo && E.yo.deIa); gi.textContent = "✦ Preseleccionado por tu IA · " + ((E.yo && E.yo.deIa) || ""); }
    texto.value = (E.yo && E.yo.gustos) || ""; $("#g-ideas")._pinta(); $("#g-casa").hidden = !(E.yo && E.yo.propio); pintarLugar(); pintarPaises();
    panel(p || ajustes.panel || "gustos");
    if (!hoja.open) hoja.showModal();
    if (matchMedia("(min-width:700px)").matches) { if ((p || ajustes.panel) === "personas") $("#p-nombre").focus(); else if (!p || p === "gustos") texto.focus(); }
  }
  document.querySelectorAll("[data-ajustes]").forEach((b) => { b.onclick = () => abrirAjustes(); });
  hoja.querySelectorAll(".a-pestanas button").forEach((b) => { b.onclick = () => panel(b.dataset.p); });
  hoja.querySelector("[data-cerrar]").onclick = () => hoja.close();
  hoja.addEventListener("click", (ev) => { if (ev.target === hoja) hoja.close(); });
  // Al cerrar Ajustes, si cambió su ritmo, la lista se rehace a su medida
  hoja.addEventListener("close", () => {
    if (!capaCambio) return; capaCambio = false;
    setTimeout(() => { if (ajustes.ver) return; scrollTo({ top: 0 }); cargar(true); aviso("Listo: tu feed ya va a tu ritmo."); }, relojCapa ? 600 : 0);
  });
  // RLR · los temas se tocan y se marcan; tocarlos otra vez los quita. Lo que vale es el texto: ahí se ve todo lo elegido
  const partesDe = (v) => v.split(/[,;\n]+|\.\s+|\.$/).map((x) => x.trim()).filter(Boolean);
  const CONTRARIOS = { "política": "nada de política", "nada de política": "política" };
  function ideasEn(caja, campo) {
    const pinta = () => { const hay = new Set(partesDe(campo.value).map((x) => x.toLowerCase())); for (const b of caja.children) { const on = hay.has(b.dataset.t); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); } };
    caja.replaceChildren(...IDEAS.map((t) => {
      const b = crea("button", "", t); b.type = "button"; b.dataset.t = t.toLowerCase();
      b.onclick = () => {
        const mio = b.dataset.t, partes = partesDe(campo.value), quita = partes.some((x) => x.toLowerCase() === mio);
        const l = partes.filter((x) => x.toLowerCase() !== mio && (quita || x.toLowerCase() !== CONTRARIOS[mio])); if (!quita) l.push(t);
        const junto = l.join(", "); if (junto.length > 900) { aviso("Ya son muchos. Quita alguno para agregar otro."); return; }
        campo.value = junto; pinta();
      };
      return b;
    }));
    campo.addEventListener("input", pinta); caja._pinta = pinta; pinta();
  }
  ideasEn($("#g-ideas"), texto);
  // RLR · países de su feed: cada uno con su bandera y cuántas noticias trae; tocarlo lo quita (o lo vuelve a poner)
  let paisesFuera = null;
  async function pintarPaises() {
    const caja = $("[data-paises]"); if (!caja) return;
    try {
      const r = await api("paises"); paisesFuera = new Set(r.fuera || []);
      caja.replaceChildren(...r.paises.map((p) => {
        const b = crea("button", "pa" + (paisesFuera.has(p.cc) ? " fuera" : "")); b.type = "button";
        b.append(crea("span", "pa-b", p.b), crea("span", "", p.nombre), crea("small", "", cifra(p.n)));
        b.setAttribute("aria-pressed", paisesFuera.has(p.cc) ? "false" : "true");
        b.title = paisesFuera.has(p.cc) ? "Volver a ver noticias de " + p.nombre : "Quitar las noticias de " + p.nombre;
        b.onclick = async () => {
          const quita = !paisesFuera.has(p.cc); quita ? paisesFuera.add(p.cc) : paisesFuera.delete(p.cc);
          b.classList.toggle("fuera", quita); b.setAttribute("aria-pressed", quita ? "false" : "true");
          USO.ev("paises", quita ? "quitó" : "puso", p.cc);
          try { await api("paises", { fuera: [...paisesFuera] }); capaCambio = true; } catch { aviso("No se pudo guardar. Intenta otra vez."); }
        };
        return b;
      }));
    } catch { caja.replaceChildren(crea("p", "a-nota", "No se pudieron cargar los países.")); }
  }
  async function guardarGustos(valor) {
    USO.ev("gustos", valor ? "cambió" : "borró", null, (valor || "").length);
    const b = $("#g-guardar"), rotulo = b.textContent; b.disabled = true; b.textContent = "Guardando…";
    try {
      const r = await api("gustos", { gustos: valor });
      E.yo = Object.assign(E.yo || {}, { propio: r.propio, gustos: r.gustos, resumen: r.resumen });
      hoja.close(); ajustes.saludo = true; ajustes.ver = ""; ponAjustes(); pintarFiltros();
      E.paraTiVisto = 0; $("#busca-avance").style.width = "0%";
      if (r.busqueda && r.busqueda.activa) { tomarLotes(r.busqueda.lotes, true); pintarBusca(r.busqueda); sondear(); aviso("Anotado. Ya salí a buscar lo que te gusta."); } else aviso("Anotado.");
      scrollTo({ top: 0 }); cargar(true);
    } catch { aviso("No se pudo guardar. Intenta otra vez."); }
    finally { b.disabled = false; b.textContent = rotulo; }
  }
  $("#g-forma").addEventListener("submit", (ev) => { ev.preventDefault(); guardarGustos(texto.value.trim()); });
  $("#g-casa").onclick = () => guardarGustos("");

  // RLR · el texto aparece poco a poco, como si se fuera tecleando
  function escribir(campo, nuevo) {
    return new Promise((listo) => {
      const base = campo.value.trim(), inicio = base ? base + (/[.!?…]$/.test(base) ? " " : ". ") : "";
      const paso = Math.max(1, Math.round(nuevo.length / 80)); let i = 0;
      campo.classList.add("escribe");
      (function tecla() {
        i = Math.min(nuevo.length, i + paso); campo.value = inicio + nuevo.slice(0, i); campo.scrollTop = campo.scrollHeight;
        if (i < nuevo.length) setTimeout(tecla, 16); else { campo.classList.remove("escribe"); listo(); }
      })();
    });
  }
  const recorta = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);

  // RLR · dictar y subir archivos: cada caja de gustos trae su micrófono con onditas y su clip
  const PUEDE_DICTAR = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  function prepararCaja(caja) {
    const campo = caja.querySelector("textarea"), mic = caja.querySelector("[data-mic]"), voz = caja.querySelector(".g-voz");
    const lienzo = voz.querySelector("canvas"), vivo = voz.querySelector(".g-vivo"), estado = caja.querySelector("[data-estado]"), archivo = caja.querySelector("[data-archivo]");
    let g = null, pidiendo = false;
    const dlg = caja.closest("dialog");
    if (!PUEDE_DICTAR) mic.hidden = true;
    mic.onclick = () => (g ? parar() : pidiendo ? null : empezar());
    // Al cerrar la ventana, el micrófono se apaga y lo grabado se tira: no se manda nada
    if (dlg) dlg.addEventListener("close", () => { if (g) { g.tirar = true; parar(); } });

    async function empezar() {
      let flujo;
      pidiendo = true;
      try { flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      catch (e) { aviso(e && e.name === "NotAllowedError" ? "Para dictar, permite el micrófono en tu navegador." : "No encontré un micrófono en este equipo."); return; }
      finally { pidiendo = false; }
      if (dlg && !dlg.open) { flujo.getTracks().forEach((t) => t.stop()); return; }   // cerró mientras daba el permiso
      const tipo = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
      let rec;
      try { rec = new MediaRecorder(flujo, tipo ? { mimeType: tipo, audioBitsPerSecond: 32000 } : undefined); } catch { rec = new MediaRecorder(flujo); }
      const Ctx = window.AudioContext || window.webkitAudioContext, ctx = Ctx ? new Ctx() : null;
      let an = null;
      if (ctx) { an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = 0.7; ctx.createMediaStreamSource(flujo).connect(an); if (ctx.state === "suspended") ctx.resume().catch(() => {}); }
      g = { rec, flujo, ctx, trozos: [], tipo: (rec.mimeType || tipo || "audio/webm").split(";")[0], inicio: Date.now(), parcialEn: Date.now() - 800, enVuelo: false, cuadro: 0 };
      rec.ondataavailable = (ev) => { if (ev.data && ev.data.size && g) { g.trozos.push(ev.data); parcial(); } };
      rec.onstop = terminar;
      rec.start(1000);
      caja.classList.add("graba"); voz.hidden = false; vivo.textContent = "Te escucho…"; vivo.classList.add("tenue");
      mic.querySelector("span").textContent = "Listo"; mic.setAttribute("aria-pressed", "true");
      g.tope = setTimeout(parar, 120000);
      dibujar(an);
    }
    function parar() { if (!g || g.rec.state === "inactive") return; clearTimeout(g.tope); try { g.rec.stop(); } catch { terminar(); } }

    // Mientras habla, cada pocos segundos aparece lo que va diciendo
    async function parcial() {
      const yo = g;
      if (!yo || yo.enVuelo || Date.now() - yo.parcialEn < 2800 || yo.rec.state !== "recording") return;
      yo.enVuelo = true; yo.parcialEn = Date.now();
      try { const r = await apiCrudo("dictado?parcial=1", new Blob(yo.trozos, { type: yo.tipo }), { "content-type": yo.tipo }); if (g === yo && r.texto) { vivo.textContent = r.texto; vivo.classList.remove("tenue"); } } catch {}
      yo.enVuelo = false;
    }

    async function terminar() {
      const yo = g; if (!yo) return; g = null;
      cancelAnimationFrame(yo.cuadro); yo.flujo.getTracks().forEach((t) => t.stop()); if (yo.ctx) yo.ctx.close().catch(() => {});
      mic.querySelector("span").textContent = "Dictar"; mic.removeAttribute("aria-pressed"); caja.classList.remove("graba");
      const audio = new Blob(yo.trozos, { type: yo.tipo });
      if (yo.tirar || audio.size < 1500 || Date.now() - yo.inicio < 1000) { voz.hidden = true; return; }
      caja.classList.add("piensa"); vivo.textContent = "Escribiendo lo que dijiste…"; vivo.classList.add("tenue");
      try {
        const r = await apiCrudo("dictado", audio, { "content-type": yo.tipo });
        voz.hidden = true; caja.classList.remove("piensa");
        if (r.texto) await escribir(campo, r.texto); else aviso("No alcancé a oírte. Intenta otra vez, un poco más cerca.");
      } catch (e) { voz.hidden = true; caja.classList.remove("piensa"); aviso(e.codigo === "tope" ? "Por hoy ya dictaste mucho; puedes escribirlo." : "No pude escribir lo que dijiste. Intenta otra vez."); }
    }

    // Las onditas: barras que crecen con la voz, del centro hacia los lados
    function dibujar(an) {
      const c = lienzo.getContext("2d"), datos = an ? new Uint8Array(an.frequencyBinCount) : null, onda = an ? new Uint8Array(an.fftSize) : null, px = devicePixelRatio || 1;
      const W = (lienzo.width = Math.max(200, lienzo.clientWidth * px)), H = (lienzo.height = Math.max(40, lienzo.clientHeight * px));
      const N = Math.max(18, Math.min(48, Math.round(W / (14 * px)))), hueco = W / N, alto = new Array(N).fill(0.05);
      const yo = g;
      (function cuadro() {
        if (g !== yo) return;
        c.clearRect(0, 0, W, H);
        // Qué tan fuerte habla (para toda la onda) y en qué tonos (para que cada barra se mueva distinto)
        let nivel = 0.25;
        if (an) { an.getByteFrequencyData(datos); an.getByteTimeDomainData(onda); let q = 0; for (let j = 0; j < onda.length; j++) { const d = (onda[j] - 128) / 128; q += d * d; } nivel = Math.min(1, Math.sqrt(q / onda.length) * 5); }
        const t = Date.now() / 1000;
        for (let i = 0; i < N; i++) {
          const k = Math.abs(i - (N - 1) / 2) / (N / 2);
          const tono = datos ? datos[1 + Math.floor((1 - k) * 22 + (i % 3))] / 255 : 0.5 + 0.5 * Math.sin(t * 3 + i);
          const v = nivel * (1 - k * 0.55) * (0.55 + 0.45 * tono) * (0.85 + 0.15 * Math.sin(t * 9 + i * 1.7));
          alto[i] += (Math.max(0.05, v) - alto[i]) * 0.32;
          const h = Math.max(3 * px, alto[i] * H * 0.95), w = hueco * 0.5, x = i * hueco + (hueco - w) / 2, y = (H - h) / 2;
          c.globalAlpha = 0.45 + Math.min(0.55, alto[i]); c.fillStyle = "#f7931a"; c.beginPath();
          if (c.roundRect) c.roundRect(x, y, w, h, w / 2); else c.rect(x, y, w, h);
          c.fill();
        }
        yo.cuadro = requestAnimationFrame(cuadro);
      })();
    }

    // Un archivo: se lee, se sacan sus temas y no se guarda
    archivo.onchange = async () => {
      const f = archivo.files && archivo.files[0]; archivo.value = "";
      if (!f) return;
      if (f.size > 8e6) { aviso("Ese archivo pesa más de 8 MB. Prueba con uno más ligero."); return; }
      estado.textContent = "Leyendo «" + recorta(f.name, 26) + "»…"; caja.classList.add("piensa");
      try {
        const r = await apiCrudo("archivo", f, { "content-type": f.type || "application/octet-stream", "x-nombre": encodeURIComponent(f.name.slice(0, 80)) });
        if (r.gustos) await escribir(campo, r.gustos);
        if (r.medios && r.medios.length) sugerirMedios(r.medios);
        estado.textContent = r.gustos ? "Listo. Agregué lo que encontré; el archivo no se guarda." : "";
        if (!r.gustos) aviso("No encontré temas en ese archivo.");
      } catch (e) {
        estado.textContent = "";
        aviso(e.codigo === "ilegible" ? "No pude leer ese archivo. Prueba con un PDF, una foto o un documento." : e.codigo === "tope" ? "Por hoy ya subiste varios archivos." : e.codigo === "grande" ? "Ese archivo pesa más de 8 MB." : "No pude leer el archivo. Intenta otra vez.");
      } finally { caja.classList.remove("piensa"); setTimeout(() => { if (estado.textContent.startsWith("Listo")) estado.textContent = ""; }, 7000); }
    };
  }
  document.querySelectorAll("[data-gustos]").forEach(prepararCaja);

  // RLR · lo que va aprendiendo de cada quien, a la vista
  const plural = (k, uno, varios) => cifra(k) + " " + (k === 1 ? uno : varios);
  function pintarAprende() {
    const a = (E.yo && E.yo.aprendido) || {};
    $("#g-aprende-texto").textContent = a.resumen || "Todavía estoy aprendiendo. Lo que lees completo, lo que guardas y lo que quitas me dicen qué ponerte primero.";
    $("#g-aprende-cifras").textContent = [plural(a.favoritas || 0, "favorita", "favoritas"), plural(a.abiertas || 0, "abierta", "abiertas"), plural(a.quitadas || 0, "quitada", "quitadas")].join(" · ");
    api("retrato").then(pintarRetrato).catch(() => {});
  }
  // Lo que ha leído y lo que se nota que le gusta: cada cosa se puede olvidar, borrar todo o apagarlo
  function pintarRetrato(r) {
    if (!r || r.error) return;
    const a = (E.yo && E.yo.aprendido) || {}, min = Math.round((r.ms || 0) / 6e4), caja = $("#g-retrato"), et = r.etiquetas || {}, hay = (r.mas && (r.mas.temas.length || r.mas.finos.length || r.mas.medios.length)) || (et.asuntos || []).length || (et.empresas || []).length || (et.como || []).length;
    $("#g-aprende-cifras").textContent = [r.leidas ? "Leíste " + plural(r.leidas, "noticia", "noticias") + (r.completas ? ", " + cifra(r.completas) + (r.completas === 1 ? " completa" : " completas") : "") : "", min ? plural(min, "minuto", "minutos") + " de lectura" : "", plural(a.favoritas || 0, "favorita", "favoritas"), plural(a.quitadas || 0, "quitada", "quitadas"), r.momento ? "Sueles leer en la " + r.momento : ""].filter(Boolean).join(" · ");
    $("#g-aprender").checked = r.aprende; caja.hidden = !r.aprende || (!hay && !r.menos.length); caja.replaceChildren();
    const grupo = (titulo, l, clase) => { if (!l.length) return; const d = crea("div", "a-gustan" + (clase ? " " + clase : "")); d.append(crea("small", "", titulo)); for (const x of l) { const b = crea("button", "", x.nombre); b.type = "button"; b.title = "Olvidar"; b.setAttribute("aria-label", "Olvidar " + x.nombre); b.append(crea("i", "", "×")); b.onclick = () => cambiaRetrato({ olvida: x.k }, "Olvidé lo que sabía de «" + x.nombre + "»."); d.append(b); } caja.append(d); };
    if (r.mas) { grupo("Lo que más te gusta", [...r.mas.temas, ...r.mas.finos.filter((x) => !r.mas.temas.some((t) => t.nombre === x.nombre))].slice(0, 10)); grupo("Lo que sigues de cerca", [...(et.asuntos || []), ...(et.empresas || []).filter((x) => !(et.asuntos || []).some((a) => a.nombre === x.nombre))].slice(0, 10)); grupo("Los medios que más lees", r.mas.medios); }
    // RLR · cómo lee: su enfoque, su tono y su ritmo. Salen de lo que lee, por eso no se borran una por una (se van con «Borrar lo aprendido»)
    if ((et.como || []).length) { const d = crea("div", "a-gustan como"); d.append(crea("small", "", "Cómo lees")); for (const x of et.como) d.append(crea("span", "", x.nombre)); caja.append(d); }
    grupo("Lo que menos", r.menos || [], "menos");
    $("#g-borrar").hidden = !r.leidas && !hay;
  }
  async function cambiaRetrato(c, dice) { try { const r = await api("retrato", c); USO.ev("retrato", c.olvida ? (c.olvida === "todo" ? "borrar todo" : "olvidar") : c.aprende ? "prender" : "apagar"); pintarRetrato(r); if (c.olvida === "todo" && E.yo && E.yo.aprendido) { E.yo.aprendido.resumen = ""; pintarAprende(); } guarda.pon("noticias_no_aprender", r.aprende ? 0 : 1); aviso(dice); } catch { aviso("No se pudo guardar. Intenta otra vez."); } }
  $("#g-aprender").onchange = (ev) => cambiaRetrato({ aprende: ev.target.checked }, ev.target.checked ? "Listo: vuelvo a aprender de lo que lees." : "Listo: ya no aprendo de lo que lees.");
  { let seguro = 0; $("#g-borrar").onclick = () => { const b = $("#g-borrar"); if (Date.now() - seguro > 6000) { seguro = Date.now(); b.textContent = "Toca otra vez para borrar todo"; setTimeout(() => { b.textContent = "Borrar lo aprendido"; }, 6000); return; } seguro = 0; b.textContent = "Borrar lo aprendido"; cambiaRetrato({ olvida: "todo" }, "Borré todo lo que había aprendido de ti."); }; }

  // RLR · medios favoritos
  function pintarMedios() {
    const lista = (E.yo && E.yo.medios) || [];
    document.querySelectorAll("[data-lista-medios]").forEach((ul) => {
      ul.replaceChildren(...lista.map((m) => {
        const li = crea("li"); li.append(crea("span", "ini", iniciales(m.nombre.replace(/^(el|la|the)\s+/i, "")) || "•"));
        const t = crea("div", "m-texto"); t.append(crea("b", "", m.nombre), crea("small", "", m.dominio)); li.append(t);
        const q = crea("button"); q.type = "button"; q.innerHTML = X; q.title = "Quitar"; q.setAttribute("aria-label", "Quitar " + m.nombre);
        q.onclick = async () => { li.style.opacity = ".4"; try { const r = await api("medios", { quitar: m.dominio }); E.yo.medios = r.medios; pintarMedios(); } catch { li.style.opacity = ""; aviso("No se pudo. Intenta otra vez."); } };
        li.append(q); return li;
      }));
      if (!lista.length) ul.append(crea("li", "vacia", "Aún no agregas medios"));
    });
  }
  async function agregarMedio(nombre, boton) {
    USO.ev("medio", nombre);
    if (boton) boton.disabled = true;
    try {
      const r = await api("medios", { agregar: nombre });
      if (r.error === "tope") aviso("Ya tienes el máximo de medios. Quita uno para agregar otro.");
      else if (r.error === "tope-dia") aviso("Por hoy ya agregaste muchos.");
      else if (r.error) aviso("No encontré «" + recorta(nombre, 30) + "». Prueba con su sitio, por ejemplo: reforma.com");
      else { E.yo.medios = r.medios; pintarMedios(); aviso("Listo: " + r.medio.nombre + "."); return true; }
    } catch { aviso("No se pudo. Intenta otra vez."); }
    finally { if (boton) boton.disabled = false; }
    return false;
  }
  document.querySelectorAll("form[data-forma-medios]").forEach((forma) => forma.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const campo = forma.querySelector("input"), b = forma.querySelector("button"), v = campo.value.trim();
    if (v.length < 2) { campo.focus(); return; }
    const rotulo = b.textContent; b.textContent = "Buscando…";
    if (await agregarMedio(v, b)) campo.value = "";
    b.textContent = rotulo;
  }));
  function sugerirMedios(nombres) {
    const ya = ((E.yo && E.yo.medios) || []).map((m) => m.nombre.toLowerCase());
    document.querySelectorAll("[data-sugeridos]").forEach((div) => {
      div.replaceChildren(...nombres.filter((n) => !ya.includes(n.toLowerCase())).map((n) => { const b = crea("button", "", n); b.type = "button"; b.onclick = async () => { if (await agregarMedio(n, b)) { b.remove(); div.hidden = !div.children.length; } }; return b; }));
      div.hidden = !div.children.length;
    });
  }

  // RLR · personas que sigue
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const CAMPANA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20a2 2 0 0 0 4 0"/><path class="raya" d="M4 4l16 16"/></svg>';
  function iniciales(n) { const p = n.split(" ").filter(Boolean); return ((p[0] || "")[0] + ((p[1] || "")[0] || "")).toUpperCase(); }
  function pintarPersonas() {
    const gente = (E.yo && E.yo.seguidas) || [];
    document.querySelectorAll("[data-lista-personas]").forEach((lista) => {
      lista.replaceChildren(...gente.map((s) => {
        const li = crea("li"), tx = crea(s.slug ? "a" : "span", "p-de"); if (s.slug) tx.href = "/personas/" + s.slug;
        tx.append(crea("b", "", s.nombre), crea("small", "", s.slug ? (s.notas ? Number(s.notas).toLocaleString("es-MX") + " noticias · ver su lista" : "Juntando sus noticias") : "Solo tú ves su lista"));
        const c = crea("button", "p-avisa" + (s.aviso ? " on" : "")); c.type = "button"; c.innerHTML = CAMPANA; c.setAttribute("aria-pressed", s.aviso ? "true" : "false"); c.title = s.aviso ? "Te avisa" : "Sin avisos"; c.setAttribute("aria-label", "Avisarme de " + s.nombre);
        c.onclick = async () => { c.disabled = true; try { const r = await api("personas", { avisos: s.clave, si: s.aviso ? 0 : 1 }); E.yo.seguidas = r.seguidas; E.yo.nuevasPersonas = r.nuevasPersonas; pintarPersonas(); pintarCuentaPersonas(); aviso(s.aviso ? "Ya no te aviso de " + s.nombre.split(" ")[0] + ". Su lista sigue al día." : "Te aviso cuando salga algo de " + s.nombre.split(" ")[0] + "."); } catch { c.disabled = false; aviso("No se pudo. Intenta otra vez."); } };
        li.append(crea("span", "ini", iniciales(s.nombre)), tx, c);
        const q = crea("button"); q.type = "button"; q.innerHTML = X; q.title = "Dejar de seguir"; q.setAttribute("aria-label", "Dejar de seguir a " + s.nombre);
        q.onclick = async () => { li.style.opacity = ".4"; try { const r = await api("personas", { quitar: s.clave }); E.yo.seguidas = r.seguidas; E.yo.nuevasPersonas = r.nuevasPersonas; pintarPersonas(); pintarCuentaPersonas(); if (ajustes.ver === "personas") cargar(true); } catch { li.style.opacity = ""; aviso("No se pudo. Intenta otra vez."); } };
        li.append(q); return li;
      }));
      if (!gente.length) lista.append(crea("li", "vacia", "Aún no sigues a nadie"));
    });
    $("#p-pie").hidden = !gente.length;
    $("#p-cuenta").textContent = gente.length + (gente.length === 1 ? " persona" : " personas") + " de " + ((E.yo && E.yo.topeSeguidas) || 25);
  }
  document.querySelectorAll("form[data-forma-personas]").forEach((forma) => forma.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const campo = forma.querySelector("input"), nombre = campo.value.trim(), b = forma.querySelector("button");
    if (nombre) USO.ev("persona", nombre);
    if (nombre.split(/\s+/).length < 2) { aviso("Escribe nombre y apellido."); campo.focus(); return; }
    b.disabled = true; b.textContent = "Buscando…";
    try {
      const r = await api("personas", { nombre });
      if (r.error === "nombre") aviso("Escribe nombre y apellido.");
      else if (r.error === "tope") aviso("Ya sigues al máximo de personas.");
      else {
        campo.value = ""; E.yo.seguidas = r.seguidas; E.yo.nuevasPersonas = r.nuevasPersonas; pintarPersonas(); pintarCuentaPersonas();
        const corto = nombre.split(/\s+/)[0];
        aviso(r.encontradas ? "Listo. Encontré " + r.encontradas + (r.encontradas === 1 ? " noticia" : " noticias") + " de " + corto + ". Estoy juntando las de los últimos tres años." : "Listo. Estoy juntando lo de " + corto + " de los últimos tres años.");
        if (ajustes.ver === "personas") cargar(true);
      }
    } catch { aviso("No se pudo. Intenta otra vez."); }
    finally { b.disabled = false; b.textContent = "Seguir"; }
  }));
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
    // RLR · el número del ícono: donde el navegador lo permite (la app instalada en Android y en computadora), cada hora se pregunta cuántas hay nuevas
    try { if (registro && "periodicSync" in registro) { const p = await navigator.permissions.query({ name: "periodic-background-sync" }); if (p.state === "granted") await registro.periodicSync.register("nuevas", { minInterval: 60 * 60_000 }); } } catch {}
    return registro;
  }
  async function suscripcion() { if (!PUEDE_AVISAR) return null; const r = registro || (await navigator.serviceWorker.ready); return r.pushManager.getSubscription().catch(() => null); }
  const CASA_AVISOS = { resumen: 1, personas: 1, hora1: 600, hora2: 1200, on1: 1, on2: 1 };
  const prendido = (a, n) => !!a.resumen && a["on" + n] !== 0;
  // «a las 10:00 y a las 20:00», o solo la que dejó prendida
  function horasTexto(a) { return [1, 2].filter((n) => prendido(a, n)).map((n) => aHora(a["hora" + n])).join(" y a las "); }
  const momento = (m) => (m == null ? "" : m >= 300 && m < 720 ? "En la mañana" : m >= 720 && m < 1140 ? "En la tarde" : "En la noche");
  // RLR · los dos avisos del día, cada uno con su palomita y su hora (en la bienvenida y en Ajustes)
  function pintarCiclos(caja) { caja.querySelectorAll("[data-ciclo]").forEach((c) => { c.classList.toggle("apagado", !c.querySelector("[type=checkbox]").checked); c.querySelector("b").textContent = momento(aMin(c.querySelector("[type=time]").value)) || "Aviso"; }); }
  function ponerCiclos(pre, a) { for (const n of [1, 2]) { $("#" + pre + "-on" + n).checked = prendido(a, n); $("#" + pre + "-h" + n).value = aHora(a["hora" + n] ?? CASA_AVISOS["hora" + n]); } document.querySelectorAll("[data-ciclos]").forEach(pintarCiclos); }
  function leerCiclos(pre) { const c = {}; for (const n of [1, 2]) { c["on" + n] = $("#" + pre + "-on" + n).checked ? 1 : 0; const h = aMin($("#" + pre + "-h" + n).value); if (h != null) c["hora" + n] = h; } c.resumen = c.on1 || c.on2; return c; }
  document.querySelectorAll("[data-ciclos]").forEach((c) => { c.addEventListener("change", () => pintarCiclos(c)); c.addEventListener("input", () => pintarCiclos(c)); });

  async function pintarAvisos() {
    const a = (E.yo && E.yo.avisos) || CASA_AVISOS;
    const hero = $("#av-hero"), filas = $("#av-filas"), nota = $("#av-nota"), btn = $("#av-activar");
    const sub = await suscripcion();
    btn.hidden = false; btn.disabled = false;
    if (sub && Notification.permission === "granted") {
      hero.hidden = true; filas.hidden = false;
      $("#av-personas").checked = !!a.personas; ponerCiclos("av", a);
      return;
    }
    hero.hidden = false; filas.hidden = true;
    nota.textContent = "A las " + horasTexto(a.resumen ? a : CASA_AVISOS) + ": la noticia que más te importa, con lo esencial. Si sale algo de las personas que sigues, va primero.";
    btn.textContent = "Activar avisos"; btn.onclick = activarAvisos;
    if (IOS && !COMO_APP) { nota.textContent = "En iPhone los avisos llegan a la app. Instálala primero en tu pantalla de inicio; toma diez segundos."; btn.textContent = "Ver cómo instalarla"; btn.onclick = () => panel("app"); }
    else if (!PUEDE_AVISAR) { nota.textContent = "Este navegador no recibe avisos. Ábrela en Chrome, Edge o Safari."; btn.hidden = true; }
    else if (Notification.permission === "denied") { nota.textContent = "Los avisos están bloqueados para esta página. Permítelos en los ajustes del navegador y vuelve aquí."; btn.hidden = true; }
  }

  // RLR · el correo de los sábados con sus 7 mejores de la semana: se prende y se apaga aquí (sin cuenta no hay a dónde mandarlo)
  async function pintarSemanal() {
    const s = E.yo ? E.yo.semanal : null, con = s != null;
    $("#sem-palanca").hidden = !con; $("#sem-entrar").hidden = con; $("#sem-on").checked = !!s;
    $("#sem-nota").textContent = !con ? "Haz login y te llega cada sábado a las 9:33 a. m." : s ? "Cada sábado a las 9:33 a. m., en tu correo" : "Apagado. Préndelo y te llega cada sábado a las 9:33 a. m.";
    const casa = $("#sem-casa"); casa.hidden = !(E.yo && E.yo.dueno);
    if (!casa.hidden && !casa._listo) { casa._listo = 1; try { ponNovedad(await api("correo-semanal/novedad")); } catch { casa._listo = 0; } }
  }
  function ponNovedad(r) {
    const n = r.novedad || {}; for (const k of ["titulo", "texto", "liga", "boton"]) $("#nov-" + k).value = n[k] || "";
    $("#nov-dia").textContent = new Date(r.dia + "T12:00:00").toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  }
  $("#sem-entrar").onclick = () => { if (window.LoginCT && LoginCT.entrar) LoginCT.entrar(); };
  $("#sem-on").addEventListener("change", async () => {
    const c = $("#sem-on"), on = c.checked; c.disabled = true;
    try { E.yo.semanal = (await api("correo-semanal", { on: on ? 1 : 0, zona: zona() })).semanal; aviso(on ? "Listo. Te llega cada sábado a las 9:33 a. m." : "Listo. Ya no te llega el correo semanal."); USO.ev("semanal", on ? "prende" : "apaga"); }
    catch { aviso("No se pudo guardar. Intenta otra vez."); }
    c.disabled = false; pintarSemanal();
  });
  const novedad = () => Object.fromEntries(["titulo", "texto", "liga", "boton"].map((k) => [k, $("#nov-" + k).value.trim()]));
  $("#nov-guardar").onclick = async () => {
    const n = novedad(), b = $("#nov-guardar");
    if (!!n.titulo !== !!n.texto) return aviso("Ponle título y texto.");
    if (n.liga && !/^https:\/\/\S+$/.test(n.liga)) return aviso("La liga tiene que empezar con https://");
    b.disabled = true;
    try { ponNovedad(await api("correo-semanal/novedad", n)); aviso(n.titulo ? "Guardado. Sale en el correo del sábado." : "Listo. El correo sale sin novedad."); } catch { aviso("No se pudo guardar. Intenta otra vez."); }
    b.disabled = false;
  };
  $("#nov-muestra").onclick = async () => {
    const b = $("#nov-muestra"), t = b.textContent; b.disabled = true; b.textContent = "Escogiendo las 7…";
    try { const r = await api("correo-semanal/muestra", {}); aviso(r.ok ? "Enviada. Revisa tu correo." : "No salió. Intenta otra vez."); } catch { aviso("No salió. Intenta otra vez."); }
    b.disabled = false; b.textContent = t;
  };

  // RLR · pedir permiso y dar de alta este equipo (desde Ajustes o desde la bienvenida)
  async function suscribir(btn, horas) {
    btn.disabled = true; btn.textContent = "Activando…";
    try {
      if (!E.yo || !E.yo.llave) throw new Error("llave");
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") { aviso(permiso === "denied" ? "Quedaron bloqueados. Se pueden permitir en los ajustes del navegador." : "Cuando quieras, en Ajustes los activas."); return false; }
      const r = registro || (await registrar()) || (await navigator.serviceWorker.ready);
      let sub = await r.pushManager.getSubscription();
      if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llaveDe(E.yo.llave) });
      const a = Object.assign({}, E.yo.avisos || {}, horas || {});
      const res = await api("avisos", { sub: sub.toJSON(), zona: zona(), hora1: a.hora1 ?? 600, hora2: a.hora2 ?? 1200, ...(a.resumen === 0 ? { on1: 1, on2: 1 } : { on1: a.on1 ?? 1, on2: a.on2 ?? 1 }), personas: a.personas ?? 1 });
      E.yo.avisos = res.avisos; ajustes.avisos = res.avisos; ponAjustes(); guarda.pon("noticias_avisos_aqui", true);
      aviso("Listo. Te aviso a las " + horasTexto(res.avisos) + ".");
      return true;
    } catch { aviso("No pude activar los avisos en este equipo. Intenta otra vez."); return false; }
    finally { btn.disabled = false; }
  }
  async function activarAvisos() { await suscribir($("#av-activar")); pintarAvisos(); }

  let relojAvisos = 0;
  function guardarAvisos() {
    const c = Object.assign(leerCiclos("av"), { personas: $("#av-personas").checked ? 1 : 0, zona: zona() });
    E.yo.avisos = Object.assign(E.yo.avisos || {}, c);
    clearTimeout(relojAvisos);
    relojAvisos = setTimeout(async () => { try { const r = await api("avisos", c); E.yo.avisos = r.avisos; ajustes.avisos = r.avisos; ponAjustes(); aviso(c.resumen ? "Guardado. Te aviso a las " + horasTexto(r.avisos) + "." : "Guardado. No te llega ningún aviso."); } catch { aviso("No se pudo guardar. Intenta otra vez."); } }, 700);
  }
  ["#av-on1", "#av-on2", "#av-personas", "#av-h1", "#av-h2"].forEach((s) => $(s).addEventListener("change", guardarAvisos));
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

  // RLR · invitar: cada cuenta tiene su código (sale de su correo y no cambia); quien llega con su liga queda como su invitado
  const MSJ_INVITA = "Yo leo mis noticias en Noticias CapitalTorreon. Entra con mi liga y empiezas con más medios y personas por seguir:";
  function pintarInvitar(fresco) {
    const v = (E.yo && E.yo.invitacion) || {}, hay = !!v.codigo;
    $("#inv-caja").hidden = !hay; $("#inv-botones").hidden = !hay; $("#inv-entrar").hidden = hay;
    $("#inv-nota").textContent = hay ? "Comparte tu liga. Cada persona que entre con ella queda anotada como tu invitada." : "Haz login y te damos tu código para invitar. Es tuyo y no cambia.";
    if (hay) { $("#inv-codigo").textContent = v.codigo; $("#inv-liga").textContent = v.liga.replace(/^https:\/\//, ""); }
    const n = v.llegaron || 0, c = v.cuentas || 0;
    $("#inv-cuenta").hidden = !hay;
    $("#inv-cuenta").textContent = !n ? "Todavía nadie ha entrado con tu liga." : (n === 1 ? "1 persona entró con tu liga" : cifra(n) + " personas entraron con tu liga") + (c ? " · " + (c === 1 ? "1 ya tiene cuenta" : cifra(c) + " ya tienen cuenta") : "") + ".";
    const pi = v.porInvitado || { medios: 2, seguidas: 3 }, ex = v.extra || { medios: 0, seguidas: 0 };
    $("#inv-premio").hidden = !hay;
    $("#inv-premio").textContent = "Cada persona que entra con tu liga te suma " + pi.medios + " medios propios y " + pi.seguidas + " personas por seguir, y ella empieza con lo mismo." + (ex.medios ? " Ya llevas +" + ex.medios + " medios y +" + ex.seguidas + " personas." : "");
    $("#inv-de").hidden = !v.invitado; if (v.invitado) $("#inv-de").textContent = "Llegaste por invitación" + (v.invitadoPor ? " de " + v.invitadoPor : "") + ". Por eso empezaste con +" + pi.medios + " medios y +" + pi.seguidas + " personas.";
    // RLR · el nivel: un reconocimiento por la gente que llegó con su liga, y cuánto falta para el siguiente
    const nv = v.nivel || { n: 0, nombre: "", sigue: null }, sg = nv.sigue;
    $("#inv-nivel").hidden = !hay || !v.nivel;
    $("#inv-nivel-n").textContent = nv.nombre ? "Nivel " + nv.n + " · " + nv.nombre : "Tu primer nivel: " + (sg ? sg.nombre : "");
    $("#inv-nivel-s").textContent = sg ? (sg.faltan === 1 ? "Te falta 1 persona" : "Te faltan " + cifra(sg.faltan) + " personas") + (nv.nombre ? " para " + sg.nombre : "") : "Llegaste al nivel más alto";
    const av = sg ? Math.max(0, Math.min(100, sg.avance)) : 100; $("#inv-barra").setAttribute("aria-valuenow", av); $("#inv-barra").firstElementChild.style.width = av + "%";
    $("#inv-pub").hidden = !hay || !v.nivel; $("#inv-publico").checked = !!v.publico;
    if (fresco) api("invitacion").then((r) => { if (!E.yo || !r) return; E.yo.invitacion = r; guarda.pon(PERFIL, E.yo); if (hoja.open && ajustes.panel === "invitar") pintarInvitar(); }).catch(() => {});
  }
  $("#inv-copiar").onclick = async () => {
    const v = (E.yo && E.yo.invitacion) || {}; if (!v.liga) return;
    try { await navigator.clipboard.writeText(v.liga); aviso("Liga copiada. Pégala donde quieras."); USO.ev("invitar", "copió", v.codigo); } catch { aviso(v.liga); }
  };
  $("#inv-compartir").onclick = async () => {
    const v = (E.yo && E.yo.invitacion) || {}; if (!v.liga) return;
    USO.ev("invitar", "compartió", v.codigo);
    try { if (navigator.share) await navigator.share({ title: "Noticias CapitalTorreon", text: MSJ_INVITA, url: v.liga }); else { await navigator.clipboard.writeText(MSJ_INVITA + " " + v.liga); aviso("Mensaje copiado. Pégalo donde quieras."); } } catch {}
  };
  $("#inv-entrar").onclick = () => { USO.ev("invitar", "entrar"); if (window.LoginCT && LoginCT.entrar) LoginCT.entrar(); };
  // RLR · salir con su nombre en /gracias: apagado hasta que la persona lo prenda
  $("#inv-publico").onchange = (e) => {
    const si = e.target.checked; USO.ev("invitar", si ? "nombre sí" : "nombre no");
    api("invitacion", { publico: si }).then((r) => { if (!r || r.error || !E.yo) { e.target.checked = !si; return; } E.yo.invitacion = r; guarda.pon(PERFIL, E.yo); aviso(si ? "Listo. Ya sales con tu nombre en el reconocimiento." : "Listo. Tu nombre ya no sale."); }).catch(() => { e.target.checked = !si; });
  };

  // RLR · la app: instalarla en la pantalla de inicio
  let invitacion = null;
  addEventListener("beforeinstallprompt", (ev) => { ev.preventDefault(); invitacion = ev; if (hoja.open && ajustes.panel === "app") pintarApp(); });
  addEventListener("appinstalled", () => { invitacion = null; ajustes.invitoApp = true; ponAjustes(); aviso("Listo. Noticias ya está en tu pantalla de inicio."); if (hoja.open) pintarApp(); });
  const COMPARTIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';
  function pasos(lista) { const ol = $("#app-pasos"); ol.replaceChildren(...lista.map((h) => { const li = crea("li"); li.innerHTML = "<span>" + h + "</span>"; return li; })); ol.hidden = !lista.length; }
  function pintarApp() {
    pintarTema();
    const s = saldo(), bc = $("#app-comprar");
    // La recarga ya no existe: cada mañana sale la edición del día (la compra queda escondida)
    void s; bc.hidden = true;
    $("#app-tablero").hidden = !(E.yo && E.yo.dueno);
    const t = $("#app-titulo"), n = $("#app-nota"), b = $("#app-instalar");
    b.hidden = true; pasos([]);
    if (COMO_APP) { t.textContent = "Ya la tienes instalada"; n.textContent = "Estás usando Noticias como app. Los avisos llegan aquí."; return; }
    t.textContent = "Noticias en tu pantalla de inicio"; n.textContent = "Se abre como cualquier app, a pantalla completa y sin barra del navegador.";
    if (invitacion) { b.hidden = false; b.onclick = async () => { invitacion.prompt(); const r = await invitacion.userChoice.catch(() => null); invitacion = null; if (r && r.outcome !== "accepted") pintarApp(); }; return; }
    if (IOS) pasos(["Toca <b>Compartir</b> " + COMPARTIR + " en la barra del navegador", "Elige <b>Agregar a pantalla de inicio</b>", "Toca <b>Agregar</b>. Listo: ábrela desde su ícono"]);
    else if (ANDROID) pasos(["Toca el menú <b>⋮</b> del navegador", "Elige <b>Instalar app</b> o <b>Agregar a pantalla principal</b>", "Confirma. Listo: ábrela desde su ícono"]);
    else pasos(["En Chrome o Edge, toca el ícono de <b>instalar</b> al final de la barra de direcciones", "En Safari de Mac: menú <b>Archivo → Agregar al Dock</b>"]);
  }

  // RLR · claro u oscuro: se queda guardado (también en sus otros equipos si entró con su cuenta)
  function ponerTema(t) {
    const claro = t === "claro", html = document.documentElement;
    if (claro) html.setAttribute("data-tema", "claro"); else html.removeAttribute("data-tema");
    document.cookie = "tema=" + (claro ? "claro" : "oscuro") + "; path=/; max-age=31536000; samesite=lax" + (location.protocol === "https:" ? "; secure" : "");
    const meta = (n, v) => { const m = document.querySelector('meta[name="' + n + '"]'); if (m) m.setAttribute("content", v); };
    meta("theme-color", claro ? "#ffffff" : "#0b0c10"); meta("color-scheme", claro ? "light" : "dark");
    const liga = (rel, v) => { const l = document.querySelector('link[rel="' + rel + '"]'); if (l) l.setAttribute("href", v); };
    liga("apple-touch-icon", claro ? "/icono-claro-180.png?v=1" : "/icono-180.png?v=3");
    liga("manifest", claro ? "/manifest.webmanifest?v=4&tema=claro" : "/manifest.webmanifest?v=3");
    document.querySelectorAll("[data-marca]").forEach((i) => { i.src = claro ? "/marca-claro.svg" : "/marca.svg"; });
    document.querySelectorAll("[data-icono]").forEach((i) => { i.src = claro ? "/icono-claro-192.png?v=1" : "/icono-192.png?v=3"; });
  }
  function pintarTema() {
    const t = ajustes.tema === "claro" ? "claro" : "oscuro";
    document.querySelectorAll("#a-tema [data-tema]").forEach((b) => { const on = b.dataset.tema === t; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    const nota = $("#tema-nota");
    nota.hidden = !COMO_APP || ajustes.temaInstalada === t;
    if (!nota.hidden) nota.textContent = IOS
      ? "El ícono de tu pantalla de inicio se queda como cuando instalaste la app. Para tenerlo " + (t === "claro" ? "en blanco" : "oscuro") + ": déjalo presionado, quítalo y vuelve a agregarlo desde Safari (en Safari elige también " + (t === "claro" ? "Claro" : "Oscuro") + " aquí antes de agregarla)."
      : "El ícono de tu pantalla de inicio puede tardar en cambiar solo. Si no cambia, quita la app y vuelve a instalarla desde el navegador.";
  }
  document.querySelectorAll("#a-tema [data-tema]").forEach((b) => { b.onclick = () => {
    const t = b.dataset.tema; if ((ajustes.tema || "oscuro") === t) return;
    ajustes.tema = t; ponAjustes(); ponerTema(t); pintarTema();
    // En el iPhone, la barra de arriba de la app solo cambia al volver a abrirla: se recarga sola, en el mismo lugar
    if (IOS && COMO_APP) { guardarMemoria(); setTimeout(() => location.reload(), 900); }
  }; });
  if (!ajustes.tema && /(^|;\s*)tema=claro/.test(document.cookie)) ajustes.tema = "claro";
  if (COMO_APP && !ajustes.temaInstalada) ajustes.temaInstalada = ajustes.tema === "claro" ? "claro" : "oscuro";
  ponerTema(ajustes.tema); ponAjustes();

  // RLR · la bienvenida: tres preguntas (temas, ciudad y avisos); los medios se eligen aparte (?bienvenida=medios). Quien llega por primera vez ve antes la portada:
  // esto sale cuando toca «Personalizar», a los 30 segundos o cuando va de salida
  const bien = $("#bienvenida"), TOTAL_B = 3, PASO_TEMAS = 1, PASO_LUGAR = 2, PASO_MEDIOS = 4, VERSION_B = 2, NOMBRE_B = { 1: "temas", 2: "ciudad", 3: "avisos", 4: "medios" };
  let soloB = 0, pasoB = 1, ciclosB = "", vioLugar = false, mediosB = null, mediosAntes = "", gustosB = null;
  ideasEn($("#b-ideas"), $("#b-texto"));
  const gustosDeB = () => $("#b-texto").value.replace(/\s+/g, " ").trim();
  function pasoBienvenida(n) {
    // Al pasar de los temas se guardan de una vez: mientras contesta lo demás, la casa ya prepara su búsqueda
    if (pasoB === PASO_TEMAS && n > PASO_TEMAS) adelantarGustos();
    pasoB = soloB || Math.max(1, Math.min(TOTAL_B, n));
    bien.querySelectorAll(".b-paso").forEach((x) => { x.hidden = Number(x.dataset.b) !== pasoB; });
    bien.querySelectorAll(".b-puntos i").forEach((x, k) => x.classList.toggle("on", k < pasoB));
    bien.querySelector(".b-puntos").style.visibility = soloB ? "hidden" : "";
    $("#b-atras").hidden = pasoB === 1 || !!soloB;
    $("#b-sigue").textContent = soloB ? "Guardar" : pasoB === TOTAL_B ? "Ver mis noticias" : "Siguiente";
    bien.querySelector("[data-b-saltar]").hidden = pasoB === TOTAL_B;
    if (pasoB === PASO_LUGAR) vioLugar = true;
    if (pasoB === PASO_MEDIOS) pintarMediosB();
    USO.ev("bienvenida", NOMBRE_B[pasoB], null, pasoB);
    if (pasoB === TOTAL_B) pintarAvisosB();
    bien.querySelector(".b-caja").scrollTop = 0;
  }
  function adelantarGustos() {
    const t = gustosDeB();
    if (!t || t === ((E.yo && E.yo.gustos) || "") || (gustosB && gustosB.t === t)) return;
    gustosB = { t, listo: api("gustos", { gustos: t, buscar: false }).then((r) => r, () => null) };
  }
  // RLR · los 30 medios, con su logotipo: se tocan y se les pone palomita
  let top30 = [];
  function pintarMediosB() {
    const caja = $("#b-medios");
    if (!top30.length) { api("medios/top").then((r) => { top30 = r.medios || []; pintarMediosB(); }).catch(() => {}); return; }
    if (!mediosB) { const ya = new Set(((E.yo && E.yo.medios) || []).map((m) => m.dominio)); mediosB = new Set(top30.map((m) => m.dominio).filter((d) => ya.has(d))); mediosAntes = [...mediosB].sort().join(); }
    caja.replaceChildren(...top30.map((m) => {
      const b = crea("button", "b-medio" + (mediosB.has(m.dominio) ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", mediosB.has(m.dominio) ? "true" : "false");
      const l = crea("span", "b-medio-l", m.nombre.replace(/^(El|La|Le|The)\s+/, "").charAt(0)), img = new Image(); img.alt = ""; img.decoding = "async"; img.width = img.height = 56; img.onload = () => l.classList.add("ya"); img.onerror = () => img.remove(); img.src = "/medio/" + m.dominio; l.append(img);
      const p = crea("i", "b-palomita"); p.innerHTML = PALOMA;
      b.append(l, crea("span", "b-medio-n", m.nombre), p);
      b.onclick = () => { const on = !mediosB.has(m.dominio); on ? mediosB.add(m.dominio) : mediosB.delete(m.dominio); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); };
      return b;
    }));
  }
  // Al volver a abrirla, todo lo que ya contestó está puesto: solo cambia lo que quiera, y cerrar no toca nada
  function abrirBienvenida(paso) {
    if (bien.open) return;
    $("#b-texto").value = (E.yo && E.yo.gustos) || ""; $("#b-ideas")._pinta();
    ponerCiclos("b", (E.yo && E.yo.avisos) || CASA_AVISOS); ciclosB = JSON.stringify(leerCiclos("b")); vioLugar = false; mediosB = null; gustosB = null;
    const yaContesto = !!(E.yo && (E.yo.propio || E.yo.lugar || (E.yo.medios || []).length));
    $("#b-ya").hidden = !yaContesto;
    $("#b-ya").textContent = paso === PASO_LUGAR ? "Agregamos una pregunta: dónde vives. Todo lo que ya contestaste sigue igual y puedes revisarlo con «Atrás». Cerrar no borra nada." : "Lo que ya contestaste sigue aquí. Cambia solo lo que quieras: cerrar no borra ni cambia nada.";
    bien.querySelector("[data-b-saltar]").textContent = yaContesto ? "Cerrar" : "Saltar";
    pintarLugar(); soloB = paso === PASO_MEDIOS ? PASO_MEDIOS : 0; if (soloB) { $("#b-ya").hidden = true; bien.querySelector("[data-b-saltar]").textContent = "Cerrar"; } pasoB = soloB || 1; pasoBienvenida(paso || 1);
    if (!bien.open) bien.showModal();
    bien.querySelector(".b-caja").focus({ preventScroll: true });
  }
  async function pintarAvisosB() {
    const b = $("#b-avisos"), nota = $("#b-nota"), c = leerCiclos("b");
    b.hidden = false; nota.hidden = true; b.disabled = false; b.textContent = "Activar avisos en este equipo"; b.classList.remove("hecho");
    if (!c.resumen) { b.hidden = true; nota.hidden = false; nota.textContent = "Sin avisos. Cuando quieras, los prendes en Ajustes."; return; }
    const sub = await suscripcion().catch(() => null);
    if (sub && Notification.permission === "granted") { b.textContent = "Avisos activados en este equipo"; b.classList.add("hecho"); b.disabled = true; return; }
    if (IOS && !COMO_APP) { b.hidden = true; nota.hidden = false; nota.innerHTML = "En iPhone los avisos llegan a la app: toca <b>Compartir</b> y luego <b>Agregar a pantalla de inicio</b>. Ábrela desde su ícono y actívalos en Ajustes."; return; }
    if (!PUEDE_AVISAR) { b.hidden = true; nota.hidden = false; nota.textContent = "Este navegador no recibe avisos; tus noticias te esperan aquí."; return; }
    if (Notification.permission === "denied") { b.hidden = true; nota.hidden = false; nota.textContent = "Los avisos están bloqueados para esta página. Se pueden permitir en los ajustes del navegador."; }
  }
  bien.querySelector("[data-ciclos]").addEventListener("change", () => pintarAvisosB());
  $("#b-avisos").onclick = async () => { const c = leerCiclos("b"); if (await suscribir($("#b-avisos"), c)) ciclosB = JSON.stringify(c); pintarAvisosB(); };
  async function terminarBienvenida(salta) {
    salta = salta === true;
    USO.ev("bienvenida", salta ? "saltó" : "terminó", null, pasoB);
    if (!soloB) { ajustes.bienvenida = VERSION_B; ajustes.saludo = true; ponAjustes(); }
    if (bien.open) bien.close();
    const c = leerCiclos("b"), t = gustosDeB(), l = lugarEn(bien.querySelector("[data-lugar]"));
    if (JSON.stringify(c) !== ciclosB) api("avisos", Object.assign({ zona: zona() }, c)).then((r) => { E.yo.avisos = r.avisos; }).catch(() => aviso("No se guardaron tus avisos. Cámbialos en Ajustes."));
    adelantarGustos();
    const cambiaMedios = !!mediosB && [...mediosB].sort().join() !== mediosAntes;
    // Su ciudad se guarda si llegó a verla; si solo saltó sin elegir nada, no se guarda nada
    const cambiaLugar = vioLugar && !mismoLugar(l, E.yo && E.yo.lugar) && (!salta || !!gustosB || cambiaMedios);
    if (!gustosB && !cambiaLugar && !cambiaMedios) { if (!salta) aviso("Listo. Aquí están tus noticias."); pintarFin(); return; }
    aviso("Listo. Estoy armando tu edición.", null, null, 6000);
    try {
      const [g, , m] = await Promise.all([gustosB ? gustosB.listo : null, cambiaLugar ? guardarLugar(l, false).catch(() => null) : null, cambiaMedios ? api("medios", { elegidos: [...mediosB] }).catch(() => null) : null]);
      if (gustosB && !g) throw new Error("gustos");
      if (g) E.yo = Object.assign(E.yo || {}, { propio: g.propio, gustos: g.gustos, resumen: g.resumen });
      if (m) E.yo.medios = m.medios;
      guarda.pon(PERFIL, E.yo);
      const r = await api("recargar", { forzar: true });
      ajustes.ver = ""; ponAjustes(); pintarFiltros(); E.paraTiVisto = 0; $("#busca-avance").style.width = "0%";
      tomarLotes(r.lotes, true);
      // Las que estaba viendo se quedan ahí, sin llamadas, hasta que haya de las suyas
      E.deMuestra = E.fichas.length > 0; E.paraTiVisto = 0; pintarFin(); pintarBusca(r); sondear(); scrollTo({ top: 0 }); if (!E.deMuestra) cargar(true);
    } catch { aviso("No se pudo guardar. Intenta otra vez.", "Reintentar", () => { ajustes.bienvenida = 0; abrirBienvenida(TOTAL_B); }); }
  }
  $("#b-sigue").onclick = () => (!soloB && pasoB < TOTAL_B ? pasoBienvenida(pasoB + 1) : terminarBienvenida());
  $("#b-atras").onclick = () => pasoBienvenida(pasoB - 1);
  bien.querySelector("[data-b-saltar]").onclick = () => terminarBienvenida(true);
  bien.addEventListener("cancel", (ev) => { ev.preventDefault(); terminarBienvenida(true); });

  // RLR · cuándo sale sola: a los 30 segundos de estar viendo, o si va de salida (el cursor se va arriba, cambia de app o toca «atrás»).
  // Una sola vez, y nunca encima de una noticia abierta ni mientras escribe
  let vigilando = false;
  function esperarBienvenida() {
    if (vigilando) return; vigilando = true;
    let seg = 0, seFue = false, cuando = 0, marcado = false;
    const pendiente = () => (ajustes.bienvenida || 0) < VERSION_B;
    const abre = (por) => {
      if (!pendiente() || seg < 2 || document.querySelector("dialog[open]") || /^(TEXTAREA|INPUT)$/.test((document.activeElement || {}).tagName || "")) return false;
      USO.ev("bienvenida", "salió: " + por, null, seg); abrirBienvenida(1); return true;
    };
    const reloj = setInterval(() => {
      if (!pendiente()) { clearInterval(reloj); return; }
      if (!document.hidden) seg++;
      if (seFue && !document.hidden) { if (abre("regresó")) seFue = false; } else if (seg >= 30 && !document.hidden) abre("30 segundos");
    }, 1000);
    document.addEventListener("mouseout", (ev) => { if (!ev.relatedTarget && ev.clientY <= 0) abre("salida"); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) cuando = Date.now(); else if (cuando && Date.now() - cuando > 1500 && pendiente()) seFue = true; });
    addEventListener("pointerdown", () => { if (!marcado && pendiente() && !lector.open) { marcado = true; history.pushState({ salida: 1 }, ""); } }, { once: true, capture: true });
    addEventListener("popstate", (ev) => { if (marcado && !(ev.state && ev.state.salida)) abre("atrás"); });
  }

  // Atajos y cabecera que se recoge al bajar
  addEventListener("keydown", (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || /^(TEXTAREA|INPUT)$/.test(ev.target.tagName)) return;
    if (lector.open) { if (ev.key === "ArrowRight") vecina(1); else if (ev.key === "ArrowLeft") vecina(-1); return; }
    if (hoja.open || bien.open) return;
    if (ev.key === "g" || ev.key === "G") abrirAjustes("gustos");
  });
  // RLR · la cabecera se recoge al bajar y vuelve al subir, con calma: hace falta recorrer un trecho en la misma
  // dirección (48 px para esconderse, 56 para volver), cerca de arriba siempre está, y el rebote del iPhone no cuenta
  let yAntes = Math.max(0, scrollY), recorrido = 0, mirando = false;
  const recoger = (si) => { if (document.body.classList.contains("baja") !== si) document.body.classList.toggle("baja", si); };
  function mirarScroll() {
    mirando = false;
    const raiz = document.documentElement, y = Math.max(0, Math.min(scrollY, raiz.scrollHeight - innerHeight)), d = y - yAntes;
    yAntes = y;
    if (y < 120) { recorrido = 0; recoger(false); return; }
    if (!d || document.querySelector("dialog[open]")) return;
    if (d > 0 !== recorrido > 0) recorrido = 0;            // cambió de dirección: se empieza a contar de nuevo
    recorrido += d;
    if (recorrido > 48) recoger(true);
    else if (recorrido < -56) recoger(false);
  }
  addEventListener("scroll", () => { if (scrollY < 120) recoger(false); if (!mirando) { mirando = true; requestAnimationFrame(mirarScroll); } }, { passive: true });
  // Seguro: si la página se acorta o cambia de tamaño y quedas hasta arriba sin haber movido el dedo, las barras vuelven
  try { new ResizeObserver(() => { if (scrollY < 120) recoger(false); }).observe(feed); } catch {}
  addEventListener("resize", altoCabeza);

  // RLR · sin internet (en el avión): las noticias, sus fotos y «Lo importante» quedan descargadas en el teléfono
  const LEER_FUERA = 150;
  let descargando = false;
  function descargadas() { return guarda.lee(DESCARGADAS, []); }
  function pintarRed() {
    const sin = !navigator.onLine, n = descargadas().length;
    $("#sinred").hidden = !sin;
    $("#sinred-texto").textContent = sin ? (n ? "Sin conexión · " + n.toLocaleString("es-MX") + " noticias descargadas para leer" : "Sin conexión") : "";
    btnRecargar.classList.toggle("apagado", sin);
    altoCabeza();
  }
  addEventListener("offline", pintarRed);
  addEventListener("online", () => { pintarRed(); sondear(); setTimeout(() => precargar(), 1500); });
  async function precargar() {
    if (descargando || !navigator.onLine || (navigator.connection && navigator.connection.saveData)) return;
    descargando = true;
    try {
      // Primero se completa la lista (las que siguen al bajar), hasta tener de sobra para un vuelo
      for (let i = 0; i < 14 && !ajustes.ver && E.sigue && E.fichas.length < LEER_FUERA && navigator.onLine; i++) {
        if (E.cargando) { await new Promise((ok) => setTimeout(ok, 500)); continue; }
        await cargar(false);
      }
      const ya = new Set(descargadas()), lista = E.fichas.slice(0, LEER_FUERA).concat(guarda.lee(FAVORITAS, []).slice(0, 40));
      const faltan = lista.filter((f, k) => !ya.has(f.id) && lista.findIndex((x) => x.id === f.id) === k);
      const una = async (f) => {
        const [nota] = await Promise.all([
          api("nota/" + f.id).then((n) => { f.nota = n; return true; }).catch(() => false),
          f.foto ? fetch(urlFoto(f)).catch(() => null) : null,
        ]);
        if (nota) ya.add(f.id);
      };
      // De tres en tres, sin estorbar a lo que la persona está haciendo
      for (let k = 0; k < faltan.length && navigator.onLine; k += 3) {
        await Promise.all(faltan.slice(k, k + 3).map(una));
        if (k % 12 === 0) guarda.pon(DESCARGADAS, [...ya].slice(-420));
      }
      const vivas = new Set(lista.map((f) => f.id));
      guarda.pon(DESCARGADAS, [...ya].filter((id) => vivas.has(id)).slice(-420));
      if (!ajustes.ver) guardarMemoria();
    } finally { descargando = false; pintarRed(); }
  }

  // RLR · las recargas: 33 gratis y luego juegos de 33 por $99 MXN (un solo precio; se compran 1, 2, 3, 4, 5 o 10)
  const compra = $("#compra");
  let juegos = 1, motivoCompra = "";
  const pesos = (n) => "$" + Number(n).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const saldo = () => Object.assign({ quedan: 33, gratis: 33, porJuego: 33, precio: 99, juegos: [1, 2, 3, 4, 5, 10], compradas: 0 }, (E.yo && E.yo.recargas) || {});
  const conSesion = () => !!(window.LoginCT && LoginCT.pase && LoginCT.pase());
  function pintarCompra() {
    const s = saldo(), n = s.juegos.includes(juegos) ? juegos : 1;
    $("#c-nota").textContent = motivoCompra === "sin" ? (s.compradas ? "Se acabaron tus recargas. Sigue con otro juego de 33." : "Ya usaste tus " + s.gratis + " recargas gratis. Sigue con un juego de 33.") : s.quedan === 1 ? "Te queda 1 recarga." : "Te quedan " + cifra(s.quedan) + " recargas.";
    $("#c-juegos").replaceChildren(...s.juegos.map((k) => {
      const b = crea("button"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", k === n ? "true" : "false");
      b.setAttribute("aria-label", k + (k === 1 ? " juego" : " juegos") + ": " + cifra(k * s.porJuego) + " recargas por " + pesos(k * s.precio) + " pesos");
      b.append(crea("b", "", "×" + k), crea("small", "", cifra(k * s.porJuego)));
      b.onclick = () => { juegos = k; pintarCompra(); };
      return b;
    }));
    $("#c-cuantas").textContent = cifra(n * s.porJuego) + " recargas";
    $("#c-monto").textContent = pesos(n * s.precio) + " MXN";
    const p = $("#c-pagar"); if (!p.disabled) p.textContent = conSesion() ? "Pagar " + pesos(n * s.precio) : "Login para pagar";
  }
  function abrirCompra(motivo) { if (saldo().libre) { aviso("La compra de recargas llega muy pronto. Por ahora, recarga cuanto quieras."); return; } motivoCompra = motivo || ""; juegos = 1; pintarCompra(); if (!compra.open) compra.showModal(); USO.ev("compra", "abrió" + (motivo ? " · " + motivo : "")); }
  compra.querySelector("[data-cerrar]").onclick = () => compra.close();
  compra.addEventListener("click", (ev) => { if (ev.target === compra) compra.close(); });
  $("#app-comprar").onclick = () => { hoja.close(); abrirCompra(); };
  $("#c-pagar").onclick = async () => {
    const p = $("#c-pagar");
    if (!conSesion()) { guarda.pon("noticias_compra", { juegos, t: Date.now() }); USO.ev("compra", "entrar"); if (window.LoginCT && LoginCT.entrar) LoginCT.entrar(); return; }
    p.disabled = true; p.textContent = "Abriendo el pago…";
    try {
      const r = await api("comprar", { juegos });
      if (r.entrar) { guarda.pon("noticias_compra", { juegos, t: Date.now() }); LoginCT.entrar(); return; }
      if (!r.ok) { aviso(r.error || "No se pudo abrir el pago. Intenta otra vez."); return; }
      USO.ev("compra", "fue a pagar", null, r.monto);
      location.href = r.url; return;
    } catch { aviso("No se pudo abrir el pago. Revisa tu conexión."); }
    finally { setTimeout(() => { p.disabled = false; pintarCompra(); }, 1200); }
  };
  // Al volver de pagar: se pregunta cómo quedó (Cobro ya avisó a la casa) y se suma sin recargar la página
  async function alVolverDeCompra() {
    const id = PIDE.get("compra");
    if (!id || !/^[0-9a-f]{18}$/.test(id)) return;
    for (let i = 0; i < 8; i++) {
      try {
        const r = await api("compra?id=" + id);
        if (r.estado === "pagada") {
          if (E.yo) { E.yo.recargas = r.saldo; guarda.pon(PERFIL, E.yo); }
          aviso("Listo: se sumaron " + cifra(r.recargas) + " recargas. Te quedan " + cifra(r.saldo.quedan) + ".", null, null, 8000);
          if (r.recienSumada) USO.ev("compra", "pagada", null, r.monto);
          return;
        }
        if (r.estado !== "pendiente") { aviso("El pago no se completó. Puedes intentarlo otra vez.", "Comprar", () => abrirCompra(), 8000); return; }
      } catch (e) { if (/ 40[134]$/.test(e.message)) return; }
      await new Promise((ok) => setTimeout(ok, i < 3 ? 1500 : 3000));
    }
    aviso("Estamos confirmando tu pago. Tus recargas se suman solas en unos minutos.", null, null, 8000);
  }
  // Si fue a entrar para comprar, al volver con su cuenta la compra sigue donde la dejó
  function retomarCompra() {
    const c = guarda.lee("noticias_compra", null);
    if (!c || !conSesion() || Date.now() - c.t > 30 * 60_000) return;
    guarda.pon("noticias_compra", null); juegos = c.juegos || 1;
    setTimeout(() => { motivoCompra = ""; pintarCompra(); compra.showModal(); }, 600);
  }

  // RLR · arranque
  async function arrancar(alEntrar) {
    const guardado = guarda.lee(PERFIL, null);
    try { E.yo = await api("yo?dia=" + fechaHoy(), undefined, false, guardado ? 6000 : 0); guarda.pon(PERFIL, E.yo); const ref = guarda.lee(REF, null); if (ref && !ref.ok) { guarda.pon(REF, Object.assign(ref, { ok: Date.now() })); USO.ev("invitar", "llegó con liga", ref.c); } }
    catch { E.yo = E.yo || guardado || { temas: {}, gustos: "", propio: false, seguidas: [], avisos: null, llave: "" }; }
    E.lotes = (E.yo && E.yo.lotes) || []; elegirLote(DE_RECARGA && !alEntrar);
    pintarFiltros(); altoCabeza(); pintarSaludo(); retomarCompra();
    if (!alEntrar) alVolverDeCompra();
    // Al abrir no se rehace nada: la lista de la última vez, a la misma altura (salvo que venga del aviso de la recarga)
    const hoy = E.hoy.slice();
    if (alEntrar || DE_RECARGA || ajustes.ver || !restaurar()) await cargar(true);
    else if (hoy.length) { E.hoy = []; ponerArriba(hoy); }
    if (DE_RECARGA && !alEntrar) scrollTo(0, 0);
    sondear(); cuidarAvisos(); pintarRed(); setTimeout(() => precargar(), 2500); setTimeout(recargaSola, 3500);
    if (hoja.open) panel(ajustes.panel);
    // Quien llega por primera vez ve la portada; la bienvenida espera su momento. Quien ya la había hecho entra directo a la pregunta nueva
    if (E.yo && E.yo.iaPendiente && !lector.open && !ajustes['iaNo_' + E.yo.iaPendiente.id]) { setTimeout(() => confirmarIa(E.yo.iaPendiente), 700); return; }
    if (PIDE.get("bienvenida") && !alEntrar && !lector.open) { abrirBienvenida(PIDE.get("bienvenida") === "medios" ? PASO_MEDIOS : 1); return; }
    if ((ajustes.bienvenida || 0) < VERSION_B && navigator.onLine) {
      if (E.yo.propio || (ajustes.bienvenida && E.yo.lugar)) { ajustes.bienvenida = VERSION_B; ponAjustes(); if (bien.open) bien.close(); }
      else if (ajustes.bienvenida && !lector.open) { if (hoja.open) hoja.close(); abrirBienvenida(PASO_LUGAR); return; }
      // Quien acaba de hacer login ya dijo que sí: las tres preguntas salen de una vez
      else if (E.yo.cuenta && !ajustes._abrir && !document.querySelector("dialog[open]")) { abrirBienvenida(1); return; }
      else { esperarBienvenida(); if (!ajustes._abrir) return; }
    }
    if (ajustes._abrir) { const p = ajustes._abrir; delete ajustes._abrir; ponAjustes(); abrirAjustes(p); return; }
    if (alEntrar || hoja.open || lector.open) return;
    // Una sugerencia a la vez, y cada una una sola vez
    const suave = (fn) => setTimeout(() => { if (!hoja.open && !lector.open) fn(); }, 2600);
    const inv = E.yo.invitacion;
    if (inv && inv.nuevos > 0) { const n = inv.nuevos; suave(() => aviso((n === 1 ? "Entró 1 persona con tu liga." : "Entraron " + n + " personas con tu liga.") + (inv.extra && inv.extra.medios ? " Ya puedes agregar " + inv.extra.medios + " medios y seguir a " + inv.extra.seguidas + " personas más." : ""), "Ver", () => abrirAjustes("invitar"))); }
    else if (!ajustes.saludo && !E.yo.propio && !enVitrina()) { ajustes.saludo = true; ponAjustes(); suave(() => aviso("Dime qué te gusta y armo tu feed.", "Elegir mis gustos", () => abrirAjustes("gustos"))); }
    else if (!COMO_APP && (IOS || ANDROID) && !ajustes.invitoApp && ajustes.visitas >= 3) { ajustes.invitoApp = true; ponAjustes(); suave(() => aviso("Ten Noticias en tu pantalla de inicio.", "Cómo", () => abrirAjustes("app"))); }
    else if (E.yo.invitacion && E.yo.invitacion.codigo && !ajustes.invitoAmigos && ajustes.visitas >= 4) { ajustes.invitoAmigos = true; ponAjustes(); suave(() => aviso("¿Alguien más debería leer esto? Ya tienes tu liga para invitar.", "Ver mi liga", () => abrirAjustes("invitar"))); }
    else if (COMO_APP && PUEDE_AVISAR && !ajustes.invitoAvisos && Notification.permission === "default") { ajustes.invitoAvisos = true; ponAjustes(); suave(() => aviso("¿Te aviso de la noticia que más te importa, en la mañana y en la noche?", "Activar", () => abrirAjustes("avisos"))); }
  }
  registrar();
  let sesion = !!(window.LoginCT && LoginCT.pase && LoginCT.pase());
  if (window.LoginCT && LoginCT.al) LoginCT.al(async () => {
    const ahora = !!LoginCT.pase();
    if (ahora === sesion) return; sesion = ahora;
    if (ahora) { try { await api("adoptar", { equipo: EQUIPO }); } catch {} }
    arrancar(true);
  });
  if (window.LoginCT && LoginCT.alPrefs) LoginCT.alPrefs(() => {
    const antes = claveFiltro(), ver = ajustes.ver;
    ajustes = Object.assign(ajustes, guarda.lee("noticias_ajustes", {}), { ver }); if ((ajustes.bienvenida || 0) >= VERSION_B && bien.open) bien.close();
    ponerTema(ajustes.tema); pintarFiltros(); aplicarVelocidad(); pintarVelocidad();
    if (!ver && claveFiltro() !== antes) aplicar();
  });
  arrancar(false);
})();
