/* RLR · Ricardo López Reyero · Papers para cada quien: filtro guardado, favoritos, tachita, copiar y compartir;
   los 10 primeros son para todos y los otros 90 se acomodan según lo que le interesa a esta persona. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const feed = $("#p-feed") || $(".p-lista"); if (!feed) return;
  const portada = !!$("#p-filtro");                                    // en /papers (filtro y tachita); en las de cada institución, solo las funciones de la ficha
  const guarda = { lee(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, pon(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  // El mismo equipo que usa Noticias: así lo que aprende allá sirve aquí
  const EQUIPO = (() => { let e = guarda.lee("noticias_equipo", ""); if (!/^[a-z0-9-]{16,40}$/i.test(e)) { e = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 36); guarda.pon("noticias_equipo", e); } return e; })();
  const YO = "papers_yo";
  const yo = Object.assign({ filtro: null, cambiado: 0, favoritas: [], quitadas: [] }, guarda.lee(YO, {}));
  if (yo.filtro && !yo.filtro.fuera) yo.filtro = null;              // formato viejo
  const ponYo = () => guarda.pon(YO, yo);
  const cabeceras = (json) => { const h = { "x-equipo": EQUIPO }; const pase = window.LoginCT && LoginCT.pase && LoginCT.pase(); if (pase) h.authorization = "Bearer " + pase; if (json) h["content-type"] = "application/json"; return h; };
  const api = (ruta, datos) => fetch("/api/" + ruta, datos === undefined ? { headers: cabeceras() } : { method: "POST", headers: cabeceras(true), body: JSON.stringify(datos), keepalive: true }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const senal = (id, tipo, on) => api("papers/senal", { id, tipo, on });

  const aviso = $("#p-aviso"); let tAviso = 0;
  function avisa(texto, accion, fn) {
    aviso.textContent = texto;
    if (accion) { const b = document.createElement("button"); b.type = "button"; b.className = "boton"; b.textContent = accion; b.onclick = () => { aviso.hidden = true; fn(); }; aviso.append(b); }
    aviso.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => (aviso.hidden = true), accion ? 5000 : 1800);
  }

  // ── Filtro: las áreas que quiere ver (y «solo México»). Se guarda en el equipo y en su cuenta
  const hoja = $("#p-hoja"), boton = $("#p-filtro");
    function aplicar() {
    if (!portada) return;
    const f = yo.filtro, quitadas = new Set(yo.quitadas);
    let visibles = 0;
    for (const c of $$(".p-carta", feed)) {
      const ok = !quitadas.has(c.dataset.id) && (!f || (!(f.fuera || []).includes(c.dataset.area) && (!f.mexico || c.dataset.mx === "1")));
      c.hidden = !ok; if (ok) visibles++;
    }
    const n = f ? (f.mexico ? 1 : 0) + (f.fuera || []).length : 0;
    if (boton) { const b = boton.querySelector("b"); b.hidden = !n; b.textContent = n; boton.classList.toggle("on", !!n); }
    $("#p-nada").hidden = visibles > 0 || !feed.querySelector(".p-carta");
  }
  function pintarHoja() {
    const f = yo.filtro;
    for (const i of $$('input[name="area"]', hoja)) i.checked = !f || !(f.fuera || []).includes(i.value);
    const mx = $('input[name="mexico"]', hoja); if (mx) mx.checked = !!(f && f.mexico);
  }
  function leerHoja() {
    // Se guarda lo que quitó (no lo que dejó): así un área que hoy no salió sigue apareciendo cuando salga
    const hoy = $$('input[name="area"]', hoja), quito = new Set(hoy.filter((i) => !i.checked).map((i) => i.value));
    const fuera = [...new Set([...((yo.filtro && yo.filtro.fuera) || []).filter((a) => !hoy.some((i) => i.value === a)), ...quito])];
    const mx = !!$('input[name="mexico"]', hoja)?.checked;
    yo.filtro = !fuera.length && !mx ? null : { fuera, mexico: mx };
    yo.cambiado = Date.now(); ponYo(); aplicar();
    api("papers/filtro", yo.filtro || { fuera: [], mexico: false });
  }
  if (boton && hoja) {
    boton.onclick = () => { pintarHoja(); hoja.showModal(); };
    hoja.addEventListener("close", () => { if (hoja.returnValue === "ok") leerHoja(); });
    hoja.addEventListener("click", (ev) => { if (ev.target === hoja) hoja.close(); });
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest('[data-acc="todas"],[data-acc="favoritos"]'); if (!b) return;
    if (b.dataset.acc === "todas") { yo.filtro = null; yo.cambiado = Date.now(); ponYo(); aplicar(); api("papers/filtro", { fuera: [], mexico: false }); if (hoja && hoja.open) hoja.close(); }
    else { if (hoja && hoja.open) hoja.close(); verFavoritos(); }
  });

  // ── Las fichas: favorito, copiar, compartir, la tachita y al abrirla se aprende
  const titulo = (c) => c.querySelector("h2")?.textContent || "Paper";
  const liga = (c) => location.origin + "/papers/" + c.dataset.id;
  function pintarFav(c) { const b = c.querySelector('[data-acc="fav"]'); if (!b) return; const on = yo.favoritas.includes(c.dataset.id); b.classList.toggle("on", on); b.title = on ? "En favoritos" : "Favorito"; b.setAttribute("aria-label", on ? "Quitar de favoritos" : "Guardar en favoritos"); }
  function quitar(c) {
    const id = c.dataset.id, sig = c.nextElementSibling;
    yo.quitadas = [id, ...yo.quitadas.filter((x) => x !== id)].slice(0, 600); ponYo();
    c.classList.add("sale"); setTimeout(() => { c.hidden = true; c.classList.remove("sale"); aplicar(); }, 260);
    senal(id, "quitar", true);
    avisa("Quitado. Aprendo de esto.", "Deshacer", () => { yo.quitadas = yo.quitadas.filter((x) => x !== id); ponYo(); senal(id, "quitar", false); aplicar(); if (sig && sig.parentNode === feed) feed.insertBefore(c, sig); });
  }
  document.addEventListener("click", (ev) => {
    const c = ev.target.closest(".p-carta"); if (!c) return;
    const b = ev.target.closest("[data-acc]");
    if (!b) { if (ev.target.closest("a")) senal(c.dataset.id, "abrir", true); return; }
    ev.preventDefault();
    const acc = b.dataset.acc, id = c.dataset.id;
    if (acc === "fav") {
      const on = !yo.favoritas.includes(id);
      yo.favoritas = on ? [id, ...yo.favoritas] : yo.favoritas.filter((x) => x !== id); ponYo(); pintarFav(c);
      senal(id, "favorita", on); avisa(on ? "En tus favoritos. Te acomodo más como este." : "Ya no está en tus favoritos.");
    } else if (acc === "copiar") navigator.clipboard.writeText(liga(c)).then(() => avisa("Liga copiada"), () => avisa("No se pudo copiar"));
    else if (acc === "compartir") { if (navigator.share) navigator.share({ title: titulo(c), url: liga(c) }).catch(() => {}); else navigator.clipboard.writeText(liga(c)).then(() => avisa("Liga copiada")); }
    else if (acc === "quitar") quitar(c);
  });

  // ── Sus favoritos (de todos los días)
  async function verFavoritos() {
    const r = await api("papers/favoritas"); const ids = (r && r.ids && r.ids.length ? r.ids : yo.favoritas).slice(0, 200);
    if (!ids.length) { avisa("Aún no tienes favoritos: toca el corazón de un paper."); return; }
    const html = await fetch("/papers/fichas?ids=" + ids.join(",")).then((x) => x.text()).catch(() => "");
    feed.innerHTML = html; $("#p-favs").hidden = false; yo.favoritas = ids; ponYo();
    $$(".p-carta", feed).forEach((c) => { pintarFav(c); c.querySelector('[data-acc="quitar"]')?.remove(); });
    $("#p-nada").hidden = true; if (boton) boton.hidden = true; scrollTo({ top: 0 });
  }

  // ── El orden para esta persona: los 10 primeros fijos; los otros 90 por lo que le interesa
  function ordenar(ids) {
    const por = new Map($$(".p-carta", feed).map((c) => [c.dataset.id, c]));
    const fr = document.createDocumentFragment();
    for (const id of ids) { const c = por.get(id); if (c) { fr.append(c); por.delete(id); } }
    for (const c of por.values()) fr.append(c);
    feed.append(fr);
  }
  $$(".p-carta").forEach(pintarFav);
  aplicar();
  const dia = feed.dataset.dia;
  // Espera a que cargue el login (si tiene cuenta) para que el orden sea el de su cuenta
  const pedir = async () => {
    const r = await api("papers/yo?dia=" + encodeURIComponent(dia)); if (!r) return;
    if (r.orden && r.orden.length) ordenar(r.orden);
    yo.favoritas = [...new Set([...(r.favoritas || []), ...yo.favoritas])].slice(0, 400);
    yo.quitadas = [...new Set([...(r.quitadas || []), ...yo.quitadas])].slice(0, 600);
    if (r.filtro && (r.cambiado || 0) > (yo.cambiado || 0)) { yo.filtro = (r.filtro.fuera && r.filtro.fuera.length) || r.filtro.mexico ? r.filtro : null; yo.cambiado = r.cambiado; }
    ponYo(); $$(".p-carta").forEach(pintarFav); aplicar();
  };
  // En las páginas de cada institución: solo pinta sus corazones
  if (!dia) addEventListener("load", () => setTimeout(async () => { const r = await api("papers/favoritas"); if (r && r.ids) { yo.favoritas = [...new Set([...r.ids, ...yo.favoritas])].slice(0, 400); ponYo(); $$(".p-carta").forEach(pintarFav); } }, 300));
  if (dia) { if (document.readyState === "complete") setTimeout(pedir, 300); else addEventListener("load", () => setTimeout(pedir, 300)); }
})();
