-- RLR · La fábrica (19-dic-2026): órdenes de papers y noticias que se surten de una vez y se hacen en paralelo
CREATE TABLE IF NOT EXISTS fabrica_ordenes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  papers INTEGER NOT NULL DEFAULT 0,
  notas INTEGER NOT NULL DEFAULT 0,
  quien TEXT,
  creada INTEGER NOT NULL,
  empezada INTEGER,
  surtida INTEGER,
  en_fila INTEGER NOT NULL DEFAULT 0,
  hechas INTEGER NOT NULL DEFAULT 0,
  terminada INTEGER,
  nota TEXT
);
