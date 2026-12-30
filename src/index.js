// RLR · Ricardo López Reyero · Noticias CapitalTorreon · noticias.capitaltorreon.com
// La puerta: entrega el feed de cada persona, recibe sus gustos y manda a su buscador por noticias.
import { verificarPase } from "./verificar.js";
import { robots, llms, feed, apiAbierta, mcp, insertar, oembed, paginaConectar, aceptarConexion, aguanta, demasiado } from "./abierto.js";
import { paginaAgentes, paginaCodigo, paginaManifiesto, manifiestoMd } from "./sitios.js";
import { pendienteDe, confirmarPlatica, descartarPlatica } from "./platica.js";
import { conMarca, MARCA } from "./marca.js";
import { asegurarFotos, fotoCaida } from "./garantia.js";
import { asuntosAlDia, asuntosDe, historiasQuitadas, juntarHistorias, yaContadas, relacionadas } from "./asuntos.js";
import { recuadro, ganchosApi, enviarGanchos } from "./ganchos.js";
import { Buscador, importanteDe, SEGUNDOS_EDICION, SEGUNDOS_PRIMERA, SEGUNDOS_SIGUIENTE } from "./buscador.js";
import { PORTADA, CORTE, CORTE_SUAVE, tope, gustoDe, puntajeBase, clavesDe, parecidas, aprendido, agrupar, porDescubrir } from "./puntaje.js";
import { senal, modeloDe, quitadasDe, cuentasDe, aprendizajeDe, ponerAlDia, TIPOS } from "./aprendizaje.js";
import { acomodar, anotarLecturas, gente, paisDeRed, sigueCon, retrato, cambiarRetrato, adoptarLecturas } from "./lectura.js";
import { TEMAS } from "./fuentes.js";
import { PAISES, lugarDe, ponerLugar, DE_ENTRADA, conLugar, esDeSuCiudad } from "./lugar.js";
import { perfilDe, pulirDictado, interesesDeArchivo, GUSTOS_DE_CASA, PERFIL_DE_CASA, horaCara } from "./ia.js";
import { llavesDe, subValida, avisarA } from "./empuje.js";
import { avisosDe, guardarAvisos, resumenes, mandarResumen, relojDe, DE_CASA } from "./avisos.js";
import { mediosDe, agregarMedio, quitarMedio, elegirMedios, TOP30, esDeSusMedios, TOPE_MEDIOS } from "./medios.js";
import { bienvenida, correosPendientes, sitioCorreos } from "./correos.js";
import { semanales, semanalDe, apiSemanal, limpiarSemanales } from "./semanal.js";
import { anotar, tablero, esDueno } from "./uso.js";
import { claridad } from "./claridad.js";
import { deSusEmpresas, etiquetasAlDia, etiquetasTablero } from "./persona.js";
import { dineroAlDia } from "./dinero.js";
import { contarPulso, contarRobot, armarFoto, fotoDe, historiasAlDia, documentoMonitor } from "./monitor.js";
import { capaDe, capaVacia, guardarCapa, malasAhora, vetoDe, claveVeto, conCapa, NOMBRES_GRUPOS, TOPE_NUNCA } from "./capa.js";
import { abrirLote, cerrarLote, lotesDe, vistaLotes, filtroDeLote, limpiarLotes, edicionDe, EDICION } from "./lotes.js";
import { vozDe, audioVoz, nuevasHoy, NUEVAS_AL_DIA } from "./voz.js";
import { directorio, sitioMedio, sitioIndependientes, sitioBuscar, sitioNotificaciones, sitioAds, mapaDelSitio, medioAlDia, directorioReporteros, sitioReportero, sitioNoticia, directorioTemas, sitioTema, nombreMedio, directorioPapers, sitioPaper, imagenPaper, lugaresPapers, temasPapers, archivoPapers, mexicoPapers, monetizablesPapers, fichasPapers, autoresPapers } from "./sitios.js";
import { directorioCapital, sitioFondo, listaFondos, fichasDeFondo, correosDeFondo, mapaCapital } from "./fondos_sitio.js";
import { etiquetarPendientes } from "./etiquetas.js";
import { leerRondas } from "./rondas.js";
import { angulos } from "./angulos.js";
import { capitalAlDia } from "./capital.js";
import { papersAlDia } from "./papers.js";
import { avisarBuscadores } from "./buscadores.js";
import { mapaPaises, paisDe, paisesPendientes, paisesFuera, guardarPaisesFuera, paisesConNoticias } from "./paises.js";
import { cuentasTemas } from "./temas-finos.js";
import { buscar, clicBuscar } from "./buscar.js";
import { suscripcionesDe, estadoDe, cambiarSuscripcion, marcarVisto, todoVisto, enviarSuscripciones, FRECUENCIAS } from "./suscripciones.js";
import { evaluarCandidatos, leerIndependientes, retraducir } from "./independientes.js";
import { apiPapers } from "./papers_yo.js";
import { rutaUnicornios, mapaUnicornios } from "./unicornios_sitio.js";
import { unicorniosAlDia, apiUnicornios } from "./unicornios.js";
import { svgReportero, svgNoticia, servirTarjeta, fotoCuadrada } from "./tarjeta.js";
import { anotarLlegada, adoptarReferido, invitacionDe, referidosTablero, codigoValido, extrasDe, invitacionesVistas, ponerPublico } from "./referidos.js";
import { mejorarFotos, llaveMejorada, pedirFoto, FOTO_SQL } from "./fotos.js";
import { marcarClaves, CLAVES_SQL, clavesEn } from "./claves.js";
import qrcode from "qrcode-generator";
import { rutaHoja } from "./hojas.js";
import { exponer, despertarAlmacen, estadoAlmacen, alimentarTanda } from "./completa.js";
import { ordenar, arrancarOrdenes, trabajar, estadoFabrica } from "./fabrica.js";
export { Almacen } from "./completa.js";
export { Asuntos } from "./asuntos.js";
import { repasarFirmas, FIRMA_SQL, conFirma, idValido } from "./reporteros.js";
import { rachaDe, marcarDia, adoptarRacha, presente, nuevasDeEquipo, recordarRachas } from "./racha.js";
import { saldoDe, comprar, confirmarCompra, conciliar, adoptarSaldo, COBRO_ACTIVO } from "./recargas.js";
import { vigilar, revisarNombre, seguir, dejarDeSeguir, avisarDe, seguidasDe, sembrarSeguidas, feedPersonas, nuevasDePersonas, TOPE_SEGUIDAS } from "./personas.js";

export { Buscador };

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // firma de autoría
const DIA = 864e5, HORA = 36e5;

