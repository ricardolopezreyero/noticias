/* RLR · Ricardo López Reyero · los tres iconos de cada noticia, paper y unicornio: favorito, copiar la liga y compartir.
   Salen arriba y abajo de lo que se lee, y los dos corazones van juntos. Los favoritos son los mismos de la app y de su cuenta. */
(() => {
  "use strict";
  const grupos = [...document.querySelectorAll(".tres[data-id]")]; if (!grupos.length) return;
  const { tipo, id, u: liga, t: titulo } = grupos[0].dataset, NOTA = tipo === "noticia", LLAVE = NOTA ? "noticias_fav_sitio" : tipo + "_yo";
  const lee = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const equipo = () => { let e = lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36); pon("noticias_equipo", e); } return e; };
  // Su cuenta, si ya entró (también donde no se carga el login); si no, este equipo
  const pase = () => { try { const p = localStorage.getItem("ct_sesion") || "", c = p && JSON.parse(atob(p.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return c && c.exp > Date.now() / 1000 ? p : ""; } catch { return ""; } };
  const cab = (json) => { const h = { "x-equipo": equipo() }, p = pase(); if (p) h.authorization = "Bearer " + p; if (json) h["content-type"] = "application/json"; return h; };

  const guardado = () => { const g = lee(LLAVE, {}); return NOTA ? !!g[id] : (g.favoritas || []).includes(id); };
  function apunta(on) {
    const g = lee(LLAVE, {}) || {};
    if (NOTA) { if (on) g[id] = 1; else delete g[id]; } else g.favoritas = on ? [id, ...(g.favoritas || []).filter((x) => x !== id)] : (g.favoritas || []).filter((x) => x !== id);
    pon(LLAVE, g); document.dispatchEvent(new CustomEvent("tres-favorito", { detail: { tipo, id, on } }));   // el lector de Papers y Unicornios lleva la misma cuenta
  }
  let puesto = guardado(), tocado = false;
  function pinta() { for (const g of grupos) { const b = g.querySelector('[data-tres="fav"]'); b.classList.toggle("on", puesto); b.setAttribute("aria-pressed", puesto ? "true" : "false"); b.title = puesto ? "Quitar de favoritos" : "Guardar en favoritos"; b.setAttribute("aria-label", "Favorito"); } }

  let caja = null, reloj = 0;
  function avisa(x) { if (!caja) { caja = document.createElement("div"); caja.className = "s-aviso"; caja.setAttribute("role", "status"); caja.hidden = true; document.body.append(caja); } caja.textContent = x; caja.hidden = false; clearTimeout(reloj); reloj = setTimeout(() => { caja.hidden = true; }, 2200); }
  const mando = () => window.__pulso && window.__pulso("c", "mando");
  const copia = () => (navigator.clipboard ? navigator.clipboard.writeText(liga) : Promise.reject()).then(() => { avisa("Liga copiada"); mando(); }, () => prompt("Copia la liga:", liga));

  // Un toque a la vez: si toca varias veces seguidas, gana la última
  let van = Promise.resolve();
  function manda(on) {
    const [ruta, datos] = NOTA ? ["voto", { id, voto: on ? 1 : 0 }] : [tipo + "/senal", { id, tipo: "favorita", on }];
    van = van.then(() => fetch("/api/" + ruta, { method: "POST", headers: cab(true), body: JSON.stringify(datos), keepalive: true })).then((r) => { if (!r.ok) throw 0; }).catch(() => { if (puesto !== on) return; puesto = !on; apunta(puesto); pinta(); avisa("No se guardó. Intenta otra vez."); });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".tres [data-tres]"); if (!b) return; e.preventDefault();
    const q = b.dataset.tres;
    if (q === "fav") { tocado = true; puesto = !puesto; apunta(puesto); pinta(); avisa(puesto ? "En tus favoritos" : "Ya no está en tus favoritos"); manda(puesto); }
    else if (q === "copiar") copia();
    else if (navigator.share) navigator.share({ title: titulo, url: liga }).then(mando).catch(() => {}); else copia();
  });
  pinta();
  // Lo que diga su cuenta manda (pudo guardarlo o quitarlo en otro equipo)
  fetch(`/api/favorito?tipo=${tipo}&id=${id}`, { headers: cab() }).then((r) => (r.ok ? r.json() : null)).then((r) => { if (!r || tocado || r.on === puesto) return; puesto = r.on; apunta(puesto); pinta(); }).catch(() => {});
})();
