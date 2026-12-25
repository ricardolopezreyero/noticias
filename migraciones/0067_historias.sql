-- RLR · La página de cada historia: lo que pasó, contado con las notas de todos los medios (src/historias.js)
CREATE TABLE IF NOT EXISTS historias_sitio (
  slug TEXT PRIMARY KEY, asunto INTEGER NOT NULL, titulo TEXT NOT NULL, nombre TEXT, descripcion TEXT, datos TEXT, tema TEXT, foto TEXT,
  notas INTEGER, medios INTEGER, con INTEGER, estado TEXT NOT NULL DEFAULT 'lista', primera INTEGER, ultima INTEGER, creada INTEGER, cambiada INTEGER, intentos INTEGER DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS historias_por_asunto ON historias_sitio (asunto);
CREATE INDEX IF NOT EXISTS historias_por_ultima ON historias_sitio (estado, ultima);
-- Las notas que sí salen en los buscadores cuando varias cuentan lo mismo (las demás siguen en el sitio)
CREATE TABLE IF NOT EXISTS historia_mejores (art TEXT PRIMARY KEY, asunto INTEGER, lugar INTEGER);
CREATE TABLE IF NOT EXISTS correcciones (id INTEGER PRIMARY KEY AUTOINCREMENT, liga TEXT, texto TEXT NOT NULL, creado INTEGER NOT NULL, visto INTEGER);
