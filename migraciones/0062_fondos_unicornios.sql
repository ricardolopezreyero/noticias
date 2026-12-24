-- Los fondos y sus unicornios: quién invirtió en cada uno, qué noticias nombran a cada fondo y sus correos (privados: nunca salen en una página)
CREATE TABLE IF NOT EXISTS unicornio_fondos (unicornio TEXT NOT NULL, fondo TEXT NOT NULL, lidera INTEGER NOT NULL DEFAULT 0, u TEXT NOT NULL DEFAULT '', PRIMARY KEY (unicornio, fondo));
CREATE INDEX IF NOT EXISTS uf_fondo ON unicornio_fondos (fondo);
CREATE TABLE IF NOT EXISTS fondo_noticias (fondo TEXT NOT NULL, art TEXT NOT NULL, t INTEGER, PRIMARY KEY (fondo, art));
CREATE INDEX IF NOT EXISTS fn_t ON fondo_noticias (fondo, t DESC);
CREATE TABLE IF NOT EXISTS fondo_correos (fondo TEXT NOT NULL, correo TEXT NOT NULL, de TEXT, t INTEGER, PRIMARY KEY (fondo, correo));
CREATE TABLE IF NOT EXISTS fondos_viejos (id TEXT PRIMARY KEY, a TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS fondos_marca (k TEXT PRIMARY KEY, v INTEGER NOT NULL);
ALTER TABLE fondos ADD COLUMN unicornios INTEGER NOT NULL DEFAULT 0;
ALTER TABLE fondos ADD COLUMN noticias INTEGER NOT NULL DEFAULT 0;
ALTER TABLE fondos ADD COLUMN nombres TEXT;
