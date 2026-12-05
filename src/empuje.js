// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Avisos al teléfono y a la computadora: cifra el mensaje para ESE equipo y lo entrega por el servicio de su navegador.
// Estándares: RFC 8291 (cifrado aes128gcm) y RFC 8292 (firma del remitente). Sin dependencias.

const te = new TextEncoder();
const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const junta = (...p) => { const r = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { r.set(x, i); i += x.length; } return r; };

// Solo se entrega a los servicios de aviso de los navegadores; cualquier otra dirección se rechaza
const SERVICIOS = /^(fcm\.googleapis\.com|android\.googleapis\.com|jmt17\.google\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
export function puntoValido(u) {
  try { const x = new URL(u); return x.protocol === "https:" && !x.port && !x.username && SERVICIOS.test(x.hostname) && u.length < 1200; } catch { return false; }
}
export const subValida = (s) => !!s && puntoValido(s.endpoint) && typeof s.keys?.p256dh === "string" && typeof s.keys?.auth === "string"
  && (() => { try { return deB64u(s.keys.p256dh).length === 65 && deB64u(s.keys.auth).length === 16; } catch { return false; } })();

async function hkdf(sal, ikm, info, bytes) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, bytes * 8));
}

// RLR · cifra el texto para el equipo dueño de (p256dh, auth). `fijo` solo se usa para comprobar contra el ejemplo del estándar.
export async function cifrar(texto, p256dh, auth, fijo = null) {
  const suya = deB64u(p256dh), secreto = deB64u(auth);
  const par = fijo?.par || await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const mia = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const llaveSuya = await crypto.subtle.importKey("raw", suya, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: llaveSuya }, par.privateKey, 256));
  const ikm = await hkdf(secreto, comun, junta(te.encode("WebPush: info\0"), suya, mia), 32);
  const sal = fijo?.sal || crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(sal, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const llave = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, llave, junta(te.encode(texto), Uint8Array.of(2))));
  return junta(sal, Uint8Array.of(0, 0, 16, 0), Uint8Array.of(mia.length), mia, cifrado);
}

// La firma del remitente: dice quién manda, a qué servicio y hasta cuándo vale
let firmas = new Map();
async function firma(origen, publica, privada, quien) {
  const ahora = Math.floor(Date.now() / 1000), ya = firmas.get(origen);
  if (ya && ya.vence > ahora + 600) return ya.t;
  const p = deB64u(publica);
  const llave = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: b64u(p.slice(1, 33)), y: b64u(p.slice(33, 65)), d: privada, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const vence = ahora + 12 * 3600;
  const cuerpo = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." + b64u(te.encode(JSON.stringify({ aud: origen, exp: vence, sub: quien })));
  const t = cuerpo + "." + b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, llave, te.encode(cuerpo)));
  if (firmas.size > 20) firmas = new Map();
  firmas.set(origen, { t, vence });
  return t;
}

// RLR · entrega un aviso a un equipo. Devuelve { ok, estado, baja } — baja: ese equipo ya no existe y hay que olvidarlo.
export async function enviar(llaves, equipo, aviso, o = {}) {
  if (!llaves?.publica || !llaves?.privada || !puntoValido(equipo.punto)) return { ok: false, estado: 0, baja: !puntoValido(equipo.punto) };
  try {
    const cuerpo = await cifrar(JSON.stringify(aviso), equipo.p256dh, equipo.auth);
    const cab = {
      authorization: `vapid t=${await firma(new URL(equipo.punto).origin, llaves.publica, llaves.privada, llaves.quien)}, k=${llaves.publica}`,
      "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(o.vigencia || 43200), urgency: o.urgente ? "high" : "normal",
    };
    if (o.tema) cab.topic = String(o.tema).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32);
    const r = await fetch(equipo.punto, { method: "POST", headers: cab, body: cuerpo, redirect: "manual", signal: AbortSignal.timeout(9000) });
    if (!(r.status >= 200 && r.status < 300)) console.warn("aviso no entregado", new URL(equipo.punto).hostname, r.status, (await r.text().catch(() => "")).slice(0, 200));
    return { ok: r.status >= 200 && r.status < 300, estado: r.status, baja: r.status === 404 || r.status === 410 };
  } catch (e) { return { ok: false, estado: 0, baja: false, error: String(e?.message || e).slice(0, 120) }; }
}

const secreto = async (x) => (typeof x === "string" ? x : x && typeof x.get === "function" ? await x.get().catch(() => "") : "");
export async function llavesDe(env) {
  return { publica: env.VAPID_PUBLICA_LOCAL || env.VAPID_PUBLICA || "", privada: (env.VAPID_PRIVADA_LOCAL || (await secreto(env.VAPID_PRIVADA))).trim(), quien: "https://noticias.capitaltorreon.com" };
}

// RLR · a todos los equipos de una persona; los que ya no existen se dan de baja solos
export async function avisarA(env, llaves, quien, aviso, o = {}) {
  const db = env.DB, ahora = Date.now();
  const equipos = (await db.prepare("SELECT punto, p256dh, auth FROM dispositivos WHERE quien = ? ORDER BY usado DESC LIMIT 8").bind(quien).all()).results;
  if (!equipos.length) return { enviados: 0, equipos: 0 };
  const r = await Promise.all(equipos.map((e) => enviar(llaves, e, aviso, o)));
  const ordenes = [];
  r.forEach((x, i) => {
    if (x.ok) ordenes.push(db.prepare("UPDATE dispositivos SET usado = ?, fallos = 0 WHERE punto = ?").bind(ahora, equipos[i].punto));
    else if (x.baja) ordenes.push(db.prepare("DELETE FROM dispositivos WHERE punto = ?").bind(equipos[i].punto));
    else ordenes.push(db.prepare("UPDATE dispositivos SET fallos = fallos + 1 WHERE punto = ?").bind(equipos[i].punto));
  });
  if (ordenes.length) await db.batch(ordenes);
  return { enviados: r.filter((x) => x.ok).length, equipos: equipos.length, estados: r.map((x) => x.estado) };
}
