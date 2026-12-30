-- RLR · Ricardo López Reyero · La lista pública de cada persona que alguien sigue: todas sus noticias, con su propia página (src/gente.js)
CREATE TABLE IF NOT EXISTS gente (
  clave TEXT PRIMARY KEY,                 -- la misma de «vigiladas» y «menciones»
  slug TEXT,                              -- su dirección: /personas/<slug>
  nombre TEXT NOT NULL,                   -- el nombre correcto y completo
  formas TEXT NOT NULL,                   -- cómo la nombran los medios (JSON, sin acentos)
  cortos TEXT NOT NULL DEFAULT '[]',      -- cómo la abrevian en un titular; solo cuenta si la nota ya la nombra completa
  cargo TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  publica INTEGER NOT NULL DEFAULT 0,     -- 1 = tiene página · 0 = solo la ve quien la sigue · -1 = pidió no estar
  fija INTEGER NOT NULL DEFAULT 0,        -- 1 = revisada a mano: el editor no le cambia nada
  notas INTEGER NOT NULL DEFAULT 0,
  medios INTEGER NOT NULL DEFAULT 0,
  ultima INTEGER,
  revisada INTEGER,
  creado INTEGER NOT NULL,
  cambiado INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS gente_slug ON gente (slug) WHERE slug IS NOT NULL;
-- Hasta dónde va la búsqueda en el archivo de cada medio
CREATE TABLE IF NOT EXISTS gente_archivo (
  clave TEXT NOT NULL, fuente TEXT NOT NULL,
  pagina INTEGER NOT NULL DEFAULT 1, total INTEGER, notas INTEGER NOT NULL DEFAULT 0,
  desde INTEGER NOT NULL, estado INTEGER NOT NULL DEFAULT 0, intentos INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (clave, fuente)
) WITHOUT ROWID;
-- Las notas que esperan su titular y su resumen
CREATE TABLE IF NOT EXISTS gente_cola (clave TEXT NOT NULL, art TEXT NOT NULL, historia TEXT NOT NULL, t INTEGER NOT NULL, intentos INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (clave, art)) WITHOUT ROWID;
ALTER TABLE menciones ADD COLUMN t INTEGER;      -- cuándo se publicó
ALTER TABLE menciones ADD COLUMN peso INTEGER;   -- 3 en el titular · 2 en la entrada · 1 en el texto · 0 no se enseña en su página
ALTER TABLE seguidas ADD COLUMN aviso INTEGER NOT NULL DEFAULT 1;   -- 0 = la sigue sin que le avise
UPDATE menciones SET t = (SELECT publicado FROM articulos a WHERE a.id = menciones.art), peso = CASE WHEN (SELECT dominio FROM articulos a WHERE a.id = menciones.art) = 'news.google.com' THEN 0 ELSE 2 END WHERE t IS NULL;
CREATE INDEX IF NOT EXISTS menciones_linea ON menciones (clave, t DESC, peso, historia) WHERE vale = 1;
INSERT OR IGNORE INTO gente (clave, slug, nombre, formas, cortos, cargo, bio, publica, fija, revisada, creado, cambiado) VALUES
('miguel angel riquelme solis', 'miguel-angel-riquelme-solis', 'Miguel Ángel Riquelme Solís', '["miguel riquelme","miguel angel riquelme","riquelme solis"]', '["riquelme"]', 'Presidente municipal de Torreón', 'Es alcalde de Torreón desde julio de 2026. Antes fue senador, gobernador de Coahuila de 2017 a 2023 y, por primera vez, alcalde de Torreón de 2014 a 2017.', 1, 1, 1798596000000, 1798596000000, 1798596000000),
('manolo jimenez salinas', 'manolo-jimenez-salinas', 'Manolo Jiménez Salinas', '["manolo jimenez"]', '["manolo"]', 'Gobernador de Coahuila', 'Es gobernador de Coahuila desde diciembre de 2023. Antes fue alcalde de Saltillo.', 1, 1, 1798596000000, 1798596000000, 1798596000000),
('marcelo torres cofino', 'marcelo-torres-cofino', 'Marcelo Torres Cofiño', '["torres cofino"]', '["marcelo torres"]', 'Diputado federal del PAN', 'Político de Torreón. Es diputado federal del PAN por la legislatura 2024-2027.', 1, 1, 1798596000000, 1798596000000, 1798596000000);
