-- RLR · El país de cada medio (donde se escribe) y los países que cada quien quita de su feed
ALTER TABLE medios ADD COLUMN pais TEXT;
CREATE TABLE IF NOT EXISTS paises_fuera (quien TEXT PRIMARY KEY, paises TEXT NOT NULL, cambiado INTEGER NOT NULL);
-- Los medios evaluados también pueden ser de Asia (grupo: independientes | asia)
ALTER TABLE medios_candidatos ADD COLUMN grupo TEXT NOT NULL DEFAULT 'independientes';
