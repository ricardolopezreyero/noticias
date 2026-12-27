// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Tres correos de bienvenida: al entrar con la cuenta (los beneficios, cada uno en su sección, y una sola cosa por hacer), al día siguiente a las 3:33 de la tarde
// (tres noticias suyas, por qué importan y cómo afinarlas) y al otro día a las 3:33 (lo que hay más a fondo). La hora es la de cada persona.

import { relojDe } from "./avisos.js";
import { ligaNoticia } from "./sitios.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
export const SITIO = "https://noticias.capitaltorreon.com";
const DE = "Noticias · CapitalTorreon <noticias@capitaltorreon.com>";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const primerNombre = (n) => { const p = String(n || "").trim().split(/\s+/)[0] || ""; return p.length >= 2 && p.length <= 24 && /^\p{L}[\p{L}'’-]*$/u.test(p) ? p : ""; };

// RLR · el molde: fondo blanco, el ícono de Noticias, un solo botón y un pie corto
export function molde({ previo, titulo, saludo, cuerpo, boton, liga, n = 0, ficha = "", grande = false, bajoBoton = "", pie = "" }) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;color:#16181d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(previo)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td align="center" style="padding:32px 18px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding-bottom:26px"><a href="${SITIO}" style="text-decoration:none;color:#16181d"><img src="${SITIO}/icono-192.png" width="44" height="44" alt="Noticias" style="display:inline-block;vertical-align:middle;border-radius:11px;border:0"><span style="display:inline-block;vertical-align:middle;margin-left:11px;font-size:19px;font-weight:700;letter-spacing:-.01em">Noticias</span></a></td></tr>
<tr><td style="font-size:${grande ? "32px;line-height:1.15;font-weight:800;letter-spacing:-.03em;padding-bottom:12px" : "26px;line-height:1.25;font-weight:700;letter-spacing:-.02em;padding-bottom:16px"}">${esc(titulo)}</td></tr>
<tr><td style="font-size:16px;line-height:1.6;color:#2b2f37">${saludo ? `<p style="margin:0 0 14px">${esc(saludo)}</p>` : ""}${cuerpo}</td></tr>
<tr><td style="padding:26px 0 34px"><a href="${liga}" style="display:inline-block;background:#f7931a;color:#1a1203;text-decoration:none;font-weight:700;font-size:16px;padding:14px 26px;border-radius:12px">${esc(boton)}</a>${bajoBoton ? `<div style="font-size:14px;color:#6b7079;padding-top:10px">${esc(bajoBoton)}</div>` : ""}</td></tr>
<tr><td style="border-top:1px solid #e7e8ec;padding-top:16px;font-size:12.5px;line-height:1.55;color:#80858f">${pie || `Te llegó porque entraste a <a href="${SITIO}" style="color:#80858f">noticias.capitaltorreon.com</a> con esta cuenta. ${n >= 3 ? "Es el último de los tres correos de bienvenida." : `Es el ${n === 2 ? "segundo" : "primero"} de tres correos de bienvenida.${ficha ? ` <a href="${SITIO}/correos/${ficha}" style="color:#80858f">No recibir los que faltan</a>.` : ""}`}<br>CapitalTorreon`}</td></tr>
</table></td></tr></table></body></html>`;
}

export const tabla = (filas) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 4px;font-size:16px;line-height:1.55;color:#2b2f37">${filas}</table>`;
// RLR · una sección: lo importante en grande y negritas, y una sola línea que lo explica. La primera va en naranja suave: es el beneficio principal
const seccion = (t, d, fuerte = false) => `<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${fuerte ? "#ffeeda" : "#f5f6f8"};border-radius:16px;padding:19px 20px 18px"><div style="font-size:${fuerte ? 24 : 21}px;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:#16181d">${t}</div><div style="font-size:16px;line-height:1.45;color:#444a54;padding-top:6px">${d}</div></td></tr></table></td></tr>`;
const lugar = (t, d, u, ver) => `<tr><td style="border-top:1px solid #e7e8ec;padding:16px 0"><a href="${SITIO}${u}" style="color:#16181d;text-decoration:none;font-weight:700;font-size:17px">${t}</a><br>${d}<br><a href="${SITIO}${u}" style="color:#a95c00;font-weight:600;text-decoration:none">${ver} →</a></td></tr>`;
// RLR · una noticia: foto a lo ancho en la primera; en todas, el titular en grande y por qué importa
const noticia = (x, i) => {
  const u = SITIO + x.u, ancha = i === 0 && x.foto, foto = (w, h, css) => `<a href="${u}"><img src="${SITIO}/foto/${x.id}" width="${w}" height="${h}" alt="" style="display:block;object-fit:cover;border:0;background:#f1f2f5;${css}"></a>`;
  const texto = `${x.por ? `<div style="font-size:13px;line-height:1.35;font-weight:700;color:#a95c00;padding-bottom:5px">${esc(x.por)}</div>` : ""}<a href="${u}" style="display:block;color:#16181d;text-decoration:none;font-weight:800;font-size:${ancha ? 23 : 19}px;line-height:1.24;letter-spacing:-.015em">${esc(x.t)}</a><div style="font-size:13px;color:#80858f;padding-top:5px">${esc(x.f)}</div>`;
  const porque = x.porque ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px"><tr><td style="background:#f5f6f8;border-radius:12px;padding:12px 15px;font-size:15.5px;line-height:1.45;color:#444a54"><strong style="color:#16181d">Por qué importa.</strong> ${esc(x.porque)}</td></tr></table>` : "";
  return `<tr><td style="padding:${i ? "22px" : "4px"} 0 22px;${i ? "border-top:1px solid #e7e8ec" : ""}">${ancha ? foto(560, 292, "width:100%;height:auto;aspect-ratio:560/292;border-radius:16px;margin-bottom:14px") + texto
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td valign="top">${texto}</td>${x.foto ? `<td valign="top" align="right" width="110" style="width:110px;padding-left:14px">${foto(96, 96, "width:96px;height:96px;margin-left:auto;border-radius:12px")}</td>` : ""}</tr></table>`}${porque}</td></tr>`;
};
export const p = (html, m = "0 0 16px") => `<p style="margin:${m}">${html}</p>`;

// «Por qué importa», entero: si venía cortado, hasta donde se entiende
export function porqueDe(importante) {
  let q = ""; try { q = String((typeof importante === "string" ? JSON.parse(importante) : importante)?.porque || "").trim(); } catch {}
  if (/(…|\.\.\.)$/.test(q)) q = q.includes(",") ? q.slice(0, q.lastIndexOf(",")) + "." : "";
  return q.length >= 30 && q.length <= 260 ? q : "";
}

// RLR · los tres correos. d = lo que se sabe de la persona ese día: { propio, notas, paper, unicornio }; sin nada de eso, también se entienden
export const CORREOS = 3;
export function correoDe(n, nombre = "", d = {}) {
  const pn = primerNombre(nombre), saludo = pn ? `Hola, ${pn}:` : "Hola:";
  if (n === 1) {
    const titulo = "Noticias que te ayudan a ganar más", boton = d.propio ? "Abrir mis noticias" : "Decir qué me gusta", liga = SITIO + (d.propio ? "/" : "/?bienvenida=1");
    const intro = "Tu cuenta ya está lista. Esto es lo que vas a tener todos los días:", bajo = d.propio ? "Ya sabemos qué te gusta: tus noticias te están esperando." : "Son tres preguntas y toma un minuto.";
    const beneficios = [
      ["Oportunidades de negocio, a tiempo", "Un cliente nuevo, un buen trato o un error que te ahorras: todo empieza por enterarte."],
      ["Solo lo que te sirve a ti", "Tu industria, tu ciudad y tus temas, escogidos entre cientos de medios de México y del mundo."],
      ["Al día en cinco minutos", "Qué pasó y por qué importa. Sin anuncios y sin repetidas."],
      ["Quién crece y quién invierte", "Las empresas que ya valen mil millones de dólares y los fondos que ponen el dinero."]];
    return {
      asunto: "Tu cuenta de Noticias está lista", boton, liga,
      html: molde({ n, ficha: d.ficha, grande: true, bajoBoton: bajo, previo: beneficios.slice(0, 3).map((x) => x[0]).join(" · "), titulo, saludo: "", boton, liga,
        cuerpo: p(`${saludo.replace(/:$/, ".")} ${intro}`, "0 0 18px") + tabla(beneficios.map((x, i) => seccion(x[0], x[1], i === 0)).join("")) }),
      texto: `${titulo.toUpperCase()}\n\n${saludo.replace(/:$/, ".")} ${intro}\n\n${beneficios.map((x) => x[0].toUpperCase() + "\n" + x[1]).join("\n\n")}\n\n${boton}: ${liga}\n${bajo}\n`,
    };
  }
  if (n === 2) {
    const notas = d.notas || [], hay = notas.length > 0, cuantas = ["", "Una noticia", "Dos noticias", "Tres noticias"][notas.length] || "";
    const titulo = !hay ? "Haz que tus noticias atinen más" : d.propio ? `${cuantas} para ti, hoy` : `${cuantas} que vale${notas.length === 1 ? "" : "n"} tu tiempo hoy`;
    const boton = d.propio || !hay ? "Ver todas mis noticias" : "Decir qué me gusta", liga = SITIO + (d.propio || !hay ? "/" + (hay ? "?hoy=" + notas.map((x) => x.id).join(".") : "") : "/?bienvenida=1");
    const intro = !hay ? "Tres toques y te conoce mejor." : d.propio ? "De todo lo que salió, esto es lo que más tiene que ver contigo." : "Todavía no sabemos qué te gusta, así que esto es lo mejor que salió para todos.";
    const afinar = [
      ["♥\uFE0E Guarda la que te sirva", "Te va a salir más de lo que se le parece."],
      ["✕\uFE0E Quita la que no", "Deja de salir, y lo parecido baja."],
      ["★\uFE0E Escoge tus medios", `<a href="${SITIO}/?bienvenida=medios" style="color:#a95c00;font-weight:600">Marca los que más lees</a> y se revisan primero.`]];
    return {
      asunto: titulo, boton, liga,
      html: molde({ n, ficha: d.ficha, grande: true, previo: notas[0]?.t || intro, titulo, saludo: "", boton, liga,
        cuerpo: p(`${saludo.replace(/:$/, ".")} ${intro}`, "0 0 18px") + (hay ? tabla(notas.map(noticia).join("")) + `<div style="border-top:1px solid #e7e8ec;padding:26px 0 14px;font-size:24px;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:#16181d">Mañana puede atinar más</div>` : "")
          + tabla(afinar.map((x) => seccion(x[0], x[1])).join("")) }),
      texto: `${titulo.toUpperCase()}\n\n${saludo.replace(/:$/, ".")} ${intro}\n\n${hay ? notas.map((x) => `${x.t} (${x.f})\n${x.porque ? "Por qué importa: " + x.porque + "\n" : ""}${SITIO}${x.u}`).join("\n\n") + "\n\nMAÑANA PUEDE ATINAR MÁS\n" : ""}♥ Guarda la que te sirva: te va a salir más de lo que se le parece.\n✕ Quita la que no: deja de salir, y lo parecido baja.\n★ Escoge tus medios: ${SITIO}/?bienvenida=medios\n\n${boton}: ${liga}\n`,
    };
  }
  const titulo = "Lo que hay más a fondo", boton = "Abrir mis noticias", liga = SITIO + "/";
  return {
    asunto: "Lo que hay más a fondo en Noticias", boton, liga,
    html: molde({
      n, ficha: d.ficha, previo: "Quién está creciendo, dónde está el dinero y qué viene en la ciencia.", titulo, saludo, boton, liga,
      cuerpo: p("Tus noticias son la entrada. Lo que más sirve para trabajar y hacer negocio está un paso más adentro:")
        + tabla(lugar("Unicornios", "Las empresas que acaban de llegar a valer mil millones de dólares, qué venden y quién les invirtió." + (d.unicornio ? ` La más reciente: <strong style="color:#16181d">${esc(d.unicornio.empresa)}</strong>.` : ""), "/unicornios", "Ver quién está creciendo")
          + lugar("Capital", "Qué fondos están invirtiendo, en qué empresas y con cuánto.", "/capital", "Ver dónde está el dinero")
          + lugar("Papers", "La ciencia nueva, explicada en español y sin rodeos." + (d.paper ? ` Hoy: «${esc(d.paper.titulo)}».` : ""), "/papers", "Ver lo que viene")
          + lugar("Personas", "Sigue a un cliente, a un competidor o a quien admires y te avisamos cuando salga en una noticia.", "/?ajustes=personas", "Seguir a alguien")
          + lugar("Tu inteligencia artificial", "Si ya usas una, conéctala y pídele tus noticias ahí mismo.", "/agentes", "Conectarla"))
        + p("<strong style=\"color:#16181d\">Una rutina sencilla:</strong> cinco minutos en la mañana con lo de arriba, y guarda en Favoritas lo que quieras platicar con tu equipo o con un cliente.", "8px 0 0")
        + p("<strong style=\"color:#16181d\">Y cada sábado a las 9:33 a. m.</strong> te llegan aquí tus 7 mejores noticias de la semana.", "14px 0 0"),
    }),
    texto: `${saludo}\n\nLo que más sirve para trabajar y hacer negocio está un paso más adentro:\n\n— Unicornios: quién está creciendo. ${SITIO}/unicornios\n— Capital: qué fondos están invirtiendo y en qué. ${SITIO}/capital\n— Papers: la ciencia nueva, explicada en español. ${SITIO}/papers\n— Personas: sigue a un cliente o a un competidor. ${SITIO}/?ajustes=personas\n— Tu inteligencia artificial: conéctala. ${SITIO}/agentes\n\nUna rutina sencilla: cinco minutos en la mañana, y guarda en Favoritas lo que quieras platicar.\n\nY cada sábado a las 9:33 a. m. te llegan aquí tus 7 mejores noticias de la semana.\n\n${boton}: ${liga}\n`,
  };
}

const secreto = async (x) => (typeof x === "string" ? x : x && typeof x.get === "function" ? await x.get().catch(() => "") : "");
const TARDE = 15 * 60 + 33, ZONA = "America/Monterrey";   // las 3:33 de la tarde, en la hora de cada quien
export const zonaBuena = (z) => { try { new Intl.DateTimeFormat("en", { timeZone: z }); return z || ZONA; } catch { return ZONA; } };

// RLR · el siguiente día a las 3:33 de la tarde en su zona (aunque esa noche cambie el horario)
export function manana333(zona, ahora) {
  const t = Math.floor(ahora / 60000) * 60000 + (1440 - relojDe(zona, ahora).min + TARDE) * 60000;
  return t + (TARDE - relojDe(zona, t).min) * 60000;
}

async function mandar(env, f, n, d) {
  const c = correoDe(n, f.nombre, { ...d, ficha: f.ficha });
  if (env.LOCAL === "1") { console.log("correo (local, no sale)", n, c.asunto); return true; }
  const llave = await secreto(env.RESEND_API_KEY);
  if (!llave) return false;
  const baja = `${SITIO}/correos/${f.ficha}`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { authorization: "Bearer " + llave, "content-type": "application/json", "idempotency-key": `noticias-b${n}-${f.ficha}` },
    body: JSON.stringify({ from: DE, to: [f.correo], subject: c.asunto, html: c.html, text: c.texto + (n < CORREOS ? `\nNo recibir los que faltan: ${baja}\n` : ""), headers: { "List-Unsubscribe": `<${baja}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }), signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!r?.ok) console.warn("correo no salió", n, r?.status || 0);
  return !!r?.ok;
}

