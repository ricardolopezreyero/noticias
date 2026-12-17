-- RLR · lo que cuesta etiquetar, por día (para saber si sale en centavos)
CREATE TABLE IF NOT EXISTS gasto_etiquetas (dia TEXT PRIMARY KEY, notas INTEGER NOT NULL DEFAULT 0, llamadas INTEGER NOT NULL DEFAULT 0, entrada INTEGER NOT NULL DEFAULT 0, cache INTEGER NOT NULL DEFAULT 0, salida INTEGER NOT NULL DEFAULT 0, usd REAL NOT NULL DEFAULT 0);
