-- RLR · Ricardo López Reyero · Empresas: una página por cada empresa, marca u organización de la que hablan las noticias.
-- marcas_arts: qué noticias hablan de cada una (h = el sitio al que lleva el botón de esa noticia, para no juntar dos que se llaman igual).
-- En marcas_sitios: cuántas noticias tiene, de cuándo a cuándo, y su ficha (qué es, en una frase que no cambia con la noticia del día).
CREATE TABLE IF NOT EXISTS marcas_arts (clave TEXT NOT NULL, art TEXT NOT NULL, t INTEGER NOT NULL, h TEXT NOT NULL, PRIMARY KEY (clave, art)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS marcas_arts_t ON marcas_arts (clave, t);
CREATE INDEX IF NOT EXISTS marcas_arts_art ON marcas_arts (art);
ALTER TABLE marcas_sitios ADD COLUMN notas INTEGER NOT NULL DEFAULT 0;
ALTER TABLE marcas_sitios ADD COLUMN primera INTEGER;
ALTER TABLE marcas_sitios ADD COLUMN ultima INTEGER;
ALTER TABLE marcas_sitios ADD COLUMN ficha TEXT;
CREATE INDEX IF NOT EXISTS marcas_sitios_notas ON marcas_sitios (notas);
