// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El puntaje: qué tanto vale una noticia para una persona, de 0 a 100. Solo lo que pasa el corte llega a su feed.
//
//   puntaje = gusto (lo que pidió, en dos vueltas del editor)  hasta 75
//           + calidad de la nota                                hasta 25
//           + lo aprendido de lo que lee, abre, guarda y descarta   de -30 a +28
//           + lo que otros sí terminaron de leer                de -3 a +6
//           + cobertura (varios medios cuentan lo mismo)        hasta +6
//           - sin foto, repetida o mala noticia fuera de lugar
export const PORTADA = "portada";
export const CORTE = 70;         // de aquí para arriba entra al feed
export const CORTE_SUAVE = 62;   // solo mientras el feed de la persona todavía está casi vacío
export const CANDIDATA = 58;     // con esta afinidad en la primera vuelta, pasa a la segunda

export const tope = (x, a, b) => Math.max(a, Math.min(b, x));

// La primera vuelta califica rápido; la segunda compara a las candidatas entre sí y pesa más
export const gustoDe = (primera, fina) => (fina == null ? (primera ?? 0) * 0.92 : (primera ?? 0) * 0.25 + fina * 0.75);
export const puntajeBase = (gusto, calidad) => 0.75 * gusto + 2.5 * (calidad ?? 5);

const HUECAS = new Set("para como esta este estos estas desde hasta entre sobre tras ante pero porque cuando donde quien cual cuyo tiene tienen sera seran podria podrian puede pueden hace hacen hizo logra logran lanza lanzan anuncia anuncian presenta presentan nuevo nueva nuevos nuevas primer primera gran mayor menor mejor mundo empresa empresas millones dolares años tecnologia segun tambien solo cada todo toda todos todas otro otra otros otras ahora antes despues durante contra hacia unos unas ellos ellas afirma dice asegura revela muestra busca quiere".split(" "));

// Las palabras de peso de un titular (recortadas a su raíz) y, aparte, sus nombres propios y cifras
const GENERICAS = new Set("ia ai eeuu estados unidos mexico china europa india japon rusia".split(" "));
export function clavesDe(t) {
  const s = new Set(); s.e = new Set();
  String(t || "").split(/[^\p{L}\p{N}]+/u).filter(Boolean).forEach((w, i) => {
    const p = w.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const cifra = /^\d{2,}$/.test(p), anio = /^(19|20)\d\d$/.test(p);
    const propio = !cifra && /^\p{Lu}/u.test(w) && (i > 0 || /^[\p{Lu}\d]{2,}$/u.test(w) || /\p{Ll}\p{Lu}/u.test(w)) && p.length >= 2 && !GENERICAS.has(p) && !HUECAS.has(p);
    const raiz = p.length > 6 ? p.slice(0, 6) : p;
    if (propio || (cifra && !anio)) s.e.add(raiz);
    if ((p.length >= 4 || cifra || propio) && !HUECAS.has(p)) s.add(raiz);
  });
  return s;
}

// Dos titulares cuentan lo mismo si comparten sus palabras de peso, o dos nombres propios o cifras
export function parecidas(a, b) {
  if (!a || !b || a.size < 2 || b.size < 2) return false;
  let n = 0, e = 0; for (const p of a) if (b.has(p)) { n++; if (a.e?.has(p) && b.e?.has(p)) e++; }
  const chico = Math.min(a.size, b.size);
  return (n >= 3 && n / chico >= 0.4) || (n >= 2 && n === chico) || e >= 2;
}

// RLR · lo que la persona enseña sin decirlo: corazón +3, abrir la nota +2, compartirla +4, tachita −4, y la lectura vale por lo que
// de verdad leyó (de −0.6 si la cerró luego luego, a +3.5 si la terminó, aunque no haya corazón; src/lectura.js).
// La tarjeta que pasó de largo resta un poquito; en la que se detuvo, suma. Lo reciente pesa más (lo de hace un mes vale la mitad).
export const PESO = { 1: 3, 2: 2, 3: 1.5, 4: 4, "-1": -4, 0: -0.15 };
const TOPE_NOTA = 7;                       // una sola noticia no manda sobre todo lo demás, aunque la lea, la guarde y la comparta
export const etiquetasDe = (e) => (Array.isArray(e) ? e : String(e || "").split(",")).filter(Boolean);
// En qué parte del día está (hora de Torreón): lo que se lee en la mañana no siempre es lo de la noche
export const franjaDe = (t, zona = -6) => { const h = (((t / 36e5 + zona) % 24) + 24) % 24; return h < 5 ? "noche" : h < 12 ? "mañana" : h < 19 ? "tarde" : "noche"; };

