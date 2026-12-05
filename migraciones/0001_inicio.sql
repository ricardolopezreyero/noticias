-- RLR · Ricardo López Reyero · Noticias CapitalTorreon

-- Cada noticia, una sola vez, con la ficha que le hizo el editor
CREATE TABLE articulos (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  titulo_orig TEXT NOT NULL,
  desc_orig TEXT,
  imagen TEXT,
  fuente TEXT,
  dominio TEXT,
  idioma TEXT,
  tema_medio TEXT,
  publicado INTEGER NOT NULL,
  creado INTEGER NOT NULL,
  clave TEXT,
  titulo TEXT,
  resumen TEXT,
  tema TEXT,
  tono TEXT,
  calidad INTEGER,
  importante TEXT,
  foto_intento INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX articulos_publicado ON articulos (publicado DESC);
CREATE INDEX articulos_clave ON articulos (clave);

-- Qué tanto le queda cada noticia a cada persona, si ya la vio y qué dijo de ella
CREATE TABLE afinidad (
  quien TEXT NOT NULL,
  art TEXT NOT NULL,
  puntaje INTEGER NOT NULL,
  creado INTEGER NOT NULL,
  visto INTEGER NOT NULL DEFAULT 0,
  voto INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (quien, art)
) WITHOUT ROWID;
CREATE INDEX afinidad_art ON afinidad (art);

-- Lo que cada persona dijo que le gusta
CREATE TABLE personas (
  quien TEXT PRIMARY KEY,
  gustos TEXT,
  perfil TEXT,
  creado INTEGER NOT NULL,
  cambiado INTEGER NOT NULL
);

-- Cuántas veces buscó cada quien en el día
CREATE TABLE cuotas (
  quien TEXT NOT NULL,
  dia TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (quien, dia)
) WITHOUT ROWID;
