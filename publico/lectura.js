/* RLR · Ricardo López Reyero · Noticias CapitalTorreon · la lectura de verdad: cuánto tiempo está leyendo alguien (a la vista y con la
   persona ahí) y hasta dónde llegó del texto. Lo usa la app para acomodar lo que sigue, y las páginas públicas para «Sigue con estas»
   y para saber qué se lee y dónde se atora la gente. No graba la pantalla ni lo que se escribe, y no cuenta a quien pide no ser contado. */
(() => {
  "use strict";
  const QUIETO = 50e3, reloj = () => performance.now();                       // cincuenta segundos sin moverse: ya no está leyendo
  let ultima = reloj(); const viva = () => { ultima = reloj(); };
  for (const e of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "touchmove", "scroll"]) addEventListener(e, viva, { passive: true, capture: true });
  const ahi = () => !document.hidden && reloj() - ultima < QUIETO;
  const palabras = (el) => ((el.textContent || "").match(/\S+/g) || []).length;

  // Un medidor por texto. `partes()` son los elementos que se leen; `caja` es lo que se desliza (si no, la página)
  function medidor(partes, caja, alCambiar) {
    const m = { ms: 0, a: 0, w: 0, f: 0, k: 0, n: 1 }; let antes = reloj(), mandado = 0, viejo = "", vivo = true;
    const mide = () => {
      const ps = partes().filter((x) => x.isConnected && x.getClientRects().length), abajo = caja ? caja.getBoundingClientRect().bottom : innerHeight;
      let todas = 0, van = 0;
      for (const p of ps) { const n = palabras(p), q = p.getBoundingClientRect(); if (!n || !q.height) continue; todas += n; van += n * Math.max(0, Math.min(1, (Math.min(abajo, innerHeight) - q.top) / q.height)); }
      if (todas) { m.w = todas; m.a = Math.max(m.a, Math.round((100 * van) / todas)); }
    };
    const tic = setInterval(() => { const t = reloj(), d = t - antes; antes = t; if (!vivo || !ahi() || d > 2500) return; m.ms += d; mide(); if (alCambiar) alCambiar(m); }, 500);
    // Lo leído desde el último envío (null si no hay nada nuevo)
    m.toma = () => { mide(); const d = Math.round(m.ms - mandado), firma = [m.a, m.f, m.k].join(); if (d < 300 && firma === viejo) return null; mandado = m.ms; viejo = firma; const r = { ms: d, a: m.a, w: m.w, f: m.f, k: m.k, n: m.n }; m.n = 0; return r; };
    m.fin = () => { vivo = false; clearInterval(tic); };
    // La misma cuenta que hace el servidor: terminó de leerla si bajó hasta el final con su tiempo
    m.completa = () => m.a >= 90 && m.ms >= 0.42 * Math.max(8e3, (Math.max(20, m.w) / 238) * 6e4);
    return m;
  }

  // Dónde se atora: tres toques seguidos en el mismo punto, o un toque en algo que parece botón y no hace nada
  function atoros(avisa) {
    let r = [];
    addEventListener("click", (e) => {
      if (!e.isTrusted) return;
      const t = reloj(); r = r.filter((x) => t - x.t < 1100 && Math.hypot(x.x - e.clientX, x.y - e.clientY) < 34); r.push({ t, x: e.clientX, y: e.clientY });
      const el = e.target.closest ? e.target : e.target.parentElement; if (!el) return;
      const firme = el.closest("button,a,input,select,textarea,label,summary,[role=tab],[role=button],video,audio,.ficha,dialog"), p = { x: Math.round((e.clientX / innerWidth) * 100), y: Math.round((e.clientY / innerHeight) * 100) };
      if (r.length === 3 && !(firme && firme.matches("[data-repite],.g-fl,.mazo-fl,input"))) avisa("furia", nombre(firme || el), p);
      else if (!firme) { const quien = el.closest("img,svg,h1,h2,h3,b,strong,small,figure,[class]"); if (quien && (getComputedStyle(quien).cursor === "pointer" || quien.matches("img,figure img"))) avisa("vacio", nombre(quien), p); }
    }, true);
  }
  const limpio = (t) => String(t || "").replace(/\s+/g, " ").trim().slice(0, 60);
  const nombre = (el) => limpio(el.getAttribute("aria-label") || el.title || el.alt || el.textContent) || (el.tagName.toLowerCase() + (el.classList[0] ? "." + el.classList[0] : ""));
  window.Lectura = { medidor, atoros, nombre, ahi };
  if (document.getElementById("lector")) return;                            // la app lleva su propia cuenta; lo que sigue es de las páginas públicas

  // ── Las páginas públicas ────────────────────────────────────────────────────
  const lee = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const ses = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || "null"); sessionStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
  const azar = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 24);
  const equipo = () => { let e = lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = (crypto.randomUUID ? crypto.randomUUID() : azar() + azar()).slice(0, 36); pon("noticias_equipo", e); } return e; };
  const pase = () => { try { const p = localStorage.getItem("ct_sesion") || "", c = p && JSON.parse(atob(p.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return c && c.exp > Date.now() / 1000 ? p : ""; } catch { return ""; } };
  const cab = (con) => { const h = con ? { "x-equipo": equipo(), "content-type": "application/json" } : { "content-type": "application/json" }, p = con && pase(); if (p) h.authorization = "Bearer " + p; return h; };
  const art = document.querySelector("[data-lee]"), [tipo, id] = art ? (() => { const v = art.dataset.lee, i = v.indexOf(":"); return [v.slice(0, i), v.slice(i + 1)]; })() : ["", ""];
  const partes = () => (art ? [...art.querySelectorAll("h1,h2,h3,p,li,dt,dd,blockquote,figcaption")].filter((x) => !x.closest("nav,button,form,.avisame,.s-cuenta,.tres,.p-cita,.p-completo,.p-orig,.p-etiquetas,.p-glosario,.p-firmas,.p-lugares,.u-acciones,.s-pies,.s-meta,.s-mandar") && !x.querySelector("p,li,h2,h3")) : []);

  // Quien pide en su navegador no ser seguido, o apagó «Aprender de lo que leo», lee igual: no se guarda nada suyo. `casa`: el equipo que
  // se marcó con #no-me-cuentes aprende de lo que lee, pero no se cuenta como lector
  let casa = 0; try { casa = localStorage.getItem("pulso_no") ? 1 : 0; } catch {}
  const callado = navigator.webdriver || navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || !!lee("noticias_no_aprender", 0);

  let sigueLista = false;
  const m = art && !callado ? medidor(partes, null, (x) => { if (x.a >= 45 && !sigueLista) sigue(); }) : null;
  if (!callado) {
    const v = ses("noticias_v") || azar(), nueva = !ses("noticias_v"); ses("noticias_v", v);
    const s = Object.assign({ visible: 0, clics: 0, vacios: 0, errores: 0, paginas: 0, leidas: 0, scroll: 0 }, ses("noticias_s") || {}), d = ses("noticias_d") || (() => {
      const q = new URLSearchParams(location.search); let r = ""; try { r = document.referrer ? new URL(document.referrer).hostname : ""; } catch {}
      return { inicio: Date.now(), referido: r, utm: (q.get("utm_source") || "").slice(0, 40), codigo: q.get("ref") === "wa" ? "wa" : q.get("ref") ? 1 : "", entrada: location.pathname.slice(0, 160) };
    })(); ses("noticias_d", d);
    s.paginas++; let cola = [], bajo = 0, antes = reloj(), aqui = 0, terminada = false, primero = nueva;
    const ev = (t, que, valor, extra, a) => { if (cola.length < 80) cola.push([Date.now(), t, que, a || null, valor == null ? null : Math.round(valor), extra || null]); };
    setInterval(() => { const t = reloj(), x = t - antes; antes = t; if (ahi() && x < 2500) { s.visible += x; aqui += x; } if (m && !terminada && m.completa()) { terminada = true; s.leidas++; manda(false); } }, 500);
    const baja = () => { const alto = document.documentElement.scrollHeight; bajo = Math.max(bajo, Math.min(100, Math.round(((scrollY + innerHeight) / Math.max(1, alto)) * 100))); }; addEventListener("scroll", baja, { passive: true });
    addEventListener("click", (e) => { if (!e.isTrusted) return; s.clics++; const el = e.target.closest && e.target.closest("button,a,summary,label"); if (!el) { s.vacios++; return; } if (m && el.matches("a[target=_blank]") && el.closest("[data-lee]")) m.f = 1; if (m && el.matches(".s-comp,[data-tres=compartir],[data-tres=copiar],.s-copiar")) m.k = 1; ev("clic", limpio(location.pathname.split("/")[1] || "inicio") + " · " + nombre(el), null, { x: Math.round((e.clientX / innerWidth) * 100), y: Math.round((e.clientY / innerHeight) * 100) }); }, true);
    atoros((t, que, p) => ev(t, location.pathname.split("/")[1] + " · " + que, null, p));
    addEventListener("error", (e) => { if (s.errores++ < 5 && e.message) ev("error", e.message, e.lineno, String(e.filename || "").split("/").pop()); });
    const manda = (saliendo, seVa) => {
      ses("noticias_s", s);
      const l = m && m.toma(), e = cola.splice(0, 80);
      if (saliendo && aqui > 800) { baja(); e.push([Date.now(), "pagina", location.pathname.slice(0, 120), /^[0-9a-f]{18}$/.test(id) ? id : null, Math.round(aqui), { b: bajo }]); if (seVa && aqui < 3500 && bajo < 60 && s.paginas > 1) e.push([Date.now(), "regreso", location.pathname.split("/")[1] || "inicio", null, Math.round(aqui), null]); aqui = 0; }
      if (!l && !e.length && !primero) return;
      const c = navigator.connection || {}, cuerpo = { v, donde: "sitio", casa, n: primero ? 1 : 0, d: Object.assign({}, d, { salida: location.pathname.slice(0, 160), pantalla: screen.width + "x" + screen.height, ventana: innerWidth + "x" + innerHeight, dpr: devicePixelRatio || 1, tactil: navigator.maxTouchPoints || 0, idioma: navigator.language || "", tema: document.documentElement.dataset.tema === "claro" ? "claro" : "oscuro", conexion: c.effectiveType || "", version: "sitio1" }), s: Object.assign({}, s, { visible: Math.round(s.visible) }), e, l: l ? [Object.assign({ t: tipo, id }, l)] : [] };
      primero = false; fetch("/api/uso", { method: "POST", headers: cab(true), body: JSON.stringify(cuerpo), keepalive: true }).catch(() => {});
    };
    setTimeout(() => manda(false), 6000); setInterval(() => { if (!document.hidden && ahi()) manda(false); }, 30000);
    document.addEventListener("visibilitychange", () => { if (document.hidden) manda(true); }); addEventListener("pagehide", () => manda(true, true));
    document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest("[data-sigue]"); if (a) ev("sigue", a.dataset.t || "", Number(a.dataset.sigue)); }, true);
  }

  // «Sigue con estas»: al ir a media nota se piden las tres que más probablemente quiere leer esta persona
  const caja = document.querySelector("[data-sigue-con]");
  async function sigue() {
    if (sigueLista || !caja) return; sigueLista = true;
    try {
      const r = await fetch("/api/para-ti?tipo=" + encodeURIComponent(tipo) + "&id=" + encodeURIComponent(id), { headers: cab(!callado) }); if (!r.ok) return;
      const j = await r.json(); if (!j.notas || j.notas.length < 3) return;
      const crea = (e, c, t) => { const x = document.createElement(e); if (c) x.className = c; if (t != null) x.textContent = t; return x; }, rej = crea("div", "h-rejilla");
      j.notas.forEach((n, i) => {
        const a = crea("a", "h-tarjeta"); a.href = "/noticia/" + n.id; a.dataset.sigue = i + 1; a.dataset.t = n.t;
        if (n.foto) { const f = crea("span", "h-foto"), g = crea("img"); g.alt = ""; g.loading = "lazy"; g.decoding = "async"; if (/^\d{1,3},\d{1,3}$/.test(n.fc)) g.style.objectPosition = n.fc.replace(",", "% ") + "%"; g.onerror = () => f.remove(); g.src = "/foto/" + n.id; f.append(g); a.append(f); }
        const t = crea("span", "h-tx"); t.append(crea("small", "", [n.f, n.porque || n.tema].filter(Boolean).join(" · ")), crea("strong", "", n.t)); a.append(t); rej.append(a);
      });
      caja.querySelector("h2").textContent = j.conoce ? "Para ti, después de esta" : "Sigue con estas"; caja.append(rej); caja.hidden = false;
    } catch {}
  }
  if (caja) { if ("IntersectionObserver" in window) { const o = new IntersectionObserver((x) => { if (x[0].isIntersecting) { o.disconnect(); sigue(); } }, { rootMargin: "400px 0px" }); o.observe((art && art.lastElementChild) || document.body); } else sigue(); }
})();
