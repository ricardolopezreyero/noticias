-- RLR · Los cruces entre secciones: qué noticias hablan de cada unicornio (revisadas una por una: un nombre igual no basta)
CREATE TABLE IF NOT EXISTS unicornio_noticias (uni TEXT NOT NULL, art TEXT NOT NULL, t INTEGER, PRIMARY KEY (uni, art)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS un_t ON unicornio_noticias (uni, t DESC);
CREATE INDEX IF NOT EXISTS un_art ON unicornio_noticias (art);
ALTER TABLE unicornios ADD COLUMN notas_rev INTEGER;   -- cuándo se buscó en todo el almacén; negativo: alguien la está buscando
INSERT OR IGNORE INTO fondos_marca (k, v) SELECT 'unicornios', MAX(rowid) FROM articulos WHERE creado < (unixepoch() - 1800) * 1000;
