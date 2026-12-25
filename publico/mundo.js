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
      L.al?.(async () => { const p = L.pase?.(); if (!p) return; const e = lee("noticias_equipo", ""); if (e) await fetch("/api/adoptar", { method: "POST", headers: { "content-type": "application/json", "x-equipo": e, authorization: "Bearer " + p }, body: JSON.stringify({ equipo: e }) }).catch(() => {}); entro?.(); });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", va); else va();
  }
  window.Mundo = { vista, recuerda, caras, cuenta, QUIETO };
})();