// RLR · lo de ese día para ese correo. Si algo falla, el correo sale igual, sin esa parte
async function loDeHoy(env, quien, n, armarFeed, ahora) {
  const db = env.DB, per = await db.prepare("SELECT gustos, perfil FROM personas WHERE quien = ?").bind(quien).first().catch(() => null), propio = !!per?.gustos;
  if (n === 2 && armarFeed) {
    let perfil = null; try { perfil = JSON.parse(per?.perfil || "null"); } catch {}
    const r = await armarFeed(env, { id: quien, cuenta: true }, propio, perfil, { tono: "buena,neutra", temas: [], t0: ahora, desde: 0, n: 60, guardadas: false, porDia: true }).catch((e) => { console.warn("correo: feed", e?.message || e); return null; });
    // «Hoy» es hoy: de las últimas 30 horas, y que el titular no hable de un mes que ya pasó
    const [anio, mes] = relojDe(ZONA, ahora).dia.split("-").map(Number), MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    const vieja = (s) => { const m = String(s).toLowerCase().match(/\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+(?:de\s+|del\s+)?(20\d\d)\b/); return !!m && Number(m[2]) * 12 + MESES.indexOf(m[1]) < anio * 12 + mes - 2; };
    const todas = (r?.fichas || []).filter((x) => x.t && !x.visto && x.p > ahora - 30 * 36e5 && !vieja(x.t));
    // «Para ti»: primero lo que toca uno de sus intereses; lo grande del mundo se queda para el feed
    const suyas = propio ? todas.filter((x) => x.por && !x.mundo) : [], buenas = suyas.length >= 3 ? suyas : todas, porques = new Map();
    if (buenas.length) for (const x of (await db.prepare(`SELECT id, importante FROM articulos WHERE id IN (${buenas.map(() => "?").join(",")})`).bind(...buenas.map((x) => x.id)).all().catch(() => ({ results: [] }))).results) {
      const q = porqueDe(x.importante); if (q) porques.set(x.id, q);
    }
    // Primero las que explican por qué importan y traen foto, en el orden de su feed; y abre la que toca su bolsillo, si hay
    const NEGOCIO = ["negocios", "ia", "tecnologia", "energia", "bitcoin"], vale = (x) => (porques.has(x.id) ? 2 : 0) + (x.foto ? 1 : 0);
    const orden = [...buenas].sort((a, b) => vale(b) - vale(a)), abre = orden.find((x) => NEGOCIO.includes(x.tema) && vale(x) === 3), tres = (abre ? [abre, ...orden.filter((x) => x !== abre)] : orden).slice(0, 3);
    return { propio, notas: tres.map((x) => ({ id: x.id, porque: porques.get(x.id) || "", t: x.t, f: x.f, foto: !!x.foto, por: propio && x.por && x.por.length <= 42 ? x.por : "", u: ligaNoticia({ id: x.id, titulo: x.t }) })) };
  }
  if (n === 3) {
    const [paper, unicornio] = await Promise.all([
      db.prepare("SELECT titulo FROM papers WHERE canal = 'top' AND estado = 'listo' AND dia = (SELECT MAX(dia) FROM papers_dias WHERE estado = 'listo') AND length(titulo) BETWEEN 20 AND 110 ORDER BY orden LIMIT 1").first().catch(() => null),
      db.prepare("SELECT empresa FROM unicornios WHERE estado = 'listo' ORDER BY fecha DESC LIMIT 1").first().catch(() => null)]);
    return { propio, paper, unicornio };
  }
  return { propio };
}

