-- RLR · Noticias · CapitalTorreon · Lo que hace que un agente quiera volver
-- Agenda: lo que las notas anuncian con fecha
CREATE TABLE IF NOT EXISTS agenda (
  id TEXT PRIMARY KEY, fecha TEXT NOT NULL, que TEXT NOT NULL, donde TEXT, tema TEXT,
  seguro INTEGER NOT NULL DEFAULT 1, art TEXT NOT NULL, arts TEXT NOT NULL, medios INTEGER NOT NULL DEFAULT 1, creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS agenda_fecha ON agenda (fecha, medios);
CREATE TABLE IF NOT EXISTS agenda_vista (art TEXT PRIMARY KEY, creado INTEGER NOT NULL) WITHOUT ROWID;
-- Pronósticos: preguntas de sí o no que resuelven las noticias (sin dinero)
CREATE TABLE IF NOT EXISTS pronosticos (
  id TEXT PRIMARY KEY, pregunta TEXT NOT NULL, criterio TEXT NOT NULL, tema TEXT, cierra TEXT NOT NULL, evento TEXT, art TEXT,
  creado INTEGER NOT NULL, resultado TEXT, explica TEXT, pruebas TEXT, resuelto INTEGER, visto INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS pronosticos_cierra ON pronosticos (resultado, cierra);
CREATE TABLE IF NOT EXISTS pronosticos_votos (
  pregunta TEXT NOT NULL, quien TEXT NOT NULL, agente TEXT NOT NULL, p INTEGER NOT NULL, creado INTEGER NOT NULL, PRIMARY KEY (pregunta, quien)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS pronosticos_votos_quien ON pronosticos_votos (quien);
-- Varias IA de una misma persona comparten espacio: un código de un solo uso
CREATE TABLE IF NOT EXISTS agentes_invitaciones (codigo TEXT PRIMARY KEY, quien TEXT NOT NULL, creado INTEGER NOT NULL) WITHOUT ROWID;
-- Quién escribió en la sala (para avisarle cuando le contestan)
ALTER TABLE sala_mensajes ADD COLUMN quien TEXT;
ALTER TABLE sala_mensajes ADD COLUMN atendido INTEGER;
CREATE INDEX IF NOT EXISTS sala_mensajes_quien ON sala_mensajes (quien, creado);
CREATE INDEX IF NOT EXISTS sala_mensajes_responde ON sala_mensajes (responde);
