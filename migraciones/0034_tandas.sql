-- RLR · Tandas de noticias para escribirles su resumen propio (y que Google las indexe). Se llenan con una consulta
-- y el reloj las pasa al almacén poco a poco, solo cuando DeepSeek cobra la mitad.
CREATE TABLE IF NOT EXISTS tandas (
  art TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,        -- p. ej. seo-2026-12-18
  orden INTEGER NOT NULL,      -- las mejores primero
  puesta INTEGER               -- cuándo pasó a la fila del almacén
);
CREATE INDEX IF NOT EXISTS tandas_fila ON tandas (puesta, orden);
