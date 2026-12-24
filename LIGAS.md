# La imagen de cada liga

Toda liga del sitio sale con su propia imagen al compartirla: JPG de 1200×630, de menos de 300 KB.

| Liga | Su imagen |
|---|---|
| Una noticia | Su foto, recortada donde está lo importante. Si es vertical o chica, va completa junto al titular. Si no tiene, su titular dibujado |
| Un paper, un unicornio | Su imagen |
| Un reportero | Su foto, su nombre y sus números |
| Medios y Quién invierte | Sus logotipos |
| Todo lo demás | Su título, de qué trata y tres fotos de lo que trae ese día |

- `src/compartida.js` las hace la primera vez que alguien las pide y las guarda. Las de páginas se rehacen cada día.
- Una página nueva no necesita nada: con usar `pagina({ canonica })` ya sale con la suya, porque se arma leyendo la propia página.
- Si algo falla, sale la guardada; si no hay, la general. Ninguna liga se queda sin imagen.
- `npm run ligas` entra como WhatsApp a una muestra de todo el sitio y avisa si alguna falta, pesa de más, mide mal o se repite.
