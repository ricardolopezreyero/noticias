// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// El catálogo de medios (cada uno con su tema e idioma) y las búsquedas por frase.
// Se revisa con `npm run fuentes`: el medio que deja de contestar se quita de aquí.

export const TEMAS = {
  tecnologia: "Tecnología", ia: "Inteligencia artificial", ciencia: "Ciencia", espacio: "Espacio",
  negocios: "Negocios", bitcoin: "Bitcoin", mexico: "México", mundo: "Mundo", salud: "Salud",
  energia: "Energía", educacion: "Educación", deportes: "Deportes", cultura: "Cultura",
  autos: "Autos", juegos: "Videojuegos", otros: "Otros",
};

// n = nombre · u = dirección · t = tema · i = idioma
export const MEDIOS = [
  // Tecnología en español
  { n: "Xataka", u: "https://www.xataka.com/feedburner.xml", t: "tecnologia", i: "es" },
  { n: "Xataka México", u: "https://www.xataka.com.mx/feedburner.xml", t: "tecnologia", i: "es" },
  { n: "Genbeta", u: "https://www.genbeta.com/feedburner.xml", t: "tecnologia", i: "es" },
  { n: "Hipertextual", u: "https://hipertextual.com/feed", t: "tecnologia", i: "es" },
  { n: "WIRED en español", u: "https://es.wired.com/feed/rss", t: "tecnologia", i: "es" },
  { n: "El País · Tecnología", u: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/tecnologia/portada", t: "tecnologia", i: "es" },
  { n: "Microsiervos", u: "https://www.microsiervos.com/index.xml", t: "tecnologia", i: "es" },
  { n: "FayerWayer", u: "https://www.fayerwayer.com/arc/outboundfeeds/rss/?outputType=xml", t: "tecnologia", i: "es" },
  { n: "Applesfera", u: "https://www.applesfera.com/feedburner.xml", t: "tecnologia", i: "es" },
  { n: "Infobae · Tecno", u: "https://www.infobae.com/arc/outboundfeeds/rss/category/tecno/?outputType=xml", t: "tecnologia", i: "es" },
  // Tecnología en inglés
  { n: "The Verge", u: "https://www.theverge.com/rss/index.xml", t: "tecnologia", i: "en" },
  { n: "Ars Technica", u: "https://feeds.arstechnica.com/arstechnica/index", t: "tecnologia", i: "en" },
  { n: "TechCrunch", u: "https://techcrunch.com/feed/", t: "tecnologia", i: "en" },
  { n: "MIT Technology Review", u: "https://www.technologyreview.com/feed/", t: "tecnologia", i: "en" },
  { n: "WIRED", u: "https://www.wired.com/feed/rss", t: "tecnologia", i: "en" },
  { n: "Hacker News", u: "https://hnrss.org/frontpage?points=250", t: "tecnologia", i: "en" },
  { n: "Engadget", u: "https://www.engadget.com/rss.xml", t: "tecnologia", i: "en" },
  { n: "IEEE Spectrum", u: "https://spectrum.ieee.org/feeds/feed.rss", t: "tecnologia", i: "en" },
  { n: "New Atlas", u: "https://newatlas.com/index.rss", t: "tecnologia", i: "en" },
  { n: "Rest of World", u: "https://restofworld.org/feed/latest/", t: "tecnologia", i: "en" },
  // Inteligencia artificial
  { n: "Google · IA", u: "https://blog.google/technology/ai/rss/", t: "ia", i: "en" },
  { n: "OpenAI", u: "https://openai.com/news/rss.xml", t: "ia", i: "en" },
  { n: "VentureBeat · IA", u: "https://venturebeat.com/category/ai/feed/", t: "ia", i: "en" },
  { n: "The Decoder", u: "https://the-decoder.com/feed/", t: "ia", i: "en" },
  { n: "MarkTechPost", u: "https://www.marktechpost.com/feed/", t: "ia", i: "en" },
  { n: "Xataka · IA", u: "https://www.xataka.com/tag/inteligencia-artificial/rss2.xml", t: "ia", i: "es" },
  // Ciencia y espacio
  { n: "ScienceDaily", u: "https://www.sciencedaily.com/rss/top/science.xml", t: "ciencia", i: "en" },
  { n: "ScienceDaily · Tecnología", u: "https://www.sciencedaily.com/rss/top/technology.xml", t: "ciencia", i: "en" },
  { n: "Phys.org", u: "https://phys.org/rss-feed/", t: "ciencia", i: "en" },
  { n: "Quanta Magazine", u: "https://www.quantamagazine.org/feed/", t: "ciencia", i: "en" },
  { n: "Nature", u: "https://www.nature.com/nature.rss", t: "ciencia", i: "en" },
  { n: "El País · Ciencia", u: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/ciencia/portada", t: "ciencia", i: "es" },
  { n: "NASA", u: "https://www.nasa.gov/feed/", t: "espacio", i: "en" },
  { n: "Space.com", u: "https://www.space.com/feeds/all", t: "espacio", i: "en" },
  { n: "Universe Today", u: "https://www.universetoday.com/feed/", t: "espacio", i: "en" },
  { n: "ScienceAlert", u: "https://www.sciencealert.com/feed", t: "ciencia", i: "en" },
  { n: "Live Science", u: "https://www.livescience.com/feeds/all", t: "ciencia", i: "en" },
  { n: "National Geographic España", u: "https://www.nationalgeographic.com.es/feeds/rss.xml", t: "ciencia", i: "es" },
  { n: "Muy Interesante", u: "https://www.muyinteresante.com/feed", t: "ciencia", i: "es" },
  { n: "Singularity Hub", u: "https://singularityhub.com/feed/", t: "tecnologia", i: "en" },
  { n: "Big Think", u: "https://bigthink.com/feed/", t: "ciencia", i: "en" },
  // Buenas noticias
  { n: "Good News Network", u: "https://www.goodnewsnetwork.org/feed/", t: "otros", i: "en" },
  { n: "Reasons to be Cheerful", u: "https://reasonstobecheerful.world/feed/", t: "otros", i: "en" },
  { n: "The Optimist Daily", u: "https://www.optimistdaily.com/feed/", t: "otros", i: "en" },
  { n: "Good Good Good", u: "https://www.goodgoodgood.co/articles/rss.xml", t: "otros", i: "en" },
  // Negocios y economía
  { n: "Expansión", u: "https://expansion.mx/rss", t: "negocios", i: "es" },
  { n: "El Economista", u: "https://www.eleconomista.com.mx/rss/ultimas-noticias", t: "negocios", i: "es" },
  { n: "El País · Economía", u: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/economia/portada", t: "negocios", i: "es" },
  { n: "Entrepreneur", u: "https://www.entrepreneur.com/latest.rss", t: "negocios", i: "en" },
  { n: "Inc.", u: "https://www.inc.com/rss/", t: "negocios", i: "en" },
  { n: "El Financiero", u: "https://www.elfinanciero.com.mx/arc/outboundfeeds/rss/?outputType=xml", t: "negocios", i: "es" },
  // Bitcoin
  { n: "Bitcoin Magazine", u: "https://bitcoinmagazine.com/feed", t: "bitcoin", i: "en" },
  { n: "Cointelegraph", u: "https://cointelegraph.com/rss", t: "bitcoin", i: "en" },
  { n: "CriptoNoticias", u: "https://www.criptonoticias.com/feed/", t: "bitcoin", i: "es" },
  // México y el mundo
  { n: "El País · México", u: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/mexico/portada", t: "mexico", i: "es" },
  { n: "El Siglo de Torreón", u: "https://www.elsiglodetorreon.com.mx/index.xml", t: "mexico", i: "es" },
  { n: "El Universal", u: "https://www.eluniversal.com.mx/arc/outboundfeeds/rss/?outputType=xml", t: "mexico", i: "es" },
  { n: "BBC Mundo", u: "https://feeds.bbci.co.uk/mundo/rss.xml", t: "mundo", i: "es" },
  { n: "BBC News", u: "https://feeds.bbci.co.uk/news/world/rss.xml", t: "mundo", i: "en" },
  { n: "DW Español", u: "https://rss.dw.com/rdf/rss-sp-all", t: "mundo", i: "es" },
  // Salud, energía, educación
  { n: "ScienceDaily · Salud", u: "https://www.sciencedaily.com/rss/top/health.xml", t: "salud", i: "en" },
  { n: "Medical Xpress", u: "https://medicalxpress.com/rss-feed/", t: "salud", i: "en" },
  { n: "Electrek", u: "https://electrek.co/feed/", t: "energia", i: "en" },
  { n: "CleanTechnica", u: "https://cleantechnica.com/feed/", t: "energia", i: "en" },
  { n: "El País · Educación", u: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/educacion/portada", t: "educacion", i: "es" },
  { n: "Magisterio", u: "https://www.magisnet.com/feed/", t: "educacion", i: "es" },
  // Deportes, cultura, autos, videojuegos
  { n: "El País · Deportes", u: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/portada", t: "deportes", i: "es" },
  { n: "Espinof", u: "https://www.espinof.com/feedburner.xml", t: "cultura", i: "es" },
  { n: "El País · Cultura", u: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/cultura/portada", t: "cultura", i: "es" },
  { n: "Motorpasión", u: "https://www.motorpasion.com/feedburner.xml", t: "autos", i: "es" },
  { n: "Motorpasión México", u: "https://www.motorpasion.com.mx/feedburner.xml", t: "autos", i: "es" },
  { n: "3DJuegos", u: "https://www.3djuegos.com/feedburner.xml", t: "juegos", i: "es" },
  { n: "Vida Extra", u: "https://www.vidaextra.com/feedburner.xml", t: "juegos", i: "es" },
];

// RLR · las portadas de los grandes medios del mundo: lo más importante del día entra primero en cada búsqueda,
// sea cual sea el gusto de la persona (luego el puntaje decide qué tan arriba sale)
export const LO_DEL_MUNDO = [
  { n: "El País", u: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada", t: "mundo", i: "es", mundo: true },
  { n: "BBC News", u: "https://feeds.bbci.co.uk/news/rss.xml", t: "mundo", i: "en", mundo: true },
  { n: "The New York Times", u: "https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml", t: "mundo", i: "en", mundo: true },
  { n: "France 24", u: "https://www.france24.com/es/rss", t: "mundo", i: "es", mundo: true },
  { n: "Al Jazeera", u: "https://www.aljazeera.com/xml/rss/all.xml", t: "mundo", i: "en", mundo: true },
  { n: "NPR", u: "https://feeds.npr.org/1001/rss.xml", t: "mundo", i: "en", mundo: true },
  { n: "Infobae", u: "https://www.infobae.com/arc/outboundfeeds/rss/?outputType=xml", t: "mundo", i: "es", mundo: true },
  { n: "The New York Times · Mundo", u: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml", t: "mundo", i: "en", mundo: true },
  { n: "France 24 English", u: "https://www.france24.com/en/rss", t: "mundo", i: "en", mundo: true },
  { n: "CBS News · World", u: "https://www.cbsnews.com/latest/rss/world", t: "mundo", i: "en", mundo: true },
  { n: "ABC News · International", u: "https://abcnews.go.com/abcnews/internationalheadlines", t: "mundo", i: "en", mundo: true },
  { n: "Le Monde in English", u: "https://www.lemonde.fr/en/international/rss_full.xml", t: "mundo", i: "en", mundo: true },
];

// RLR · lo de Estados Unidos: el vecino que más pesa en lo que pasa aquí (y una búsqueda en español para la comunidad latina)
export const DE_ESTADOS_UNIDOS = [
  { n: "The New York Times · EE. UU.", u: "https://rss.nytimes.com/services/xml/rss/nyt/US.xml", t: "mundo", i: "en" },
  { n: "NPR · Nacional", u: "https://feeds.npr.org/1003/rss.xml", t: "mundo", i: "en" },
  { n: "CBS News · EE. UU.", u: "https://www.cbsnews.com/latest/rss/us", t: "mundo", i: "en" },
  { n: "ABC News · EE. UU.", u: "https://abcnews.go.com/abcnews/usheadlines", t: "mundo", i: "en" },
];

// Una búsqueda por frase, en español de México o en inglés (o en el país que se pida)
export function busqueda(frase, idioma = "es", pais = "") {
  const q = encodeURIComponent(frase);
  const zona = `setlang=${idioma === "en" ? "en" : "es"}&cc=${/^[A-Z]{2}$/.test(pais) ? pais : idioma === "en" ? "US" : "MX"}`;
  return { n: "", u: `https://www.bing.com/news/search?q=${q}&format=rss&${zona}&qft=interval%3d%228%22`, t: "", i: idioma, buscador: true, frase };
}

const AGENTE = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

export async function bajar(u, ms = 9000, tope = 2_000_000) {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ms);
  try {
    const r = await fetch(u, { signal: corte.signal, redirect: "follow", headers: { "user-agent": AGENTE, accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5", "accept-language": "es-MX,es;q=0.9,en;q=0.7" } });
    if (!r.ok) return "";
    let texto = await r.text();
    // El buscador a veces contesta una página vacía en vez de sus resultados: se le pide otra vez, más sencillo
    if (/(^|\.)bing\.com$/.test(new URL(u).hostname) && /format=rss/.test(u) && !/<rss\b/i.test(texto.slice(0, 600))) {
      const otra = await fetch(u, { signal: corte.signal, headers: { "user-agent": AGENTE } }).catch(() => null);
      if (otra?.ok) { const t = await otra.text(); if (/<rss\b/i.test(t.slice(0, 600))) texto = t; }
    }
    return texto.length > tope ? texto.slice(0, tope) : texto;
  } catch { return ""; } finally { clearTimeout(reloj); }
}
