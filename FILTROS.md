# El botón «Filtrar»

Está en cada lista de más de cuatro fichas de los micrositios. En las portadas no va.

| Archivo | Qué hace |
|---|---|
| `src/filtros_boton.js` | El botón. Una página lo pone con `caja("clave", id, cuántas, html, { p: "prefijo" })` |
| `src/filtros.js` | Las preguntas de cada clase de ficha (`CLASES`), de dónde sale cada lista (`LISTAS`) y la respuesta en `/filtro` |
| `publico/filtros.js` · `.css` | La ventana, los conteos en vivo, lo elegido junto al botón y la liga |
| `herramientas/probar-filtros.mjs` | Prueba todas las listas con todas sus respuestas antes de cada publicación |

## Qué se pregunta en cada parte

| Ficha | Preguntas |
|---|---|
| Noticia | De cuándo · Humor · Tema · Medio · Quién la escribió · País del medio |
| Paper | Cuándo se publicó · Área · Tema · Universidad o centro · Que sea (México, top 100, completo, monetizable) · Revista |
| Unicornio | Tema · País · Cuándo llegó · Cuánto valía · Su edad cuando llegó · Qué fue de ella · Quién invirtió |
| Ronda | De cuándo · Su papel · Etapa · Tema · País |
| Archivo de papers | Cuándo se publicó · Explicado en español · Universidad o centro · Revista |

En todas: una palabra y el orden. Lo que en esa página sobra no se pregunta (en la página de un medio no sale «Medio»: `sin`).

## Reglas

- Dentro de una pregunta las respuestas suman; entre preguntas se cruzan. «Que sea» siempre se cruza.
- Cada respuesta dice cuántas quedan con lo demás ya puesto. Una pregunta con una sola respuesta posible no sale.
- Lo elegido va en la liga, así que se puede compartir. La segunda lista de una página usa prefijo (`u.sector`).
- Lista nueva: su renglón en `LISTAS`, `caja()` en su página y su ejemplo en la prueba; si falta algo, la prueba detiene la publicación.
