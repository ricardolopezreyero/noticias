// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Dos correos de bienvenida: el primero sale al entrar con la cuenta (para qué sirve), el segundo dos horas después (cómo se usa).

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const SITIO = "https://noticias.capitaltorreon.com";
const DE = "Noticias · CapitalTorreon <noticias@capitaltorreon.com>";
const ESPERA = 2 * 36e5;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const primerNombre = (n) => { const p = String(n || "").trim().split(/\s+/)[0] || ""; return p.length >= 2 && p.length <= 24 && /^\p{L}[\p{L}'’-]*$/u.test(p) ? p : ""; };

// RLR · el molde: fondo blanco, el ícono de Noticias, un solo botón y un pie corto
function molde({ previo, titulo, saludo, cuerpo, boton, liga }) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;color:#16181d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(previo)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td align="center" style="padding:32px 18px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding-bottom:26px"><a href="${SITIO}" style="text-decoration:none;color:#16181d"><img src="${SITIO}/icono-192.png" width="44" height="44" alt="Noticias" style="display:inline-block;vertical-align:middle;border-radius:11px;border:0"><span style="display:inline-block;vertical-align:middle;margin-left:11px;font-size:19px;font-weight:700;letter-spacing:-.01em">Noticias</span></a></td></tr>
<tr><td style="font-size:26px;line-height:1.25;font-weight:700;letter-spacing:-.02em;padding-bottom:16px">${esc(titulo)}</td></tr>
<tr><td style="font-size:16px;line-height:1.6;color:#2b2f37">${saludo ? `<p style="margin:0 0 14px">${esc(saludo)}</p>` : ""}${cuerpo}</td></tr>
<tr><td style="padding:26px 0 34px"><a href="${liga}" style="display:inline-block;background:#f7931a;color:#1a1203;text-decoration:none;font-weight:700;font-size:16px;padding:14px 26px;border-radius:12px">${esc(boton)}</a></td></tr>
<tr><td style="border-top:1px solid #e7e8ec;padding-top:16px;font-size:12.5px;line-height:1.55;color:#80858f">Te llegó porque entraste a <a href="${SITIO}" style="color:#80858f">noticias.capitaltorreon.com</a> con esta cuenta. Son solo dos correos de bienvenida; lo demás llega como aviso, cuando tú lo eliges.<br>CapitalTorreon</td></tr>
</table></td></tr></table></body></html>`;
}

const punto = (t, d) => `<tr><td valign="top" style="width:26px;padding:3px 0 12px;color:#f7931a;font-weight:700">—</td><td style="padding:0 0 12px"><strong style="color:#16181d">${t}</strong> ${d}</td></tr>`;
const paso = (n, t, d) => `<tr><td valign="top" style="width:34px;padding:0 0 16px"><span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:50%;background:#fff3e3;color:#a95c00;font-weight:700;font-size:13px">${n}</span></td><td style="padding:1px 0 16px"><strong style="color:#16181d">${t}</strong><br>${d}</td></tr>`;
const tabla = (filas) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 4px;font-size:16px;line-height:1.55;color:#2b2f37">${filas}</table>`;

// RLR · los dos correos
export function correoDe(n, nombre = "") {
  const p = primerNombre(nombre), saludo = p ? `Hola, ${p}:` : "Hola:";
  if (n === 1) {
    const titulo = "Tus noticias, sin ruido";
    return {
      asunto: titulo,
      html: molde({
        previo: "Solo lo que te importa, en minutos al día.", titulo, saludo, boton: "Abrir mis noticias", liga: SITIO + "/",
        cuerpo: `<p style="margin:0 0 16px">Ya tienes tu propio centro de noticias. Funciona al revés que los demás: no te enseña lo que junta más clics, te enseña lo que importa <em>para ti</em>.</p>`
          + tabla(punto("Decides más rápido.", "Lo esencial de cada noticia se lee en medio minuto, y llega a tiempo.")
            + punto("Sabes más de tu ramo.", "Lo que pasa en tu industria y en lo que te interesa llega primero, contado desde varios medios.")
            + punto("Lo demás se queda fuera.", "Sin anuncios y sin temas que no pediste. Cada noticia pasa por un filtro de calidad antes de llegar a ti."))
          + `<p style="margin:10px 0 0">Estar bien informado a tiempo se nota en tus decisiones, también en las de trabajo y de dinero. Y mientras más lo usas, mejor te conoce.</p>`,
      }),
      texto: `${saludo}\n\nYa tienes tu propio centro de noticias: no te enseña lo que junta más clics, te enseña lo que importa para ti.\n\n— Decides más rápido: lo esencial de cada noticia se lee en medio minuto.\n— Sabes más de tu ramo: lo de tu industria y tus intereses llega primero, desde varios medios.\n— Lo demás se queda fuera: sin anuncios ni temas que no pediste.\n\nAbrir mis noticias: ${SITIO}/\n`,
    };
  }
  const titulo = "Cómo sacarle todo a tus noticias";
  return {
    asunto: titulo,
    html: molde({
      previo: "Tres minutos y queda a tu medida.", titulo, saludo, boton: "Acomodar mis noticias", liga: SITIO + "/?ajustes=gustos",
      cuerpo: `<p style="margin:0 0 18px">Tres minutos y queda a tu medida:</p>`
        + tabla(paso(1, "Desliza.", "Arriba va lo que más te importa. Toca una noticia para leerla completa, o «Lo importante» para el resumen.")
          + paso(2, "Dile qué te gusta.", "En Ajustes, escríbelo o díctalo con el micrófono; agrega tus medios favoritos o sube un archivo. Con «Guardar» y «Menos así» afinas el resto.")
          + paso(3, "Sigue a personas.", "Agrega nombres y elige: aviso en el momento en que salen en una noticia, o juntas en tus avisos del día.")
          + paso(4, "Tus dos avisos.", "Uno en la mañana y otro en la noche, a la hora que elijas: la noticia que más te importa, con lo esencial. Puedes dejar solo uno."))
        + `<p style="margin:4px 0 0">Un tema puede volver cuando hay algo nuevo, contado desde otro ángulo. Lo repetido se queda fuera.</p>`,
    }),
    texto: `${saludo}\n\nTres minutos y queda a tu medida:\n\n1. Desliza: arriba va lo que más te importa.\n2. Dile qué te gusta: escríbelo o díctalo, agrega tus medios favoritos o sube un archivo.\n3. Sigue a personas: aviso en el momento o en tus avisos del día.\n4. Tus dos avisos: mañana y noche, a la hora que elijas, o solo uno.\n\nAcomodar mis noticias: ${SITIO}/?ajustes=gustos\n`,
  };
}

const secreto = async (x) => (typeof x === "string" ? x : x && typeof x.get === "function" ? await x.get().catch(() => "") : "");

async function mandar(env, para, n, nombre) {
  const c = correoDe(n, nombre);
  if (env.LOCAL === "1") { console.log("correo (local, no sale)", n, c.asunto); return true; }
  const llave = await secreto(env.RESEND_API_KEY);
  if (!llave) return false;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { authorization: "Bearer " + llave, "content-type": "application/json", "idempotency-key": `noticias-${n}-${para}`.slice(0, 250) },
    body: JSON.stringify({ from: DE, to: [para], subject: c.asunto, html: c.html, text: c.texto }), signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!r?.ok) console.warn("correo no salió", n, r?.status || 0);
  return !!r?.ok;
}

// RLR · al entrar con su cuenta por primera vez: se le da de alta y sale el primero
export async function bienvenida(env, quien, nombre = "") {
  if (!quien.cuenta || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(quien.correo || "")) return;
  const db = env.DB, ahora = Date.now();
  const r = await db.prepare("INSERT OR IGNORE INTO correos (quien, correo, nombre, paso, siguiente, creado) VALUES (?, ?, ?, 0, 0, ?)").bind(quien.id, quien.correo.toLowerCase(), String(nombre || "").slice(0, 80), ahora).run();
  if (!r.meta?.changes) return;
  const ok = await mandar(env, quien.correo.toLowerCase(), 1, nombre);
  await db.prepare("UPDATE correos SET paso = ?, siguiente = ? WHERE quien = ?").bind(ok ? 1 : 0, ok ? ahora + ESPERA : ahora + 15 * 60000, quien.id).run();
}

// La vuelta del reloj: el segundo a quien ya le tocan sus dos horas (y otra vez el primero si no había salido)
export async function correosPendientes(env, ahora = Date.now()) {
  const db = env.DB;
  const filas = (await db.prepare("SELECT quien, correo, nombre, paso FROM correos WHERE paso < 2 AND siguiente > 0 AND siguiente <= ? AND creado > ? LIMIT 20").bind(ahora, ahora - 3 * 864e5).all()).results;
  for (const f of filas) {
    const n = f.paso + 1, ok = await mandar(env, f.correo, n, f.nombre);
    await db.prepare("UPDATE correos SET paso = ?, siguiente = ? WHERE quien = ?").bind(ok ? n : f.paso, ok ? (n === 1 ? ahora + ESPERA : 0) : ahora + 30 * 60000, f.quien).run();
  }
  return filas.length;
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