// Cuánto dice una tarjeta que solo se vio: contra lo que esa persona suele detenerse (su mediana), no contra un número fijo
export function pesoMirada(ms, mediana) {
  if (!ms || !mediana) return PESO[0];
  const r = Math.min(ms, 45e3) / mediana;
  if (ms > 12e4) return 0;                 // dejó el teléfono en la mesa: no dice nada
  return r < 0.5 ? -0.25 : r < 1.6 ? -0.15 : r < 3 ? 0.1 : 0.45;
}

export function aprender(filas, ahora = Date.now(), olvidos = null) {
  const nuevo = () => ({ temas: new Map(), medios: new Map(), etiquetas: new Map(), palabras: new Map() });
  const largo = nuevo(), corto = nuevo(), franjas = new Map();
  const suma = (m, k, s, w) => { if (!k) return; const v = m.get(k) || { s: 0, n: 0 }; v.s += s; v.n += w; m.set(k, v); };
  const miradas = (filas || []).filter((f) => f.tipo === 0 && f.mirada > 0).map((f) => f.mirada).sort((a, b) => a - b), mediana = miradas.length >= 8 ? miradas[miradas.length >> 1] : 0;
  // Todo lo que hizo con una misma noticia se junta: cuenta como una, con tope
  const notas = new Map();
  for (const f of filas || []) {
    const p = f.peso ?? (f.tipo === 0 ? pesoMirada(f.mirada, mediana) : PESO[f.tipo] ?? 0), k = f.art || notas.size;
    const x = notas.get(k); if (!x) { notas.set(k, { ...f, p }); continue; }
    x.p += p; x.creado = Math.max(x.creado || 0, f.creado || 0); x.etiquetas ||= f.etiquetas; x.tema ||= f.tema; x.dominio ||= f.dominio;
  }
  let fuertes = 0, buenas = 0;
  for (const f of notas.values()) {
    const p = tope(f.p, -TOPE_NOTA, TOPE_NOTA), edad = Math.max(0, ahora - (f.creado || ahora)), ols = olvidos, viejo = (k) => ols && ols.get(k) >= (f.creado || 0);
    const w = Math.pow(0.5, edad / (30 * 864e5)), rapido = edad < 48 * 36e5 ? Math.pow(0.5, edad / (12 * 36e5)) : 0;
    const ets = etiquetasDe(f.etiquetas), fuerte = Math.abs(p) >= 1.5, claves = fuerte ? clavesDe(f.titulo) : [];
    for (const [m, x] of rapido > 0.06 ? [[largo, w], [corto, rapido]] : [[largo, w]]) {
      const s = p * x;
      if (!viejo("t:" + f.tema)) suma(m.temas, f.tema, s, x);
      if (!viejo("d:" + f.dominio)) suma(m.medios, f.dominio, s, x);
      for (const e of ets) if (!viejo("e:" + e)) suma(m.etiquetas, e, s, x);
      for (const c of claves) m.palabras.set(c, (m.palabras.get(c) || 0) + s);
    }
    if (f.tema && f.creado) suma(franjas, franjaDe(f.creado) + "|" + f.tema, p * w, w);
    if (fuerte) fuertes++; if (p >= 1.5) buenas++;
  }
  return { ...largo, corto, franjas, n: notas.size, fuertes, buenas, mediana };
}

const tasa = (v, k = 8) => (v ? v.s / (v.n + k) : 0);
function cuanto(m, x, k) {
  let p = 0; for (const c of x.k || []) p += m.palabras.get(c) || 0;
  let e = 0, n = 0; for (const c of etiquetasDe(x.e)) { const v = m.etiquetas.get(c); if (v) { e += tasa(v, k); n++; } }
  return { tema: tasa(m.temas.get(x.tm), k) * 10, medio: tasa(m.medios.get(x.d), k) * 10, fino: n ? (e / n) * 12 : 0, palabras: p * 0.8 };
}

