-- RLR · Notificaciones: lo que cada quien sigue (un tema, un tema fino, un medio, un reportero, un autor de papers, una
-- universidad o un tema de papers) y cada cuándo quiere enterarse: al instante, una vez al día, a la semana o al mes.
CREATE TABLE IF NOT EXISTS suscripciones (
  quien TEXT NOT NULL,
  tipo TEXT NOT NULL,         -- tema | fino | medio | reportero | autor | lugar | ptema
  clave TEXT NOT NULL,
  nombre TEXT NOT NULL,
  frecuencia TEXT NOT NULL DEFAULT 'dia',   -- instante | dia | semana | mes
  activa INTEGER NOT NULL DEFAULT 1,
  creado INTEGER NOT NULL,
  cambiado INTEGER NOT NULL,
  visto INTEGER NOT NULL,     -- la última vez que vio esa página (lo de después sale marcado como nuevo)
  enviado INTEGER NOT NULL,   -- hasta cuándo ya se le avisó
  PRIMARY KEY (quien, tipo, clave)
);
CREATE INDEX IF NOT EXISTS suscripciones_envio ON suscripciones (activa, frecuencia, enviado);
