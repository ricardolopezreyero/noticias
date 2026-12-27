/* RLR · Ricardo López Reyero · La lupa: buscador predictivo de noticias, papers, unicornios e inversionistas, igual en la app y en todas las páginas.
   Antes de teclear propone lo más probable para ti a esta hora; mientras tecleas, responde con la palabra a medias.
   Se abre con la lupa, con la tecla / o con ⌘K / Ctrl+K; se cierra con Esc, con la X o tocando afuera. */
(() => {
  "use strict";
  if (window.__lupa) return; window.__lupa = 1;
  const lee = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const equipo = () => { const e = lee("noticias_equipo", ""); return /^[a-z0-9-]{16,40}$/i.test(e) ? e : ""; };
  const cab = (json) => { const h = {}; const e = equipo(); if (e) h["x-equipo"] = e; const p = window.LoginCT && LoginCT.pase && LoginCT.pase(); if (p) h.authorization = "Bearer " + p; if (json) h["content-type"] = "application/json"; return h; };
  const crea = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const RECIENTES = "lupa_recientes", AMBITO = "lupa_ambito";
  const hace = (t) => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return "ahora"; if (m < 60) return "hace " + m + " min"; const h = Math.round(m / 60); if (h < 24) return "hace " + h + " h"; const d = Math.round(h / 24); return d < 30 ? "hace " + d + (d === 1 ? " día" : " días") : new Date(t).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }); };
  const band = (cc) => /^[A-Z]{2}$/.test(cc || "") ? String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0))) + " " : "";
  const saludo = () => { const h = new Date().getHours(); return h < 6 ? "Buenas noches" : h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; };
  // Resalta lo que tecleó, sin importar acentos
  const VAR = { a: "aáàä", e: "eéèë", i: "iíìï", o: "oóòö", u: "uúùü", n: "nñ", c: "cç" };
  const patron = (q) => { const toks = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((t) => t.length >= 2); if (!toks.length) return null; return new RegExp("(" + toks.map((t) => [...t].map((c) => VAR[c] ? "[" + VAR[c] + "]" : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("")).join("|") + ")", "giu"); };
  const resalta = (el, texto, re) => { if (!re) { el.textContent = texto; return el; } let i = 0; texto.replace(re, (m, _g, at) => { el.append(texto.slice(i, at)); el.append(crea("mark", "", m)); i = at + m.length; return m; }); el.append(texto.slice(i)); return el; };
  const ICON = { tema: "#", empresa: "◆", medio: "◎", reportero: "✎", lugar: "⌂", autor: "✎", unicornio: "★", inversionista: "$", consulta: "↗", reciente: "↺" };

  let caja, campo, lista, chips, estado, tabs, ambito = ["noticias", "papers", "unicornios", "inversionistas"].includes(lee(AMBITO, "")) ? lee(AMBITO, "") : (location.pathname.match(/^\/(papers|unicornios)/) || [])[1] || "noticias";
  let pidiendo = null, tFin = 0, tTecla = 0, sel = -1, ultima = null;
  const memoria = new Map();

  function armar() {
    caja = crea("dialog", "lupa"); caja.setAttribute("aria-label", "Buscar");
    const panel = crea("div", "lupa-panel");
    const barra = crea("div", "lupa-barra");
    const ic = crea("span", "lupa-ic"); ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';
    campo = crea("input", "lupa-campo"); campo.type = "search"; campo.autocomplete = "off"; campo.spellcheck = false; campo.enterKeyHint = "search"; campo.setAttribute("aria-label", "Buscar"); campo.setAttribute("role", "combobox"); campo.setAttribute("aria-controls", "lupa-lista"); campo.setAttribute("aria-expanded", "true");
    const x = crea("button", "lupa-x"); x.type = "button"; x.setAttribute("aria-label", "Cerrar"); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; x.onclick = cerrar;
    barra.append(ic, campo, x);
    tabs = crea("div", "lupa-tabs"); tabs.setAttribute("role", "tablist");
    for (const [a, t] of [["noticias", "Noticias"], ["papers", "Papers"], ["unicornios", "Unicornios"], ["inversionistas", "Inversionistas"]]) { const b = crea("button", "", t); b.type = "button"; b.dataset.a = a; b.setAttribute("role", "tab"); b.onclick = () => { ambito = a; pon(AMBITO, a); pintarTabs(); pedir(campo.value, false); campo.focus(); }; tabs.append(b); }
    estado = crea("p", "lupa-estado"); estado.setAttribute("aria-live", "polite");
    chips = crea("div", "lupa-chips");
    lista = crea("ol", "lupa-lista"); lista.id = "lupa-lista"; lista.setAttribute("role", "listbox");
    const pie = crea("p", "lupa-pie"); pie.innerHTML = "<kbd>↑</kbd><kbd>↓</kbd> para moverte · <kbd>Enter</kbd> para abrir · <kbd>Esc</kbd> para cerrar";
    panel.append(barra, tabs, estado, chips, lista, pie); caja.append(panel); document.body.append(caja);
    caja.addEventListener("click", (ev) => { if (ev.target === caja) cerrar(); });
    caja.addEventListener("cancel", (ev) => { ev.preventDefault(); cerrar(); });
    campo.addEventListener("input", () => { clearTimeout(tTecla); clearTimeout(tFin); const v = campo.value; tTecla = setTimeout(() => pedir(v, false), memoria.has(ambito + "|" + v) ? 0 : 90); tFin = setTimeout(() => pedir(v, true), 900); });
    campo.addEventListener("keydown", (ev) => {
      const items = [...lista.querySelectorAll("li a")];
      if (ev.key === "ArrowDown") { ev.preventDefault(); mover(Math.min(items.length - 1, sel + 1)); }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); mover(Math.max(-1, sel - 1)); }
      else if (ev.key === "Enter") { ev.preventDefault(); const a = items[sel >= 0 ? sel : 0]; if (a) a.click(); else if (campo.value.trim()) location.href = "/buscar?q=" + encodeURIComponent(campo.value.trim()) + "&ambito=" + ambito; }
    });
    pintarTabs();
  }
  function pintarTabs() { for (const b of tabs.children) { const on = b.dataset.a === ambito; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); } campo.placeholder = { papers: "Busca papers, autores, universidades…", unicornios: "Busca una empresa, un país o un tema…", inversionistas: "Busca un fondo o un inversionista…" }[ambito] || "Busca noticias, temas, medios, personas…"; }
  function mover(i) { const items = [...lista.querySelectorAll("li")]; items.forEach((li, k) => li.classList.toggle("sel", k === i)); sel = i; if (items[i]) { items[i].scrollIntoView({ block: "nearest" }); campo.setAttribute("aria-activedescendant", items[i].id); } }

  async function pedir(q, fin) {
    const llave = ambito + "|" + q;
    if (!fin && memoria.has(llave)) { pintar(memoria.get(llave), q); return; }
    if (pidiendo) pidiendo.abort(); const ctl = new AbortController(); pidiendo = ctl;
    caja.classList.add("cargando");
    try {
      const r = await fetch("/api/buscar?ambito=" + ambito + "&q=" + encodeURIComponent(q) + (fin ? "&fin=1" : ""), { headers: cab(), signal: ctl.signal }).then((x) => x.json());
      memoria.set(llave, r); if (memoria.size > 60) memoria.delete(memoria.keys().next().value);
      if (campo.value === q) pintar(r, q);
      if (fin && q.trim().length >= 3) { const l = lee(RECIENTES, []).filter((x) => x.q !== q.trim()); l.unshift({ q: q.trim(), a: ambito }); pon(RECIENTES, l.slice(0, 8)); }
    } catch (e) { if (e.name !== "AbortError") estado.textContent = "No se pudo buscar. Revisa tu conexión."; }
    finally { if (pidiendo === ctl) { pidiendo = null; caja.classList.remove("cargando"); } }
  }

  function pintar(r, q) {
    ultima = r; sel = -1;
    const re = patron(q), vacio = r.vacio;
    estado.textContent = vacio ? ({ papers: "Los papers más recientes, explicados en español", unicornios: "Los unicornios más nuevos", inversionistas: "Quienes han invertido en más unicornios" }[ambito] || saludo() + ": esto es lo que más te puede interesar ahora") : r.resultados.length ? (r.flojo ? "No había coincidencias exactas; esto es lo más parecido" : "") : "No encontré nada con «" + q.trim() + "». Prueba con menos palabras o con otra forma de decirlo.";
    // Sugerencias: arriba sus búsquedas recientes (si no ha tecleado), luego temas, medios, personas…
    chips.replaceChildren();
    const sug = [];
    if (vacio) for (const x of lee(RECIENTES, []).filter((x) => x.a === ambito).slice(0, 4)) sug.push({ tipo: "reciente", t: x.q });
    for (const s of r.sugerencias || []) sug.push(s);
    for (const s of sug.slice(0, 10)) {
      const a = crea(s.u ? "a" : "button", "lupa-chip " + s.tipo);
      if (s.u) a.href = s.u; else { a.type = "button"; a.onclick = () => { campo.value = s.t; pedir(s.t, true); campo.focus(); }; }
      a.append(crea("i", "", ICON[s.tipo] || "·")); resalta(a.appendChild(crea("span")), s.t, re); if (s.d) a.append(crea("small", "", s.d));
      chips.append(a);
    }
    if (vacio && lee(RECIENTES, []).length) { const b = crea("button", "lupa-chip borrar", "Borrar recientes"); b.type = "button"; b.onclick = () => { pon(RECIENTES, []); pintar(r, q); }; chips.append(b); }
    chips.hidden = !chips.children.length;
    lista.replaceChildren(...r.resultados.map((x, i) => {
      const li = crea("li"); li.id = "lupa-r" + i; li.setAttribute("role", "option");
      const a = crea("a"); a.href = x.u; if (!x.propia) { a.target = "_blank"; a.rel = "noopener"; }
      const t = resalta(crea("b"), x.t, re);
      const meta = crea("small", "", band(x.pm) + x.f + (x.p ? " · " + hace(x.p) : "") + (x.propia && ambito === "noticias" ? " · Lo importante" : "") + (x.mx ? " · 🇲🇽 México" : ""));
      a.append(t); if (x.r) a.append(resalta(crea("span"), x.r, re)); a.append(meta);
      a.onclick = (ev) => {
        try { fetch("/api/buscar/clic", { method: "POST", headers: cab(true), body: JSON.stringify({ id: x.id, tema: x.tema || "", q: campo.value, ambito }), keepalive: true }); } catch {}
        if (campo.value.trim().length >= 3) { const l = lee(RECIENTES, []).filter((y) => y.q !== campo.value.trim()); l.unshift({ q: campo.value.trim(), a: ambito }); pon(RECIENTES, l.slice(0, 8)); }
        // En la app, lo que tiene nuestra página se abre en el lector, sin salir
        if (x.propia && ambito === "noticias" && typeof window.NoticiasAbrir === "function" && !ev.metaKey && !ev.ctrlKey) { ev.preventDefault(); cerrar(); window.NoticiasAbrir(x.id); }
      };
      a.onmouseenter = () => mover(i);
      li.append(a); return li;
    }));
  }

  function abrir() {
    if (!caja) armar();
    if (caja.open) { campo.focus(); return; }
    caja.showModal(); document.documentElement.classList.add("lupa-abierta");
    campo.value = ""; campo.focus(); pedir("", false);
  }
  function cerrar() { if (!caja || !caja.open) return; caja.close(); document.documentElement.classList.remove("lupa-abierta"); if (pidiendo) pidiendo.abort(); }
  window.Lupa = { abrir, cerrar };

  document.addEventListener("click", (ev) => { const b = ev.target.closest("[data-buscar]"); if (!b) return; ev.preventDefault(); abrir(); });
  document.addEventListener("keydown", (ev) => {
    const escribiendo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable;
    if ((ev.key === "k" || ev.key === "K") && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); abrir(); }
    else if (ev.key === "/" && !escribiendo && !ev.metaKey && !ev.ctrlKey && !ev.altKey) { ev.preventDefault(); abrir(); }
  });
})();