// Cuántos puntos suma o resta lo aprendido a una noticia (x.tm tema, x.d medio, x.e etiquetas finas, x.k palabras de peso).
// `sinGustos`: quien no ha dicho qué le gusta arranca con lo de todos; ahí lo que enseña con el uso pesa más, y más rápido.
export function aprendido(m, x, { sinGustos = false, ahora = 0 } = {}) {
  if (!m || !m.n) return 0;
  const confianza = 1 + Math.min(0.5, (m.fuertes || 0) / 300) + (sinGustos ? Math.min(0.7, (m.fuertes || 0) / 40) : 0);
  const l = cuanto(m, x, 8);
  let t = tope(l.tema, -8, 6) + tope(l.medio, -8, 5) + tope(l.fino, -7, 7) + tope(l.palabras, -9, 7);
  // Lo de estos dos días: si anda clavado en algo, se nota en lo que sigue (con tope, para que no se vuelva lo único)
  if (m.corto && m.corto.temas.size) { const c = cuanto(m.corto, x, 5); t += tope(0.35 * (c.tema + c.fino) + 0.25 * c.palabras, -5, 5); }
  // La hora: solo cuando ya hay costumbre de verdad en esa parte del día
  if (ahora && m.franjas?.size) { const v = m.franjas.get(franjaDe(ahora) + "|" + x.tm), g = m.temas.get(x.tm); if (v && v.n >= 5 && g) t += tope((tasa(v, 12) - tasa(g, 12)) * 8, -2.5, 2.5); }
  return tope(t * confianza, sinGustos ? -30 : -26, sinGustos ? 28 : 22);
}

// RLR · lo que leyeron los demás: una noticia que la gente termina vale más que una que cierra a la mitad.
// Con pocos lectores casi no pesa; el peso crece con cada lectura (n lectores, c puntaje medio de lectura)
export const deLaGente = (n, c) => (n >= 2 ? tope((c / 100 - 0.45) * 14 * (n / (n + 4)), -3, 6) : 0);

// RLR · lo muy bueno de un tema que casi no ha leído (y que no ha rechazado): sirve para que nadie se quede encerrado en lo mismo
export const porDescubrir = (m, x) => x.cal >= 8 && x.lugar === 0 && x.foto && x.tono !== "mala" && !x.yaVista && !x.mundo && x.gusto >= 35 && x.tm && x.tm !== "otros" && (m.temas.get(x.tm)?.n || 0) < 6 && x.suyo > -5 && x.suyo < 5;

// RLR · acomodar lo que sigue con lo que acaba de enseñar: cada punto mueve la noticia lugar y medio. Lo que ya se vio no se toca,
// y no se amontona: ni tres del mismo tema ni dos del mismo medio pegadas. `lista`: [{id, tm, d, e, k}], lo que falta por ver en su orden de ahora
export function reacomodar(lista, modelo, { sinGustos = false, paso = 1.5, antes = [] } = {}) {
  if (!modelo || !modelo.n || lista.length < 3) return lista;
  const con = lista.map((x, i) => { const a = aprendido(modelo, x, { sinGustos }); return { ...x, x, a, s: i - paso * a }; }).sort((a, b) => a.s - b.s);
  const orden = [], cola = con, atras = antes.slice(-3);
  while (cola.length) {
    const u = atras.concat(orden).slice(-3), mira = Math.min(14, cola.length);
    let k = -1;
    // Tras cuatro seguidas de lo que acaba de leer, entra una distinta
    if (orden.length >= 4 && orden.slice(-4).every((y) => y.a >= 3)) k = cola.findIndex((c) => c.a < 3 && !u.some((y) => y.d === c.d || parecidas(y.k, c.k)));
    for (let i = 0; i < mira && k < 0; i++) { const c = cola[i]; if (!u.slice(-2).some((y) => y.d === c.d) && u.filter((y) => y.tm === c.tm).length < 2 && !u.some((y) => parecidas(y.k, c.k))) k = i; }
    if (k < 0) for (let i = 0; i < mira && k < 0; i++) if (!u.slice(-1).some((y) => y.d === cola[i].d)) k = i;
    orden.push(cola.splice(Math.max(0, k), 1)[0]);
  }
  return orden.map((y) => y.x);
}

// RLR · la misma noticia contada por varios medios: la mejor contada sube, las demás bajan
export function agrupar(filas) {
  const porPalabra = new Map(), grupos = [];
  for (const x of filas) {
    const votos = new Map();
    for (const p of x.k) for (const g of porPalabra.get(p) || []) votos.set(g, (votos.get(g) || 0) + 1);
    let mio = null;
    for (const [g, n] of votos) if (n >= 2 && Math.abs(g.cabeza.pub - x.pub) < 3 * 864e5 && parecidas(x.k, g.cabeza.k)) { mio = g; break; }
    if (!mio) { mio = { cabeza: x, medios: new Set(), n: 0, visto: 0 }; grupos.push(mio); for (const p of x.k) { if (!porPalabra.has(p)) porPalabra.set(p, []); porPalabra.get(p).push(mio); } }
    x.grupo = mio; x.lugar = mio.n++; mio.medios.add(x.d); if (x.visto || x.clic) mio.visto = 1;
  }
  return grupos;
}
