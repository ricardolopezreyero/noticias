-- RLR · El reporte de cada semana con nuestros propios datos (src/semana.js). lunes = AAAA-MM-DD del lunes en que empieza
CREATE TABLE IF NOT EXISTS semanas (lunes TEXT PRIMARY KEY, datos TEXT NOT NULL, hecho INTEGER NOT NULL);
