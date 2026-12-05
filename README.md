<!-- RLR · Ricardo López Reyero -->
# Noticias

**Ver en vivo: [noticias.capitaltorreon.com](https://noticias.capitaltorreon.com)**

Un lector de noticias personal: le dices qué te gusta y arma un feed de tarjetas, con foto y una descripción corta, sin publicidad. Cada tarjeta se abre para leer **lo importante** de la nota en medio minuto, con la liga al medio original.

## Qué hace

- **Mis gustos.** Lo escribes como se lo dirías a un amigo («buenas noticias de tecnología, Bitcoin y ping pong; nada de política»). De ahí salen los temas y las búsquedas.
- **Recargar.** Sale a buscar durante cinco minutos: revisa medios y búsquedas en rondas, traduce los titulares al español, separa buenas y malas noticias, descarta ofertas y publirreportajes, y califica cada nota contra tus gustos. Las tarjetas van llegando mientras busca.
- **Tres secciones.** *Para ti* (el feed con puntaje), *Personas* (todo lo que se publica de quienes sigues) y *Guardadas*. Buenas, todas o malas y los temas filtran *Para ti*; todo se queda como lo dejaste.
- **Personas.** Escribes el nombre completo de alguien y te llega todo lo que se publique de esa persona, con aviso al instante en cuanto sale.
- **Avisos.** Dos al día, a las horas que elijas (8:00 y 19:00 de entrada), con las tres noticias más importantes para ti en ese momento. Tocar el aviso abre la app con esas tres arriba.
- **App.** Se instala desde el navegador en iPhone, Android o computadora y se abre a pantalla completa, como cualquier app; sin tienda de apps. En iPhone los avisos llegan a la app instalada.
- **Aprende.** El corazón pide más de eso; «menos así» lo quita y pide menos. Lo que ya viste baja para que arriba siempre haya algo nuevo.
- **Con o sin cuenta.** Funciona sin entrar. Con el [login de CapitalTorreon](https://login.capitaltorreon.com) tus gustos y lo guardado te siguen a cualquier equipo.

## El puntaje

Cada noticia recibe un puntaje de 0 a 100 **para cada persona**, y solo entra a su feed lo que pasa de 70.

| Qué suma o resta | Cuánto |
|---|---|
| **Gusto**: qué tanto es de lo que pidió. Dos vueltas: la primera califica rápido todo lo que llega; la segunda toma a las candidatas, las compara entre sí y baja las repetidas, las vagas, las especulativas y las que no son de su tono | hasta 75 pts |
| **Calidad** de la nota (sustancia e importancia; ofertas y publirreportajes quedan fuera) | hasta 25 pts |
| **Lo aprendido**: abrir una nota (+2), guardarla (+3), «menos así» (−4) y dejarla pasar (−0.15) mueven su tema, su medio y sus palabras | de −18 a +14 pts |
| **Cobertura**: varios medios cuentan lo mismo; sube la mejor contada y las repetidas bajan 8 pts cada una | hasta +6 pts |
| Sin foto | −6 pts |

El orden es puntaje por frescura (una nota pierde la mitad de su empuje en unas 18 horas), con lo ya visto hasta abajo, sin tres seguidas del mismo medio y sin que un solo interés acapare. El puntaje se ve en la esquina de cada tarjeta. Todo vive en `src/puntaje.js`.

Tocar una tarjeta abre la nota en su medio, sin pasos intermedios; «Lo importante» sigue en el pie de la tarjeta para quien quiera el resumen.

## Avisos y personas

| Qué | Cómo |
|---|---|
| **Resumen** | El reloj de la casa corre cada cinco minutos. A cada quien le toca a sus dos horas, en su zona horaria; media hora antes, si tiene gustos propios, sale una búsqueda corta para que llegue fresco. Van las tres de mayor puntaje de las últimas 30 horas que no ha visto ni se le han avisado, de asuntos distintos si se puede. |
| **Personas** | Cada nombre se vigila una sola vez para toda la casa, con el nombre completo entre comillas en dos buscadores de noticias. Lo que ya existía al seguirla se guarda sin avisar; lo nuevo se avisa al instante, una vez por historia aunque la cuenten varios medios, y solo si el nombre (o sus dos apellidos) viene en el titular o la entrada. |
| **Entrega** | Avisos web estándar (RFC 8291 y 8292), cifrados para cada equipo; la mitad privada de la llave vive en la bóveda de la cuenta. Solo se entrega a los servicios de aviso de los navegadores. |
| **Topes** | 25 personas con cuenta (5 sin cuenta), hasta 8 equipos por persona, 10 avisos de prueba al día. |

## Cómo está hecho

Un solo Worker de Cloudflare, sin dependencias en producción.

| Pieza | Dónde |
|---|---|
| La página (tarjetas, lector, ajustes) y la app (`sw.js`, `manifest.webmanifest`) | `publico/` |
| La puerta: feed, gustos, votos, fotos | `src/index.js` |
| El buscador de cada persona (un Durable Object con alarmas: una ronda tras otra durante cinco minutos) | `src/buscador.js` |
| El catálogo de medios y las búsquedas por frase | `src/fuentes.js` |
| Lector de RSS y Atom | `src/rss.js` |
| El editor (titular, descripción, tema, tono, afinidad en dos vueltas, lo importante) | `src/ia.js` |
| El puntaje, lo aprendido y las notas repetidas | `src/puntaje.js` |
| El resumen de dos horas | `src/avisos.js` |
| Personas que se siguen | `src/personas.js` |
| Envío de avisos (cifrado y firma) | `src/empuje.js` |
| Foto y texto de cada nota | `src/articulo.js` |
| La base (D1): `articulos`, `afinidad`, `personas`, `cuotas`, `dispositivos`, `avisos`, `seguidas`, `vigiladas`, `menciones`, `avisadas`, `siembras` | `migraciones/` |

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
