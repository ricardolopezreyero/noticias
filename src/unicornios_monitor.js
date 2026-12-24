// RLR · Ricardo López Reyero · /unicornios/monitor · en qué están invirtiendo los fondos en los últimos meses.
// Dos fuentes, siempre por separado: las empresas que llegaron a unicornio (mes a mes, 24 meses) y todas las rondas que publicaron las noticias (30 días).
// Un periodo son meses de calendario contando el actual; «antes» es el periodo igual de largo que le toca atrás, cortado en el mismo día del mes.
import { pagina, esc, cifra, cabeceras, fechaDia, BASE, INDEXAR, NO_INDEXAR, caraFondo } from "./sitios.js";
import { SECTORES_UNI } from "./unicornios.js";
import { flag } from "./unicornios_sitio.js";
import { pestanas, barrasG, tabla, PISTA_JS } from "./fondos_sitio.js";
import { diaMx } from "./papers.js";

const _RLR = "Ricardo López Reyero";
const filas = (q) => q.all().then((x) => x.results).catch((e) => { console.warn("monitor:", e?.message); return []; });
const uni = (n) => `${cifra(n)} ${n === 1 ? "unicornio" : "unicornios"}`;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const PERIODOS = [3, 6, 12, 24], RONDAS_DIAS = 30, ESCALERA = 100;
const masMeses = (ym, n) => { const [a, m] = ym.split("-").map(Number), t = a * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, "0")}`; };
const mesLargo = (ym) => `${MESES[Number(ym.slice(5, 7)) - 1]} de ${ym.slice(0, 4)}`, mes3 = (ym) => MESES[Number(ym.slice(5, 7)) - 1].slice(0, 3);
const mediana = (l) => { const s = l.slice().sort((a, b) => a - b), k = s.length >> 1; return !s.length ? null : s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const cuenta = (l, k) => { const m = new Map(); for (const x of l) for (const v of [].concat(k(x))) if (v) m.set(v, (m.get(v) || 0) + 1); return m; };
const deMayor = (m) => [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(b[0]));
const paises = (u) => String(u.pais || "").split(" y ");
// «US$1,250 millones» y, en grande, «US$98.5 mil millones»
const dinero = (n) => n >= 1e10 ? `US$${(n / 1e9).toLocaleString("es-MX", { maximumFractionDigits: n >= 1e11 ? 0 : 1 })} mil millones` : `US$${cifra(Math.round(n / 1e6))} millones`;
export const ETAPAS = ["Semilla", "Serie A", "Serie B", "Serie C", "Serie D", "Serie E o más"];
export function etapaDe(e) {
  const t = String(e || "").toLowerCase(); if (/^pre-?\s?(serie\s*)?a\b/.test(t)) return "Semilla";
  const s = t.match(/serie\s*([a-z])(?![a-z])/); if (s) return s[1] < "e" ? "Serie " + s[1].toUpperCase() : "Serie E o más";
  return /semilla|seed/.test(t) ? "Semilla" : "";
}
// La misma ronda contada con montos distintos (rumor, anuncio, cierre) es una: se queda la que más medios publicaron
export function unaPorEmpresa(rs) {
  const m = new Map();
  for (const r of rs) { const y = m.get(r.llave); if (!y || r.notas > y.notas || (r.notas === y.notas && r.fecha > y.fecha)) m.set(r.llave, r); }
  return [...m.values()];
}
export function periodo(hoy, meses) {
  const ym = hoy.slice(0, 7), dia = hoy.slice(8);
  return { desde: masMeses(ym, 1 - meses) + "-01", hasta: hoy, antesDesde: masMeses(ym, 1 - 2 * meses) + "-01", antesHasta: masMeses(ym, -meses) + "-" + dia };
}

// De izquierda a derecha, del que tiene más al que tiene menos
const escalera = (l, que) => `<div class="m-esc" tabindex="0" role="region" aria-label="${esc(que)}"><div class="m-esc-in">${l.map((x) => `<a class="m-ec" href="${esc(x.u)}" data-t="${esc(x.t)}"><span class="g-p"><em>${cifra(x.v)}</em><b style="height:${Math.max(1, 100 * x.v / l[0].v).toFixed(2)}%"></b></span><i>${x.n}</i>${x.cara}<small>${esc(sinParen(x.l))}</small></a>`).join("")}</div></div>`;
const sinParen = (t) => String(t).replace(/ \(.*\)$/, "");
const porMes = (l, clase = "") => { const max = Math.max(1, ...l.map((x) => x.v)), anios = []; for (const x of l) { const a = x.m.slice(0, 4), u = anios[anios.length - 1]; if (u && u.a === a) u.n++; else anios.push({ a, n: 1 }); }
  return `<div class="g-cols alto muchas m-meses${clase}">${l.map((x) => `<div class="g-c${x.fuera ? " fuera" : ""}${x.v === max ? " hi" : ""}" tabindex="0" data-t="${esc(x.t)}"><span class="g-p"><em>${x.v ? x.e : ""}</em><b style="height:${x.v ? Math.max(1, 100 * x.v / max).toFixed(2) : 0}%"></b></span><small>${mes3(x.m).charAt(0)}<u>${mes3(x.m).slice(1)}</u></small></div>`).join("")}</div><div class="m-anios" aria-hidden="true">${anios.map((x) => `<span style="flex-grow:${x.n}">${x.a}</span>`).join("")}</div>`; };
const mapa = (cols, fs, dice) => { const max = Math.max(1, ...fs.flatMap((f) => f.v)); return `<div class="c-tabla-caja"><table class="g-mapa m-mapa"><thead><tr><th></th>${cols.map((c) => `<th scope="col">${esc(c.split(" y ")[0].replace(" empresarial", "")).replace(/ (\d\d)$/, "<br>20$1")}</th>`).join("")}</tr></thead><tbody>${fs.map((f) => `<tr><th scope="row">${f.u ? `<a href="${esc(f.u)}">${esc(sinParen(f.l))}</a>` : esc(f.l)}</th>${f.v.map((v, i) => { const k = Math.sqrt(v / max); return `<td${v ? ` data-t="${esc(dice(f.l, cols[i], v))}"` : ""}${k > 0.86 ? ' class="alto"' : ""} style="--k:${(k * 100).toFixed(0)}%">${v || ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`; };
const parejas = (l) => { const max = Math.max(1, ...l.flatMap((x) => [x.v, x.antes])); return `<p class="g-ley"><span><i class="m-ya"></i>Ahora</span><span><i class="m-an"></i>Antes</span></p><div class="g-bar m-dos">${l.map((x) => `<a class="g-r" href="${esc(x.u)}" data-t="${esc(x.t)}"><span class="g-l">${esc(x.l)}</span><span class="m-par"><span class="g-b"><b style="--v:${Math.max(0.006, x.v / max).toFixed(4)}"></b><em>${cifra(x.v)}</em></span><span class="g-b an"><b style="--v:${x.antes ? Math.max(0.006, x.antes / max).toFixed(4) : 0}"></b><em>${cifra(x.antes)}</em></span></span></a>`).join("")}</div>`; };

export async function monitorUnicornios(req, env, ctx, url, claro) {
  const db = env.DB, g = (k) => String(url.searchParams.get(k) || "").slice(0, 60).trim(), hoy = diaMx(), YO = "/unicornios/monitor";
  const llave = new Request(BASE + YO + url.search + (url.search ? "&" : "?") + `_v=4&_d=${hoy}&_c=${claro ? 1 : 0}`), ya = await caches.default.match(llave).catch(() => null); if (ya) return new Response(ya.body, { headers: cabeceras() });
  const meses = PERIODOS.includes(Number(g("meses"))) ? Number(g("meses")) : 12, P = periodo(hoy, meses), P24 = periodo(hoy, 24), desde30 = new Date(Date.parse(hoy + "T12:00:00Z") - (RONDAS_DIAS - 1) * 864e5).toISOString().slice(0, 10);
  const [base, quien, rondas, quienR, fresco] = await Promise.all([
    filas(db.prepare("SELECT id, empresa, fecha, usd, mas, monto, etapa, pais, ciudad, sector, fundada, precision FROM unicornios WHERE estado = 'listo' AND fecha >= ? AND fecha <= ? ORDER BY fecha DESC, usd DESC").bind(P24.antesDesde, hoy)),
    filas(db.prepare("SELECT x.unicornio, x.lidera, f.id, f.nombre, f.sitio FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' JOIN fondos f ON f.id = x.fondo WHERE u.fecha >= ? AND u.fecha <= ?").bind(P24.antesDesde, hoy)),
    filas(db.prepare("SELECT id, tipo, empresa, llave, pais, sector, etapa, usd, fecha, notas FROM rondas WHERE fecha >= ? AND fecha <= ?").bind(desde30, hoy)),
    filas(db.prepare("SELECT x.ronda, x.lidera, f.id, f.nombre, f.sitio, f.unicornios FROM ronda_fondos x JOIN rondas r ON r.id = x.ronda JOIN fondos f ON f.id = x.fondo WHERE r.fecha >= ? AND r.fecha <= ?").bind(desde30, hoy)),
    db.prepare("SELECT MAX(listo) AS t, SUM(precision = 2) AS sinmes FROM unicornios WHERE estado = 'listo' AND fecha >= ?").bind(P24.desde).first().catch(() => null),
  ]);
  const conMes = base.filter((u) => u.precision !== 2), de24 = conMes.filter((u) => u.fecha >= P24.desde);
  const pais = de24.some((u) => paises(u).includes(g("pais"))) ? g("pais") : "", sector = SECTORES_UNI.includes(g("sector")) ? g("sector") : "", cabe = (u) => (!pais || paises(u).includes(pais)) && (!sector || (u.sector || "Otro") === sector);
  const us = conMes.filter(cabe), ahora = us.filter((u) => u.fecha >= P.desde), antes = us.filter((u) => u.fecha >= P.antesDesde && u.fecha <= P.antesHasta), los24 = us.filter((u) => u.fecha >= P24.desde), N = ahora.length;
  // Toda la historia: el conteo ya guardado, o contado aparte si hay filtro
  const historia = await (pais || sector
    ? filas(db.prepare("SELECT f.id, f.nombre, f.sitio, COUNT(*) AS n FROM unicornio_fondos x JOIN unicornios u ON u.id = x.unicornio AND u.estado = 'listo' JOIN fondos f ON f.id = x.fondo WHERE (?1 = '' OR (' y ' || u.pais || ' y ') LIKE ('% y ' || ?1 || ' y %')) AND (?2 = '' OR u.sector = ?2) GROUP BY f.id ORDER BY n DESC, f.unicornios DESC, f.nombre LIMIT ?3").bind(pais, sector, ESCALERA))
    : filas(db.prepare("SELECT id, nombre, sitio, unicornios AS n FROM fondos WHERE unicornios > 0 ORDER BY unicornios DESC, nombre LIMIT ?").bind(ESCALERA)));
  const deQuien = new Map(), fondo = new Map(); for (const x of quien) { fondo.set(x.id, x); if (!deQuien.has(x.unicornio)) deQuien.set(x.unicornio, []); deQuien.get(x.unicornio).push(x); }
  const inv = (l) => cuenta(l, (u) => (deQuien.get(u.id) || []).map((x) => x.id)), fA = inv(ahora), fB = inv(antes), topA = deMayor(fA).sort((a, b) => b[1] - a[1] || fondo.get(a[0]).nombre.localeCompare(fondo.get(b[0]).nombre));
  const lugar = (l, v) => l.findIndex((y) => y === v) + 1;
  const tA = deMayor(cuenta(ahora, (u) => u.sector || "Otro")), tB = cuenta(antes, (u) => u.sector || "Otro"), pA = deMayor(cuenta(ahora, paises)), pB = cuenta(antes, paises), cA = deMayor(cuenta(ahora, (u) => u.ciudad)).slice(0, 12);
  const pct = (a, b) => Math.round(100 * a / (b || 1)), cambio = antes.length ? pct(N - antes.length, antes.length) : null;
  const conMonto = ahora.filter((u) => u.monto > 0), suma = conMonto.reduce((a, u) => a + u.monto, 0), vale = mediana(ahora.map((u) => u.usd)), edad = mediana(ahora.filter((u) => u.fundada > 1900).map((u) => Number(u.fecha.slice(0, 4)) - u.fundada).filter((x) => x >= 0));
  const eA = cuenta(ahora, (u) => etapaDe(u.etapa)), conEtapa = [...eA.values()].reduce((a, x) => a + x, 0);
  const mesesL = Array.from({ length: 24 }, (_, i) => masMeses(P24.desde.slice(0, 7), i)), delMes = (m) => los24.filter((u) => u.fecha.startsWith(m)), parcial = hoy.slice(0, 7), dMes = Number(hoy.slice(8));
  const nomMes = (m) => m === parcial ? `${mesLargo(m)}, hasta el ${dMes}` : mesLargo(m);
  const serie = mesesL.map((m) => { const l = delMes(m), c = l.filter((u) => u.monto > 0); return { m, n: l.length, usd: c.reduce((a, u) => a + u.monto, 0), c: c.length, fuera: m < P.desde.slice(0, 7) }; });
  const bloques = Array.from({ length: 8 }, (_, i) => mesesL.slice(i * 3, i * 3 + 3)), nomBloque = (b) => `${mes3(b[0])}–${mes3(b[2])} ${b[2].slice(2, 4)}`;
  const temas24 = deMayor(cuenta(los24, (u) => u.sector || "Otro")).slice(0, 12).map((x) => x[0]);
  // Quién aceleró: diferencia contra el periodo anterior
  const sube = [...fA].map(([id, v]) => ({ id, v, a: fB.get(id) || 0 })).filter((x) => x.v - x.a >= 2).sort((a, b) => (b.v - b.a) - (a.v - a.a) || b.v - a.v).slice(0, 12);
  const colT = tA.slice(0, 8).map((x) => x[0]), filaF = topA.slice(0, 15).filter((x) => x[1] > 1).map(([id]) => { const l = ahora.filter((u) => (deQuien.get(u.id) || []).some((x) => x.id === id)); return { l: fondo.get(id).nombre, u: "/capital/" + id, v: colT.map((t) => l.filter((u) => (u.sector || "Otro") === t).length) }; });
  // Las rondas de las noticias
  const rs = unaPorEmpresa(rondas.filter((r) => r.tipo === "ronda" && !["Deuda", "Fondo"].includes(r.etapa))).filter((r) => (!pais || paises(r).includes(pais)) && (!sector || (r.sector || "Otro") === sector)), rIds = new Set(rs.map((r) => r.id)), rUsd = rs.reduce((a, r) => a + r.usd, 0), rCon = rs.filter((r) => r.usd > 0).length, rDesde = rs.reduce((a, r) => (r.fecha < a ? r.fecha : a), hoy);
  const rT = deMayor(cuenta(rs, (r) => r.sector || "Otro")), rTusd = new Map(); for (const r of rs) rTusd.set(r.sector || "Otro", (rTusd.get(r.sector || "Otro") || 0) + r.usd);
  const deRonda = new Map(), fR = new Map(); for (const x of quienR) if (rIds.has(x.ronda)) { if (!deRonda.has(x.ronda)) deRonda.set(x.ronda, []); deRonda.get(x.ronda).push(x); const y = fR.get(x.id) || { ...x, n: 0, l: 0 }; y.n++; if (x.lidera === 1) y.l++; fR.set(x.id, y); }
  const activos = [...fR.values()].filter((x) => x.n > 1).sort((a, b) => b.n - a.n || b.l - a.l || b.unicornios - a.unicornios).slice(0, 15), rGrandes = rs.filter((r) => r.usd > 0).sort((a, b) => b.usd - a.usd).slice(0, 10);
  const levantan = pais || sector ? [] : unaPorEmpresa(rondas.filter((r) => r.tipo === "fondo" && r.usd > 0)).sort((a, b) => b.usd - a.usd).slice(0, 10);

  const quienes = (l) => (l || []).slice().sort((a, b) => (b.lidera === 1) - (a.lidera === 1)).slice(0, 3).map((x) => `<a href="/capital/${esc(x.id)}">${esc(x.nombre)}</a>`).join(", ") + ((l || []).length > 3 ? ` <small>y ${l.length - 3} más</small>` : "") || "<small>No se dijo</small>";
  const con = (o) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries({ meses: meses === 12 ? "" : String(meses), pais, sector, ...o })) if (v) p.set(k, v); return YO + (p.size ? "?" + p : ""); };
  const op = (l, v) => l.map(([x, n]) => `<option value="${esc(x)}"${x === v ? " selected" : ""}>${esc(x)}${n == null ? "" : ` (${cifra(n)})`}</option>`).join("");
  const sec = (id, t, d, c) => `<section class="s-bloque g-caja" aria-labelledby="${id}"><h3 class="s-h2" id="${id}">${t}</h3>${d ? `<p class="s-cuenta">${d}</p>` : ""}${c}</section>`;
  const parte = (id, t, d, c) => `<section class="m-parte" id="${id}" aria-labelledby="${id}-t"><h2 id="${id}-t">${t}</h2>${d ? `<p class="s-cuenta">${d}</p>` : ""}${c}</section>`;
  const caja = (v, t, d) => `<div><dt>${t}${d ? `<small>${d}</small>` : ""}</dt><dd>${v}</dd></div>`;
  const lapso = `los últimos ${meses} meses`, filtro = [pais, sector].filter(Boolean).join(" · "), f1 = topA[0] && fondo.get(topA[0][0]);
  const antesTx = (v) => `antes ${cifra(v || 0)}`, empatados = topA.filter((x) => x[1] === topA[0]?.[1]).length;
  const lectura = N ? [`<b>${cifra(N)}</b> ${N === 1 ? "empresa llegó" : "empresas llegaron"} a unicornio en ${lapso}${cambio == null ? "" : cambio === 0 ? ", las mismas que en los " + meses + " anteriores" : `, ${cambio > 0 ? `${cifra(cambio)} % más` : `${cifra(-cambio)} % menos`} que en los ${meses} anteriores`}.`,
    !sector && tA[0] ? `El tema con más es <b>${esc(tA[0][0])}</b>${N < 20 ? `, con ${cifra(tA[0][1])}` : `: ${pct(tA[0][1], N)} de cada 100`}.` : "", f1 && topA[0][1] > 1 && empatados === 1 ? `Quien está en más es <b>${esc(f1.nombre)}</b>, con ${cifra(topA[0][1])}.` : "", !pais && pA[0] ? `El país con más es <b>${esc(pA[0][0])}</b>, con ${cifra(pA[0][1])}.` : ""].filter(Boolean).join(" ") : "";
  const nav = [["ritmo", "Mes a mes"], ["fondos", "Los fondos"], ["temas", "En qué invierten"], ["lugares", "Dónde"], ["empresas", "Las empresas"], ["rondas", "Rondas del mes"]];
  const gradas = (l, que, extra) => escalera(l.map((x) => ({ l: x.nombre, v: x.n, n: lugar(l.map((y) => y.n), x.n), u: "/capital/" + x.id, cara: caraFondo(x), t: `${x.nombre}: ${uni(x.n)}${extra ? extra(x) : ""}` })), que);
  const topL = topA.filter((x) => x[1] > 1).slice(0, 50).map(([id, n]) => ({ ...fondo.get(id), n }));

  const cuerpo = `<section class="p-cabeza"><div><h1>Monitor de venture capital</h1><p class="p-fecha ancha">${filtro ? esc(filtro) + " · " : ""}En qué están invirtiendo los fondos, mes a mes</p></div></section>
  ${pestanas(YO)}
  <form class="u-busca g-filtros" action="${YO}" method="get"><label>Periodo<select name="meses" onchange="this.form.submit()">${PERIODOS.map((x) => `<option value="${x}"${x === meses ? " selected" : ""}>${x} meses</option>`).join("")}</select></label><label>País<select name="pais" onchange="this.form.submit()"><option value="">Todos</option>${op(deMayor(cuenta(de24, paises)), pais)}</select></label><label>Tema<select name="sector" onchange="this.form.submit()"><option value="">Todos</option>${op(deMayor(cuenta(de24, (u) => u.sector || "Otro")), sector)}</select></label><noscript><button class="boton">Ver</button></noscript></form>
  ${filtro ? `<p class="s-cuenta"><a href="${esc(con({ pais: "", sector: "" }))}">Quitar los filtros</a></p>` : ""}
  ${lectura ? `<p class="m-lee">${lectura}</p>` : `<p class="s-cuenta">No llegó ninguno en ${lapso} con esos filtros.</p>`}
  <nav class="s-chips m-ir" aria-label="Partes del monitor">${nav.map(([k, t]) => `<a class="s-chip" href="#${k}">${t}</a>`).join("")}</nav>
  ${N ? `<dl class="g-cifras m-cifras">${caja(cifra(N), "unicornios nuevos", antesTx(antes.length))}${caja((N / meses).toLocaleString("es-MX", { maximumFractionDigits: 1 }), "al mes, en promedio", "")}${caja(cifra(fA.size), "inversionistas distintos", antesTx(fB.size))}${caja(cifra(pA.length), pA.length === 1 ? "país" : "países", antesTx(pB.size))}
  ${caja(suma ? dinero(suma) : "–", "en sus rondas", conMonto.length ? `${cifra(conMonto.length)} dijeron cuánto` : "ninguna dijo cuánto")}${caja(vale ? dinero(vale) : "–", "valor típico al llegar", "la mitad valía más; la otra, menos")}${caja(edad == null ? "–" : `${edad.toLocaleString("es-MX")} ${edad === 1 ? "año" : "años"}`, "tiempo típico en llegar", "desde que se fundó")}${caja(conEtapa ? pct((eA.get("Semilla") || 0) + (eA.get("Serie A") || 0), conEtapa) + " %" : "–", "llegaron muy temprano", "en semilla o Serie A")}</dl>` : ""}

  ${parte("ritmo", "Mes a mes", "", sec("m-m", "Unicornios nuevos en los últimos 24 meses", `${uni(los24.length)} en total. ${meses < 24 ? `En color fuerte, ${lapso}. ` : ""}${mesLargo(parcial).charAt(0).toUpperCase() + mesLargo(parcial).slice(1)} va hasta el día ${dMes}.`, porMes(serie.map((x) => ({ m: x.m, v: x.n, e: cifra(x.n), fuera: x.fuera, t: `${nomMes(x.m)}: ${uni(x.n)}` }))) + tabla(["Mes", "Unicornios"], [...serie].reverse().map((x) => [nomMes(x.m), x.n])))
    + sec("m-d", "Dinero que levantaron al llegar", "En miles de millones de dólares, sumando solo las rondas que dijeron cuánto.", porMes(serie.map((x) => ({ m: x.m, v: x.usd, e: (x.usd / 1e9).toLocaleString("es-MX", { maximumFractionDigits: 1 }), fuera: x.fuera, t: `${nomMes(x.m)}: ${x.usd ? dinero(x.usd) : "nadie dijo cuánto"}, ${cifra(x.c)} de ${cifra(x.n)} rondas` })), " m-dinero") + tabla(["Mes", "Millones de dólares", "Rondas que lo dijeron"], [...serie].reverse().map((x) => [nomMes(x.m), Math.round(x.usd / 1e6), x.c]))))}

  ${parte("fondos", "Los fondos", "", (historia.length ? sec("m-h", "Los que tienen más unicornios", `Toda la historia. Van de más a menos, de izquierda a derecha: ${historia.length === 1 ? "uno" : `los ${cifra(historia.length)} primeros`}.${historia.length > 8 ? " Desliza para ver a los que siguen." : ""}`, gradas(historia, "Fondos con más unicornios, de más a menos") + `<p class="s-cuenta"><a href="/capital">El ranking completo</a></p>`) : "")
    + (topL.length ? sec("m-f", `Los que están en más unicornios nuevos`, `Solo ${lapso}${topL.length > 1 ? `: los ${cifra(topL.length)} primeros` : ""}. Cuenta en cuántos de los nuevos invirtió cada quien, aunque haya entrado años antes.`, gradas(topL, `Fondos con más unicornios nuevos en ${lapso}`, (x) => `, ${antesTx(fB.get(x.id))}`)) : "")
    + (sube.length > 2 ? sec("m-s", "Los que van subiendo", `Los que más crecieron: ${lapso} contra los ${meses} anteriores.`, parejas(sube.map((x) => ({ l: fondo.get(x.id).nombre, v: x.v, antes: x.a, u: "/capital/" + x.id, t: `${fondo.get(x.id).nombre}: ${uni(x.v)}, ${antesTx(x.a)}` })))) : ""))}

  ${N ? parte("temas", "En qué invierten", "", (sector ? "" : sec("m-t", "De qué son los nuevos", `En ${lapso}, y cuántos había en los ${meses} anteriores.`, `<div class="m-conantes">${barrasG(tA.map(([l, v]) => ({ l, v, d: antesTx(tB.get(l)), u: con({ sector: l }), t: `${l}: ${uni(v)}, ${pct(v, N)} %, ${antesTx(tB.get(l))}` })), tA[0][1])}</div>`)
    + (los24.length > 20 ? sec("m-q", "Cómo ha cambiado", "Unicornios nuevos de cada tema, cada tres meses. Entre más fuerte el color, más llegaron.", mapa(bloques.map(nomBloque), temas24.map((t) => ({ l: t, v: bloques.map((b) => los24.filter((u) => (u.sector || "Otro") === t && b.includes(u.fecha.slice(0, 7))).length) })), (l, c, v) => `${l}, ${c}: ${uni(v)}`)) : ""))
    + (!sector && filaF.length > 2 ? sec("m-x", "En qué está cada fondo", `Los ${filaF.length} con más unicornios nuevos en ${lapso} y los ${colT.length} temas principales.`, mapa(colT, filaF, (l, c, v) => `${l} en ${c}: ${uni(v)}`)) : "")
    + (conEtapa > 4 ? sec("m-e", "En qué ronda llegaron", `La que los hizo unicornios. ${cifra(conEtapa)} de ${cifra(N)} dijeron cuál fue.`, barrasG(ETAPAS.map((l) => ({ l, v: eA.get(l) || 0, t: `${l}: ${uni(eA.get(l) || 0)}, ${pct(eA.get(l) || 0, conEtapa)} %` })), Math.max(...eA.values()))) : "")) : ""}

  ${N ? parte("lugares", "Dónde", "", `<div class="g-dos">${pais ? "" : sec("m-p", "Países", pA.length > 12 ? "Los 12 con más." : "", `<div class="m-conantes">${barrasG(pA.slice(0, 12).map(([l, v]) => ({ l, v, d: antesTx(pB.get(l)), b: flag(l), u: con({ pais: l }), t: `${l}: ${uni(v)}, ${antesTx(pB.get(l))}` })), pA[0][1])}</div>`)}${cA.length ? sec("m-c", "Ciudades", cA.length > 11 ? "Las 12 con más." : "", barrasG(cA.map(([l, v]) => ({ l, v, t: `${l}: ${uni(v)}` })), cA[0][1])) : ""}</div>`) : ""}

  ${N ? parte("empresas", "Las empresas", "", sec("m-u", "Los más recientes", "", `<div class="c-tabla-caja"><table class="s-tabla g-lt m-lista"><thead><tr><th>Fecha</th><th>Empresa</th><th>Valor</th><th>Quién invirtió</th></tr></thead><tbody>${ahora.slice(0, 15).map((u) => `<tr><td>${u.precision === 1 ? `${mes3(u.fecha)} ${u.fecha.slice(0, 4)}` : esc(fechaDia(u.fecha))}</td><td><a href="/unicornios/${esc(u.id)}"><b>${esc(u.empresa)}</b></a> <small>${esc(u.sector || "")}</small></td><td>${u.mas ? "Más de " : ""}${dinero(u.usd)}</td><td>${quienes(deQuien.get(u.id))}</td></tr>`).join("")}</tbody></table></div><p class="s-cuenta"><a href="/unicornios">Todos los unicornios</a></p>`)
    + (N > 5 ? sec("m-v", "Los que más valían al llegar", `En ${lapso}.`, `<div class="c-tabla-caja"><table class="s-tabla g-lt m-lista"><thead><tr><th>Fecha</th><th>Empresa</th><th>Valor</th><th>Quién invirtió</th></tr></thead><tbody>${[...ahora].sort((a, b) => b.usd - a.usd).slice(0, 10).map((u) => `<tr><td>${mes3(u.fecha)} ${u.fecha.slice(0, 4)}</td><td><a href="/unicornios/${esc(u.id)}"><b>${esc(u.empresa)}</b></a> <small>${esc(u.sector || "")}</small></td><td>${u.mas ? "Más de " : ""}${dinero(u.usd)}</td><td>${quienes(deQuien.get(u.id))}</td></tr>`).join("")}</tbody></table></div>`) : "")) : ""}

  ${parte("rondas", "Rondas del mes", `Aquí entran todas las empresas que levantaron dinero según las noticias, sean unicornios o no. ${rs.length ? `Del ${esc(fechaDia(rDesde))} al ${esc(fechaDia(hoy))}.` : ""}`, !rs.length ? `<p class="s-cuenta">No hay rondas en los últimos ${RONDAS_DIAS} días con esos filtros.</p>` : `<dl class="g-cifras m-cifras m-tres">${caja(cifra(rs.length), rs.length === 1 ? "empresa levantó dinero" : "empresas levantaron dinero", "")}${caja(rUsd ? dinero(rUsd) : "–", "en total", `${cifra(rCon)} dijeron cuánto`)}${caja(cifra(fR.size), "inversionistas distintos", "")}</dl>
    <div class="g-dos">${sector ? "" : sec("m-rt", "En qué", rT.length > 15 ? "Empresas por tema: los 15 con más." : "Empresas por tema.", barrasG(rT.slice(0, 15).map(([l, v]) => ({ l, v, u: con({ sector: l }) + "#rondas", t: `${l}: ${cifra(v)} ${v === 1 ? "empresa" : "empresas"}${rTusd.get(l) ? `, ${dinero(rTusd.get(l))}` : ""}` })), rT[0][1]))}${activos.length ? sec("m-ra", "Quién invirtió en más", "Empresas en las que entró cada quien.", barrasG(activos.map((x) => ({ l: x.nombre, v: x.n, u: "/capital/" + x.id, t: `${x.nombre}: ${cifra(x.n)} rondas${x.l ? `, encabezó ${cifra(x.l)}` : ""}` })), activos[0].n)) : ""}</div>
    ${rGrandes.length > 2 ? sec("m-rg", "Las más grandes", "Si los medios dieron montos distintos de la misma empresa, va el que más publicaron.", `<div class="c-tabla-caja"><table class="s-tabla g-lt m-lista"><thead><tr><th>Fecha</th><th>Empresa</th><th>Levantó</th><th>Quién invirtió</th></tr></thead><tbody>${rGrandes.map((r) => `<tr><td>${esc(fechaDia(r.fecha))}</td><td><b>${esc(r.empresa)}</b> <small>${esc(r.sector || "")}</small></td><td>${dinero(r.usd)}</td><td>${quienes(deRonda.get(r.id))}</td></tr>`).join("")}</tbody></table></div><p class="s-cuenta"><a href="/capital#c-rec">Todas las rondas, con sus noticias</a></p>`) : ""}
    ${levantan.length ? sec("m-rl", "Fondos que juntaron dinero para invertir", "En millones de dólares.", `<div class="m-anchas">${barrasG(levantan.map((r) => ({ l: sinParen(r.empresa), v: Math.round(r.usd / 1e6), t: `${r.empresa}: ${dinero(r.usd)}, ${fechaDia(r.fecha)}` })), levantan[0].usd / 1e6)}</div>`) : ""}`)}
  <p class="s-cuenta c-nota-pie">${fresco?.t ? `El último unicornio entró el ${esc(fechaDia(diaMx(fresco.t)))}. ` : ""}El monitor se actualiza solo. Cuenta lo que se ha publicado: una empresa cuyo dato no salió en ningún medio no aparece, y los meses recientes pueden subir.${fresco?.sinmes ? ` ${cifra(fresco.sinmes)} unicornios de estos 24 meses solo dicen el año; esos están en las <a href="/unicornios/reportes">gráficas históricas</a>, no aquí.` : ""} Las empresas con sede en dos países cuentan en los dos. No es una recomendación para invertir.</p>${PISTA_JS}`;
  const ld = { "@context": "https://schema.org", "@type": "Dataset", name: "Monitor de venture capital: unicornios nuevos por mes, fondo, tema y país", description: `${cifra(de24.length)} empresas que llegaron a valer mil millones de dólares en los últimos 24 meses, con quién invirtió en ellas, y las rondas del último mes en las noticias.`, url: BASE + YO, inLanguage: "es-MX", creator: { "@id": BASE + "/#casa" }, isAccessibleForFree: true, temporalCoverage: `${P24.desde}/..`, isPartOf: { "@id": BASE + "/#sitio" } };
  const r = new Response(pagina({ titulo: "Monitor de venture capital: en qué invierten los fondos · Noticias CapitalTorreon", descripcion: `${cifra(de24.length)} unicornios nuevos en 24 meses, mes a mes: qué fondos están en más, en qué temas y países invierten y las rondas más grandes del mes.`, canonica: BASE + YO, robots: url.search ? NO_INDEXAR : INDEXAR, migas: [["Unicornios", BASE + "/unicornios"], ["Monitor", BASE + YO]], claro, cuerpo, ld, modo: "unicornios" }), { headers: cabeceras() });
  const copia = new Response(r.clone().body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } }); if (base.length && historia.length) ctx.waitUntil(caches.default.put(llave, copia).catch(() => {}));
  return r;
}
