-- RLR · el correo de los sábados: las 7 mejores noticias de la semana de cada persona, a las 9:33 de la mañana de su zona
ALTER TABLE correos ADD COLUMN semanal INTEGER NOT NULL DEFAULT 1;   -- 1 lo recibe, 0 se dio de baja (se vuelve a prender en Ajustes)
ALTER TABLE correos ADD COLUMN sabado INTEGER NOT NULL DEFAULT 0;    -- cuándo le toca el siguiente
CREATE INDEX correos_sabado ON correos (sabado) WHERE semanal = 1;
-- Lo que se escogió para cada quien: se arma una hora antes y sale a la hora en punto
CREATE TABLE semanales (
  quien TEXT NOT NULL,
  dia TEXT NOT NULL,                       -- el sábado, en su zona
  notas TEXT,                              -- JSON con las 7, ya en orden; NULL = se está armando
  compitieron INTEGER NOT NULL DEFAULT 0,  -- cuántas noticias compitieron
  suyas INTEGER NOT NULL DEFAULT 1,        -- 1 salieron de lo que se le recomendó; 0 de lo mejor para todos
  creado INTEGER NOT NULL,
  enviado INTEGER,
  PRIMARY KEY (quien, dia)
) WITHOUT ROWID;
-- Lo que la casa quiera contar en el correo de un sábado: una función nueva, una aplicación, un aviso
CREATE TABLE novedades_correo (
  dia TEXT PRIMARY KEY,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL,
  boton TEXT NOT NULL DEFAULT '',
  liga TEXT NOT NULL DEFAULT '',
  cambiado INTEGER NOT NULL
);
