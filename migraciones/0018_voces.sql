-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Las noticias narradas: el audio y los tiempos por palabra viven en R2 (voz/<id>.mp3 y voz/<id>.json);
-- aquí queda el registro (cuántos caracteres costó, cuánto dura, cuántas veces se oyó) y el candado para no hacerla dos veces.
CREATE TABLE IF NOT EXISTS voces (
  art TEXT PRIMARY KEY,
  estado INTEGER NOT NULL DEFAULT 0,      -- 0 = haciéndose · 1 = lista
  caracteres INTEGER NOT NULL DEFAULT 0,
  dur REAL,
  modelo TEXT,
  oidas INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS voces_creado ON voces (creado);
