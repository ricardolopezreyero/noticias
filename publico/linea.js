/* RLR · Ricardo López Reyero · Noticias CapitalTorreon · La línea del tiempo
   Todas las fichas del mismo tamaño, una tras otra en el orden en que pasaron, arriba y abajo de la línea, en uno, dos o tres renglones de
   fotos por lado. Lo que la persona deja puesto (distancia, renglones, qué se ve y caritas) se recuerda. Primero llega el mapa (cuántas hay
   cada día) y después solo los tramos que se están viendo, así que se puede recorrer toda la historia sin esperar. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), pista = $("pista"), mundo = $("mundo"), donde = $("donde"), hist = $("hist"), raya = hist.querySelector("i"), lona = hist.querySelector("canvas");
  const QUIETO = matchMedia("(prefers-reduced-motion:reduce)").matches, MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" "), COR = "ene feb mar abr may jun jul ago sep oct nov dic".split(" ");
  const TIPO = { n: "Noticia", p: "Paper", u: "Unicornio" }, LARGO = { a: 4, m: 7, d: 10 }, cifra = (n) => n.toLocaleString("es-MX");
  const mayus = (t) => t[0].toUpperCase() + t.slice(1), usd = (n) => (n >= 1e5 ? cifra(Math.round(n / 1000)) + " mil MDD" : cifra(Math.round(n)) + " MDD");
  if (document.documentElement.dataset.tema === "claro") document.querySelector(".marca img").src = "/marca-claro.svg";
  const M_ = window.Mundo, puesto = M_.vista("linea"), si = (l, v) => Object.fromEntries([...l].map((k) => [k, v.includes(k)]));
  let dias = [], topes = {}, porTono = {}, nivel = LARGO[puesto.nivel] ? puesto.nivel : "m", filas = [1, 2, 3].includes(puesto.filas) ? puesto.filas : 1, caben = 3, F = 1;
  let ver = si("npu", /^[npu]{1,3}$/.test(puesto.tipos || "") ? puesto.tipos : "npu"), cara = si("bnm", M_.caras()), vuelta = 0;
  let tramos = [], x = 0, v = 0, mov = null, viaja = 0, marcha = 0, vw = 0, vh = 0, cw = 286, ch = 250, paso = 150, cab = 200, total = 0, pinta = 0, antes = 0;
  const datos = new Map(), puestos = new Map(), pedidos = new Set(); let volando = 0, buscada = "";

  const rotulo = (k, corto) => (k.length === 4 ? k : k.length === 7 ? `${corto ? mayus(COR[+k.slice(5) - 1]) : mayus(MES[+k.slice(5) - 1])} ${k.slice(0, 4)}` : `${+k.slice(8)} ${corto ? COR[+k.slice(5, 7) - 1] : "de " + MES[+k.slice(5, 7) - 1] + " de"} ${k.slice(0, 4)}`);
  // Lo que se ve de un tramo: las noticias de las caritas prendidas, de la que más pesó a la que menos, hasta llenar los renglones
  const hechas = new Map();
  function lista(t) {
    const k = nivel + t.k, l = datos.get(k); if (!l) return null; const ya = hechas.get(k); if (ya?.v === vuelta) return ya.r;
    const ns = new Set(ver.n ? l.filter((f) => f.k === "n" && cara[f.e || "n"]).sort((a, b) => a.o - b.o).slice(0, topes[nivel][0] * F) : []), r = l.filter((f) => (f.k === "n" ? ns.has(f) : ver[f.k])); hechas.set(k, { v: vuelta, r }); return r;
  }
  const tirar = () => { vuelta++; hechas.clear(); };
  // Cuántas hay de cada cosa con lo que está prendido: [noticias, papers, unicornios]
  const suma = (c) => [ver.n ? (cara.b ? c[3] : 0) + (cara.n ? c[4] : 0) + (cara.m ? c[5] : 0) : 0, ver.p ? c[1] : 0, ver.u ? c[2] : 0];

  // ── Las medidas y dónde empieza cada tramo ──
  function mide() {
    vw = innerWidth; vh = innerHeight; const pie = document.querySelector(".abajo").offsetHeight + 12, techo = vh < 480 ? 66 : vw > 820 ? 108 : 98, util = vh - pie - techo, eje = techo + util / 2;
    // Un renglón por lado se ve grande; con dos y tres caben más noticias en la misma pantalla. En un teléfono acostado solo caben los que se leen
    const hueco = vh < 480 ? 13 : 26, lado = util / 2 - hueco - 6; caben = Math.max(1, Math.min(3, Math.floor((lado + 8) / 66))); const antes_ = F; F = Math.min(filas, caben); if (F !== antes_) tirar();
    ch = F === 1 ? Math.max(62, Math.min(520, lado)) : Math.floor((lado - (F - 1) * 8) / F);
    // Una ficha bajita (teléfono acostado o chico): la foto la llena y el título va encima, como en dos y tres renglones
    const alta = F === 1 && ch >= 190; cw = Math.round(alta ? Math.max(190, Math.min(vw > 2200 ? 420 : 300, ch * 1.12, vw * 0.74)) : Math.max(vw > 820 ? 204 : 172, Math.min(vw > 2200 ? 420 : 300, ch * 1.45))); paso = (cw + (F === 1 ? 16 : 10)) / 2; cab = nivel === "a" ? 100 : nivel === "m" ? 176 : 224;
    pista.dataset.f = alta ? 1 : F === 1 ? 0 : F; pista.style.setProperty("--cw", cw + "px"); pista.style.setProperty("--ch", ch + "px"); pista.style.setProperty("--eje", eje + "px"); pista.style.setProperty("--ft", Math.max(13, Math.min(20, ch / 8.6)).toFixed(1) + "px"); pista.style.setProperty("--lc", ch < 104 ? 2 : Math.max(2, Math.floor((ch - 44) / (Math.max(13, Math.min(20, ch / 8.6)) * 1.22)))); pista.style.setProperty("--hueco", hueco + "px"); pista.classList.toggle("bajita", ch < 104); pista.classList.toggle("mini", ch < 70);
    document.querySelectorAll("[data-zoom]").forEach((b) => { b.disabled = b.dataset.zoom === "1" ? F <= 1 : F >= caben; });
    const r = hist.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * q), h = Math.round(r.height * q); if (lona.width !== w || lona.height !== h) { lona.width = w; lona.height = h; }
  }
  const ancho = (n) => cab + (Math.ceil(n / F) + 1) * paso + 26;
  function acomoda() { let o = 0; for (const t of tramos) { const l = lista(t); t.n = l ? l.length : t.e; t.x = o; t.w = t.n ? ancho(t.n) : 0; o += t.w; } total = o; }
  function arma() {
    const L = LARGO[nivel], g = new Map(), tp = topes[nivel];
    for (const [d, ...c] of dias) { const k = d.slice(0, L); let t = g.get(k); if (!t) g.set(k, (t = { k, c: [0, 0, 0, 0, 0, 0], de: d })); c.forEach((n, i) => { t.c[i] += n; }); }
    tramos = [...g.values()]; const q = porTono[nivel]; for (const t of tramos) { const c = suma(t.c.map((n, i) => (i > 2 ? Math.min(q, n) : n))); t.e = Math.min(tp[0] * F, c[0]) + Math.min(tp[1], c[1]) + Math.min(tp[2], c[2]); } acomoda();
  }
  const enX = (px) => { let a = 0, b = tramos.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (tramos[m].x <= px) a = m; else b = m - 1; } return a; };
  const limita = () => { const m = Math.min(vw / 2, 60 + cw); x = Math.max(-m, Math.min(Math.max(-m, total - vw + 40), x)); };
  // La fecha que está en el centro, y cómo volver a ella en otro nivel o con otros filtros
  function centro() { const p = x + vw / 2, t = tramos[enX(p)]; if (!t) return null; const l = lista(t), i = Math.floor((p - t.x - cab) / paso) * F, f = l && l[Math.max(0, Math.min(l.length - 1, i))]; return { d: f?.d || t.de, u: f?.u, t }; }
  // La ficha que estaba al centro sigue siendo la misma aunque se cambie el zoom o los filtros varias veces seguidas
  let ancla = null; const fija = () => (ancla && Math.abs(ancla.x - x) < 2 ? ancla : centro()), vuelve = (c) => { if (!c) return; irA(c.d, false, c.u); ancla = { d: c.d, u: c.u, x }; };
  function irA(d, suave, u) {
    const k = d.slice(0, LARGO[nivel]); let i = tramos.findIndex((t) => t.k >= k && t.n); if (i < 0) i = tramos.length - 1; const t = tramos[i]; if (!t) return;
    const l = lista(t); buscada = l ? "" : d; const mia = l && u ? l.findIndex((f) => f.u === u) : -1, j = mia >= 0 ? mia : l ? Math.max(0, l.findIndex((f) => f.d >= d)) : Math.round(t.n * (t.k.length === 4 && t.k === k ? (+d.slice(5, 7) - 1) / 12 : t.k.length === 7 && t.k === k ? (+d.slice(8) - 1) / 31 : 0)), s = Math.floor(j / F), meta = t.x + (s > 1 ? cab + s * paso - vw / 2 + cw / 2 : -Math.min(60, vw * 0.05));
    v = 0; if (suave && !QUIETO && Math.abs(meta - x) < vw * 60) mov = { de: x, a: meta, t: performance.now(), ms: 700 }; else { x = meta; mov = null; } limita(); despierta();
  }
  // Algo cambió de tamaño antes de lo que se ve: se recorre la cámara para que nada brinque
  function sinBrinco(hacer) { const p = x + vw / 2, i = enX(p), t = tramos[i], q = t ? p - t.x : 0; hacer(); if (t) { const d = t.x + Math.min(q, Math.max(cab, t.w)) - vw / 2 - x; x += d; if (mov) { mov.de += d; mov.a += d; } } limita(); }

  // ── Pintar solo lo que se ve ──
  const nodo = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  // Con qué nombre se guarda su corazón: la noticia son las 18 letras del final de su liga
  const C = M_.corazones, llaveDe = (f) => (f.k === "n" ? f.u.slice(-18) : f.k + ":" + decodeURIComponent(f.u.split("/").pop()));
  const lugar = (e, i, w) => { const s = Math.floor(i / F), r = i % F; e.style.left = cab + s * paso + (w ? cw / 2 + (r - (F - 1) / 2) * 16 : 0) + "px"; if (r && !w) e.style.setProperty("--r", r); return s % 2 ? "ab" : "ar"; }, cargadas = new Set();
  function ficha(f, i) {
    const a = nodo("div"), liga = nodo("a", "liga"); a.className = `f ${f.k} ${lugar(a, i)}`; a.dataset.u = liga.href = f.u; liga.draggable = false; liga.setAttribute("aria-label", f.t); if (F > 1) liga.title = f.t; const d = nodo("div", "texto"), s = nodo("small"), b = nodo("b", "", TIPO[f.k]);
    s.append(b, ` · ${+f.d.slice(8)} ${COR[+f.d.slice(5, 7) - 1]}${f.$ ? " · " + usd(f.$) : f.f ? " · " + f.f : ""}`); d.append(s, nodo("strong", "", f.t));
    if (f.i) { const g = nodo("figure"), im = new Image(); im.alt = ""; im.decoding = "async"; im.draggable = false; if (/^\d{1,3},\d{1,3}$/.test(f.c)) im.style.objectPosition = f.c.replace(",", "% ") + "%"; im.onload = () => { im.classList.add("ya"); cargadas.add(f.i); }; im.onerror = () => { const n = (im.van = (im.van || 0) + 1); if (n > 3) { g.remove(); a.classList.add("lisa"); } else setTimeout(() => { if (im.isConnected) im.src = f.i + "?r=" + n; }, 700 * n * n); };
      if (cargadas.has(f.i)) { im.className = "ya"; im.src = f.i; } else im.dataset.s = f.i; g.append(im); a.append(g); } else a.classList.add("lisa");
    a.append(d, liga, C.boton("cora", llaveDe(f))); const p = nodo("span"); p.className = `pal ${f.k} ${lugar(p, i, true)}`; return [a, p];
  }
  function tramo(t) {
    const s = nodo("section", "tramo"), l = lista(t), h = nodo("h2"), b = nodo("button", "", rotulo(t.k)); s.style.cssText = `left:${t.x}px;width:${t.w}px`; b.type = "button"; b.title = nivel === "d" ? "" : "Ver de cerca"; b.onclick = () => { if (nivel !== "d") cambia(nivel === "a" ? "m" : "d", t.de); }; h.append(b); s.append(h);
    if (l) l.forEach((f, i) => s.append(...ficha(f, i))); else for (let i = 0; i < Math.min(t.n, 60); i++) { const f = nodo("div"); f.className = "f hueca " + lugar(f, i); s.append(f); }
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
      fetch(`/api/linea/${n}/${t.k}`).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => { datos.set(k, d.l || []); if (n === nivel) { sinBrinco(acomoda); if (buscada === "fin") { x = total; limita(); } else if (buscada && buscada.slice(0, LARGO[n]) === t.k) irA(buscada); } }).catch(() => setTimeout(() => { pedidos.delete(k); despierta(); }, 1500)).finally(() => { volando--; despierta(); }); }
  }

  // ── El cuadro ──
  const despierta = () => { if (!pinta) pinta = requestAnimationFrame(cuadro); }; let guardada = 0, dicho = "";
  function cuadro(t) {
    pinta = 0; const dt = Math.min(48, t - antes || 16); antes = t; let sig = false;
    if (mov) { const k = Math.min(1, (t - mov.t) / mov.ms); x = mov.de + (mov.a - mov.de) * (1 - Math.pow(1 - k, 3.4)); if (k < 1) sig = true; else mov = null; }
    else if (viaja && !dedos.size) { x += dt * marcha; sig = true; const y = x; limita(); if (x < y) paraViaje(); }
    else if (!dedos.size && Math.abs(v) > 0.02) { x -= v * dt; v *= Math.pow(0.9955, dt); sig = true; } else if (!dedos.size) v = 0;
    limita(); mundo.style.transform = `translate3d(${-x}px,0,0)`; pon();
    const c = centro(); if (c && buscada && buscada !== "fin" && lista(c.t) == null) c.d = buscada; if (c) { const r = rotulo(nivel === "a" ? c.d.slice(0, 7) : nivel === "m" ? c.t.k : c.t.k, false); if (r !== dicho) donde.textContent = dicho = r; ubica(c.d); clearTimeout(guardada); guardada = setTimeout(() => { try { history.replaceState(null, "", `#${c.d}${nivel === "m" ? "" : "," + nivel}`); sessionStorage.setItem("linea_donde", c.d); } catch {} }, 350); }
    if (sig) despierta();
  }

  // ── Toda la historia abajo, año por año ──
  let anios = [], barras = null, crece = 0;
  function historia() {
    const g = new Map(); for (const [d, ...c] of dias) { const a = d.slice(0, 4); let t = g.get(a); if (!t) g.set(a, (t = Array.from({ length: 12 }, () => [0, 0, 0]))); const m = t[+d.slice(5, 7) - 1]; suma(c).forEach((n, i) => { m[i] += n; }); }
    const antes_ = anios.map(([a]) => a).join(); anios = [...g].filter(([, t]) => t.some((c) => c[0] + c[1] + c[2])); hist.setAttribute("aria-valuemax", String(Math.max(0, anios.length - 1)));
    // De lejos, una barra por año; en meses y días, cada año se abre en sus doce meses. La altura crece despacio, para que también se vean los que tienen pocas
    const W = hist.clientWidth, alto = hist.clientHeight - 30, bw = (W - 28) / Math.max(1, anios.length), fina = nivel !== "a" && bw >= 13, R = (n) => (n ? Math.pow(n, fina ? 0.2 : 0.28) : 0), junta = (c) => R(c[0]) + R(c[1]) + R(c[2]);
    const por = anios.map(([, t]) => (fina ? t : Array(12).fill(t.reduce((s, c) => [s[0] + c[0], s[1] + c[1], s[2] + c[2]], [0, 0, 0])))), max = Math.max(1, ...por.flatMap((t) => t.map(junta))), meta = new Float32Array(anios.length * 36);
    por.forEach((t, i) => t.forEach((c, m) => c.forEach((n, k) => { meta[i * 36 + m * 3 + k] = n ? Math.max(fina ? 2 : 3, (R(n) / max) * alto) : 0; })));
    const de = barras && antes_ === anios.map(([a]) => a).join() ? barras.slice() : new Float32Array(meta.length), t0 = performance.now(), esta = ++crece;
    (function paso_(t) { if (esta !== crece) return; const k = QUIETO ? 1 : Math.max(0, Math.min(1, (t - t0) / 420)), q = 1 - Math.pow(1 - k, 3); barras = meta.map((h, i) => de[i] + (h - de[i]) * q); dibuja(); if (k < 1) requestAnimationFrame(paso_); })(QUIETO ? t0 : t0 + 16);
  }
  function dibuja() {
    const p = lona.getContext("2d"), W = hist.clientWidth, H = hist.clientHeight, q = lona.width / Math.max(1, W), st = getComputedStyle(document.documentElement), col = ["--n", "--p", "--u"].map((k) => st.getPropertyValue(k)), M = 14, bw = (W - 2 * M) / anios.length;
    p.setTransform(q, 0, 0, q, 0, 0); p.clearRect(0, 0, W, H); p.font = "500 11.5px Inter,system-ui,sans-serif"; p.textAlign = "center"; let ult = -99;
    anios.forEach(([a], i) => {
      const o = i * 36, x0 = M + i * bw + Math.min(1.5, bw * 0.1), w = Math.max(1, bw - Math.min(3, bw * 0.2)); let igual = true; for (let m = 1; m < 12 && igual; m++) for (let k = 0; k < 3; k++) if (Math.abs(barras[o + m * 3 + k] - barras[o + k]) > 0.2) igual = false;
      for (let m = 0; m < (igual ? 1 : 12); m++) { let y = H - 22; for (let k = 0; k < 3; k++) { const h = barras[o + m * 3 + k]; if (h < 0.4) continue; p.fillStyle = col[k]; p.beginPath(); if (igual) p.roundRect(x0, y - h, w, Math.max(1, h - 1), Math.min(3, bw / 4)); else p.rect(x0 + (m * w) / 12, y - h, Math.max(0.8, w / 12 - (w > 30 ? 0.7 : 0.25)), h); p.fill(); y -= h; } }
      const cx = M + (i + 0.5) * bw; if (cx - ult > 46 && cx > 22 && cx < W - 20) { p.fillStyle = st.getPropertyValue("--te"); p.fillText(a, cx, H - 7); ult = cx; }
    });
  }
  function ubica(d) { const i = anios.findIndex(([a]) => a === d.slice(0, 4)); if (i < 0) return; const M = 14, bw = (hist.clientWidth - 2 * M) / anios.length; raya.style.left = M + (i + ((+d.slice(5, 7) - 1) + (+d.slice(8) - 1) / 31) / 12) * bw + "px"; hist.setAttribute("aria-valuenow", String(i)); hist.setAttribute("aria-valuetext", rotulo(d.slice(0, 7))); }
  function deHistoria(e) { const r = hist.getBoundingClientRect(), M = 14, q = Math.max(0, Math.min(anios.length - 0.001, ((e.clientX - r.left - M) / (r.width - 2 * M)) * anios.length)), i = Math.floor(q), m = Math.floor((q - i) * 12); paraViaje(); irA(`${anios[i][0]}-${String(m + 1).padStart(2, "0")}-01`); }
  hist.addEventListener("pointerdown", (e) => { hist.setPointerCapture(e.pointerId); deHistoria(e); }); hist.addEventListener("pointermove", (e) => { if (e.buttons) deHistoria(e); });
  hist.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); const c = centro(), i = anios.findIndex(([a]) => a === c.d.slice(0, 4)) + d; if (anios[i]) irA(anios[i][0] + "-01-01"); });

  // ── Moverse ──
  const dedos = new Map(); let toque = null;
  pista.addEventListener("pointerdown", (e) => { if (e.button) return; mov = null; v = 0; buscada = ""; if (!e.target.closest(".cora")) paraViaje(); dedos.set(e.pointerId, e.clientX); toque = dedos.size === 1 ? { x: e.clientX, y: e.clientY, l: [[e.clientX, e.timeStamp]], movio: false } : { movio: true, l: [], pinza: Math.abs([...dedos.values()][0] - [...dedos.values()][1]) }; despierta(); });
  addEventListener("pointermove", (e) => {
    if (!dedos.has(e.pointerId)) return; const a = dedos.get(e.pointerId); dedos.set(e.pointerId, e.clientX);
    if (dedos.size === 1 && toque) { if (!toque.movio && Math.abs(e.clientX - toque.x) > 6) { toque.movio = true; paraViaje(); pista.setPointerCapture(e.pointerId); pista.classList.add("mueve"); } if (toque.movio) { x -= e.clientX - a; toque.l.push([e.clientX, e.timeStamp]); if (toque.l.length > 6) toque.l.shift(); despierta(); } }
    else if (dedos.size === 2 && toque?.pinza) { const [p, q] = [...dedos.values()], r = Math.abs(p - q) / Math.max(30, toque.pinza); if (r > 1.45 || r < 0.69) { toque.pinza = 0; renglones(r > 1 ? 1 : -1); } }
  });
  const suelta = (e) => { if (!dedos.delete(e.pointerId)) return; pista.classList.remove("mueve"); if (!dedos.size && toque?.movio && toque.l.length > 1 && e.type === "pointerup" && !QUIETO) { const a = toque.l[0], b = toque.l[toque.l.length - 1], dt = b[1] - a[1]; if (e.timeStamp - b[1] < 60 && dt > 8) v = (b[0] - a[0]) / dt; } despierta(); };
  addEventListener("pointerup", suelta); addEventListener("pointercancel", suelta);
  pista.addEventListener("click", (e) => { if (toque?.movio) { e.preventDefault(); e.stopPropagation(); } }, true); pista.addEventListener("dragstart", (e) => e.preventDefault());
  let rueda = 0, freno = 0;
  pista.addEventListener("wheel", (e) => {
    e.preventDefault(); mov = null; v = 0; buscada = ""; paraViaje(); const q = e.deltaMode === 1 ? 18 : 1, d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (e.ctrlKey || e.metaKey) { rueda += e.deltaY; if (Math.abs(rueda) > 40 && e.timeStamp - freno > 700) { freno = e.timeStamp; renglones(rueda < 0 ? 1 : -1); rueda = 0; } } else { x += d * q * 1.4; despierta(); }
  }, { passive: false });
  for (const g of ["gesturestart", "gesturechange"]) document.addEventListener(g, (e) => e.preventDefault());
  addEventListener("keydown", (e) => {
    if (e.target === hist || e.metaKey || e.ctrlKey) return; const d = { ArrowRight: 1, ArrowLeft: -1, PageDown: 3, PageUp: -3 }[e.key];
    if (d) { e.preventDefault(); paraViaje(); mov = { de: x, a: x + d * paso * 2, t: performance.now(), ms: QUIETO ? 1 : 260 }; despierta(); } else if (e.key === "Home") irA(dias[0][0]); else if (e.key === "End") fin(); else if (e.key === "+" || e.key === "=") renglones(1); else if (e.key === "-") renglones(-1);
  });
  // Con el teclado también se llega a cada ficha: se trae a la vista la que tiene el foco
  mundo.addEventListener("focusin", (e) => { const f = e.target.closest(".f"); if (!f || !e.target.matches(":focus-visible")) return; pista.scrollLeft = 0; const r = f.getBoundingClientRect(); if (r.left < 40 || r.right > vw - 40) { x += r.left - vw / 2 + cw / 2; limita(); despierta(); } });

  // ── Los botones ──
  const marca = () => { document.querySelectorAll("[data-nivel]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.nivel === nivel))); document.querySelectorAll("[data-tipo]").forEach((b) => b.setAttribute("aria-pressed", String(ver[b.dataset.tipo]))); document.querySelectorAll("[data-cara]").forEach((b) => b.setAttribute("aria-pressed", String(cara[b.dataset.cara]))); $("caritas").classList.toggle("quietas", !ver.n); };
  const prendidas = (o) => Object.keys(o).filter((k) => o[k]).join("");
  function cambia(n, d) { if (n === nivel && !d) return; const c = d ? { d } : fija(); nivel = n; M_.recuerda("linea", { nivel }); marca(); limpia(); mide(); arma(); historia(); vuelve(c); mundo.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: QUIETO ? 1 : 260 }); despierta(); }
  // Cada ficha viaja de donde estaba a su nuevo lugar; las que llegan, aparecen
  function mueve(hacer) {
    const antes_ = new Map(), c = fija(); if (!QUIETO) for (const e of mundo.querySelectorAll(".f[data-u]")) { const r = e.getBoundingClientRect(); if (r.right > -200 && r.left < vw + 200) antes_.set(e.dataset.u, r); }
    hacer(); limpia(); mide(); arma(); historia(); vuelve(c); mundo.style.transform = `translate3d(${-x}px,0,0)`; pon(); if (QUIETO) return despierta();
    for (const e of mundo.querySelectorAll(".f[data-u]")) { const r = e.getBoundingClientRect(); if (r.right < 0 || r.left > vw) continue; const a = antes_.get(e.dataset.u); e.animate(a ? [{ transformOrigin: "0 0", transform: `translate(${a.left - r.left}px,${a.top - r.top}px) scale(${a.width / r.width},${a.height / r.height})` }, { transformOrigin: "0 0", transform: "none" }] : [{ opacity: 0, transform: "scale(.88)" }, { opacity: 1, transform: "none" }], { duration: a ? 460 : 380, easing: "cubic-bezier(.22,.9,.28,1)" }); }
    despierta();
  }
  // Acercar deja un renglón de fotos por lado; alejar pone dos y luego tres
  function renglones(d) { const n = Math.max(1, Math.min(caben, F - d)); if (n === F) return; paraViaje(); mueve(() => { filas = n; tirar(); }); M_.recuerda("linea", { filas }); $("dice").textContent = n === 1 ? "Una foto arriba y una abajo" : `${n} fotos arriba y ${n} abajo`; }
  document.querySelectorAll("[data-zoom]").forEach((b) => { b.onclick = () => renglones(+b.dataset.zoom); });
  document.querySelectorAll("[data-nivel]").forEach((b) => { b.onclick = () => cambia(b.dataset.nivel); });
  document.querySelectorAll("[data-tipo]").forEach((b) => { b.onclick = () => { const k = b.dataset.tipo, s = { ...ver, [k]: !ver[k] }; if (!s.n && !s.p && !s.u) return; mueve(() => { ver = s; tirar(); marca(); }); M_.recuerda("linea", { tipos: prendidas(ver) }); }; });
  document.querySelectorAll("[data-cara]").forEach((b) => { b.onclick = () => { const k = b.dataset.cara, s = { ...cara, [k]: !ver.n || !cara[k] }; if (!s.b && !s.n && !s.m) return; mueve(() => { cara = s; ver = { ...ver, n: true }; tirar(); marca(); }); M_.recuerda("linea", { caras: prendidas(cara), tipos: prendidas(ver) }); }; });
  const fin = () => { irA(tramos[tramos.length - 1].de); x = total; mov = null; buscada = "fin"; limita(); despierta(); };
  $("hoy").onclick = () => { paraViaje(); fin(); };
  // Viajar: primer toque, despacio; segundo, más rápido; tercero, pausa
  const VIAJES = [["Viajar por el tiempo", "M8 5l11 7-11 7z", 0], ["Viajando. Toca para ir más rápido", "M8 5l11 7-11 7z", 0.14], ["Viajando rápido. Toca para pausar", "M4 6l8 6-8 6zM12 6l8 6-8 6z", 0.42]];
  function ponViaje(n) { viaja = n; const b = $("viaja"), [t, d, m] = VIAJES[n]; marcha = m; b.classList.toggle("on", n > 0); b.title = t; b.setAttribute("aria-label", t); b.querySelector("path").setAttribute("d", d); b.querySelector("b").textContent = n ? n + "×" : ""; }
  function paraViaje() { if (viaja) ponViaje(0); }
  $("viaja").onclick = () => { mov = null; v = 0; if (!viaja && x > total - vw * 1.4) irA(tramos[Math.max(0, tramos.length - (nivel === "d" ? 14 : 12))].de); ponViaje((viaja + 1) % 3); despierta(); };
  addEventListener("resize", () => { const c = fija(); mide(); limpia(); arma(); historia(); vuelve(c); });

  fetch("/api/linea/mapa").then((r) => { if (!r.ok) throw 0; return r.json(); }).then((m) => {
    dias = m.dias; topes = m.topes; porTono = m.porTono; const h = location.hash.match(/^#(\d{4}-\d{2}-\d{2})(?:,([ad]))?$/); let de = ""; try { de = sessionStorage.getItem("linea_donde") || ""; } catch {}
    if (h) nivel = h[2] || "m"; marca(); mide(); arma(); historia(); if (h) irA(h[1]); else if (de) irA(de); else fin();
  }).catch(() => { donde.textContent = "No se pudo abrir. Revisa tu conexión y vuelve a cargar."; });
  C.enciende(mundo);
  // Sus gustos llegaron de otro equipo: se ponen sin recargar
  M_.cuenta({ gustos: () => { const p = M_.vista("linea"); if (!dias.length) return; mueve(() => { if (LARGO[p.nivel]) nivel = p.nivel; if ([1, 2, 3].includes(p.filas)) filas = p.filas; if (/^[npu]{1,3}$/.test(p.tipos || "")) ver = si("npu", p.tipos); cara = si("bnm", M_.caras()); tirar(); marca(); }); } });
  window.__linea = { get x() { return x; }, get total() { return total; }, get tramos() { return tramos; }, irA, cambia, get estado() { return { nivel, filas, F, ver, cara, viaja }; }, lista };
})();
