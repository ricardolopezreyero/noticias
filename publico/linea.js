/* RLR · Ricardo López Reyero · Noticias CapitalTorreon · La línea del tiempo
   Todas las fichas del mismo tamaño, una tras otra en el orden en que pasaron, arriba y abajo de la línea. Primero llega el mapa (cuántas hay
   cada día) y después solo los tramos que se están viendo, así que se puede recorrer toda la historia sin esperar. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), pista = $("pista"), mundo = $("mundo"), donde = $("donde"), hist = $("hist"), raya = hist.querySelector("i"), lona = hist.querySelector("canvas");
  const QUIETO = matchMedia("(prefers-reduced-motion:reduce)").matches, MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" "), COR = "ene feb mar abr may jun jul ago sep oct nov dic".split(" ");
  const TIPO = { n: "Noticia", p: "Paper", u: "Unicornio" }, LARGO = { a: 4, m: 7, d: 10 }, cifra = (n) => n.toLocaleString("es-MX");
  const mayus = (t) => t[0].toUpperCase() + t.slice(1), usd = (n) => (n >= 1e5 ? cifra(Math.round(n / 1000)) + " mil MDD" : cifra(Math.round(n)) + " MDD");
  if (document.documentElement.dataset.tema === "claro") document.querySelector(".marca img").src = "/marca-claro.svg";
  let dias = [], topes = {}, nivel = "m", ver = { n: true, p: true, u: true }, tramos = [], x = 0, v = 0, mov = null, viaja = 0, vw = 0, vh = 0, cw = 286, ch = 250, paso = 150, cab = 200, total = 0, pinta = 0, antes = 0;
  const datos = new Map(), puestos = new Map(), pedidos = new Set(); let volando = 0, buscada = "";

  const rotulo = (k, corto) => (k.length === 4 ? k : k.length === 7 ? `${corto ? mayus(COR[+k.slice(5) - 1]) : mayus(MES[+k.slice(5) - 1])} ${k.slice(0, 4)}` : `${+k.slice(8)} ${corto ? COR[+k.slice(5, 7) - 1] : "de " + MES[+k.slice(5, 7) - 1] + " de"} ${k.slice(0, 4)}`);
  const lista = (t) => { const l = datos.get(nivel + t.k); return l ? l.filter((f) => ver[f.k]) : null; };

  // ── Las medidas y dónde empieza cada tramo ──
  function mide() {
    vw = innerWidth; vh = innerHeight; const pie = document.querySelector(".abajo").offsetHeight + 12, techo = vw > 820 ? 108 : 98, util = vh - pie - techo, eje = techo + util / 2;
    ch = Math.max(96, Math.min(520, util / 2 - 32)); cw = Math.round(Math.max(190, Math.min(vw > 2200 ? 420 : 300, ch * 1.12, vw * 0.74))); paso = (cw + 16) / 2; cab = nivel === "a" ? 100 : nivel === "m" ? 176 : 224;
    pista.style.setProperty("--cw", cw + "px"); pista.style.setProperty("--ch", ch + "px"); pista.style.setProperty("--eje", eje + "px");
    const r = hist.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1); lona.width = r.width * q; lona.height = r.height * q;
  }
  const ancho = (n) => cab + (n + 1) * paso + 26;
  function acomoda() { let o = 0; for (const t of tramos) { const l = lista(t); t.n = l ? l.length : t.e; t.x = o; t.w = t.n ? ancho(t.n) : 0; o += t.w; } total = o; }
  function arma() {
    const L = LARGO[nivel], g = new Map(), tp = topes[nivel];
    for (const [d, ...c] of dias) { const k = d.slice(0, L); let t = g.get(k); if (!t) g.set(k, (t = { k, c: [0, 0, 0], de: d })); t.c[0] += c[0]; t.c[1] += c[1]; t.c[2] += c[2]; }
    tramos = [...g.values()]; for (const t of tramos) t.e = ["n", "p", "u"].reduce((s, q, i) => s + (ver[q] ? Math.min(tp[i], t.c[i]) : 0), 0); acomoda();
  }
  const enX = (px) => { let a = 0, b = tramos.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (tramos[m].x <= px) a = m; else b = m - 1; } return a; };
  const limita = () => { const m = Math.min(vw / 2, 60 + cw); x = Math.max(-m, Math.min(Math.max(-m, total - vw + 40), x)); };
  // La fecha que está en el centro, y cómo volver a ella en otro nivel o con otros filtros
  function centro() { const p = x + vw / 2, t = tramos[enX(p)]; if (!t) return null; const l = lista(t), i = Math.floor((p - t.x - cab) / paso); return { d: (l && l[Math.max(0, Math.min(l.length - 1, i))]?.d) || t.de, t }; }
  function irA(d, suave) {
    const k = d.slice(0, LARGO[nivel]); let i = tramos.findIndex((t) => t.k >= k && t.n); if (i < 0) i = tramos.length - 1; const t = tramos[i]; if (!t) return;
    const l = lista(t); buscada = l ? "" : d; const j = l ? Math.max(0, l.findIndex((f) => f.d >= d)) : Math.round(t.n * (t.k.length === 4 && t.k === k ? (+d.slice(5, 7) - 1) / 12 : t.k.length === 7 && t.k === k ? (+d.slice(8) - 1) / 31 : 0)), meta = t.x + (j > 1 ? cab + j * paso - vw / 2 + cw / 2 : -Math.min(60, vw * 0.05));
    v = 0; if (suave && !QUIETO && Math.abs(meta - x) < vw * 60) mov = { de: x, a: meta, t: performance.now(), ms: 700 }; else { x = meta; mov = null; } limita(); despierta();
  }
  // Algo cambió de tamaño antes de lo que se ve: se recorre la cámara para que nada brinque
  function sinBrinco(hacer) { const p = x + vw / 2, i = enX(p), t = tramos[i], q = t ? p - t.x : 0; hacer(); if (t) { const d = t.x + Math.min(q, Math.max(cab, t.w)) - vw / 2 - x; x += d; if (mov) { mov.de += d; mov.a += d; } } limita(); }

  // ── Pintar solo lo que se ve ──
  const nodo = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  function ficha(f, i) {
    const a = nodo("a", `f ${f.k} ${i % 2 ? "ab" : "ar"}`); a.href = f.u; a.draggable = false; a.style.left = cab + i * paso + "px"; const d = nodo("div"), s = nodo("small"), b = nodo("b", "", TIPO[f.k]);
    s.append(b, ` · ${+f.d.slice(8)} ${COR[+f.d.slice(5, 7) - 1]}${f.$ ? " · " + usd(f.$) : f.f ? " · " + f.f : ""}`); d.append(s, nodo("strong", "", f.t));
    if (f.i) { const g = nodo("figure"), im = new Image(); im.alt = ""; im.decoding = "async"; im.draggable = false; if (f.c) g.style.background = f.c; im.onload = () => im.classList.add("ya"); im.onerror = () => { g.remove(); a.classList.add("lisa"); }; im.dataset.s = f.i; g.append(im); a.append(g); } else a.classList.add("lisa");
    a.append(d); const p = nodo("span", `pal ${f.k} ${i % 2 ? "ab" : "ar"}`); p.style.left = cab + i * paso + cw / 2 + "px"; return [a, p];
  }
  function tramo(t) {
    const s = nodo("section", "tramo"), l = lista(t), h = nodo("h2"), b = nodo("button", "", rotulo(t.k)); s.style.cssText = `left:${t.x}px;width:${t.w}px`; b.type = "button"; b.title = nivel === "d" ? "" : "Ver de cerca"; b.onclick = () => { if (nivel !== "d") cambia(nivel === "a" ? "m" : "d", t.de); }; h.append(b); s.append(h);
    if (l) l.forEach((f, i) => s.append(...ficha(f, i))); else for (let i = 0; i < Math.min(t.n, 60); i++) { const f = nodo("div", `f hueca ${i % 2 ? "ab" : "ar"}`); f.style.left = cab + i * paso + "px"; s.append(f); }
    return s;
  }
  function pon() {
    const a = enX(x - vw * 0.6), b = enX(x + vw * 1.6), van = new Set();
    for (let i = a; i <= b; i++) { const t = tramos[i]; if (!t || !t.n) continue; van.add(t.k); const ya = puestos.get(t.k), firma = `${t.x}|${t.w}|${datos.has(nivel + t.k)}`; if (ya) { if (ya.firma !== firma) { if (ya.lleno === datos.has(nivel + t.k)) ya.e.style.cssText = `left:${t.x}px;width:${t.w}px`; else { const n = tramo(t); ya.e.replaceWith(n); ya.e = n; ya.im = null; ya.fotos = 0; ya.lleno = datos.has(nivel + t.k); } ya.firma = firma; } } else { const e = tramo(t); mundo.append(e); puestos.set(t.k, { e, firma, lleno: datos.has(nivel + t.k) }); } }
    for (const [k, p] of puestos) if (!van.has(k)) { p.e.remove(); puestos.delete(k); }
    if (Math.abs(v) < 4) pide(a, b); if (Math.abs(v) < 2.5) fotos(a, b);
  }
  // Las fotos de lo que se ve primero; las de los lados, un poco antes de llegar a ellas
  function fotos(a, b) {
    for (let i = a; i <= b; i++) { const t = tramos[i], p = t && puestos.get(t.k); if (!p?.lleno || p.fotos) continue; let faltan = 0; for (const im of p.im || (p.im = [...p.e.querySelectorAll("img")])) { if (!im.dataset.s) continue; const c = t.x + parseFloat(im.closest(".f").style.left) - x; if (c > -cw - vw * 0.5 && c < vw * 1.6) { im.src = im.dataset.s; delete im.dataset.s; } else faltan++; } if (!faltan) p.fotos = 1; }
  }
  const limpia = () => { for (const p of puestos.values()) p.e.remove(); puestos.clear(); };
  function pide(a, b) {
    const c = enX(x + vw / 2), l = []; for (let i = Math.max(0, a); i <= Math.min(tramos.length - 1, b + 1); i++) if (tramos[i].n && !datos.has(nivel + tramos[i].k)) l.push(i); l.sort((p, q) => Math.abs(p - c) - Math.abs(q - c));
    for (const i of l) { if (volando >= 4) return; const t = tramos[i], n = nivel, k = n + t.k; if (pedidos.has(k)) continue; pedidos.add(k); volando++;
      fetch(`/api/linea/${n}/${t.k}`).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => { datos.set(k, d.l || []); if (n === nivel) { sinBrinco(acomoda); if (buscada && buscada.slice(0, LARGO[n]) === t.k) irA(buscada); } }).catch(() => setTimeout(() => pedidos.delete(k), 4000)).finally(() => { volando--; despierta(); }); }
  }

  // ── El cuadro ──
  const despierta = () => { if (!pinta) pinta = requestAnimationFrame(cuadro); }; let guardada = 0, dicho = "";
  function cuadro(t) {
    pinta = 0; const dt = Math.min(48, t - antes || 16); antes = t; let sig = false;
    if (mov) { const k = Math.min(1, (t - mov.t) / mov.ms); x = mov.de + (mov.a - mov.de) * (1 - Math.pow(1 - k, 3.4)); if (k < 1) sig = true; else mov = null; }
    else if (viaja && !dedos.size) { x += dt * viaja; sig = true; const y = x; limita(); if (x < y) paraViaje(); }
    else if (!dedos.size && Math.abs(v) > 0.02) { x -= v * dt; v *= Math.pow(0.9955, dt); sig = true; } else if (!dedos.size) v = 0;
    limita(); mundo.style.transform = `translate3d(${-x}px,0,0)`; pon();
    const c = centro(); if (c && buscada && lista(c.t) == null) c.d = buscada; if (c) { const r = rotulo(nivel === "a" ? c.d.slice(0, 7) : nivel === "m" ? c.t.k : c.t.k, false); if (r !== dicho) donde.textContent = dicho = r; ubica(c.d); clearTimeout(guardada); guardada = setTimeout(() => { try { history.replaceState(null, "", `#${c.d}${nivel === "m" ? "" : "," + nivel}`); } catch {} }, 350); }
    if (sig) despierta();
  }

  // ── Toda la historia abajo, año por año ──
  let anios = [];
  function historia() {
    const g = new Map(); for (const [d, ...c] of dias) { const a = d.slice(0, 4), t = g.get(a) || [0, 0, 0]; c.forEach((n, i) => (t[i] += ver["npu"[i]] ? n : 0)); g.set(a, t); }
    anios = [...g].filter(([, c]) => c[0] + c[1] + c[2]); const p = lona.getContext("2d"), q = lona.width / Math.max(1, hist.clientWidth), W = hist.clientWidth, H = hist.clientHeight, st = getComputedStyle(document.documentElement), col = ["--n", "--p", "--u"].map((k) => st.getPropertyValue(k)), M = 14, bw = (W - 2 * M) / anios.length, R = (n) => Math.pow(n, 0.36), max = Math.max(...anios.map(([, c]) => R(c[0]) + R(c[1]) + R(c[2]))), alto = H - 30;
    p.setTransform(q, 0, 0, q, 0, 0); p.clearRect(0, 0, W, H); p.font = "500 11.5px Inter,system-ui,sans-serif"; p.textAlign = "center"; let ult = -99;
    // Cada año, una barra: la altura crece despacio con cuántas hay, para que también se vean los años con pocas
    anios.forEach(([a, c], i) => { let y = H - 22; c.forEach((n, j) => { const h = n ? Math.max(3, (R(n) / max) * alto) : 0; if (!h) return; p.fillStyle = col[j]; p.beginPath(); p.roundRect(M + i * bw + Math.min(1.5, bw * 0.1), y - h, Math.max(1, bw - Math.min(3, bw * 0.2)), Math.max(1, h - 1), Math.min(3, bw / 4)); p.fill(); y -= h; }); const cx = M + (i + 0.5) * bw; if (cx - ult > 46 && cx > 22 && cx < W - 20) { p.fillStyle = st.getPropertyValue("--te"); p.fillText(a, cx, H - 7); ult = cx; } });
    hist.setAttribute("aria-valuemax", String(anios.length - 1));
  }
  function ubica(d) { const i = anios.findIndex(([a]) => a === d.slice(0, 4)); if (i < 0) return; const M = 14, bw = (hist.clientWidth - 2 * M) / anios.length; raya.style.left = M + (i + ((+d.slice(5, 7) - 1) + (+d.slice(8) - 1) / 31) / 12) * bw + "px"; hist.setAttribute("aria-valuenow", String(i)); hist.setAttribute("aria-valuetext", rotulo(d.slice(0, 7))); }
  function deHistoria(e) { const r = hist.getBoundingClientRect(), M = 14, q = Math.max(0, Math.min(anios.length - 0.001, ((e.clientX - r.left - M) / (r.width - 2 * M)) * anios.length)), i = Math.floor(q), m = Math.floor((q - i) * 12); paraViaje(); irA(`${anios[i][0]}-${String(m + 1).padStart(2, "0")}-01`); }
  hist.addEventListener("pointerdown", (e) => { hist.setPointerCapture(e.pointerId); deHistoria(e); }); hist.addEventListener("pointermove", (e) => { if (e.buttons) deHistoria(e); });
  hist.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); const c = centro(), i = anios.findIndex(([a]) => a === c.d.slice(0, 4)) + d; if (anios[i]) irA(anios[i][0] + "-01-01"); });

  // ── Moverse ──
  const dedos = new Map(); let toque = null;
  pista.addEventListener("pointerdown", (e) => { if (e.button) return; mov = null; v = 0; buscada = ""; paraViaje(); dedos.set(e.pointerId, e.clientX); toque = dedos.size === 1 ? { x: e.clientX, y: e.clientY, l: [[e.clientX, e.timeStamp]], movio: false } : { movio: true, l: [], pinza: Math.abs([...dedos.values()][0] - [...dedos.values()][1]) }; despierta(); });
  addEventListener("pointermove", (e) => {
    if (!dedos.has(e.pointerId)) return; const a = dedos.get(e.pointerId); dedos.set(e.pointerId, e.clientX);
    if (dedos.size === 1 && toque) { if (!toque.movio && Math.abs(e.clientX - toque.x) > 6) { toque.movio = true; pista.setPointerCapture(e.pointerId); pista.classList.add("mueve"); } if (toque.movio) { x -= e.clientX - a; toque.l.push([e.clientX, e.timeStamp]); if (toque.l.length > 6) toque.l.shift(); despierta(); } }
    else if (dedos.size === 2 && toque?.pinza) { const [p, q] = [...dedos.values()], r = Math.abs(p - q) / Math.max(30, toque.pinza); if (r > 1.45 || r < 0.69) { toque.pinza = 0; acerca(r > 1 ? 1 : -1); } }
  });
  const suelta = (e) => { if (!dedos.delete(e.pointerId)) return; pista.classList.remove("mueve"); if (!dedos.size && toque?.movio && toque.l.length > 1 && e.type === "pointerup" && !QUIETO) { const a = toque.l[0], b = toque.l[toque.l.length - 1], dt = b[1] - a[1]; if (e.timeStamp - b[1] < 60 && dt > 8) v = (b[0] - a[0]) / dt; } despierta(); };
  addEventListener("pointerup", suelta); addEventListener("pointercancel", suelta);
  pista.addEventListener("click", (e) => { if (toque?.movio) { e.preventDefault(); e.stopPropagation(); } }, true); pista.addEventListener("dragstart", (e) => e.preventDefault());
  let rueda = 0, freno = 0;
  pista.addEventListener("wheel", (e) => {
    e.preventDefault(); mov = null; v = 0; buscada = ""; paraViaje(); const q = e.deltaMode === 1 ? 18 : 1, d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (e.ctrlKey || e.metaKey) { rueda += e.deltaY; if (Math.abs(rueda) > 40 && e.timeStamp - freno > 700) { freno = e.timeStamp; acerca(rueda < 0 ? 1 : -1); rueda = 0; } } else { x += d * q * 1.4; despierta(); }
  }, { passive: false });
  for (const g of ["gesturestart", "gesturechange"]) document.addEventListener(g, (e) => e.preventDefault());
  addEventListener("keydown", (e) => {
    if (e.target === hist || e.metaKey || e.ctrlKey) return; const d = { ArrowRight: 1, ArrowLeft: -1, PageDown: 3, PageUp: -3 }[e.key];
    if (d) { e.preventDefault(); paraViaje(); mov = { de: x, a: x + d * paso * 2, t: performance.now(), ms: QUIETO ? 1 : 260 }; despierta(); } else if (e.key === "Home") irA(dias[0][0]); else if (e.key === "End") fin(); else if (e.key === "+" || e.key === "=") acerca(1); else if (e.key === "-") acerca(-1);
  });
  // Con el teclado también se llega a cada ficha: se trae a la vista la que tiene el foco
  mundo.addEventListener("focusin", (e) => { const f = e.target.closest(".f"); if (!f || !f.matches(":focus-visible")) return; pista.scrollLeft = 0; const r = f.getBoundingClientRect(); if (r.left < 40 || r.right > vw - 40) { x += r.left - vw / 2 + cw / 2; limita(); despierta(); } });

  // ── Los botones ──
  function cambia(n, d) { if (n === nivel && !d) return; const c = d || centro()?.d; nivel = n; document.querySelectorAll("[data-nivel]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.nivel === n ? "true" : "false")); limpia(); mide(); arma(); if (c) irA(c); mundo.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: QUIETO ? 1 : 260 }); despierta(); }
  const acerca = (d) => { const n = "amd"["amd".indexOf(nivel) + d]; if (n) cambia(n); };
  document.querySelectorAll("[data-nivel]").forEach((b) => { b.onclick = () => cambia(b.dataset.nivel); });
  document.querySelectorAll("[data-tipo]").forEach((b) => { b.onclick = () => { const k = b.dataset.tipo, s = { ...ver, [k]: !ver[k] }; if (!s.n && !s.p && !s.u) return; const c = centro()?.d; ver = s; b.setAttribute("aria-pressed", s[k] ? "true" : "false"); limpia(); arma(); historia(); if (c) irA(c); despierta(); }; });
  const fin = () => { irA(tramos[tramos.length - 1].de); x = total; mov = null; limita(); despierta(); };
  $("hoy").onclick = () => { paraViaje(); fin(); };
  function paraViaje() { if (!viaja) return; viaja = 0; $("viaja").classList.remove("on"); $("viaja").setAttribute("aria-pressed", "false"); $("viaja").querySelector("path").setAttribute("d", "M8 5l11 7-11 7z"); }
  $("viaja").onclick = () => { if (viaja) return paraViaje(); mov = null; v = 0; if (x > total - vw * 1.4) irA(tramos[Math.max(0, tramos.length - (nivel === "d" ? 14 : 12))].de); viaja = 0.14; $("viaja").classList.add("on"); $("viaja").setAttribute("aria-pressed", "true"); $("viaja").querySelector("path").setAttribute("d", "M8.500 5.500v13M15.500 5.500v13"); despierta(); };
  addEventListener("resize", () => { const c = centro()?.d; mide(); limpia(); acomoda(); historia(); if (c) irA(c); });

  fetch("/api/linea/mapa").then((r) => { if (!r.ok) throw 0; return r.json(); }).then((m) => {
    dias = m.dias; topes = m.topes; const h = location.hash.match(/^#(\d{4}-\d{2}-\d{2})(?:,([ad]))?$/); if (h?.[2]) { nivel = h[2]; document.querySelectorAll("[data-nivel]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.nivel === nivel ? "true" : "false")); }
    mide(); arma(); historia(); if (h) irA(h[1]); else fin();
  }).catch(() => { donde.textContent = "No se pudo abrir. Revisa tu conexión y vuelve a cargar."; });
  window.__linea = { get x() { return x; }, get total() { return total; }, get tramos() { return tramos; }, irA, cambia };
})();
