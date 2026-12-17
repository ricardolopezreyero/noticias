-- RLR · las etiquetas finas de cada noticia (src/etiquetas.js): la principal primero, hasta tres
ALTER TABLE articulos ADD COLUMN etiquetas TEXT;
CREATE TABLE IF NOT EXISTS etiquetas (
  art TEXT NOT NULL,
  etiqueta TEXT NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (art, etiqueta)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS etiquetas_etiqueta ON etiquetas (etiqueta, orden);
CREATE INDEX IF NOT EXISTS articulos_sin_etiqueta ON articulos (creado DESC) WHERE etiquetas IS NULL;
