-- RLR · Noticias CapitalTorreon · cada aviso del día (mañana y noche) se prende y se apaga por separado
ALTER TABLE avisos ADD COLUMN on1 INTEGER NOT NULL DEFAULT 1;
ALTER TABLE avisos ADD COLUMN on2 INTEGER NOT NULL DEFAULT 1;
