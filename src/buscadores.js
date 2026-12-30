// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Avisar a los buscadores (IndexNow: Bing, Yandex, Seznam, Naver…) de cada página nueva o mejorada, en cuanto queda lista.
// De 2,000 en 2,000 cada media hora (con miles de golpe responde 429). Bing reparte el aviso a los demás.
// Google no usa IndexNow: a Google le llegan por el mapa del sitio (con su fecha de cambio) y Search Console.
// (lista negativa = quedó sin foto o sin firma, pero con lo importante: también cuenta)
// La llave de IndexNow es pública por diseño: vive también en /<llave>.txt para que comprueben que el sitio es nuestro.
import { ligaNoticia, visibleHasta } from "./sitios.js";
import { REPARTIDORES } from "./abierto.js";
import { SI_INDEXA } from "./indexa.js";

const LLAVE = "00b7e31c5c5d514e45fa1675d0c5b723", BASE = "https://noticias.capitaltorreon.com", HOST = "noticias.capitaltorreon.com", TOPE = 1800;

const INDEXNOW = ["https://www.bing.com/indexnow", "https://yandex.com/indexnow", "https://search.seznam.cz/indexnow", "https://searchadvisor.naver.com/indexnow", "https://indexnow.yep.com/indexnow", "https://internetarchive.indexnow.org/indexnow", "https://indexnow.amazonbot.amazon/indexnow"];
const FIJAS_V = 13, FIJAS = ["/", "/api", "/empresas", "/historias", "/dia", "/agenda", "/semana", "/2026", "/coahuila-2026", "/empresas-nuevas-torreon/2026", "/personas", "/datos", "/insertar", "/como-lo-hacemos", "/cruces", "/paises", "/papers", "/unicornios", "/unicornios/monitor", "/unicornios/reportes", "/capital", "/temas", "/medios", "/reporteros", "/monitor", "/manifiesto", "/manifiesto/ia", "/agentes", "/agentes/codigo", "/llms.txt", "/llms-full.txt"];
async function ultimo(env, que) { return (await env.DB.prepare("SELECT t FROM avisos_buscadores WHERE que = ?").bind(que).first().catch(() => null))?.t || 0; }
const guardar = (env, que, t) => env.DB.prepare("INSERT INTO avisos_buscadores (que, t) VALUES (?, ?) ON CONFLICT(que) DO UPDATE SET t = excluded.t").bind(que, t);

