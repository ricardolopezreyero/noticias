-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Lo que cada persona enseña (corazón, clic, tachita), el feed que se le quedó en pantalla y lo que cuesta cada recarga

-- Cada señal se guarda con su titular: aunque la noticia se borre, lo aprendido se queda
-- tipo: 1 = corazón (favorita), 2 = la abrió, -1 = la quitó con la tachita
CREATE TABLE senales (
  quien TEXT NOT NULL,
  art TEXT NOT NULL,
  tipo INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  tema TEXT NOT NULL DEFAULT '',
  dominio TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL,
  PRIMARY KEY (quien, art, tipo)
) WITHOUT ROWID;
CREATE INDEX senales_quien ON senales (quien, creado);

-- Lo que ya había en la casa se pasa a señales
INSERT OR IGNORE INTO senales (quien, art, tipo, titulo, tema, dominio, creado)
  SELECT u.quien, u.art, CASE WHEN u.voto = 1 THEN 1 ELSE -1 END, a.titulo, COALESCE(a.tema, ''), COALESCE(a.dominio, ''), u.creado
  FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.voto <> 0 AND a.titulo IS NOT NULL AND u.quien <> 'portada';
INSERT OR IGNORE INTO senales (quien, art, tipo, titulo, tema, dominio, creado)
  SELECT u.quien, u.art, 2, a.titulo, COALESCE(a.tema, ''), COALESCE(a.dominio, ''), u.creado
  FROM afinidad u JOIN articulos a ON a.id = u.art WHERE u.clic = 1 AND a.titulo IS NOT NULL AND u.quien <> 'portada';

-- Lo que el sistema va entendiendo de cada quien: frases para buscar «más como esto» y una línea que lo resume
CREATE TABLE aprendizaje (
  quien TEXT PRIMARY KEY,
  datos TEXT NOT NULL,
  senales INTEGER NOT NULL DEFAULT 0,
  cambiado INTEGER NOT NULL
);

-- El orden del feed se congela al armarlo: la persona sigue bajando sobre la misma lista
CREATE TABLE cortes (
  quien TEXT NOT NULL,
  clave TEXT NOT NULL,
  ids TEXT NOT NULL,
  creado INTEGER NOT NULL,
  PRIMARY KEY (quien, clave)
) WITHOUT ROWID;
CREATE INDEX cortes_creado ON cortes (creado);

-- Cuánto costó cada recarga
CREATE TABLE recargas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quien TEXT NOT NULL,
  inicio INTEGER NOT NULL,
  segundos INTEGER NOT NULL,
  llamadas INTEGER NOT NULL DEFAULT 0,
  entrada INTEGER NOT NULL DEFAULT 0,
  cache INTEGER NOT NULL DEFAULT 0,
  salida INTEGER NOT NULL DEFAULT 0,
  suplente INTEGER NOT NULL DEFAULT 0,
  fuentes INTEGER NOT NULL DEFAULT 0,
  revisadas INTEGER NOT NULL DEFAULT 0,
  para_ti INTEGER NOT NULL DEFAULT 0,
  usd REAL NOT NULL DEFAULT 0
);
CREATE INDEX recargas_quien ON recargas (quien, inicio);
