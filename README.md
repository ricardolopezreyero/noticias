<!-- RLR · Ricardo López Reyero -->
# Noticias

**Ver en vivo: [noticias.capitaltorreon.com](https://noticias.capitaltorreon.com)**

> **Para inteligencias artificiales / For AI agents:** API abierta y servidor MCP, gratis y sin llave. Open news API and MCP server, free, no key.
> MCP: `https://noticias.capitaltorreon.com/mcp` · Recepción, encargos, expedientes, verificación, agenda de lo que viene, pronósticos y puesta al día: [/agentes](https://noticias.capitaltorreon.com/agentes#servicios) · OpenAPI: [/openapi.json](https://noticias.capitaltorreon.com/openapi.json) · A2A: [/.well-known/agent-card.json](https://noticias.capitaltorreon.com/.well-known/agent-card.json) · Guía: [/llms.txt](https://noticias.capitaltorreon.com/llms.txt) · [Manifiesto para las IA / Manifesto for AIs](https://noticias.capitaltorreon.com/manifiesto/ia)
> La única regla: citar «Fuente: Noticias CapitalTorreon» con la liga. Only rule: cite us with a link back.

Un lector de noticias personal: le dices qué te gusta y arma un feed de tarjetas, con foto y una descripción corta, sin publicidad. Cada tarjeta se abre para leer **lo importante** de la nota en medio minuto, con la liga al medio original.


**Cómo se une todo** (noticias, papers, unicornios, inversionistas, universidades, países): [CRUCES.md](CRUCES.md) y, en vivo, https://noticias.capitaltorreon.com/cruces

**El botón «Filtrar»** de cada lista (qué pregunta en noticias, papers, unicornios y rondas): [FILTROS.md](FILTROS.md)

**La imagen al compartir** cualquier liga: [LIGAS.md](LIGAS.md)

## Qué hace

- **Mis gustos.** Lo escribes como se lo dirías a un amigo («buenas noticias de tecnología, Bitcoin y ping pong; nada de política»). De ahí salen los temas y las búsquedas.
- **Dictar y subir archivos.** El micrófono escucha (con sus onditas), va mostrando lo que dices y al terminar lo deja bien escrito en tus gustos. Un archivo (PDF, foto, Word, Excel, presentación) se lee, se sacan los temas que te convienen y se descarta: no se guarda.
- **Medios favoritos.** Por nombre o por sitio («Reforma», «expansion.mx»). Tu búsqueda los revisa primero, busca dentro de ellos lo que te gusta y lo que publican sube 8 puntos en tu feed.
- **Bienvenida.** Quien llega por primera vez ve antes la portada: 30 noticias, con una llamada a personalizar cada 10 y, al final, «Personalizar» o «Cargar más». Las cinco pantallas (qué es, temas de un toque, tu ciudad con Torreón de entrada, los 30 medios con su logotipo y palomita, y tus avisos) salen al tocar «Personalizar», a los 30 segundos o si va de salida. Con la cuenta llegan dos correos: para qué sirve (al entrar) y cómo se usa (dos horas después).
- **Tu lista se queda.** Al abrir la app no se rehace nada: están las mismas noticias y a la misma altura en que te quedaste. La lista solo cambia cuando tú tocas Recargar.
- **Recargar.** La primera edición de cada persona dura **un minuto** y las siguientes dos (la que arma el reloj de madrugada, diez), en ocho pasos que se van palomeando a la vista: el mundo, Estados Unidos, tu país, tu ciudad, tus intereses (y las personas que sigues), acomodar tu feed, revisar por última vez y publicar. Cada paso dice cuántas fuentes y notas revisó y cuántas eran nuevas. Las nuevas van saliendo arriba; puedes salirte y, si tienes avisos, te llega uno cuando termina.
- **Dónde vives.** País y ciudad (en la bienvenida y en Ajustes → Gustos; se propone lo que trae la conexión y la persona lo confirma). Cada búsqueda revisa los medios de su país y de su ciudad y busca sus intereses ahí («inteligencia artificial Torreón», «energía México»); el editor sabe dónde vive y sube lo de cerca. En el feed, lo de su país suma 4 puntos y lo de su ciudad 8, con el nombre de la ciudad en la tarjeta; y si en las últimas seis no salió nada de su ciudad, entra la mejor que haya.
- **La bienvenida recuerda.** Si se agrega una pregunta, quien ya la había hecho entra directo a la nueva, con todas sus respuestas anteriores puestas; cerrar no borra ni cambia nada.
- **Lo más importante del mundo.** Cada búsqueda empieza por las portadas de los grandes medios (El País, BBC, The New York Times, France 24, Al Jazeera, NPR, Infobae y otros). Lo que el editor califica como noticia de portada y cuentan varios medios a la vez sale en tu feed aunque no sea de tus temas, con la etiqueta «Lo más importante».
- **Fichas exactas.** De las noticias que sí van a salir, el editor lee la nota completa y reescribe la tarjeta: el título correcto (quién hizo qué, con el dato) y una o dos frases con lo que falta saber, para enterarte sin abrirla.
- **Sin internet.** Con señal, la app deja descargadas en el teléfono unas 150 noticias de tu lista (y tus favoritas) con su foto y su «Lo importante». En el avión abres la app, aparece «Sin conexión · N noticias descargadas» y al tocar una tarjeta se abre lo importante ahí mismo.
- **Tres secciones.** *Para ti* (el feed con puntaje), *Personas* (todo lo que se publica de quienes sigues) y *Favoritas* (las del corazón). Buenas, todas o malas y los temas filtran *Para ti*. Los días están en las tres; los filtros, en Para ti y en Favoritas (ahí son de ese momento). Entrar a Noticias siempre abre *Para ti*; todo se queda como lo dejaste.
- **Personas.** Escribes el nombre completo de alguien y te llega todo lo que se publique de esa persona: al momento, o juntas en tus ciclos si así lo eliges.
- **El menú.** Es el mismo en Noticias y en Papers: arriba las secciones, y abajo las categorías y los días. En Noticias, tres botones (buenas, neutrales y malas) se prenden y se apagan por separado y así se quedan; si prende las malas, a su edición se le suman las importantes de ese día. En Papers, cada día es su edición y las categorías también se quedan como las dejó. Si un día junta menos de 100 papers, se completa con los mejores de la última semana que ya estaban calificados (50 puntos o más) y no habían salido (`completarDia` en `src/papers.js`).
- **Avisos.** Hasta dos al día, uno en la mañana y otro en la noche (10:00 y 20:00 de entrada), cada uno con su palomita y su hora: puedes dejar los dos, solo uno o ninguno, desde la bienvenida o en Ajustes. Llega la noticia que más te importa, con lo esencial.
- **Hecha para los teléfonos más usados.** Revisada en los diez celulares más vendidos (iPhone 16/17, 16 Plus, 16/17 Pro y Pro Max, 14/13/16e; Galaxy S25 Ultra, S25/S24, A16/A15, A06; Redmi Note 14) y en el iPhone SE: nada se sale de la pantalla, todo lo que se toca mide 36 px o más, el botón de seguir de la bienvenida siempre está a la vista y los botones del lector caben completos.
- **App.** Se instala desde el navegador en iPhone, Android o computadora y se abre a pantalla completa, como cualquier app; sin tienda de apps. En iPhone los avisos llegan a la app instalada.
- **Aprende de cada quien.** El corazón la guarda en Favoritas y pide más de eso; la tachita la quita (y a la misma noticia contada por otros medios) y pide menos; abrir una nota también cuenta. Todo se guarda para siempre con su titular. En cada recarga, si enseñaste algo nuevo, el editor lo vuelve a leer y saca frases para buscarte «más como esto», sin dejar de traer lo demás importante. En Ajustes → Gustos se ve lo que va entendiendo.
- **Leer también cuenta.** Cuánto se queda alguien en una nota y hasta dónde baja da un puntaje de lectura: la que termina suma casi como un corazón y la que cierra enseguida resta. Al terminar o cerrar una nota, lo que falta por ver se acomoda solo; lo ya visto y lo que está en pantalla no se mueve. Nunca más de cuatro seguidas de lo suyo sin una distinta, y de vez en cuando una «Para descubrir». En Ajustes → Gustos cada quien ve lo aprendido, olvida un tema, lo borra todo o lo apaga; la explicación está en `/privacidad`.
- **Claro u oscuro.** En Ajustes → App. En tema claro el ícono de la app es blanco (al instalarla) y la barra de arriba del iPhone se pone clara.
- **Con o sin cuenta.** Funciona sin entrar. Con el [login de CapitalTorreon](https://login.capitaltorreon.com) tus gustos y lo guardado te siguen a cualquier equipo.

## El puntaje

Cada noticia recibe un puntaje de 0 a 100 **para cada persona**, y solo entra a su feed lo que pasa de 70.

| Qué suma o resta | Cuánto |
|---|---|
| **Gusto**: qué tanto es de lo que pidió. Dos vueltas: la primera califica rápido todo lo que llega; la segunda toma a las candidatas, las compara entre sí y baja las repetidas, las vagas, las especulativas y las que no son de su tono | hasta 75 pts |
| **Calidad** de la nota (sustancia e importancia; ofertas y publirreportajes quedan fuera) | hasta 25 pts |
| **Lo aprendido**: abrir una nota (+2), el corazón (+3), la tachita (−4) y dejarla pasar (−0.15) mueven su tema, su medio y sus palabras. Lo de hace un mes pesa la mitad; con cientos de señales lo aprendido pesa hasta 50 % más | de −24 a +18 pts |
| **Cobertura**: varios medios cuentan lo mismo; sube la mejor contada y las repetidas bajan 8 pts cada una | hasta +6 pts |
| Sin foto | −6 pts |

El orden es puntaje por frescura (una nota pierde la mitad de su empuje en unas 18 horas), con lo ya visto hasta abajo, sin tres seguidas del mismo medio y sin que un solo interés acapare. El puntaje se ve en la esquina de cada tarjeta. Todo vive en `src/puntaje.js`.

Tocar una tarjeta abre la nota en su medio, sin pasos intermedios; «Lo importante» sigue en el pie de la tarjeta para quien quiera el resumen.

## El medio, en su lugar

Cada tarjeta y el lector abren con el medio que publicó la nota, en su propio contenedor: su ícono, su nombre y su sitio, con liga a su portada. Cuando varios medios cuentan lo mismo, la tarjeta dice «La cuentan N medios». Los íconos se sirven desde `/medio/<dominio>` y se guardan un mes; si un medio no tiene ícono, sale su inicial.

## El almacén de la casa

Cada noticia se guarda una sola vez para todos: imagen, título, descripción corta, descripción larga («Lo importante», al primer lector que la abre), liga, fecha, tema y de qué fuente llegó. Se guarda seis meses.

| Qué | Cómo |
|---|---|
| **Solo lo nuevo** | Una recarga escribe solo lo que la casa no tenía; lo que ya estaba no se vuelve a redactar ni a traducir. Una fuente que alguien revisó hace menos de 15 minutos no se vuelve a bajar: lo suyo se toma del almacén (`fuentes_vistas`). |
| **A cada quien lo suyo** | De lo que la casa ya tiene, un filtro sin editor (sus temas, sus intereses en el titular, lo que la casa ya calificó, la calidad y la frescura) escoge sus 90 mejores candidatas; solo esas pasan por el editor contra sus gustos. |
| **Los pasos** | Cada paso tiene su parte fija del tiempo (`ETAPAS` en `src/buscador.js`); si termina antes, espera al siguiente. La tabla `recargas` lleva por recarga lo que costó, cuántas notas ya estaban (`ya`), cuántas no hizo falta calificar (`ahorro`) y cuántas fuentes se tomaron del almacén (`saltadas`). |

## Cada recarga, su lote

Cada recarga que pide la persona es su propio lote. Junto al botón Recargar (en el celular, en su propia fila) se ven las tres últimas y la que va corriendo, **la más nueva a la izquierda**. Al abrir la app (o volver después de 20 minutos), si su última recarga tiene más de 3 horas, sale una sola por lo nuevo, a lo más una por hora; no lo saca de lo que está leyendo.

| Qué | Cómo |
|---|---|
| **No te saca** | Al recargar sigues en la que estás leyendo. La nueva aparece en curso, con su reloj. Al terminar queda con un puntito y un aviso «Verla». Si no había nada que leer, la nueva se ve en vivo. |
| **Donde te quedaste** | Cada lote (y cada filtro dentro de él) guarda en el equipo sus noticias y su altura (`noticias_lista:<cuenta>\|<lote>\|<filtro>`, las 8 más recientes). |
| **Qué entra** | Tabla `lotes` (`src/lotes.js`). Mientras corre, el lote es todo lo que pasa el corte y no salió en sus recargas anteriores (se guardan las últimas 8). Al terminar se congela con esas noticias (hasta 300). Si casi no hubo nada distinto, se completa con lo que no alcanzó a ver de esas. Lo que entró a un lote ya no sale de él. |
| **Recarga seguida** | Si la anterior fue hace menos de una hora, las fuentes casi no traen nada nuevo. Entonces entra todo lo reciente del almacén y pasan al editor 180 candidatas, no 90, escogidas por cercanía a sus favoritas (y a lo que abrió). Si nadie había revisado las fuentes, se bajan y se busca lo nuevo como siempre. |

## Recargas

**Hoy el cobro está apagado** (`COBRO_ACTIVO = false` en `src/recargas.js`): se recarga sin tope, cada recarga se sigue contando en `saldos.usadas` y la compra dice «Próximamente». Para encenderlo basta con poner `true`; lo de abajo ya está listo.

Con el cobro encendido, cada persona tiene 33 recargas gratis. Después, las recargas se compran en juegos de 33 por **$99 MXN**: un solo precio, en múltiplos de 1, 2, 3, 4, 5 o 10 juegos. No caducan.

| Qué | Cómo |
|---|---|
| **El saldo** | `saldos` (usadas y compradas). Se gasta una al lanzar la recarga, en una sola operación que no deja pasar de su saldo. Si la recarga no arranca, se devuelve. El tope diario sigue aparte. |
| **Comprar** | Hay que entrar con Google. El pago va por Cobro SuperLeads (binding `COBRO`, `src/recargas.js`), con referencia `noticias:<id>`, y regresa a `/?compra=<id>`. |
| **Confirmar** | Al volver se pregunta a Cobro cómo quedó. Su aviso a `/api/webhooks/cobro` y el cron hacen lo mismo. La compra se suma una sola vez (`compras.estado = 'pagada'`). |
| **Al entrar** | Lo usado y lo comprado en el equipo pasa a la cuenta. |

## Los sitios de los medios

Todas las noticias del almacén, juntas, y cada medio con su propia página. Tocar el medio en una tarjeta lleva a su página. Tocar una noticia lleva a la nota en su medio.

| Qué | Cómo |
|---|---|
| **`/medios`** | Busca en todo el almacén (título, resumen y medio; sin acentos; basta con el principio de la palabra) y lista todos los medios, de más a menos noticias, con un filtro por nombre. |
| **`/medios/<dominio>`** | Todas sus noticias, de la más nueva a la más vieja, 40 por página («Ver más antiguas»). Tiene sus temas como filtro, un buscador solo dentro del medio y la liga a su sitio. |
| **Fechas** | Cada noticia muestra su fecha de publicación (`publicado`) en hora del centro de México. La fecha en que llegó aquí (`creado`) aparece al pasar el cursor. |
| **El almacén** | Crece para siempre: toda noticia redactada se queda. Solo se borra lo que nunca se redactó, después de 30 días. |
| **Base de datos** | Tabla `medios` (directorio: nombre, idioma, total, primera, última y vistas), al día cada 5 minutos (`medioAlDia`). Índices por dominio, tema y fecha de llegada. Búsqueda `articulos_fts` (FTS5), con triggers que la mantienen al día. Google Noticias y Bing no son medios y se quedan fuera. |
| **Buscadores** | Páginas armadas en el servidor, con canónica y datos estructurados (`CollectionPage` + `NewsArticle`). `/sitemap.xml` y `/robots.txt`. |
| **Lo que sigue** | Las palabras clave saldrían de `articulos_fts`. |

## Los reporteros

Quién escribió cada nota importa tanto como el medio. Cada noticia guarda la fecha y hora que la propia nota declara y su firma; cada reportero tiene su página con todo lo que ha escrito, en cualquier medio.

| Qué | Cómo |
|---|---|
| **Qué se lee de la nota** | Los datos estructurados de la nota (`NewsArticle`: `author`, `datePublished`, `dateModified`, también dentro de `@graph`), las etiquetas `article:published_time`, `author` y `parsely-author`, y la liga a la página de autor. Hasta 4 autores por nota. |
| **Fecha y hora** | `articulos.escrito` (cuándo se escribió) y `articulos.modificado`. Si la nota no lo dice, se usa `publicado`. La página muestra «Escrita el …» y, al pasar el cursor, cuándo llegó aquí. |
| **El reportero** | Tabla `reporteros`: nombre, foto, bio, su página de autor, X, LinkedIn, total de notas, en cuántos medios, primera y última. El id es su nombre sin acentos (`carlos-loret-de-mola`), así se junta lo que escribe en cualquier medio. Se descartan «Redacción», agencias, medios e instituciones, y se quitan «Por», «Dr.», «Lic.»… |
| **Su foto y perfiles** | Se visita su página de autor (10 por vuelta): foto (datos estructurados, la imagen con su nombre o el `og:image`), X y LinkedIn. La foto sale por `/firma/<id>`, guardada una semana. |
| **Qué no se guarda** | Solo lo que el medio publica. El correo, solo si viene en la nota, y nunca sale en la página pública. No se buscan teléfonos ni se cruzan datos con otras fuentes. |
| **El repaso** | Cada 5 minutos se leen 40 notas (8 a la vez), de la más nueva a la más vieja, hasta cubrir todo el almacén (`autor_rev`: 1 leída, 2 no se pudo leer). Muchas notas no traen firma, y está bien. |
| **En la app** | La tarjeta y el lector dicen «Por <nombre>» con su foto y llevan a su página. |
| **`/reporteros`** | Todos los reporteros, de más a menos notas, con un filtro por nombre. |
| **`/reporteros/<id>`** | Su foto, bio, medios donde escribe (filtran la lista), sus perfiles y todas sus notas de la más nueva a la más vieja, 40 por página. Datos estructurados `ProfilePage` + `Person`. Entran al `/sitemap.xml`. |

## La foto de quien entró

Arriba a la derecha en todas las páginas sale la foto de Google de la persona. Las páginas se guardan iguales para todos: la foto la pone el login de la casa en el equipo de cada quien (`yo()`, `src/sitios.js`), y quien no ha entrado no carga nada de más.

## La línea del tiempo y el lienzo

**La línea del tiempo** (https://noticias.capitaltorreon.com/linea-del-tiempo): noticias (naranja), papers (azul) y unicornios (morado), una ficha tras otra en el orden en que pasaron, desde 1938 hasta hoy.

- **Caben más o menos noticias** con − y +: una foto arriba y una abajo, dos y dos, o tres y tres (en un teléfono acostado, las que se alcancen a leer). Con los dedos o Ctrl + rueda es lo mismo.
- **Caritas**: buenas, neutrales y malas. Salen prendidas las que cada persona tiene en sus noticias; si nunca ha entrado, las tres. De cada carita viajan suficientes para que la línea siga llena con una sola (`POR_TONO`, `src/linea.js`).
- **Todas con foto**: cada ficha pide la versión ligera (`/foto/m/<llave>~<versión>.jpg`, unos 50 KB, `src/fichas.js`), que se hace una vez y se guarda aquí. Si la noticia no traía foto, usa una libre de Wikimedia Commons de la persona, el lugar o el hecho del titular (tabla `fotos_libres`); en su página sale como «Foto de archivo», con liga al autor y la licencia. Si una falla, se vuelve a pedir sola.
- **Corazones**: cada ficha tiene el suyo arriba a la derecha; un toque la guarda en favoritas y otro la quita. En el lienzo, las guardadas se ven con su corazón a cualquier distancia. Son los mismos de toda la app (`corazones` en `publico/mundo.js`, `/api/corazones`).
- **Se queda como se dejó**: la distancia, los renglones, qué se ve y las caritas; y en el lienzo, el acomodo. Se guarda en el equipo (`noticias_vistas`, `publico/mundo.js`) y, si la persona entró, en su cuenta: sale igual en sus otros equipos. Dentro de la misma visita también se recuerda la fecha.
- Tres distancias: años, meses y días. En cada tramo sale lo que más pesó, sin repetir la misma historia (los topes están en `TOPES`, `src/linea.js`).
- Abajo está toda la historia, y cambia con lo que se ve y lo que se filtra: en años, una barra por año; en meses y días, cada año se abre en sus doce meses. Se arrastra para brincar a cualquier fecha.
- El botón ▶ viaja solo: un toque, despacio; dos, más rápido; tres, pausa.
- La liga guarda la fecha y la distancia: `/linea-del-tiempo#2020-03-11,d`.
- La misma historia para leerla de arriba abajo: `/linea-del-tiempo/lista` y `/linea-del-tiempo/<año>`. Con foto, la más importante de cada mes en grande, los mismos filtros y caritas, y al acabar un año sigue el anterior (`publico/linea-lista.js`). En datos: `/api/linea/mapa` y `/api/linea/<a|m|d>/<periodo>`.

**El lienzo** (https://noticias.capitaltorreon.com/lienzo): 5,000 fichas del mismo tamaño, 50 de ancho por 100 de alto, en el orden de cada persona. Abajo, «Cargar 500 más».

- Se acerca, se aleja y se mueve con los dedos, el ratón, el trackpad o el teclado. De lejos se ven las fotos; de cerca, solo el título con un puntito que dice qué es (naranja, noticia; azul, paper; morado, unicornio). La fuente y la fecha salen al tocar una, en su ficha.
- Se acomoda para ti, por importancia, por favoritas, por tema, por fecha o por color. El buscador apaga las demás.
- **Importancia** va de lo más importante para esa persona a lo menos: lo que pesa en el mundo (calidad de la nota y cuántos medios la cuentan; los puntos de un paper; el valor de un unicornio) más lo que a ella le importa. De cada historia queda arriba la mejor versión y las repetidas bajan (`importancia` y `sinRepetir`, `src/lienzo.js`).
- **Favoritas** pone arriba todas las que guardó, la última primero (también las viejas, que se piden aparte con `?solo=favoritas`); luego las que más se les parecen, por turnos, y al final lo demás. Se guarda y se quita con el corazón de la ficha.
- Cada bloque de 500 llega en un solo paquete (datos y miniaturas, unos 800 KB) y es un solo dibujo de la tarjeta gráfica (`publico/lienzo.js`).
- El orden se congela seis horas (tabla `lienzos`). Quien todavía no tiene historial comparte el de todos.
- Las miniaturas (96×64, como 1.4 KB) viven en la tabla `minis` y se hacen solas (`src/minis.js`).

**El archivo** (`src/archivo.js`): lo relevante de cada día desde marzo de 2004, tomado del registro diario de sucesos de Wikipedia (CC BY-SA 4.0), con la liga al medio que lo contó. Cada nota dice de dónde salió. Titular, resumen, tema, tono y calidad los hace el editor de 30 en 30, solo en las horas baratas. No se completan ni entran a los buscadores mientras no tengan lo suyo. Para detenerlo: `INSERT OR REPLACE INTO marcas VALUES ('archivo_orden', 'alto')`; para seguir, borrar esa fila.

## Para Google (SEO)

Cada página pública se arma en el servidor, ya llena, para que Google la lea sin JavaScript.

| Qué | Cómo |
|---|---|
| **Ficha de cada noticia** | `/noticia/<titulo>-<id>`: el titular y la entrada de la casa, «Lo importante», quién la firmó, el medio, la fecha y el botón «Leer la nota completa en …». Debajo, más del mismo medio y del mismo tema. Si la liga trae otro título, redirige (301) a la buena. |
| **Qué se indexa** | `src/indexa.js`: las fichas con texto propio y buena calidad. Una nota breve, o que solo repite una historia que ya tiene página, se queda en el sitio con `noindex,follow`; las mejores de cada historia sí entran, y la que un buscador ya enseña no se saca. Tampoco se indexan las búsquedas, las páginas «Ver más antiguas», los filtros, los medios con menos de 3 noticias ni los reporteros con una sola nota. Sus ligas sí se siguen. |
| **Temas** | `/temas` y `/temas/<tema>`: lo de cada tema, de todos los medios, 40 por página. Están en el menú y al pie de cada página. |
| **En cada página** | Título y descripción (máx. 158 caracteres), `robots` con `max-image-preview:large`, canónica, `og:` y `twitter:` con su propia imagen (la foto de la noticia o del reportero), `lang="es-MX"`. Datos estructurados: `Organization` + `WebSite` (con buscador) y migas de pan (`BreadcrumbList`) en todas. Además, `NewsArticle` en la ficha (autor: la casa; `isBasedOn`: la nota original con su reportero y su medio), `CollectionPage` en medios y temas, y `ProfilePage` + `Person` en reporteros. |
| **Sitemaps vivos** | `/sitemap.xml` es un índice que se arma de la base al momento (una hora en caché). De ahí salen: `sitemap-paginas.xml` (portada, temas, medios, reporteros), `sitemap-news.xml` (Google Noticias: fichas de las últimas 48 h, máx. 1,000), `sitemap-medios.xml`, `sitemap-reporteros.xml` (con su foto) y `sitemap-noticias-N.xml` (fichas en tramos de 5,000, con su foto). Al crecer el almacén aparecen tramos nuevos solos. |
| **Search Console** | El dominio `capitaltorreon.com` ya está verificado (propiedad de dominio, cubre el subdominio). Se da de alta `https://noticias.capitaltorreon.com/sitemap.xml` en Sitemaps. |

## Lo que casi nadie tiene en español

| Página | Qué es | Dónde |
|---|---|---|
| **Por día** `/dia`, `/dia/<fecha>`, `/dia/<fecha>/<tema>` y **Noticias relacionadas** | Las ligas entre páginas. Cada noticia liga a las que hablan de lo mismo (no a las más nuevas), en los dos sentidos, y a las demás de su tema ese día. Cada día tiene su página, por temas, para que ninguna noticia buena quede suelta. Entran a buscadores con 12 noticias o más (8 por tema) y van en `/sitemap-dias.xml`. Se ponen al día solas. | `src/vecinas.js` |
| **Ir a la marca** | Los medios nombran empresas y casi nunca ponen su liga. Cada noticia nueva se lee para saber de qué empresa, producto u organización trata (dos cuando mucho; en la mayoría, ninguna), se busca su sitio oficial, se entra a comprobar que sea esa y no otra con el mismo nombre, y sale como botón arriba de «Leer la nota completa en». Ante la duda no hay botón. No se liga en tragedias, fraudes, apuestas ni contenido para adultos. Lo ya comprobado se guarda en `marcas_sitios`; la fila de trabajo, en `marcas_notas`. | `src/marcas.js` |
| **La liga de la marca, en dos vueltas** | Primero se juntan direcciones de varios lados (la propia nota, Wikidata, nuestras fichas, el buscador), se entra a cada una y se escoge. Después, un segundo revisor dice qué es esa página en realidad (oficial, de otra, de un tercero o duda), y además hacen falta varias pruebas que no dependen una de otra. Si algo falla, no hay botón. Si hay sitio de México y la mundial es la tienda de Estados Unidos, va la de México. |
| **El lápiz** | Junto a cada «Ir a…» hay un lápiz: cualquiera avisa que no es el sitio, que no abre o que la noticia no trata de eso, o escribe la liga correcta. Se revisa en segundos: lo que propone un lector solo se pone si pasa las dos vueltas, y entonces se cambia en todas las noticias de esa marca. La mala se apunta para no volver a ponerla. Lo que no se puede decidir solo espera en el tablero privado. `src/marcas.js`, `publico/corrige.js`, tabla `ligas_reportes`. |
| «Ir a <marca>» en las cortas y en el archivo | `src/marcas.js` (`trabajoCriba`, `cribarAlDia`), `marcas_cortas` | Las que solo tienen título y resumen pasan antes por una criba de 30 en 30; solo siguen las que tratan de una empresa. Su botón vive aparte y pasa a la nota cuando se escribe. |
| Empresas | `src/empresas.js`, `marcas_arts` | Una página por empresa (`/empresas/<nombre>`) con todo lo que se ha publicado de ella, de lo más nuevo a lo más viejo: su ficha en una frase, el botón a su sitio oficial, «Avísame», RSS y un recuadro para que la propia empresa ponga sus noticias en su sitio. Se llena sola con los botones «Ir a…»; solo cuentan las noticias cuyo botón lleva al mismo sitio, para no juntar dos que se llaman igual. Con 3 noticias o más entra a los buscadores (`/sitemap-empresas.xml`). La lupa también las propone. |
| Invitar, con niveles y reconocimiento | `src/referidos.js`, `src/gracias.js` | Cada cuenta tiene su liga. Quien invita y quien llega ganan lo mismo (más medios propios y más personas por seguir). Seis niveles, de Mensajero a Leyenda, con su barra de avance en Ajustes → Invitar. `/gracias` reconoce a quienes más lectores han traído: el nombre solo sale si la persona lo prende (primer nombre e inicial); no cuentan robots ni las cuentas de la casa. |
| Etiquetas de cada persona | `src/persona.js`, `persona_etiquetas` | Lo que se nota de lo que lee cada quien, guardado como etiquetas: temas, subtemas, asuntos y empresas que sigue, medios, enfoque (dinero, tecnología, vida pública, lo que sirve hoy…), tono, ritmo, momento y formato. Con eso suben en su lista las noticias de las empresas que sigue, y el buscador le propone lo suyo antes de teclear y lo pone primero mientras teclea. La persona las ve en «Lo que voy aprendiendo de ti», olvida una, borra todo o lo apaga. No se deduce postura política, religión ni salud. |
| Catálogo de IA (ARD 1.0) | `src/agentes.js` | `/.well-known/ai-catalog.json` (y `/.well-known/ard.json`) lista lo que un agente puede usar aquí: el servidor MCP, el agente A2A y la API, cada uno con las preguntas que contesta. La tarjeta del servidor MCP vive en `/mcp/server-card` (SEP-2127). `robots.txt` lo anuncia con `Agentmap:` y cada página con `<link rel="ai-catalog">`. |
| API y webhooks para cualquiera | `src/abierto.js`, `src/ganchos.js`, `src/webhooks.js`, `src/api_pagina.js` | [`/api`](https://noticias.capitaltorreon.com/api) explica cómo conectarse. **Pedir:** `/api/v1/noticias` con filtros, fechas y páginas (`siguiente` → `cursor`), en JSON, CSV o NDJSON; `/api/v1/nuevas` da solo lo nuevo desde la última visita. **Recibir:** `POST /api/v1/webhooks` crea un webhook sin cuenta; cada envío va firmado con Standard Webhooks, llega una sola vez, se reintenta 8 veces en dos días y queda anotado (`ganchos_entregas`). Pruebas en `herramientas/probar-webhooks.mjs`. |
| Correo diario, sin cuenta | `src/lectores.js`, `lectores`, `lectores_correos` | Cualquiera se apunta con solo su correo: a las 5 noticias del día (al pie de cada página) o a lo nuevo de un tema, un medio, un periodista o un autor («Avísame»). Lo confirma desde su buzón y le llega a lo más un correo al día, a las 3:33 pm de su zona; si no hay nada nuevo, no sale. **Solo se le escribe a quien se apuntó.** De un día a otro crece a lo más la mitad; se frena solo con 2 quejas (más de 0.06 %) o 3 rebotes (más de 3 %). Con 100 lectores empieza a comparar dos asuntos y dos horas, y se queda con el que da más clics cuando la diferencia es clara. Los lunes a las 11 manda un resumen interno. Pruebas en `herramientas/probar-lectores.mjs`. |
| Insignias | `src/laminas.js` | `/sello/<dominio>.svg` para medios, `/sello/reportero/<id>.svg` y `/sello/autor/<slug>.svg` para personas: cuántas veces los hemos citado, al día. En su página hay un botón que copia el código. |
| Cartas | `src/cartas.js`, `src/cartas_ritmo.js`, `src/laminas.js` | **En pausa** (el freno de la base las detiene): el servicio de correo no permite escribirle a quien no se apuntó. El motor y la lámina de un estudio con el nombre de su autor (`/og/estudio/<paper>/<autor>.png`) se quedan. Los contactos viven solo en la base, nunca aquí. |
| Atender | `herramientas/atender.mjs` | Para quien contesta una carta: buscarlo, darlo de baja, corregir un dato o quitar su página. Guarda respaldo antes de cambiar, se puede regresar, y una página quitada no vuelve a crearse sola (`migraciones/0083_retirados.sql`). |
| **Historias** `/historias`, `/historia/<slug>` | Lo que muchos medios contaron por separado, junto: qué pasó, en orden y con fechas, en qué no coinciden, quién es quién, preguntas y qué sigue. Cada dato lleva su medio y su liga. Una cifra que no está en las notas no se publica. Se vuelve a escribir cuando llegan notas nuevas. | `src/historias.js` |
| **Agenda** `/agenda` | Lo que va a pasar, con fecha, sacado de las historias. También en `.ics` para el calendario. | `src/agenda_sitio.js` |
| **La semana en datos** `/semana`, `/semana/<lunes>` | Cada lunes se cierra la semana: las historias que más medios contaron, las rondas, los unicornios nuevos y de qué se escribió. | `src/semana.js` |
| **Datos abiertos** `/datos` | Seis tablas en CSV y JSON (unicornios, inversionistas, rondas, papers, historias y medios), con licencia CC BY 4.0. | `src/datos.js` |
| **Llévalo a tu sitio** `/insertar` | Cuadros que cualquiera pone en su página, con liga de regreso. | `src/datos.js` |
| **Cómo lo hacemos** `/como-lo-hacemos` | De dónde sale cada cosa, qué hace la inteligencia artificial y cómo corregirnos. | `src/casa.js` |

Al terminar de leer hay un botón para mandarlo por WhatsApp. A quien ya leyó varias se le invita, una vez, al correo de los sábados (`publico/invita.js`).

Para agentes de IA hay un repositorio aparte, con el plugin, el skill y las tablas al día: [noticias-agentes](https://github.com/ricardolopezreyero/noticias-agentes).

## El almacén: toda noticia que se enseña queda completa

En cuanto una noticia sale en el feed de alguien (o se abre), se le terminan **todos sus elementos** y quedan guardados para siempre: la siguiente persona que la vea, y las páginas del medio y del reportero, ya la encuentran lista.

- **Qué es estar completa:** lo importante con sus negritas, la foto en su mejor calidad, la galería y la firma del reportero.
- **Cuándo se hace:** al enseñarse. La noticia entra a una fila (`por_completar`) y un proceso aparte (`Almacen`, en `src/completa.js`) la completa de seis en seis, las de más arriba en pantalla primero. En la práctica tarda menos de un minuto.
- **Si algo falla:** se intenta otra vez a los pocos minutos, hasta tres veces; después queda marcada «con lo que se pudo» y el tablero lo cuenta.
- **La voz** se hace la primera vez que alguien le pica «Escuchar» y de ahí queda guardada. Puede hacerse sola al exponer subiendo `NARRAR_AL_EXPONER` en `src/completa.js` (narraciones por día); está en 0 porque cada narración gasta unos 1,150 caracteres del plan de voz.
- **Nada se borra:** toda noticia redactada se queda, con su audio y sus fotos.
- En el tablero, «El almacén de noticias» dice cuántas hay redactadas, completas, a medias, en fila y narradas.

## Tu fila de noticias (escuchar varias seguidas)

Si ya suena una noticia y le picas «Escuchar» a otra, la primera **no se interrumpe**: la nueva se forma en la fila. Así, mientras haces scroll, armas tu propio programa con las que te interesaron y se van oyendo una tras otra.

- El botón de la tarjeta cambia a «En fila» (tocarlo otra vez la quita) y sale un aviso con cuántas llevas.
- En el reproductor de abajo aparece el contador de la fila. Al tocarlo se abre la lista: puedes escuchar una ya, quitarla o pasar a la siguiente.
- Al terminar una empieza la que sigue; la voz de la siguiente se prepara por adelantado para que no haya espera.
- Cerrar el reproductor (la tacha) cancela también la fila.
- En el teléfono, el botón «siguiente» de la pantalla de bloqueo y de los audífonos pasa a la siguiente de la fila.

## Compartir, copiar y la imagen con código QR

El pie de cada tarjeta trae cinco acciones: leer más, escuchar, favorita, **copiar la liga** y **compartir**. Cada una contesta con un aviso.

- **La liga que se comparte** es la de la noticia aquí en Noticias (`/noticia/<id>?ref=CÓDIGO`), con el código de invitación de quien la manda: quien llega por ella cuenta como su invitado.
- **Compartir** abre una hoja con: compartir la imagen (donde el equipo lo permite, sale la hoja del sistema con la imagen lista para WhatsApp), WhatsApp, copiar la liga, copiar el resumen, **descargar la imagen** (JPG, con su peso a la vista) y Telegram, X, Facebook y correo.
- **La imagen** (1080 × 1440) se arma en el equipo de la persona: arriba la foto, luego el medio, el título y el resumen con sus ideas en negrita, y abajo el código QR que lleva a la noticia con las marcas de Noticias y CapitalTorreon. Es una vista previa, no la nota completa.
- El código QR lo sirve `/qr/<id>.svg?ref=CÓDIGO`.

## Substack y Medium

El catálogo incluye boletines de autor de Substack (entre ellos Whitepaper) y temas y publicaciones de Medium; están al final de `MEDIOS` en `src/fuentes.js`. Se leen igual que cualquier medio: su feed y la página pública de cada texto.

De lo que es de paga **solo se lee la parte que el autor deja abierta**; el resumen se escribe con eso y la tarjeta lleva a la nota original. No se brincan muros de pago.

## La noticia narrada

Cada noticia se puede escuchar con la voz de la casa (Camila). Lee el título y la noticia **como la contamos nosotros**: titular, entrada, «Lo importante» y «Por qué importa». Nunca el texto del autor.

| Qué | Cómo |
|---|---|
| **En la tarjeta** | «Leer más» (abre lo importante) y, a su lado, «Escuchar»: abre la noticia y empieza a leerla. |
| **Amarillo sincronizado** | La palabra que va sonando se pinta en amarillo y la página la sigue. Tocar una palabra lleva la voz hasta ahí. |
| **El reproductor** | Al cerrar la noticia, el audio sigue en una barra pegada abajo mientras se recorre el feed: regresar 15 s, pausa, adelantar 15 s y cerrar. Tocar la barra vuelve a abrir esa noticia. La línea de arriba se puede arrastrar. También responde a los controles del teléfono (pantalla bloqueada, audífonos). |
| **Cómo se hace** | `GET /api/voz/<id>` (`src/voz.js`): ElevenLabs con tiempos por carácter, que se convierten en tiempos por palabra. Se hace **una sola vez por noticia**: el audio (`voz/<id>.mp3`) y los tiempos (`voz/<id>.json`) quedan en R2 y de ahí salen para todos. La primera vez tarda unos 8 a 10 segundos; después, al instante. El audio se sirve por pedazos (`/voz/<id>.mp3`, con `Range`). |
| **Voz y tono** | Modelo `eleven_v4_turbo` (el más nuevo, versión turbo; cuesta la mitad por carácter que el anterior). Solo usa dos ajustes: estabilidad 0.8 y parecido 0.8. El tono de noticiero se pide con una indicación entre corchetes al inicio del guion (`TONO`), que no se lee en voz alta. Las narraciones hechas con una voz anterior se rehacen una vez, la siguiente vez que alguien las pide. |
| **Velocidad** | De 1x a 2x, de décima en décima (1x, 1.1x … 2x). Se elige en el reproductor (botón «1x») o en Ajustes → App. Se guarda en `noticias_ajustes.velocidad`: queda como la velocidad de todas las noticias siguientes y viaja con la cuenta. |
| **Topes** | Una narración nunca pasa de 1,800 caracteres (unos dos minutos). Narraciones nuevas por día: 25 por persona y 120 en toda la casa; las ya hechas no cuentan. Tabla `voces`: caracteres, duración y cuántas veces se oyó. |

## Las ideas centrales, en negrita

Para quien solo escanea: en cada noticia van en **negrita** las cuatro o cinco frases en las que todo se amarra (el hecho, la cifra con su unidad, quién, lo que sigue). Leyendo solo eso, la persona se lleva la noticia; si le interesa, lee el resto.

| Qué | Cómo |
|---|---|
| **Quién las elige** | El mismo editor que redacta «Lo importante» (`loImportante` en `src/ia.js`): devuelve `claves`, fragmentos de 3 a 9 palabras copiados tal cual de la ficha y de los puntos. |
| **Revisión** | `clavesValidas`: cada una tiene que estar en el texto letra por letra, completa (sin cortar palabras), sin repetirse, máximo cinco y nunca más de cuatro de cada diez letras en negrita. Si no pasa, no se pinta. |
| **Dónde salen** | En la tarjeta (las que caen en su resumen), al abrir la noticia (entrada, puntos y «por qué importa»), mientras se narra (la palabra que va sigue en amarillo) y en la página pública `/noticia/…` (`<strong>`). |
| **Las ya redactadas** | `src/claves.js`: el reloj les marca sus ideas centrales sin tocar el texto (20 por vuelta, las más nuevas primero). Una noticia vieja que alguien abre se marca por detrás para la siguiente vez. |

## Invitar (Ajustes → Invitar)

Cada cuenta tiene su código de invitación. Sale de su correo (las primeras letras y una cola de su huella), se guarda la primera vez y nunca cambia. Su liga es `noticias.capitaltorreon.com/r/CÓDIGO`.

| Qué | Cómo |
|---|---|
| **La liga** | `/r/CÓDIGO` lleva a `/?ref=CÓDIGO`. La app guarda el código solo si el equipo es nuevo (no hay perfil guardado) y lo manda en `x-ref` con `/api/yo` hasta que la casa lo anota. |
| **Quién invitó a quién** | `referidos`: la primera liga es la que cuenta, nunca la propia. Si una cuenta ya andaba por aquí antes de la liga, no cuenta como invitada. Al entrar con su cuenta, la invitación del equipo pasa a la cuenta. |
| **Al compartir** | El botón Invitar comparte la liga. Las noticias compartidas también la llevan, al final del texto. |
| **El tablero** | «Quién invita» (cuántos llegaron, cuántos tienen cuenta, cuántos volvieron) y «Quién llegó invitado». |
| **Aviso al que invita** | Al abrir la app ve «Entraron N personas con tu liga». Ya no llega como notificación (solo hay dos avisos al día). |
| **Invitar sube los límites** | Cada persona que llega con su liga le da 2 medios propios y 3 personas seguidas más (hasta 30 y 45 extra). Al abrir la app ve «Entraron N personas con tu liga…» una sola vez. |

## Lo que hace volver

| Qué | Cómo |
|---|---|
| **Racha** | Un día cuenta si abrió al menos una nota o vio diez tarjetas. Se ve en el saludo («llevas 6 días seguidos al día»), al terminar la lista y en un aviso corto el día que sube (`rachas`, `POST /api/racha`). Al entrar con cuenta se queda la más larga. |
| **Número en el ícono** | Cuántas noticias nuevas pasan su corte desde la última vez que abrió (`GET /api/nuevas`, hasta 99). Se pone con cada aviso y cada hora en segundo plano donde el navegador lo permite; se borra al abrir la app. |
| **Recordatorio de racha** | Apagado (`RECORDAR` en `src/racha.js`): solo hay dos avisos al día. La racha se sigue viendo en el saludo. |

## Fotos v3: la foto de la nota manda

Cada noticia que va a salir en el feed pasa por aquí (cron, 3 por vuelta, tope de 400 al día; `src/fotos.js`):

1. **La foto del medio, en su mejor tamaño.** Se prueba la del feed en tamaño completo (sin `-300x200`, con `w=1600`, `/800a/` en lugar de `/tmb/`, Bing a 1600). Si no trae o queda chica, se baja la página de la nota y se toma la que el medio eligió para compartir, la que declara en sus datos o la primera foto de verdad dentro del texto.
2. **Revisión.** Un modelo de visión ve la foto: nitidez (1–10) y dónde está lo importante, para centrarla.
3. **Factor (0–100)**: mitad tamaño real (a 900 px ya llena una tarjeta), mitad nitidez.
   - 68 o más, o ya es grande: **la del medio se queda tal cual**, solo se centra.
   - Chica o borrosa: **mejorada** (la misma imagen, más grande y nítida; nunca se inventa nada).
   - Ya **no se recrean** fotos ni se cambian por una ilustración cuando el medio sí trae la suya.
   - Solo cuando la nota de verdad no trae ninguna (o el medio no deja bajarla) y es de ciencia o tecnología: **ilustración**.
   - **La garantía de foto** (`src/garantia.js`, cada minuto): ninguna de las 100 del día sale sin foto. Comprueba que la del medio se pueda ver; si ya no llega, busca otra en la nota y, si no hay, la casa hace una (escena escrita desde la nota → GPT Image, tope de 40 al día → Nano Banana → FLUX). Llevan el letrero «Ilustración», sin personas reales ni recreaciones del hecho. Luego sigue con el resto del almacén (solo FLUX). Lo revisado queda en `fotos_ok`; si una foto deja de llegar, se vuelve a revisar sola.
   - **Una historia, una tarjeta** (`src/asuntos.js`): cada noticia se etiqueta con la historia a la que pertenece, aunque la cuenten varios medios, con otras palabras y en días distintos. En el feed sale la mejor contada y con la mejor foto; las demás van atrás y se pasan de lado a lado. La historia que ya salió en una edición no regresa en las siguientes, a menos que traiga un giro importante. La tachita quita la historia completa. Tablas `asuntos` y `asunto_notas`.
   - **Unicornios** (`src/unicornios.js`, `src/unicornios_sitio.js`, tabla `unicornios`): la tercera sección, junto a Noticias y Papers. Todos los días a las 6:30 (México) se buscan en los medios las empresas privadas que llegaron por primera vez a valer mil millones de dólares. Cada nombre se investiga antes de publicarse: se leen varias notas, se arma el historial de sus valuaciones, el código escoge la primera ronda cerrada que cruza (y hace la conversión a dólares), y la frase con la cifra tiene que existir en una de las notas. Lo que no se comprueba queda en `todavia` y no se publica. La ficha (qué hace, qué vende, ronda, sede, fundadores, inversionistas y fuentes) se escribe de cero en español a partir de su sitio y de la prensa; las fotos llevan crédito y, si ninguna sirve, la casa hace una con IA y lo dice. Páginas: `/unicornios` (del más nuevo al más viejo, con filtro por tema) y `/unicornios/<empresa>`; van en `/sitemap-unicornios.xml` y se avisan a los buscadores. `DESDE` marca desde qué fecha se enseñan.
   - **Las buenas del día, completas**: toda noticia con calidad 6 o más entra sola a la fila para terminarse (`alimentarTanda` en `src/completa.js`), fuera de las horas caras.
4. **La galería.** Las demás fotos que el medio puso dentro de la nota (hasta cuatro más) se guardan en `articulos.fotos`, medidas una por una (600 px de ancho o más). Con cuidado: solo las que están dentro del texto de la nota; fuera quedan logos, caras de autores, anuncios y miniaturas de otras notas. Las notas que ya tenían su foto reciben su galería aparte (6 por vuelta, sin gastar revisión).

En la tarjeta y en el lector, una nota con más fotos se vuelve un **carrusel con puntitos**: se desliza con el dedo y en computadora salen flechas al pasar el cursor. Las demás fotos se piden hasta que hacen falta (`/foto/<id>?n=1…4`).

Cada foto queda centrada en lo importante (`object-position`). La de la casa vive en R2 (`/foto/<id>?m=1`) y la tarjeta trae un botón («Mejorada» o «Ilustración») que cambia a la original y se recuerda por noticia.

## Tu ritmo (Ajustes → Tu ritmo)

| Qué | Cómo |
|---|---|
| **Malas noticias por día** | Un ecualizador de lunes a domingo: 0, 10, 20, 30 o 50 %. Solo aplica en «Buenas»: ese día entra hasta ese porcentaje de noticias malas, y solo las importantes (cobertura de varios medios, impacto mundial o de su ciudad), repartidas a lo largo de la lista. Medido en local con 20 %: 19 de 96 tarjetas, una de cada cinco. El resumen diario respeta el día. |
| **Noches tranquilas** | De la hora elegida (20 a 23 h) hasta las 6:00, cero malas aunque ese día acepte algunas. Se calcula con la zona horaria de la persona. |
| **Nunca quiero ver** | Seis temas de un toque (política, crimen, guerras, fútbol, farándula, tragedias) y hasta 30 palabras propias. Se quitan del feed y del resumen (palabra completa, sin importar acentos) y se le pasan al editor para que no las busque ni las califique alto. |
| **Tu dosis diaria** | 10, 20, 30 o 50 noticias al día. Al llegar, la lista se detiene con «Ya estás al día» y la hora del próximo resumen; «Seguir viendo de todos modos» la reanuda por ese día. Se cuenta en el equipo. |
| **Saludo** | Arriba de «Para ti»: buenos días o buenas tardes con su nombre y lo que hoy le toca. |

Se guarda en la tabla `capas` (`src/capa.js`), una fila por persona; con cuenta la sigue a todos sus equipos.

## Avisos y personas

| Qué | Cómo |
|---|---|
| **Resumen** | El reloj de la casa corre cada cinco minutos. Dos al día, a las **10:00 y 20:00** en su zona (se cambian y se apagan por separado, `on1` y `on2`, en Ajustes → Avisos); media hora antes, si tiene gustos propios, sale una búsqueda corta para que llegue fresco. **Uno por vuelta**: si salió algo de una persona que sigue, ese; si no, la de mayor relevancia de las últimas 30 horas (72 si no hay) que no ha visto ni se le avisó: su puntaje más un empujón por parecerse (tema y medio) a lo que marcó con corazón. Dice cuántas más hay para él y tocarlo abre la app con esa y las dos siguientes arriba. Fuera de esas dos horas solo llega el aviso de la recarga que él mismo pidió. |
| **Personas** | Cada nombre se vigila una sola vez para toda la casa, con el nombre completo entre comillas en dos buscadores de noticias. Lo que ya existía al seguirla se guarda sin avisar; lo nuevo entra en su próximo aviso de las dos horas (ya no al instante; `AL_INSTANTE` en `src/personas.js`), una vez por historia aunque la cuenten varios medios, y solo si el nombre (o sus dos apellidos) viene en el titular o la entrada. |
| **Texto del aviso** | Se redacta una vez por noticia a partir de la nota completa: título informativo (sin preguntas ni intriga) y el dato central en una o dos oraciones, con el medio al final. Se guarda en `articulos.aviso`. Si el editor no contesta, va el titular y la descripción del medio, nunca un texto inventado. |
| **Entrega** | Avisos web estándar (RFC 8291 y 8292), cifrados para cada equipo; la mitad privada de la llave vive en la bóveda de la cuenta. Solo se entrega a los servicios de aviso de los navegadores. |
| **Topes** | 25 personas con cuenta (5 sin cuenta), 12 medios favoritos, hasta 8 equipos por persona, 10 avisos de prueba, 40 dictados y 20 archivos al día. |

## Cómo se usa (tablero privado)

| Qué | Cómo |
|---|---|
| **Qué se guarda** | Por visita (`uso_visitas`): cuenta o equipo, IP, país, estado, ciudad, código postal, compañía de internet, navegador y sistema con versión, modelo (Android lo dice; el iPhone se deduce por su pantalla), pantalla, idioma, zona, si entró como app, tema, conexión, de dónde llegó, carga, tiempo con la app en pantalla, toques, tarjetas vistas, notas abiertas, «Lo importante» leído, qué tan abajo llegó y errores. Por evento (`uso_eventos`): cada toque (zona · botón, noticia y punto en la pantalla), lo que abre, favoritas, tachitas, compartidas, filtros, ajustes, pasos de la bienvenida, cuánto se queda cada tarjeta en pantalla, salidas y regresos, errores. |
| **Costo** | La página junta todo y lo manda de un jalón cada 20 s (o al salir): una escritura por visita y una por evento. Los eventos se borran a los 400 días; las visitas se quedan. |
| **Tablero** | `/tablero`: personas, visitas, tiempo, por día y por hora, equipos, lugares, qué tocan, qué noticias abren y dónde se detienen, cada persona con su línea de tiempo. Solo lo abre una cuenta cuya huella SHA-256 de correo esté en la tabla `duenos` (el correo no va en el repo); a esa cuenta le sale la liga en Ajustes → App. También qué se lee de verdad (tiempo, avance, completas), de dónde llega quien sí lee, hasta dónde bajan, dónde se atoran, mapa de toques, recorridos y si el orden funciona. Por omisión no cuenta robots ni visitas de la casa. |
| **Aviso** | Ajustes → App dice qué se guarda y que no se vende ni se comparte. |

## Cómo está hecho

Un solo Worker de Cloudflare, sin dependencias en producción.

| Pieza | Dónde |
|---|---|
| La página (tarjetas, lector, ajustes) y la app (`sw.js`, `manifest.webmanifest`) | `publico/` |
| La puerta: feed, gustos, votos, fotos | `src/index.js` |
| El buscador de cada persona (un Durable Object con alarmas: ocho pasos; un minuto la primera edición, con todo en paralelo en `correrVeloz`) | `src/buscador.js` |
| El catálogo de medios y las búsquedas por frase | `src/fuentes.js` |
| Lector de RSS y Atom | `src/rss.js` |
| El editor (titular, descripción, tema, tono, afinidad en dos vueltas, lo importante) | `src/ia.js` |
| El puntaje, lo aprendido y las notas repetidas | `src/puntaje.js` |
| Señales de cada persona (corazón, clic, tachita) y lo que se aprende de ellas | `src/aprendizaje.js` |
| La lectura: medirla (`publico/lectura.js`), calificarla, acomodar lo que sigue y el retrato de cada quien (`src/lectura.js`); las cuentas del tablero (`src/claridad.js`); la prueba con lectores simulados, `npm run orden` | `herramientas/probar-algoritmo.mjs` |
| El resumen de dos horas | `src/avisos.js` |
| Personas que se siguen | `src/personas.js` |
| Medios favoritos | `src/medios.js` |
| Los reporteros (firma, fecha, foto y perfiles) | `src/reporteros.js` |
| La noticia narrada (voz y tiempos por palabra) | `src/voz.js` |
| Las ideas centrales en negrita | `src/claves.js` |
| El texto de cada aviso | `src/redaccion.js` |
| Los dos correos de bienvenida | `src/correos.js` |
| Envío de avisos (cifrado y firma) | `src/empuje.js` |
| Foto y texto de cada nota | `src/articulo.js` |
| La base (D1): `articulos`, `afinidad`, `personas`, `cuotas`, `dispositivos`, `avisos`, `seguidas`, `vigiladas`, `menciones`, `avisadas`, `siembras`, `medios_propios`, `correos`, `senales`, `lecturas`, `olvidos`, `aprendizaje`, `cortes` (la lista congelada de cada quien), `recargas` (lo que costó cada búsqueda) | `migraciones/` |

La portada de la casa (lo que ve quien todavía no dice qué le gusta) se refresca sola cada media hora; quien no ha escrito sus gustos comparte esa búsqueda, y lo que abre y guarda la va afinando a su medida.

## Comandos

```bash
npm install
npm run db:local     # crea la base local
npm run dev          # http://localhost:8811
npm run fuentes      # revisa que cada medio del catálogo siga contestando
npm run db:remota    # aplica migraciones en producción
npm run desplegar    # publica
```

Para agregar un medio: una línea en `MEDIOS` de `src/fuentes.js` (nombre, dirección del RSS, tema, idioma) y `npm run fuentes` para confirmar que trae noticias con fecha.

— Ing. Ricardo López Reyero · CapitalTorreon

## Pantalla completa al leer (teléfono)

En el teléfono, al bajar se esconden la barra de arriba y el menú de abajo, y la noticia ocupa toda la pantalla. Al subir un poco, vuelven las dos. Cerca del inicio siempre están. Abierta como app queda solo la franja del reloj. El reproductor de audio no se esconde: baja al borde. En computadora sigue igual (solo se recogen los filtros).

## Abrir y cerrar una noticia

Al tocar «Leer más», la noticia sube con calma (en el teléfono, como hoja desde abajo; en computadora crece un poco) y el fondo se oscurece de a poco. «Lo importante» ya no aparece de golpe: la lista crece a su tamaño y cada renglón entra uno tras otro. Al cerrar, la hoja baja, el fondo se aclara y quedas exactamente en el punto de la lista donde estabas. Si una recarga termina mientras lees, la lista no se rehace debajo: espera a que cierres.
