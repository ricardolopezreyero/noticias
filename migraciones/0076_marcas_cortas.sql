-- RLR · el botón «Ir a <marca>» de las noticias que solo tienen título y resumen (las cortas y el archivo desde 2004). src/marcas.js
CREATE TABLE IF NOT EXISTS marcas_cortas (art TEXT PRIMARY KEY, ligas TEXT NOT NULL) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS marcas_notas_criba ON marcas_notas (t) WHERE estado >= 5;
