-- RLR · Medios e independientes por descubrir: cada candidato se prueba (feed, notas recientes, calidad de cada una
-- con el mismo editor de la casa) y solo los que pasan entran al catálogo.
CREATE TABLE IF NOT EXISTS medios_candidatos (
  dominio TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  home TEXT,
  feed TEXT,
  pais TEXT,
  idioma TEXT,
  tema TEXT,
  tipo TEXT,                 -- independiente | medio
  porque TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente',   -- pendiente | sin_feed | sin_notas | evaluado
  notas INTEGER, recientes INTEGER, prom REAL, n6 INTEGER, n7 INTEGER,
  ejemplos TEXT,             -- JSON: [[calidad, titular], …]
  aceptado INTEGER,          -- 1 entra al catálogo, 0 no
  intentos INTEGER NOT NULL DEFAULT 0,
  tomado INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL,
  revisado INTEGER
);