const json = (datos, estado = 200) => new Response(JSON.stringify(datos), { status: estado, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const marcas = (n) => Array(n).fill("?").join(",");
const esId = (x) => typeof x === "string" && /^[0-9a-f]{18}$/.test(x);

// RLR · quién pide: su cuenta de la casa si entró, o este equipo si no
async function quienEs(req, env, url) {
  const aut = req.headers.get("authorization") || "";
  if (aut.startsWith("Bearer ")) {
    const pase = aut.slice(7);
    if (env.LOCAL === "1" && pase.startsWith("prueba:")) return { id: "g:" + pase.slice(7, 40), cuenta: true, correo: pase.slice(7, 40) + "@prueba.local", nombre: "Prueba Local" };
    const c = await verificarPase(pase, url.hostname).catch(() => null);
    if (c?.sub) return { id: "g:" + c.sub, cuenta: true, correo: typeof c.email === "string" ? c.email : "", nombre: typeof c.name === "string" ? c.name : "" };
  }
  const equipo = req.headers.get("x-equipo") || "";
  if (/^[a-z0-9-]{16,40}$/i.test(equipo)) return { id: "e:" + equipo.toLowerCase(), cuenta: false };
  return { id: "", cuenta: false };
}

const personaDe = (env, id) => (id ? env.DB.prepare("SELECT gustos, perfil FROM personas WHERE quien = ?").bind(id).first() : null);
const buscadorDe = (env, id) => env.BUSCADOR.get(env.BUSCADOR.idFromName(id));
function perfilGuardado(p) { try { const o = JSON.parse(p?.perfil || "null"); return o && (o.temas?.length || o.consultas?.length) ? o : null; } catch { return null; } }
// RLR · guarda lo que le gusta a la persona y deja que su motor lo vuelva a calificar todo
// RLR · lo que su IA le preseleccionó: gustos, a quién sigue y lo que nunca quiere ver
async function aplicarDeIa(env, quien, c) {
  if (c.gustos) await ponerGustos(env, quien, c.gustos);
  for (const n of (c.personas || []).slice(0, 10)) await seguir(env, quien, n, TOPE_SEGUIDAS).catch(() => null);
  if (c.nunca?.length) { const capa = await capaDe(env, quien.id); await guardarCapa(env, quien.id, { nunca: [...new Set([...(capa.nunca || []), ...c.nunca])].slice(0, TOPE_NUNCA) }).catch(() => null); }
}
async function ponerGustos(env, quien, texto) {
  const db = env.DB, ahora = Date.now();
  if (!texto) await db.prepare("DELETE FROM personas WHERE quien = ?").bind(quien.id).run();
  else {
    const perfil = (await perfilDe(env, texto)) || { temas: PERFIL_DE_CASA.temas, consultas: texto.split(/[,.;\n]+/).map((x) => x.trim()).filter((x) => x.length > 3 && x.length < 60).slice(0, 8).map((q) => ({ q, i: "es" })), resumen: "" };
    await db.prepare("INSERT INTO personas (quien, gustos, perfil, creado, cambiado) VALUES (?, ?, ?, ?, ?) ON CONFLICT (quien) DO UPDATE SET gustos = excluded.gustos, perfil = excluded.perfil, cambiado = excluded.cambiado").bind(quien.id, texto, JSON.stringify(perfil), ahora, ahora).run();
  }
  // Los gustos cambiaron: lo calificado con los de antes ya no vale (lo visto y lo votado se queda)
  await db.batch([
    db.prepare("DELETE FROM afinidad WHERE quien = ? AND voto = 0 AND visto = 0").bind(quien.id),
    db.prepare("UPDATE afinidad SET puntaje = 0, fino = NULL, interes = NULL WHERE quien = ? AND voto = 0 AND visto = 1").bind(quien.id),
  ]);
}

// RLR · el feed: cada noticia recibe su puntaje para ESTA persona; solo entra lo que pasa el corte,
// y sale ordenado por puntaje y frescura, variado y con lo ya visto hasta abajo
async function armarFeed(env, quien, propio, perfil, o) {
  const db = env.DB, yo = quien.id || "nadie";
  // RLR · su capa: cuántas malas acepta hoy (en «Buenas») y lo que nunca quiere ver
  const capa = quien.id ? await capaDe(env, quien.id) : capaVacia();
  if (o.porDia && capa.cambiado) o = { ...o, tono: "buena" };              // su resumen también respeta su ritmo
  const mez = o.tono === "buena" && !o.guardadas ? malasAhora(capa, o.t0).pct : 0;
  const veto = o.guardadas ? null : vetoDe(capa);
  // La lista se congela al armarla: las páginas que siguen salen de esa misma lista, aunque ya haya visto algunas
  const clave = [o.tono || "", o.temas.join("."), o.t0, mez || "", claveVeto(capa), o.lote || ""].join("|");
  if (o.corte && quien.id && o.desde > 0) {
    const c = await db.prepare("SELECT ids, creado FROM cortes WHERE quien = ? AND clave = ?").bind(yo, clave).first();
    if (c) {
      // RLR · lo ya entregado se queda en su lugar; lo que falta se vuelve a acomodar con lo que leyó, guardó o quitó mientras tanto
      let lista = JSON.parse(c.ids);
      const resto = lista.slice(o.desde), nuevo = await acomodar(env, yo, resto.map((x) => x[0]), c.creado, { antes: lista.slice(Math.max(0, o.desde - 3), o.desde).map((x) => x[0]), sinGustos: !propio }).catch((e) => { console.warn("acomodar", e?.message || e); return null; });
      if (nuevo) {
        const por = new Map(resto.map((x) => [x[0], x])); lista = lista.slice(0, o.desde).concat(nuevo.map((id) => por.get(id)));
        await db.prepare("UPDATE cortes SET ids = ?, creado = ? WHERE quien = ? AND clave = ?").bind(JSON.stringify(lista), Date.now(), yo, clave).run();
      }
      return { fichas: await fichasDeCorte(env, yo, lista.slice(o.desde, o.desde + o.n)), sigue: lista.length > o.desde + o.n }; }
  }
  const cond = ["a.titulo IS NOT NULL", "COALESCE(u.voto, 0) >= 0"], args = [yo];
  if (o.guardadas) cond.push("u.voto = 1");
  else if (o.en) cond.push("a.calidad >= 3", propio ? "u.puntaje IS NOT NULL" : "(p.puntaje IS NOT NULL OR u.puntaje IS NOT NULL)");   // un lote congelado no caduca
  else { cond.push("a.calidad >= 3", "a.publicado > ?", propio ? "u.puntaje IS NOT NULL" : "(p.puntaje IS NOT NULL OR u.puntaje IS NOT NULL)"); args.push(o.t0 - 4 * DIA); }
  // RLR · el lote: solo sus noticias (congelado) o todo lo que no salió en las dos recargas anteriores (en curso)
  // La edición se arma sin malas; si las tiene prendidas, se le suman las importantes de ese mismo día
  const conMalas = !!(o.fijo && o.fin && (!o.tono || o.tono.includes("mala")));
  if (o.en && conMalas) { cond.push("(a.id IN (SELECT value FROM json_each(?)) OR (a.tono = 'mala' AND a.calidad >= 5 AND a.publicado > ? AND a.publicado <= ?))"); args.push(JSON.stringify(o.en), o.fin - 30 * HORA, o.fin); }
  else if (o.en) { cond.push("a.id IN (SELECT value FROM json_each(?))"); args.push(JSON.stringify(o.en)); }
  if (o.fuera?.length) { cond.push("a.id NOT IN (SELECT value FROM json_each(?))"); args.push(JSON.stringify(o.fuera)); }
  if (o.edicion) cond.push("COALESCE(a.tono, '') <> 'mala'");                // la edición del día: puras buenas (y neutras)
  if (mez) cond.push("a.tono IN ('buena', 'mala')");
  else if (o.tono) { const ts = o.tono.split(","); cond.push(`COALESCE(NULLIF(a.tono, ''), 'neutra') IN (${marcas(ts.length)})`); args.push(...ts); }
  if (o.temas.length) { cond.push(`a.tema IN (${marcas(o.temas.length)})`); args.push(...o.temas); }
  const r = await db.prepare(`SELECT a.id, a.titulo, a.resumen, a.fuente, a.pais, a.tema, a.publicado, a.dominio, a.calidad, a.tono, a.etiquetas, ${FOTO_SQL},
      u.puntaje AS pu, u.fino AS fu, u.interes AS iu, p.puntaje AS pp, p.fino AS fp, p.interes AS ip,
      COALESCE(u.visto, 0) AS visto, COALESCE(u.voto, 0) AS voto, COALESCE(u.clic, 0) AS clic
    FROM articulos a
    LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ?
    LEFT JOIN afinidad p ON p.art = a.id AND p.quien = '${PORTADA}'
    WHERE ${cond.join(" AND ")}
    ORDER BY (a.calidad >= 8 OR (a.tema IN ('mundo', 'mexico') AND a.calidad >= 6)) DESC, ${propio ? "COALESCE(u.fino, u.puntaje)" : "COALESCE(p.fino, p.puntaje, u.fino, u.puntaje)"} DESC, a.publicado DESC LIMIT 1200`).bind(...args).all();

  // Lo aprendido de lo que lee, abre, guarda, quita y deja pasar (de siempre, con lo reciente pesando más), y lo que otros sí terminaron
  const [modelo, quitadas, suyos, lugar, demas, red, deEmpresa] = o.guardadas || !quien.id ? [null, [], [], null, new Map(), "", new Map()]
    : await Promise.all([modeloDe(env, quien.id, o.t0), quitadasDe(env, quien.id).then((t) => t.map(clavesDe)), mediosDe(env, quien.id).then((m) => m.map((x) => x.dominio)), lugarDe(env, quien.id), gente(env, quien.id), paisDeRed(env, quien.id),
      deSusEmpresas(env, quien.id, o.t0 - 10 * 864e5).catch(() => new Map())]);                                // RLR · las empresas que sigue (src/persona.js)
  const como = { sinGustos: !propio, ahora: o.t0 };
  const intereses = (propio ? perfil?.intereses : PERFIL_DE_CASA.intereses) || [];
  // RLR · los países que quitó de su feed (el país del medio, donde se escribió la noticia)
  const [fuera, mp] = await Promise.all([quien.id && !o.guardadas ? paisesFuera(env, quien.id) : [], mapaPaises(env)]);
  const sinPais = new Set(fuera);

  let filas = r.results.filter((x) => (!sinPais.size || !sinPais.has(paisDe(mp, x.dominio))) && (!quitadas.length || !quitadas.some((k) => parecidas(clavesDe(x.titulo), k))) && !(veto && veto(x.titulo, x.resumen, x.fuente, x.dominio))).map((x) => {
    const suya = propio || x.pp == null, interes = suya ? x.iu : x.ip;
    const gusto = gustoDe(suya ? x.pu : x.pp, suya ? x.fu : x.fp);
    const cerca = lugar ? (esDeSuCiudad(lugar, x.titulo + " " + (x.resumen || "")) ? 2 : x.pais === lugar.pais ? 1 : 0) : 0;
    return { cerca, red: !lugar && red && x.pais === red ? 1 : 0, id: x.id, d: x.dominio, tm: x.tema, e: x.etiquetas, k: clavesDe(x.titulo), pub: x.publicado, gusto, cal: x.calidad ?? 5, tono: x.tono, foto: x.foto, visto: x.visto, voto: x.voto, clic: x.clic,
      eje: interes != null && intereses[interes] ? "i" + interes : x.tema, interes: interes != null ? intereses[interes] || "" : "", pre: puntajeBase(gusto, x.calidad) - (x.foto ? 0 : 6) };
  });

  let lista;
  if (o.guardadas) lista = filas.map((x) => ({ ...x, pts: tope(Math.round(puntajeBase(x.gusto, x.cal)), 0, 100), s: x.pub }));
  else {
    filas.sort((a, b) => b.pre - a.pre);
    agrupar(filas);
    // RLR · una historia, una tarjeta: las que cuentan lo mismo se juntan aunque sean de otro día o de otro medio (src/asuntos.js)
    const [historias, sinHistoria, contada] = await Promise.all([asuntosDe(env, filas.map((x) => x.id)), quien.id ? historiasQuitadas(env, quien.id) : new Set(), o.edicion && o.previos ? yaContadas(env, o.previos) : null]);
    juntarHistorias(filas, historias);
    if (sinHistoria.size) filas = filas.filter((x) => !sinHistoria.has(x.asunto));
    if (contada) filas = filas.filter((x) => !contada(x));
    if (contada) juntarHistorias(filas, historias);
    for (const x of filas) x.grupo.cmax = Math.max(x.grupo.cmax || 0, x.cal); // la nota mejor calificada de cada historia
    for (const x of filas) {
      let pts = o.tono === "mala" ? 35 + 4.5 * x.cal + 0.25 * x.gusto - (x.foto ? 0 : 6) : x.pre;
      const suyo = aprendido(modelo, x, como);
      x.suyo = suyo; pts += suyo + (demas.get(x.id) || 0) + (deEmpresa.get(x.id) || 0);                                                     // lo que él enseñó, y lo que otros sí terminaron de leer
      if (esDeSusMedios(suyos, x.d)) pts += 8;                                                  // de sus medios favoritos
      if (x.cerca) pts += x.cerca === 2 ? 8 : 4;                                                // de su ciudad (o de su país): le toca de cerca
      else if (x.red) pts += 2;                                                                 // no ha dicho dónde vive: el país por donde entra pesa la mitad
      pts += x.lugar === 0 ? Math.min(6, 2 * (x.grupo.medios.size - 1)) : -8 * x.lugar;   // varios medios la cuentan: sube la mejor, bajan las repetidas
      if (!mez && o.tono !== "mala" && x.tono === "mala") pts -= 6;                             // junto a las demás, lo malo necesita más mérito
      if (o.edicion && x.tono === "buena") pts += 4;                                            // en la edición, lo bueno va primero
      // RLR · lo más importante del mundo hoy sale aunque no sea de sus temas: la cuentan muchos medios a la vez, o varios y es de portada
      const cobertura = x.grupo.medios.size, cmax = x.grupo.cmax, quitoParecida = suyo < -10;
      x.mundo = !o.edicion && x.lugar === 0 && !quitoParecida && (o.tono !== "buena" || (mez && x.tono === "mala"))   // la edición es solo de lo suyo
      && ((cmax >= 6 && cobertura >= 5) || (cmax >= 7 && cobertura >= 3) || (cmax >= 9 && cobertura >= 2)) ? 1 : 0;
      if (x.mundo) pts = Math.max(pts, Math.min(x.gusto >= 45 ? 90 : 81, 70 + cmax + 2 * cobertura)); // si no es de sus temas, entra pero sin acaparar
      // RLR · las malas que aceptó para hoy se llenan con las más importantes (no con las que más le gustarían: casi nunca le gustan)
      if (mez && x.tono === "mala" && x.lugar === 0 && !quitoParecida && (cmax >= 6 || x.mundo)) pts = Math.max(pts, Math.min(84, 72 + cmax + 2 * cobertura));
      x.pts = tope(Math.round(pts), 0, 100);
      x.yaVista = x.visto || x.clic || x.voto > 0 || (x.lugar > 0 && x.grupo.visto);
    }
    const corte = filas.filter((x) => x.pts >= CORTE && !x.yaVista).length >= 12 ? CORTE : CORTE_SUAVE;
    lista = o.en ? filas : filas.filter((x) => x.pts >= corte);   // lo que entró a un lote ya no sale de él
    // RLR · para que nadie quede encerrado en lo mismo: lo muy bueno de temas que casi no ha leído, una de cada nueve («Para descubrir»)
    // Y lo que pasaría el corte por bueno pero bajó solo porque no suele leerlo, para que de cada cinco por lo menos una sea distinta
    if (!o.en && o.tono !== "mala" && modelo?.fuertes >= 8) for (const x of filas) {
      if (porDescubrir(modelo, x)) x.descubre = 1;
      if (x.pts < corte && !x.yaVista && (x.descubre || (x.lugar === 0 && x.pre >= corte && x.suyo > -8 && x.tono !== "mala"))) { x.pts = corte; x.aparte = 1; lista.push(x); }
    }
    // Las malas que acepta en «Buenas» son solo las que importan: de portada o que cuentan muchos medios
    if (mez) lista = lista.filter((x) => x.tono !== "mala" || x.cal >= 6 || x.mundo);
    // Las repetidas de una historia no salen sueltas: van atrás de la principal, que toma el lugar de la primera que salió
    if (o.fijo) { const pos = new Map(o.en.map((id, i) => [id, i])); for (const x of lista) if (x.grupo?.asunto) x.pos = Math.min(...lista.filter((y) => y.grupo === x.grupo).map((y) => pos.get(y.id) ?? 1e9)); }
    const primera = new Map(); for (const x of lista) if (x.grupo?.asunto && !(primera.get(x.grupo)?.lugar <= x.lugar)) primera.set(x.grupo, x);
    lista = lista.filter((x) => !x.grupo?.asunto || primera.get(x.grupo) === x);
    if (o.edicion || o.semana) lista = lista.filter((x) => x.lugar === 0);                                // en la edición, cada historia una sola vez (la mejor contada)
    for (const x of lista) {
      const horas = Math.max(0, (o.t0 - x.pub) / HORA);
      // Para lo mejor de la semana cuenta lo que vale, no qué tan nueva es ni si ya la vio; lo que guardó o abrió, un poco más
      x.s = o.semana ? x.pts + (x.voto > 0 ? 6 : 0) + (x.clic ? 3 : 0) + (x.foto ? 2 : 0) : x.pts * (0.5 + 0.5 * Math.exp(-horas / 26)) * (x.yaVista ? 0.3 : 1);
    }
    // RLR · la edición sale en el orden en que se escogió en la mañana, todo el día
    if (o.fijo) {
      const pos = new Map(o.en.map((id, i) => [id, i]));
      // Las malas de ese día: solo las que pasan el corte, cada historia una vez, y repartidas (una por cada tres de las otras)
      const suyas = conMalas ? lista.filter((x) => !pos.has(x.id) && x.pts >= corte && x.lugar === 0).sort((a, b) => b.pts - a.pts).slice(0, o.tono === "mala" ? 40 : Math.ceil(lista.filter((x) => pos.has(x.id)).length / 3)) : [];
      const donde = new Map(suyas.map((x, k) => [x.id, 3 * k + 2.5]));
      lista = lista.filter((x) => pos.has(x.id) || donde.has(x.id));
      for (const x of lista) x.s = -(x.pos < 1e9 ? x.pos : pos.get(x.id) ?? donde.get(x.id));
    }
  }
  lista.sort((a, b) => b.s - a.s);

  // Que no salgan tres seguidas del mismo medio, ni un solo interés acapare, ni la misma noticia dos veces de corrido
  const orden = [], resto = lista.slice(), hasta = o.corte && quien.id && !o.guardadas ? 300 : o.desde + o.n + 1;
  // RLR · sus malas de hoy, repartidas: con 20 %, a lo más una de cada cinco y nunca dos juntas al principio
  let malas = 0;
  const conVariedad = !o.fijo && !o.guardadas && !o.semana && o.temas.length !== 1 && resto.some((x) => x.suyo >= 5);
  const cabe = (x) => !mez || x.tono !== "mala" || (malas + 1) <= (mez / 100) * (orden.length + 1);
  while (resto.length && orden.length < hasta) {
    let k = 0;
    if (!o.guardadas && !o.fijo) {
      const ultimos = orden.slice(-3).map((x) => x.d), cerca = orden.slice(-14);
      const repite = (x) => cerca.some((y) => y.grupo === x.grupo || parecidas(x.k, y.k));
      const mira = resto.slice(0, 24);
      const cuenta = {}; if (o.temas.length !== 1) for (const y of orden.slice(-3)) cuenta[y.eje] = (cuenta[y.eje] || 0) + 1;
      // Lo que solo entró por variedad espera su turno: no se cuela por su cuenta
      k = mira.findIndex((x) => cabe(x) && !x.aparte && !ultimos.includes(x.d) && (cuenta[x.eje] || 0) < 2 && !repite(x));
      // RLR · lo de su ciudad no se queda abajo: si en las últimas 6 no salió nada de ahí, entra la mejor que haya
      if (lugar?.ciudad && orden.length >= 2 && !orden.slice(-6).some((y) => y.cerca === 2)) {
        const c = resto.findIndex((x) => x.cerca === 2 && !x.yaVista && !repite(x) && cabe(x));
        if (c >= 0) k = c;
      }
      // RLR · que nadie quede encerrado en lo suyo: tras cuatro seguidas de lo que siempre lee, entra una distinta; y una de cada nueve, para descubrir
      const otra = (si) => { const c = resto.findIndex((x) => si(x) && !x.yaVista && !ultimos.includes(x.d) && !repite(x) && cabe(x)); if (c >= 0) { k = c; porVariedad = resto[c]; } return c >= 0; };
      let porVariedad = null;
      if (conVariedad && orden.length >= 4) { if (orden.length >= 6 && !orden.slice(-8).some((y) => y.descubre && y.fueVariedad) && otra((x) => x.descubre)); else if (orden.slice(-4).every((y) => y.suyo >= 5)) otra((x) => x.suyo < 5); }
      if (porVariedad) porVariedad.fueVariedad = 1;
      const turno = (x) => cabe(x) && !x.aparte;
      if (k < 0) k = mira.findIndex((x) => turno(x) && !ultimos.includes(x.d) && !repite(x));
      if (k < 0) k = mira.findIndex((x) => turno(x) && !repite(x));
      if (k < 0) k = resto.findIndex(turno);
      if (k < 0) break;                                                  // solo quedan malas y ya llegó a las de hoy
    }
    const x = resto.splice(k, 1)[0];
    if (x.tono === "mala") malas++;
    orden.push(x);
  }
  if (o.soloIds) return { ids: orden.map((x) => [x.id, x.yaVista ? 1 : 0]) };
  let resumen = orden.map((x) => [x.id, x.pts, x.interes || "", x.grupo && x.lugar === 0 ? x.grupo.medios.size : 1, x.mundo ? 1 : 0, x.cerca === 2 ? 1 : 0, x.descubre && x.fueVariedad ? 1 : 0]);
  // RLR · la edición de hoy no cambia de noticias ni mueve lo que ya vio; lo que le falta sí se acomoda con lo que ha leído en el día
  if (o.fijo && quien.id && resumen.length > 3) {
    const nuevo = await acomodar(env, yo, resumen.map((x) => x[0]), o.fin || o.t0, { sinGustos: !propio }).catch(() => null);
    if (nuevo) { const por = new Map(resumen.map((x) => [x[0], x])); resumen = nuevo.map((id) => por.get(id)); }
  }
  if (hasta === 300 && orden.length) {
    await db.batch([
      db.prepare("INSERT INTO cortes (quien, clave, ids, creado) VALUES (?, ?, ?, ?) ON CONFLICT (quien, clave) DO UPDATE SET ids = excluded.ids, creado = excluded.creado").bind(yo, clave, JSON.stringify(resumen), Date.now()),
      db.prepare("DELETE FROM cortes WHERE quien = ? AND clave NOT IN (SELECT clave FROM cortes WHERE quien = ? ORDER BY creado DESC LIMIT 8)").bind(yo, yo),
    ]);
  }
  const pagina = resumen.slice(o.desde, o.desde + o.n);
  if (!pagina.length) return { fichas: [], sigue: false };
  return { fichas: await fichasDeCorte(env, yo, pagina), sigue: orden.length > o.desde + o.n };
}

// RLR · de [id, puntaje, interés, medios] a la tarjeta, con lo que la persona ya hizo con ella (lo que quitó ya no sale)
async function fichasDeCorte(env, yo, pagina) {
  if (!pagina.length) return [];
  const det = await env.DB.prepare(`SELECT a.id, a.url, a.titulo, a.resumen, a.fuente, a.dominio, a.publicado, a.tema, a.tono, ${FOTO_SQL}, ${FIRMA_SQL}, (a.importante IS NOT NULL) AS lista, ${CLAVES_SQL},
      COALESCE(u.voto, 0) AS voto, COALESCE(u.visto, 0) AS visto, COALESCE(u.clic, 0) AS clic
    FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? WHERE a.id IN (${marcas(pagina.length)})`).bind(yo, ...pagina.map((x) => x[0])).all();
  const porId = new Map(det.results.map((x) => [x.id, x])), mp = await mapaPaises(env);
  return pagina.map(([id, pts, por, medios, mundo, cerca, descubre]) => {
    const a = porId.get(id); if (!a || a.voto < 0 || !a.titulo) return null;
    return conFirma({ id: a.id, t: a.titulo, r: a.resumen || "", f: a.fuente || a.dominio, d: a.dominio || "", u: a.url, p: a.publicado, tema: a.tema, tono: a.tono, foto: a.foto || 0, fc: a.fc || undefined, fn: (a.foto && a.fn) || undefined, cl: clavesEn(a.claves, a.resumen), lista: a.lista ? 1 : 0, voto: a.voto, visto: a.visto || a.clic ? 1 : 0, pts, por, medios, mundo: mundo ? 1 : 0, cerca: cerca ? 1 : 0, desc: descubre ? 1 : undefined, pm: paisDe(mp, a.dominio) || undefined }, a.firma);
  }).filter(Boolean);
}

// RLR · atrás de cada tarjeta, las demás notas de la misma historia (se pasan de lado a lado)
async function conRelacionadas(env, quien, fichas) {
  const rel = await relacionadas(env, fichas.map((f) => f.id)); if (!rel.size) return;
  const ids = [...new Set([...rel.values()].flatMap((x) => x.ids))], hechas = new Map();
  await Promise.all(Array.from({ length: Math.ceil(ids.length / 80) }, async (_, k) => { for (const f of await fichasDe(env, quien, ids.slice(k * 80, k * 80 + 80))) { delete f.hoy; hechas.set(f.id, f); } }));
  for (const f of fichas) { const g = rel.get(f.id); if (!g) continue; const l = g.ids.map((id) => hechas.get(id)).filter(Boolean); if (l.length) { f.rel = l; f.hist = { n: g.nombre, c: g.notas, m: g.medios }; } }
}

// RLR · unas cuantas noticias por su id, tal como le quedan a esta persona (las de su resumen)
async function fichasDe(env, quien, ids) {
  if (!ids.length) return [];
  const r = await env.DB.prepare(`SELECT a.id, a.url, COALESCE(a.titulo, a.titulo_orig) AS t, COALESCE(a.resumen, a.desc_orig, '') AS r, a.fuente, a.dominio, a.publicado, a.tema, a.tono, a.calidad,
      ${FOTO_SQL}, ${FIRMA_SQL}, (a.importante IS NOT NULL) AS lista, ${CLAVES_SQL}, u.puntaje AS pu, u.fino AS fu, p.puntaje AS pp, p.fino AS fp,
      COALESCE(u.voto, 0) AS voto, COALESCE(u.visto, 0) AS visto, COALESCE(u.clic, 0) AS clic
    FROM articulos a LEFT JOIN afinidad u ON u.art = a.id AND u.quien = ? LEFT JOIN afinidad p ON p.art = a.id AND p.quien = '${PORTADA}'
    WHERE a.id IN (${marcas(ids.length)}) AND COALESCE(u.voto, 0) >= 0`).bind(quien.id || "nadie", ...ids).all();
  const porId = new Map(r.results.map((x) => [x.id, x])), mp = await mapaPaises(env);
  return ids.map((id) => porId.get(id)).filter(Boolean).map((a) => {
    const suya = a.pu != null && a.pu > 0, base = suya ? a.pu : a.pp;
    return { id: a.id, t: a.t, r: a.r, f: a.fuente || a.dominio, d: a.dominio || "", u: a.url, p: a.publicado, tema: a.tema || "otros", tono: a.tono || "", foto: a.foto || 0, fc: a.fc || undefined, fn: (a.foto && a.fn) || undefined, cl: clavesEn(a.claves, a.r), lista: a.lista ? 1 : 0, voto: a.voto, visto: a.visto || a.clic ? 1 : 0,
      pts: base == null ? 0 : tope(Math.round(puntajeBase(gustoDe(base, suya ? a.fu : a.fp), a.calidad)), 0, 100), por: "", medios: 1, hoy: 1, pm: paisDe(mp, a.dominio) || undefined, ...conFirma({}, a.firma) };
  });
}

async function gastar(env, llave, tope) {
  const dia = new Date().toISOString().slice(0, 10);
  const hoy = await env.DB.prepare("SELECT n FROM cuotas WHERE quien = ? AND dia = ?").bind(llave, dia).first();
  if ((hoy?.n || 0) >= tope) return false;
  await env.DB.prepare("INSERT INTO cuotas (quien, dia, n) VALUES (?, ?, 1) ON CONFLICT (quien, dia) DO UPDATE SET n = n + 1").bind(llave, dia).run();
  return true;
}

// RLR · quien no ha dicho sus gustos comparte la búsqueda de la casa; quien sí, tiene la suya
// RLR · qué buscador le toca: el suyo si dijo sus gustos o si ya enseñó lo suficiente con el uso; si no, el de la casa
async function planDe(env, quien, apr) {
  const [persona, lugar, capa] = await Promise.all([personaDe(env, quien.id), lugarDe(env, quien.id), capaDe(env, quien.id)]);
  if (apr === undefined) apr = await aprendizajeDe(env, quien.id);
  // Con gustos, con lo aprendido o con su ciudad, la persona tiene su propio buscador
  const suyo = !!persona?.gustos || !!apr?.consultas?.length || !!lugar?.pais || !!capa.nunca.length;
  return { persona, lugar, apr, suyo, stub: buscadorDe(env, suyo ? quien.id : PORTADA) };
}

// RLR · qué noticias entran a un lote al congelarlo: lo que hoy pasa su corte y no salió en sus recargas anteriores (las últimas 8).
// Si casi no hubo nada distinto, se completa con lo que no alcanzó a ver de esas.
async function miembrosDe(env, quien, previos, dia) {
  const persona = await personaDe(env, quien.id), propio = !!persona?.gustos, perfil = perfilGuardado(persona);
  const fuera = [...new Set(previos.flat())];
  const o = { tono: "", temas: [], t0: Date.now(), desde: 0, n: 299, guardadas: false, soloIds: true };
  // RLR · la edición del día: hasta 100, sin malas, sin lo que ya vio ni lo de las ediciones anteriores; si pasan menos, salen menos
  if (dia) {
    const a = (await armarFeed(env, quien, propio, perfil, { ...o, fuera, previos, edicion: true })).ids.filter((x) => !x[1]).map((x) => x[0]);
    return { ids: a.slice(0, EDICION), nuevas: Math.min(EDICION, a.length) };
  }
  const a = (await armarFeed(env, quien, propio, perfil, { ...o, fuera })).ids;
  const ids = a.map((x) => x[0]), nuevas = ids.length;
  if (ids.length < 24 && fuera.length) {
    const b = (await armarFeed(env, quien, propio, perfil, { ...o, en: fuera })).ids;
    for (const [id, ya] of b) if (!ya && ids.length < 24 && !ids.includes(id)) ids.push(id);
  }
  return { ids: ids.slice(0, 300), nuevas };
}
const lotesVista = async (env, quien) => vistaLotes(await lotesDe(env, quien.id, (previos, dia) => miembrosDe(env, quien, previos, dia)));

// RLR · qué día es para la persona (en su zona; si no la dijo, la de la casa)
async function diaDe(env, quien) {
  const a = quien ? await env.DB.prepare("SELECT zona FROM avisos WHERE quien = ?").bind(quien).first().catch(() => null) : null;
  return relojDe(a?.zona || DE_CASA.zona, Date.now()).dia;
}

// RLR · la edición del día (antes, la recarga): una al día por persona. Si ya la tiene, armada o armándose, no se vuelve a salir;
// si no, se sale a buscar (un minuto la primera vez, dos las siguientes) y al terminar se congelan las 100 mejores, en orden.
async function lanzar(env, ctx, quien, forzar = false) {
  if (!quien.id) return { activa: false };
  const dia = await diaDe(env, quien.id), ya = await edicionDe(env, quien.id, dia);
  if (ya && !forzar) { const { stub } = await planDe(env, quien); return { ...(await stub.estado(true)), yaHoy: true, dia, lotes: await lotesVista(env, quien) }; }
  // Lo que enseñó desde la última vez (corazón, clics, tachita) se vuelve a leer antes de salir: si tarda, va con lo de antes
  const alDia = ponerAlDia(env, quien.id, (await personaDe(env, quien.id))?.gustos || "").catch(() => undefined);
  ctx.waitUntil(alDia);
  const apr = await Promise.race([alDia, new Promise((ok) => setTimeout(() => ok(undefined), 6000))]);
  const { persona, lugar, suyo, stub, apr: aprendido } = await planDe(env, quien, apr);
  const e = await stub.estado(true);
  // Si ya va una edición (la suya, o la de la casa para quien no tiene buscador propio), esa es la de hoy
  if (e.activa && (suyo ? e.edicion && !forzar : e.restante > 20)) { await abrirLote(env, quien.id, e.inicio, e.total, dia); return { ...e, dia, lotes: await lotesVista(env, quien) }; }
  if (forzar && ya?.vivo) await env.DB.prepare("DELETE FROM lotes WHERE quien = ? AND dia = ? AND ids IS NULL").bind(quien.id, dia).run();   // la que iba a medias se vuelve a armar con lo nuevo
  const r = await iniciarRecarga(env, quien, suyo, stub, persona, lugar, true, aprendido, true);
  // Antes de abrir la edición nueva se congela lo anterior (si terminó y nadie lo pidió todavía)
  await lotesDe(env, quien.id, (previos, d) => miembrosDe(env, quien, previos, d)).catch(() => {});
  if (r?.activa) await abrirLote(env, quien.id, r.inicio, r.total, dia);
  return { ...r, dia, lotes: await lotesVista(env, quien).catch(() => []) };
}

// RLR · el reloj arma la edición de cada quien a las 5:00 de su zona (a quien usó la app en las últimas dos semanas), dos por vuelta.
// Esa no manda aviso (sería de madrugada); la que se arma al abrir la app, sí, por si se sale antes de que termine.
const HORA_EDICION = 5 * 60;
async function edicionesDelDia(env, ctx) {
  // La que ya terminó de buscar se congela de una vez: sus 100 y su orden quedan escogidos antes de que la persona abra la app
  const listas = await env.DB.prepare("SELECT quien FROM lotes WHERE dia IS NOT NULL AND ids IS NULL AND fin < ? GROUP BY quien LIMIT 5").bind(Date.now() - 5000).all();
  for (const { quien: id } of listas.results) {
    const q = { id, cuenta: id.startsWith("g:"), reloj: true };
    await lotesDe(env, id, (previos, d) => miembrosDe(env, q, previos, d)).catch((e) => console.warn("congelar edición", id.slice(0, 8), e?.message || e));
  }
  const r = await env.DB.prepare("SELECT quien FROM lotes WHERE creado > ? GROUP BY quien").bind(Date.now() - 14 * DIA).all();
  let n = 0;
  for (const { quien: id } of r.results) {
    if (n >= 2) break;
    const a = await env.DB.prepare("SELECT zona FROM avisos WHERE quien = ?").bind(id).first().catch(() => null);
    const reloj = relojDe(a?.zona || DE_CASA.zona, Date.now());
    if (reloj.min < HORA_EDICION || (await edicionDe(env, id, reloj.dia))) continue;
    n++; await lanzar(env, ctx, { id, cuenta: id.startsWith("g:"), reloj: true }).catch((e) => console.warn("edición", id.slice(0, 8), e?.message || e));
  }
}

async function iniciarRecarga(env, quien, suyo, stub, persona, lugar, forzar, aprendido, edicion = false) {
  // RLR · la que alguien está esperando sale pronto: la primera de su vida en un minuto, las demás en dos; la del reloj se toma su tiempo
  const primera = edicion && suyo && !quien.reloj && !(await env.DB.prepare("SELECT 1 AS x FROM recargas WHERE quien = ? LIMIT 1").bind(quien.id).first().catch(() => ({ x: 1 })));
  const segundos = !edicion ? 300 : quien.reloj ? SEGUNDOS_EDICION : primera ? SEGUNDOS_PRIMERA : SEGUNDOS_SIGUIENTE;
  if (!suyo) return stub.iniciar({ quien: PORTADA, gustos: GUSTOS_DE_CASA, perfil: PERFIL_DE_CASA, segundos, alargar: true });
  return stub.iniciar({ quien: quien.id, gustos: conCapa(conLugar(persona?.gustos || GUSTOS_DE_CASA, lugar), await capaDe(env, quien.id)), perfil: perfilGuardado(persona) || PERFIL_DE_CASA, segundos, forzar, medios: await mediosDe(env, quien.id), aprendido, avisar: !quien.reloj, lugar, seguidas: (await seguidasDe(env, quien.id).catch(() => [])).map((x) => x.nombre), edicion });
}

// Media hora antes de su resumen, quien tiene gustos propios recibe una búsqueda corta para que llegue fresco
const prepararA = async (env, f) => { const [lugar, capa] = await Promise.all([lugarDe(env, f.quien), capaDe(env, f.quien)]); return buscadorDe(env, f.quien).iniciar({ quien: f.quien, gustos: conCapa(conLugar(f.gustos, lugar), capa), perfil: perfilGuardado(f) || PERFIL_DE_CASA, segundos: 180, medios: await mediosDe(env, f.quien), aprendido: await aprendizajeDe(env, f.quien), lugar }); };

async function limpiar(env) {
  const viejo = Date.now() - 10 * DIA;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM afinidad WHERE voto <> 1 AND art IN (SELECT id FROM articulos WHERE publicado < ?)").bind(viejo),
    env.DB.prepare("DELETE FROM menciones WHERE ((vale = 0 AND creado < ?) OR creado < ?) AND clave NOT IN (SELECT clave FROM gente WHERE publica = 1)").bind(Date.now() - 60 * DIA, Date.now() - 400 * DIA),
    // RLR · el almacén crece para siempre: toda noticia redactada se queda (con su fecha). Solo se va lo que nunca se redactó, al mes.
    env.DB.prepare("DELETE FROM articulos WHERE titulo IS NULL AND creado < ? AND id NOT IN (SELECT art FROM afinidad WHERE voto = 1) AND id NOT IN (SELECT art FROM menciones WHERE vale = 1)").bind(Date.now() - 30 * DIA),
    env.DB.prepare("DELETE FROM fuentes_vistas WHERE t < ?").bind(Date.now() - DIA),
    limpiarLotes(env), limpiarSemanales(env), import("./lectores.js").then((L) => L.limpiarLectores(env)),
    env.DB.prepare("DELETE FROM cuotas WHERE dia < ?").bind(new Date(viejo).toISOString().slice(0, 10)),
    env.DB.prepare("DELETE FROM avisadas WHERE creado < ?").bind(viejo),
    ...(await import("./hotel.js")).barrer(env),
    (await import("./espacio.js")).caducar(env),   // RLR · el espacio de los agentes que llevan 30 días sin entrar
    env.DB.prepare("DELETE FROM dispositivos WHERE fallos > 20").bind(),
    env.DB.prepare("DELETE FROM vigiladas WHERE clave NOT IN (SELECT clave FROM seguidas) AND clave NOT IN (SELECT clave FROM gente WHERE publica = 1)").bind(),
    // La lista de un particular que ya nadie sigue se borra
    env.DB.prepare("DELETE FROM gente WHERE publica = 0 AND clave NOT IN (SELECT clave FROM seguidas)").bind(),
    env.DB.prepare("DELETE FROM gente_archivo WHERE clave NOT IN (SELECT clave FROM gente)").bind(),
    env.DB.prepare("DELETE FROM gente_cola WHERE clave NOT IN (SELECT clave FROM gente)").bind(),
    env.DB.prepare("DELETE FROM cortes WHERE creado < ?").bind(Date.now() - 4 * DIA),
    env.DB.prepare("DELETE FROM lecturas WHERE ultima < ?").bind(Date.now() - 400 * DIA),
    env.DB.prepare("DELETE FROM senales WHERE tipo IN (2, 3) AND creado < ?").bind(Date.now() - 400 * DIA),   // lo que abrió y leyó; corazones y tachitas se quedan
    env.DB.prepare("DELETE FROM uso_eventos WHERE t < ?").bind(Date.now() - 400 * DIA), // las visitas se quedan para siempre; el detalle, 400 días
  ]);
}

