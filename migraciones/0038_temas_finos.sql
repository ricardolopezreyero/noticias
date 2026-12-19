-- RLR · Las cuentas de cada tema fino (src/temas-finos.js): cuántas noticias, cuántas con página propia, de la semana y la última
CREATE TABLE IF NOT EXISTS temas_finos (slug TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, n_pag INTEGER NOT NULL DEFAULT 0, semana INTEGER NOT NULL DEFAULT 0, ultima INTEGER, cambiado INTEGER NOT NULL DEFAULT 0);
