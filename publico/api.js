// RLR · Ricardo López Reyero · /api: el probador en vivo, el alta de un webhook y los botones de copiar.
(() => {
  const $ = (s, r = document) => r.querySelector(s), API = location.origin + "/api/v1";
  const crea = (e, c, t) => { const x = document.createElement(e); if (c) x.className = c; if (t != null) x.textContent = t; return x; };
  const bloque = (texto) => { const d = crea("div", "ap-pre"), b = crea("button", "", "Copiar"); b.type = "button"; b.dataset.copiar = ""; d.append(b, crea("pre", "ag-pre", texto)); return d; };

  // Copiar lo que hay en cada recuadro de código
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copiar]"); if (!b) return;
    const t = b.parentNode.querySelector("pre"); if (!t || !navigator.clipboard) return;
    navigator.clipboard.writeText(t.textContent).then(() => { b.textContent = "Copiado"; setTimeout(() => (b.textContent = "Copiar"), 1400); }).catch(() => {});
  });

  // El probador: arma la dirección con lo que se escribe y enseña la respuesta tal cual
  const f = $("[data-api-prueba]"), u = $("[data-api-url]"), res = $("[data-api-res]");
  if (f && u && res) {
    const liga = () => { const p = new URLSearchParams(), q = f.q.value.trim(); if (q) p.set("q", q); if (f.tema.value) p.set("tema", f.tema.value); p.set("n", f.n.value); return API + "/noticias?" + p; };
    const pinta = () => { u.textContent = "curl '" + liga() + "'"; };
    f.addEventListener("input", pinta); f.addEventListener("change", pinta);
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); pinta(); res.textContent = "Pidiendo…"; const t0 = performance.now();
      try {
        const r = await fetch(liga()), d = await r.json(), ms = Math.round(performance.now() - t0), l = d.noticias || [];
        const corta = { ...d, noticias: l.slice(0, 2) }; delete corta.sala;
        res.textContent = "HTTP " + r.status + " · " + ms + " ms · " + l.length + (l.length === 1 ? " noticia" : " noticias") + (l.length > 2 ? " (aquí se ven las primeras 2)" : "") + "\n\n" + JSON.stringify(corta, null, 2);
      } catch { res.textContent = "No se pudo pedir. Revisa tu conexión e inténtalo otra vez."; }
    });
  }

  // El alta de un webhook: manda una prueba a la URL y, si contesta bien, enseña el id y el secreto (una sola vez)
  const w = $("[data-api-webhook]"), sal = $("[data-api-webhook-res]");
  if (w && sal) {
    const campos = () => w.querySelectorAll("[data-de]").forEach((l) => { l.hidden = l.dataset.de !== w.que.value; });
    w.que.addEventListener("change", campos); campos();
    w.addEventListener("submit", async (e) => {
      e.preventDefault();
      const que = w.que.value, c = { url: w.url.value.trim(), frecuencia: w.frecuencia.value }, boton = w.querySelector("button[type=submit]");
      if (que === "q") c.q = w.q.value.trim(); else if (que === "portada" || que === "todo") c.tipo = que; else { c.tipo = que; c.clave = w[que].value.trim().toLowerCase(); }
      if ((que === "q" && !c.q) || ((que === "empresa" || que === "medio") && !c.clave)) { sal.replaceChildren(crea("p", "ap-mal", "Falta escribir qué quieres recibir.")); return; }
      if (que === "empresa") c.clave = c.clave.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
      if (que === "medio") c.clave = c.clave.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");
      boton.disabled = true; const antes = boton.textContent; boton.textContent = "Mandando la prueba…";
      let r, d; try { r = await fetch(API + "/webhooks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(c) }); d = await r.json(); } catch { d = { error: "No se pudo conectar. Inténtalo otra vez." }; }
      boton.disabled = false; boton.textContent = antes;
      if (!d.ok) { sal.replaceChildren(crea("p", "ap-mal", d.error || "No se pudo crear.")); return; }
      const g = d.webhook;
      sal.replaceChildren(
        crea("p", "ap-bien", "Listo. La prueba llegó: tu URL contestó " + d.prueba.estado + " en " + d.prueba.ms + " ms. Vas a recibir: " + g.nombre + ". " + g.cuando),
        crea("p", "ad-nota", "Tu secreto. Guárdalo ahora: solo se muestra esta vez. Con él verificas la firma y administras el webhook."),
        bloque(d.secreto),
        crea("p", "ad-nota", "Para ver cómo va y sus envíos:"),
        bloque("curl -H 'Authorization: Bearer " + d.secreto + "' " + API + "/webhooks/" + g.id),
        crea("p", "ad-nota", "Para quitarlo:"),
        bloque("curl -X DELETE -H 'Authorization: Bearer " + d.secreto + "' " + API + "/webhooks/" + g.id));
      w.url.value = "";
    });
  }
})();
