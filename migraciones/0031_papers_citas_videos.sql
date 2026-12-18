-- RLR · Papers tejidos: lo que cita cada paper (de Crossref). De los 100 del día se escriben aquí los que más ayudan a
-- entenderlo (canal 'cita'); el resto liga a nuestra página si ya la tenemos, o al original. Y hasta 3 videos muy relevantes.
CREATE TABLE IF NOT EXISTS papers_citas (
  paper TEXT NOT NULL,          -- el que cita (papers.id)
  doi TEXT NOT NULL,            -- el citado
  n INTEGER NOT NULL,           -- su lugar en la bibliografía
  titulo TEXT, autores TEXT, anio TEXT, revista TEXT,
  elegida INTEGER NOT NULL DEFAULT 0,   -- 1: se escribió aquí
  PRIMARY KEY (paper, doi)
);
CREATE INDEX IF NOT EXISTS papers_citas_doi ON papers_citas (doi);
ALTER TABLE papers ADD COLUMN tejido INTEGER NOT NULL DEFAULT 0;     -- 0 falta, 1 listo, -1 sin bibliografía
ALTER TABLE papers ADD COLUMN videos TEXT;                           -- JSON [{id, titulo, canal, idioma, porque}]
ALTER TABLE papers ADD COLUMN videos_ok INTEGER NOT NULL DEFAULT 0;  -- 0 falta, 1 buscado
CREATE INDEX IF NOT EXISTS papers_doi ON papers (doi);
CREATE TABLE IF NOT EXISTS papers_cuota (dia TEXT PRIMARY KEY, busquedas INTEGER NOT NULL DEFAULT 0);
