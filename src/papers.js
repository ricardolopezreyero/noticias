// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Papers: los 10 papers más importantes del día.
// Se revisa lo que publican, en revistas serias, los 15 lugares que más ciencia de alta calidad producen
// (Nature Index 2026); el editor escoge los 10 con más repercusión, los explica a fondo en español, les pone
// imagen (la figura del paper si su licencia lo permite; si no, una hecha con IA a partir del paper) y,
// cuando la licencia es abierta (CC BY, CC BY-SA, CC0), los traduce completos.
// Sin brincar muros de pago: solo se lee lo que el propio autor o la revista publican abierto.
// ─────────────────────────────────────────────────────────────────────────────
import { pedirJSON } from "./ia.js";
import { pintar } from "./fotos.js";

// Los 15 lugares (Nature Index 2026, Research Leaders; la Universidad de la Academia China de Ciencias va dentro de la Academia).
// [id en OpenAlex, nombre en español, búsqueda en Crossref, cómo aparece en la afiliación de un autor]
export const LUGARES = [
  ["I19820366", "Academia China de Ciencias", "Chinese Academy of Sciences", /Chinese Academy of Sciences/i],
  ["I76130692", "Universidad de Zhejiang", "Zhejiang University", /Zhejiang University(?!\s+of\b)/i],
  ["I136199984", "Harvard", "Harvard University", /Harvard/i],
  ["I99065089", "Tsinghua", "Tsinghua University", /Tsinghua University/i],
  ["I183067930", "Shanghai Jiao Tong", "Shanghai Jiao Tong University", /Shanghai Jiao ?Tong University/i],
  ["I126520041", "U. de Ciencia y Tecnología de China", "University of Science and Technology of China", /University of Science and Technology of China/i],
  ["I20231570", "Universidad de Pekín", "Peking University", /Peking University/i],
  ["I881766915", "Universidad de Nanjing", "Nanjing University", /Nanjing University(?!\s+of\b)/i],
  ["I24185976", "Universidad de Sichuan", "Sichuan University", /Sichuan University(?!\s+of\b)/i],
  ["I24943067", "Fudan", "Fudan University", /Fudan University/i],
  ["I157773358", "Sun Yat-sen", "Sun Yat-sen University", /Sun Yat-?sen University/i],
  ["I149899117", "Sociedad Max Planck", "Max Planck Institute", /Max[- ]Planck/i],
  ["I97018004", "Stanford", "Stanford University", /Stanford University|Stanford School of Medicine|SLAC National/i],
  ["I87445476", "Xi'an Jiaotong", "Xi'an Jiaotong University", /Xi.?an Jiao ?tong University/i],
  ["I1294671590", "CNRS", "CNRS Centre National de la Recherche Scientifique", /\bCNRS\b|Centre National de la Recherche Scientifique/i],
];
const NOMBRE = new Map(LUGARES.map(([k, v]) => ["https://openalex.org/" + k, v]));
export const AREAS = ["Física", "Química", "Biología", "Medicina y salud", "Ciencias de la Tierra y clima", "Ingeniería y materiales", "Energía", "Computación e IA", "Matemáticas", "Astronomía y espacio", "Ciencias sociales"];
export const POR_DIA = 10;
const AGENTE = "NoticiasCapitalTorreon/1.0 (+https://noticias.capitaltorreon.com/papers)";
export const traducible = (lic) => /^(cc-by|cc-by-sa|cc0|public-domain)$/.test(String(lic || ""));
export const diaMx = (t = Date.now()) => new Date(t - 6 * 3600e3).toISOString().slice(0, 10);
const sumaDias = (dia, n) => new Date(Date.parse(dia + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const recorta = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const slug = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sinEtiquetas = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const llaveTexto = (id) => "papers/txt/" + id + ".md";
export const llaveImagen = (id) => "papers/img/" + id;
const NO_ES = /\b(correction|corrigendum|erratum|retraction|retracted|expression of concern|reply to|response to|editorial|in memoriam|obituary|author correction|publisher correction)\b/i;

async function pedir(u, ms = 30000) {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(u, { headers: { "user-agent": AGENTE, accept: "application/json" }, signal: AbortSignal.timeout(ms) });
      if (r.ok) return await r.json();
      console.warn("papers:", new URL(u).hostname, r.status, (await r.text().catch(() => "")).slice(0, 120));
      if (r.status !== 429 && r.status < 500) return null;
    } catch (e) { console.warn("papers:", new URL(u).hostname, e?.name || e); }
    await new Promise((ok) => setTimeout(ok, 2000));
  }
  return null;
}

