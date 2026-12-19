-- RLR · «Llévalo a tu sitio»: webhooks que mandan lo nuevo de un tema, medio, periodista, autor o universidad
CREATE TABLE IF NOT EXISTS ganchos (id TEXT PRIMARY KEY, quien TEXT NOT NULL, tipo TEXT NOT NULL, clave TEXT NOT NULL, nombre TEXT, url TEXT NOT NULL, secreto TEXT NOT NULL,
  frecuencia TEXT NOT NULL DEFAULT 'instante', creado INTEGER NOT NULL, enviado INTEGER NOT NULL, activo INTEGER NOT NULL DEFAULT 1, fallas INTEGER NOT NULL DEFAULT 0, ultimo INTEGER, ultimo_t INTEGER);
CREATE INDEX IF NOT EXISTS ganchos_quien ON ganchos (quien, tipo, clave);
CREATE INDEX IF NOT EXISTS ganchos_turno ON ganchos (activo, enviado);
