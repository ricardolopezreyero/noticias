# Cruces: cómo se une todo y cómo se mantiene solo

En vivo: https://noticias.capitaltorreon.com/cruces · en JSON: https://noticias.capitaltorreon.com/api/v1/cruces

Todo lo que hay en el sitio (noticias, historias, medios, reporteros, temas, papers, universidades, autores, unicornios, sectores, países, años, inversionistas y rondas) está unido por **puentes**. Este archivo dice dónde vive cada cosa y qué hacer para agregar algo nuevo.

## Dónde está cada parte

| Archivo | Qué hace |
|---|---|
| `src/cruces_mapa.js` | **El mapa.** Las entidades (`ENTIDADES`) y los puentes (`PUENTES`), cada uno descrito en los dos sentidos. Es el único lugar donde se declara un puente |
| `src/cruces_motor.js` | **El motor.** Busca lo que nace, compara lo nuevo, apunta páginas nuevas y revisa todo cada noche |
| `src/cruces_sitio.js` | **Lo que se ve.** `/cruces`, `/paises`, la API y los bloques que cada página pide |
| `src/cruces.js` | Las equivalencias escritas a mano (`X`): qué tema de noticias corresponde a qué tema de papers y a qué sector |
| `src/unicornios_notas.js` | Las noticias de cada unicornio (cada nota se lee para no confundir nombres iguales) |
| `src/fondos.js` | Las noticias, rondas y cuentas de cada inversionista |
| `herramientas/probar-cruces.mjs` | **La prueba.** Corre antes de cada publicación y la detiene si algo quedó suelto |

## Los cuatro tipos de puente

- **directo**: hay una tabla que guarda la liga (`unicornio_noticias`, `fondo_noticias`, `lugar_noticias`, `paper_noticias`…).
- **calculado**: sale de un dato de la propia ficha (el país de un unicornio, el medio de una noticia).
- **escrito**: una equivalencia hecha a mano (el tema «Chips» de noticias y el sector «Chips y hardware»).
- **diagonal**: se llega pasando por otra entidad (un reportero y las empresas de las que más escribe, por medio de sus noticias).

## Qué pasa solo

| Cuándo | Qué |
|---|---|
| Cada minuto | Lo que acaba de nacer (inversionista, universidad, paper) se busca en todo el almacén de noticias. Se repasa cuando le toca: un paper a los 2, 9 y 30 días; lo demás, cada mes |
| Cada 5 minutos | Las noticias nuevas se comparan con inversionistas, universidades y unicornios |
| Cada hora (minuto 13) | Se apuntan las páginas que ya merecen existir (`cruces_paginas`) |
| Cada media hora | Las páginas nuevas se avisan a los buscadores (IndexNow) y entran a los mapas del sitio |
| Cada noche (9:43 UTC) | La revisión: quita las ligas que ya no llevan a nada, rehace las cuentas y apunta lo atorado en `cruces_estado`, llave `revision` |

Si en una revisión salen demasiadas ligas rotas de golpe (más de 3 % y más de 300), **no se borra nada**: queda apuntado, porque eso es señal de otra falla.

Para saber cómo salió la última revisión, `/api/v1/cruces` dice `revisado` (cuándo) y `en_orden` (si no quedó nada atorado); el detalle está en `cruces_estado`, llave `revision`.

Un inversionista nuevo no necesita nada a mano: cuando una ronda o la ficha de un unicornio lo nombra, se le abre su página, se le buscan sus noticias, se investiga su perfil y se avisa a los buscadores.

## Para que aguante

Cada página pública guarda una copia por cinco minutos (`casa.fetch`, en `src/index.js`), así que muchos cruces en una página no pesan aunque un buscador recorra miles seguidas. Si a una página le falló alguna consulta, no se guarda: sale la última copia completa. Al publicar una versión nueva, las copias se rehacen solas.

## Agregar un puente

1. Agrégalo a `PUENTES` en `src/cruces_mapa.js`: `k` (su nombre), `de`, `a`, `tipo`, `que` (qué significa de ida), `vuelve` (qué significa de regreso), `ida` y `vuelta` (las consultas; `?1` es el id, y devuelven `id` y `n`).
2. Si guarda sus ligas, haz la tabla en una migración y di su `tabla` y sus `cabos` (qué columna apunta a qué tabla). Con eso la revisión de cada noche ya lo cuida.
3. Corre `npm run cruces`.

Aparece solo en `/cruces`, en el dibujo y en la API. Para enseñarlo dentro de una página, pide el bloque en `src/cruces_sitio.js`.

## Agregar una entidad

1. Agrégala a `ENTIDADES`: cómo se llama, qué es, cuántas hay (`n`), cómo se le pone nombre y liga (`nombres`) y cuáles de sus páginas merecen estar en los buscadores (`paginas`).
2. Ponle por lo menos un puente.
3. Si al nacer hay que buscarla en las noticias, agrégala a `TURNOS` en `src/cruces_motor.js`.
4. Corre `npm run cruces`.

## Agregar un sector o un tema de papers

Ponle su equivalencia en `X`, en `src/cruces.js`. Si se olvida un sector, la prueba detiene la publicación; si se olvida un tema de papers, lo avisa.
