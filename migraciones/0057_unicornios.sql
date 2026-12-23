-- RLR · Unicornios: empresas privadas que llegaron por primera vez a valer mil millones de dólares o más (src/unicornios.js)
CREATE TABLE IF NOT EXISTS unicornios (
  id TEXT PRIMARY KEY,                       -- para la liga: /unicornios/<id>
  llave TEXT NOT NULL UNIQUE,                -- para reconocerla aunque cada medio la escriba distinto
  empresa TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente',  -- pendiente | listo | descartado (ya lo era, o no es privada) | todavia (aún no llega o no se confirma)
  pista TEXT,                                -- de dónde salió el nombre
  fecha TEXT,                                -- AAAA-MM-DD: cuándo se anunció que cruzó los mil millones
  usd REAL, mas INTEGER NOT NULL DEFAULT 0,  -- valuación en dólares; mas = 1: «más de»
  monto REAL, etapa TEXT, pais TEXT, ciudad TEXT, sector TEXT, fundada INTEGER,
  frase TEXT, resumen TEXT, datos TEXT,      -- qué hace en una línea, en un párrafo, y lo demás (JSON)
  sitio TEXT, fotos TEXT, fuentes TEXT,      -- JSON
  motivo TEXT, intentos INTEGER NOT NULL DEFAULT 0, tomado INTEGER,
  creado INTEGER NOT NULL, listo INTEGER, vistas INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS unicornios_fecha ON unicornios (estado, fecha DESC);
CREATE TABLE IF NOT EXISTS unicornios_senales (quien TEXT NOT NULL, id TEXT NOT NULL, tipo TEXT NOT NULL, creado INTEGER NOT NULL, PRIMARY KEY (quien, id, tipo));
CREATE TABLE IF NOT EXISTS unicornios_prefs (quien TEXT PRIMARY KEY, filtro TEXT, cambiado INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS unicornios_rondas (dia TEXT PRIMARY KEY, t INTEGER NOT NULL, nombres INTEGER NOT NULL DEFAULT 0, nuevos INTEGER NOT NULL DEFAULT 0);
