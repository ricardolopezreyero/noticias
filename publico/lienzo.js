/* RLR · Ricardo López Reyero · Noticias CapitalTorreon · El lienzo
   Miles de fichas del mismo tamaño en una cuadrícula de 50 de ancho. La tarjeta gráfica dibuja las fotos (cada 500 fichas son una sola
   imagen y un solo dibujo), así que acercarse, alejarse y moverse va parejo aunque haya veinte mil. De cerca, encima se escriben los
   titulares y se piden las fotos grandes solo de las que se están viendo. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), gl_ = $("gl"), txt = $("txt"), pluma = txt.getContext("2d");
  const COLS = 50, W = 150, H = 100, HUECO = 10, PX = W + HUECO, PY = H + HUECO, TROZO = 500, INICIO = 5000;
  const CEL = Math.min(innerWidth, innerHeight) < 600 ? [48, 32] : [96, 64], LADO = 16, FILAS = 32, TEX = [CEL[0] * LADO, CEL[1] * FILAS];
  const QUIETO = matchMedia("(prefers-reduced-motion:reduce)").matches, claro = document.documentElement.dataset.tema === "claro";
  const TEMAS = { tecnologia: "Tecnología", ia: "Inteligencia artificial", ciencia: "Ciencia", espacio: "Espacio", negocios: "Negocios", bitcoin: "Bitcoin", mexico: "México", mundo: "Mundo", salud: "Salud", energia: "Energía", educacion: "Educación", deportes: "Deportes", cultura: "Cultura", autos: "Autos", juegos: "Videojuegos", otros: "Otros" };
  const TIPO = { n: ["Noticia", "#f7931a"], p: ["Paper", "#4c8dff"], u: ["Unicornio", "#b072ff"] };

  // ── Quién es: su cuenta si ya entró; si no, este equipo ──
  const lee = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const equipo = () => { let e = lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36); try { localStorage.setItem("noticias_equipo", JSON.stringify(e)); } catch {} } return e; };
  const pase = () => { try { const p = localStorage.getItem("ct_sesion") || "", c = p && JSON.parse(atob(p.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return c && c.exp > Date.now() / 1000 ? p : ""; } catch { return ""; } };
  const cab = () => { const h = { "x-equipo": equipo() }, p = pase(); if (p) h.authorization = "Bearer " + p; return h; };
  const cifra = (n) => n.toLocaleString("es-MX"), plano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // ── La gráfica ──
  const gl = gl_.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) { nada("Tu navegador no puede dibujar el lienzo", "Prueba en otro navegador o en otro equipo."); return; }
  const VS = `#version 300 es
  layout(location=0) in vec2 esq; layout(location=1) in vec2 de; layout(location=2) in vec2 a; layout(location=3) in vec4 inf; layout(location=4) in vec2 vida;
  uniform vec2 cam, vista; uniform float z, t, ahora; out vec2 q; out vec2 uv; flat out float tipo; flat out float luz; flat out float sel;
  void main(){
    float r = fract(sin(inf.x * 12.9898 + inf.y * 78.233) * 43758.5453);
    float m = clamp(t * 1.45 - r * .45, 0., 1.); m = m * m * (3. - 2. * m);
    float n = clamp((ahora - vida.x) / 420., 0., 1.); n = 1. - pow(1. - n, 3.);
    vec2 p = mix(de, a, m), c = p + vec2(${W}., ${H}.) * .5, e = (esq - .5) * vec2(${W}., ${H}.) * mix(.55, 1., n);
    vec2 s = (c + e - cam) * z / vista * 2.; gl_Position = vec4(s.x, -s.y, 0., 1.);
    q = (esq - .5) * vec2(${W}., ${H}.) * z; vec2 o = vec2(1.) / vec2(${TEX[0]}., ${TEX[1]}.);
    vec2 u0 = inf.xy * vec2(${1 / LADO}, ${1 / FILAS}) + o, u1 = (inf.xy + 1.) * vec2(${1 / LADO}, ${1 / FILAS}) - o; uv = mix(u0, u1, esq);
    tipo = inf.z; luz = n * vida.y; sel = inf.w;
  }`;
  const FS = `#version 300 es
  precision highp float; in vec2 q; in vec2 uv; flat in float tipo; flat in float luz; flat in float sel; uniform sampler2D foto; uniform float z; uniform vec3 fondo; out vec4 col;
  void main(){
    vec2 m = vec2(${W}., ${H}.) * z * .5; float r = min(9. * z, 26.); vec2 d = abs(q) - m + r; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
    float a = clamp(.5 - s, 0., 1.); if (a <= 0.) discard;
    vec3 c = texture(foto, uv).rgb;
    float b = clamp(m.x * .035, 1., 5.);
    if (tipo > .5) { vec3 k = tipo < 1.5 ? vec3(.30, .55, 1.) : vec3(.69, .45, 1.); c = mix(c, k, clamp(s + b + .5, 0., 1.)); }
    if (sel > .5) c = mix(c, vec3(1., .58, .10), clamp(s + b * 1.4 + .5, 0., 1.));
    col = vec4(mix(fondo, c, a * luz), 1.);
  }`;
  const arma = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const prog = gl.createProgram(); gl.attachShader(prog, arma(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, arma(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  const U = Object.fromEntries(["cam", "vista", "z", "t", "ahora", "fondo"].map((k) => [k, gl.getUniformLocation(prog, k)]));
  const FONDO = claro ? [236, 238, 242] : [11, 12, 16]; gl.uniform3f(U.fondo, ...FONDO.map((x) => x / 255)); gl.clearColor(...FONDO.map((x) => x / 255), 1);
  const esquinas = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, esquinas); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl_.addEventListener("webglcontextlost", (e) => { e.preventDefault(); setTimeout(() => location.reload(), 400); });

  // Un bloque = 500 fichas = una textura, un búfer y un solo dibujo. Por ficha: [de x,y | a x,y | celda x,y, tipo, elegida | nació, luz]
  const POR = 10, bloques = []; let fichas = [];
  function bloqueNuevo(n) {
    const lona = document.createElement("canvas"); lona.width = TEX[0]; lona.height = TEX[1];
    const b = { n, desde: fichas.length, datos: new Float32Array(TROZO * POR), va: gl.createVertexArray(), buf: gl.createBuffer(), tex: gl.createTexture(), lona, p: lona.getContext("2d", { alpha: false }) };
    gl.bindVertexArray(b.va); gl.bindBuffer(gl.ARRAY_BUFFER, esquinas); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, b.datos.byteLength, gl.DYNAMIC_DRAW);
    [[1, 2, 0], [2, 2, 2], [3, 4, 4], [4, 2, 8]].forEach(([l, c, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, POR * 4, o * 4); gl.vertexAttribDivisor(l, 1); });
    gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, ...TEX);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    bloques.push(b); return b;
  }
  const subeTex = (b) => { gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, b.lona); gl.generateMipmap(gl.TEXTURE_2D); };
  const subeDatos = (b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.datos); };

  // ── La cámara: el punto del mundo que está en el centro y cuántos pixeles mide cada unidad ──
  const cam = { x: (COLS * PX - HUECO) / 2, y: 0, z: 0.1 }; let vw = 0, vh = 0, dpr = 1, mov = null, v = { x: 0, y: 0 }, filas = 0, sucio = true, pinta = 0;
  const anchoM = COLS * PX - HUECO, altoM = () => Math.max(1, filas) * PY - HUECO, zMin = () => Math.min(vw / (anchoM * 1.06), (vh - 150) / (altoM() * 1.04)), zMax = () => Math.min(vw * 0.94, 760) / W;
  const ancha = () => (vw * (vw > 820 ? 0.94 : 0.97)) / anchoM;   // a lo ancho: se ven las 50 columnas
  const arriba = () => (vh / 2 - (vw > 820 ? 82 : 74)) / cam.z, abajo = () => (vh / 2 - (vw > 820 ? 90 : 124)) / cam.z;
  function limita() {
    cam.z = Math.max(zMin(), Math.min(zMax(), cam.z)); const mx = vw / 2 / cam.z;
    cam.x = anchoM * cam.z < vw ? anchoM / 2 : Math.max(mx - 30 / cam.z, Math.min(anchoM - mx + 30 / cam.z, cam.x));
    const a = arriba(), b = altoM() - abajo() + (hayMas() ? 70 / cam.z : 0); cam.y = b < a ? (a + b) / 2 : Math.max(a, Math.min(b, cam.y));
  }
  function mide() { dpr = Math.min(devicePixelRatio || 1, vw * vh > 3e6 ? 2 : 2.5); vw = innerWidth; vh = innerHeight; for (const c of [gl_, txt]) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); } limita(); despierta(); }
  const aMundo = (px, py) => [cam.x + (px - vw / 2) / cam.z, cam.y + (py - vh / 2) / cam.z], aPantalla = (x, y) => [(x - cam.x) * cam.z + vw / 2, (y - cam.y) * cam.z + vh / 2];
  function zoomEn(px, py, f) { const [x, y] = aMundo(px, py), z = Math.max(zMin(), Math.min(zMax(), cam.z * f)); cam.x = x - (px - vw / 2) / z; cam.y = y - (py - vh / 2) / z; cam.z = z; limita(); despierta(); }
  function vuela(x, y, z, ms = 620) { z = Math.max(zMin(), Math.min(zMax(), z)); v = { x: 0, y: 0 }; if (QUIETO) { cam.x = x; cam.y = y; cam.z = z; limita(); return despierta(); } mov = { x0: cam.x, y0: cam.y, z0: cam.z, x, y, z, t: performance.now(), ms }; despierta(); }
  const despierta = () => { sucio = true; if (!pinta) pinta = requestAnimationFrame(cuadro); };

  // ── Cómo se acomodan ──
  let orden = "ti", lugares = [], bandas = [], cambio = { t: 1, desde: 0, ms: 1 };
  const matiz = (c) => { const r = (c >> 16) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2, s = d / (1 - Math.abs(2 * l - 1) || 1); let h = d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0; return [h, s, l]; };
  const DIA = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "America/Mexico_City" }), ANIO = new Intl.DateTimeFormat("en-CA", { year: "numeric", timeZone: "America/Mexico_City" });
  function acomodo() {
    const n = fichas.length, pos = new Int32Array(n); bandas = [];
    if (orden === "ti") { for (let i = 0; i < n; i++) pos[i] = i; }
    else if (orden === "color") {
      // De los colores vivos en arcoíris a los grises, cada franja de claro a oscuro
      const k = fichas.map((f) => { const [h, s, l] = f.m || (f.m = matiz(f.c)); return s < 0.13 || l < 0.07 || l > 0.94 ? 1e6 - l * 1e4 : Math.floor(((h + 15) % 360) / 12) * 1e4 + (1 - l) * 9e3; });
      Array.from(k.keys()).sort((a, b) => k[a] - k[b]).forEach((i, j) => { pos[i] = j; });
    } else {
      const g = new Map(), este = ANIO.format(new Date());
      fichas.forEach((f, i) => { const d = new Date(f.s * 1000), a = ANIO.format(d), k = orden === "tema" ? f.tema : a === este ? DIA.format(d).replace(".", "") : a; let x = g.get(k); if (!x) g.set(k, (x = { k, l: [], s: 0 })); x.l.push(i); x.s = Math.max(x.s, f.s); });
      const gs = [...g.values()].sort((a, b) => (orden === "tema" ? b.l.length - a.l.length : b.s - a.s)); let fila = 0;
      for (const x of gs) { if (orden === "fecha") x.l.sort((a, b) => fichas[b].s - fichas[a].s); x.l.forEach((i, j) => { pos[i] = fila * COLS + j; }); const alto = Math.ceil(x.l.length / COLS); bandas.push({ t: orden === "tema" ? TEMAS[x.k] || "Otros" : x.k, fila, alto, n: x.l.length }); fila += alto; }
    }
    lugares = []; filas = 0; for (let i = 0; i < n; i++) { lugares[pos[i]] = i; filas = Math.max(filas, Math.floor(pos[i] / COLS) + 1); }
    return pos;
  }
  function acomoda(ms) {
    const ya = avance(), pos = acomodo();
    for (const b of bloques) {
      for (let j = 0; j < b.n; j++) {
        const f = fichas[b.desde + j], o = j * POR, x = (pos[b.desde + j] % COLS) * PX, y = Math.floor(pos[b.desde + j] / COLS) * PY;
        if (f.x == null) { b.datos[o] = x; b.datos[o + 1] = y; } else if (cambio.t < 1) { const m = ya; b.datos[o] += (b.datos[o + 2] - b.datos[o]) * m; b.datos[o + 1] += (b.datos[o + 3] - b.datos[o + 1]) * m; } else { b.datos[o] = f.x; b.datos[o + 1] = f.y; }
        b.datos[o + 2] = f.x = x; b.datos[o + 3] = f.y = y;
      }
      subeDatos(b);
    }
    cambio = ms && !QUIETO ? { t: 0, desde: performance.now(), ms } : { t: 1, desde: 0, ms: 1 }; mapita(); despierta();
  }
  const avance = () => (cambio.t >= 1 ? 1 : Math.min(1, (performance.now() - cambio.desde) / cambio.ms));

  // ── Traerlas: de 500 en 500, datos y miniaturas en un solo paquete ──
  let version = 0, total = 0, sigue = 0, hay = true, trayendo = false, meta = INICIO, ronda = 0;
  const hayMas = () => hay && fichas.length > 0, cuenta = $("cuenta"), mas = $("mas");
  function dice() { cuenta.querySelector("b").textContent = cifra(fichas.length); cuenta.style.setProperty("--va", Math.min(1, fichas.length / Math.max(1, Math.min(meta, total || meta)))); cuenta.querySelector("i").hidden = !trayendo; cuenta.firstElementChild.lastChild.textContent = " fichas"; }
  cuenta.firstElementChild.append(" fichas");
  async function trae(nuevo) {
    const r = await fetch(`/api/lienzo?desde=${sigue}${version ? "&v=" + version : ""}${nuevo ? "&nuevo=1" : ""}`, { headers: cab() }); if (!r.ok || !/octet/.test(r.headers.get("content-type") || "")) throw new Error("estado " + r.status);
    const b = await r.arrayBuffer(), largo = new DataView(b).getUint32(0), d = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, largo))); return { d, b, o: 4 + largo };
  }
  async function pon({ d, b, o }, esta) {
    if (!d.f.length) return; const bl = bloqueNuevo(d.f.length), ahora = performance.now(), p = bl.p; p.imageSmoothingQuality = "high";
    const fotos = d.f.map((f, j) => {
      const n = f[6], x = (j % LADO), y = Math.floor(j / LADO), c = f[5], g = p.createLinearGradient(0, y * CEL[1], 0, (y + 1) * CEL[1]), de = c || (claro ? 0xcfd4de : 0x232733);
      g.addColorStop(0, "#" + de.toString(16).padStart(6, "0")); g.addColorStop(1, claro ? "#b9bfcc" : "#14161c"); p.fillStyle = g; p.fillRect(x * CEL[0], y * CEL[1], ...CEL);
      const tipo = f[0][1] === ":" ? f[0][0] : "n", q = j * POR; bl.datos[q + 4] = x; bl.datos[q + 5] = y; bl.datos[q + 6] = tipo === "p" ? 1 : tipo === "u" ? 2 : 0; bl.datos[q + 8] = QUIETO ? -1e4 : ahora + (j % COLS) * 9 + Math.floor(j / COLS) * 34; bl.datos[q + 9] = 1;
      const s = o; o += n; return { k: f[0], t: f[1], f: f[2], tema: f[3], s: f[4], c, tipo, busca: null, x: null, y: null, b: bl, j, foto: n ? [s, n] : null };
    });
    fichas.push(...fotos); subeTex(bl); acomoda(orden === "ti" ? 0 : 700); if (filtro) filtra(filtro);
    // Las fotos se van abriendo de 60 en 60, sin trabar la pantalla
    for (let i = 0; i < fotos.length; i += 60) {
      await Promise.all(fotos.slice(i, i + 60).map(async (f) => { if (!f.foto) return; const im = await createImageBitmap(new Blob([new Uint8Array(b, ...f.foto)], { type: "image/jpeg" })).catch(() => null); if (im) { p.drawImage(im, (f.j % LADO) * CEL[0], Math.floor(f.j / LADO) * CEL[1], ...CEL); im.close(); } }));
      if (esta !== ronda) return; if (i % 180 === 120 || i + 60 >= fotos.length) { subeTex(bl); despierta(); }
    }
    bl.lona.width = 1; bl.p = null; bl.lona = null;   // ya vive en la gráfica: se suelta la memoria
  }
  async function carga(nuevo) {
    if (trayendo) return; trayendo = true; mas.disabled = true; mas.textContent = "Cargando…"; dice(); const esta = ronda;
    try {
      let sig = trae(nuevo);
      while (fichas.length < meta && hay) {
        const x = await sig; if (esta !== ronda) return; if (x.d.viejo) { trayendo = false; return rehaz(); }
        version = x.d.v; total = x.d.total; hay = x.d.hay; sigue = x.d.sigue; const primera = !fichas.length; if (!x.d.f.length) break;
        if (fichas.length + x.d.f.length < meta && hay) { sig = trae(); sig.catch(() => {}); }   // mientras unas se pintan, las que siguen ya vienen
        const pintando = pon(x, esta); if (primera) entrada(); dice(); await pintando;
      }
      if (!fichas.length) nada("Tu lienzo se está preparando", "Vuelve en unos minutos: todavía se están juntando las fotos.");
    } catch (e) { console.warn("lienzo", e); if (!fichas.length) nada("No se pudo abrir tu lienzo", "Revisa tu conexión y vuelve a intentar.", true); else avisa("No llegaron las que siguen. Intenta otra vez."); }
    finally { if (esta === ronda) { trayendo = false; mas.disabled = false; mas.textContent = "Cargar 500 más"; dice(); limita(); despierta(); } }
  }
  function rehaz() { ronda++; trayendo = false; for (const b of bloques) { gl.deleteTexture(b.tex); gl.deleteBuffer(b.buf); gl.deleteVertexArray(b.va); } bloques.length = 0; fichas = []; lugares = []; bandas = []; grandes.clear(); version = 0; sigue = 0; hay = true; meta = INICIO; cierra(); carga(true); }
  function entrada() { cam.z = ancha() * 1.35; cam.x = anchoM / 2; cam.y = 0; limita(); vuela(anchoM / 2, 0, ancha(), 1300); }
  function nada(t, x, otra) { document.querySelector(".nada")?.remove(); const d = document.createElement("div"); d.className = "nada"; d.innerHTML = "<h1></h1><p></p>"; d.querySelector("h1").textContent = t; d.querySelector("p").textContent = x; if (otra) { const b = document.createElement("button"); b.className = "boton principal"; b.textContent = "Intentar otra vez"; b.onclick = () => { d.remove(); carga(); }; d.append(b); } document.body.append(d); }

  // ── De cerca: el titular encima y la foto grande ──
  const grandes = new Map(); let bajando = 0; const TOPE = CEL[0] < 96 ? 60 : 140;
  const ligaFoto = (f) => (f.tipo === "p" ? "/papers/img/" + encodeURIComponent(f.k.slice(2)) : f.tipo === "u" ? "/unicornios/img/" + encodeURIComponent(f.k.slice(2)) + "-0.jpg" : "/foto/" + f.k);
  function grande(f) {
    let g = grandes.get(f.k); if (g) { grandes.delete(f.k); grandes.set(f.k, g); return g; }
    if (bajando >= 8) return null; g = { im: null, t: 0 }; grandes.set(f.k, g); bajando++; const im = new Image(); im.decoding = "async"; im.src = ligaFoto(f);
    im.decode().then(() => { g.im = im; g.t = performance.now(); }, () => { g.mal = 1; }).finally(() => { bajando--; despierta(); });
    if (grandes.size > TOPE) for (const k of grandes.keys()) { if (grandes.size <= TOPE) break; if (k !== f.k) grandes.delete(k); } return g;
  }
  const LETRA = 0.064, medidor = document.createElement("canvas").getContext("2d"); let letras = false;
  function renglones(f) {
    if (f.r && f.rl === letras) return f.r; medidor.font = '600 100px "Space Grotesk",system-ui,sans-serif'; const max = (0.88 / LETRA) * 100, out = []; let l = "";
    for (const p of f.t.split(/\s+/)) { const x = l ? l + " " + p : p; if (medidor.measureText(x).width > max && l) { out.push(l); l = p; if (out.length === 4) break; } else l = x; }
    if (out.length < 4) out.push(l); else { let u = out[3]; while (u && medidor.measureText(u + "…").width > max) u = u.replace(/\s*\S*$/, ""); out[3] = (u || out[3]) + "…"; }
    f.r = out; f.rl = letras; return out;
  }
  document.fonts?.load('600 20px "Space Grotesk"').then(() => { letras = true; despierta(); }).catch(() => {});
  const HACE = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Mexico_City" });
  function cerca(ahora) {
    const cw = W * cam.z, ch = H * cam.z; if (cw < 120 || cambio.t < 1) return false;
    const [x0, y0] = aMundo(0, 0), [x1, y1] = aMundo(vw, vh), a = Math.min(1, (cw - 150) / 30), sube = Math.min(1, (cw - 120) / 25); let viva = false;
    for (let r = Math.max(0, Math.floor(y0 / PY)); r <= Math.min(filas - 1, Math.floor(y1 / PY)); r++) for (let c = Math.max(0, Math.floor(x0 / PX)); c <= Math.min(COLS - 1, Math.floor(x1 / PX)); c++) {
      const f = fichas[lugares[r * COLS + c]]; if (!f || (filtro && !f.va)) continue; const [x, y] = aPantalla(c * PX, r * PY), rr = Math.min(9 * cam.z, 26);
      const g = grande(f); pluma.save(); pluma.beginPath(); pluma.roundRect(x, y, cw, ch, rr); pluma.clip();
      if (g?.im) { const q = QUIETO ? 1 : Math.min(1, (ahora - g.t) / 260); if (q < 1) viva = true; pluma.globalAlpha = q * sube; const e = Math.max(cw / g.im.naturalWidth, ch / g.im.naturalHeight), w = g.im.naturalWidth * e, h = g.im.naturalHeight * e; pluma.drawImage(g.im, x + (cw - w) / 2, y + (ch - h) * 0.35, w, h); pluma.globalAlpha = 1; }
      if (a > 0) {
        const fs = cw * LETRA, ls = renglones(f), alto = fs * (ls.length * 1.16 + 1.75), gr = pluma.createLinearGradient(0, y + ch - alto - fs * 2.2, 0, y + ch);
        gr.addColorStop(0, "rgba(6,7,10,0)"); gr.addColorStop(0.42, "rgba(6,7,10,.72)"); gr.addColorStop(1, "rgba(6,7,10,.93)"); pluma.globalAlpha = a; pluma.fillStyle = gr; pluma.fillRect(x, y, cw, ch);
        pluma.fillStyle = "#fff"; pluma.textBaseline = "alphabetic"; pluma.font = `600 ${fs}px "Space Grotesk",system-ui,sans-serif`; ls.forEach((t, i) => pluma.fillText(t, x + cw * 0.06, y + ch - alto + fs * (0.95 + i * 1.16)));
        const fm = Math.max(9.5, fs * 0.68), m = y + ch - fs * 0.72; let tx = x + cw * 0.06; if (f.tipo !== "n") { pluma.fillStyle = TIPO[f.tipo][1]; pluma.font = `600 ${fm}px Inter,system-ui,sans-serif`; pluma.fillText(TIPO[f.tipo][0], tx, m); tx += pluma.measureText(TIPO[f.tipo][0] + "  ").width; }
        pluma.fillStyle = "rgba(255,255,255,.74)"; pluma.font = `500 ${fm}px Inter,system-ui,sans-serif`; const pie = `${f.f} · ${HACE.format(new Date(f.s * 1000)).replace(/\./g, "")}`; pluma.save(); pluma.beginPath(); pluma.rect(x, y, cw * 0.95, ch); pluma.clip(); pluma.fillText(pie, tx, m); pluma.restore();
      }
      pluma.restore();
      if (f.tipo !== "n" || f === elegida) { const b = Math.max(1, Math.min(5, cw * 0.0175)); pluma.strokeStyle = f === elegida ? "#ff941a" : TIPO[f.tipo][1]; pluma.lineWidth = f === elegida ? b * 1.6 : b; pluma.beginPath(); pluma.roundRect(x + b / 2, y + b / 2, cw - b, ch - b, Math.max(0, rr - b / 2)); pluma.stroke(); }
    }
    return viva || bajando > 0;
  }
  function rotulos() {
    if (!bandas.length || cambio.t < 1) return; const st = getComputedStyle(document.documentElement);
    for (const b of bandas) {
      const [x, y] = aPantalla(0, b.fila * PY), h = b.alto * PY * cam.z; if (y + h < 60 || y > vh - 40 || (h < 15 && b.alto < 3)) continue;
      const fs = Math.max(11, Math.min(17, h * 0.5)), t = `${b.t} · ${cifra(b.n)}`; pluma.font = `600 ${fs}px "Space Grotesk",system-ui,sans-serif`; const w = pluma.measureText(t).width + fs * 1.3, alto = fs * 1.75, px = Math.max(10, x), py = Math.min(Math.max(y + 2, vw > 820 ? 72 : 66), y + h - alto); if (py < y - 2) continue;
      pluma.fillStyle = claro ? "rgba(255,255,255,.92)" : "rgba(11,12,16,.86)"; pluma.beginPath(); pluma.roundRect(px, py, w, alto, alto / 2); pluma.fill(); pluma.fillStyle = st.getPropertyValue("--tx"); pluma.textBaseline = "middle"; pluma.fillText(t, px + fs * 0.65, py + alto / 2 + 0.5);
    }
  }

  // ── Cada cuadro: solo se dibuja cuando algo se movió ──
  let anterior = 0;
  function cuadro(ahora) {
    pinta = 0; const dt = Math.min(48, ahora - anterior || 16); anterior = ahora; let sig = false;
    if (mov) { const k = Math.min(1, (ahora - mov.t) / mov.ms), e = 1 - Math.pow(1 - k, 3.2); cam.z = mov.z0 * Math.pow(mov.z / mov.z0, e); const q = Math.abs(mov.z - mov.z0) < 1e-6 ? e : (1 / cam.z - 1 / mov.z0) / (1 / mov.z - 1 / mov.z0); cam.x = mov.x0 + (mov.x - mov.x0) * q; cam.y = mov.y0 + (mov.y - mov.y0) * q; limita(); if (k < 1) sig = true; else mov = null; }
    else if (!dedos.size && (Math.abs(v.x) > 0.01 || Math.abs(v.y) > 0.01)) { cam.x -= (v.x * dt) / cam.z; cam.y -= (v.y * dt) / cam.z; const f = Math.pow(0.9952, dt); v.x *= f; v.y *= f; limita(); sig = true; }
    if (cambio.t < 1) { cambio.t = avance(); sig = true; }
    const nace = fichas.length ? bloques[bloques.length - 1].datos[8] + 1400 > ahora : false; if (nace) sig = true;
    gl.viewport(0, 0, gl_.width, gl_.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog);
    gl.uniform2f(U.cam, cam.x, cam.y); gl.uniform2f(U.vista, gl_.width, gl_.height); gl.uniform1f(U.z, cam.z * dpr); gl.uniform1f(U.t, cambio.t); gl.uniform1f(U.ahora, ahora);
    for (const b of bloques) { gl.bindVertexArray(b.va); gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); }
    pluma.setTransform(dpr, 0, 0, dpr, 0, 0); pluma.clearRect(0, 0, vw, vh); if (cerca(ahora)) sig = true; rotulos(); marco();
    if (hayMas() && !trayendo || (trayendo && fichas.length >= INICIO)) { const [x, y] = aPantalla(anchoM / 2, altoM()); mas.hidden = false; const w = mas.offsetWidth; mas.style.transform = `translate(${Math.round(Math.max(10, Math.min(vw - w - 10, x - w / 2)))}px,${Math.round(y + 16)}px)`; mas.style.visibility = y < vh ? "visible" : "hidden"; } else mas.hidden = true;
    if (sig || sucio) { sucio = false; if (sig) pinta = requestAnimationFrame(cuadro); }
  }

  // ── El mapa chiquito (computadora) ──
  const chico = $("chico"), mc = chico.querySelector("canvas"), mk = chico.querySelector("span");
  function mapita() { if (!chico.classList.contains("ve") || !chico.offsetParent || !filas) return; mc.height = filas; const p = mc.getContext("2d"), d = p.createImageData(COLS, filas), u = d.data; lugares.forEach((i, s) => { const c = fichas[i].c, o = s * 4, a = filtro && !fichas[i].va ? 0.15 : 1; u[o] = c >> 16; u[o + 1] = (c >> 8) & 255; u[o + 2] = c & 255; u[o + 3] = 255 * a; }); p.putImageData(d, 0, 0); }
  function marco() { const ve = filas > 12 && cam.z > ancha() * 1.25; if (ve !== chico.classList.contains("ve")) { chico.classList.toggle("ve", ve); if (ve) mapita(); } if (!ve || !chico.offsetParent) return; const w = mc.clientWidth, h = mc.clientHeight, [x0, y0] = aMundo(0, 0), [x1, y1] = aMundo(vw, vh), q = (a, m) => Math.max(0, Math.min(1, a / m)), X = q(x0, anchoM) * w, Y = q(y0, altoM()) * h; mk.style.cssText = `left:${X}px;top:${Y}px;width:${Math.max(5, q(x1, anchoM) * w - X)}px;height:${Math.max(5, q(y1, altoM()) * h - Y)}px`; }
  const irMapa = (e) => { const r = mc.getBoundingClientRect(); mov = null; v = { x: 0, y: 0 }; cam.x = ((e.clientX - r.left) / r.width) * anchoM; cam.y = ((e.clientY - r.top) / r.height) * altoM(); limita(); despierta(); };
  chico.addEventListener("pointerdown", (e) => { chico.setPointerCapture(e.pointerId); irMapa(e); }); chico.addEventListener("pointermove", (e) => { if (e.buttons) irMapa(e); });

  // ── Moverse: arrastrar, pellizcar, rueda, trackpad y teclado ──
  const dedos = new Map(); let toque = null, ultimo = 0;
  gl_.addEventListener("pointerdown", (e) => { if (e.button) return; gl_.setPointerCapture(e.pointerId); mov = null; v = { x: 0, y: 0 }; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); toque = dedos.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp, l: [[e.clientX, e.clientY, e.timeStamp]] } : null; gl_.classList.add("mueve"); });
  gl_.addEventListener("pointermove", (e) => {
    const d = dedos.get(e.pointerId); if (!d) { if (e.pointerType === "mouse") gl_.classList.toggle("toca", !!enPunto(e.clientX, e.clientY)); return; }
    const antes = [...dedos.values()].map((p) => ({ ...p })); d.x = e.clientX; d.y = e.clientY; const ya = [...dedos.values()];
    if (ya.length === 1) { cam.x -= (d.x - antes[0].x) / cam.z; cam.y -= (d.y - antes[0].y) / cam.z; if (toque) { toque.l.push([d.x, d.y, e.timeStamp]); if (toque.l.length > 6) toque.l.shift(); if (Math.hypot(d.x - toque.x, d.y - toque.y) > 7) toque.movio = true; } limita(); despierta(); }
    else if (ya.length === 2) { const [a, b] = antes, [c, f] = ya, m0 = [(a.x + b.x) / 2, (a.y + b.y) / 2], m1 = [(c.x + f.x) / 2, (c.y + f.y) / 2], z = Math.hypot(c.x - f.x, c.y - f.y) / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)); cam.x -= (m1[0] - m0[0]) / cam.z; cam.y -= (m1[1] - m0[1]) / cam.z; zoomEn(...m1, z); }
  });
  const suelta = (e) => {
    if (!dedos.delete(e.pointerId)) return; if (!dedos.size) gl_.classList.remove("mueve"); if (dedos.size || !toque || e.type === "pointercancel") return;
    if (toque.movio) { const [a] = toque.l, dt = e.timeStamp - a[2], q = toque.l[toque.l.length - 1]; if (e.timeStamp - q[2] < 60 && dt > 8 && !QUIETO) v = { x: (q[0] - a[0]) / dt, y: (q[1] - a[1]) / dt }; despierta(); return; }
    if (e.timeStamp - toque.t < 500) toca(e.clientX, e.clientY, e.timeStamp);
  };
  gl_.addEventListener("pointerup", suelta); gl_.addEventListener("pointercancel", suelta);
  const enPunto = (px, py, cerca) => { const [x, y] = aMundo(px, py), c = Math.floor(x / PX), r = Math.floor(y / PY); if (c < 0 || c >= COLS || r < 0 || (!cerca && (x - c * PX > W || y - r * PY > H))) return null; return fichas[lugares[r * COLS + c]] || null; };
  // De lejos, tocar acerca; de cerca, abre la ficha
  function toca(px, py, t) {
    const cw = W * cam.z, f = enPunto(px, py, cw < 90), doble = t - ultimo < 320; ultimo = t;
    if (doble && cw >= 110) return cierra(), vuela(...aMundo(px, py), cam.z * 2); if (!f) return cierra();
    if (cw < (vw > 820 ? 110 : 90)) { const z = (vw > 820 ? 250 : Math.min(190, vw * 0.48)) / W; return vuela(f.x + W / 2, f.y + H / 2, z, 760); } abre(f);
  }
  gl_.addEventListener("wheel", (e) => {
    e.preventDefault(); mov = null; v = { x: 0, y: 0 }; const linea = e.deltaMode === 1 ? 18 : 1, dx = e.deltaX * linea, dy = e.deltaY * linea;
    // La rueda de un ratón viene a saltos parejos: acerca y aleja, como en un mapa. Dos dedos en el trackpad mueven; pellizcar acerca
    const rueda = !e.ctrlKey && !dx && (e.deltaMode === 1 || (Math.abs(e.wheelDeltaY || 0) >= 120 && Math.abs(e.wheelDeltaY) % 120 === 0 && Math.abs(dy) >= 60));
    if (e.ctrlKey || e.metaKey || rueda) zoomEn(e.clientX, e.clientY, Math.exp(-dy * (rueda ? 0.0026 : 0.011))); else { cam.x += (e.shiftKey && !dx ? dy : dx) / cam.z; cam.y += (e.shiftKey && !dx ? 0 : dy) / cam.z; limita(); despierta(); }
  }, { passive: false });
  for (const g of ["gesturestart", "gesturechange"]) document.addEventListener(g, (e) => e.preventDefault());   // Safari: que no acerque la página entera
  const centro = () => [vw / 2, vh / 2], todo = () => vuela(anchoM / 2, cam.z < ancha() * 1.05 && cam.z > ancha() * 0.95 ? altoM() / 2 : cam.y, cam.z < ancha() * 1.05 && cam.z > ancha() * 0.95 ? zMin() : ancha());
  gl_.addEventListener("keydown", (e) => {
    const p = 190 / cam.z, m = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p], PageDown: [0, (vh * 0.8) / cam.z], PageUp: [0, (-vh * 0.8) / cam.z] }[e.key];
    if (m) { e.preventDefault(); vuela(cam.x + m[0], cam.y + m[1], cam.z, 260); } else if (e.key === "+" || e.key === "=") vuela(cam.x, cam.y, cam.z * 1.7, 300); else if (e.key === "-") vuela(cam.x, cam.y, cam.z / 1.7, 300); else if (e.key === "0") todo(); else if (e.key === "Enter") toca(...centro(), e.timeStamp);
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!$("ficha").hidden) cierra(); else if (filtro) { $("q").value = ""; filtra(""); } } else if (e.key === "/" && document.activeElement !== $("q")) { e.preventDefault(); $("q").focus(); } });
  $("mas-z").onclick = () => vuela(cam.x, cam.y, cam.z * 1.9, 340); $("menos").onclick = () => vuela(cam.x, cam.y, cam.z / 1.9, 340); $("todo").onclick = todo;
  mas.onclick = () => { meta = fichas.length + TROZO; carga(); };
  $("nuevo").onclick = () => { avisa("Armando tu lienzo con lo último…"); rehaz(); };
  document.querySelectorAll("[data-orden]").forEach((b) => { b.onclick = () => { if (orden === b.dataset.orden) return; orden = b.dataset.orden; document.querySelectorAll("[data-orden]").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false")); cierra(); acomoda(1500); vuela(anchoM / 2, 0, ancha(), 1100); }; });

  // ── Buscar: las demás se apagan ──
  let filtro = "", espera = 0;
  function filtra(q) {
    filtro = plano(q).trim(); const ps = filtro.split(/\s+/).filter(Boolean); let n = 0, primera = null;
    for (const b of bloques) { for (let j = 0; j < b.n; j++) { const f = fichas[b.desde + j]; if (filtro && !f.busca) f.busca = plano(`${f.t} ${f.f} ${TEMAS[f.tema] || ""} ${TIPO[f.tipo][0]}`); f.va = !filtro || ps.every((p) => f.busca.includes(p)); b.datos[j * POR + 9] = f.va ? 1 : 0.1; if (filtro && f.va) { n++; if (!primera || f.y < primera.y || (f.y === primera.y && f.x < primera.x)) primera = f; } } subeDatos(b); }
    $("hallo").textContent = filtro ? cifra(n) : ""; $("busca").classList.toggle("llena", !!filtro); mapita(); despierta(); return primera;
  }
  $("q").addEventListener("input", (e) => { clearTimeout(espera); espera = setTimeout(() => filtra(e.target.value), 160); });
  $("q").addEventListener("keydown", (e) => { if (e.key === "Enter") { const f = filtra(e.target.value); e.target.blur(); if (f && filtro) vuela(f.x + W / 2, f.y + H / 2, (vw > 820 ? 250 : 180) / W, 900); } });

  // ── La ficha que se toca ──
  let elegida = null; const caja = $("ficha");
  function marca(f, on) { if (!f) return; f.b.datos[f.j * POR + 7] = on ? 1 : 0; subeDatos(f.b); }
  function cierra() { if (!elegida) return; marca(elegida, 0); elegida = null; caja.hidden = true; caja.textContent = ""; despierta(); }
  async function abre(f) {
    marca(elegida, 0); elegida = f; marca(f, 1); despierta();
    caja.style.setProperty("--c", `var(--${f.tipo})`); caja.innerHTML = '<button class="cierra redondo" type="button" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><figure><img alt=""></figure><div><small><b></b> <span></span></small><h2></h2><p></p><a class="boton principal" target="_blank" rel="noopener">Leer</a></div>';
    caja.querySelector(".cierra").onclick = cierra; caja.querySelector("b").textContent = TIPO[f.tipo][0]; caja.querySelector("span").textContent = `· ${f.f} · ${HACE.format(new Date(f.s * 1000)).replace(/\./g, "")}`; caja.querySelector("h2").textContent = f.t;
    const im = caja.querySelector("img"), a = caja.querySelector("a"); im.onerror = () => { if (/\?m=1$/.test(im.src)) im.src = ligaFoto(f); else im.parentNode.remove(); }; im.src = ligaFoto(f); a.href = f.tipo === "n" ? "/noticia/" + f.k : f.tipo === "p" ? "/papers/" + f.k.slice(2) : "/unicornios/" + f.k.slice(2); caja.hidden = false;
    // Que la ficha elegida no quede tapada
    const [x, y] = aPantalla(f.x + W / 2, f.y + H / 2), q = vw > 820 ? [(vw - 380) / 2, vh / 2] : [vw / 2, vh * 0.17]; if (vw > 820 ? x > vw - 400 - (W * cam.z) / 2 : y > vh * 0.3) vuela(cam.x + (x - q[0]) / cam.z, cam.y + (y - q[1]) / cam.z, cam.z, 420);
    const d = await fetch("/api/lienzo/ficha?k=" + encodeURIComponent(f.k)).then((r) => r.json()).catch(() => null); if (elegida !== f || !d || d.error) return;
    caja.querySelector("p").textContent = d.r || ""; if (d.u) a.href = d.u; if (d.i && f.tipo !== "p") im.src = d.i; if (f.tipo === "u") caja.querySelector("h2").textContent = f.t;
  }
  let caja2 = null, reloj = 0; function avisa(x) { if (!caja2) { caja2 = document.createElement("div"); caja2.className = "aviso vidrio"; caja2.setAttribute("role", "status"); document.body.append(caja2); } caja2.textContent = x; caja2.hidden = false; clearTimeout(reloj); reloj = setTimeout(() => { caja2.hidden = true; }, 2600); }

  addEventListener("resize", () => { const a = cam.z <= ancha() * 1.02 || (mov && Math.abs(mov.z / ancha() - 1) < 0.02); mide(); mov = null; if (a) { cam.z = ancha(); limita(); despierta(); } });
  if (claro) document.querySelector(".marca img").src = "/marca-claro.svg";
  mide(); carga(/[?&]nuevo/.test(location.search));
  window.__lienzo = { cam, get n() { return fichas.length; }, get orden() { return orden; }, fichas: () => fichas };
})();
