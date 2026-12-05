<!-- RLR · Ricardo López Reyero -->
# Noticias

**Ver en vivo: [noticias.capitaltorreon.com](https://noticias.capitaltorreon.com)**

Un lector de noticias personal: le dices qué te gusta y arma un feed de tarjetas, con foto y una descripción corta, sin publicidad. Cada tarjeta se abre para leer **lo importante** de la nota en medio minuto, con la liga al medio original.

## Qué hace

- **Mis gustos.** Lo escribes como se lo dirías a un amigo («buenas noticias de tecnología, Bitcoin y ping pong; nada de política»). De ahí salen los temas y las búsquedas.
- **Recargar.** Sale a buscar durante cinco minutos: revisa medios y búsquedas en rondas, traduce los titulares al español, separa buenas y malas noticias, descarta ofertas y publirreportajes, y califica cada nota contra tus gustos. Las tarjetas van llegando mientras busca.
- **Filtros.** Buenas, todas o malas; por tema; y las que guardaste con el corazón. Se quedan como los dejaste.
- **Aprende.** El corazón pide más de eso; «menos así» lo quita y pide menos. Lo que ya viste baja para que arriba siempre haya algo nuevo.
- **Con o sin cuenta.** Funciona sin entrar. Con el [login de CapitalTorreon](https://login.capitaltorreon.com) tus gustos y lo guardado te siguen a cualquier equipo.

## Cómo está hecho

Un solo Worker de Cloudflare, sin dependencias en producción.

| Pieza | Dónde |
|---|---|
| La página (tarjetas, lector, gustos) | `publico/` |
| La puerta: feed, gustos, votos, fotos | `src/index.js` |
| El buscador de cada persona (un Durable Object con alarmas: una ronda tras otra durante cinco minutos) | `src/buscador.js` |
| El catálogo de medios y las búsquedas por frase | `src/fuentes.js` |
| Lector de RSS y Atom | `src/rss.js` |
| El editor (titular, descripción, tema, tono, afinidad, lo importante) | `src/ia.js` |
| Foto y texto de cada nota | `src/articulo.js` |
| La base (D1): `articulos`, `afinidad`, `personas`, `cuotas` | `migraciones/` |

La portada de la casa (lo que ve quien todavía no dice qué le gusta) se refresca sola cada media hora.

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
