-- RLR · Lo que se nota de cada persona, guardado como etiquetas: de qué temas y subtemas lee, de qué empresas y medios,
-- con qué enfoque (dinero, técnica, vida pública, lo que sirve hoy…), con qué tono, a qué ritmo y a qué hora.
-- Con esto se acomoda su lista y su buscador. La persona las ve en «Lo que voy aprendiendo de ti»: puede olvidar una, borrar todo o apagarlo.
CREATE TABLE IF NOT EXISTS persona_etiquetas (
  quien TEXT NOT NULL,                 -- g:<cuenta> o e:<equipo>
  clase TEXT NOT NULL,                 -- tema · subtema · medio · empresa · enfoque · tono · ritmo · momento · formato
  clave TEXT NOT NULL,
  fuerza INTEGER NOT NULL,             -- de -100 a 100, frente a lo que más le gusta de esa clase
  n REAL NOT NULL DEFAULT 0,           -- con cuánto se sabe
  t INTEGER NOT NULL,
  PRIMARY KEY (quien, clase, clave)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS persona_etiquetas_clase ON persona_etiquetas (clase, clave);
-- Hasta cuándo están al día las etiquetas de cada quien
CREATE TABLE IF NOT EXISTS persona_al_dia (quien TEXT PRIMARY KEY, t INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS senales_creado ON senales (creado);
