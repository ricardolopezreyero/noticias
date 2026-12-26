/* RLR · Ricardo López Reyero · Noticias · CapitalTorreon — la app: abre al instante, sigue sin señal y recibe avisos */
const VERSION = "noticias-76";
const BASE = ["/", "/app.css?v=52", "/lectura.js?v=1", "/app.js?v=51", "/corrige.js?v=2", "/buscar.js?v=2", "/buscar.css?v=8", "/avisame.js?v=4", "/avisame.css?v=1", "/marca.svg", "/marca-claro.svg", "/capitaltorreon.svg", "/icono-192.png?v=3", "/icono-claro-192.png?v=1", "/manifest.webmanifest?v=3"];
// Lo descargado para leer sin internet sobrevive a las versiones nuevas de la app
const FOTOS = "noticias-fotos", NOTAS = "noticias-notas", FUERA = "noticias-fuera", QUEDAN = [VERSION, FOTOS, NOTAS, FUERA, "noticias-equipo"];
const TOPE = { [FOTOS]: 420, [NOTAS]: 420 };
const DE_FUERA = /^(fonts\.googleapis\.com|fonts\.gstatic\.com|login\.capitaltorreon\.com)$/;

function recortar(nombre) { caches.open(nombre).then((x) => x.keys().then((ks) => { const n = TOPE[nombre]; if (ks.length > n) ks.slice(0, ks.length - n).forEach((k) => x.delete(k)); })); }
// Red primero, pero sin esperar de más: en el avión o con mala señal, a los pocos segundos sale lo guardado
function redOGuardada(r, nombre, ms, clave) {
  return caches.open(nombre).then(async (x) => {
    const guardada = await x.match(clave || r);
    const red = fetch(r).then((res) => { if (res.ok) { x.put(clave || r, res.clone()); if (TOPE[nombre]) recortar(nombre); } return res; });
    if (!guardada) return red;
    return Promise.race([red.catch(() => guardada), new Promise((ok) => setTimeout(() => ok(guardada), ms))]);
  });
}

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !QUEDAN.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// La página: red primero (siempre lo más nuevo) y, sin señal, la última guardada.
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  // Letras y acceso: se guardan para que la app se vea igual sin internet
  if (u.origin !== location.origin) { if (DE_FUERA.test(u.hostname)) e.respondWith(redOGuardada(r, FUERA, 2500)); return; }
  // Lo importante de cada nota: se guarda al leerla o al descargarla, y sin señal sale de aquí
  if (u.pathname.startsWith("/api/nota/")) { e.respondWith(redOGuardada(r, NOTAS, 6000, u.pathname)); return; }
  if (u.pathname.startsWith("/api/") || u.pathname.startsWith("/tablero") || u.pathname.startsWith("/voz/")) return; // el tablero siempre va directo a la red
  // Los sitios de los medios van directo a la red (nunca se guardan como la página de la app); sin señal, sale la app
  if (/^\/(medios|reporteros|temas|noticia|capital|papers|unicornios)(\/|$)/.test(u.pathname) || u.pathname.startsWith("/sitemap") || u.pathname === "/robots.txt") { if (r.mode === "navigate") e.respondWith(fetch(r).catch(() => caches.match("/"))); return; }
  // Cualquier otra página va directo a la red: solo la portada se guarda como la portada
  if (r.mode === "navigate" && u.pathname !== "/") { e.respondWith(fetch(r).catch(() => caches.match("/"))); return; }
  if (r.mode === "navigate") { e.respondWith(redOGuardada(r, VERSION, 3500, "/").then((res) => res || caches.match("/"))); return; }
  if (u.pathname.startsWith("/foto/") || u.pathname.startsWith("/medio/") || u.pathname.startsWith("/firma/")) {
    e.respondWith(caches.open(FOTOS).then(async (x) => {
      // La original, la de la casa (?m=1) y cada foto de la galería (?n=…) se guardan aparte
      const llave = u.pathname + (u.searchParams.get("m") === "1" ? "?m=1" : u.searchParams.get("n") ? "?n=" + u.searchParams.get("n") : "");
      const ya = await x.match(llave); if (ya) return ya;
      const res = await fetch(r);
      if (res.ok) { x.put(llave, res.clone()); recortar(FOTOS); }
      return res;
    }));
    return;
  }
  // Lo guardado sale al instante y, por detrás, se trae lo más nuevo para la siguiente vez
  const fresca = fetch(r).then((res) => { if (res.ok && BASE.includes(u.pathname + u.search)) { const c = res.clone(); caches.open(VERSION).then((x) => x.put(r, c)); } return res; });
  e.respondWith(caches.match(r).then((ya) => { if (ya) { e.waitUntil(fresca.catch(() => {})); return ya; } return fresca; }));
});

// RLR · un aviso por noticia: el título correcto, lo esencial abajo, y al tocarlo abre la nota directo
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { t: "Noticias", b: e.data ? e.data.text() : "" }; }
  const o = { body: d.b || "", icon: "/icono-192.png?v=3", badge: "/insignia.png", tag: d.e || "noticias", renotify: !!d.e && d.e !== "resumen", data: { u: d.u || "/" }, lang: "es-MX", timestamp: Date.now() };
  if (d.i) o.image = d.i;
  e.waitUntil((async () => {
    await self.registration.showNotification(d.t || "Noticias", o);
    if (self.navigator.setAppBadge) { const n = (await self.registration.getNotifications()).length, m = await nuevas(); self.navigator.setAppBadge(Math.max(n, m)).catch(() => {}); }
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const destino = new URL((e.notification.data && e.notification.data.u) || "/", location.origin).href;
  e.waitUntil((async () => {
    if (self.navigator.clearAppBadge) self.navigator.clearAppBadge().catch(() => {});
    const propia = new URL(destino).origin === location.origin;
    const abiertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (propia) {
      const ya = abiertas.find((c) => new URL(c.url).origin === location.origin);
      if (ya) { await ya.focus(); return ya.navigate(destino).catch(() => self.clients.openWindow(destino)); }
    }
    return self.clients.openWindow(destino);
  })());
});

// Si el navegador renueva el permiso por su cuenta, el equipo nuevo se anota solo
self.addEventListener("pushsubscriptionchange", (e) => {
  e.waitUntil((async () => {
    const vieja = e.oldSubscription, llave = vieja && vieja.options && vieja.options.applicationServerKey;
    const nueva = e.newSubscription || (llave ? await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave }) : null);
    if (!nueva) return;
    await fetch("/api/avisos", { method: "POST", headers: { "content-type": "application/json", "x-equipo": await equipo() }, body: JSON.stringify({ sub: nueva.toJSON(), baja: vieja ? vieja.endpoint : undefined }) }).catch(() => {});
  })());
});
// RLR · el número del ícono: cuántas noticias nuevas para este equipo desde que abrió la app por última vez
async function nuevas() { try { const r = await fetch("/api/nuevas", { headers: { "x-equipo": await equipo() } }); return r.ok ? (await r.json()).n || 0 : 0; } catch { return 0; } }
self.addEventListener("periodicsync", (e) => {
  if (e.tag !== "nuevas" || !self.navigator.setAppBadge) return;
  e.waitUntil((async () => { const n = await nuevas(); if (n > 0) await self.navigator.setAppBadge(n).catch(() => {}); else if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge().catch(() => {}); })());
});
async function equipo() { const c = await caches.open("noticias-equipo"); const r = await c.match("/equipo"); return r ? r.text() : ""; }
