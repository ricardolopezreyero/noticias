/* RLR · Ricardo López Reyero · Noticias · CapitalTorreon — la app: abre al instante, sigue sin señal y recibe avisos */
const VERSION = "noticias-5";
const BASE = ["/", "/app.css?v=5", "/app.js?v=5", "/marca.svg", "/marca-claro.svg", "/icono-192.png?v=3", "/icono-claro-192.png?v=1", "/manifest.webmanifest?v=3"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// La página: red primero (siempre lo más nuevo) y, sin señal, la última guardada.
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then((res) => { const c = res.clone(); caches.open(VERSION).then((x) => x.put("/", c)); return res; }).catch(() => caches.match("/")));
    return;
  }
  if (u.pathname.startsWith("/foto/")) {
    e.respondWith(caches.open(VERSION + "-fotos").then(async (x) => {
      const ya = await x.match(r); if (ya) return ya;
      const res = await fetch(r);
      if (res.ok) { x.put(r, res.clone()); x.keys().then((ks) => { if (ks.length > 160) ks.slice(0, ks.length - 160).forEach((k) => x.delete(k)); }); }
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
    if (self.navigator.setAppBadge) { const n = (await self.registration.getNotifications()).length; self.navigator.setAppBadge(n).catch(() => {}); }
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
async function equipo() { const c = await caches.open("noticias-equipo"); const r = await c.match("/equipo"); return r ? r.text() : ""; }