// Cada candidato sale igual venga de donde venga:
// { clave, doi, titulo, revista, fecha, area, autores, n_autores, lugares, otros, resumen, licencia, landing, pdf }
// · OpenAlex (si hay llave: sin llave, todos los servidores de Cloudflare comparten una cuota que se acaba)
async function desdeOpenAlex(env, dia) {
  let llave = "";
  try { llave = typeof env.OPENALEX_KEY === "string" ? env.OPENALEX_KEY : env.OPENALEX_KEY?.get ? await env.OPENALEX_KEY.get() : ""; } catch {}
  if (!llave) return null;
  const filtro = `authorships.institutions.lineage:${LUGARES.map((x) => x[0]).join("|")},from_publication_date:${sumaDias(dia, -3)},to_publication_date:${dia},primary_location.source.is_core:true,type:article`;
  const sel = "id,doi,title,publication_date,primary_location,best_oa_location,locations,authorships,abstract_inverted_index,primary_topic";
  const out = []; let cursor = "*";
  for (let i = 0; i < 12 && cursor; i++) {
    const j = await pedir(`https://api.openalex.org/works?filter=${filtro}&per_page=200&cursor=${encodeURIComponent(cursor)}&select=${sel}&api_key=${encodeURIComponent(llave)}`);
    if (!j) break;
    for (const w of j.results || []) {
      if (!w.title) continue;
      const lugares = new Set(), otras = new Set();
      for (const a of w.authorships || []) for (const ins of a.institutions || []) { const mio = (ins.lineage || [ins.id]).find((x) => NOMBRE.has(x)); if (mio) lugares.add(NOMBRE.get(mio)); else if (ins.id) otras.add(ins.id); }
      const pal = []; for (const [p, ps] of Object.entries(w.abstract_inverted_index || {})) for (const k of ps) pal[k] = p;
      const libre = (w.locations || []).find((l) => traducible(l.license) && (l.pdf_url || l.landing_page_url)) || w.best_oa_location || null;
      out.push({ clave: w.id.split("/").pop(), doi: (w.doi || "").replace(/^https?:\/\/doi\.org\//, ""), titulo: sinEtiquetas(w.title), revista: w.primary_location?.source?.display_name || "",
        fecha: w.publication_date || "", area: w.primary_topic?.field?.display_name || "", autores: (w.authorships || []).slice(0, 12).map((a) => a.author?.display_name).filter(Boolean),
        n_autores: (w.authorships || []).length, lugares: [...lugares], otros: otras.size, resumen: pal.filter(Boolean).join(" "),
        licencia: libre?.license || w.primary_location?.license || "", landing: w.primary_location?.landing_page_url || w.doi || "", pdf: libre?.pdf_url || w.best_oa_location?.pdf_url || "" });
    }
    cursor = j.meta?.next_cursor;
  }
  return out.length >= 50 ? out : null;
}
// · Crossref (gratis y sin llave): por cada lugar se buscan sus papers recientes y se confirma, autor por autor, que de verdad lo firma
const licenciaDe = (ls) => {
  for (const l of ls || []) {
    const u = String(l.URL || "").toLowerCase();
    if (/publicdomain\/zero/.test(u)) return "cc0";
    const m = u.match(/creativecommons\.org\/licenses\/(by(?:-nc)?(?:-sa|-nd)?)\//); if (m) return "cc-" + m[1];
  }
  return "";
};
export async function desdeCrossref(env, dia) {
  const porDoi = new Map();
  const sel = "DOI,title,container-title,author,abstract,license,link,published,type,subject";
  for (const [, nombre, busca, patron] of LUGARES) {
    const j = await pedir(`https://api.crossref.org/works?query.affiliation=${encodeURIComponent(busca)}&filter=from-pub-date:${sumaDias(dia, -3)},until-pub-date:${dia},type:journal-article&rows=300&select=${sel}`, 40000);
    for (const x of j?.message?.items || []) {
      const titulo = sinEtiquetas((x.title || [])[0]); if (!titulo || !x.DOI) continue;
      const afi = (x.author || []).flatMap((a) => (a.affiliation || []).map((f) => f.name || ""));
      if (!afi.some((f) => patron.test(f))) continue;
      const doi = x.DOI.toLowerCase();
      const ya = porDoi.get(doi); if (ya) { if (!ya.lugares.includes(nombre)) ya.lugares.push(nombre); continue; }
      const p = x.published?.["date-parts"]?.[0] || [];
      const lic = licenciaDe(x.license);
      const pdf = lic ? ((x.link || []).find((l) => /pdf/.test(l["content-type"] || "") && l["intended-application"] !== "text-mining")?.URL || "") : "";
      const instituciones = new Set(afi.filter((f) => !LUGARES.some((l) => l[3].test(f))).map((f) => f.split(",").slice(-3).join(",").trim().toLowerCase()));
      porDoi.set(doi, { clave: "doi:" + doi, doi, titulo, revista: sinEtiquetas((x["container-title"] || [])[0]), fecha: p.length ? p.map((n) => String(n).padStart(2, "0")).join("-") : "",
        area: "", autores: (x.author || []).slice(0, 12).map((a) => [a.given, a.family].filter(Boolean).join(" ") || a.name).filter(Boolean), n_autores: (x.author || []).length,
        lugares: [nombre], otros: Math.min(instituciones.size, 99), resumen: sinEtiquetas(x.abstract).replace(/^Abstract\s*/i, ""), licencia: lic, landing: "https://doi.org/" + x.DOI, pdf });
    }
  }
  // Las revistas de relleno no compiten: sin resumen casi nunca es un paper de investigación
  return [...porDoi.values()].filter((c) => c.resumen.length > 200);
}

// ── 1 · Escoger los 10 del día ──────────────────────────────────────────────
async function elegir(env, dia) {
  const ya = new Set((await env.DB.prepare("SELECT openalex, doi FROM papers WHERE dia >= ?").bind(sumaDias(dia, -30)).all()).results.flatMap((x) => [x.openalex, x.doi && x.doi.toLowerCase()]));
  const todos = (await desdeOpenAlex(env, dia)) || (await desdeCrossref(env, dia));
  const cand = todos.filter((c) => !NO_ES.test(c.titulo) && !ya.has(c.clave) && !(c.doi && ya.has(c.doi.toLowerCase())));
  if (cand.length < POR_DIA) { console.warn("papers: pocos candidatos", cand.length); return false; }
  // Primera vuelta: solo por revista y título, el editor deja los 40 con más repercusión
  const SIS1 = "Eres el editor científico de un periódico. Te paso papers recién publicados (número|revista|título). Escoge los que pueden tener MÁS repercusión: descubrimientos, avances que cambian un campo, primeras veces, récords, resultados con aplicaciones grandes en salud, energía, computación, materiales o el entendimiento del universo. Pesa la revista (Nature, Science, Cell, Lancet, NEJM y sus familias, PRL, JACS, etc.). Deja fuera revisiones, encuestas, comentarios, métodos menores y estudios incrementales. Contesta JSON {\"ids\":[números]}.";
  const elegidos = new Set();
  for (let k = 0; k < cand.length; k += 900) {
    const tanda = cand.slice(k, k + 900);
    const r = await pedirJSON(env, SIS1, `Escoge hasta ${Math.min(40, Math.ceil(40 * tanda.length / cand.length) + 8)}:\n` + tanda.map((c, i) => `${k + i}|${recorta(c.revista, 60)}|${recorta(c.titulo, 220)}`).join("\n"), { tokens: 700, ms: 120000 });
    for (const n of r?.ids || []) if (Number.isInteger(n) && cand[n]) elegidos.add(n);
  }
  if (elegidos.size < POR_DIA) { console.warn("papers: el editor dejó", elegidos.size); return false; }
  // Segunda vuelta: con su resumen y quién lo firma, los 10 finales en orden
  const info = [...elegidos].slice(0, 50).map((n) => cand[n]);
  const SIS2 = "Eres el editor científico de un periódico en español. De estos papers escoge los " + POR_DIA + " MÁS importantes del día por su repercusión probable (qué tanto cambian su campo o la vida de la gente), en orden del más al menos importante. Si dos pesan parecido, prefiere variedad de áreas. Para cada uno da: \"i\" (su número), \"titulo\" (el título en español claro, fiel, sin exagerar; máximo 120 caracteres), \"area\" (una de: " + AREAS.join(", ") + ") y \"porque\" (una o dos frases concretas, con el dato clave, de por qué importa; sin adjetivos inflados). Contesta JSON {\"papers\":[{\"i\":0,\"titulo\":\"…\",\"area\":\"…\",\"porque\":\"…\"}]}.";
  const txt = info.map((c, i) => `#${i} · ${c.revista} · firman: ${c.lugares.join(", ")}\nTÍTULO: ${recorta(c.titulo, 260)}\nRESUMEN: ${recorta(c.resumen, 1300) || "(sin resumen)"}`).join("\n\n");
  const r2 = await pedirJSON(env, SIS2, txt, { tokens: 3000, ms: 150000 });
  const finales = (r2?.papers || []).filter((x) => Number.isInteger(x.i) && info[x.i]).slice(0, POR_DIA);
  if (finales.length < 5) { console.warn("papers: finales", finales.length); return false; }
  const ahora = Date.now(), usados = new Set();
  let orden = 0;
  for (const f of finales) {
    const c = info[f.i]; if (usados.has(f.i)) continue; usados.add(f.i);
    const titulo = recorta(f.titulo || c.titulo, 140);
    const huella = slug(c.clave).replace(/-/g, "").slice(-5);
    const id = (slug(titulo).slice(0, 72).replace(/-[^-]*$/, "") || "paper") + "-" + huella;
    await env.DB.prepare(`INSERT OR IGNORE INTO papers (id, openalex, doi, dia, orden, titulo_orig, titulo, revista, fecha, area, autores, n_autores, lugares, otros, resumen_orig, licencia, landing, pdf, porque, estado, creado)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'elegido', ?)`).bind(
      id, c.clave, c.doi || null, dia, ++orden, recorta(c.titulo, 400), titulo, c.revista || null, c.fecha || null, AREAS.includes(f.area) ? f.area : (c.area || null),
      JSON.stringify(c.autores), c.n_autores, JSON.stringify(c.lugares), c.otros, recorta(c.resumen, 6000) || null,
      c.licencia || null, c.landing || null, c.pdf || null, recorta(f.porque, 400), ahora).run();
  }
  await env.DB.prepare("INSERT OR REPLACE INTO papers_dias (dia, revisados, elegidos, estado, creado) VALUES (?, ?, ?, 'listo', ?)").bind(dia, cand.length, orden, ahora).run();
  return true;
}

// ── 2 · Leer el paper (solo lo que está abierto) y explicarlo a fondo ──────
// Sigue las redirecciones guardando las cookies que pone cada sitio (algunas revistas mandan a una página que solo pone
// una cookie y regresa); el agente siempre dice quién es.
export async function bajar(u, ms, tope) {
  try {
    const fin = AbortSignal.timeout(ms), galletas = new Map();
    let r = null;
    for (let i = 0; i < 8; i++) {
      const h = new URL(u).hostname.split(".").slice(-2).join(".");
      const cookie = [...galletas].filter(([k]) => k.startsWith(h + "|")).map(([k, v]) => k.split("|")[1] + "=" + v).join("; ");
      r = await fetch(u, { headers: { "user-agent": AGENTE, accept: "text/html,application/pdf;q=0.9,*/*;q=0.5", ...(cookie ? { cookie } : {}) }, redirect: "manual", signal: fin });
      const sc = typeof r.headers.getSetCookie === "function" ? r.headers.getSetCookie() : (r.headers.get("set-cookie") ? [r.headers.get("set-cookie")] : []);
      for (const c of sc) { const m = c.match(/^\s*([^=;\s]+)=([^;]*)/); if (m) galletas.set(h + "|" + m[1], m[2]); }
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { u = new URL(r.headers.get("location"), u).href; continue; }
      break;
    }
    if (!r?.ok) return null;
    const tipo = r.headers.get("content-type") || "";
    const largo = Number(r.headers.get("content-length") || 0); if (largo > tope) return null;
    const b = await r.arrayBuffer(); if (b.byteLength > tope) return null;
    return { tipo, b, url: u };
  } catch { return null; }
}
const limpio = (s) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/\s+/g, " ").trim();
const FIN = /^(references?|bibliography|literature cited|acknowledg(e)?ments?|author contributions?|competing interests?|data availability|code availability|ethics declarations?|additional information|supplementary (information|materials?))$/i;
export function articuloDe(html) {
  let h = html.replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|button|iframe)\b[\s\S]*?<\/\1>/gi, " ");
  const art = h.match(/<article\b[\s\S]*<\/article>/i) || h.match(/<main\b[\s\S]*<\/main>/i);
  if (art && art[0].length > 4000) h = art[0];
  const partes = []; let largo = 0;
  for (const m of h.matchAll(/<(h[1-4]|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = limpio(m[2]); if (!t) continue;
    if (/^h/i.test(m[1])) { if (FIN.test(t)) break; if (t.length < 140) partes.push("## " + t); continue; }
    if (t.length < 60 || /cookies|subscribe|sign in|log in|rights and permissions|reprints and permissions/i.test(t)) continue;
    partes.push(t); largo += t.length; if (largo > 140000) break;
  }
  return partes.join("\n\n");
}
export function figuraDe(html, base) {
  const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i);
  let u = m?.[1] || "";
  if (!/fig|figure|_html\.(png|jpe?g)|gr\d|graphical/i.test(u)) { const f = html.match(/<img[^>]+src=["']([^"']*(?:Fig\d|fig\d|figure[-_]?\d|gr1)[^"']*)["']/i); u = f?.[1] || ""; }
  if (!u) return "";
  try { return new URL(u.replace(/&amp;/g, "&"), base).href; } catch { return ""; }
}
async function textoDePdf(env, b) {
  try {
    const r = await env.AI.toMarkdown({ name: "paper.pdf", blob: new Blob([b], { type: "application/pdf" }) });
    const x = Array.isArray(r) ? r[0] : r;
    if (x?.format === "error") return "";
    let t = String(x?.data || "").replace(/!\[[^\]]*\]\([^)]*\)/g, " ");
    const corte = t.search(/\n#+\s*(references|bibliography|acknowledg(e)?ments?)\s*\n/i); if (corte > 4000) t = t.slice(0, corte);
    return t.replace(/\n{3,}/g, "\n\n").trim().slice(0, 160000);
  } catch (e) { console.warn("papers: pdf", String(e?.message || e).slice(0, 160)); return ""; }
}
// PubMed Central (biblioteca abierta de los NIH): el texto completo en JATS, con su licencia y sus figuras.
// Europe PMC dice si el DOI está ahí y abierto; PMC entrega el texto por su servicio OAI.
const desJats = (x) => x.replace(/<(table-wrap|fig|disp-formula|supplementary-material|ref-list|fn-group)\b[\s\S]*?<\/\1>/g, " ")
  .replace(/<title>([\s\S]*?)<\/title>/g, (_, t) => "\n\n## " + limpio(t) + "\n\n").replace(/<\/p>/g, "\n\n").replace(/<[^>]+>/g, "")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*(\n\s*)+/g, "\n\n").trim();
