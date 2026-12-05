-- RLR · cada recarga es su propio lote: se puede volver a cualquiera de las últimas y seguir donde se quedó.
-- Mientras corre, ids es NULL (lote en curso); al terminar se congela con sus noticias.
CREATE TABLE IF NOT EXISTS lotes (
  quien TEXT NOT NULL,
  n INTEGER NOT NULL,
  inicio INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  ids TEXT,
  total INTEGER NOT NULL DEFAULT 0,
  nuevas INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL,
  PRIMARY KEY (quien, n)
) WITHOUT ROWID;
CREATE UNIQUE INDEX IF NOT EXISTS lotes_inicio ON lotes (quien, inicio);
