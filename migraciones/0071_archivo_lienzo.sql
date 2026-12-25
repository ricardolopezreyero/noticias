-- RLR · el archivo histórico (src/archivo.js), las miniaturas (src/minis.js), la línea del tiempo y el lienzo de cada quien
CREATE TABLE IF NOT EXISTS marcas (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS archivo_dias (dia TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL);
-- k: la noticia (18 letras), «p:» + paper o «u:» + unicornio · b: la foto en 96×64 · c: su color medio · h: su huella (para reconocer logotipos repetidos)
CREATE TABLE IF NOT EXISTS minis (k TEXT PRIMARY KEY, b BLOB, c INTEGER, h TEXT, t INTEGER NOT NULL) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS minis_h ON minis (h) WHERE h IS NOT NULL;
CREATE TABLE IF NOT EXISTS lienzos (quien TEXT PRIMARY KEY, creado INTEGER NOT NULL, ids TEXT NOT NULL);
-- Cuáles ya tienen su miniatura, sin abrir la foto: el lienzo lo pregunta por miles
CREATE INDEX IF NOT EXISTS minis_listas ON minis (k, c) WHERE c IS NOT NULL;
