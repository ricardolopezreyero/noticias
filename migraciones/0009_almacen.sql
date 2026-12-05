-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- El almacén compartido: de qué fuente llegó cada noticia y cuándo se revisó cada fuente por última vez,
-- para que una recarga no vuelva a traer lo que otra persona ya trajo hace unos minutos.
ALTER TABLE articulos ADD COLUMN origen TEXT;
CREATE INDEX IF NOT EXISTS articulos_origen ON articulos (origen, publicado);
CREATE TABLE IF NOT EXISTS fuentes_vistas (u TEXT PRIMARY KEY, t INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0);
-- Lo que se ahorró en cada recarga: notas que ya estaban en el almacén y las que no hizo falta mandar al editor
ALTER TABLE recargas ADD COLUMN ya INTEGER NOT NULL DEFAULT 0;
ALTER TABLE recargas ADD COLUMN ahorro INTEGER NOT NULL DEFAULT 0;
ALTER TABLE recargas ADD COLUMN saltadas INTEGER NOT NULL DEFAULT 0;