export async function avisarBuscadores(env) {
  const [tn, tp, tu, th] = await Promise.all([ultimo(env, "noticias"), ultimo(env, "papers"), ultimo(env, "unicornios"), ultimo(env, "historias")]);
  const [ns, ps, us, hs, cs] = await Promise.all([
    env.DB.prepare("SELECT a.id, a.titulo, a.titulo_orig, ABS(a.lista) AS lista FROM articulos a WHERE ABS(a.lista) > ? AND a.titulo IS NOT NULL AND a.importante IS NOT NULL AND " + SI_INDEXA + " ORDER BY ABS(a.lista) LIMIT ?").bind(tn, TOPE).all().then((x) => x.results),
    env.DB.prepare("SELECT id, listo FROM papers WHERE estado = 'listo' AND listo > ? AND dia <= ? ORDER BY listo LIMIT 200").bind(tp, visibleHasta()).all().then((x) => x.results),
    env.DB.prepare("SELECT id, listo FROM unicornios WHERE estado = 'listo' AND listo > ? ORDER BY listo LIMIT 900").bind(tu).all().then((x) => x.results).catch(() => []),
    env.DB.prepare("SELECT slug, cambiada FROM historias_sitio WHERE estado = 'lista' AND cambiada > ? ORDER BY cambiada LIMIT 300").bind(th).all().then((x) => x.results).catch(() => []),   // las historias nuevas y las que se volvieron a escribir
    // Todo lo demás que ya merece página (medios, reporteros, temas, universidades, autores, sectores, países, inversionistas): cruces_motor.js las apunta
    env.DB.prepare("SELECT u FROM cruces_paginas WHERE avisada IS NULL ORDER BY creada LIMIT 700").all().then((x) => x.results.map((y) => y.u)).catch(() => []),
  ]);
  // Las páginas fijas nuevas (manifiestos, agentes): una sola vez por versión
  const fijas = (await ultimo(env, "fijas")) < FIJAS_V ? FIJAS.map((u) => BASE + u) : [];
  const urls = [...fijas, ...ns.map((a) => BASE + ligaNoticia(a)), ...ps.map((p) => BASE + "/papers/" + p.id), ...(us.length ? [BASE + "/unicornios"] : []), ...us.map((u) => BASE + "/unicornios/" + u.id), ...hs.map((h) => BASE + "/historia/" + h.slug), ...cs.map((u) => BASE + u)];
  if (!urls.length) return 0;
  // A los lectores de feeds (Feedly, Inoreader, Flipboard…): un aviso y ellos vienen por lo nuevo
  const feeds = [ns.length && "/rss.xml", hs.length && "/historias/rss.xml", ps.length && "/papers/rss.xml", ps.length && "/papers/mexico/rss.xml", us.length && "/unicornios/rss.xml"].filter(Boolean);
  await Promise.all(REPARTIDORES.map(async (h) => {
    const f = new URLSearchParams({ "hub.mode": "publish" }); for (const u of feeds) f.append("hub.url", BASE + u);
    const x = feeds.length ? await fetch(h, { method: "POST", body: f, signal: AbortSignal.timeout(8000) }).catch(() => null) : { ok: true };
    if (!x?.ok) console.warn("websub:", h, x?.status);
  }));
  // Los siete buscadores de IndexNow (indexnow.org/searchengines.json). Dicen que se comparten los avisos, pero se le manda a cada uno:
  // los chicos también cuentan. Con que uno lo reciba se da por avisado; a los demás les llega de él.
  const cuerpo = JSON.stringify({ host: HOST, key: LLAVE, keyLocation: `${BASE}/${LLAVE}.txt`, urlList: urls.slice(0, 10000) });
  const manda = (e) => fetch(e, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: cuerpo, signal: AbortSignal.timeout(15000) }).then((r) => r.status).catch(() => 0);
  // 429 = la dirección compartida de Cloudflare ya mandó mucho: se espera tantito y se prueba dos veces más
  const rs = await Promise.all(INDEXNOW.map(async (e) => { let s = await manda(e); for (const seg of [12, 30]) { if (s !== 429) break; await new Promise((ok) => setTimeout(ok, seg * 1000)); s = await manda(e); } return s; }));
  console.log("indexnow:", urls.length, INDEXNOW.map((e, i) => new URL(e).hostname + " " + rs[i]).join(" · "));
  // Cada uno deja su registro: «ok:» la última vez que lo recibió, «no:» la última que contestó otra cosa (con su número al final)
  await env.DB.batch(INDEXNOW.map((e, i) => { const b = rs[i] >= 200 && rs[i] < 300; return guardar(env, (b ? "ok:" : "no:") + new URL(e).hostname, b ? Date.now() : Math.floor(Date.now() / 1000) * 1000 + rs[i]); })).catch(() => {});
  if (!rs.some((s) => s >= 200 && s < 300)) return 0;
  const sts = [];
  if (ns.length) sts.push(guardar(env, "noticias", ns[ns.length - 1].lista));
  if (ps.length) sts.push(guardar(env, "papers", ps[ps.length - 1].listo));
  if (us.length) sts.push(guardar(env, "unicornios", us[us.length - 1].listo));
  if (hs.length) sts.push(guardar(env, "historias", hs[hs.length - 1].cambiada));
  if (cs.length) sts.push(env.DB.prepare("UPDATE cruces_paginas SET avisada = ? WHERE u IN (SELECT value FROM json_each(?))").bind(Date.now(), JSON.stringify(cs)));
  if (fijas.length) sts.push(guardar(env, "fijas", FIJAS_V));
  await env.DB.batch(sts);
  return urls.length;
}
