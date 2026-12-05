-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- El puntaje en dos vueltas y lo que la persona enseña al abrir una nota
ALTER TABLE afinidad ADD COLUMN clic INTEGER NOT NULL DEFAULT 0;   -- abrió la nota
ALTER TABLE afinidad ADD COLUMN fino INTEGER;                      -- puntaje de la segunda vuelta (0 a 100)
ALTER TABLE afinidad ADD COLUMN interes INTEGER;                   -- cuál de sus intereses toca la noticia