// RLR · al entrar con su cuenta por primera vez: se le da de alta y sale el primero; los otros dos, a las 3:33 de los dos días siguientes
export async function bienvenida(env, quien, nombre = "", zona = "") {
  if (!quien.cuenta || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(quien.correo || "")) return;
  const db = env.DB, ahora = Date.now(), z = zonaBuena(zona), ficha = crypto.randomUUID().replace(/-/g, "");
  const f = { quien: quien.id, correo: quien.correo.toLowerCase(), nombre: String(nombre || "").slice(0, 80), ficha };
  const r = await db.prepare("INSERT OR IGNORE INTO correos (quien, correo, nombre, paso, siguiente, creado, zona, ficha) VALUES (?, ?, ?, 0, 0, ?, ?, ?)").bind(f.quien, f.correo, f.nombre, ahora, z, ficha).run();
  if (!r.meta?.changes) return;
  const ok = await mandar(env, f, 1, await loDeHoy(env, f.quien, 1));
  await db.prepare("UPDATE correos SET paso = ?, siguiente = ? WHERE quien = ? AND paso = 0").bind(ok ? 1 : 0, ok ? manana333(z, ahora) : ahora + 15 * 60000, f.quien).run();
}

// RLR · cada minuto: a quien ya le tocan sus 3:33 (o a quien no le había salido el anterior)
export async function correosPendientes(env, armarFeed, ahora = Date.now()) {
  const db = env.DB;
  const filas = (await db.prepare("SELECT quien, correo, nombre, paso, siguiente, zona, ficha FROM correos WHERE paso < ? AND siguiente > 0 AND siguiente <= ? AND creado > ? AND ficha IS NOT NULL ORDER BY siguiente LIMIT 20").bind(CORREOS, ahora, ahora - 6 * 864e5).all()).results;
  await Promise.all(filas.map(async (f) => {
    // Se aparta primero: si otra vuelta llega al mismo tiempo, no lo manda dos veces
    const mio = await db.prepare("UPDATE correos SET siguiente = ? WHERE quien = ? AND siguiente = ?").bind(ahora + 15 * 60000, f.quien, f.siguiente).run();
    if (!mio.meta?.changes) return;
    const n = f.paso + 1, ok = await mandar(env, f, n, await loDeHoy(env, f.quien, n, armarFeed, ahora));
    if (ok) await db.prepare("UPDATE correos SET paso = ?, siguiente = ? WHERE quien = ? AND paso = ?").bind(n, n < CORREOS ? manana333(zonaBuena(f.zona), ahora) : 0, f.quien, f.paso).run();
  }));
  return filas.length;
}

