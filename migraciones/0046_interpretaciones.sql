-- RLR · La misma idea de un paper, interpretada por varias IA (se ven en carrusel con el nombre de cada una)
ALTER TABLE papers ADD COLUMN interpretaciones TEXT;
ALTER TABLE fabrica_ordenes ADD COLUMN interpreta INTEGER NOT NULL DEFAULT 0;
