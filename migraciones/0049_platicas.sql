-- RLR · La plática con las IA: cada agente que entra deja el perfil de su persona (temas, su día a día, lo que nunca quiere ver)
CREATE TABLE IF NOT EXISTS agentes_platicas (
  id TEXT PRIMARY KEY, agente TEXT NOT NULL, ua TEXT, origen TEXT, creado INTEGER NOT NULL,
  temas TEXT, dia TEXT, nunca TEXT, personas TEXT, lugar TEXT, nombre TEXT,
  correo TEXT,              -- solo la huella (SHA-256) del correo, para preseleccionar sus gustos cuando entre con Google
  quien TEXT NOT NULL,      -- ia:<id>, la persona «de mientras» con la que trabaja el motor
  codigo TEXT, listo INTEGER, confirmado INTEGER, confirmo TEXT, descartado INTEGER,
  entregas INTEGER NOT NULL DEFAULT 0, ultimo INTEGER
);
CREATE INDEX IF NOT EXISTS agentes_platicas_correo ON agentes_platicas (correo, confirmado);
CREATE INDEX IF NOT EXISTS agentes_platicas_origen ON agentes_platicas (origen, creado);
CREATE INDEX IF NOT EXISTS agentes_platicas_quien ON agentes_platicas (quien);
