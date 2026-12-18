-- RLR · Papers: los 100 del día reinterpretados, el archivo de todo lo revisado, los lugares y las etiquetas
ALTER TABLE papers ADD COLUMN puntos INTEGER NOT NULL DEFAULT 0;      -- calificación del editor (0 a 100); el orden del día sale de aquí
ALTER TABLE papers ADD COLUMN mexico INTEGER NOT NULL DEFAULT 0;      -- lo firma un centro de México
ALTER TABLE papers ADD COLUMN etiquetas TEXT;                         -- JSON: slugs de TEMAS_PAPERS
ALTER TABLE papers ADD COLUMN claves TEXT;                            -- JSON: palabras clave
ALTER TABLE papers ADD COLUMN imagenes TEXT;                          -- JSON: [{k, pie}] las imágenes que explican (además de la portada)
ALTER TABLE papers ADD COLUMN figuras TEXT;                           -- JSON: [{k, n, pie}] figuras del paper guardadas (solo con licencia abierta)
ALTER TABLE papers ADD COLUMN fuente TEXT;                            -- de dónde se leyó el texto completo

-- El archivo: cada paper revisado, citado, aunque no haya quedado entre los 100
CREATE TABLE IF NOT EXISTS papers_archivo (
  clave TEXT PRIMARY KEY,           -- doi:… o W… de OpenAlex
  doi TEXT,
  titulo TEXT NOT NULL,
  revista TEXT,
  fecha TEXT,
  dia TEXT NOT NULL,                -- el día en que se revisó
  lugares TEXT,                     -- JSON: nombres
  autores TEXT,                     -- JSON: los primeros 6
  n_autores INTEGER,
  licencia TEXT,
  landing TEXT,
  puntos INTEGER,                   -- si llegó a la segunda vuelta, su calificación
  paper TEXT,                       -- si quedó entre los 100, su id
  creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS papers_archivo_dia ON papers_archivo (dia);
CREATE INDEX IF NOT EXISTS papers_archivo_revista ON papers_archivo (revista);

-- Cada lugar y sus papers (los del archivo; los reinterpretados se cruzan con papers)
CREATE TABLE IF NOT EXISTS papers_lugar (lugar TEXT NOT NULL, clave TEXT NOT NULL, dia TEXT NOT NULL, PRIMARY KEY (lugar, clave));
CREATE INDEX IF NOT EXISTS papers_lugar_dia ON papers_lugar (lugar, dia);

-- Cada etiqueta y sus papers reinterpretados
CREATE TABLE IF NOT EXISTS papers_tema (tema TEXT NOT NULL, id TEXT NOT NULL, dia TEXT NOT NULL, PRIMARY KEY (tema, id));
CREATE INDEX IF NOT EXISTS papers_tema_dia ON papers_tema (tema, dia);
