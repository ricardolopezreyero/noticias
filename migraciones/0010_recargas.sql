-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Las recargas: 33 gratis para empezar y, después, juegos de 33 por $99 MXN (un solo precio).
CREATE TABLE IF NOT EXISTS saldos (quien TEXT PRIMARY KEY, usadas INTEGER NOT NULL DEFAULT 0, compradas INTEGER NOT NULL DEFAULT 0, cambiado INTEGER NOT NULL);
-- Cada compra: cuántos juegos, cuánto, su cobro en Cobro SuperLeads y si ya se sumó (una sola vez)
CREATE TABLE IF NOT EXISTS compras (
  id TEXT PRIMARY KEY, quien TEXT NOT NULL, correo TEXT, paquetes INTEGER NOT NULL, recargas INTEGER NOT NULL, monto INTEGER NOT NULL,
  cobro TEXT, liga TEXT, estado TEXT NOT NULL DEFAULT 'pendiente', creado INTEGER NOT NULL, pagada_en INTEGER
);
CREATE INDEX IF NOT EXISTS compras_quien ON compras (quien, creado DESC);
CREATE INDEX IF NOT EXISTS compras_estado ON compras (estado, creado);