export async function desdePMC(doi) {
  if (!doi) return null;
  const j = await pedir(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent('DOI:"' + doi + '"')}&format=json&resultType=core&pageSize=1`, 20000);
  const x = j?.resultList?.result?.[0];
  if (!x?.pmcid || x.isOpenAccess !== "Y") return null;
  const num = x.pmcid.replace(/^PMC/i, "");
  const r = await bajar(`https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/?verb=GetRecord&identifier=oai:pubmedcentral.nih.gov:${num}&metadataPrefix=pmc`, 25000, 12_000_000);
  if (!r) return null;
  const xml = new TextDecoder().decode(r.b), cuerpo = xml.match(/<body[^>]*>([\s\S]*?)<\/body>/)?.[1] || "";
  const lic = licenciaDe([...xml.matchAll(/creativecommons\.org\/(?:licenses\/[a-z-]+\/[\d.]+|publicdomain\/zero\/[\d.]+)\/?/gi)].map((m) => ({ URL: "https://" + m[0] + (m[0].endsWith("/") ? "" : "/") })))
    || ({ "cc by": "cc-by", "cc by-sa": "cc-by-sa", "cc0": "cc0" })[String(x.license || "").toLowerCase()] || "";
  let figura = "";
  const href = xml.match(/<fig\b[\s\S]*?<graphic[^>]*xlink:href="([^"]+)"/)?.[1];
  if (href && traducible(lic)) {
    const pag = /^10\.(1038|1007|1186)\//.test(doi) ? null : await bajar(`https://pmc.ncbi.nlm.nih.gov/articles/PMC${num}/`, 20000, 6_000_000);
    const base = href.replace(/\.[a-z]+$/i, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Springer Nature (Nature, Nature Communications, BMC…): su servidor de imágenes da la figura con el DOI y el nombre del archivo
    if (/^10\.(1038|1007|1186)\//.test(doi)) figura = `https://media.springernature.com/lw1200/springer-static/image/art%3A${encodeURIComponent(doi)}/MediaObjects/${href.replace(/\.[a-z]+$/i, "")}.png`;
    else if (pag) figura = new TextDecoder().decode(pag.b).match(new RegExp(`https://cdn\\.ncbi\\.nlm\\.nih\\.gov/pmc/blobs/[^"'\\s]*${base}\\.(?:jpg|jpeg|png|webp|gif)`, "i"))?.[0] || "";
  }
  return { texto: util(desJats(cuerpo)), licencia: lic, figura };
}
// El texto completo, de la versión abierta que se pueda leer: PMC, la página de la revista o su PDF abierto
async function textoCompleto(env, p) {
  const pmc = await desdePMC(p.doi).catch((e) => { console.warn("papers: pmc", e?.message || e); return null; });
  if (pmc && pmc.texto.length >= 6000 && traducible(pmc.licencia)) return pmc;
  let texto = "", figura = "";
  if (p.licencia && p.landing) {
    const r = await bajar(p.landing, 15000, 6_000_000);
    if (r && /html/.test(r.tipo)) { const html = new TextDecoder().decode(r.b); texto = util(articuloDe(html)); figura = figuraDe(html, r.url); }
  }
  if (texto.length < 6000 && p.pdf) {
    const r = await bajar(p.pdf, 25000, 25_000_000);
    if (r && (/pdf/.test(r.tipo) || new Uint8Array(r.b.slice(0, 5)).join() === "37,80,68,70,45")) { const t = util(await textoDePdf(env, r.b)); if (t.length > texto.length) texto = t; }
  }
  // Solo cuenta como paper completo si trae texto de verdad (no el resumen con la lista de autores de la página de la revista)
  return { texto: texto.length >= 6000 ? texto : "", figura, licencia: p.licencia };
}
// En partes de ~5,000 letras (con 9,000 la respuesta se cortaba), cortando entre párrafos (la misma regla siempre: se traduce parte por parte)
// Se brincan las listas de autores y afiliaciones (en física de partículas son miles de nombres), los bloques largos se
// parten por oraciones y el total tiene tope (~60,000 letras, unas 12 partes).
const esListaDeNombres = (p) => p.length > 1500 && (p.match(/,/g) || []).length / p.length > 0.03 && (p.match(/\d/g) || []).length / p.length > 0.05;
const util = (t) => partes(t || "").join("\n\n");
export function partes(texto) {
  const ps = [];
  for (const p of texto.split(/\n{2,}/)) {
    if (esListaDeNombres(p)) continue;
    if (p.length <= 5000) { ps.push(p); continue; }
    let cur = "";
    for (const o of p.split(/(?<=[.!?])\s+(?=[A-Z0-9(\[])/)) { if (cur && cur.length + o.length > 4500) { ps.push(cur); cur = ""; } cur += (cur ? " " : "") + o; }
    if (cur) ps.push(cur.slice(0, 6000));
  }
  const out = []; let cur = "", total = 0;
  for (const p of ps) {
    if (total + p.length > 60000) break;
    total += p.length;
    if (cur && cur.length + p.length > 5000) { out.push(cur); cur = ""; }
    cur += (cur ? "\n\n" : "") + p;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

const SIS_EXPLICA = `Eres un divulgador científico de primer nivel que escribe en español de México para lectores inteligentes que no son del campo. Te paso un paper (título, revista, resumen y, si hay, el texto). Escribe una lectura DENSA y exacta: cifras, métodos y resultados concretos; cero relleno y cero exageración; si algo no está en el paper, no lo inventes.
Contesta JSON con:
"titulo": título en español claro (máx. 120 caracteres),
"frase": el hallazgo en una sola frase,
"problema": 2-4 frases: qué no se sabía o qué no se podía hacer,
"metodo": 3-6 frases: qué hicieron y cómo (datos, muestras, equipo, modelos),
"hallazgos": 4-8 puntos, cada uno con el dato o la cifra,
"importa": 2-4 frases: qué cambia y para quién,
"limites": 2-4 frases: qué falta, qué no demuestra, qué sigue,
"glosario": 3-6 objetos {"termino","que_es"} con los términos técnicos que usaste,
"area": una de ${AREAS.join(", ")},
"minutos": minutos de lectura de tu explicación,
"imagen": un prompt EN INGLÉS para una ilustración editorial del tema (qué se ve, materiales, luz, composición; estilo de ilustración científica limpia; SIN texto, letras ni números en la imagen).`;

async function explicar(env, p) {
  const { texto, figura, licencia } = await textoCompleto(env, p);
  if (licencia && licencia !== p.licencia) { p.licencia = licencia; await env.DB.prepare("UPDATE papers SET licencia = ? WHERE id = ?").bind(licencia, p.id).run(); }
  const usuario = `TÍTULO: ${p.titulo_orig}\nREVISTA: ${p.revista || ""} · ${p.fecha || ""}\nFIRMAN: ${(JSON.parse(p.lugares || "[]")).join(", ")}${p.otros ? ` y ${p.otros} instituciones más` : ""}\nRESUMEN: ${p.resumen_orig || "(sin resumen)"}\n${texto ? "\nTEXTO DEL PAPER (puede venir cortado):\n" + texto.slice(0, 45000) : ""}`;
  const d = await pedirJSON(env, SIS_EXPLICA, usuario, { tokens: 4000, ms: 150000, temp: 0.3 });
  if (!d?.frase || !Array.isArray(d.hallazgos)) return false;
  const datos = {
    frase: recorta(d.frase, 400), problema: recorta(d.problema, 1200), metodo: recorta(d.metodo, 1800),
    hallazgos: d.hallazgos.slice(0, 8).map((x) => recorta(x, 500)).filter(Boolean), importa: recorta(d.importa, 1200), limites: recorta(d.limites, 1200),
    glosario: (Array.isArray(d.glosario) ? d.glosario : []).slice(0, 6).map((g) => ({ t: recorta(g.termino, 60), d: recorta(g.que_es, 300) })).filter((g) => g.t && g.d),
    minutos: Math.max(2, Math.min(30, Math.round(Number(d.minutos) || 5))), imagen: recorta(d.imagen, 700), figura: traducible(p.licencia) ? figura : "", completo: !!texto,
  };
  let trozos = 0;
  if (texto && traducible(p.licencia)) { await env.FOTOS.put(llaveTexto(p.id), texto); trozos = partes(texto).length; }
  await env.DB.prepare("UPDATE papers SET datos = ?, titulo = COALESCE(?, titulo), area = ?, trozos = ?, estado = 'explicado', intentos = 0 WHERE id = ?")
    .bind(JSON.stringify(datos), d.titulo ? recorta(d.titulo, 140) : null, AREAS.includes(d.area) ? d.area : p.area, trozos, p.id).run();
  return true;
}

// ── 3 · Su imagen: la figura del paper (si la licencia lo permite) o una hecha con IA a partir del paper ──
const tipoImagen = (b) => { const x = new Uint8Array(b.slice(0, 4)); return x[0] === 0x89 && x[1] === 0x50 ? "image/png" : x[0] === 0xff && x[1] === 0xd8 ? "image/jpeg" : x[0] === 0x52 && x[1] === 0x49 ? "image/webp" : ""; };
async function ilustrar(env, p) {
  const d = JSON.parse(p.datos || "{}");
  let b = null, tipo = "", imagen = "", credito = "";
  if (d.figura && traducible(p.licencia)) {
    const r = await bajar(d.figura, 15000, 8_000_000);
    if (r && (tipo = tipoImagen(r.b)) && r.b.byteLength > 15000) { b = r.b; imagen = "figura"; credito = `Figura del paper · ${p.revista || "la revista"} · licencia ${String(p.licencia).toUpperCase()}`; }
  }
  if (!b && d.imagen) {
    try { b = await pintar(env, d.imagen + ". Clean editorial scientific illustration, rich detail, soft cinematic light, no text, no letters, no numbers, no labels, no watermark."); } catch (e) { console.warn("papers: pintar", String(e?.message || e).slice(0, 160)); }
    if (b && (tipo = tipoImagen(b))) { imagen = "ia"; credito = "Imagen ilustrativa hecha con IA a partir del paper; no es una figura del paper."; } else b = null;
  }
  if (b) await env.FOTOS.put(llaveImagen(p.id), b, { httpMetadata: { contentType: tipo, cacheControl: "public, max-age=31536000, immutable" } });
  else if ((p.intentos || 0) < 3) return false;   // se reintenta en la siguiente vuelta; a la tercera se queda sin imagen
  await env.DB.prepare("UPDATE papers SET imagen = ?, credito = ?, estado = ?, intentos = 0, listo = CASE WHEN ? THEN ? ELSE listo END WHERE id = ?")
    .bind(imagen || null, credito || null, p.trozos ? "ilustrado" : "listo", p.trozos ? 0 : 1, Date.now(), p.id).run();
  return true;
}

// ── 4 · La traducción completa, parte por parte (solo licencias abiertas) ──
const SIS_TRADUCE = `Eres traductor científico al español de México. Traduce TODO el texto que te paso, fiel y completo: no resumas, no omitas, no agregues. Conserva cifras, unidades, símbolos, fórmulas (en texto), nombres propios, nombres de genes, proteínas, especies y siglas, y las citas como [12]. Las líneas que empiezan con "## " son títulos de sección: tradúcelos como títulos. Quita la basura que deja la conversión del PDF (números de línea, encabezados o pies de página que se repiten, palabras partidas con guion). Contesta JSON {"bloques":[{"t":"h" o "p","x":"…"}]}, un bloque por título o párrafo, en el orden del original.`;
async function traducir(env, p) {
  const o = await env.FOTOS.get(llaveTexto(p.id)).catch(() => null);
  if (!o) { await env.DB.prepare("UPDATE papers SET estado = 'listo', listo = ? WHERE id = ?").bind(Date.now(), p.id).run(); return true; }
  const lista = partes(await o.text());
  // Tres partes a la vez; se guardan en orden y solo hasta la primera que falle
  const tanda = lista.slice(p.hecho, p.hecho + 3);
  const hechas = await Promise.all(tanda.map((trozo) => pedirJSON(env, SIS_TRADUCE, trozo, { tokens: 8000, ms: 150000, temp: 0.1 })
    .then((r) => (r?.bloques || []).filter((b) => b && b.x).map((b) => ({ t: b.t === "h" ? "h" : "p", x: String(b.x).slice(0, 6000) }))).catch(() => [])));
  let bloques = [], n = 0;
  for (const b of hechas) { if (!b.length) break; bloques = bloques.concat(b); n++; }
  if (!n && tanda.length) {
    if ((p.intentos || 0) < 2) return false;
    bloques = [{ t: "p", x: "[Esta parte no se pudo traducir; está en el original.]" }]; n = 1;
  }
  const antes = JSON.parse(p.traduccion || "[]"), hecho = p.hecho + Math.max(n, tanda.length ? 0 : 1), fin = hecho >= lista.length;
  await env.DB.prepare("UPDATE papers SET traduccion = ?, hecho = ?, trozos = ?, intentos = 0, estado = ?, listo = CASE WHEN ? THEN ? ELSE listo END WHERE id = ?")
    .bind(JSON.stringify(antes.concat(bloques)), hecho, lista.length, fin ? "listo" : "ilustrado", fin ? 1 : 0, Date.now(), p.id).run();
  return true;
}

// ── El reloj: cada cinco minutos avanza lo que falte (la edición sale a partir de las 6 de la mañana de México) ──
export async function papersAlDia(env0, segundos = 210) {
  const gasto = { llamadas: 0, entrada: 0, cache: 0, salida: 0, suplente: 0, usd: 0 }, env = Object.assign(Object.create(env0), { gasto });
  const t0 = Date.now(), hay = () => Date.now() - t0 < segundos * 1000;
  let hechos = 0;
  try {
    const dia = diaMx(), hora = new Date(Date.now() - 6 * 3600e3).getUTCHours();
    if (hora >= 6) {
      const ed = await env.DB.prepare("SELECT estado, creado FROM papers_dias WHERE dia = ?").bind(dia).first();
      if (!ed || (ed.estado === "fallo" && Date.now() - ed.creado > 30 * 60e3)) {
        const ok = await elegir(env, dia).catch((e) => { console.error("papers: elegir", e?.message || e); return false; });
        if (!ok) await env.DB.prepare("INSERT OR REPLACE INTO papers_dias (dia, estado, creado) VALUES (?, 'fallo', ?)").bind(dia, Date.now()).run();
      }
    }
    const vistos = new Set();   // en una vuelta, cada paper se intenta una vez
    while (hay()) {
      const p = (await env.DB.prepare("SELECT * FROM papers WHERE estado <> 'listo' AND intentos < 6 ORDER BY estado = 'ilustrado', dia DESC, orden LIMIT 30").all()).results.find((x) => !vistos.has(x.id));
      if (!p) break;
      vistos.add(p.id);
      // Candado: si otra vuelta del reloj ya lo está trabajando, se brinca
      const ahora = Date.now();
      const toma = await env.DB.prepare("UPDATE papers SET tomado = ? WHERE id = ? AND tomado < ?").bind(ahora, p.id, ahora - 8 * 60e3).run();
      if (!toma.meta?.changes) continue;
      let ok = false;
      try { ok = p.estado === "elegido" ? await explicar(env, p) : p.estado === "explicado" ? await ilustrar(env, p) : await traducir(env, p); }
      catch (e) { console.error("papers:", p.id, p.estado, e?.message || e); }
      await env.DB.prepare("UPDATE papers SET tomado = 0" + (ok ? "" : ", intentos = intentos + 1") + " WHERE id = ?").bind(p.id).run();
      if (ok) { hechos++; if (p.estado === "ilustrado") vistos.delete(p.id); }   // la traducción sigue mientras haya tiempo
    }
  } finally {
    if (gasto.llamadas) await env0.DB.prepare(`INSERT INTO gasto_etiquetas (dia, notas, llamadas, entrada, cache, salida, usd) VALUES ('papers ' || date('now', '-6 hours'), ?, ?, ?, ?, ?, ?)
      ON CONFLICT(dia) DO UPDATE SET notas = notas + excluded.notas, llamadas = llamadas + excluded.llamadas, entrada = entrada + excluded.entrada, cache = cache + excluded.cache, salida = salida + excluded.salida, usd = usd + excluded.usd`)
      .bind(hechos, gasto.llamadas, gasto.entrada, gasto.cache, gasto.salida, gasto.usd).run().catch(() => {});
  }
  return { hechos, usd: gasto.usd };
}
