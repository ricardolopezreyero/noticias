/* RLR · Ricardo López Reyero · Al terminar de leer: mandársela a alguien, y a quien ya leyó varias, la invitación al correo del sábado.
   La invitación sale dentro de la página, nunca encima de lo que se lee; si la cierra, no vuelve a salir en dos meses. */
(() => {
  "use strict";
  const caja = document.querySelector(".s-mandar"); if (!caja) return;
  const lee = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const pulso = (k) => window.__pulso && window.__pulso("c", k), DIA = 864e5;
  caja.addEventListener("click", (e) => {
    const b = e.target.closest("[data-liga]"); if (e.target.closest(".s-wa")) return pulso("mando"); if (!b) return;
    const listo = () => { const x = b.textContent; b.textContent = "Liga copiada"; setTimeout(() => { b.textContent = x; }, 1800); pulso("mando"); };
    navigator.clipboard ? navigator.clipboard.writeText(b.dataset.liga).then(listo, () => prompt("Copia la liga:", b.dataset.liga)) : prompt("Copia la liga:", b.dataset.liga);
  });
  // Cuántas páginas distintas ha leído en dos semanas
  const ahora = Date.now(), v = lee("lecturas", { p: [], cerro: 0 }); v.p = (v.p || []).filter((x) => ahora - x[1] < 14 * DIA && x[0] !== location.pathname); v.p.push([location.pathname, ahora]); v.p = v.p.slice(-40); pon("lecturas", v);
  let cuenta = false; try { const s = localStorage.getItem("ct_sesion"); cuenta = !!s && JSON.parse(atob(s.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp > ahora / 1000; } catch {}
  if (cuenta) { if (sessionStorage.getItem("invita_va")) { sessionStorage.removeItem("invita_va"); const e = lee("noticias_equipo", ""); fetch("/api/yo", { headers: { authorization: "Bearer " + localStorage.getItem("ct_sesion"), "x-equipo": e } }).then((r) => { if (r.ok) dice("Listo. Cada sábado a las 9:33 te llegan tus 7 mejores noticias."); }).catch(() => {}); } return; }
  if (v.p.length < 3 || ahora - (v.cerro || 0) < 60 * DIA || navigator.webdriver) return;
  const c = document.createElement("aside"); c.className = "s-invita"; c.setAttribute("aria-label", "Correo del sábado");
  c.innerHTML = '<button type="button" class="s-invita-x" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><strong>Tus 7 mejores noticias, cada sábado</strong><p>Un solo correo a la semana, escogido por lo que te gusta leer. Gratis, y lo apagas cuando quieras.</p><button type="button" class="boton principal">Entrar con Google</button>';
  caja.after(c);
  c.querySelector(".s-invita-x").onclick = () => { v.cerro = ahora; pon("lecturas", v); c.remove(); };
  c.querySelector(".boton").onclick = () => {
    try { sessionStorage.setItem("invita_va", "1"); } catch {}
    const va = () => (window.LoginCT && LoginCT.entrar ? LoginCT.entrar() : (location.href = "/"));
    if (window.LoginCT) return va();
    const s = document.createElement("script"); s.src = "https://login.capitaltorreon.com/login.js"; s.dataset.prefs = "noticias_ajustes"; s.onload = va; s.onerror = va; document.head.append(s);
  };
  function dice(t) { const p = document.createElement("p"); p.className = "s-invita"; p.textContent = t; caja.after(p); }
})();
