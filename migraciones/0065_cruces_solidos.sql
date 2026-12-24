-- RLR · Los cruces, sólidos: lo que hace falta para que se mantengan solos (src/cruces_mapa.js y src/cruces_motor.js)
-- Una universidad o centro y las noticias donde sale
CREATE TABLE IF NOT EXISTS lugar_noticias (lugar TEXT NOT NULL, art TEXT NOT NULL, t INTEGER, PRIMARY KEY (lugar, art)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ln_t ON lugar_noticias (lugar, t DESC);
CREATE INDEX IF NOT EXISTS ln_art ON lugar_noticias (art);
-- Un paper y las noticias que cuentan ese mismo estudio
CREATE TABLE IF NOT EXISTS paper_noticias (paper TEXT NOT NULL, art TEXT NOT NULL, t INTEGER, PRIMARY KEY (paper, art)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS pn_art ON paper_noticias (art);
-- El turno de cada cosa: al nacer se busca en todo el almacén y se vuelve a revisar cuando toca
CREATE TABLE IF NOT EXISTS cruces_turno (e TEXT NOT NULL, id TEXT NOT NULL, hecho INTEGER, sigue INTEGER NOT NULL, PRIMARY KEY (e, id)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ct_sigue ON cruces_turno (e, sigue);
-- Cada página que ya merece existir: en cuanto aparece una nueva, se les avisa a los buscadores
CREATE TABLE IF NOT EXISTS cruces_paginas (u TEXT PRIMARY KEY, e TEXT NOT NULL, creada INTEGER NOT NULL, avisada INTEGER) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS cp_falta ON cruces_paginas (creada) WHERE avisada IS NULL;
-- Cuántas ligas tiene cada puente y qué encontró la revisión de cada noche
CREATE TABLE IF NOT EXISTS cruces_estado (k TEXT PRIMARY KEY, v INTEGER, nota TEXT, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS un_fecha ON unicornio_noticias (t DESC);
CREATE INDEX IF NOT EXISTS uf_uni ON unicornio_fondos (unicornio);
INSERT OR IGNORE INTO fondos_marca (k, v) SELECT 'lugares', MAX(rowid) FROM articulos WHERE creado < (unixepoch() - 1800) * 1000;
-- El mismo país, escrito siempre igual
UPDATE fondos SET sede = REPLACE(sede, 'EE. UU.', 'Estados Unidos') WHERE sede LIKE '%, EE. UU.%';
UPDATE fondos SET sede = RTRIM(sede, ')') WHERE sede LIKE '%Suiza)';
