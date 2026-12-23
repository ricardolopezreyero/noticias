-- RLR · los asuntos: cada noticia queda etiquetada con la historia a la que pertenece («Muévete por Torreón»),
-- aunque la cuenten varios medios, con otras palabras y en días distintos.
CREATE TABLE IF NOT EXISTS asuntos (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  primera INTEGER NOT NULL,
  ultima INTEGER NOT NULL,
  notas INTEGER NOT NULL DEFAULT 1,
  medios INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS asunto_notas (
  art TEXT PRIMARY KEY,
  asunto INTEGER NOT NULL,
  nuevo INTEGER NOT NULL DEFAULT 0,   -- 1 = trae un giro o un hecho importante que la historia no tenía
  t INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS asunto_notas_a ON asunto_notas (asunto);
