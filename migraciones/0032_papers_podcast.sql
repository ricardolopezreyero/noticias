-- RLR · Papers: a lo mucho UN podcast por paper (del directorio de Apple Podcasts), solo si trata literalmente del tema
ALTER TABLE papers ADD COLUMN podcast TEXT;                           -- JSON {titulo, show, fecha, min, url, audio, idioma, porque}
ALTER TABLE papers ADD COLUMN podcast_ok INTEGER NOT NULL DEFAULT 0;  -- 0 falta, 1 buscado
