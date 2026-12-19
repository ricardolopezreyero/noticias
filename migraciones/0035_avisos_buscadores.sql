-- RLR · Hasta dónde ya se les avisó a los buscadores (IndexNow) de las páginas nuevas o mejoradas
CREATE TABLE IF NOT EXISTS avisos_buscadores (que TEXT PRIMARY KEY, t INTEGER NOT NULL);
-- Tope del relleno de papers (México y mundo): 254 que ya había + 1,000 más, pedidos el 19-dic-2026
INSERT OR IGNORE INTO papers_relleno (lugar, encontrados, puestos, creado) VALUES ('_meta', 0, 1254, 0);
