-- RLR · Papers de México: un canal propio (sus papers salen en la página de cada universidad, aparte del top 100)
ALTER TABLE papers ADD COLUMN canal TEXT NOT NULL DEFAULT 'top';   -- top (los 100 del día) | mx (de un centro de México, fuera del top)
CREATE INDEX IF NOT EXISTS papers_canal ON papers (canal, estado);
CREATE INDEX IF NOT EXISTS papers_fecha ON papers (fecha);
-- El relleno inicial: los últimos 100 papers del año de cada centro de México (una vez por centro)
CREATE TABLE IF NOT EXISTS papers_relleno (lugar TEXT PRIMARY KEY, encontrados INTEGER, puestos INTEGER, creado INTEGER NOT NULL);
