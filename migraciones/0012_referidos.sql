-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Los códigos de invitación: uno por cuenta, sale de su correo y nunca cambia.
CREATE TABLE IF NOT EXISTS codigos (codigo TEXT PRIMARY KEY, quien TEXT NOT NULL UNIQUE, creado INTEGER NOT NULL);
-- Quién llegó con el código de quién: la primera liga que lo trajo es la que cuenta (una sola vez por persona).
-- quien: el equipo («e:») o la cuenta («g:») que llegó; cuenta: cuándo entró con su cuenta (si ya entró).
CREATE TABLE IF NOT EXISTS referidos (quien TEXT PRIMARY KEY, codigo TEXT NOT NULL, padrino TEXT NOT NULL, llego INTEGER NOT NULL, cuenta INTEGER);
CREATE INDEX IF NOT EXISTS referidos_padrino ON referidos (padrino, llego DESC);
