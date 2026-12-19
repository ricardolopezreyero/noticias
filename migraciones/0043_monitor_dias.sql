-- RLR · Monitor a 3 años (19-dic-2026): cada día cerrado se guarda una vez y ya no se vuelve a contar.
-- El reloj solo recalcula hoy y ayer; las gráficas de semanas, meses y años salen de aquí.
CREATE TABLE IF NOT EXISTS monitor_dias (
  dia TEXT PRIMARY KEY,           -- AAAA-MM-DD, hora de Torreón
  datos TEXT NOT NULL,            -- JSON con las cuentas del día
  t INTEGER NOT NULL
) WITHOUT ROWID;
-- Para contar corazones por día sin leer toda la tabla
CREATE INDEX IF NOT EXISTS senales_tipo_creado ON senales (tipo, creado);
CREATE INDEX IF NOT EXISTS papers_senales_tipo_creado ON papers_senales (tipo, creado);
CREATE INDEX IF NOT EXISTS reporteros_creado ON reporteros (creado);
CREATE INDEX IF NOT EXISTS medios_primera ON medios (primera);
