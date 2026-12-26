-- RLR · «Ir a <marca>»: el sitio oficial de aquello de lo que habla cada noticia (src/marcas.js)
CREATE TABLE IF NOT EXISTS marcas_sitios (clave TEXT PRIMARY KEY, nombre TEXT NOT NULL, que TEXT, sitio TEXT, titulo TEXT, visto INTEGER NOT NULL, veces INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS marcas_notas (art TEXT PRIMARY KEY, estado INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL, datos TEXT) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS marcas_notas_faltan ON marcas_notas (t) WHERE estado < 2;
