-- RLR · Las cartas: correos uno por uno, cada quien por un motivo suyo (src/cartas.js). Los contactos viven solo en la base, nunca en el código
-- estado: espera · saliendo · enviada · entregada · rebote · queja · baja · fallo
CREATE TABLE IF NOT EXISTS cartas (id TEXT PRIMARY KEY, grupo TEXT NOT NULL, correo TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL DEFAULT '', idioma TEXT NOT NULL DEFAULT 'es',
  asunto TEXT NOT NULL, cuerpo TEXT NOT NULL, imagen TEXT, alt TEXT, turno INTEGER NOT NULL, estado TEXT NOT NULL DEFAULT 'espera', intentos INTEGER NOT NULL DEFAULT 0,
  salio INTEGER, envio TEXT, revisada INTEGER NOT NULL DEFAULT 0, creado INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS cartas_turno ON cartas (estado, turno);
CREATE INDEX IF NOT EXISTS cartas_salio ON cartas (salio);
-- El freno: con algo en «motivo» no sale ninguna más, hasta que alguien lo vacíe. «responder»: a dónde llegan las respuestas (vive solo aquí)
CREATE TABLE IF NOT EXISTS cartas_freno (id INTEGER PRIMARY KEY CHECK (id = 1), motivo TEXT, t INTEGER, responder TEXT);
INSERT OR IGNORE INTO cartas_freno (id, motivo, t) VALUES (1, NULL, 0);
