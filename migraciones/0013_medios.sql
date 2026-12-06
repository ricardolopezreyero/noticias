-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- El almacén crece para siempre: cada noticia con su fecha de publicación (publicado) y la fecha en que llegó aquí (creado).
-- Encima, el directorio de medios: uno por dominio, con cuántas noticias tiene y de cuándo a cuándo.

-- Cada medio: su página es /medios/<dominio>. El nombre sale de su noticia más reciente (sin la sección: «El País · Tecnología» → «El País»).
CREATE TABLE IF NOT EXISTS medios (
  dominio TEXT PRIMARY KEY,
  nombre TEXT,
  idioma TEXT,
  total INTEGER NOT NULL DEFAULT 0,
  primera INTEGER,
  ultima INTEGER,
  vistas INTEGER NOT NULL DEFAULT 0,
  cambiado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS medios_total ON medios (total DESC);

-- Para leer rápido todas las noticias de un medio o de un tema, de la más nueva a la más vieja
CREATE INDEX IF NOT EXISTS articulos_dominio ON articulos (dominio, publicado DESC);
CREATE INDEX IF NOT EXISTS articulos_tema ON articulos (tema, publicado DESC);
CREATE INDEX IF NOT EXISTS articulos_creado ON articulos (creado DESC);

-- Para buscar en todo el almacén por palabras (título, resumen y medio), sin acentos ni mayúsculas
CREATE VIRTUAL TABLE IF NOT EXISTS articulos_fts USING fts5(titulo, resumen, fuente, content='articulos', content_rowid='rowid', tokenize='unicode61 remove_diacritics 2');
CREATE TRIGGER IF NOT EXISTS articulos_fts_alta AFTER INSERT ON articulos BEGIN
  INSERT INTO articulos_fts (rowid, titulo, resumen, fuente) VALUES (new.rowid, COALESCE(new.titulo, new.titulo_orig), COALESCE(new.resumen, new.desc_orig), new.fuente);
END;
CREATE TRIGGER IF NOT EXISTS articulos_fts_baja AFTER DELETE ON articulos BEGIN
  INSERT INTO articulos_fts (articulos_fts, rowid, titulo, resumen, fuente) VALUES ('delete', old.rowid, COALESCE(old.titulo, old.titulo_orig), COALESCE(old.resumen, old.desc_orig), old.fuente);
END;
CREATE TRIGGER IF NOT EXISTS articulos_fts_cambio AFTER UPDATE OF titulo, resumen, titulo_orig, desc_orig, fuente ON articulos BEGIN
  INSERT INTO articulos_fts (articulos_fts, rowid, titulo, resumen, fuente) VALUES ('delete', old.rowid, COALESCE(old.titulo, old.titulo_orig), COALESCE(old.resumen, old.desc_orig), old.fuente);
  INSERT INTO articulos_fts (rowid, titulo, resumen, fuente) VALUES (new.rowid, COALESCE(new.titulo, new.titulo_orig), COALESCE(new.resumen, new.desc_orig), new.fuente);
END;
INSERT INTO articulos_fts (rowid, titulo, resumen, fuente) SELECT rowid, COALESCE(titulo, titulo_orig), COALESCE(resumen, desc_orig), fuente FROM articulos;

-- El directorio, lleno desde ya con lo que hay (las ligas de Google Noticias y Bing no son medios: se quedan fuera)
INSERT OR REPLACE INTO medios (dominio, nombre, idioma, total, primera, ultima, cambiado)
SELECT a.dominio,
  (SELECT b.fuente FROM articulos b WHERE b.dominio = a.dominio AND b.titulo IS NOT NULL ORDER BY b.publicado DESC LIMIT 1),
  (SELECT b.idioma FROM articulos b WHERE b.dominio = a.dominio AND b.titulo IS NOT NULL ORDER BY b.publicado DESC LIMIT 1),
  COUNT(*), MIN(a.publicado), MAX(a.publicado), CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM articulos a
WHERE a.titulo IS NOT NULL AND a.dominio IS NOT NULL AND a.dominio <> '' AND a.dominio NOT IN ('news.google.com', 'bing.com', 'www.bing.com', 'msn.com')
GROUP BY a.dominio;