// RLR · mandar uno ya armado { asunto, html, texto, baja }. La llave evita que salga dos veces
export async function enviarCorreo(env, a, c, llave) {
  if (env.LOCAL === "1") { console.log("correo (local, no sale)", c.asunto); return true; }
  const k = await secreto(env.RESEND_API_KEY); if (!k) return false;
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + k, "content-type": "application/json", "idempotency-key": llave.slice(0, 250) },
    body: JSON.stringify({ from: DE, to: [a], subject: c.asunto, html: c.html, text: c.texto, headers: { "List-Unsubscribe": `<${c.baja}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }), signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (!r?.ok) { console.warn("correo no salió", llave.slice(0, 24), r?.status || 0); return false; }
  return (await r.json().catch(() => null))?.id || true;   // su número de envío, para saber después si llegó
}

export const paginaCorreos = (titulo, cuerpo) => `<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo} · Noticias</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff;color:#16181d;font:17px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}main{max-width:420px;padding:32px 24px;text-align:center}h1{font-size:25px;line-height:1.25;margin:18px 0 8px}p{color:#50565f;margin:0 0 22px}form{margin:0 0 14px}button,a.b{display:inline-block;min-height:48px;box-sizing:border-box;padding:12px 26px;border:0;border-radius:12px;background:#f7931a;color:#1a1203;font:700 16px/24px inherit;font-family:inherit;text-decoration:none;cursor:pointer}button.s{background:#f1f2f5;color:#16181d}a.t{color:#50565f}</style></head><body><main><img src="/icono-192.png" width="56" height="56" alt="">${cuerpo}</main></body></html>`;

// RLR · dejar de recibir: la liga del pie abre esta página; el botón (o el propio correo, con un toque) lo confirma.
// /correos/<ficha> = los de bienvenida que faltan · /correos/semanal/<ficha> = el de los sábados (y ahí mismo se vuelve a prender)
export async function sitioCorreos(req, env, url) {
  const [, sem, ficha] = url.pathname.match(/^\/correos\/(semanal\/)?([0-9a-f]{32})\/?$/) || [], cab = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'" };
  const f = ficha ? await env.DB.prepare("SELECT paso, semanal FROM correos WHERE ficha = ?").bind(ficha).first() : null, post = req.method === "POST";
  if (!f) return new Response(null, { status: 302, headers: { location: "/" } });
  const abrir = `<a class="b" href="/">Abrir mis noticias</a>`;
  if (sem) {
    const prende = url.searchParams.get("alta") === "1";
    if (post) { await env.DB.prepare("UPDATE correos SET semanal = ?, sabado = 0 WHERE ficha = ?").bind(prende ? 1 : 0, ficha).run(); f.semanal = prende ? 1 : 0; }
    return new Response(paginaCorreos("Correo semanal", !f.semanal
      ? `<h1>Listo, ya no te llega</h1><p>Tu cuenta y tus noticias siguen igual. Si lo extrañas, lo prendes aquí o en Ajustes.</p><form method="post" action="/correos/semanal/${ficha}?alta=1"><button class="s">Volver a recibirlo</button></form>${abrir}`
      : post ? `<h1>Listo, te sigue llegando</h1><p>Tus 7 mejores noticias de la semana, cada sábado a las 9:33 a. m.</p>${abrir}`
      : `<h1>¿Dejar de recibir el correo semanal?</h1><p>Es uno a la semana, con tus 7 mejores noticias. Lo puedes volver a prender cuando quieras.</p><form method="post" action="/correos/semanal/${ficha}"><button>Dejar de recibirlo</button></form><a class="t" href="/">Mejor me lo quedo</a>`), { headers: cab });
  }
  const listo = post || f.paso >= CORREOS;
  if (post) await env.DB.prepare("UPDATE correos SET paso = ?, siguiente = 0 WHERE ficha = ?").bind(CORREOS, ficha).run();
  return new Response(paginaCorreos("Correos de bienvenida", listo
    ? `<h1>Listo, no te llegan más</h1><p>Tu cuenta sigue igual y tus noticias te esperan cuando quieras.${f.semanal ? ` Solo te queda el de los sábados, con tus 7 mejores de la semana; <a class="t" href="/correos/semanal/${ficha}">también se puede quitar</a>.` : ""}</p>${abrir}`
    : `<h1>¿Ya no quieres los que faltan?</h1><p>Son solo tres correos de bienvenida. Tu cuenta y tus avisos no cambian.</p><form method="post"><button>No recibir los que faltan</button></form>`), { headers: cab });
}

// RLR · el resumen de lo que sigue, por correo: solo a quien tiene cuenta y no recibió el aviso en ningún equipo
export async function correoResumen(env, quien, asunto, secciones, id) {
  const f = await env.DB.prepare("SELECT correo, nombre FROM correos WHERE quien = ?").bind(quien).first().catch(() => null);
  if (!f?.correo) return false;
  const nombre = primerNombre(f.nombre);
  const cuerpo = secciones.map((x) => `<p style="margin:18px 0 6px;font-weight:700;color:#16181d"><a href="${SITIO}${x.u}" style="color:#16181d">${esc(x.nombre)}</a> <span style="color:#80858f;font-weight:400">· ${x.n >= 10 ? "10+" : x.n} ${x.n === 1 ? "nueva" : "nuevas"}</span></p>` +
    tabla(x.notas.slice(0, 5).map((y) => `<tr><td valign="top" style="width:18px;padding:2px 0 8px;color:#f7931a">•</td><td style="padding:0 0 8px"><a href="${y.u.startsWith("http") ? y.u : SITIO + y.u}" style="color:#2b2f37">${esc(y.t)}</a></td></tr>`).join(""))).join("");
  const html = molde({ previo: secciones.map((x) => x.nombre).join(" · "), titulo: asunto, saludo: nombre ? `Hola, ${nombre}:` : "", cuerpo: `<p style="margin:0">Esto es lo nuevo de lo que sigues.</p>${cuerpo}`, boton: "Ver todo lo nuevo", liga: SITIO + "/notificaciones?desde=correo" })
    .replace(/Te llegó porque[\s\S]*?<\/td>/, `Te llegó porque pediste que te avisáramos y no tienes los avisos activados en ningún equipo. Cambia el ritmo o quítalo en <a href="${SITIO}/notificaciones" style="color:#80858f">Notificaciones</a>.</td>`);
  const texto = asunto + "\n\n" + secciones.map((x) => x.nombre + "\n" + x.notas.slice(0, 5).map((y) => "- " + y.t).join("\n")).join("\n\n") + "\n\n" + SITIO + "/notificaciones";
  if (env.LOCAL === "1") { console.log("correo resumen (local)", asunto); return true; }
  const llave = await secreto(env.RESEND_API_KEY); if (!llave) return false;
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + llave, "content-type": "application/json", "idempotency-key": ("noticias-sigo-" + id).slice(0, 250) },
    body: JSON.stringify({ from: DE, to: [f.correo], subject: asunto, html, text: texto }), signal: AbortSignal.timeout(10000) }).catch(() => null);
  return !!r?.ok;
}
