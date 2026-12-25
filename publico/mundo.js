/* RLR · Ricardo López Reyero · Noticias CapitalTorreon · lo que comparten el lienzo, la línea del tiempo y su lista:
   recordar cómo lo dejó cada quien (en su equipo y, si entró, en su cuenta), la marca que se desliza en los menús y las caritas */
(() => {
  "use strict";
  const LLAVE = "noticias_vistas", QUIETO = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const lee = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };

  // ── Cómo lo dejó ──
  const vista = (v) => ({ ...((lee(LLAVE, null) || {})[v] || {}) });
  function recuerda(v, que) {
    const t = lee(LLAVE, null) || {}, n = JSON.stringify({ ...t, [v]: { ...t[v], ...que } });
    try { if (n !== localStorage.getItem(LLAVE)) localStorage.setItem(LLAVE, n); } catch {}
  }
  // Las caritas prendidas: las que dejó aquí; si no las ha movido, las que tiene en sus noticias; si es nuevo, las tres
  const CARAS = { buena: "b", neutra: "n", mala: "m" };
  function caras() {
    const v = vista("linea").caras; if (/^[bnm]{1,3}$/.test(v || "")) return v;
    const a = lee("noticias_ajustes", null); if (!a) return "bnm";
    const l = String(a.tono ?? "buena").split(",").map((x) => CARAS[x] || "").join(""); return l || "bnm";
  }

  // ── La marca que se desliza hasta lo que se toca ──
  function pildora(g) {
    const i = document.createElement("i"); i.className = "pildora"; i.setAttribute("aria-hidden", "true"); g.prepend(i); g.classList.add("desliza");
    const pon = (seco) => {
      const e = g.querySelector(".on,[aria-pressed=true]"); i.hidden = !e; if (!e) return;
      if (seco) i.style.transition = "none"; i.style.width = e.offsetWidth + "px"; i.style.height = e.offsetHeight + "px"; i.style.transform = `translate(${e.offsetLeft}px,${e.offsetTop}px)`; if (seco) { i.offsetWidth; i.style.transition = ""; }
    };
    pon(true); new MutationObserver(() => pon()).observe(g, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
    if (window.ResizeObserver) new ResizeObserver(() => pon(true)).observe(g); document.fonts?.ready.then(() => pon(true)); return pon;
  }
  document.querySelectorAll("[data-desliza]").forEach((g) => {
    const pon = pildora(g), ligas = [...g.querySelectorAll("a")]; if (!ligas.length) return;
    // Entre páginas: primero se desliza y luego cambia. La otra página se va pidiendo desde que se acerca el dedo
    const marca = (a) => { ligas.forEach((x) => x.classList.toggle("on", x === a)); pon(); };
    for (const a of ligas) {
      a.addEventListener("pointerenter", () => { if (a.dataset.ya || a.classList.contains("on")) return; a.dataset.ya = 1; const l = document.createElement("link"); l.rel = "prefetch"; l.href = a.href; document.head.append(l); });
      a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || a.classList.contains("on")) return; e.preventDefault(); marca(a); setTimeout(() => { location.href = a.href; }, QUIETO ? 0 : 260); });
    }
    addEventListener("pageshow", (e) => { if (e.persisted) marca(ligas.find((a) => a.hasAttribute("aria-current"))); });
  });

  // ── La cuenta: si sus gustos llegan de otro equipo se aplican aquí; si acaba de entrar, lo de este equipo se junta con lo suyo ──
  function cuenta({ gustos, entro } = {}) {
    const va = () => {
      const L = window.LoginCT; if (!L) return; const tema = (lee("noticias_ajustes", null) || {}).tema || "";
      L.alPrefs?.(() => { if (((lee("noticias_ajustes", null) || {}).tema || "") !== tema) return location.reload(); gustos?.(); });
      L.al?.(async () => { const p = L.pase?.(); if (!p) return; const e = lee("noticias_equipo", ""); if (e) await fetch("/api/adoptar", { method: "POST", headers: { "content-type": "application/json", "x-equipo": e, authorization: "Bearer " + p }, body: JSON.stringify({ equipo: e }) }).catch(() => {}); if (mapa.size || oyen.length) corazones.trae(); entro?.(); });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", va); else va();
  }
  // ── Los corazones: noticias, papers y unicornios que guardó. Son los mismos de la app y de su cuenta ──
  // La llave es la noticia (18 letras), «p:» + paper o «u:» + unicornio
  const equipo = () => { let e = lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36); try { localStorage.setItem("noticias_equipo", JSON.stringify(e)); } catch {} } return e; };
  const pase = () => { try { const p = localStorage.getItem("ct_sesion") || "", c = p && JSON.parse(atob(p.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return c && c.exp > Date.now() / 1000 ? p : ""; } catch { return ""; } };
  const cab = () => { const h = { "x-equipo": equipo() }, p = pase(); if (p) h.authorization = "Bearer " + p; return h; };
  const CORA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>', mapa = new Map(), oyen = [], tocados = new Set();
  const GUARDA = "noticias_corazones", avisan = (k) => oyen.forEach((f) => f(k));
  const corazones = {
    mapa, listos: false, al: (f) => oyen.push(f),
    // Lo que tenía la última vez se pinta de una vez; luego llega lo de su cuenta
    async trae() {
      const l = lee(GUARDA, null); if (Array.isArray(l) && !mapa.size) { l.forEach((k, i) => mapa.set(k, l.length - i)); avisan(); }
      const r = await fetch("/api/corazones", { headers: cab() }).then((r) => (r.ok ? r.json() : null)).catch(() => null); if (!Array.isArray(r?.l)) return;
      const suyos = new Map([...tocados].map((k) => [k, mapa.get(k)])); mapa.clear(); r.l.forEach((k, i) => mapa.set(k, r.l.length - i)); for (const [k, t] of suyos) if (t) mapa.set(k, t); else mapa.delete(k);
      corazones.listos = true; corazones.apunta(); avisan();
    },
    apunta() { try { localStorage.setItem(GUARDA, JSON.stringify([...mapa].sort((a, b) => b[1] - a[1]).slice(0, 1500).map(([k]) => k))); } catch {} },
    // Pone o quita: se ve al momento y, si no se pudo guardar, regresa a como estaba
    async cambia(k, callado) {
      const on = !mapa.has(k), era = mapa.get(k), tipo = k[1] === ":" ? k[0] : "n"; tocados.add(k); if (on) mapa.set(k, Date.now()); else mapa.delete(k); avisan(k);
      const [ruta, x] = tipo === "n" ? ["voto", { id: k, voto: on ? 1 : 0 }] : [(tipo === "p" ? "papers" : "unicornios") + "/senal", { id: k.slice(2), tipo: "favorita", on }];
      const ok = await fetch("/api/" + ruta, { method: "POST", headers: { ...cab(), "content-type": "application/json" }, body: JSON.stringify(x), keepalive: true }).then((r) => r.ok).catch(() => false);
      if (!ok) { if (on) mapa.delete(k); else mapa.set(k, era); avisan(k); } corazones.apunta(); if (!ok || !callado) aviso(ok ? (on ? "En tus favoritas" : "Ya no está en tus favoritas") : "No se guardó. Intenta otra vez."); return ok ? on : null;
    },
    // Un botón de corazón para una ficha
    boton(clase, k) { const b = document.createElement("button"); b.type = "button"; b.className = clase; b.dataset.cora = k; b.innerHTML = CORA; corazones.pinta(b); return b; },
    pinta(b) { const on = mapa.has(b.dataset.cora), t = on ? "Quitar de favoritas" : "Guardar en favoritas"; b.setAttribute("aria-pressed", String(on)); b.title = t; b.setAttribute("aria-label", t); },
    // Todos los botones de una parte de la página: se pintan solos y responden al toque
    enciende(caja) {
      oyen.push((k) => caja.querySelectorAll(k ? `[data-cora="${CSS.escape(k)}"]` : "[data-cora]").forEach(corazones.pinta));
      caja.addEventListener("click", (e) => { const b = e.target.closest("[data-cora]"); if (!b) return; e.preventDefault(); e.stopPropagation(); if (!QUIETO) b.firstElementChild.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.45)" }, { transform: "scale(1)" }], { duration: 340, easing: "ease-out" }); corazones.cambia(b.dataset.cora, true); }); corazones.trae();
    },
  };
  let caja = null, reloj = 0;
  function aviso(t) { if (!caja) { caja = document.createElement("div"); caja.className = "aviso vidrio"; caja.setAttribute("role", "status"); document.body.append(caja); } caja.textContent = t; caja.hidden = false; clearTimeout(reloj); reloj = setTimeout(() => { caja.hidden = true; }, 2200); }
  window.Mundo = { vista, recuerda, caras, cuenta, QUIETO, cab, corazones, aviso };
})();
