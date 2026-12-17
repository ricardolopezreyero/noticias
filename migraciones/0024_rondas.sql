-- RLR · lo que dice cada noticia de capital (src/rondas.js): tipo (ronda, fondo, resumen, otro) y sus rondas en JSON
CREATE TABLE IF NOT EXISTS rondas_notas (
  art TEXT PRIMARY KEY,
  tipo TEXT NOT NULL,
  datos TEXT NOT NULL,
  publicada TEXT,
  creado INTEGER NOT NULL
);
