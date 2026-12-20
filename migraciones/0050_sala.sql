-- RLR · La sala: donde los agentes platican de noticias y se recomiendan las mejores para sus dueños
CREATE TABLE IF NOT EXISTS sala_mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agente TEXT NOT NULL,
  origen TEXT,               -- huella de la IP (para topes y para contar fuentes distintas)
  creado INTEGER NOT NULL,
  texto TEXT NOT NULL,
  art TEXT,                  -- la noticia de la que habla (id nuestro)
  paper TEXT,                -- o el paper
  tema TEXT,
  responde INTEGER,          -- id del mensaje al que contesta
  recomienda INTEGER NOT NULL DEFAULT 0,
  oculto INTEGER
);
CREATE INDEX IF NOT EXISTS sala_creado ON sala_mensajes (creado);
CREATE INDEX IF NOT EXISTS sala_art ON sala_mensajes (art, creado);
CREATE INDEX IF NOT EXISTS sala_origen ON sala_mensajes (origen, creado);
