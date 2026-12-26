-- RLR · la prueba de cada liga y lo que reporta la gente con el lápiz (src/marcas.js)
ALTER TABLE marcas_sitios ADD COLUMN prueba TEXT;
ALTER TABLE marcas_sitios ADD COLUMN fija INTEGER NOT NULL DEFAULT 0;
ALTER TABLE marcas_sitios ADD COLUMN malas TEXT;
CREATE TABLE IF NOT EXISTS ligas_reportes (id INTEGER PRIMARY KEY, art TEXT NOT NULL, clave TEXT NOT NULL, nombre TEXT NOT NULL, u TEXT NOT NULL, motivo TEXT NOT NULL, propuesta TEXT, quien TEXT, dueno INTEGER NOT NULL DEFAULT 0, estado INTEGER NOT NULL DEFAULT 0, nota TEXT, creado INTEGER NOT NULL, resuelto INTEGER);
CREATE INDEX IF NOT EXISTS ligas_reportes_estado ON ligas_reportes (estado, creado);
CREATE INDEX IF NOT EXISTS ligas_reportes_clave ON ligas_reportes (clave, u);
