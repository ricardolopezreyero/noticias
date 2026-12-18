-- RLR · Papers para cada quien: lo que abre, guarda y quita (para acomodarle los 90 después del top 10) y su filtro
CREATE TABLE IF NOT EXISTS papers_senales (quien TEXT NOT NULL, id TEXT NOT NULL, tipo TEXT NOT NULL, creado INTEGER NOT NULL, PRIMARY KEY (quien, id, tipo));
CREATE INDEX IF NOT EXISTS papers_senales_quien ON papers_senales (quien, creado);
CREATE TABLE IF NOT EXISTS papers_prefs (quien TEXT PRIMARY KEY, filtro TEXT, cambiado INTEGER NOT NULL);
