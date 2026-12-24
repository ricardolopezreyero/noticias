/* RLR · Ricardo López Reyero · La ventana de los filtros. El botón «Filtrar» de cada lista la abre; adentro van solo las preguntas
   que sirven ahí, cada respuesta con cuántas quedan. Lo elegido se ve junto al botón, se quita con un toque y va en la liga. */
(() => {
  "use strict";
  const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)], quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CLAVES = ["q", "cuando", "humor", "tema", "medio", "firma", "pais", "area", "lugar", "marca", "revista", "sector", "valor", "edad", "hoy", "fondo", "rol", "etapa", "orden"];
  const crea = (t, c, x) => { const e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, num = (n) => n.toLocaleString("en-US");
  const CARA = { buena: "M8 14.2c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2", neutra: "M8.5 15.2h7", mala: "M8 16.4c1-1.5 2.4-2.2 4-2.2s3 .7 4 2.2" };
  const svg = (dentro) => { const s = crea("span"); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${dentro}</svg>`; return s.firstChild; };
  const TACHA = '<path d="M6 6l12 12M18 6L6 18"/>', LUPA = '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>';
  const SEP = { revista: "|" }, copia = (st) => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, [...v]])), vacio = (st) => !Object.keys(st).length;

  // ── Cada botón con su lista ──
  const listas = $$("[data-filtro]").map((barra) => {
    const D = barra.dataset, pre = D.p || "", caja = barra.nextElementSibling?.classList.contains("f-caja") ? barra.nextElementSibling : $(".f-caja[data-de='" + D.filtro + "']");
    const L = { traia: (D.ya || "").split(" ").some((k) => k && new URLSearchParams(location.search).get(k)), barra, caja, D, pre, st: {}, nombres: {}, sep: {}, sale: null, p: 1, turno: 0, activa: false, boton: $(".f-boton", barra), puestos: $(".f-puestos", barra), chips: (D.chips || "").split(" ").filter(Boolean), ya: (D.ya || "").split(" ").filter(Boolean) };
    L.boton.addEventListener("click", () => abre(L)); L.boton.addEventListener("pointerenter", () => pide(L, L.st, { solo: 1 }).catch(() => {}), { once: true });
    return L;
  }).filter((L) => L.caja);
  if (!listas.length) return;

  const deLiga = (L) => { const q = new URLSearchParams(location.search), st = {}; for (const k of CLAVES) { const v = (q.get(L.pre + k) || "").trim(); if (v) st[k] = k === "q" ? [v] : v.split(SEP[k] || ",").filter(Boolean); } return st; };
  const guardados = new Map();
  function pide(L, st, { solo, p = 1 } = {}) {
    const q = new URLSearchParams({ de: L.D.filtro, id: L.D.id }); for (const k of CLAVES) if (st[k]?.length) q.set(k, st[k].join(SEP[k] || ",")); if (p > 1) q.set("p", p); if (solo) q.set("solo", "1");
    const u = "/filtro?" + q; if (guardados.has(u)) return guardados.get(u);
    const r = fetch(u).then((x) => { if (!x.ok) throw 0; return x.json(); }).then((x) => { for (const g of x.grupos || []) { const m = (L.nombres[g.k] ||= {}); for (const o of g.ops) if (o[1] !== o[0] || !m[o[0]]) m[o[0]] = o[1]; } return x; });
    guardados.set(u, r); r.catch(() => guardados.delete(u)); return r;
  }

  // ── Lo elegido, junto al botón ──
  function pintaPuestos(L, total, unidad) {
    L.puestos.replaceChildren(); const n = Object.entries(L.st).reduce((s, [, v]) => s + v.length, 0);
    L.barra.classList.toggle("on", n > 0); if (!n) return;
    if (total != null) L.puestos.append(crea("b", "f-cuantas", `${num(total)} ${unidad[total === 1 ? 0 : 1]}`));
    for (const [k, vs] of Object.entries(L.st)) for (const v of vs) {
      const b = crea("button", "f-puesto", k === "q" ? `«${v}»` : L.nombres[k]?.[v] || v); b.type = "button"; b.setAttribute("aria-label", "Quitar el filtro: " + b.textContent); b.append(svg(TACHA));
      b.onclick = () => { const st = copia(L.st); st[k] = st[k].filter((x) => x !== v); if (!st[k].length) delete st[k]; aplica(L, st); }; L.puestos.append(b);
    }
    if (n > 1) { const b = crea("button", "f-limpia", "Quitar todos"); b.type = "button"; b.onclick = () => aplica(L, {}); L.puestos.append(b); }
  }
  function ponLiga(L) {
    const q = new URLSearchParams(location.search); for (const k of [...CLAVES.map((x) => L.pre + x), "antes", "p"]) q.delete(k);
    for (const k of CLAVES) if (L.st[k]?.length) q.set(L.pre + k, L.st[k].join(SEP[k] || ",")); const s = q.toString().replace(/%2C/g, ","); history.replaceState(history.state, "", location.pathname + (s ? "?" + s : "") + location.hash);
  }
  const sube = (L) => { const y = L.barra.getBoundingClientRect().top; if (y < 60 || y > innerHeight * 0.8) scrollTo({ top: y + scrollY - 130, behavior: quieto ? "auto" : "smooth" }); };
  // Las que la página ya trae filtradas con sus botones de siempre: si solo se piden esas, se encarga ella
  const deLaPagina = (L, st) => L.chips.length > 0 && Object.entries(st).every(([k, v]) => L.chips.includes(k) && v.length === 1);

  async function aplica(L, st, { alEntrar } = {}) {
    if (vacio(st) && !L.activa && !L.traia && vacio(L.st) && !(L.chips.length && !vacio(deLiga(L)))) return;
    L.st = st; const t = ++L.turno;
    if (vacio(st)) {
      if (L.traia) { const h = new URLSearchParams(location.search); for (const k of [...CLAVES, "antes", "p"]) h.delete(L.pre + k); location.href = location.pathname + (h.toString() ? "?" + h : ""); return; }
      L.activa = false; L.caja.classList.remove("f-espera"); L.caja.hidden = false; L.sale?.remove(); L.sale = null; pintaPuestos(L); if (!alEntrar) ponLiga(L); avisaChips(L); sube(L); return;
    }
    if (deLaPagina(L, st) && window.__chips) { L.activa = false; L.caja.hidden = false; L.sale?.remove(); L.sale = null; window.__chips(st.tema?.[0] || "", st.medio?.[0] || ""); L.st = {}; pintaPuestos(L); if (!alEntrar) sube(L); return; }
    (L.sale || L.caja).classList.add("f-espera"); pintaPuestos(L); if (!alEntrar) sube(L);
    let r; try { r = await pide(L, st); } catch { if (t !== L.turno) return; (L.sale || L.caja).classList.remove("f-espera"); L.puestos.append(crea("span", "f-cuantas", "No cargó. Intenta otra vez.")); return; }
    if (t !== L.turno) return;
    L.activa = true; L.p = 1; L.caja.classList.remove("f-espera"); L.caja.hidden = true; L.sale?.remove();
    const s = (L.sale = crea("div", "f-sale")), m = crea(r.marco[0], r.marco[1]); m.innerHTML = r.html; s.append(m); L.caja.after(s);
    if (!r.total) s.append(crea("p", "s-cuenta", "Nada con esos filtros. Quita alguno y vuelve a ver."));
    if (r.mas) { const b = crea("button", "boton f-mas", "Ver más"); b.type = "button"; b.onclick = () => mas(L, m, b); s.append(b); }
    pintaPuestos(L, r.total, r.unidad); if (!alEntrar) ponLiga(L); avisaChips(L); llega(m, [...m.children]);
  }
  async function mas(L, m, b) {
    b.disabled = true; try { const r = await pide(L, L.st, { p: L.p + 1 }), t = d.createElement(m.tagName); t.innerHTML = r.html; const xs = [...t.children]; m.append(...xs); L.p++; b.hidden = !r.mas; llega(m, xs); } catch { b.textContent = "No cargó. Intenta otra vez"; } b.disabled = false;
  }
  function llega(m, xs) { if (!quieto) xs.slice(0, 12).forEach((e, i) => e.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: i * 22, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" })); d.dispatchEvent(new CustomEvent("filtro-listo", { detail: m })); }
  // Los botones de tema y medio de las páginas de autor y de fondo dicen lo mismo que el filtro
  function avisaChips(L) { if (L.chips.length && window.__chips) window.__chips(L.st.tema?.length === 1 ? L.st.tema[0] : "", L.st.medio?.length === 1 ? L.st.medio[0] : "", L.activa); }
  window.__filtroToca = (k, v) => { const L = listas.find((x) => x.activa && x.chips.length); if (!L) return false; const st = copia(L.st); if (!k) aplica(L, {}); else { const solo = st[k]?.length === 1 && st[k][0] === v; if (solo) delete st[k]; else st[k] = [v]; aplica(L, st); } return true; };

  // ── La ventana ── una sola para toda la página
  let V = null, de = null, bor = {}, turno = 0, reloj = 0, visto = {}, abiertos = new Set(), tocado = "";
  function arma() {
    V = crea("dialog", "f-hoja"); V.setAttribute("aria-labelledby", "f-t"); V.setAttribute("data-k", "eye");
    V.innerHTML = `<form method="dialog"><header><h2 id="f-t" tabindex="-1" autofocus>Filtrar</h2><button type="button" class="f-cierra" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true">${TACHA}</svg></button></header><div class="f-dentro"></div><footer><button type="button" class="boton f-borra">Quitar todos</button><button type="submit" class="boton principal f-ver" aria-live="polite">Ver</button></footer></form>`;
    d.body.append(V); $(".f-cierra", V).onclick = cierra; V.addEventListener("click", (e) => { if (e.target === V) cierra(); }); V.addEventListener("cancel", (e) => { e.preventDefault(); cierra(); });
    $("form", V).addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(reloj); const L = de, st = copia(bor); cierra(); aplica(L, st); });
    $(".f-borra", V).onclick = () => { bor = {}; pinta(); cuenta(); };
  }
  function cierra() { if (!V.open || V.classList.contains("sale")) return; d.documentElement.classList.remove("f-abierta"); if (quieto) { V.close(); return; } V.classList.add("sale"); setTimeout(() => { V.classList.remove("sale"); V.close(); }, 190); }
  async function abre(L) {
    if (!V) arma(); de = L; visto = {}; abiertos = new Set(); bor = copia(L.activa || !vacio(L.st) ? L.st : deLiga(L));
    const yaBusca = $("#u-busca input[type=search]")?.value.trim(); if (yaBusca && !L.activa && L.caja.querySelector("#p-feed")) bor.q = [yaBusca];   // lo que ya había buscado en la página, viene puesto $(".f-dentro", V).innerHTML = '<div class="f-hueso"></div><div class="f-hueso b"></div><div class="f-hueso"></div>'; $(".f-ver", V).textContent = "Ver"; $(".f-ver", V).disabled = false;
    V.showModal(); d.documentElement.classList.add("f-abierta"); await cuenta(true);
  }
  // Cuántas quedan con lo que lleva escogido. Lo que ya no tiene ninguna se apaga, pero no se va: así nada brinca de lugar
  async function cuenta(primera) {
    const t = ++turno, L = de; $(".f-ver", V).classList.add("f-espera");
    let r; try { r = await pide(L, bor, { solo: 1 }); if (primera && !vacio(bor)) { const base = await pide(L, {}, { solo: 1 }); if (t === turno) une(base.grupos); } } catch { if (t === turno) { if (primera) $(".f-dentro", V).replaceChildren(crea("p", "s-cuenta", "No cargó. Cierra y vuelve a abrir.")); $(".f-ver", V).classList.remove("f-espera"); } return; }
    if (t !== turno || L !== de) return; une(r.grupos); const b = $(".f-ver", V); b.classList.remove("f-espera");
    b.disabled = !r.total; b.textContent = r.total ? `Ver ${num(r.total)} ${r.unidad[r.total === 1 ? 0 : 1]}` : "Nada con eso"; pinta(primera);
  }
  function une(gs) {
    for (const g of gs) { const y = (visto[g.k] ||= { ...g, ops: [] }), m = new Map(g.ops.map((o) => [o[0], o])); y.ops = y.ops.map((o) => m.get(o[0]) || (o.length > 2 ? [o[0], o[1], 0, o[3]] : o)); for (const o of g.ops) if (!y.ops.some((x) => x[0] === o[0])) y.ops.push(o); }
    for (const k in visto) if (!gs.some((g) => g.k === k)) visto[k].ops = visto[k].ops.map((o) => (o.length > 2 ? [o[0], o[1], 0, o[3]] : o));
  }
  const esta = (k, v) => !!bor[k]?.includes(v);
  function toca(g, v) {
    tocado = g.k; const l = bor[g.k] || [], on = l.includes(v); const n = g.uno ? (on ? [] : [v]) : on ? l.filter((x) => x !== v) : [...l, v];
    if (n.length && !(g.k === "orden" && v === g.ops[0][0])) bor[g.k] = n; else delete bor[g.k];
    pinta(); clearTimeout(reloj); reloj = setTimeout(cuenta, 140);
  }
  function chip(g, o) {
    const [v, t, n, color] = o, on = esta(g.k, v) || (g.k === "orden" && !bor.orden && v === g.ops[0][0]), b = crea("button", "f-op" + (on ? " on" : "")); b.type = "button"; b.dataset.v = v; b.setAttribute("aria-pressed", on); if (n === 0 && !on) b.disabled = true;
    if (g.k === "humor") { b.classList.add("f-" + v); b.append(svg(`<circle cx="12" cy="12" r="9"/><path d="M9 9.8v.4M15 9.8v.4"/><path d="${CARA[v]}"/>`)); } else if (color) { const i = crea("i"); i.style.background = color; b.append(i); }
    b.append(crea("span", "", t)); if (n != null) b.append(crea("small", "", num(n))); b.onclick = () => toca(g, v); return b;
  }
  const llano = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), CABEN = 8;
  function pinta(primera) {
    const caja = $(".f-dentro", V), y = caja.scrollTop, ancla = primera ? null : $(`[data-g="${tocado}"]`, caja), alto = ancla?.getBoundingClientRect().top;   // lo que la persona acaba de tocar no se mueve de su lugar
    $(".f-borra", V).disabled = vacio(bor);
    if (primera) {
      caja.replaceChildren();
      if (de.D.filtro !== "busca" && de.D.filtro !== "pbusca" && de.D.filtro !== "ubusca") { const l = crea("label", "f-palabra"), i = crea("input"); l.append(svg(LUPA), i); i.type = "search"; i.placeholder = "Que diga…"; i.setAttribute("aria-label", "Que diga esta palabra"); i.value = bor.q?.[0] || ""; i.enterKeyHint = "done"; i.autocomplete = "off"; i.oninput = () => { const v = i.value.trim(); if (v.length > 1) bor.q = [v]; else delete bor.q; $(".f-borra", V).disabled = vacio(bor); clearTimeout(reloj); reloj = setTimeout(cuenta, 320); }; caja.append(l); }
    } else if (!bor.q) { const i = $(".f-palabra input", caja); if (i && d.activeElement !== i) i.value = ""; }
    for (const g of Object.values(visto)) {
      let s = $(`[data-g="${g.k}"]`, caja);
      if (!s) { s = crea("section", "f-grupo"); s.dataset.g = g.k; s.setAttribute("role", "group"); s.setAttribute("aria-label", g.t); s.append(crea("h3", "", g.t), crea("div", "f-ops")); caja.append(s); }
      const van = $(".f-ops", s), abierto = abiertos.has(g.k), filtro = $(".f-cual", s), f = filtro ? llano(filtro.value.trim()) : "";
      let ops = g.ops;
      // En las listas largas, primero lo que sí tiene algo con lo ya escogido; lo que quedó en cero se va
      if (ops.length > CABEN + 2 && ops[0].length > 2) { ops = ops.filter((o) => o[2] > 0 || esta(g.k, o[0])); if (g.k !== "cuando") ops.sort((a, b) => b[2] - a[2]); }
      const muchas = ops.length > CABEN + 2, ver = !muchas || abierto ? ops.filter((o) => !f || llano(o[1]).includes(f)) : ops.filter((o, i) => i < CABEN || esta(g.k, o[0]));
      const foco = d.activeElement?.closest?.(".f-ops") === van ? d.activeElement.dataset.v : null; van.replaceChildren(...ver.map((o) => chip(g, o)));
      if (muchas && !abierto) { const b = crea("button", "f-op f-todas", `Ver ${ops.length - ver.length} más`); b.type = "button"; b.onclick = () => { abiertos.add(g.k); if (ops.length > 24 && !$(".f-cual", s)) { const i = crea("input", "f-cual"); i.type = "search"; i.placeholder = "Busca en esta lista"; i.setAttribute("aria-label", "Buscar en " + g.t); i.autocomplete = "off"; i.oninput = () => pinta(); $("h3", s).after(i); } pinta(); ($(".f-cual", s) || van.children[CABEN])?.focus({ preventScroll: true }); }; van.append(b); }
      if (foco != null) $(`[data-v="${CSS.escape(foco)}"]`, van)?.focus({ preventScroll: true });
    }
    caja.scrollTop = primera ? 0 : y; if (ancla?.isConnected && !primera) caja.scrollTop += ancla.getBoundingClientRect().top - alto;
  }

  // ── Al llegar por una liga que ya trae filtros ──
  for (const L of listas) { const st = deLiga(L); for (const k of L.ya) if (st[k]?.length === 1) delete st[k]; if (!vacio(st) && !deLaPagina(L, st)) aplica(L, deLiga(L), { alEntrar: true }); }
  // Si la persona usa el buscador o el menú de siempre de la página, mandan ellos
  const suelta = (e) => { if (e.target.closest?.("#u-busca,#temas")) for (const L of listas) if (L.activa) { L.st = {}; L.turno++; L.activa = false; L.caja.hidden = false; L.sale?.remove(); L.sale = null; pintaPuestos(L); } };
  d.addEventListener("input", suelta); d.addEventListener("click", (e) => { if (e.target.closest?.("#temas button")) suelta(e); });
})();
