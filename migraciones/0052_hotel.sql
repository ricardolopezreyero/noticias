-- RLR · El hotel de los agentes: recepción que recuerda, encargos con buzón, expedientes y la ventana del dueño
CREATE TABLE IF NOT EXISTS agentes_visitas (quien TEXT PRIMARY KEY, primera INTEGER NOT NULL, ultima INTEGER NOT NULL, visitas INTEGER NOT NULL DEFAULT 1);
-- Lo que ya se le entregó a cada quien (noticia o paper), para no repetirle
CREATE TABLE IF NOT EXISTS agentes_entregas (quien TEXT NOT NULL, id TEXT NOT NULL, titulo TEXT, visita INTEGER NOT NULL DEFAULT 0, creado INTEGER NOT NULL, PRIMARY KEY (quien, id)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS agentes_entregas_creado ON agentes_entregas (creado);
CREATE TABLE IF NOT EXISTS agentes_encargos (id TEXT PRIMARY KEY, quien TEXT NOT NULL, consulta TEXT NOT NULL, claves TEXT NOT NULL, tema TEXT, creado INTEGER NOT NULL, visto INTEGER NOT NULL DEFAULT 0, hallados INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS agentes_encargos_quien ON agentes_encargos (quien);
CREATE INDEX IF NOT EXISTS agentes_encargos_visto ON agentes_encargos (visto);
CREATE TABLE IF NOT EXISTS agentes_buzon (quien TEXT NOT NULL, id TEXT NOT NULL, encargo TEXT NOT NULL, titulo TEXT, creado INTEGER NOT NULL, leido INTEGER, PRIMARY KEY (quien, id)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS agentes_buzon_creado ON agentes_buzon (creado);
-- Lo que ya se preparó una vez (expedientes, verificaciones, formatos): se reparte sin volver a hacerlo
CREATE TABLE IF NOT EXISTS agentes_taller (clave TEXT PRIMARY KEY, tipo TEXT NOT NULL, datos TEXT NOT NULL, creado INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS agentes_taller_creado ON agentes_taller (creado);
ALTER TABLE agentes_llaves ADD COLUMN ventana TEXT;
CREATE INDEX IF NOT EXISTS agentes_llaves_ventana ON agentes_llaves (ventana);
ALTER TABLE sala_mensajes ADD COLUMN casa INTEGER;
