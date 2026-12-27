-- RLR · Webhooks para cualquiera (sin cuenta), con reintentos y bitácora de entregas (src/ganchos.js y src/webhooks.js)
-- proximo: cuándo le toca otra vez · pendiente: hay un mensaje que aún no llega · vistos: lo que ya se le mandó (para no repetir)
ALTER TABLE ganchos ADD COLUMN proximo INTEGER NOT NULL DEFAULT 0;
ALTER TABLE ganchos ADD COLUMN pendiente INTEGER NOT NULL DEFAULT 0;
ALTER TABLE ganchos ADD COLUMN vistos TEXT;
CREATE INDEX IF NOT EXISTS ganchos_proximo ON ganchos (activo, proximo);
CREATE INDEX IF NOT EXISTS ganchos_url ON ganchos (url);
-- Cada mensaje que sale: ok 0 = todavía se intenta · 1 = llegó · 2 = se dejó de intentar. El cuerpo se guarda tres días para poder reenviarlo
CREATE TABLE IF NOT EXISTS ganchos_entregas (id TEXT PRIMARY KEY, gancho TEXT NOT NULL, evento TEXT NOT NULL, creado INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0,
  intentos INTEGER NOT NULL DEFAULT 0, estado INTEGER, ms INTEGER, ok INTEGER NOT NULL DEFAULT 0, ultimo INTEGER, cuerpo TEXT);
CREATE INDEX IF NOT EXISTS ganchos_entregas_gancho ON ganchos_entregas (gancho, creado DESC);
CREATE INDEX IF NOT EXISTS ganchos_entregas_creado ON ganchos_entregas (creado);
