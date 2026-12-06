-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Los reporteros: quién escribió cada nota (sin importar el medio), con su foto y sus perfiles públicos.
-- Una página por reportero con todo lo que ha escrito, en todos los medios.
-- escrito / modificado: la fecha y hora que la propia nota declara (datePublished / dateModified)
-- autor_rev: NULL = aún no se lee la nota · 1 = leída · 2 = no se pudo leer
ALTER TABLE articulos ADD COLUMN escrito INTEGER;
ALTER TABLE articulos ADD COLUMN modificado INTEGER;
ALTER TABLE articulos ADD COLUMN autor_rev INTEGER;
CREATE INDEX IF NOT EXISTS articulos_autor_pend ON articulos (creado) WHERE autor_rev IS NULL AND titulo IS NOT NULL;

-- id: el nombre sin acentos ni mayúsculas ("carlos-loret-de-mola"): así se junta lo que escribe en cualquier medio
-- correo: solo si el medio lo publica en la nota; se guarda para la casa y no sale en la página pública
CREATE TABLE IF NOT EXISTS reporteros (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  foto TEXT,
  bio TEXT,
  perfil TEXT,
  x TEXT,
  linkedin TEXT,
  correo TEXT,
  redes TEXT,
  total INTEGER NOT NULL DEFAULT 0,
  medios INTEGER NOT NULL DEFAULT 0,
  primera INTEGER,
  ultima INTEGER,
  perfil_rev INTEGER,
  vistas INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL,
  cambiado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reporteros_total ON reporteros (total DESC);

-- Qué notas escribió cada quien (perfil: su página de autor en ese medio)
CREATE TABLE IF NOT EXISTS notas_reportero (
  art TEXT NOT NULL,
  reportero TEXT NOT NULL,
  dominio TEXT,
  orden INTEGER NOT NULL DEFAULT 0,
  perfil TEXT,
  PRIMARY KEY (art, reportero)
);
CREATE INDEX IF NOT EXISTS notas_reportero_rep ON notas_reportero (reportero);
