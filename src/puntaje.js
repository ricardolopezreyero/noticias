// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El puntaje: qué tanto vale una noticia para una persona, de 0 a 100. Solo lo que pasa el corte llega a su feed.
//
//   puntaje = gusto (lo que pidió, en dos vueltas del editor)  hasta 75
//           + calidad de la nota                                hasta 25
//           + lo aprendido de lo que abre, guarda y descarta    de -18 a +14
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

// RLR · lo que la persona enseña sin decirlo: corazón +3, abrir la nota +2, tachita −4, pasar de largo −0.15.
// Lo reciente pesa más (lo de hace un mes vale la mitad), y entre más enseña, más se le cree.
export const PESO = { 1: 3, 2: 2, "-1": -4, 0: -0.15 };
export function aprender(filas, ahora = Date.now()) {
  const temas = new Map(), medios = new Map(), palabras = new Map();
  const suma = (m, k, s, w) => { if (!k) return; const v = m.get(k) || { s: 0, n: 0 }; v.s += s; v.n += w; m.set(k, v); };
  let fuertes = 0;
  for (const f of filas || []) {
    const w = Math.pow(0.5, Math.max(0, ahora - (f.creado || ahora)) / (30 * 864e5)), s = (PESO[f.tipo] ?? 0) * w;
    suma(temas, f.tema, s, w); suma(medios, f.dominio, s, w);
    if (Math.abs(PESO[f.tipo] ?? 0) >= 2) { fuertes++; for (const p of clavesDe(f.titulo)) palabras.set(p, (palabras.get(p) || 0) + s); }
  }
  return { temas, medios, palabras, n: (filas || []).length, fuertes };
}

// Cuántos puntos suma o resta lo aprendido a una noticia (x.tm tema, x.d medio, x.k palabras de peso)
export function aprendido(m, x) {
  if (!m || !m.n) return 0;
  const tasa = (v) => (v ? v.s / (v.n + 8) : 0);
  const confianza = 1 + Math.min(0.5, (m.fuertes || 0) / 300);          // con cientos de señales, lo aprendido pesa hasta 50 % más
  let p = 0; for (const k of x.k) p += m.palabras.get(k) || 0;
  const t = tope(tasa(m.temas.get(x.tm)) * 10, -8, 6) + tope(tasa(m.medios.get(x.d)) * 10, -8, 5) + tope(p * 0.8, -9, 7);
  return tope(t * confianza, -24, 18);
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
