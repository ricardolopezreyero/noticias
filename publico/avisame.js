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
  const SVG = { campana: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' };
  const RITMOS = [["instante", "Al instante", "En cuanto llegue algo nuevo."], ["dia", "Una vez al día", "Un solo aviso en la mañana con lo del día."], ["semana", "Una vez a la semana", "El resumen de la semana, en un aviso."], ["mes", "Una vez al mes", "Lo del mes, en un solo aviso."]];
  const CORTO = { instante: "al instante", dia: "a diario", semana: "cada semana", mes: "cada mes" };
  const TIPO = { tema: "Tema", fino: "Tema", medio: "Medio", reportero: "Periodista", autor: "Autor de papers", lugar: "Universidad o centro", ptema: "Tema de papers" };
  const ICONO = { tema: "#", fino: "#", medio: "◎", reportero: "✎", autor: "✎", lugar: "⌂", ptema: "◇" };
  const hace = (t) => { const m = Math.round((Date.now() - t) / 60000); if (m < 60) return "hace " + Math.max(1, m) + " min"; const h = Math.round(m / 60); if (h < 24) return "hace " + h + " h"; const d = Math.round(h / 24); return "hace " + d + (d === 1 ? " día" : " días"); };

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

  // ── La hoja para escoger el ritmo
  let hoja;
  function escoger(op, actual, listo) {
    if (!hoja) { hoja = crea("dialog", "av-hoja"); document.body.append(hoja); hoja.addEventListener("click", (ev) => { if (ev.target === hoja) hoja.close(); }); }
    const caja = crea("div", "av-caja");
    const cerrar = crea("button", "av-cerrar"); cerrar.type = "button"; cerrar.innerHTML = SVG.x; cerrar.setAttribute("aria-label", "Cerrar"); cerrar.onclick = () => hoja.close();
    caja.append(cerrar, crea("p", "av-tipo", TIPO[op.tipo] || ""), crea("h2", "", op.nombre), crea("p", "av-pre", "¿Cada cuándo quieres enterarte de lo nuevo?"));
    const l = crea("div", "av-ritmos"); l.setAttribute("role", "radiogroup");
    for (const [f, t, d] of RITMOS) {
      const b = crea("button", "av-ritmo" + (actual && actual.activa && actual.frecuencia === f ? " on" : "")); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", actual && actual.frecuencia === f ? "true" : "false");
      b.append(crea("i"), crea("b", "", t), crea("small", "", d));
      b.onclick = async () => {
        b.classList.add("cargando");
        const r = await api("suscripciones", { tipo: op.tipo, clave: op.clave, nombre: op.nombre, frecuencia: f }).catch(() => ({ error: 1 }));
        if (r.error === "tope") { aviso("Ya sigues " + r.tope + " cosas. Quita alguna en Notificaciones."); b.classList.remove("cargando"); return; }
        if (r.error) { aviso("No se pudo. Intenta otra vez."); b.classList.remove("cargando"); return; }
        hoja.close(); listo({ frecuencia: f, activa: 1 }); campana(true);
        aviso("Listo: te aviso " + CORTO[f] + " de " + op.nombre + ".");
        activarPush(false);
      };
      l.append(b);
    }
    caja.append(l);
    const pie = crea("div", "av-pie");
    if (actual) { const q = crea("button", "av-quitar", "Dejar de avisarme"); q.type = "button"; q.onclick = async () => { await api("suscripciones", { tipo: op.tipo, clave: op.clave, accion: "quitar" }).catch(() => {}); hoja.close(); listo(null); campana(true); aviso("Ya no te aviso de " + op.nombre + "."); }; pie.append(q); }
    const todas = crea("a", "av-todas", "Todas tus notificaciones →"); todas.href = "/notificaciones"; pie.append(todas);
    caja.append(pie);
    hoja.replaceChildren(caja); hoja.showModal();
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
    const pinta = () => { const b = boton(estado); b.onclick = () => escoger(op, estado, (e) => { estado = e; pinta(); }); div.replaceChildren(b); };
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
    els.forEach((b) => { b.hidden = !c.n; b.textContent = c.n > 99 ? "99+" : c.n; });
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
      else if (lista.length) { push.innerHTML = SVG.ok; push.append(crea("span", "", "Los avisos llegan a este equipo.")); }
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
      raiz.replaceChildren(cab, push, filtros, ver.length ? ul : crea("p", "s-cuenta", "Nada por aquí con ese filtro."));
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
    const unos = [...document.querySelectorAll(".avisame[data-suscribir]")], varios = [...document.querySelectorAll(".avisame[data-opciones]")];
    const hechos = await Promise.all(unos.map(pintarUno));
    varios.forEach(pintarVarios);
    if (hechos.length === 1 && hechos[0].estado) marcarNuevas(hechos[0].op);
    const raiz = document.getElementById("notificaciones"); if (raiz) centro(raiz); else campana(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
