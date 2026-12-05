// RLR · Ricardo López Reyero · revisa el catálogo de medios: cuántas noticias trae cada uno, con foto y con fecha.
// Uso: npm run fuentes
import { MEDIOS, busqueda, bajar } from "../src/fuentes.js";
import { leerFeed } from "../src/rss.js";

const lista = [...MEDIOS, busqueda("inteligencia artificial avance", "es"), busqueda("breakthrough battery technology", "en")];
const ahora = Date.now();
let mal = 0;
const filas = await Promise.all(lista.map(async (m) => {
  const xml = await bajar(m.u, 12000);
  const f = leerFeed(xml, m);
  const conFoto = f.filter((x) => x.imagen).length, conFecha = f.filter((x) => x.publicado).length;
  const recientes = f.filter((x) => x.publicado && ahora - x.publicado < 4 * 864e5).length;
  return { medio: m.n || "búsqueda: " + m.frase, tema: m.t, noticias: f.length, foto: conFoto, fecha: conFecha, "4 días": recientes, ejemplo: (f[0]?.titulo || "").slice(0, 48) };
}));
for (const f of filas) if (!f.noticias) mal++;
console.table(filas);
console.log(mal ? `${mal} sin noticias` : "Todas contestaron");
