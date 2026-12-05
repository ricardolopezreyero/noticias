-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Avisos (dos al día con lo más importante) y personas que se siguen (aviso en cuanto sale algo de ellas)

-- Los equipos donde cada persona quiere recibir avisos
CREATE TABLE dispositivos (
  punto TEXT PRIMARY KEY,
  quien TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  creado INTEGER NOT NULL,
  usado INTEGER NOT NULL DEFAULT 0,
  fallos INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX dispositivos_quien ON dispositivos (quien);

-- Cómo quiere sus avisos cada persona: las dos horas (en minutos de su día) y su zona
CREATE TABLE avisos (
  quien TEXT PRIMARY KEY,
  resumen INTEGER NOT NULL DEFAULT 1,
  personas INTEGER NOT NULL DEFAULT 1,
  hora1 INTEGER NOT NULL DEFAULT 480,
  hora2 INTEGER NOT NULL DEFAULT 1140,
  zona TEXT NOT NULL DEFAULT 'America/Monterrey',
  dia1 TEXT,
  dia2 TEXT,
  cambiado INTEGER NOT NULL
);

-- A quién sigue cada quien
CREATE TABLE seguidas (
  quien TEXT NOT NULL,
  clave TEXT NOT NULL,
  nombre TEXT NOT NULL,
  creado INTEGER NOT NULL,
  PRIMARY KEY (quien, clave)
) WITHOUT ROWID;
CREATE INDEX seguidas_clave ON seguidas (clave);

-- Cada nombre se vigila una sola vez, lo siga quien lo siga
CREATE TABLE vigiladas (
  clave TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  revisada INTEGER NOT NULL DEFAULT 0,
  sembrada INTEGER NOT NULL DEFAULT 0
);

-- Las notas donde sale cada nombre (vale = 0: se revisó y no era)
CREATE TABLE menciones (
  clave TEXT NOT NULL,
  art TEXT NOT NULL,
  vale INTEGER NOT NULL DEFAULT 1,
  historia TEXT,
  creado INTEGER NOT NULL,
  PRIMARY KEY (clave, art)
) WITHOUT ROWID;
CREATE INDEX menciones_art ON menciones (art);

-- Lo que ya se le avisó a cada quien, para no repetirlo
CREATE TABLE avisadas (
  quien TEXT NOT NULL,
  art TEXT NOT NULL,
  creado INTEGER NOT NULL,
  PRIMARY KEY (quien, art)
) WITHOUT ROWID;

-- Nombres que esperan a que su dueño entre con su cuenta
CREATE TABLE siembras (
  huella TEXT NOT NULL,
  nombre TEXT NOT NULL,
  PRIMARY KEY (huella, nombre)
) WITHOUT ROWID;
