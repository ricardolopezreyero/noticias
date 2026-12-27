-- RLR · Las cartas salen en dos fechas: la primera a todos, la segunda solo a quien no abrió (src/cartas.js)
ALTER TABLE cartas ADD COLUMN previo TEXT NOT NULL DEFAULT '';
ALTER TABLE cartas ADD COLUMN titulo TEXT NOT NULL DEFAULT '';
ALTER TABLE cartas ADD COLUMN boton TEXT NOT NULL DEFAULT '';
ALTER TABLE cartas ADD COLUMN liga TEXT NOT NULL DEFAULT '';
ALTER TABLE cartas ADD COLUMN asunto2 TEXT NOT NULL DEFAULT '';
ALTER TABLE cartas ADD COLUMN titulo2 TEXT NOT NULL DEFAULT '';
ALTER TABLE cartas ADD COLUMN cuerpo2 TEXT NOT NULL DEFAULT '';
ALTER TABLE cartas ADD COLUMN abierta INTEGER;
ALTER TABLE cartas ADD COLUMN clic INTEGER;
ALTER TABLE cartas ADD COLUMN salio2 INTEGER;
-- «tanda»: el grupo de cien con el que salió; si algo falla, se repite con la misma clave y Resend no la manda dos veces
ALTER TABLE cartas ADD COLUMN tanda TEXT;
CREATE INDEX IF NOT EXISTS cartas_envio ON cartas (envio);
