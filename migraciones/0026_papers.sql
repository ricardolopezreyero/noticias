-- RLR · Papers: los 10 papers más importantes del día de los 15 lugares que más ciencia de alta calidad producen
-- (Nature Index 2026). Cada uno explicado a fondo en español, con su imagen y, si su licencia lo permite, traducido completo.
CREATE TABLE IF NOT EXISTS papers (
  id TEXT PRIMARY KEY,               -- la liga bonita: /papers/<id>
  openalex TEXT UNIQUE NOT NULL,     -- W123… de OpenAlex
  doi TEXT,
  dia TEXT NOT NULL,                 -- la edición (fecha de México)
  orden INTEGER NOT NULL,            -- 1 a 10 dentro del día
  titulo_orig TEXT NOT NULL,
  titulo TEXT,                       -- en español
  revista TEXT,
  fecha TEXT,                        -- fecha de publicación
  area TEXT,
  autores TEXT,                      -- JSON: [nombre, …] (los primeros)
  n_autores INTEGER NOT NULL DEFAULT 0,
  lugares TEXT,                      -- JSON: los de la lista de 15 que firman
  otros INTEGER NOT NULL DEFAULT 0,  -- cuántas instituciones más firman
  resumen_orig TEXT,                 -- el resumen en inglés (para explicarlo)
  licencia TEXT,                     -- cc-by, cc0, cc-by-nc-nd… o NULL
  landing TEXT, pdf TEXT,            -- dónde está el original (y su PDF abierto, si hay)
  porque TEXT,                       -- por qué quedó entre los 10
  datos TEXT,                        -- JSON: la lectura a fondo en español
  traduccion TEXT,                   -- JSON: [{t:'h'|'p', x}] el paper completo en español (solo con licencia abierta)
  trozos INTEGER NOT NULL DEFAULT 0, -- en cuántas partes se traduce
  hecho INTEGER NOT NULL DEFAULT 0,  -- cuántas van
  imagen TEXT,                       -- 'figura' (del paper) o 'ia' (hecha a partir del paper)
  credito TEXT,
  estado TEXT NOT NULL DEFAULT 'elegido',   -- elegido → explicado → ilustrado → listo
  intentos INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL,
  listo INTEGER,
  vistas INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS papers_dia ON papers (dia, orden);
CREATE INDEX IF NOT EXISTS papers_estado ON papers (estado);

-- Cada edición: cuántos se revisaron y cuántos quedaron
CREATE TABLE IF NOT EXISTS papers_dias (
  dia TEXT PRIMARY KEY,
  revisados INTEGER NOT NULL DEFAULT 0,
  elegidos INTEGER NOT NULL DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'listo',     -- listo | fallo
  creado INTEGER NOT NULL
);