async function foto(req, env, ctx, url) {
  const id = url.pathname.slice(6);
  if (!esId(id)) return new Response(null, { status: 404 });
  const nada = () => new Response(null, { status: 404, headers: { "cache-control": "public, max-age=600" } });
  // ?m=1: la versión de la casa (mejorada, recreada o ilustración), guardada en R2; sin eso, la del autor
  if (url.searchParams.get("m") === "1" && env.FOTOS) {
    let o = await env.FOTOS.get(llaveMejorada(id));
    // RLR · las ilustraciones que pintamos nosotros (noticias sin foto) llevan la marca chiquita; las fotos de los medios no
    if (o && o.customMetadata?.marca !== MARCA && o.customMetadata?.v !== "foto") {
      const v = o.customMetadata?.v ?? String((await env.DB.prepare("SELECT foto_v FROM articulos WHERE id = ?").bind(id).first())?.foto_v ?? "");
      if (v === "5") { const r = await conMarca(env, llaveMejorada(id), o); return new Response(r.b, { headers: { "content-type": r.tipo, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } }); }
      const b = await o.arrayBuffer();
      ctx.waitUntil(env.FOTOS.put(llaveMejorada(id), b, { httpMetadata: o.httpMetadata, customMetadata: { ...(o.customMetadata || {}), v: "foto" } }).catch(() => null));
      return new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
    }
    if (o) return new Response(o.body, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable", etag: o.httpEtag, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  }
  // ?n=1…: las demás fotos de la nota (la galería), en su orden
  const n = Math.floor(Number(url.searchParams.get("n")) || 0);
  if (n < 0 || n > 8) return nada();
  const llave = new Request(url.origin + "/foto/" + id + (n ? "?n=" + n : "")), cache = caches.default;
  const guardada = await cache.match(llave);
  if (guardada) return guardada;
  const a = await env.DB.prepare(n ? "SELECT fotos FROM articulos WHERE id = ?" : "SELECT imagen FROM articulos WHERE id = ?").bind(id).first();
  let liga = a?.imagen || "";
  if (n) { try { liga = JSON.parse(a?.fotos || "[]")[n - 1]?.u || ""; } catch { liga = ""; } }
  if (!liga) return nada();
  const r = await pedirFoto(liga);
  // El medio ya no la entrega: la garantía de foto le busca otra (o se la hace) en la siguiente vuelta del reloj
  if (!r) { if (!n) ctx.waitUntil(fotoCaida(env, id)); return nada(); }
  const tipo = r.headers.get("content-type").split(";")[0].trim().toLowerCase();
  const salida = new Response(r.body, { headers: { "content-type": tipo, "cache-control": "public, max-age=604800, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  ctx.waitUntil(cache.put(llave, salida.clone()));
  return salida;
}

// RLR · /og/reportero/<id>.png y /og/noticia/<id>.png: se dibujan una vez y se guardan en R2
async function tarjetaOg(req, env, ctx, url) {
  let m = url.pathname.match(/^\/og\/reportero\/([a-z0-9-]{3,90})\.png$/);
  if (m && idValido(m[1])) {
    const id = m[1], db = env.DB;
    const rep = await db.prepare("SELECT nombre, foto FROM reporteros WHERE id = ?").bind(id).first();
    if (!rep) return null;
    const r = await db.prepare("SELECT a.dominio, MAX(a.fuente) AS fuente, a.tema, COUNT(*) AS n FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = ? AND a.titulo IS NOT NULL GROUP BY a.dominio, a.tema").bind(id).all().then((x) => x.results).catch(() => []);
    if (!r.length) return null;
    const porMedio = {}, porTema = {}; let notas = 0;
    for (const x of r) { notas += x.n; porMedio[x.dominio] ||= { n: 0, nombre: nombreMedio(x.fuente, x.dominio) }; porMedio[x.dominio].n += x.n; if (TEMAS[x.tema]) porTema[x.tema] = (porTema[x.tema] || 0) + x.n; }
    const dias = (await db.prepare("SELECT COUNT(DISTINCT date(COALESCE(a.escrito, a.publicado) / 1000, 'unixepoch', '-6 hours')) AS d FROM notas_reportero n JOIN articulos a ON a.id = n.art WHERE n.reportero = ? AND a.titulo IS NOT NULL").bind(id).first())?.d || 1;
    const medios = Object.values(porMedio).sort((a, b) => b.n - a.n).map((x) => x.nombre);
    const temas = Object.entries(porTema).sort((a, b) => b[1] - a[1]).map(([k]) => [k, TEMAS[k]]);
    return servirTarjeta(env, ctx, req, `r/${id}-${notas}-${rep.foto ? 1 : 0}`, async () => svgReportero({ id, nombre: rep.nombre, medios, notas, dias, temas, foto: rep.foto ? await fotoCuadrada(env, rep.foto) : null }));
  }
  m = url.pathname.match(/^\/og\/persona\/([a-z0-9-]{3,90})\.png$/);
  if (m) {
    const g = await env.DB.prepare("SELECT slug, nombre, cargo, notas, medios, creado FROM gente WHERE slug = ? AND publica = 1").bind(m[1]).first();
    if (!g) return null;
    return servirTarjeta(env, ctx, req, `g/${g.slug}-${Math.floor(g.notas / 100)}`, async () => svgReportero({ id: g.slug, base: "personas", nombre: g.nombre, linea: g.cargo, medios: g.medios, notas: g.notas, desde: String(new Date(g.creado - 3 * 365.25 * 864e5).getUTCFullYear() + (new Date(g.creado).getUTCMonth() === 11 ? 1 : 0)), temas: [], foto: null }));
  }
  m = url.pathname.match(/^\/og\/noticia\/([0-9a-f]{18})\.png$/);
  if (m) {
    const a = await env.DB.prepare("SELECT id, titulo, titulo_orig, resumen, desc_orig, fuente, dominio, tema, publicado, escrito FROM articulos WHERE id = ? AND titulo IS NOT NULL").bind(m[1]).first();
    if (!a) return null;
    const f = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", day: "numeric", month: "short", year: "numeric" }).format(new Date(a.escrito || a.publicado)).replace(/\./g, "");
    return servirTarjeta(env, ctx, req, `n/${a.id}`, async () => svgNoticia({ medio: nombreMedio(a.fuente, a.dominio), tema: TEMAS[a.tema] || "", temaClave: a.tema, titulo: a.titulo || a.titulo_orig, entrada: a.resumen || a.desc_orig || "", fecha: f }));
  }
  return null;
}

// RLR · la foto de cada reportero (la que publica su medio), servida desde aquí y guardada una semana
async function fotoReportero(req, env, ctx, url) {
  const id = decodeURIComponent(url.pathname.slice(7)).replace(/\/+$/, "");
  const nada = () => new Response(null, { status: 404, headers: { "cache-control": "public, max-age=3600" } });
  if (!idValido(id)) return nada();
  const llave = new Request(url.origin + "/firma/" + id), cache = caches.default;
  const guardada = await cache.match(llave);
  if (guardada) return guardada;
  const r0 = await env.DB.prepare("SELECT foto FROM reporteros WHERE id = ?").bind(id).first();
  if (!r0?.foto || !/^https?:\/\//.test(r0.foto)) return nada();
  let r;
  try { r = await fetch(r0.foto.replace(/^http:/, "https:"), { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" }, cf: { cacheTtl: 604800, cacheEverything: true } }); } catch { return nada(); }
  const tipo = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!r.ok || !/^image\/(jpeg|png|webp|avif|gif)$/.test(tipo) || Number(r.headers.get("content-length") || 0) > 5_000_000) return nada();
  const salida = new Response(r.body, { headers: { "content-type": tipo, "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  ctx.waitUntil(cache.put(llave, salida.clone()));
  return salida;
}

// RLR · el ícono de cada medio, servido desde aquí y guardado un mes: su marca se ve en cada tarjeta
// Estos solo dan uno muy chico por el camino de siempre: se toma el grande que publican en su propio sitio
const ICONO_PROPIO = { "wired.com": "https://www.wired.com/apple-touch-icon.png", "aljazeera.com": "https://www.aljazeera.com/apple-touch-icon.png", "abcnews.com": "https://abcnews.com/apple-touch-icon.png" };
async function iconoMedio(req, env, ctx, url) {
  const dominio = decodeURIComponent(url.pathname.slice(7)).toLowerCase();
  const nada = () => new Response(null, { status: 404, headers: { "cache-control": "public, max-age=86400" } });
  if (!/^[a-z0-9.-]{3,80}$/.test(dominio) || !dominio.includes(".")) return nada();
  const llave = new Request(url.origin + "/medio/128/" + dominio), cache = caches.default;
  const guardada = await cache.match(llave);
  if (guardada) return guardada;
  let r;
  try { r = await fetch(ICONO_PROPIO[dominio] || `https://www.google.com/s2/favicons?domain=${encodeURIComponent(dominio)}&sz=128`, { cf: { cacheTtl: 2592000, cacheEverything: true } }); } catch { return nada(); }
  const tipo = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!r.ok || !/^image\/(png|jpeg|webp|gif|x-icon|vnd\.microsoft\.icon)$/.test(tipo)) return nada();
  const salida = new Response(r.body, { headers: { "content-type": tipo, "cache-control": "public, max-age=2592000", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  ctx.waitUntil(cache.put(llave, salida.clone()));
  return salida;
}

async function api(req, env, ctx, url) {
  const ruta = url.pathname.slice(5), metodo = req.method, db = env.DB;
  const quien = await quienEs(req, env, url);
  const crudo = ruta === "dictado" || ruta === "archivo";   // estos dos traen el audio o el archivo tal cual
  const cuerpo = metodo === "POST" && !crudo ? await req.json().catch(() => ({})) : {};

  // RLR · Papers para cada quien: su orden, su filtro, sus favoritos y lo que quita
  if (ruta.startsWith("unicornios/")) { const r = await apiUnicornios(ruta, metodo, url, cuerpo, quien, env, json); if (r) return r; }
  if (ruta.startsWith("papers/")) { const r = await apiPapers(ruta, metodo, url, cuerpo, quien, env, json); if (r) return r; }

  // RLR · el lienzo de cada quien: sus fichas de 500 en 500 y lo que dice cada una (src/lienzo.js)
  if (ruta === "lienzo" && metodo === "GET") { if (!(await aguanta(env, req, 2))) return demasiado(); return await (await import("./lienzo.js")).apiLienzo(env, quien, url, perfilGuardado(await personaDe(env, quien.id))?.temas); }
  if (ruta === "lienzo/ficha" && metodo === "GET") return json((await (await import("./lienzo.js")).fichaLienzo(env, url)) || { error: "no existe" });

  // RLR · las llaves de todo lo que guardó, para pintar sus corazones en la línea del tiempo y el lienzo
  if (ruta === "corazones" && metodo === "GET") return json({ l: await (await import("./lienzo.js")).favoritasDe(env, quien.id) });
  // RLR · ¿esto está en sus favoritos? (los tres iconos de cada página)
  if (ruta === "favorito" && metodo === "GET") {
    const tipo = url.searchParams.get("tipo"), id = String(url.searchParams.get("id") || "").slice(0, 130);
    const q = !quien.id ? null : tipo === "noticia" ? db.prepare("SELECT 1 FROM afinidad WHERE quien = ? AND art = ? AND voto = 1") : tipo === "papers" ? db.prepare("SELECT 1 FROM papers_senales WHERE quien = ? AND id = ? AND tipo = 'favorita'") : tipo === "unicornios" ? db.prepare("SELECT 1 FROM unicornios_senales WHERE quien = ? AND id = ? AND tipo = 'favorita'") : null;
    return json({ on: q ? !!(await q.bind(quien.id, id).first()) : false });
  }

  if (ruta === "yo" && metodo === "GET") {
    // Los nombres que le dejaron listos se le ponen al entrar con su cuenta, y se sale a buscarlos de una vez
    const recien = await sembrarSeguidas(env, quien).catch(() => []);
    if (recien.length) ctx.waitUntil((async () => { for (const v of recien.slice(0, 12)) await revisarNombre(env, v, null).catch(() => {}); })());
    // La primera vez que entra con su cuenta le llega el correo de bienvenida (los otros dos, a las 3:33 de los dos días siguientes)
    if (quien.cuenta) ctx.waitUntil(bienvenida(env, quien, quien.nombre, req.cf?.timezone).catch((e) => console.warn("bienvenida", e?.message || e)));
    // RLR · si llegó con la liga de alguien, se anota quién lo invitó (antes de crear su propio código)
    const ref = String(req.headers.get("x-ref") || "").toUpperCase();
    if (codigoValido(ref)) await anotarLlegada(env, quien, ref).catch((e) => console.warn("referido", e?.message || e));
    const [persona, avisos, seguidas, nuevas, medios, apr, cuentas, lugar] = await Promise.all([personaDe(env, quien.id), avisosDe(env, quien.id), seguidasDe(env, quien.id), nuevasDePersonas(env, quien.id), mediosDe(env, quien.id), aprendizajeDe(env, quien.id), cuentasDe(env, quien.id), lugarDe(env, quien.id)]);
    const dia = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("dia") || "") ? url.searchParams.get("dia") : "";
    const perfil = perfilGuardado(persona), [dueno, capa, recargas, invitacion, racha, iaPendiente, deIa] = await Promise.all([esDueno(env, quien), capaDe(env, quien.id), saldoDe(env, quien.id), invitacionDe(env, quien).catch(() => null), rachaDe(env, quien.id, dia).catch(() => null),
      pendienteDe(env, quien).catch(() => null), env.DB.prepare("SELECT agente FROM agentes_platicas WHERE confirmo = ? ORDER BY confirmado DESC LIMIT 1").bind(quien.id).first().then((x) => x?.agente || "").catch(() => "")]);
    const extra = invitacion?.extra || { medios: 0, seguidas: 0 };
    ctx.waitUntil(presente(env, quien, req.headers.get("x-equipo")).catch(() => {}));
    if (invitacion?.nuevos) ctx.waitUntil(invitacionesVistas(env, quien.id).catch(() => {}));
    return json({ cuenta: quien.cuenta, dueno, yo: quien.id.slice(0, 14), propio: !!persona?.gustos, gustos: persona?.gustos || "", resumen: perfil?.resumen || PERFIL_DE_CASA.resumen, temas: TEMAS,
      avisos, semanal: await semanalDe(env, quien), llave: env.VAPID_PUBLICA_LOCAL || env.VAPID_PUBLICA || "", seguidas, nuevasPersonas: nuevas, topeSeguidas: (quien.cuenta ? TOPE_SEGUIDAS.cuenta : TOPE_SEGUIDAS.equipo) + extra.seguidas,
      medios: medios.map((m) => ({ dominio: m.dominio, nombre: m.nombre })), topeMedios: TOPE_MEDIOS + extra.medios, racha,
      recargas, invitacion, lotes: await lotesVista(env, quien).catch(() => []), capa: { malas: capa.malas, noche: capa.noche, nunca: capa.nunca, dosis: capa.dosis, propia: !!capa.cambiado }, grupos: NOMBRES_GRUPOS, topeNunca: TOPE_NUNCA,
      lugar: lugar ? { pais: lugar.pais, ciudad: lugar.ciudad || "" } : null, sugerido: lugar ? null : { pais: DE_ENTRADA.pais, ciudad: DE_ENTRADA.ciudad }, paises: Object.fromEntries(Object.entries(PAISES).map(([k, v]) => [k, v[0]])),
      aprendido: { ...cuentas, resumen: apr?.resumen || "", mas: apr?.mas || [], menos: apr?.menos || [] }, iaPendiente, deIa });
  }

  if (ruta === "feed" && metodo === "GET") {
    const q = url.searchParams;
    // Buenas, neutrales y malas: las que tenga prendidas ("buena,neutra"); las tres (o nada) es todo
    const pedidos = (q.get("tono") || "").split(","), tonos = ["buena", "neutra", "mala"].filter((t) => pedidos.includes(t)), tono = tonos.length === 3 ? "" : tonos.join(",");
    const temas = (q.get("temas") || "").split(",").filter((t) => TEMAS[t]).slice(0, 16);
    const cuantas = Math.min(30, Math.max(6, Math.floor(Number(q.get("cuantas"))) || 12));   // quien llega por primera vez ve 30 de entrada
    const t0 = Math.min(Date.now(), Number(q.get("t0")) || Date.now());
    const desde = Math.max(0, Math.min(600, Number(q.get("desde")) || 0));
    // RLR · toda noticia que se enseña queda completa (lo importante, negritas, foto, galería y firma) y guardada para siempre
    const expone = (r) => { ctx.waitUntil(exponer(env, (r.fichas || []).map((f) => f.id)).catch((e) => console.warn("exponer", e?.message || e))); return r; };
    if (q.get("personas") === "1") return json({ ...expone(quien.id ? await feedPersonas(env, quien.id, desde, 12, (q.get("de") || "").slice(0, 80)) : { fichas: [], sigue: false }), t0 });
    const persona = await personaDe(env, quien.id), guardadas = q.get("guardadas") === "1";
    // RLR · el feed de una recarga en particular (sus noticias congeladas, o la que va corriendo)
    const n = Number(q.get("lote")) || 0;
    const lote = n && !guardadas && quien.id ? filtroDeLote(await lotesDe(env, quien.id, (previos, dia) => miembrosDe(env, quien, previos, dia)), n) : null;
    const r = await armarFeed(env, quien, !!persona?.gustos, perfilGuardado(persona), { tono, temas, t0, desde, n: cuantas, guardadas, corte: true, ...(lote ? { en: lote.en, fuera: lote.fuera, lote: lote.clave, fijo: lote.fijo, fin: lote.fin } : {}) });
    // Si viene de su resumen, esas tres van hasta arriba
    const hoy = desde === 0 && !guardadas ? (q.get("hoy") || "").split(".").filter(esId).slice(0, 3) : [];
    if (hoy.length) { const arriba = await fichasDe(env, quien, hoy), ids = new Set(arriba.map((x) => x.id)); r.fichas = arriba.concat(r.fichas.filter((f) => !ids.has(f.id))); }
    if (!guardadas) await conRelacionadas(env, quien, r.fichas).catch((e) => console.warn("relacionadas", e?.message || e));
    return json({ ...expone(r), t0, ahora: Date.now() });
  }

  // RLR · al terminar una noticia: las que más probablemente quiere leer después (en las páginas de cada nota)
  if (ruta === "para-ti" && metodo === "GET") {
    const q = url.searchParams, tipo = ["noticia", "historia"].includes(q.get("tipo")) ? q.get("tipo") : "noticia", id = String(q.get("id") || "").slice(0, 90);
    return json(await sigueCon(env, quien.id, { tipo, id, pais: req.cf?.country || "" }));
  }
  // RLR · lo que voy aprendiendo de ti: a la vista de la persona, y lo puede borrar o apagar
  if (ruta === "retrato") {
    if (!quien.id) return json({ error: "no" }, 400);
    return json(metodo === "POST" ? await cambiarRetrato(env, quien.id, cuerpo) : await retrato(env, quien.id));
  }

  // Unas cuantas por su id (las de su ciclo, al tocar el aviso): entran arriba sin rehacer la lista
  if (ruta === "fichas" && metodo === "GET") {
    const ids = (url.searchParams.get("ids") || "").split(".").filter(esId).slice(0, 6);
    const fichas = await fichasDe(env, quien, ids);
    ctx.waitUntil(exponer(env, fichas.map((f) => f.id)).catch(() => {}));
    return json({ fichas });
  }

  // RLR · notificaciones: lo que sigue cada quien y cada cuándo quiere enterarse
  if (ruta === "suscripciones" && metodo === "GET") return json({ lista: await suscripcionesDe(env, quien.id), frecuencias: FRECUENCIAS, llave: env.VAPID_PUBLICA_LOCAL || env.VAPID_PUBLICA || "", equipos: quien.id ? (await db.prepare("SELECT COUNT(*) AS n FROM dispositivos WHERE quien = ?").bind(quien.id).first())?.n || 0 : 0 });
  if (ruta === "suscripciones/estado" && metodo === "GET") return json({ estado: await estadoDe(env, quien.id, url.searchParams.get("tipo"), url.searchParams.get("clave")) });
  if (ruta === "suscripciones" && metodo === "POST") return json(await cambiarSuscripcion(env, quien.id, cuerpo));
  if (ruta === "suscripciones/visto" && metodo === "POST") return json(await marcarVisto(env, quien.id, cuerpo));
  if (ruta === "suscripciones/todo-visto" && metodo === "POST") return json(await todoVisto(env, quien.id));
  // RLR · «Llévalo a tu sitio»: los webhooks de la persona (src/ganchos.js)
  if (ruta === "ganchos") return json(await ganchosApi(env, quien, metodo, url, cuerpo));
  // RLR · un aviso de prueba con lo que sigue (para ver cómo le llegan)
  if (ruta === "suscripciones/prueba" && metodo === "POST") {
    if (!(await gastar(env, quien.id + "#sp", 6))) return json({ ok: false, tope: true });
    const l = (await suscripcionesDe(env, quien.id)).filter((x) => x.activa), s1 = l.find((x) => x.muestra.length) || l[0];
    const a = s1 ? { t: s1.nombre + (s1.muestra.length ? " · así te llegan las novedades" : " · notificaciones activadas"), b: s1.muestra[0]?.t || "Cuando haya algo nuevo, te llega así.", u: s1.u + "?desde=aviso", e: "prueba" }
      : { t: "Así te llegan los avisos", b: "Cuando haya algo nuevo de lo que sigues, te llega así.", u: "/notificaciones", e: "prueba" };
    const r = await avisarA(env, await llavesDe(env), quien.id, a, { tema: "prueba" }).catch(() => null);
    return json({ ok: (r?.enviados || 0) > 0, equipos: r?.equipos || 0 });
  }
  // RLR · el buscador predictivo (la lupa): noticias o papers, mientras teclea
  if (ruta === "buscar" && metodo === "GET") return json(await buscar(env, ctx, quien, url));
  if (ruta === "buscar/clic" && metodo === "POST") return json(await clicBuscar(env, quien, cuerpo));
  // RLR · los países de su feed: los que tenemos estos días (con su bandera) y los que quitó
  if (ruta === "paises") {
    if (metodo === "POST" && quien.id) return json({ fuera: await guardarPaisesFuera(env, quien.id, cuerpo.fuera) });
    const [lista, fuera] = await Promise.all([paisesConNoticias(env), paisesFuera(env, quien.id)]);
    return json({ paises: lista, fuera });
  }
  if (ruta === "medios/top" && metodo === "GET") return json({ medios: TOP30.map((m) => ({ dominio: m.dominio, nombre: m.nombre })) });
  if (ruta === "lotes" && metodo === "GET") return json({ lotes: quien.id ? await lotesVista(env, quien) : [] });

  if (ruta === "busqueda" && metodo === "GET") {
    if (!quien.id) return json({ activa: false });
    return json(await (await planDe(env, quien)).stub.estado(url.searchParams.get("mira") === "1"));
  }

  if (ruta.startsWith("nota/") && metodo === "GET") {
    const id = ruta.slice(5);
    if (!esId(id)) return json({ error: "no" }, 404);
    const r = await importanteDe(env, id);
    // Al abrirla se termina de completar por detrás (negritas, foto, galería, firma) si algo le faltaba
    if (r) ctx.waitUntil(exponer(env, [id]).catch(() => null));
    return r ? json(r) : json({ error: "sin" }, 503);
  }

  // RLR · la noticia narrada (voz de Camila): los tiempos de cada palabra; el audio sale de /voz/<id>.mp3
  if (ruta.startsWith("voz/") && metodo === "GET") {
    const id = ruta.slice(4);
    if (!esId(id)) return json({ error: "no" }, 404);
    const v = await vozDe(env, id, async () => !!quien.id && (await nuevasHoy(env)) < NUEVAS_AL_DIA.casa && (await gastar(env, quien.id + "#v", NUEVAS_AL_DIA.persona)));
    return json(v, v.error ? (v.error === "tope" ? 429 : v.error === "no" ? 404 : v.error === "apagada" ? 410 : 503) : 200);
  }

  // RLR · la racha: un día que contó (abrió una noticia o vio 10 tarjetas)
  if (ruta === "racha" && metodo === "POST") return json({ racha: await marcarDia(env, quien.id, String(cuerpo.dia || "")) });
  // RLR · el número del ícono: cuántas noticias nuevas para este equipo (lo pide la app en segundo plano, sin sesión)
  if (ruta === "nuevas" && metodo === "GET") return json({ n: await nuevasDeEquipo(env, req.headers.get("x-equipo") || "") });
  // RLR · su código de invitación y cuántos han llegado con él
  if (ruta === "invitacion" && metodo === "GET") return json(await invitacionDe(env, quien));
  // RLR · salir (o no) con su nombre en el reconocimiento público de /gracias: lo decide cada quien, y solo con cuenta
  if (ruta === "invitacion" && metodo === "POST") { if (!quien.cuenta) return json({ error: "entra" }, 403); return json((await ponerPublico(env, quien, cuerpo.publico === true)) || { error: "no" }); }
  // RLR · quién trajo a quién: solo para quien está en «duenos»
  if (ruta === "referidos" && metodo === "GET") {
    if (!(await esDueno(env, quien))) return json({ error: "no" }, 403);
    return json(await referidosTablero(env));
  }
  // RLR · la fábrica: «500 papers», «300 noticias» de una vez, en paralelo (solo para quien está en «duenos»)
  if (ruta === "fabrica") {
    if (!(await esDueno(env, quien))) return json({ error: quien.cuenta ? "no" : "entra" }, 403);
    if (metodo === "POST") { const o = await ordenar(env, { papers: cuerpo.papers, notas: cuerpo.notas, fotos: cuerpo.fotos, quien: quien.id }); if (o.id) ctx.waitUntil(arrancarOrdenes(env)); return json(o); }
    return json({ ordenes: await estadoFabrica(env) });
  }
  // RLR · fondos de los anuncios de /ads con GPT Image (solo «duenos»): POST {n, prompt} los hace; GET ?n= los entrega
  // RLR · la sala: solo los dueños pueden ocultar un mensaje
  if (ruta === "sala/ocultar" && metodo === "POST") {
    if (!(await esDueno(env, quien))) return json({ error: quien.cuenta ? "no" : "entra" }, 403);
    return json(await (await import("./sala.js")).ocultar(env, cuerpo.id));
  }
  // RLR · los correos de los fondos no se publican: se guardan y solo los ve quien está en «duenos»
  if (ruta === "capital/correos" && metodo === "GET") {
    if (!(await esDueno(env, quien))) return json({ error: quien.cuenta ? "no" : "entra" }, 403);
    return json({ correos: await correosDeFondo(env, url.searchParams.get("f")) });
  }
  if (ruta === "ads/fondo") {
    if (!(await esDueno(env, quien))) return json({ error: quien.cuenta ? "no" : "entra" }, 403);
    const n = String((metodo === "POST" ? cuerpo.n : url.searchParams.get("n")) || "").replace(/[^a-z0-9-]/g, "").slice(0, 60);
    if (!n) return json({ error: "falta n" }, 400);
    if (metodo === "POST") {
      const { fondoAnuncio } = await import("./interpretaciones.js");
      const r = await fondoAnuncio(env, String(cuerpo.prompt || "").slice(0, 3000));
      await env.FOTOS.put("ads/fondos/" + n + ".jpg", r.b, { httpMetadata: { contentType: "image/jpeg" } });
      return json({ ok: true, n, modelo: r.modelo, bytes: r.b.byteLength });
    }
    const o = await env.FOTOS.get("ads/fondos/" + n + ".jpg");
    return o ? new Response(o.body, { headers: { "content-type": "image/jpeg", "cache-control": "no-store" } }) : json({ error: "no hay" }, 404);
  }
  // RLR · el lápiz de «Ir a <marca>»: avisan que la liga no es, o ponen la correcta (src/marcas.js). Lo que espera decisión, solo lo ve Ricardo
  if (ruta === "liga-mal" && metodo === "POST") {
    if (!(await aguanta(env, req, 10))) return demasiado();
    const r = await (await import("./marcas.js")).reportarLiga(env, ctx, quien.id, await esDueno(env, quien), cuerpo); return json(r, r.s || 200);
  }
  if (ruta === "ligas-reportes") {
    if (!(await esDueno(env, quien))) return json({ error: "no" }, 403);
    const M = await import("./marcas.js");
    if (metodo === "POST") { const ac = ["poner", "quitar", "dejar"].includes(cuerpo.accion) ? cuerpo.accion : null, id = Number(cuerpo.id); if (!ac || !Number.isInteger(id)) return json({ error: "no" }, 400); await M.resolverReporte(env, id, ac); }
    return json(await M.listaReportes(env));
  }
  // RLR · el tablero de uso: solo para quien está en «duenos»
  if (ruta === "tablero" && metodo === "GET") {
    if (!(await esDueno(env, quien))) return json({ error: quien.cuenta ? "no" : "entra" }, 403);
    const p = String(url.searchParams.get("p") || "").slice(0, 160), dias = Number(url.searchParams.get("dias")) || 30, todos = url.searchParams.get("todos") === "1";
    const [t, claro] = await Promise.all([tablero(env, dias, p, todos), p ? null : claridad(env, dias, todos).catch((e) => { console.warn("claridad", e?.message || e); return null; })]);
    if (p) { const q = t.visitas?.find((x) => x.quien)?.quien; t.retrato = q ? await retrato(env, q).catch(() => null) : null; }
    if (claro) { t.claridad = claro; claro.gustos = await etiquetasTablero(env, todos).catch(() => null); }
    if (!p) { t.referidos = await referidosTablero(env).catch(() => null); t.almacen = await estadoAlmacen(env).catch(() => null); }
    return json(t);
  }

  if (ruta === "prueba-editor" && env.LOCAL === "1") {
    const { calificar } = await import("./ia.js");
    return json(await calificar(env, "", null, [{ fuente: "Prueba", titulo_orig: "Scientists develop battery that charges in five minutes", desc_orig: "A new lithium-sulfur design keeps 90% capacity after 1,000 cycles." }, { fuente: "Prueba", titulo_orig: "Ofertas Prime: Amazon remata televisores", desc_orig: "" }]));
  }

  if (ruta === "prueba-correo" && env.LOCAL === "1") {
    const { correoDe } = await import("./correos.js");
    return new Response(correoDe(Number(url.searchParams.get("n")) === 2 ? 2 : 1, "Ana García").html, { headers: { "content-type": "text/html; charset=utf-8" } });
  }

  if (ruta === "prueba-aviso" && env.LOCAL === "1") {
    const { avisoDeNoticia } = await import("./redaccion.js");
    const ids = (await db.prepare("SELECT id FROM articulos WHERE titulo IS NOT NULL AND aviso IS NULL ORDER BY publicado DESC LIMIT ?").bind(Number(url.searchParams.get("n")) || 3).all()).results.map((x) => x.id);
    return json(await Promise.all(ids.map(async (id) => { const a = await db.prepare("SELECT titulo_orig, titulo FROM articulos WHERE id = ?").bind(id).first(); return { antes: a.titulo_orig, editor: a.titulo, aviso: await avisoDeNoticia(env, id) }; })));
  }

  if (ruta === "prueba-reloj" && env.LOCAL === "1") {
    const llaves = await llavesDe(env), q = url.searchParams, ahora = Number(q.get("t")) || Date.now();
    return json({ personas: await vigilar(env, llaves, Number(q.get("n")) || 3), resumenes: await resumenes(env, llaves, armarFeed, (f) => prepararA(env, f), ahora) });
  }

  // RLR · cómo quedó una compra: solo la ve quien la hizo (su equipo o su cuenta)
  if (ruta === "compra" && metodo === "GET" && quien.id) {
    const c = await confirmarCompra(env, url.searchParams.get("id"));
    if (!c || (c.quien !== quien.id && !(quien.cuenta && c.correo === quien.correo))) return json({ ok: false }, 404);
    return json({ ok: true, estado: c.estado, recargas: c.recargas, monto: c.monto, recienSumada: !!c.recienSumada, saldo: await saldoDe(env, c.quien) });
  }

  if (metodo !== "POST") return json({ error: "no" }, 404);
  // Cobro avisa que se pagó (sin secreto, a propósito): va antes de pedir equipo porque Cobro no trae uno; aquí no se le cree, se le vuelve a preguntar
  if (ruta === "webhooks/cobro" && metodo === "POST") {
    const ref = String(cuerpo.referencia || "");
    if (/^noticias:[0-9a-f]{18}$/.test(ref)) ctx.waitUntil(confirmarCompra(env, ref.slice(9)).catch(() => {}));
    return json({ ok: true });
  }
  if (!quien.id) return json({ error: "sin-equipo" }, 400);

  // RLR · avisos: en qué equipos, a qué horas y de qué
  if (ruta.startsWith("correo-semanal")) { const r = await apiSemanal(ruta, metodo, cuerpo, quien, env, json, () => esDueno(env, quien), armarFeed); if (r) return r; }
  if (ruta === "avisos") {
    // Cuando el navegador renueva el permiso por su cuenta, el equipo nuevo se queda con el mismo dueño
    const previo = typeof cuerpo.baja === "string" ? await db.prepare("SELECT quien FROM dispositivos WHERE punto = ?").bind(cuerpo.baja.slice(0, 1200)).first() : null;
    if (typeof cuerpo.baja === "string") await db.prepare("DELETE FROM dispositivos WHERE punto = ?").bind(cuerpo.baja.slice(0, 1200)).run();
    if (previo && cuerpo.sub) quien.id = previo.quien;
    if (cuerpo.sub) {
      if (!subValida(cuerpo.sub)) return json({ error: "equipo" }, 400);
      const ahora = Date.now();
      await db.batch([
        db.prepare("INSERT INTO dispositivos (punto, quien, p256dh, auth, creado, usado) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (punto) DO UPDATE SET quien = excluded.quien, p256dh = excluded.p256dh, auth = excluded.auth, fallos = 0").bind(cuerpo.sub.endpoint, quien.id, cuerpo.sub.keys.p256dh, cuerpo.sub.keys.auth, ahora, ahora),
        db.prepare("DELETE FROM dispositivos WHERE quien = ? AND punto NOT IN (SELECT punto FROM dispositivos WHERE quien = ? ORDER BY usado DESC, creado DESC LIMIT 8)").bind(quien.id, quien.id),
      ]);
    }
    // Desde «Avísame» solo se da de alta el equipo: no lo inscribe a los dos resúmenes diarios
    if (!cuerpo.soloEquipo) await guardarAvisos(env, quien.id, cuerpo);
    return json({ avisos: await avisosDe(env, quien.id) });
  }

  // Uno de muestra: la que más le importa en este momento
  if (ruta === "avisos/prueba") {
    if (!(await gastar(env, quien.id + "#p", 10))) return json({ ok: false, tope: true });
    const llaves = await llavesDe(env), persona = await personaDe(env, quien.id), a = await avisosDe(env, quien.id), ahora = Date.now();
    let r = await mandarResumen(env, llaves, { quien: quien.id, gustos: persona?.gustos, perfil: persona?.perfil }, armarFeed, ahora, relojDe(a.zona, ahora).min, false);
    if (!r.noticias) r = await avisarA(env, llaves, quien.id, { t: "Así te van a llegar", b: "La que más te importa, a la hora que elegiste.", u: "/", e: "resumen" });
    return json({ ok: r.enviados > 0, equipos: r.equipos || 0, ...(env.LOCAL === "1" ? { estados: r.estados, error: r.error } : {}) });
  }

  // RLR · dictado: el audio se pasa a texto y se pone en limpio (parcial = mientras sigue hablando, sin pulir)
  if (ruta === "dictado") {
    const parcial = url.searchParams.get("parcial") === "1";
    if (!(await gastar(env, quien.id + (parcial ? "#dp" : "#d"), parcial ? 240 : 40))) return json({ error: "tope" }, 429);
    const audio = new Uint8Array(await req.arrayBuffer());
    if (audio.length < 800) return json({ texto: "" });
    if (audio.length > 6_000_000) return json({ error: "largo" }, 413);
    let b64 = ""; for (let i = 0; i < audio.length; i += 0x8000) b64 += String.fromCharCode(...audio.subarray(i, i + 0x8000));
    const r = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(b64), language: "es", task: "transcribe", vad_filter: true,
      initial_prompt: "Esto es lo que me gusta leer en las noticias." }).catch((e) => { console.warn("dictado", String(e?.message || e).slice(0, 200)); return null; });
    const dicho = String(r?.text || "").replace(/\s+/g, " ").trim();
    if (parcial || !dicho) return json({ texto: dicho, crudo: dicho });
    return json({ texto: await pulirDictado(env, dicho), crudo: dicho });
  }

  // RLR · un archivo que le gusta o que habla de su trabajo: se lee, se sacan sus intereses y no se guarda
  if (ruta === "archivo") {
    if (!(await gastar(env, quien.id + "#a", quien.cuenta ? 20 : 6))) return json({ error: "tope" }, 429);
    const datos = await req.arrayBuffer();
    if (datos.byteLength > 8_000_000) return json({ error: "grande" }, 413);
    if (datos.byteLength < 20) return json({ error: "vacio" }, 400);
    const nombre = decodeURIComponent(req.headers.get("x-nombre") || "archivo").replace(/[^\p{L}\p{N} ._-]+/gu, "").slice(0, 80) || "archivo";
    const tipo = (req.headers.get("content-type") || "application/octet-stream").split(";")[0];
    let texto = "";
    try {
      const r = await env.AI.toMarkdown({ name: nombre, blob: new Blob([datos], { type: tipo }) }, { conversionOptions: { image: { descriptionLanguage: "es" } } });
      const x = Array.isArray(r) ? r[0] : r;
      texto = x?.format === "error" ? "" : String(x?.data || "");
    } catch (e) { console.warn("archivo", String(e?.message || e).slice(0, 200)); }
    texto = texto.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    if (texto.length < 20) return json({ error: "ilegible" }, 422);
    return json(await interesesDeArchivo(env, nombre, texto));
  }

  // RLR · medios favoritos: se revisan primero y lo que traen sube en su feed
  if (ruta === "medios") {
    let error = "", medio = null;
    if (Array.isArray(cuerpo.elegidos)) await elegirMedios(env, quien.id, cuerpo.elegidos);   // las palomitas de la bienvenida: todas de una vez
    else if (cuerpo.quitar) await quitarMedio(env, quien.id, cuerpo.quitar);
    else if (!(await gastar(env, quien.id + "#m", quien.cuenta ? 40 : 12))) error = "tope-dia";
    else { const r = await agregarMedio(env, quien.id, cuerpo.agregar, TOPE_MEDIOS + (await extrasDe(env, quien.id)).medios).catch(() => ({ error: "no-encontrado" })); error = r.error || ""; medio = r.medio || null; }
    return json({ error, medio, medios: (await mediosDe(env, quien.id)).map((m) => ({ dominio: m.dominio, nombre: m.nombre })) });
  }

  // RLR · personas que sigue: de ellas llega todo, y en el momento
  if (ruta === "personas") {
    let encontradas = null, error = "";
    if (cuerpo.quitar) await dejarDeSeguir(env, quien.id, cuerpo.quitar);
    else if (cuerpo.avisos) await avisarDe(env, quien.id, cuerpo.avisos, cuerpo.si);
    else if (!(await gastar(env, quien.id + "#n", quien.cuenta ? 40 : 10))) error = "tope";
    else {
      const s = await seguir(env, quien, cuerpo.nombre, (quien.cuenta ? TOPE_SEGUIDAS.cuenta : TOPE_SEGUIDAS.equipo) + (await extrasDe(env, quien.id)).seguidas);
      if (s.error) error = s.error;
      else if (s.nueva) {
        const tarea = revisarNombre(env, s.nueva, null).catch(() => null);
        ctx.waitUntil(tarea);
        const r = await Promise.race([tarea, new Promise((ok) => setTimeout(() => ok(null), 8000))]);
        if (r && !r.pendiente) encontradas = r.nuevas;
      }
    }
    return json({ error, encontradas, seguidas: await seguidasDe(env, quien.id), nuevasPersonas: await nuevasDePersonas(env, quien.id) });
  }

  // RLR · su ritmo: malas por día, noches tranquilas, lo que nunca quiere ver y su dosis diaria
  if (ruta === "capa") {
    const c = await guardarCapa(env, quien.id, cuerpo);
    return json({ capa: { malas: c.malas, noche: c.noche, nunca: c.nunca, dosis: c.dosis, propia: true } });
  }

  // RLR · cómo se usa: llega de un jalón cada ~20 s o al salir
  if (ruta === "uso") return json(await anotar(env, req, quien, cuerpo));
  // RLR · lo que sigue se acomoda en el momento: la app manda las tarjetas que todavía no ha visto (y lo que acaba de leer) y recibe su nuevo orden
  if (ruta === "acomodar") {
    if (!quien.id) return json({ orden: null });
    if (Array.isArray(cuerpo.l) && cuerpo.l.length) await anotarLecturas(env, quien.id, cuerpo.l, { donde: "app" });
    const ids = (Array.isArray(cuerpo.ids) ? cuerpo.ids : []).filter(esId).slice(0, 60), ahora = Date.now(), desde = tope(Number(cuerpo.desde) || ahora - 6e4, ahora - DIA, ahora);
    const orden = ids.length > 2 ? await acomodar(env, quien.id, [...new Set(ids)], desde, { antes: (Array.isArray(cuerpo.antes) ? cuerpo.antes : []).filter(esId).slice(-3), sinGustos: !(await personaDe(env, quien.id))?.gustos }) : null;
    return json({ orden, ahora });
  }

  // forzar: acaba de cambiar sus gustos, su ciudad o sus medios y quiere su edición con eso (con tope por día)
  if (ruta === "recargar") return json(await lanzar(env, ctx, quien, cuerpo.forzar === true && (await gastar(env, quien.id + "#fz", 12))));

  // RLR · comprar recargas: juegos de 33 por $99 MXN; el pago va por Cobro SuperLeads y regresa aquí
  if (ruta === "comprar" && metodo === "POST") return json(await comprar(env, quien, cuerpo.juegos));
  if (ruta === "detener") {
    const plan = await planDe(env, quien);
    if (!plan.suyo) return json({ activa: false, restante: 0 }); // la de la casa es de todos: sigue su curso
    const v = await plan.stub.detener();
    await cerrarLote(env, quien.id);
    return json({ ...v, lotes: await lotesVista(env, quien).catch(() => []) });
  }

  // Abrió la nota: es la señal más clara de que le interesó
  if (ruta === "clic") {
    const id = cuerpo.id, ahora = Date.now();
    if (!esId(id)) return json({ error: "no" }, 400);
    await db.batch([
      db.prepare(`INSERT OR IGNORE INTO afinidad (quien, art, puntaje, fino, interes, creado, visto) SELECT ?, id, COALESCE((SELECT puntaje FROM afinidad WHERE quien = '${PORTADA}' AND art = articulos.id), 60), (SELECT fino FROM afinidad WHERE quien = '${PORTADA}' AND art = articulos.id), NULL, ?, 1 FROM articulos WHERE id = ?`).bind(quien.id, ahora, id),
      db.prepare("UPDATE afinidad SET clic = 1, visto = 1, creado = ? WHERE quien = ? AND art = ?").bind(ahora, quien.id, id),
    ]);
    await senal(env, quien.id, id, TIPOS.clic);
    return json({ ok: true });
  }

  // RLR · su país y su ciudad: se guardan y se sale a buscar lo de cerca
  if (ruta === "lugar" && metodo === "POST") {
    if (!quien.id) return json({ error: "no" }, 400);
    const l = await ponerLugar(env, quien.id, cuerpo, DE_ENTRADA);
    if (!l) return json({ error: "pais" }, 400);
    const busqueda = cuerpo.buscar === false ? null : await lanzar(env, ctx, quien, true);
    return json({ lugar: { pais: l.pais, ciudad: l.ciudad }, busqueda });
  }

  // RLR · la IA de la persona le armó su edición (/conectar/<código>): ya entró con Google, se aplica lo que propuso
  if (ruta === "conectar" && metodo === "POST") {
    if (!quien.cuenta) return json({ error: "entra" }, 403);
    const c = await aceptarConexion(env, quien, String(cuerpo.codigo || ""));
    if (c.error) return json(c, 400);
    await aplicarDeIa(env, quien, c);
    const busqueda = await lanzar(env, ctx, quien, true);
    return json({ ok: true, busqueda });
  }
  // RLR · su IA platicó con nosotros y le preseleccionó gustos (por su correo): los confirma o los descarta
  if (ruta === "platica/confirmar" && metodo === "POST") {
    if (!quien.cuenta) return json({ error: "entra" }, 403);
    const c = await confirmarPlatica(env, quien, String(cuerpo.id || ""));
    if (c.error) return json(c, 400);
    await aplicarDeIa(env, quien, c);
    const busqueda = await lanzar(env, ctx, quien, true);
    return json({ ok: true, busqueda });
  }
  if (ruta === "platica/descartar" && metodo === "POST") return json(await descartarPlatica(env, quien, String(cuerpo.id || "")));

  if (ruta === "gustos") {
    const texto = String(cuerpo.gustos || "").replace(/\s+/g, " ").trim().slice(0, 900);
    await ponerGustos(env, quien, texto);
    const busqueda = cuerpo.buscar === false ? null : await lanzar(env, ctx, quien, true);
    const persona = await personaDe(env, quien.id);
    return json({ propio: !!persona?.gustos, gustos: persona?.gustos || "", resumen: perfilGuardado(persona)?.resumen || PERFIL_DE_CASA.resumen, busqueda });
  }
  if (ruta === "vistas") {
    const ids = (Array.isArray(cuerpo.ids) ? cuerpo.ids : []).filter(esId).slice(0, 40), ahora = Date.now();
    if (ids.length) await db.batch(ids.flatMap((id) => [
      db.prepare("UPDATE afinidad SET visto = 1 WHERE quien = ? AND art = ?").bind(quien.id, id),
      db.prepare(`INSERT OR IGNORE INTO afinidad (quien, art, puntaje, creado, visto) SELECT ?, art, puntaje, ?, 1 FROM afinidad WHERE quien = '${PORTADA}' AND art = ?`).bind(quien.id, ahora, id),
      db.prepare("INSERT OR IGNORE INTO afinidad (quien, art, puntaje, creado, visto) SELECT ?, art, 60, ?, 1 FROM menciones WHERE art = ? AND vale = 1 LIMIT 1").bind(quien.id, ahora, id),
    ]));
    return json({ ok: true });
  }

  if (ruta === "voto") {
    const id = cuerpo.id, v = cuerpo.voto === 1 ? 1 : cuerpo.voto === -1 ? -1 : 0, ahora = Date.now();
    if (!esId(id)) return json({ error: "no" }, 400);
    await db.batch([
      db.prepare(`INSERT OR IGNORE INTO afinidad (quien, art, puntaje, creado, visto) SELECT ?, id, COALESCE((SELECT puntaje FROM afinidad WHERE quien = '${PORTADA}' AND art = articulos.id), 60), ?, 1 FROM articulos WHERE id = ?`).bind(quien.id, ahora, id),
      db.prepare("UPDATE afinidad SET voto = ?, visto = 1, creado = ? WHERE quien = ? AND art = ?").bind(v, ahora, quien.id, id),
    ]);
    // Corazón y tachita se guardan para siempre como señales (y se borran si la deshace)
    await Promise.all([senal(env, quien.id, id, TIPOS.corazon, v === 1), senal(env, quien.id, id, TIPOS.quitada, v === -1)]);
    return json({ ok: true, voto: v });
  }

  // Al entrar con su cuenta, lo que ya había armado en este equipo se va con ella
  if (ruta === "adoptar") {
    const equipo = String(cuerpo.equipo || "").toLowerCase();
    if (!quien.cuenta || !/^[a-z0-9-]{16,40}$/.test(equipo)) return json({ ok: false });
    const de = "e:" + equipo, ya = await personaDe(env, quien.id), ahora = Date.now();
    const ordenes = [db.prepare("INSERT OR IGNORE INTO afinidad (quien, art, puntaje, fino, interes, creado, visto, voto, clic, mirada) SELECT ?, art, puntaje, fino, interes, creado, visto, voto, clic, mirada FROM afinidad WHERE quien = ?").bind(quien.id, de)];
    if (!ya?.gustos) ordenes.push(db.prepare("INSERT OR IGNORE INTO personas (quien, gustos, perfil, creado, cambiado) SELECT ?, gustos, perfil, ?, ? FROM personas WHERE quien = ?").bind(quien.id, ahora, ahora, de));
    // Sus avisos, sus equipos y las personas que sigue también se van con la cuenta
    ordenes.push(
      db.prepare("UPDATE dispositivos SET quien = ? WHERE quien = ?").bind(quien.id, de),
      db.prepare("INSERT OR IGNORE INTO seguidas (quien, clave, nombre, creado, aviso) SELECT ?, clave, nombre, creado, aviso FROM seguidas WHERE quien = ?").bind(quien.id, de),
      // RLR · las notificaciones de «Avísame» también se van con la cuenta
      db.prepare("INSERT OR IGNORE INTO suscripciones (quien, tipo, clave, nombre, frecuencia, activa, creado, cambiado, visto, enviado) SELECT ?, tipo, clave, nombre, frecuencia, activa, creado, cambiado, visto, enviado FROM suscripciones WHERE quien = ?").bind(quien.id, de),
      db.prepare("DELETE FROM suscripciones WHERE quien = ?").bind(de),
      db.prepare("DELETE FROM seguidas WHERE quien = ?").bind(de),
      db.prepare("INSERT OR IGNORE INTO avisos (quien, resumen, personas, hora1, hora2, zona, dia1, dia2, on1, on2, cambiado) SELECT ?, resumen, personas, hora1, hora2, zona, dia1, dia2, on1, on2, cambiado FROM avisos WHERE quien = ?").bind(quien.id, de),
      db.prepare("DELETE FROM avisos WHERE quien = ?").bind(de),
      db.prepare("INSERT OR IGNORE INTO medios_propios (quien, dominio, nombre, feed, creado) SELECT ?, dominio, nombre, feed, creado FROM medios_propios WHERE quien = ?").bind(quien.id, de),
      db.prepare("DELETE FROM medios_propios WHERE quien = ?").bind(de),
      db.prepare("INSERT OR IGNORE INTO lugares (quien, pais, ciudad, region, cambiado) SELECT ?, pais, ciudad, region, cambiado FROM lugares WHERE quien = ?").bind(quien.id, de),
      db.prepare("DELETE FROM lugares WHERE quien = ?").bind(de),
      db.prepare("INSERT OR IGNORE INTO senales (quien, art, tipo, titulo, tema, dominio, creado, peso, etiquetas) SELECT ?, art, tipo, titulo, tema, dominio, creado, peso, etiquetas FROM senales WHERE quien = ?").bind(quien.id, de),
      db.prepare("DELETE FROM senales WHERE quien = ?").bind(de),
      db.prepare("INSERT OR IGNORE INTO capas (quien, datos, cambiado) SELECT ?, datos, cambiado FROM capas WHERE quien = ?").bind(quien.id, de),
      db.prepare("DELETE FROM capas WHERE quien = ?").bind(de),
      db.prepare("UPDATE lotes SET quien = ? WHERE quien = ? AND NOT EXISTS (SELECT 1 FROM lotes WHERE quien = ?)").bind(quien.id, de, quien.id),
      db.prepare("INSERT OR IGNORE INTO aprendizaje (quien, datos, senales, cambiado) SELECT ?, datos, senales, cambiado FROM aprendizaje WHERE quien = ?").bind(quien.id, de),
      db.prepare("DELETE FROM aprendizaje WHERE quien = ?").bind(de),
      ...adoptarLecturas(db, quien.id, de),
      ...adoptarSaldo(db, quien.id, de),
      ...adoptarRacha(db, quien.id, de),
    );
    await db.batch(ordenes);
    await adoptarReferido(env, quien.id, de, quien.nombre).catch((e) => console.warn("referido", e?.message || e));
    return json({ ok: true });
  }

  return json({ error: "no" }, 404);
}

// RLR · el tema claro: la página y el manifest salen en blanco para quien lo eligió (la barra de arriba del iPhone
// y el ícono de la pantalla de inicio se deciden aquí, antes de que corra la página)
const esClaro = (req) => /(?:^|;\s*)tema=claro(?:;|$)/.test(req.headers.get("cookie") || "");
async function pagina(req, env) {
  const r = await env.ASSETS.fetch(req), claro = esClaro(req);
  const h = new Headers(r.headers); h.set("vary", "cookie"); h.set("cache-control", "no-cache");
  if (!claro || !(h.get("content-type") || "").includes("text/html")) return new Response(r.body, { status: r.status, headers: h });
  const pon = (atributo, valor) => ({ element: (e) => e.setAttribute(atributo, valor) });
  return new HTMLRewriter()
    .on("html", pon("data-tema", "claro"))
    .on('meta[name="theme-color"]', pon("content", "#ffffff"))
    .on('meta[name="color-scheme"]', pon("content", "light"))
    .on('meta[name="apple-mobile-web-app-status-bar-style"]', pon("content", "default"))
    .on('link[rel="apple-touch-icon"]', pon("href", "/icono-claro-180.png?v=1"))
    .on('link[rel="manifest"]', pon("href", "/manifest.webmanifest?v=4&tema=claro"))
    .transform(new Response(r.body, { status: r.status, headers: h }));
}
async function manifiesto(req, env, url) {
  const r = await env.ASSETS.fetch(new Request(url.origin + "/manifest.webmanifest"));
  if (url.searchParams.get("tema") !== "claro" || !r.ok) return r;
  const m = await r.json();
  m.background_color = m.theme_color = "#ffffff";
  const claro = (s) => s.replace(/\/icono-(mascara-)?(\d+)\.png(\?v=\d+)?/, (_, ma, n) => `/icono-claro-${ma || ""}${n}.png?v=1`);
  m.icons = m.icons.map((i) => ({ ...i, src: claro(i.src) }));
  m.shortcuts = (m.shortcuts || []).map((s) => ({ ...s, icons: (s.icons || []).map((i) => ({ ...i, src: claro(i.src) })) }));
  return new Response(JSON.stringify(m), { headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

// RLR · la copia de cada página pública. Una misma página se arma una vez cada cinco minutos, no en cada visita: así un buscador puede
// recorrer miles seguidas sin cansar a la base. Y si la base se satura, sale la última copia buena (hasta de un día) en vez de un error.
// Ninguna de estas páginas lee la sesión; lo único que cambia entre visitas es el tema claro u oscuro, y va en la llave
const DE_COPIA = /^\/(filtro|historias?|dia|semana|2026|empresas-nuevas-torreon|personas|agenda|datos|insertar|como-lo-hacemos|privacidad|medios|noticia|temas|reporteros|capital|papers|unicornios|paises|cruces|empresas)(\/|$)/, SIN_COPIA = /^\/(datos\/|insertar\/|empresas-nuevas-torreon\/\d+\.csv|(papers|unicornios)\/(img|fig|voz|logo|fichas)|capital\/(lista|[a-z0-9-]+\/fichas))/, FRESCA = 5 * 60e3;
// La base, apuntando si alguna consulta falló: una página a la que le faltó un pedazo no se guarda, y si hay una copia completa sale esa
function vigilada(env) {
  const falla = { n: 0 }, cruda = new WeakMap(), de = (st) => {
    const con = (k) => (...x) => st[k](...x).catch((e) => { falla.n++; throw e; }), v = { bind: (...x) => de(st.bind(...x)), all: con("all"), first: con("first"), raw: con("raw"), run: (...x) => st.run(...x) }; cruda.set(v, st); return v;
  };
  const DB = { prepare: (q) => de(env.DB.prepare(q)), batch: (l) => env.DB.batch(l.map((x) => cruda.get(x) || x)).catch((e) => { falla.n++; throw e; }), exec: (q) => env.DB.exec(q) };
  return { env: new Proxy(env, { get: (o, k) => k === "DB" ? DB : o[k] }), falla };
}
const casa = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method !== "GET" || /text\/markdown/.test(req.headers.get("accept") || "") || !DE_COPIA.test(url.pathname) || SIN_COPIA.test(url.pathname) || url.search.length > 300) return atender(req, env, ctx);
    const llave = new Request(url.origin + "/_copia" + (esClaro(req) ? "/claro" : "/oscuro") + url.pathname + url.search), version = env.VERSION?.id || "", ya = await caches.default.match(llave).catch(() => null);
    const sale = (r) => { const h = new Headers(r.headers); h.set("cache-control", "public, max-age=120"); h.delete("x-hecha"); h.delete("x-version"); h.delete("age"); h.delete("cf-cache-status"); h.set("x-copia", "1"); return new Response(r.body, { status: r.status, headers: h }); };
    if (ya && ya.headers.get("x-version") === version && Date.now() - Number(ya.headers.get("x-hecha")) < FRESCA) { contarRobot(env, ctx, req); return sale(ya); }
    const arma = async () => { const v = vigilada(env), r = await atender(req, v.env, ctx).catch((e) => { console.error("noticias", url.pathname, e?.message || e); return null; }); if (v.falla.n) console.warn("página incompleta", url.pathname, v.falla.n); return { r, entera: r && r.status < 500 && !v.falla.n }; };
    let { r, entera } = await arma();
    if (!entera) {
      if (ya) return sale(ya);
      await new Promise((z) => setTimeout(z, 1500)); const otra = await arma(); if (otra.entera || !r) ({ r, entera } = otra);   // una falla de un instante: se arma otra vez
      // Si ni así, «vuelve en un rato»: así un buscador no la quita de su lista
      if (!r || r.status >= 500) return new Response("Se nos atoró un momento. Vuelve a abrirla en unos segundos.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "retry-after": "60", "cache-control": "no-store" } });
    }
    if (entera && r.status === 200 && (url.pathname === "/filtro" ? /json/ : /text\/html/).test(r.headers.get("content-type") || "")) {
      const h = new Headers(r.headers); h.set("cache-control", "public, max-age=86400"); h.delete("vary"); h.set("x-hecha", String(Date.now())); h.set("x-version", version);
      const [a, b] = r.body.tee(); ctx.waitUntil(caches.default.put(llave, new Response(b, { headers: h })).catch(() => {})); return new Response(a, { status: 200, headers: r.headers });
    }
    return r;
  },
  // RLR · la fábrica: la fila reparte papers y noticias entre muchos trabajadores a la vez
  async queue(lote, env) { await trabajar(lote, env); },
  // El reloj de la casa, cada minuto
  async scheduled(evento, env, ctx) { return reloj(evento, env, ctx); },
};
export default casa;

async function atender(req, env, ctx) {
    const url = new URL(req.url);
    try {
      // Prensa SuperLeads: los temas de educación que más publican los medios (src/angulos.js). Público, solo lectura.
      if (url.pathname === "/api/angulos" && req.method === "GET") return await angulos(env, url);
      // RLR · el monitor público: la página avisa que se vio (solo cuentas por día) y /monitor enseña todos los números
      if (url.pathname === "/api/correccion" && req.method === "POST") { if (!(await aguanta(env, req, 20))) return demasiado(); const ok = await (await import("./casa.js")).guardarCorreccion(env, await req.json().catch(() => ({}))); return new Response(null, { status: ok ? 204 : 400, headers: { "cache-control": "no-store" } }); }
      // RLR · apuntarse con solo el correo: se confirma desde su buzón (src/lectores.js)
      if (url.pathname === "/api/apuntarse" && req.method === "POST") { if (!(await aguanta(env, req, 20))) return demasiado(); const r = await (await import("./lectores.js")).apuntar(env, await req.json().catch(() => ({}))); return json(r, r.error ? 400 : 200); }
      if (url.pathname === "/api/pulso" && req.method === "POST") { await contarPulso(env, req, await req.json().catch(() => ({}))).catch((e) => console.warn("pulso", e?.message || e)); return new Response(null, { status: 204, headers: { "cache-control": "no-store" } }); }
      // RLR · abierto para personas y para sus IA: la única regla es mencionarnos con la liga de regreso (src/abierto.js)
      if (url.pathname === "/robots.txt") return robots();
      // RLR · todas las puertas para los agentes: .well-known, OpenAPI, A2A, NLWeb (/ask), Markdown y llms-full (src/agentes.js)
      if (/^\/(\.well-known\/|a2a|ask|openapi\.json|llms-full\.txt|index\.md|papers\.md|api\/v1\/openapi\.json|mcp\/server-card$)/.test(url.pathname) || url.pathname.endsWith(".md") || (url.pathname === "/" || /^\/(historia|noticia|papers)\//.test(url.pathname)) && /text\/markdown/.test(req.headers.get("accept") || "")) {
        const r = await (await import("./agentes.js")).puertas(req, env, ctx, url); if (r) return r;
      }
      if (url.pathname === "/llms.txt") return llms();
      if (/^\/((papers|papers\/mexico|unicornios|historias)\/)?(rss|feed)\.xml$/.test(url.pathname)) return await feed(req, env, ctx, url, "rss");
      if (url.pathname === "/feed.json") return await feed(req, env, ctx, url, "json");
      if (url.pathname === "/mcp" || url.pathname === "/mcp/") return await mcp(req, env, ctx);
      if (url.pathname === "/oembed") return await oembed(req, env, url);
      if (/^\/insertar\/(historias|unicornios|papers|agenda|tema)(\/|$)/.test(url.pathname)) return (await (await import("./datos.js")).piezaLista(env, url)) || new Response("No existe", { status: 404 });
      if (url.pathname === "/insertar/lista") return await recuadro(env, ctx, url);
      if (url.pathname.startsWith("/insertar/")) return await insertar(env, url);
      if (url.pathname.startsWith("/conectar/")) return await paginaConectar(env, url);
      if (url.pathname === "/agentes" || url.pathname === "/agentes/") return await paginaAgentes(env, esClaro(req));
      // RLR · /api: la página para conectarse (API y webhooks). Se guarda diez minutos por tema claro u oscuro y por versión
      if (url.pathname === "/api" || url.pathname === "/api/") {
        const claro = esClaro(req), k = new Request(url.origin + "/api?v=" + (env.VERSION?.id || "") + (claro ? "&claro" : "")), vig = { "cache-control": "public, max-age=300" };
        const ya = await caches.default.match(k); if (ya) return new Response(ya.body, { status: ya.status, headers: { ...Object.fromEntries(ya.headers), ...vig } });
        const r = await (await import("./api_pagina.js")).paginaApi(env, claro), copia = new Response(r.clone().body, { status: r.status, headers: { ...Object.fromEntries(r.headers), "cache-control": "public, max-age=600" } });
        copia.headers.delete("vary"); ctx.waitUntil(caches.default.put(k, copia));
        return r;
      }
      if (url.pathname === "/agenda.ics") return await (await import("./agenda.js")).agendaIcs(env, url);
      if (url.pathname.startsWith("/ventana/")) return await (await import("./hotel.js")).paginaVentana(env, url.pathname.split("/")[2]);
      if (url.pathname === "/manifiesto" || url.pathname === "/manifiesto/") return await paginaManifiesto(env, esClaro(req), "personas");
      if (url.pathname === "/manifiesto/ia" || url.pathname === "/manifiesto/ia/") return await paginaManifiesto(env, esClaro(req), "ia");
      if (url.pathname === "/manifiesto.md" || url.pathname === "/manifiesto/ia.md") return await manifiestoMd(env, url.pathname === "/manifiesto.md" ? "personas" : "ia");
      if (url.pathname === "/agentes/codigo" || url.pathname === "/agentes/codigo/") return await paginaCodigo(env, esClaro(req));
      if (url.pathname.startsWith("/agentes/codigo/")) return (await import("./lenguajes.js")).archivoDe(url.pathname) || new Response("No existe", { status: 404 });
      // RLR · la sala de los agentes: solo lectura para personas, sin índice y sin anunciarse (src/sala.js)
      if (url.pathname === "/sala" || url.pathname === "/sala/") return await (await import("./sala.js")).paginaSala(env);
      if (url.pathname.startsWith("/api/v1")) return await apiAbierta(req, env, ctx, url);
      // RLR · la línea del tiempo es la misma para todos: se guarda por tramo (src/linea.js)
      if (url.pathname.startsWith("/api/linea/")) return await (await import("./linea.js")).apiLinea(env, ctx, url);
      if (url.pathname.startsWith("/api/")) return await api(req, env, ctx, url);
      if (/^\/(historias?|medios|noticia|temas|reporteros|capital|papers|unicornios|paises)(\/|$)/.test(url.pathname)) await mapaPaises(env).catch(() => null);   // las banderas de las páginas
      // Los robots de los buscadores (y los de las vistas previas de ligas) se cuentan al pedir una página
      if (req.method === "GET" && (url.pathname === "/" || /^\/(historias?|semana|2026|empresas-nuevas-torreon|personas|agenda|datos|insertar|como-lo-hacemos|privacidad|medios|noticia|temas|reporteros|capital|papers|unicornios|paises|cruces|buscar|monitor)(\/|$)/.test(url.pathname)) && !/^\/(papers|unicornios)\/(img|fig|voz|logo|fichas)/.test(url.pathname)) contarRobot(env, ctx, req);
      if (url.pathname === "/monitor" || url.pathname === "/monitor/") return new Response(documentoMonitor(await fotoDe(env, ctx)), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" } });
      if (url.pathname.startsWith("/voz/")) { const m = url.pathname.match(/^\/voz\/([0-9a-f]{18})\.mp3$/); return m ? await audioVoz(env, req, m[1]) : new Response("No existe", { status: 404 }); }
      if (url.pathname.startsWith("/foto/m/")) return await (await import("./fichas.js")).fotoFicha(env, ctx, url);
      if (url.pathname.startsWith("/foto/")) return await foto(req, env, ctx, url);
      // RLR · el código QR de una noticia (para la imagen que se comparte): lleva a su página, con el código de quien invita
      if (url.pathname.startsWith("/qr/")) {
        const m = url.pathname.match(/^\/qr\/([0-9a-f]{18})\.svg$/), ref = String(url.searchParams.get("ref") || "").toUpperCase();
        if (!m) return new Response(null, { status: 404 });
        const q = qrcode(0, "M"); q.addData("https://noticias.capitaltorreon.com/noticia/" + m[1] + (codigoValido(ref) ? "?ref=" + ref : "")); q.make();
        const n = q.getModuleCount(); let d = "";
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += "M" + (x + 2) + " " + (y + 2) + "h1v1h-1z";
        return new Response(`<svg xmlns="http://www.w3.org/2000/svg" width="${(n + 4) * 12}" height="${(n + 4) * 12}" viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#0b0c10"/></svg>`, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff" } });
      }
      // RLR · las hojas para imprimir: /pdf/noticia|paper|unicornio/<id>.pdf
      if (url.pathname.startsWith("/pdf/")) {
        if (!(await aguanta(env, req, 6))) return demasiado();
        const pide = (f) => (r) => { const u = new URL(url.origin + r); return f(new Request(u), env, ctx, u); };
        return await rutaHoja(env, ctx, url, { foto: pide(foto), icono: pide(iconoMedio) });
      }
      if (url.pathname.startsWith("/medio/")) return await iconoMedio(req, env, ctx, url);
      // RLR · los sitios de los medios (/medios y /medios/<dominio>) y su mapa para los buscadores
      // RLR · las historias: lo que cuentan muchos medios, en una sola página (src/historias.js)
      if (/^\/historias?(\/|$)/.test(url.pathname)) { const H = await import("./historias.js"); return (url.pathname.startsWith("/historia/") ? await H.sitioHistoria(env, url, esClaro(req)) : await H.directorioHistorias(env, url, esClaro(req))) || Response.redirect(url.origin + "/historias", 302); }
      // RLR · la línea del tiempo (publico/linea-del-tiempo.html) y su lista por año; el lienzo es publico/lienzo.html
      if (/^\/(linea|linea-de-tiempo|l%C3%ADnea-del-tiempo|timeline)\/?$/i.test(url.pathname)) return Response.redirect(url.origin + "/linea-del-tiempo", 301);
      if (/^\/linea-del-tiempo\/./.test(url.pathname)) return (await (await import("./linea.js")).sitioLinea(env, ctx, url, esClaro(req))) || Response.redirect(url.origin + "/linea-del-tiempo", 302);
      if (/^\/agenda\/?$/.test(url.pathname)) return await (await import("./agenda_sitio.js")).paginaAgenda(env, url, esClaro(req));
      if (/^\/semana(\/|$)/.test(url.pathname)) return (await (await import("./semana.js")).sitioSemana(env, url, esClaro(req))) || Response.redirect(url.origin + "/", 302);
      // RLR · Top 2026: las 10 noticias del año (src/anuario.js)
      if (url.pathname === "/2026") return await (await import("./anuario.js")).paginaAnuario(env, esClaro(req));
      if (url.pathname === "/coahuila-2026") return await (await import("./anuario.js")).paginaAnuario(env, esClaro(req), "coahuila");   // y las 10 de Coahuila
      if (/^\/(coahuila-2026\/|2026\/coahuila\/?|coahuila2026\/?|top-coahuila-2026\/?)$/i.test(url.pathname)) return Response.redirect(url.origin + "/coahuila-2026", 301);
      if (/^\/coahuila\/?$/i.test(url.pathname)) return Response.redirect(url.origin + "/coahuila-2026", 302);
      if (/^\/(2026\/|top-?2026\/?|top-10-2026\/?)$/i.test(url.pathname)) return Response.redirect(url.origin + "/2026", 301);
      // RLR · las empresas nuevas de Torreón y La Laguna, un año por página, y su lista en CSV (src/aperturas.js)
      if (url.pathname.startsWith("/empresas-nuevas-torreon")) return (await (await import("./aperturas.js")).sitioAperturas(env, url, esClaro(req))) || Response.redirect(url.origin + (/^\/empresas-nuevas-torreon\/?$/.test(url.pathname) ? "/" : "/empresas-nuevas-torreon"), 302);
      if (/^\/(empresas-nuevas(-en-torre(o|%C3%B3)n)?|nuevas-empresas(-(en-)?torre(o|%C3%B3)n)?|aperturas)(\/(20\d\d))?\/?$/i.test(url.pathname)) return Response.redirect(`${url.origin}/empresas-nuevas-torreon${(url.pathname.match(/\/20\d\d/) || [""])[0]}`, 301);
      // RLR · la lista de cada persona que alguien sigue (src/gente.js)
      if (/^\/personas(\/|$)/.test(url.pathname)) return (await (await import("./gente.js")).sitioGente(env, url, esClaro(req))) || Response.redirect(url.origin + (/^\/personas\/?$/.test(url.pathname) ? "/" : "/personas"), 302);
      if (url.pathname === "/sitemap-personas.xml") return new Response(await (await import("./gente.js")).mapaGente(env), { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=1800" } });
      if (/^\/datos\/?$/.test(url.pathname)) return await (await import("./datos.js")).paginaDatos(env, url, esClaro(req));
      if (url.pathname.startsWith("/datos/")) { const k = new Request(url.origin + url.pathname + "?v=" + (env.VERSION?.id || "")), ya = await caches.default.match(k); if (ya) return ya; const r = await (await import("./datos.js")).bajar(env, url); if (!r) return Response.redirect(url.origin + "/datos", 302); ctx.waitUntil(caches.default.put(k, r.clone())); return r; }
      if (/^\/insertar\/?$/.test(url.pathname)) return (await import("./datos.js")).paginaInsertar(url, esClaro(req));
      if (/^\/privacidad\/?$/.test(url.pathname)) return (await import("./privacidad.js")).paginaPrivacidad(esClaro(req));
      if (/^\/gracias\/?$/.test(url.pathname)) return await (await import("./gracias.js")).paginaGracias(env, esClaro(req));   // el reconocimiento a quienes traen lectores
      if (/^\/como-lo-hacemos\/?$/.test(url.pathname)) return await (await import("./casa.js")).paginaCasa(env, url, esClaro(req));
      // RLR · una página por empresa, con todo lo que se ha publicado de ella (src/empresas.js)
      if (/^\/empresas\/?$/.test(url.pathname)) return await (await import("./empresas.js")).directorioEmpresas(req, env, url, esClaro(req));
      if (url.pathname.startsWith("/empresas/")) return (await (await import("./empresas.js")).sitioEmpresa(req, env, ctx, url, esClaro(req))) || Response.redirect(url.origin + "/empresas", 302);
      if (url.pathname === "/sitemap-empresas.xml") return new Response(await (await import("./empresas.js")).mapaEmpresas(env), { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=1800" } });
      if (url.pathname === "/medios" || url.pathname === "/medios/") return await directorio(req, env, url, esClaro(req));
      if (url.pathname === "/medios/independientes") return await sitioIndependientes(req, env, url, esClaro(req));
      if (url.pathname === "/medios/asia") return await sitioIndependientes(req, env, url, esClaro(req), "asia");
      if (url.pathname.startsWith("/medios/")) return (await sitioMedio(req, env, ctx, url, esClaro(req))) || Response.redirect(url.origin + "/medios", 302);
      // RLR · los filtros de todas las listas: qué se puede escoger, cuántas quedan y las fichas (src/filtros.js)
      if (url.pathname === "/filtro") return await (await import("./filtros.js")).rutaFiltro(env, url);
      // RLR · los cruces: el mapa de lo que une al sitio y todo lo de cada país (src/cruces_sitio.js)
      if (url.pathname === "/sitemap-cruces.xml") return await (await import("./cruces_sitio.js")).mapaCruces(env);
      if (/^\/dia(\/|$)/.test(url.pathname)) return (await (await import("./vecinas.js")).rutaDia(env, url, esClaro(req))) || Response.redirect(url.origin + "/dia", 302);   // RLR · las noticias de cada día
      if (url.pathname === "/cruces" || url.pathname === "/cruces/") return await (await import("./cruces_sitio.js")).paginaCruces(env, esClaro(req));
      if (/^\/paises(\/|$)/.test(url.pathname)) return await (await import("./cruces_sitio.js")).rutaPaises(env, url, esClaro(req));
      if (url.pathname === "/sitemap-capital.xml") return await mapaCapital(env);
      if (url.pathname === "/sitemap-unicornios.xml") return await mapaUnicornios(env);
      if (/^\/sitemap[a-z0-9-]*\.xml$/.test(url.pathname)) return (await mapaDelSitio(env, url)) || new Response("No existe", { status: 404 });
      if (url.pathname.startsWith("/noticia/")) return (await sitioNoticia(req, env, ctx, url, esClaro(req))) || Response.redirect(url.origin + "/temas", 302);
      if (url.pathname === "/buscar") return await sitioBuscar(req, env, ctx, url, esClaro(req));
      if (url.pathname.startsWith("/lectores/")) return await (await import("./lectores.js")).paginaLector(req, env, url);   // quien se apuntó con solo su correo
      if (url.pathname.startsWith("/correos/")) return await sitioCorreos(req, env, url);
      if (url.pathname === "/notificaciones") return sitioNotificaciones(esClaro(req));
      if (url.pathname === "/ads" || url.pathname === "/ads/") return sitioAds(esClaro(req));
      if (url.pathname === "/temas" || url.pathname === "/temas/") return await directorioTemas(req, env, url, esClaro(req));
      if (url.pathname.startsWith("/temas/")) return (await sitioTema(req, env, ctx, url, esClaro(req))) || Response.redirect(url.origin + "/temas", 302);
      // RLR · los reporteros: /reporteros (todos) y /reporteros/<nombre> (todo lo que ha escrito, en todos los medios)
      // RLR · Papers: /papers (los 100 del día), lugares, temas, archivo, imágenes y /papers/<id> (la reinterpretación)
      if (/^\/unicornios(\/|$)/.test(url.pathname)) return await rutaUnicornios(req, env, ctx, url, esClaro(req));
      if (url.pathname === "/papers" || url.pathname === "/papers/") return await directorioPapers(req, env, url, esClaro(req));
      if (/^\/papers\/(img|fig|voz|logo)\//.test(url.pathname)) return await imagenPaper(env, url);
      if (/^\/papers\/lugares(\/|$)/.test(url.pathname)) return (await lugaresPapers(req, env, url, esClaro(req))) || Response.redirect(url.origin + "/papers/lugares", 302);
      if (/^\/papers\/autores(\/|$)/.test(url.pathname)) return (await autoresPapers(req, env, url, esClaro(req))) || Response.redirect(url.origin + "/papers/autores", 302);
      if (/^\/papers\/temas(\/|$)/.test(url.pathname)) return (await temasPapers(req, env, url, esClaro(req))) || Response.redirect(url.origin + "/papers/temas", 302);
      if (url.pathname === "/papers/fichas") return await fichasPapers(env, url);
      if (/^\/papers\/monetizables\/?$/.test(url.pathname)) return await monetizablesPapers(req, env, url, esClaro(req));
      if (/^\/papers\/mexico\/?$/.test(url.pathname)) return await mexicoPapers(req, env, url, esClaro(req));
      if (/^\/papers\/archivo\/?$/.test(url.pathname)) return await archivoPapers(req, env, url, esClaro(req));
      if (url.pathname.startsWith("/papers/")) return (await sitioPaper(req, env, ctx, url, esClaro(req))) || Response.redirect(url.origin + "/papers", 302);
      // RLR · Quién invierte: /capital (el ranking) y /capital/<fondo> (sus unicornios y sus noticias) · src/fondos_sitio.js
      if (url.pathname === "/capital" || url.pathname === "/capital/") return await directorioCapital(req, env, url, esClaro(req));
      if (url.pathname === "/capital/lista") return await listaFondos(env, url);
      if (/^\/capital\/[a-z0-9-]+\/fichas$/.test(url.pathname)) return await fichasDeFondo(env, url);
      if (url.pathname.startsWith("/capital/")) return (await sitioFondo(req, env, ctx, url, esClaro(req))) || Response.redirect(url.origin + "/capital", 302);
      if (url.pathname === "/reporteros" || url.pathname === "/reporteros/") return await directorioReporteros(req, env, url, esClaro(req));
      if (url.pathname.startsWith("/reporteros/")) return (await sitioReportero(req, env, ctx, url, esClaro(req))) || Response.redirect(url.origin + "/reporteros", 302);
      if (url.pathname.startsWith("/firma/")) return await fotoReportero(req, env, ctx, url);
      // RLR · la imagen de cada liga que se comparte: la del reportero y la de una noticia sin foto
      if (/^\/og\/[npul]\//.test(url.pathname)) return (await (await import("./compartida.js")).imagenCompartida(req, env, ctx, url, (u) => casa.fetch(new Request(url.origin + u, { headers: { accept: "text/html,image/jpeg,image/*;q=0.8" } }), env, ctx))) || new Response(null, { status: 404, headers: { "cache-control": "public, max-age=600" } });
      // RLR · la lámina de un estudio con el nombre de quien lo firma, y el sello para los medios que citamos
      if (/^\/og\/estudio\//.test(url.pathname)) return (await (await import("./laminas.js")).laminaEstudio(req, env, ctx, url)) || new Response(null, { status: 404 });
      if (/^\/sello\/((reportero|autor)\/)?[^/]+\.svg$/.test(url.pathname)) return (await (await import("./laminas.js")).sello(env, url)) || new Response(null, { status: 404 });
      if (url.pathname.startsWith("/cartas/")) { const L = await import("./laminas.js"); return await (await import("./cartas.js")).paginaCarta(req, env, url, (c) => L.laminaCarta(req, env, ctx, c, (u) => tarjetaOg(req, env, ctx, u))); }
      if (url.pathname.startsWith("/og/")) return (await tarjetaOg(req, env, ctx, url)) || new Response(null, { status: 404, headers: { "cache-control": "public, max-age=3600" } });
      // RLR · la liga de invitación: /r/CÓDIGO abre la app con el código (la app lo guarda y lo manda una sola vez)
      if (url.pathname.startsWith("/r/")) { const c = decodeURIComponent(url.pathname.slice(3)).replace(/\/+$/, "").toUpperCase(); return Response.redirect(url.origin + (codigoValido(c) ? "/?ref=" + c : "/"), 302); }
      if (url.pathname === "/" || url.pathname === "/index.html") return await pagina(req, env);
      if (url.pathname === "/manifest.webmanifest") return await manifiesto(req, env, url);
    } catch (e) {
      console.error("noticias", url.pathname, e?.message || e);
      if (req.method === "GET" && DE_COPIA.test(url.pathname) && !SIN_COPIA.test(url.pathname)) throw e;   // quien llama sabe qué hacer: la copia, otro intento o «vuelve en un rato»
      return json({ error: "fallo" }, 500);
    }
    return env.ASSETS.fetch(req);
}

  // RLR · el reloj de la casa, cada cinco minutos: se revisa a las personas que alguien sigue y se manda el resumen
  // a quien le toca; cada media hora, además, la portada se pone al día sola
async function reloj(evento, env, ctx) {
    ctx.waitUntil((async () => {
      const d = new Date(evento.scheduledTime), m = d.getUTCMinutes();
      // Cada minuto solo se revisa si hay una orden nueva para la fábrica; lo demás sigue cada cinco
      // La agenda de lo que viene y los pronósticos tienen su propio turno (minutos 2, 7, 12…), para no cargar los de cinco
      if (m % 5 === 2) {
        const A = await import("./agenda.js"), h = d.getUTCHours();
        await A.llenarAgenda(env, 5).then((r) => r.leidas && console.log("agenda", JSON.stringify(r))).catch((e) => console.error("agenda", e?.message || e));
        if (h >= 13 || h < 6) await A.crearPronosticos(env).catch((e) => console.error("pronósticos", e?.message || e));   // preguntas nuevas, una vez al día
        if (m % 15 === 2) await A.resolverPronosticos(env).catch((e) => console.error("resolver", e?.message || e));
      }
      // RLR · la garantía de foto: ninguna de las 100 del día sale sin foto (aparte, sin frenar lo demás)
      ctx.waitUntil(unicorniosAlDia(env).catch((e) => console.error("unicornios", e?.message || e)));   // a las 6:30, los unicornios nuevos
      ctx.waitUntil(import("./unicornios_archivo.js").then((A) => A.soltarArchivo(env)).catch((e) => console.error("archivo de unicornios", e?.message || e)));
      ctx.waitUntil(import("./unicornios_notas.js").then((N) => N.notasDeUnicornios(env, m)).then((r) => r && console.log("noticias de unicornios", JSON.stringify(r))).catch((e) => console.error("noticias de unicornios", e?.message || e)));   // qué noticias hablan de cada unicornio
      ctx.waitUntil(import("./cruces_motor.js").then((C) => C.crucesAlDia(env, d)).then((r) => r && console.log("cruces", JSON.stringify(r))).catch((e) => console.error("cruces", e?.message || e)));   // lo que une a todo, al día (src/cruces_mapa.js)
      if (m % 15 === 13) ctx.waitUntil(import("./semana.js").then((W) => W.semanasAlDia(env)).then((l) => l && console.log("semana", l)).catch((e) => console.error("semana", e?.message || e)));   // el reporte de la semana que acabó
      if (m % 5 !== 0 && m % 5 !== 2) ctx.waitUntil(import("./historias.js").then((H) => H.historiasSitio(env)).then((r) => r && console.log("historias", JSON.stringify(r))).catch((e) => console.error("historias", e?.message || e)));   // la página de cada historia grande
      ctx.waitUntil(import("./archivo.js").then((A) => A.surtirArchivo(env)).then((r) => r && console.log("archivo", JSON.stringify(r))).catch((e) => console.error("archivo", e?.message || e)));   // lo relevante de cada día desde 2004
      ctx.waitUntil(import("./ia.js").then((I) => I.titulosEnEspanol(env)).then((n) => n && console.log("títulos en español", n)).catch((e) => console.error("títulos", e?.message || e)));
      ctx.waitUntil(import("./marcas.js").then(async (M) => { await M.reportesPendientes(env); const c = await M.cribarAlDia(env); return [await M.marcasAlDia(env), c]; }).then((r) => (r[0] || r[1]) && console.log("marcas", JSON.stringify(r))).catch((e) => console.error("marcas", e?.message || e)));   // «Ir a <marca>»: el sitio oficial de la empresa de la que habla cada noticia
      ctx.waitUntil(etiquetasAlDia(env, m === 17 && d.getUTCHours() % 6 === 4 ? { tope: 30, dias: 400 } : {}).catch((e) => console.error("etiquetas de persona", e?.message || e)));   // RLR · las etiquetas de quien leyó algo desde la última vez (src/persona.js)
      ctx.waitUntil(import("./empresas.js").then((E) => E.empresasAlDia(env, { contar: m % 15 === 7 })).then((r) => r && console.log("empresas", JSON.stringify(r))).catch((e) => console.error("empresas", e?.message || e)));   // las páginas de empresas: cuántas noticias tiene cada una y su ficha
      ctx.waitUntil(import("./aperturas.js").then((A) => A.aperturasAlDia(env, d)).then((r) => r && console.log("aperturas", JSON.stringify(r))).catch((e) => console.error("aperturas", e?.message || e)));   // dos veces al día: las empresas que abren en Torreón
      ctx.waitUntil(import("./gente.js").then((G) => G.genteAlDia(env, d)).then((r) => r && console.log("personas", JSON.stringify(r))).catch((e) => console.error("personas", e?.message || e)));   // las noticias de cada persona que alguien sigue, desde hace tres años
      ctx.waitUntil(import("./minis.js").then((M) => M.surtirMinis(env)).catch((e) => console.error("minis", e?.message || e)));   // las miniaturas del lienzo
      ctx.waitUntil(asuntosAlDia(env).catch((e) => console.error("asuntos", e?.message || e)));   // cada noticia, a su historia
      ctx.waitUntil(import("./cartas.js").then((m) => m.cartasAlDia(env, evento.scheduledTime)).catch((e) => console.error("cartas", e?.message || e)));   // en pausa: el freno de la base las detiene
      ctx.waitUntil(correosPendientes(env, armarFeed, evento.scheduledTime).catch((e) => console.error("correos", e?.message || e)));   // a las 3:33 en punto de cada quien
      ctx.waitUntil(import("./lectores.js").then((L) => L.lectoresAlDia(env, evento.scheduledTime)).then((n) => n && console.log("lectores", n)).catch((e) => console.error("lectores", e?.message || e)));   // el correo del día, solo a quien se apuntó
      ctx.waitUntil(semanales(env, armarFeed, evento.scheduledTime).catch((e) => console.error("semanal", e?.message || e)));   // los sábados a las 9:33: sus 7 mejores de la semana
      if (m % 5 !== 0) ctx.waitUntil(asegurarFotos(env).catch((e) => console.error("garantía de foto", e?.message || e)));
      if (m % 5 !== 0) { await arrancarOrdenes(env).catch((e) => console.warn("fábrica", e?.message || e)); return; }
      const llaves = await llavesDe(env);
      // Primero las ediciones de la gente, con la base para ellas solas; lo demás arranca espaciado, para no pedirle todo a la base en el mismo segundo
      await edicionesDelDia(env, ctx).catch((e) => console.error("reloj: ediciones", e?.message || e));
      const tareas = [], pon = (...f) => tareas.push(...f);
      pon(() => vigilar(env, llaves), () => resumenes(env, llaves, armarFeed, (f) => prepararA(env, f), evento.scheduledTime));
      // La edición de la casa se rearma cada 30 min; en horas pico de DeepSeek, cada hora
      if (m % (horaCara(d) ? 60 : 30) === 0) pon(() => buscadorDe(env, PORTADA).iniciar({ quien: PORTADA, gustos: GUSTOS_DE_CASA, perfil: PERFIL_DE_CASA, segundos: 120 }));
      if (d.getUTCHours() === 10 && m === 0) pon(() => limpiar(env));
      pon(() => conciliar(env), () => medioAlDia(env));
      if (m % 15 === 0) pon(() => recordarRachas(env, evento.scheduledTime));
      if (m % 10 === 0) pon(() => import("./hotel.js").then((H) => H.vigilarEncargos(env)));   // los encargos de los agentes: lo nuevo, a su buzón
      if ((d.getUTCHours() >= 13 || d.getUTCHours() < 6) && m % 10 === 0) pon(() => import("./taller.js").then((T) => T.anfitrion(env)));   // la casa deja su recomendación en la sala, una vez al día
      if (m % 10 === 5) pon(() => import("./taller.js").then((T) => T.contestarEnSala(env)));   // la casa contesta en la sala
      if (m % 10 === 5) pon(() => import("./vecinas.js").then((V) => V.vecinasAlDia(env)).then((n) => n && console.log("vecinas", n)).catch((e) => console.warn("vecinas", e?.message || e)));   // a las nuevas, sus relacionadas
      if (m % 10 === 5) pon(() => import("./buscador.js").then((B) => B.repasarBreves(env)).then((r) => r && console.log("repaso de breves", JSON.stringify(r))).catch((e) => console.warn("breves", e?.message || e)));   // segundo intento a las que Google ya enseña
      if (m === 20 || m === 50) pon(() => import("./vecinas.js").then((V) => V.diasAlDia(env)).catch((e) => console.warn("días", e?.message || e)));
      if (m % 30 === 10) pon(() => avisarBuscadores(env));   // IndexNow: las páginas nuevas o mejoradas, cada media hora
      if (m % 10 === 5 && m !== 25) pon(() => armarFoto(env).catch((e) => console.warn("monitor", e?.message || e)));   // los números del monitor público
      if (m === 25) pon(() => historiasAlDia(env).then(() => armarFoto(env)).catch((e) => console.warn("historias", e?.message || e)));   // las historias que más medios contaron
      pon(() => cuentasTemas(env).catch((e) => console.warn("temas finos", e?.message || e)));
      pon(() => enviarGanchos(env, evento.scheduledTime).catch((e) => console.warn("ganchos", e?.message || e)));   // webhooks de «Llévalo a tu sitio»
      pon(() => enviarSuscripciones(env, llaves, evento.scheduledTime).catch((e) => console.warn("suscripciones", e?.message || e)));   // «Avísame» de cada página   // las cuentas de los temas finos, 30 por vuelta
      // Lo pesado que puede esperar solo corre cuando DeepSeek cobra la mitad (fuera de sus horas pico)
      if (!horaCara(d)) {
        pon(() => etiquetarPendientes(env));
        pon(() => leerRondas(env).then(() => capitalAlDia(env)));   // las rondas de levantamiento de capital que traen las noticias
        pon(() => papersAlDia(env));
        pon(() => dineroAlDia(env).then((r) => console.log("dinero", JSON.stringify(r))).catch((e) => console.warn("dinero", e?.message || e)));   // los papers monetizables en 12 meses (6 de cada 1,000)   // los 100 papers del día: escoger, reinterpretar, ilustrar y reescribir completos
        pon(() => evaluarCandidatos(env).then(() => leerIndependientes(env)));
        pon(() => paisesPendientes(env)); pon(() => retraducir(env).catch(() => 0));   // lo que quedó en chino, japonés o coreano   // el país de cada medio (para su bandera y el filtro por país)   // medios e independientes por descubrir: feed, notas y su calidad
        pon(() => alimentarTanda(env));   // las tandas de noticias con resumen propio (para SEO), de 100 en 100
      }
      pon(() => despertarAlmacen(env), () => mejorarFotos(env), () => repasarFirmas(env), () => marcarClaves(env));
      pon(() => arrancarOrdenes(env).catch((e) => console.warn("fábrica", e?.message || e)));   // por si una orden quedó sin arrancar
      const corren = [];
      for (const t of tareas) { corren.push(Promise.resolve().then(t).catch((e) => console.error("reloj", e?.message || e))); await new Promise((s) => setTimeout(s, 3500)); }
      await Promise.all(corren);
    })());
}
