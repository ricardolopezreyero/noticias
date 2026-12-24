/* RLR · Ricardo López Reyero · Papers para cada quien: filtro guardado, favoritos, tachita, copiar y compartir;
   los 10 primeros son para todos y los otros 90 se acomodan según lo que le interesa a esta persona. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const feed = $("#p-feed") || $(".p-lista") || ($("#c-priv") && document.createElement("div")); if (!feed) return;
  const temas = $("#temas"), portada = !!temas;                                         // en /papers (filtro y tachita); en las de cada institución, solo las funciones de la ficha
  const guarda = { lee(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, pon(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  // El mismo equipo que usa Noticias: así lo que aprende allá sirve aquí
  const EQUIPO = (() => { let e = guarda.lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36); guarda.pon("noticias_equipo", e); } return e; })();
  // RLR · el mismo lector sirve a Papers y a Unicornios: la página dice cuál es
  const BASE = feed.dataset.base || "papers", UNI = BASE === "unicornios";
  const YO = BASE + "_yo";
  const yo = Object.assign({ filtro: null, cambiado: 0, favoritas: [], quitadas: [] }, guarda.lee(YO, {}));
  if (yo.filtro && !yo.filtro.fuera) yo.filtro = null;              // formato viejo
  const ponYo = () => guarda.pon(YO, yo);
  const cabeceras = (json) => { const h = { "x-equipo": EQUIPO }; const pase = window.LoginCT && LoginCT.pase && LoginCT.pase(); if (pase) h.authorization = "Bearer " + pase; if (json) h["content-type"] = "application/json"; return h; };
  const api = (ruta, datos) => fetch("/api/" + ruta, datos === undefined ? { headers: cabeceras() } : { method: "POST", headers: cabeceras(true), body: JSON.stringify(datos), keepalive: true }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const senal = (id, tipo, on) => api(BASE + "/senal", { id, tipo, on });

  const aviso = $("#p-aviso"); let tAviso = 0;
  function avisa(texto, accion, fn) {
    aviso.textContent = texto;
    if (accion) { const b = document.createElement("button"); b.type = "button"; b.className = "boton"; b.textContent = accion; b.onclick = () => { aviso.hidden = true; fn(); }; aviso.append(b); }
    aviso.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => (aviso.hidden = true), accion ? 5000 : 1800);
  }

  // ── RLR · Unicornios son miles: la lista llega por partes, con lo que la persona busca (texto, año, país, qué fue de ella y temas)
  const LISTA = UNI && portada && "total" in feed.dataset;
  const lista = {
    p: 1, hay: false, van: "", turno: 0, ocupada: false, forma: $("#u-busca"), pie: $("#u-mas"), cuenta: $("#u-total"),
    sectores() { return elegidas().join("|"); },
    consulta() { const q = new URLSearchParams(); for (const [k, v] of new FormData(this.forma)) if (String(v).trim()) q.set(k, String(v).trim()); return q; },
    dice(n) { this.cuenta.textContent = n.toLocaleString("en-US") + (n === 1 ? " empresa" : " empresas"); },
    async trae(p) {
      const t = ++this.turno, q = this.consulta(); this.van = this.sectores(); if (this.van) q.set("sectores", this.van); q.set("p", p); this.ocupada = true;
      const r = await fetch("/unicornios/lista?" + q).catch(() => null); if (t !== this.turno) return; this.ocupada = false;
      if (!r || !r.ok) { this.pie.hidden = false; return; }
      const html = await r.text(), n = Number(r.headers.get("x-total")) || 0; if (t !== this.turno) return;
      const ya = new Set(p > 1 ? $$(".p-carta", feed).map((c) => c.dataset.id) : []), caja = document.createElement("div"); caja.innerHTML = html;
      const nuevas = $$(".p-carta", caja).filter((c) => !ya.has(c.dataset.id)); if (p === 1) feed.replaceChildren(...nuevas); else feed.append(...nuevas);
      nuevas.forEach(pintarFav); galerias(feed); this.p = p; this.hay = p * Number(feed.dataset.cada) < n; this.pie.hidden = !this.hay; this.dice(n); $("#p-nada").hidden = n > 0;
      aplicar(); this.mira();
    },
    mas() { if (this.hay && !this.ocupada) this.trae(this.p + 1); },
    otra() {
      const q = this.consulta(), a = q.toString(); this.hay = false; this.trae(1);
      try { history.replaceState(null, "", "/unicornios" + (a ? "?" + a : "")); } catch {}
    },
    limpia() { for (const x of this.forma.elements) if (x.name) x.value = ""; },
    mira() { if (this.ojo && this.hay) { this.ojo.unobserve(this.pie); this.ojo.observe(this.pie); } },
    arranca() {
      this.hay = Number(feed.dataset.total) > Number(feed.dataset.cada); let r = 0; const f = this.forma;
      f.addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(r); this.otra(); document.activeElement && document.activeElement.blur(); });
      f.addEventListener("input", (e) => { clearTimeout(r); if (e.target.type === "search") r = setTimeout(() => this.otra(), 350); });
      f.addEventListener("change", (e) => { if (e.target.tagName === "SELECT") { clearTimeout(r); this.otra(); } });
      this.pie.addEventListener("click", (e) => { e.preventDefault(); this.mas(); });
      if ("IntersectionObserver" in window) { this.ojo = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) this.mas(); }, { rootMargin: "900px" }); this.mira(); }
      if (this.sectores()) this.trae(1);          // sus temas guardados
    },
  };

  // ── Las categorías del menú, igual que en Noticias: se prenden y se apagan, y se quedan (en el equipo y en su cuenta).
  // Por dentro se guarda lo que quedó fuera: { fuera: [áreas], mexico }
  const AREAS = temas ? $$("[data-area]", temas).map((b) => b.dataset.area) : [];
  // En Favoritos el filtro es de ese momento: empieza en «Todo» y no toca el de la portada
  const FAVORITAS = "favoritas" in feed.dataset; let deFavoritos = null;
  const filtroDe = () => (FAVORITAS ? deFavoritos : yo.filtro);
  const elegidas = () => { const f = (filtroDe() && filtroDe().fuera) || []; return f.length ? AREAS.filter((a) => !f.includes(a)) : []; };
  function aplicar() {
    if (!portada) return;
    const quitadas = new Set(yo.quitadas), van = new Set(elegidas()), mx = !!(filtroDe() && filtroDe().mexico);
    let visibles = 0;
    for (const c of $$(".p-carta", feed)) {
      const ok = (FAVORITAS || !quitadas.has(c.dataset.id)) && (LISTA || !van.size || van.has(c.dataset.area)) && (!mx || c.dataset.mx === "1");
      c.hidden = !ok; if (ok) visibles++;
    }
    const pinta = (b, on) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); };
    pinta($("[data-todo]", temas), !van.size && !mx); if ($("[data-mx]", temas)) pinta($("[data-mx]", temas), mx);
    $$("[data-area]", temas).forEach((b) => pinta(b, van.has(b.dataset.area)));
    if (!LISTA) $("#p-nada").hidden = visibles > 0 || !feed.querySelector(".p-carta");
    else if (visibles < 6 && lista.hay) lista.mas();          // si quitó muchas, se traen otras
  }
  function guardarFiltro(van, mx) {
    const fuera = van.length && van.length < AREAS.length ? AREAS.filter((a) => !van.includes(a)) : [];
    const nuevo = fuera.length || mx ? { fuera, mexico: mx } : null;
    if (FAVORITAS) { deFavoritos = nuevo; aplicar(); scrollTo({ top: 0 }); return; }
    yo.filtro = nuevo;
    yo.cambiado = Date.now(); ponYo(); aplicar(); scrollTo({ top: 0 }); if (LISTA) { const s = lista.forma.elements.sector; if (s) s.value = ""; lista.otra(); }   // al tocar un tema del menú, manda el menú
    api(BASE + "/filtro", yo.filtro || { fuera: [], mexico: false });
  }
  if (temas) temas.addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    const van = elegidas(), mx = !!(filtroDe() && filtroDe().mexico), a = b.dataset.area;
    if (a) guardarFiltro(van.includes(a) ? van.filter((x) => x !== a) : van.concat(a), mx);
    else if ("mx" in b.dataset) guardarFiltro(van, !mx);
    else guardarFiltro([], false);
  });
  document.addEventListener("click", (ev) => { if (ev.target.closest('[data-acc="todas"]')) { if (LISTA) lista.limpia(); guardarFiltro([], false); } });

  // ── Las fichas: favorito, copiar, compartir, la tachita y al abrirla se aprende
  const titulo = (c) => c.querySelector("h2")?.textContent || "Paper";
  const liga = (c) => location.origin + "/" + BASE + "/" + c.dataset.id;
  function pintarFav(c) { const b = c.querySelector('[data-acc="fav"]'); if (!b) return; const on = yo.favoritas.includes(c.dataset.id); b.classList.toggle("on", on); b.title = on ? "En favoritos" : "Favorito"; b.setAttribute("aria-label", on ? "Quitar de favoritos" : "Guardar en favoritos"); }
  function quitar(c) {
    const id = c.dataset.id, sig = c.nextElementSibling;
    yo.quitadas = [id, ...yo.quitadas.filter((x) => x !== id)].slice(0, 600); ponYo();
    c.classList.add("sale"); setTimeout(() => { c.hidden = true; c.classList.remove("sale"); aplicar(); }, 260);
    senal(id, "quitar", true);
    avisa(UNI ? "Quitado." : "Quitado. Aprendo de esto.", "Deshacer", () => { yo.quitadas = yo.quitadas.filter((x) => x !== id); ponYo(); senal(id, "quitar", false); aplicar(); if (sig && sig.parentNode === feed) feed.insertBefore(c, sig); });
  }
  document.addEventListener("click", (ev) => {
    const c = ev.target.closest(".p-carta"); if (!c) return;
    const b = ev.target.closest("[data-acc]");
    if (!b) { if (ev.target.closest("a")) senal(c.dataset.id, "abrir", true); return; }
    ev.preventDefault();
    const acc = b.dataset.acc, id = c.dataset.id;
    if (acc === "fav") {
      const on = !yo.favoritas.includes(id);
      yo.favoritas = on ? [id, ...yo.favoritas] : yo.favoritas.filter((x) => x !== id); ponYo(); pintarFav(c);
      senal(id, "favorita", on); avisa(on ? UNI ? "En tus favoritos." : "En tus favoritos. Te acomodo más como este." : "Ya no está en tus favoritos.");
    } else if (acc === "copiar") navigator.clipboard.writeText(liga(c)).then(() => avisa("Liga copiada"), () => avisa("No se pudo copiar"));
    else if (acc === "compartir") { if (navigator.share) navigator.share({ title: titulo(c), url: liga(c) }).catch(() => {}); else navigator.clipboard.writeText(liga(c)).then(() => avisa("Liga copiada")); }
    else if (acc === "quitar") quitar(c);
  });

  // ── RLR · las fotos de cada empresa: se deslizan en la ficha, sin entrar. La siguiente se pide un poco antes de verla
  const cerca = "IntersectionObserver" in window ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { cerca.unobserve(e.target); trae(e.target, 1); } }, { rootMargin: "300px" }) : null;
  function trae(tira, k) { const im = tira.children[k]; if (!im || !im.dataset.src) return; im.onload = () => im.classList.add("ya"); im.src = im.dataset.src; delete im.dataset.src; }
  const cual = (tira) => Math.max(0, Math.min(tira.children.length - 1, Math.round(tira.scrollLeft / (tira.clientWidth || 1))));
  function galerias(raiz) {
    for (const caja of $$(".u-fotos.con-mas:not([data-lista])", raiz)) {
      caja.dataset.lista = "1"; const tira = $(".u-tira", caja), puntos = $$(".puntos i", caja);
      tira.addEventListener("scroll", () => {
        const k = cual(tira); puntos.forEach((p, i) => p.classList.toggle("on", i === k));
        caja.classList.toggle("al-inicio", k === 0); caja.classList.toggle("al-final", k === puntos.length - 1); trae(tira, k); trae(tira, k + 1);
      }, { passive: true });
      $$(".g-fl", caja).forEach((b) => { b.onclick = () => { const k = cual(tira) + (b.classList.contains("g-ant") ? -1 : 1); trae(tira, k); trae(tira, k + 1); tira.scrollTo({ left: k * tira.clientWidth, behavior: "smooth" }); }; });
      caja.addEventListener("pointerenter", () => trae(tira, 1), { once: true });
      if (cerca) cerca.observe(tira); else trae(tira, 1);
    }
  }
  galerias(document);

  // ── Sus favoritos (de todos los días)
  async function verFavoritos() {
    const r = await api(BASE + "/favoritas"); const ids = (r && r.ids && r.ids.length ? r.ids : yo.favoritas).slice(0, 200);
    const html = ids.length ? await fetch("/" + BASE + "/fichas?ids=" + ids.join(",")).then((x) => x.text()).catch(() => "") : "";
    feed.innerHTML = html || '<p class="s-cuenta">Aún no tienes favoritos. Toca el corazón de ' + (UNI ? "una empresa" : "un paper") + ' y aquí se queda.</p>';
    if (ids.length) { yo.favoritas = ids; ponYo(); }
    galerias(feed);
    $$(".p-carta", feed).forEach((c) => { pintarFav(c); c.querySelector('[data-acc="quitar"]')?.remove(); });
    aplicar();
  }

  // ── El orden para esta persona: los 10 primeros fijos; los otros 90 por lo que le interesa
  function ordenar(ids) {
    const por = new Map($$(".p-carta", feed).map((c) => [c.dataset.id, c]));
    const fr = document.createDocumentFragment();
    for (const id of ids) { const c = por.get(id); if (c) { fr.append(c); por.delete(id); } }
    for (const c of por.values()) fr.append(c);
    feed.append(fr);
  }
  $$(".p-carta").forEach(pintarFav);
  document.addEventListener("tres-favorito", (e) => { const { tipo, id, on } = e.detail; if (tipo !== BASE) return; yo.favoritas = on ? [id, ...yo.favoritas.filter((x) => x !== id)] : yo.favoritas.filter((x) => x !== id); $$(".p-carta").forEach(pintarFav); });
  document.addEventListener("filtro-listo", (e) => { galerias(e.detail); $$(".p-carta", e.detail).forEach(pintarFav); });   // las que llegan con el botón «Filtrar»
  if (LISTA) lista.arranca();
  aplicar();
  const dia = feed.dataset.dia;
  // Espera a que cargue el login (si tiene cuenta) para que el orden sea el de su cuenta
  const pedir = async () => {
    const r = await api(BASE + "/yo?dia=" + encodeURIComponent(dia)); if (!r) return;
    if (r.orden && r.orden.length) ordenar(r.orden);
    yo.favoritas = [...new Set([...(r.favoritas || []), ...yo.favoritas])].slice(0, 400);
    yo.quitadas = [...new Set([...(r.quitadas || []), ...yo.quitadas])].slice(0, 600);
    if (r.filtro && (r.cambiado || 0) > (yo.cambiado || 0)) { yo.filtro = (r.filtro.fuera && r.filtro.fuera.length) || r.filtro.mexico ? r.filtro : null; yo.cambiado = r.cambiado; }
    ponYo(); $$(".p-carta").forEach(pintarFav); aplicar(); if (LISTA && lista.sectores() !== lista.van) lista.otra();
  };
  // En las páginas de cada institución: solo pinta sus corazones
  if (FAVORITAS) { if (document.readyState === "complete") setTimeout(verFavoritos, 300); else addEventListener("load", () => setTimeout(verFavoritos, 300)); }
  else if (!dia) addEventListener("load", () => setTimeout(async () => { const r = await api(BASE + "/favoritas"); if (r && r.ids) { yo.favoritas = [...new Set([...r.ids, ...yo.favoritas])].slice(0, 400); ponYo(); $$(".p-carta").forEach(pintarFav); } }, 300));
  if (dia) { if (document.readyState === "complete") setTimeout(pedir, 300); else addEventListener("load", () => setTimeout(pedir, 300)); }

  // ── RLR · el micrositio de un fondo: sus demás unicornios, de 24 en 24, y sus correos guardados (solo para los dueños)
  const masU = $("#c-mas-uni");
  if (masU) { let p = 1; const b = $("button", masU); b.addEventListener("click", async () => {
    b.disabled = true; const r = await fetch(`/capital/${masU.dataset.f}/fichas?p=${p + 1}`).catch(() => null); b.disabled = false; if (!r || !r.ok) return avisa("No cargó. Intenta otra vez.");
    p++; const caja = document.createElement("div"); caja.innerHTML = await r.text(); const nuevas = $$(".p-carta", caja); feed.append(...nuevas); nuevas.forEach(pintarFav); galerias(feed); masU.hidden = p * Number(masU.dataset.cada) >= Number(masU.dataset.n);
  }); }
  const priv = $("#c-priv");
  if (priv) { let veces = 0; const ve = async () => {
    if (!(window.LoginCT && LoginCT.pase && LoginCT.pase())) { if (++veces < 6) setTimeout(ve, 700); return; }
    const r = await api("capital/correos?f=" + priv.dataset.f); if (!r || !r.correos || !r.correos.length) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "boton"; b.textContent = r.correos.length === 1 ? "Ver su correo (solo tú)" : `Ver sus ${r.correos.length} correos (solo tú)`;
    b.onclick = () => { const p = document.createElement("p"); p.className = "s-cuenta"; r.correos.forEach((c, i) => { const a = document.createElement("a"); a.href = "mailto:" + c.correo; a.textContent = c.correo; if (i) p.append(" · "); p.append(a); }); priv.replaceChildren(p); };
    priv.append(b); priv.hidden = false;
  }; ve(); }
})();
