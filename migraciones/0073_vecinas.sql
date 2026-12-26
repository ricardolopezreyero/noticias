-- RLR · Noticias relacionadas de verdad (por lo que cuentan, no por ser las más nuevas) y las cuentas de cada día por tema
CREATE TABLE IF NOT EXISTS vecinas (art TEXT NOT NULL, otra TEXT NOT NULL, peso INTEGER NOT NULL, PRIMARY KEY (art, otra)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS dias_sitio (dia TEXT NOT NULL, tema TEXT NOT NULL, n INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (dia, tema)) WITHOUT ROWID;
-- Lo que quedó listo desde la última vuelta, sin recorrer todo el archivo (también lo usa el aviso a los buscadores)
CREATE INDEX IF NOT EXISTS articulos_lista ON articulos (ABS(lista)) WHERE importante IS NOT NULL;
