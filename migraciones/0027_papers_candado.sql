-- RLR · Papers: candado para que dos vueltas del reloj no trabajen el mismo paper a la vez
ALTER TABLE papers ADD COLUMN tomado INTEGER NOT NULL DEFAULT 0;
