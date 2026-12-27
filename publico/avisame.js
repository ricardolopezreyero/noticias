/* RLR · Ricardo López Reyero · «Avísame» en cada página y el apartado /notificaciones.
   Cada cosa que sigues lleva su propio ritmo (al instante, una vez al día, a la semana o al mes). Al volver a una página que
   sigues, lo que no habías visto sale marcado como «Nuevo». En /notificaciones lo apagas, le cambias el ritmo o lo quitas. */
(() => {
  "use strict";
  if (window.__avisame) return; window.__avisame = 1;
  const lee = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  // El mismo equipo que usa Noticias (si es la primera visita, se crea aquí)
  const equipo = () => { let e = lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); pon("noticias_equipo", e); } return e; };
  const cab = (json) => { const h = { "x-equipo": equipo() }; const p = window.LoginCT && LoginCT.pase && LoginCT.pase(); if (p) h.authorization = "Bearer " + p; if (json) h["content-type"] = "application/json"; return h; };
  const api = (ruta, datos) => fetch("/api/" + ruta, datos === undefined ? { headers: cab() } : { method: "POST", headers: cab(true), body: JSON.stringify(datos) }).then((r) => r.json());
  const crea = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const SVG = { campana: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', codigo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/></svg>', ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' };
  const RITMOS = [["instante", "Al instante", "En cuanto llegue algo nuevo."], ["dia", "Una vez al día", "Un solo aviso en la mañana con lo del día."], ["semana", "Una vez a la semana", "El resumen de la semana, en un aviso."], ["mes", "Una vez al mes", "Lo del mes, en un solo aviso."]];
  const CORTO = { instante: "al instante", dia: "a diario", semana: "cada semana", mes: "cada mes" };
  const TIPO = { historia: "Historia", tema: "Tema", fino: "Tema", medio: "Medio", reportero: "Periodista", autor: "Autor de papers", lugar: "Universidad o centro", ptema: "Tema de papers" };
  const ICONO = { historia: "≡", tema: "#", fino: "#", medio: "◎", reportero: "✎", autor: "✎", lugar: "⌂", ptema: "◇" };
  const hace = (t) => { const m = Math.round((Date.now() - t) / 60000); if (m < 60) return "hace " + Math.max(1, m) + " min"; const h = Math.round(m / 60); if (h < 24) return "hace " + h + " h"; const d = Math.round(h / 24); return "hace " + d + (d === 1 ? " día" : " días"); };


  // ── La cuenta de la casa (login.js se carga solo aquí: en estas páginas no venía)
  const LOGIN = "https://login.capitaltorreon.com/login.js", INTENTO = "av_intento";
  const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.3 0 11.7-2.1 15.6-5.7l-7.7-6c-2.1 1.4-4.8 2.3-7.9 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
  let loginListo;
  function cargarLogin() {
    if (window.LoginCT) return Promise.resolve();
    return loginListo ||= new Promise((ok) => {
      let sc = document.querySelector('script[src^="' + LOGIN + '"]');
      if (!sc) { sc = document.createElement("script"); sc.src = LOGIN; sc.dataset.prefs = "noticias_ajustes"; document.head.append(sc); }
      sc.addEventListener("load", () => ok()); sc.addEventListener("error", () => ok()); setTimeout(ok, 5000);
    });
  }
  const conCuenta = () => !!(window.LoginCT && LoginCT.pase && LoginCT.pase());
  const intento = { pon: (d) => { try { sessionStorage.setItem(INTENTO, JSON.stringify({ ...d, t: Date.now() })); } catch {} }, toma: () => { try { const v = JSON.parse(sessionStorage.getItem(INTENTO) || "null"); sessionStorage.removeItem(INTENTO); return v && Date.now() - v.t < 20 * 60e3 ? v : null; } catch { return null; } } };
  // Lo que armó en este equipo sin cuenta se va con su cuenta (una vez por cuenta)
  async function adoptar() {
    if (!conCuenta()) return;
    const q = LoginCT.quien && LoginCT.quien(), marca = (q && q.sub) + "|" + equipo();
    if (lee("av_adopto", "") === marca) return;
    try { await api("adoptar", { equipo: equipo() }); pon("av_adopto", marca); } catch {}
  }
  async function entrarPara(d) { intento.pon(d); await cargarLogin(); if (window.LoginCT && LoginCT.entrar) { LoginCT.entrar(); return true; } intento.toma(); return false; }

  // ── El efecto: la campana suena, se confirma lo activado y vuela a la campana de arriba
  const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function volar(desde) {
    const destino = document.querySelector("[data-campana]"); if (!destino || !desde) return;
    const a = desde.getBoundingClientRect(), b = destino.getBoundingClientRect();
    const sonar = () => { destino.classList.remove("suena"); void destino.offsetWidth; destino.classList.add("suena", "sigue"); setTimeout(() => destino.classList.remove("suena"), 1300); };
    if (quieto() || !a.width) return sonar();
    const v = crea("div", "av-vuela"); v.innerHTML = SVG.campana; v.style.left = a.left + a.width / 2 - 14 + "px"; v.style.top = a.top + a.height / 2 - 14 + "px"; document.body.append(v);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const an = v.animate([{ transform: "translate(0,0) scale(1.8)", opacity: 1 }, { transform: `translate(${dx * 0.55}px,${dy * 0.55 - 60}px) scale(1.2)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.6)`, opacity: 0.2 }], { duration: 750, easing: "cubic-bezier(.45,0,.2,1)" });
    an.onfinish = () => { v.remove(); sonar(); };
  }
  function fiesta(op, f, recienEntro) {
    document.querySelector(".av-fiesta")?.remove();
    const o = crea("div", "av-fiesta"), c = crea("div", "av-fc"); o.setAttribute("role", "status"); o.setAttribute("aria-live", "assertive");
    const ic = crea("div", "av-fb"); ic.innerHTML = SVG.campana; ic.append(crea("i", "av-onda"), crea("i", "av-onda d2"), crea("i", "av-onda d3"));
    const ok = crea("span", "av-fok"); ok.innerHTML = SVG.ok; ic.append(ok);
    c.append(ic, crea("p", "av-ft", "Notificaciones activadas"), crea("h3", "", op.nombre), crea("p", "av-fs", "Te aviso " + CORTO[f] + " de lo nuevo" + (recienEntro ? ", en todos tus equipos." : ".")));
    let espera = 2600;
    const puede = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const cerrar = () => { if (!o.isConnected) return; volar(ic); o.classList.remove("on"); setTimeout(() => o.remove(), 350); };
    if (puede && Notification.permission === "default") {
      // Sin un toque de la persona el navegador no deja pedir permiso: por eso el botón
      espera = 9000;
      const b = crea("button", "av-fbtn", "Recibirlas también en este equipo"); b.type = "button";
      b.onclick = async (ev) => { ev.stopPropagation(); b.disabled = true; b.textContent = "Activando…"; const si = await activarPush(true); b.textContent = si ? "Listo: llegan a este equipo" : "Te llegan por correo"; setTimeout(cerrar, 1200); };
      const n = crea("button", "av-fno", "Ahora no"); n.type = "button"; n.onclick = (ev) => { ev.stopPropagation(); cerrar(); };
      c.append(b, n);
    } else if (puede && Notification.permission === "granted") activarPush(true);
    o.append(c); o.onclick = cerrar; document.body.append(o);
    requestAnimationFrame(() => o.classList.add("on"));
    setTimeout(cerrar, espera);
  }

  // ── Aviso corto abajo
  let tAviso = 0;
  function aviso(texto, accion, fn) {
    let a = document.querySelector(".av-toast"); if (!a) { a = crea("div", "av-toast"); a.setAttribute("role", "status"); document.body.append(a); }
    a.replaceChildren(crea("span", "", texto)); if (accion) { const b = crea("button", "", accion); b.type = "button"; b.onclick = () => { a.classList.remove("on"); fn(); }; a.append(b); }
    a.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("on"), accion ? 6000 : 3200);
  }

  // ── Que los avisos lleguen a este equipo (se pide permiso solo cuando la persona ya escogió seguir algo)
  let llave = "";
  const llaveDe = (b) => { const p = "=".repeat((4 - (b.length % 4)) % 4), s = atob((b + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...s].map((c) => c.charCodeAt(0))); };
  async function activarPush(silencio) {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) { if (!silencio) aviso("Este navegador no recibe avisos. Lo nuevo te sale marcado al entrar."); return false; }
    try {
      if (!llave) llave = (await api("suscripciones")).llave || "";
      if (!llave) return false;
      let perm = Notification.permission;
      if (perm === "default") perm = await Notification.requestPermission();
      if (perm !== "granted") { if (!silencio) aviso("Sin permiso para avisarte. Lo nuevo te sale marcado al entrar."); return false; }
      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llaveDe(llave) });
      await api("avisos", { sub: sub.toJSON(), soloEquipo: true });
      return true;
    } catch { if (!silencio) aviso("No se pudieron activar los avisos en este equipo."); return false; }
  }

  // ── La hoja para escoger el ritmo. Sin cuenta: se escoge el ritmo y un toque en Google lo deja activado en todos sus equipos
  let hoja;
  async function guardar(op, f, desde) {
    const r = await api("suscripciones", { tipo: op.tipo, clave: op.clave, nombre: op.nombre, frecuencia: f }).catch(() => ({ error: 1 }));
    if (r.error === "tope") { aviso("Ya sigues " + r.tope + " cosas. Quita alguna en Notificaciones."); return false; }
    if (r.error) { aviso("No se pudo. Intenta otra vez."); return false; }
    pon("av_cuenta", null); campana(true);
    return true;
  }
  // ── Con solo el correo: se confirma desde su buzón
  const zona = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } };
  async function apuntar(form, datos) {
    const i = form.querySelector("[type=email]"), b = form.querySelector("[type=submit]"), t = b.textContent, correo = i.value.trim(); let n = form.querySelector(".av-listo"); if (n) n.remove();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(correo)) { i.focus(); i.setAttribute("aria-invalid", "true"); aviso("Escribe un correo válido."); return; }
    i.removeAttribute("aria-invalid"); b.disabled = true; b.textContent = "Un momento…";
    const r = await fetch("/api/apuntarse", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...datos, correo, zona: zona(), sitio: form.querySelector(".av-miel").value }) }).then((x) => x.json()).catch(() => ({ error: 1 }));
    b.disabled = false; b.textContent = t;
    if (r.error) { aviso(r.error === "correo" ? "Escribe un correo válido." : "No se pudo. Intenta más tarde."); return; }
    n = crea("div", "av-listo"); n.setAttribute("role", "status"); n.append(crea("b", "", "Revisa tu correo"), crea("span", "", "Te mandamos uno a " + correo + ". Confírmalo con un toque y listo.")); form.replaceChildren(n);
  }
  function porCorreo(op, ritmo, origen) {
    const f = crea("form", "av-correo"); f.noValidate = true;
    const i = crea("input"); i.type = "email"; i.placeholder = "tu@correo.com"; i.autocomplete = "email"; i.setAttribute("aria-label", "Tu correo");
    const m = crea("input", "av-miel"); m.tabIndex = -1; m.autocomplete = "off"; m.setAttribute("aria-hidden", "true");
    const b = crea("button", "boton principal", "Avísame"); b.type = "submit"; f.append(i, m, b);
    f.onsubmit = (ev) => { ev.preventDefault(); apuntar(f, { tipo: op.tipo, clave: op.clave, nombre: op.nombre, frecuencia: ritmo(), origen }); };
    return f;
  }
  document.addEventListener("submit", (ev) => { const f = ev.target.closest("[data-cinco]"); if (f) { ev.preventDefault(); apuntar(f, { cinco: 1, origen: "pie" }); } });
  // La persona citada: su aviso por correo y su insignia
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-c-avisa],[data-c-insignia]"); if (!b) return;
    const d = b.closest("[data-citado]"), op = { tipo: d.dataset.citado, clave: d.dataset.clave, nombre: d.dataset.nombre };
    if (b.hasAttribute("data-c-insignia")) { const img = d.querySelector("img"), pag = location.origin + location.pathname; copiar(`<a href="${pag}"><img src="${img.src}" alt="${op.nombre.replace(/["<>&]/g, "")} en Noticias CapitalTorreon" width="248" height="60"></a>`, b); return; }
    const f = porCorreo(op, () => "dia", "citado"); d.querySelector(".citado-b").replaceWith(f); f.querySelector("input").focus();
  });
  function escoger(op, actual, listo, origen) {
    if (!hoja) { hoja = crea("dialog", "av-hoja"); document.body.append(hoja); hoja.addEventListener("click", (ev) => { if (ev.target === hoja) hoja.close(); }); }
    const sinCuenta = !conCuenta();
    const caja = crea("div", "av-caja");
    const cerrar = crea("button", "av-cerrar"); cerrar.type = "button"; cerrar.innerHTML = SVG.x; cerrar.setAttribute("aria-label", "Cerrar"); cerrar.onclick = () => hoja.close();
    caja.append(cerrar, crea("p", "av-tipo", TIPO[op.tipo] || ""), crea("h2", "", op.nombre), crea("p", "av-pre", "¿Cada cuándo quieres enterarte de lo nuevo?"));
    const l = crea("div", "av-ritmos"); l.setAttribute("role", "radiogroup");
    let elegido = (actual && actual.frecuencia) || "dia";
    const marcar = () => l.querySelectorAll(".av-ritmo").forEach((x) => { const on = x.dataset.f === elegido; x.classList.toggle("on", on); x.setAttribute("aria-checked", on ? "true" : "false"); });
    for (const [f, t, d] of RITMOS) {
      const b = crea("button", "av-ritmo"); b.type = "button"; b.dataset.f = f; b.setAttribute("role", "radio");
      b.append(crea("i"), crea("b", "", t), crea("small", "", d));
      b.onclick = async () => {
        elegido = f; marcar();
        if (sinCuenta) return;   // sin cuenta solo se escoge; se activa con el botón de Google
        b.classList.add("cargando");
        const ok = await guardar(op, f); b.classList.remove("cargando"); if (!ok) return;
        hoja.close(); listo({ frecuencia: f, activa: 1 }); fiesta(op, f, false);
      };
      l.append(b);
    }
    if (sinCuenta || (actual && actual.activa)) marcar();
    caja.append(l);
    if (sinCuenta) {
      const g = crea("button", "av-google"); g.type = "button"; g.innerHTML = G; g.append(crea("span", "", "Entrar con Google y activar"));
      g.onclick = async () => { g.disabled = true; g.classList.add("cargando"); if (!(await entrarPara({ op, f: elegido }))) { g.disabled = false; g.classList.remove("cargando"); aviso("No se pudo abrir el login. Intenta otra vez."); } };
      const solo = crea("button", "av-solo", "Ahora no: solo en este equipo, sin cuenta"); solo.type = "button";
      solo.onclick = async () => { solo.disabled = true; if (await guardar(op, elegido)) { hoja.close(); listo({ frecuencia: elegido, activa: 1 }); fiesta(op, elegido, false); } solo.disabled = false; };
      caja.append(g, crea("p", "av-o", "o con solo tu correo"), porCorreo(op, () => elegido), crea("p", "av-g-nota", "Con Google, tus avisos te siguen en todos tus equipos. Con tu correo, te llega a lo más uno al día."), solo);
    }
    const pie = crea("div", "av-pie");
    if (actual) { const q = crea("button", "av-quitar", "Dejar de avisarme"); q.type = "button"; q.onclick = async () => { await api("suscripciones", { tipo: op.tipo, clave: op.clave, accion: "quitar" }).catch(() => {}); hoja.close(); listo(null); pon("av_cuenta", null); campana(true); aviso("Ya no te aviso de " + op.nombre + "."); }; pie.append(q); }
    const todas = crea("a", "av-todas", "Todas tus notificaciones →"); todas.href = "/notificaciones"; pie.append(todas);
    caja.append(pie);
    hoja.replaceChildren(caja); hoja.showModal();
  }


  // ── «Llévalo a tu sitio»: recuadro para insertar, webhook o RSS/API de esta misma página
  const BASEU = location.origin;
  async function copiar(texto, b) { try { await navigator.clipboard.writeText(texto); const t = b.textContent; b.textContent = "Copiado"; setTimeout(() => (b.textContent = t), 1600); } catch { prompt("Copia esto:", texto); } }
  function campoCopiar(etq, valor, multi) {
    const w = crea("div", "ls-campo"); w.append(crea("label", "", etq));
    const f = crea(multi ? "textarea" : "input"); f.readOnly = true; f.value = valor; if (multi) f.rows = 3; f.onclick = () => f.select();
    const b = crea("button", "boton", "Copiar"); b.type = "button"; b.onclick = () => copiar(f.value, b);
    const fila = crea("div", "ls-fila"); fila.append(f, b); w.append(fila); return { w, f };
  }
  let hojaSitio;
  function llevar(op) {
    if (!hojaSitio) { hojaSitio = crea("dialog", "av-hoja ls-hoja"); document.body.append(hojaSitio); hojaSitio.addEventListener("click", (ev) => { if (ev.target === hojaSitio) hojaSitio.close(); }); }
    const q = "tipo=" + encodeURIComponent(op.tipo) + "&clave=" + encodeURIComponent(op.clave);
    const caja = crea("div", "av-caja ls-caja");
    const x = crea("button", "av-cerrar"); x.type = "button"; x.innerHTML = SVG.x; x.setAttribute("aria-label", "Cerrar"); x.onclick = () => hojaSitio.close();
    caja.append(x, crea("p", "av-tipo", "Llévalo a tu sitio"), crea("h2", "", op.nombre), crea("p", "av-pre", "Pon lo más nuevo de aquí en tu página, tu CRM o tu chat. Gratis; la única regla es dejar la liga a cada nota."));
    const pest = crea("nav", "ls-pest"), cuerpo = crea("div", "ls-cuerpo");
    const vistas = {
      recuadro() {
        let n = 5, tema = "auto";
        const prev = crea("iframe", "ls-prev"); prev.loading = "lazy"; prev.title = "Vista previa";
        const cod = campoCopiar("Código para pegar en tu sitio", "", true);
        const pinta = () => { const src = `${BASEU}/insertar/lista?${q}&n=${n}${tema === "auto" ? "" : "&tema=" + tema}`; const alto = 64 + n * 84 + 46; prev.src = src; prev.style.height = Math.min(alto, 420) + "px"; cod.f.value = `<iframe src="${src}" width="100%" height="${alto}" style="border:0;max-width:520px;border-radius:14px" loading="lazy" title="${op.nombre.replace(/"/g, "&quot;")} · Noticias CapitalTorreon"></iframe>`; };
        const opc = crea("div", "ls-opc");
        const grupo = (etq, vals, act, fn) => { const g = crea("div", "nt-ritmo ls-seg"); g.setAttribute("aria-label", etq); for (const [v, t] of vals) { const b = crea("button", v === act ? "on" : "", t); b.type = "button"; b.onclick = () => { g.querySelectorAll("button").forEach((y) => y.classList.toggle("on", y === b)); fn(v); pinta(); }; g.append(b); } const w = crea("div"); w.append(crea("label", "", etq), g); return w; };
        opc.append(grupo("Cuántas", [[3, "3"], [5, "5"], [10, "10"]], 5, (v) => (n = v)), grupo("Colores", [["auto", "Automático"], ["claro", "Claro"], ["oscuro", "Oscuro"]], "auto", (v) => (tema = v)));
        pinta();
        return [opc, prev, cod.w, crea("p", "ls-nota", "Se actualiza solo cada 5 minutos. Funciona en WordPress, Wix, Webflow, Shopify, Squarespace o cualquier HTML.")];
      },
      webhook() {
        const out = [crea("p", "ls-nota", "Cada que haya algo nuevo te lo mandamos en JSON a tu URL. Funciona tal cual con Zapier, Make, n8n, Slack, Discord y Google Chat (pega la URL de su webhook entrante), o con tu propio servidor.")];
        if (!conCuenta()) {
          const g = crea("button", "av-google"); g.type = "button"; g.innerHTML = G; g.append(crea("span", "", "Entrar con Google para crear el webhook"));
          g.onclick = () => entrarPara({ sitio: op, vista: "webhook" });
          out.push(g, crea("p", "ls-nota", "Con tu cuenta lo ves, lo pruebas y lo quitas desde cualquier equipo."));
          return out;
        }
        const form = crea("form", "ls-form");
        const u = crea("input"); u.type = "url"; u.required = true; u.placeholder = "https://hooks.zapier.com/… o https://tu-sitio.com/recibir"; u.setAttribute("aria-label", "URL de tu webhook");
        let frec = "instante";
        const g = crea("div", "nt-ritmo ls-seg"); for (const [v, t] of [["instante", "Al instante"], ["dia", "Una vez al día"]]) { const b = crea("button", v === frec ? "on" : "", t); b.type = "button"; b.onclick = () => { frec = v; g.querySelectorAll("button").forEach((y) => y.classList.toggle("on", y === b)); }; g.append(b); }
        const crear = crea("button", "boton principal", "Crear y mandar una prueba"); crear.type = "submit";
        const res = crea("div", "ls-res"); const lista = crea("ul", "ls-lista");
        form.append(u, g, crear);
        form.onsubmit = async (ev) => {
          ev.preventDefault(); crear.disabled = true; crear.textContent = "Creando…";
          const r = await api("ganchos", { tipo: op.tipo, clave: op.clave, nombre: op.nombre, url: u.value, frecuencia: frec }).catch(() => ({ error: 1 }));
          crear.disabled = false; crear.textContent = "Crear y mandar una prueba";
          if (r.error) { res.replaceChildren(crea("p", "ls-mal", r.mensaje || (r.error === "tope" ? "Ya tienes " + r.tope + " webhooks. Quita alguno." : "No se pudo crear. Revisa la URL."))); return; }
          u.value = "";
          const s = campoCopiar("Tu secreto para verificar la firma (solo se muestra esta vez)", r.secreto);
          res.replaceChildren(crea("p", r.prueba.ok ? "ls-bien" : "ls-mal", r.prueba.ok ? "Listo: ya te llegó la prueba (respuesta " + r.prueba.estado + ")." : "Creado, pero la prueba no llegó (respuesta " + (r.prueba.estado || "sin respuesta") + "). Revisa la URL."), s.w,
            crea("p", "ls-nota", "Cada envío va firmado con el estándar Standard Webhooks (cabeceras webhook-id, webhook-timestamp y webhook-signature). Cómo verificarlo: /api#firma"));
          cargar();
        };
        const cargar = async () => {
          const r = await api(`ganchos?${q}`).catch(() => ({ lista: [] }));
          lista.replaceChildren(...r.lista.map((w) => {
            const li = crea("li"); const t = crea("div"); t.append(crea("b", "", w.url.replace(/^https:\/\//, "").slice(0, 60)), crea("small", "", (w.frecuencia === "dia" ? "Una vez al día" : "Al instante") + (w.activo ? "" : " · apagado por fallas") + (w.ultimo ? " · última respuesta " + w.ultimo : "")));
            const pr = crea("button", "boton", "Probar"); pr.type = "button"; pr.onclick = async () => { pr.disabled = true; const z = await api("ganchos", { accion: "probar", id: w.id }).catch(() => ({})); aviso(z.prueba && z.prueba.ok ? "Prueba entregada (" + z.prueba.estado + ")." : "No llegó la prueba (" + ((z.prueba && z.prueba.estado) || "sin respuesta") + ")."); pr.disabled = false; cargar(); };
            const qt = crea("button", "nt-x"); qt.type = "button"; qt.innerHTML = SVG.x; qt.setAttribute("aria-label", "Quitar webhook"); qt.onclick = async () => { await api("ganchos", { accion: "quitar", id: w.id }); cargar(); aviso("Webhook quitado."); };
            li.append(t, pr, qt); return li;
          }));
        };
        cargar();
        out.push(form, res, lista);
        return out;
      },
      rss() {
        return [campoCopiar("RSS (lectores de noticias, WordPress, Zapier, IFTTT)", `${BASEU}/rss.xml?${q}`).w, campoCopiar("JSON Feed", `${BASEU}/feed.json?${q}`).w, campoCopiar("API JSON (sin llave)", `${BASEU}/api/v1/lista?${q}&n=10`).w,
          crea("p", "ls-nota", "Para agentes de IA también está el servidor MCP en " + BASEU + "/mcp y la guía en /llms.txt.")];
      },
    };
    const ir = (k) => { pest.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.k === k)); cuerpo.replaceChildren(...vistas[k]()); };
    for (const [k, t] of [["recuadro", "Recuadro"], ["webhook", "Webhook"], ["rss", "RSS y API"]]) { const b = crea("button", "", t); b.type = "button"; b.dataset.k = k; b.onclick = () => ir(k); pest.append(b); }
    caja.append(pest, cuerpo);
    hojaSitio.replaceChildren(caja); hojaSitio.showModal(); ir(op.vista || "recuadro");
  }

  // ── El botón en cada página
  function boton(estado) {
    const b = crea("button", "av-boton" + (estado && estado.activa ? " on" : "")); b.type = "button";
    b.innerHTML = SVG.campana; b.append(crea("span", "", estado ? (estado.activa ? "Te aviso " + CORTO[estado.frecuencia] : "Avisos en pausa") : "Avísame"));
    return b;
  }
  async function pintarUno(div) {
    const op = { tipo: div.dataset.suscribir, clave: div.dataset.clave, nombre: div.dataset.nombre };
    let estado = (await api(`suscripciones/estado?tipo=${encodeURIComponent(op.tipo)}&clave=${encodeURIComponent(op.clave)}`).catch(() => ({}))).estado || null;
    const sitio = crea("button", "av-boton av-sitio"); sitio.type = "button"; sitio.innerHTML = SVG.codigo; sitio.append(crea("span", "", "Llévalo a tu sitio")); sitio.onclick = () => llevar(op);
    const pinta = (pop) => { const b = boton(estado); if (pop) b.classList.add("pop"); b.onclick = () => escoger(op, estado, (e) => { estado = e; pinta(true); }); div.replaceChildren(b, sitio); };
    div.__poner = (e) => { estado = e; pinta(true); };
    pinta();
    return { op, estado };
  }
  async function pintarVarios(div) {
    let ops = []; try { ops = JSON.parse(div.dataset.opciones); } catch {}
    if (!ops.length) return;
    const estados = await Promise.all(ops.map((o) => api(`suscripciones/estado?tipo=${encodeURIComponent(o.tipo)}&clave=${encodeURIComponent(o.clave)}`).then((r) => r.estado || null).catch(() => null)));
    const pinta = () => {
      const n = estados.filter((e) => e && e.activa).length;
      const b = boton(n ? { activa: 1, frecuencia: "" } : null); b.querySelector("span").textContent = n ? "Te aviso de " + n + (n === 1 ? " cosa" : " cosas") : "Avísame de…";
      const menu = crea("div", "av-menu"); menu.hidden = true;
      ops.forEach((o, i) => { const e = estados[i]; const it = crea("button", "av-op" + (e && e.activa ? " on" : "")); it.type = "button"; it.append(crea("i", "", ICONO[o.tipo] || "·"), crea("span", "", o.nombre), crea("small", "", e && e.activa ? CORTO[e.frecuencia] : TIPO[o.tipo] || "")); it.onclick = () => { menu.hidden = true; escoger(o, e, (x) => { estados[i] = x; pinta(); }); }; menu.append(it); });
      b.onclick = (ev) => { ev.stopPropagation(); menu.hidden = !menu.hidden; };
      document.addEventListener("click", (ev) => { if (!div.contains(ev.target)) menu.hidden = true; });
      div.replaceChildren(b, menu);
    };
    pinta();
  }
  // Al volver a una página que sigue: lo que llegó desde su última visita sale marcado
  async function marcarNuevas(op) {
    const r = await api("suscripciones/visto", { tipo: op.tipo, clave: op.clave }).catch(() => null);
    const desde = r && r.visto; if (!desde) return;
    const nuevas = [...document.querySelectorAll(".s-nota[data-c], .p-carta[data-c]")].filter((x) => Number(x.dataset.c) > desde);
    for (const x of nuevas) { x.classList.add("av-nueva"); const m = crea("span", "av-marca", "Nuevo"); x.prepend(m); }
    campana(true);
    if (nuevas.length) aviso(nuevas.length + (nuevas.length === 1 ? " noticia nueva" : " noticias nuevas") + " desde tu última visita (" + hace(desde) + ").");
  }

  // ── La campana de arriba: cuántas novedades hay en lo que sigue (se pregunta a lo más cada 10 minutos)
  async function campana(forzar) {
    const els = document.querySelectorAll("[data-campana] b"); if (!els.length) return;
    let c = lee("av_cuenta", null);
    if (forzar || !c || Date.now() - c.t > 10 * 60e3) { try { const r = await api("suscripciones"); c = { t: Date.now(), n: r.lista.filter((x) => x.activa).reduce((s, x) => s + x.nuevas, 0), s: r.lista.length }; pon("av_cuenta", c); } catch { return; } }
    els.forEach((b) => { b.hidden = !c.n; b.textContent = c.n > 99 ? "99+" : c.n; b.parentElement.classList.toggle("sigue", !!c.s); });
  }

  // ── /notificaciones
  async function centro(raiz) {
    let r; try { r = await api("suscripciones"); } catch { raiz.replaceChildren(crea("p", "s-cuenta", "No se pudo cargar. Revisa tu conexión.")); return; }
    llave = r.llave || llave;
    let lista = r.lista.sort((a, b) => (b.activa - a.activa) || (b.nuevas - a.nuevas) || (b.creado - a.creado)), filtro = "todo";
    const pinta = () => {
      const total = lista.filter((x) => x.activa).reduce((s, x) => s + x.nuevas, 0);
      pon("av_cuenta", { t: Date.now(), n: total, s: lista.length }); campana(false);
      const cab = crea("div", "nt-cab");
      const res = crea("p", "nt-res"); res.innerHTML = lista.length ? `Sigues <b>${lista.length}</b> ${lista.length === 1 ? "cosa" : "cosas"} · <b>${total}</b> ${total === 1 ? "novedad" : "novedades"} sin ver` : "";
      cab.append(res);
      if (total) { const v = crea("button", "boton", "Marcar todo como visto"); v.type = "button"; v.onclick = async () => { await api("suscripciones/todo-visto", {}); lista.forEach((x) => { x.nuevas = 0; x.muestra = []; }); pinta(); }; cab.append(v); }
      // Avisos en este equipo
      const sinPush = !("Notification" in window) || Notification.permission !== "granted" || !r.equipos;
      const push = crea("div", "nt-push" + (sinPush ? "" : " ok"));
      if (sinPush && lista.length) { push.append(crea("span", "", "Para que te lleguen los avisos a este equipo, actívalos aquí.")); const b = crea("button", "boton principal", "Activar avisos"); b.type = "button"; b.onclick = async () => { if (await activarPush(false)) { r.equipos = 1; aviso("Listo: los avisos llegan a este equipo."); pinta(); } }; push.append(b); }
      else if (lista.length) {
        push.innerHTML = SVG.ok; push.append(crea("span", "", "Los avisos llegan a este equipo."));
        const p = crea("button", "boton", "Mandarme uno de prueba"); p.type = "button";
        p.onclick = async () => { p.disabled = true; const x = await api("suscripciones/prueba", {}).catch(() => ({})); aviso(x.ok ? "Listo: revisa tu equipo, ya te llegó uno." : x.tope ? "Ya mandaste varias pruebas hoy." : "No llegó: revisa el permiso de notificaciones."); p.disabled = false; };
        push.append(p);
      }
      let cuentaCaja = null;
      if (!conCuenta()) {
        cuentaCaja = crea("div", "nt-cuenta");
        const tx = crea("div"); tx.append(crea("b", "", "Que tus avisos te sigan a todos lados"), crea("span", "", "Entra con Google: lo que sigues queda en tu cuenta, llega al teléfono y a la compu, y si un equipo no puede, por correo."));
        const g = crea("button", "av-google"); g.type = "button"; g.innerHTML = G; g.append(crea("span", "", "Entrar con Google"));
        g.onclick = () => entrarPara({ centro: 1 });
        cuentaCaja.append(tx, g);
      }
      const filtros = crea("nav", "s-chips nt-filtros");
      for (const [k, t] of [["todo", "Todo"], ["noticias", "Noticias"], ["papers", "Papers"], ["nuevas", "Con novedades"], ["pausa", "En pausa"]]) { const b = crea("button", "s-chip" + (filtro === k ? " on" : ""), t); b.type = "button"; b.onclick = () => { filtro = k; pinta(); }; filtros.append(b); }
      const ver = lista.filter((x) => filtro === "todo" || (filtro === "papers" ? ["autor", "lugar", "ptema"].includes(x.tipo) : filtro === "noticias" ? !["autor", "lugar", "ptema"].includes(x.tipo) : filtro === "nuevas" ? x.nuevas > 0 && x.activa : !x.activa));
      const ul = crea("ul", "nt-lista");
      for (const s of ver) ul.append(tarjeta(s));
      if (!lista.length) {
        const v = crea("div", "nt-vacio"); v.append(crea("div", "nt-vacio-ic")); v.firstChild.innerHTML = SVG.campana;
        v.append(crea("h2", "", "Todavía no sigues nada"), crea("p", "", "En cada tema, medio, periodista, autor o universidad hay un botón «Avísame». Escoge cada cuándo quieres enterarte y aquí aparece."));
        const a = crea("a", "boton principal", "Ver los temas"); a.href = "/temas"; v.append(a);
        raiz.replaceChildren(v); return;
      }
      raiz.replaceChildren(...[cuentaCaja, cab, push, filtros, ver.length ? ul : crea("p", "s-cuenta", "Nada por aquí con ese filtro.")].filter(Boolean));
    };
    function tarjeta(s) {
      const li = crea("li", "nt-t" + (s.activa ? "" : " pausa") + (s.nuevas && s.activa ? " con" : ""));
      const arriba = crea("div", "nt-arriba");
      const ic = crea("span", "nt-ic", ICONO[s.tipo] || "·");
      const tx = crea("div", "nt-tx"); const a = crea("a", "", s.nombre); a.href = s.u; tx.append(a, crea("small", "", TIPO[s.tipo] + (s.activa ? " · te aviso " + CORTO[s.frecuencia] : " · en pausa")));
      const n = crea("span", "nt-n", s.nuevas > 20 ? "20+" : String(s.nuevas)); n.hidden = !(s.nuevas && s.activa); n.title = "Novedades sin ver";
      const sw = crea("button", "nt-sw" + (s.activa ? " on" : "")); sw.type = "button"; sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", s.activa ? "true" : "false"); sw.setAttribute("aria-label", (s.activa ? "Pausar" : "Reanudar") + " avisos de " + s.nombre); sw.append(crea("i"));
      sw.onclick = async () => { const on = !s.activa; await api("suscripciones", { tipo: s.tipo, clave: s.clave, accion: "activa", on }); s.activa = on ? 1 : 0; pinta(); aviso(on ? "Reanudado: " + s.nombre + "." : "En pausa: " + s.nombre + "."); };
      const x = crea("button", "nt-x"); x.type = "button"; x.innerHTML = SVG.x; x.setAttribute("aria-label", "Quitar " + s.nombre);
      x.onclick = async () => {
        await api("suscripciones", { tipo: s.tipo, clave: s.clave, accion: "quitar" }); lista = lista.filter((y) => y !== s); pinta();
        aviso("Quitada: " + s.nombre + ".", "Deshacer", async () => { await api("suscripciones", { tipo: s.tipo, clave: s.clave, nombre: s.nombre, frecuencia: s.frecuencia }); if (!s.activa) await api("suscripciones", { tipo: s.tipo, clave: s.clave, accion: "activa", on: false }); lista.push(s); pinta(); });
      };
      arriba.append(ic, tx, n, sw, x); li.append(arriba);
      if (s.activa && s.muestra && s.muestra.length) { const m = crea("ul", "nt-muestra"); for (const y of s.muestra) { const i = crea("li"); const l = crea("a", "", y.t); l.href = y.u; i.append(crea("span", "av-marca", "Nuevo"), l, crea("small", "", hace(y.c))); m.append(i); } if (s.nuevas > s.muestra.length) { const i = crea("li", "nt-mas"); const l = crea("a", "", "Ver las " + (s.nuevas > 20 ? "más de 20" : s.nuevas) + " →"); l.href = s.u; i.append(l); m.append(i); } li.append(m); }
      const ritmo = crea("div", "nt-ritmo"); ritmo.setAttribute("role", "radiogroup"); ritmo.setAttribute("aria-label", "Cada cuándo");
      for (const [f, t] of [["instante", "Al instante"], ["dia", "Diario"], ["semana", "Semanal"], ["mes", "Mensual"]]) { const b = crea("button", s.frecuencia === f ? "on" : "", t); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", s.frecuencia === f ? "true" : "false"); b.onclick = async () => { if (s.frecuencia === f) return; await api("suscripciones", { tipo: s.tipo, clave: s.clave, nombre: s.nombre, frecuencia: f }); s.frecuencia = f; s.activa = 1; pinta(); aviso("Te aviso " + CORTO[f] + " de " + s.nombre + "."); }; ritmo.append(b); }
      li.append(ritmo);
      return li;
    }
    pinta();
  }

  async function arrancar() {
    await cargarLogin();
    const it = intento.toma();
    await adoptar();
    // Volvió del login con algo por activar: se activa y se festeja
    let festejo = null;
    if (it && it.op && conCuenta()) { if (await guardar(it.op, it.f || "dia")) festejo = it; }
    else if (it && it.op && !it.sitio) aviso("No se completó el login. Puedes activarlo sin cuenta en «Avísame».");
    const unos = [...document.querySelectorAll(".avisame[data-suscribir]")], varios = [...document.querySelectorAll(".avisame[data-opciones]")];
    const hechos = await Promise.all(unos.map(pintarUno));
    varios.forEach(pintarVarios);
    if (hechos.length === 1 && hechos[0].estado && !festejo) marcarNuevas(hechos[0].op);
    const raiz = document.getElementById("notificaciones"); if (raiz) centro(raiz); else campana(false);
    if (festejo) setTimeout(() => fiesta(festejo.op, festejo.f || "dia", true), 250);
    else if (it && it.centro && conCuenta()) aviso("Listo: tus notificaciones ya quedaron en tu cuenta.");
    else if (it && it.sitio && conCuenta()) setTimeout(() => llevar({ ...it.sitio, vista: it.vista }), 200);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
