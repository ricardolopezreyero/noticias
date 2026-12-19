-- RLR · El buscador predictivo: papers con su propio índice de texto y la bitácora de búsquedas (para aprender qué se busca
-- a cada hora y qué se abre). Las búsquedas solo se sugieren a otros cuando las hicieron 3 personas distintas o más.
CREATE VIRTUAL TABLE IF NOT EXISTS papers_fts USING fts5(titulo, titulo_orig, autores, revista, claves, content='papers', content_rowid='rowid', tokenize='unicode61 remove_diacritics 2');
CREATE TRIGGER IF NOT EXISTS papers_fts_alta AFTER INSERT ON papers BEGIN
  INSERT INTO papers_fts (rowid, titulo, titulo_orig, autores, revista, claves) VALUES (new.rowid, new.titulo, new.titulo_orig, new.autores, new.revista, new.claves);
END;
CREATE TRIGGER IF NOT EXISTS papers_fts_baja AFTER DELETE ON papers BEGIN
  INSERT INTO papers_fts (papers_fts, rowid, titulo, titulo_orig, autores, revista, claves) VALUES ('delete', old.rowid, old.titulo, old.titulo_orig, old.autores, old.revista, old.claves);
END;
CREATE TRIGGER IF NOT EXISTS papers_fts_cambio AFTER UPDATE OF titulo, titulo_orig, autores, revista, claves ON papers BEGIN
  INSERT INTO papers_fts (papers_fts, rowid, titulo, titulo_orig, autores, revista, claves) VALUES ('delete', old.rowid, old.titulo, old.titulo_orig, old.autores, old.revista, old.claves);
  INSERT INTO papers_fts (rowid, titulo, titulo_orig, autores, revista, claves) VALUES (new.rowid, new.titulo, new.titulo_orig, new.autores, new.revista, new.claves);
END;
INSERT INTO papers_fts (papers_fts) VALUES ('rebuild');

CREATE TABLE IF NOT EXISTS busquedas (
  t INTEGER NOT NULL,
  quien TEXT NOT NULL,
  q TEXT NOT NULL,          -- normalizada: sin acentos, minúsculas
  ambito TEXT NOT NULL,     -- noticias | papers
  hora INTEGER NOT NULL,    -- hora de México (0 a 23)
  n INTEGER NOT NULL DEFAULT 0,
  clic TEXT,                -- lo que abrió
  tema TEXT                 -- su tema (para aprender qué se lee a cada hora)
);
CREATE INDEX IF NOT EXISTS busquedas_q ON busquedas (q, t);
CREATE INDEX IF NOT EXISTS busquedas_t ON busquedas (t);
