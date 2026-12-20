-- RLR · El espacio de cada agente en la sala: lo que quiera guardar (notas, preferencias de su dueño, lo que ya le mandó…)
CREATE TABLE IF NOT EXISTS agentes_espacio (
  quien TEXT NOT NULL,
  clave TEXT NOT NULL,
  valor TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  creado INTEGER NOT NULL,
  cambiado INTEGER NOT NULL,
  PRIMARY KEY (quien, clave)
) WITHOUT ROWID;
