-- RLR · Papers: cada autor con su portal. Quién firma qué (de los papers ya explicados); el slug es el nombre sin acentos.
CREATE TABLE IF NOT EXISTS papers_autores (
  slug TEXT NOT NULL,
  paper TEXT NOT NULL,
  nombre TEXT NOT NULL,
  orden INTEGER NOT NULL,          -- su lugar en la lista de firmas (0 = primer autor)
  PRIMARY KEY (slug, paper)
);
CREATE INDEX IF NOT EXISTS papers_autores_paper ON papers_autores (paper);
ALTER TABLE papers ADD COLUMN autores_ok INTEGER NOT NULL DEFAULT 0;
