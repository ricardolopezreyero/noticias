/* RLR · Ricardo López Reyero · Noticias CapitalTorreon · la lista de la línea del tiempo: los mismos filtros que la línea (y se recuerdan igual),
   la más importante de cada mes en grande según lo que esté prendido, y el año que sigue llega solo al acabar */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), caja = $("lt"), cuerpo = $("lt-cuerpo"), anios = $("lt-anios"); if (!caja || !window.Mundo) return;
  let ver, cara; const lee = () => { const t = Mundo.vista("linea").tipos; ver = new Set(/^[npu]{1,3}$/.test(t || "") ? t : "npu"); cara = new Set(Mundo.caras()); };
  const seVe = (f) => ver.has(f.dataset.k) && (f.dataset.k !== "n" || cara.has(f.dataset.e || "n"));
  function aplica() {
    document.documentElement.dataset.sin = [..."npu"].filter((k) => !ver.has(k)).map((k) => "t" + k).concat([..."bnm"].filter((k) => !cara.has(k)).map((k) => "c" + k)).join(" ");
    document.querySelectorAll("[data-tipo]").forEach((b) => b.setAttribute("aria-pressed", String(ver.has(b.dataset.tipo)))); document.querySelectorAll("[data-cara]").forEach((b) => b.setAttribute("aria-pressed", String(cara.has(b.dataset.cara)))); $("caritas").classList.toggle("quietas", !ver.has("n"));
    let hay = 0;
    for (const m of cuerpo.querySelectorAll(".lt-mes")) {
      const l = [...m.querySelectorAll(".lt-f")].filter(seVe), con = l.filter((f) => !f.classList.contains("lisa")), jefa = con.filter((f) => f.dataset.k === "n").sort((a, b) => a.dataset.o - b.dataset.o)[0] || con[0]; m.hidden = !l.length; hay += l.length;
      for (const f of m.querySelectorAll(".lt-f.grande")) if (f !== jefa) f.classList.remove("grande"); jefa?.classList.add("grande");
    }
    $("lt-nada").hidden = hay > 0;
  }
  const guarda = () => { Mundo.recuerda("linea", { tipos: [...ver].join(""), caras: [..."bnm"].filter((k) => cara.has(k)).join("") }); aplica(); };
  document.querySelectorAll("[data-tipo]").forEach((b) => { b.onclick = () => { const k = b.dataset.tipo; if (ver.has(k)) { if (ver.size > 1) ver.delete(k); } else ver.add(k); guarda(); }; });
  document.querySelectorAll("[data-cara]").forEach((b) => { b.onclick = () => { const k = b.dataset.cara; if (!ver.has("n")) { ver.add("n"); cara.add(k); } else if (cara.has(k)) { if (cara.size > 1) cara.delete(k); } else cara.add(k); guarda(); }; });
  lee(); aplica(); $("lt-filtros").hidden = false; Mundo.cuenta({ gustos: () => { lee(); aplica(); } });
  Mundo.corazones.enciende(cuerpo);
  const alto = () => { const c = document.querySelector(".s-cabeza"); if (c) caja.style.setProperty("--cab", c.offsetHeight + "px"); }; alto(); addEventListener("resize", alto);

  // ── Los años: el que se está leyendo queda marcado y a la vista ──
  const centra = (a, suave) => { if (a) anios.scrollTo({ left: a.offsetLeft - anios.offsetLeft - anios.clientWidth / 2 + a.offsetWidth / 2, behavior: suave && !Mundo.QUIETO ? "smooth" : "auto" }); };
  let este = caja.dataset.anio; centra(anios.querySelector(".on")); addEventListener("load", () => centra(anios.querySelector(".on")));
  function marca(a) { if (a === este) return; este = a; anios.querySelectorAll("a").forEach((x) => { const si = x.dataset.a === a; x.classList.toggle("on", si); if (si) { x.setAttribute("aria-current", "page"); centra(x, true); } else x.removeAttribute("aria-current"); }); }
  let mira = 0; addEventListener("scroll", () => { if (mira) return; mira = requestAnimationFrame(() => { mira = 0; let a = caja.dataset.anio; for (const h of cuerpo.querySelectorAll(".lt-ano")) if (h.getBoundingClientRect().top < innerHeight * 0.5) a = h.dataset.a; marca(a); }); }, { passive: true });

  // ── Al acabar un año, sigue el anterior ──
  const sigue = $("lt-sigue"); let va = false;
  async function trae() {
    if (va || !sigue.isConnected) return; va = true; const a = sigue.getAttribute("href").slice(-4), antes = sigue.textContent; sigue.textContent = `Cargando ${a}…`;
    try {
      const r = await fetch(sigue.href); if (!r.ok) throw 0; const d = new DOMParser().parseFromString(await r.text(), "text/html"), h = document.createElement("h2"), otra = d.getElementById("lt-sigue"); h.className = "lt-ano"; h.textContent = h.dataset.a = a;
      cuerpo.append(h, ...d.querySelectorAll("#lt-cuerpo .lt-mes")); aplica(); cuerpo.querySelectorAll("[data-cora]").forEach(Mundo.corazones.pinta); if (otra) { sigue.href = otra.getAttribute("href"); sigue.textContent = otra.textContent; } else sigue.remove(); va = false;
    } catch { sigue.textContent = antes; setTimeout(() => { va = false; }, 4000); }
  }
  if (sigue) { sigue.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); va = false; trae(); }); new IntersectionObserver((l) => { if (l[0].isIntersecting) trae(); }, { rootMargin: "700px" }).observe(sigue); }
})();
