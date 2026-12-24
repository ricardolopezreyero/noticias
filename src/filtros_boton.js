// RLR · Ricardo López Reyero · El botón «Filtrar» que va sobre una lista. Lo que se puede filtrar en cada una vive en src/filtros.js,
// y la ventana, en /filtros.js. Sale solo si la lista tiene más de cuatro cosas: con menos, se ve de un vistazo.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const MINIMO = 4;
// de: cuál lista (LISTAS en src/filtros.js) · id: de quién es · n: cuántas cosas tiene
// p: letra que llevan sus filtros en la liga cuando la página tiene otra lista · ya: lo que la página misma ya filtró por la liga
// chips: los que la página ya filtra al tocar sus botones de siempre
export const boton = (de, id, n, { p = "", ya = "", chips = "" } = {}) => n <= MINIMO ? "" : `<div class="f-barra" data-filtro="${esc(de)}" data-id="${esc(id)}"${p ? ` data-p="${p}."` : ""}${ya ? ` data-ya="${ya}"` : ""}${chips ? ` data-chips="${chips}"` : ""}><button type="button" class="f-boton" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>Filtrar</button><span class="f-puestos" role="status"></span></div>`;
// El botón y su lista. Al filtrar, lo de adentro se esconde y en su lugar sale lo que pidió la persona
export const caja = (de, id, n, dentro, o) => n <= MINIMO ? dentro : `${boton(de, id, n, o)}<div class="f-caja">${dentro}</div>`;
