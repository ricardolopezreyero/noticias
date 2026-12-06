-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Fotos v2: cada foto que sale en el feed pasa por un factor de decisión.
-- foto_v: NULL = aún no se revisa · 0 = no se tocó · 1 = la del autor se queda (ya es buena)
--         2 = mejorada (misma foto, más nítida) · 3 = recreada en alta (sin personas, misma composición)
--         4 = ilustración (la del medio no servía: logo o texto) · 5 = ilustración (la nota no traía foto)
-- foto_c: el centro de lo importante de la foto, "x,y" en porcentaje, para que siempre quede bien encuadrada
-- foto_info: lo que vio la revisión (nitidez, tamaño, personas, factor), para afinar después
ALTER TABLE articulos ADD COLUMN foto_v INTEGER;
ALTER TABLE articulos ADD COLUMN foto_c TEXT;
ALTER TABLE articulos ADD COLUMN foto_info TEXT;
CREATE INDEX IF NOT EXISTS articulos_foto_pend ON articulos (creado) WHERE foto_v IS NULL AND titulo IS NOT NULL;
CREATE TABLE IF NOT EXISTS fotos_uso (dia TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, buenas INTEGER NOT NULL DEFAULT 0, mejoradas INTEGER NOT NULL DEFAULT 0, recreadas INTEGER NOT NULL DEFAULT 0, ilustradas INTEGER NOT NULL DEFAULT 0);
