-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Dónde vive cada persona: con su país y su ciudad se le busca lo de cerca y lo de cerca pesa más

CREATE TABLE IF NOT EXISTS lugares (
  quien TEXT PRIMARY KEY,
  pais TEXT NOT NULL,        -- código de dos letras (MX, US, ES…)
  ciudad TEXT,
  region TEXT,               -- estado o provincia, cuando se sabe
  cambiado INTEGER NOT NULL
);

-- El país donde ocurre cada noticia (lo pone el editor al leerla), o vacío si es global
ALTER TABLE articulos ADD COLUMN pais TEXT;
