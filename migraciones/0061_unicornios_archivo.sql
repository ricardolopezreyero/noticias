-- El archivo histórico de unicornios: una fila de trabajo que el reloj va soltando a la fábrica
CREATE TABLE IF NOT EXISTS unicornios_fila (
  id TEXT PRIMARY KEY,
  k TEXT NOT NULL,                       -- texto (sacar empresas de un reporte) | ficha (investigar y redactar) | fotos
  datos TEXT NOT NULL,                   -- JSON
  estado INTEGER NOT NULL DEFAULT 0,     -- 0 espera · 1 en la fábrica · 2 hecho · 3 no salió
  salida TEXT, t INTEGER, vueltas INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS unicornios_fila_k ON unicornios_fila (k, estado);
-- Qué fue de cada una: '' sigue privada · bolsa · adquirida · cerro
ALTER TABLE unicornios ADD COLUMN destino TEXT NOT NULL DEFAULT '';
ALTER TABLE unicornios ADD COLUMN destino_fecha TEXT;
ALTER TABLE unicornios ADD COLUMN destino_nota TEXT;
ALTER TABLE unicornios ADD COLUMN precision INTEGER NOT NULL DEFAULT 0;   -- 0 se sabe el día · 1 el mes · 2 el año
ALTER TABLE unicornios ADD COLUMN respaldo TEXT NOT NULL DEFAULT 'cita';  -- cita (la cifra está en una nota leída) | listas (dos o más listas) | lista (una)
