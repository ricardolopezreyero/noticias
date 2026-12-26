/* RLR · Ricardo López Reyero · el lápiz de «Ir a <marca>»: avisar que la liga no es, o poner la correcta.
   Lo usan la ficha de la app y la página de cada noticia. Lo que pasa después está en src/marcas.js */
(() => {
  "use strict";
  const lee = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const pase = () => { try { const p = localStorage.getItem("ct_sesion") || "", c = p && JSON.parse(atob(p.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return c && c.exp > Date.now() / 1000 ? p : ""; } catch { return ""; } };
  const cab = () => { const h = { "content-type": "application/json", "x-equipo": lee("noticias_equipo", "") }, p = pase(); if (p) h.authorization = "Bearer " + p; return h; };
  const corta = (u) => String(u).replace(/^https?:\/\/(www\.)?/, "");
  let d, f, dato;
  function arma() {
    d = document.createElement("dialog"); d.className = "corrige"; d.setAttribute("aria-labelledby", "co-t");
    d.innerHTML = `<form novalidate><button class="cerrar" type="button" data-co="cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <h2 id="co-t"></h2><p class="co-va">Ahora lleva a <b></b></p>
      <fieldset><legend>¿Qué está mal?</legend>
        <label><input type="radio" name="motivo" value="sitio" checked><span>No es su sitio oficial</span></label>
        <label><input type="radio" name="motivo" value="abre"><span>La liga no abre</span></label>
        <label><input type="radio" name="motivo" value="nota"><span>La noticia no trata de esto</span></label></fieldset>
      <label class="co-liga"><span>Liga correcta <small>(si la sabes)</small></span><input type="text" name="liga" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="300" placeholder="empresa.com"></label>
      <p class="co-dice" role="status" aria-live="polite"></p>
      <div class="co-pie"><button class="boton" type="button" data-co="cerrar">Cancelar</button><button class="boton principal" type="submit">Enviar</button></div></form>`;
    document.body.append(d); f = d.querySelector("form");
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-co=cerrar]")) { e.stopPropagation(); d.close(); } });
    d.addEventListener("keydown", (e) => e.stopPropagation());   // Escape y las flechas son de esta ventana, no de la ficha de atrás
    f.addEventListener("change", () => { d.querySelector(".co-liga").hidden = f.motivo.value === "nota"; });
    f.addEventListener("submit", envia);
  }
  const dice = (t, mal) => { const p = d.querySelector(".co-dice"); p.textContent = t; p.classList.toggle("mal", !!mal); };
  async function envia(e) {
    e.preventDefault(); const b = f.querySelector("[type=submit]"); if (b.disabled) return;
    const motivo = f.motivo.value, liga = motivo === "nota" ? "" : f.liga.value.trim(); b.disabled = true; dice("Enviando…");
    try {
      const r = await fetch("/api/liga-mal", { method: "POST", headers: cab(), body: JSON.stringify({ id: dato.id, u: dato.u, motivo, liga }) }), j = await r.json().catch(() => ({}));
      if (!r.ok) { dice(j.error && j.error !== "no" ? j.error : "No se pudo enviar. Inténtalo otra vez.", true); b.disabled = false; if (liga) f.liga.focus(); return; }
      dice(j.m || "Gracias. Lo revisamos."); f.classList.add("ya"); f.querySelector(".co-pie [data-co]").textContent = "Cerrar"; f.querySelector(".co-pie [data-co]").focus();
      if (j.listo) { const nueva = motivo === "nota" ? "" : /^https?:/i.test(liga) ? liga : "https://" + liga; pinta(dato.boton, nueva); document.dispatchEvent(new CustomEvent("liga-corregida", { detail: { id: dato.id, u: dato.u, nueva } })); }
    } catch { dice("No hay señal. Inténtalo otra vez.", true); b.disabled = false; }
  }
  // Cuando la cambia Ricardo, el botón queda al día sin recargar
  function pinta(boton, nueva) { const fila = boton.closest(".fila-marca"), a = fila && fila.querySelector("a"); if (!a) return; if (!nueva) { fila.remove(); return; } a.href = nueva; a.querySelector("small").textContent = corta(nueva); boton.dataset.u = nueva; }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-corrige]"); if (!b) return; e.preventDefault(); if (!d) arma();
    dato = { id: b.dataset.corrige, u: b.dataset.u, n: b.dataset.n, boton: b };
    f.reset(); f.classList.remove("ya"); dice(""); f.querySelector("[type=submit]").disabled = false; f.querySelector(".co-pie [data-co]").textContent = "Cancelar"; d.querySelector(".co-liga").hidden = false;
    d.querySelector("h2").textContent = "Corregir la liga de " + dato.n; d.querySelector(".co-va b").textContent = corta(dato.u); d.showModal();
  });
})();
