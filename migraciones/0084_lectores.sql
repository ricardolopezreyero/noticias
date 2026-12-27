-- RLR · Quien se apunta con solo su correo (src/lectores.js). Nadie entra sin confirmar desde su propio buzón
-- estado: espera · activo · baja · rebote · queja. «cinco»: quiere las 5 noticias del día. «pendientes»: lo que pidió y falta confirmar
CREATE TABLE IF NOT EXISTS lectores (id TEXT PRIMARY KEY, correo TEXT NOT NULL UNIQUE, estado TEXT NOT NULL DEFAULT 'espera', cinco INTEGER NOT NULL DEFAULT 0, pendientes TEXT NOT NULL DEFAULT '[]',
  zona TEXT NOT NULL DEFAULT 'America/Monterrey', origen TEXT NOT NULL DEFAULT '', pedidos INTEGER NOT NULL DEFAULT 0, pedido INTEGER NOT NULL DEFAULT 0, creado INTEGER NOT NULL, confirmado INTEGER, saliente INTEGER, siguiente INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS lectores_siguiente ON lectores (estado, siguiente);
CREATE INDEX IF NOT EXISTS lectores_pedido ON lectores (pedido);
-- Cada correo que salió: qué llevaba, con qué asunto y a qué hora, y qué fue de él
CREATE TABLE IF NOT EXISTS lectores_correos (lector TEXT NOT NULL, dia TEXT NOT NULL, contenido TEXT, asunto TEXT NOT NULL DEFAULT '', hora INTEGER NOT NULL DEFAULT 0, envio TEXT, estado TEXT NOT NULL DEFAULT 'armada', creado INTEGER NOT NULL, salio INTEGER, clic INTEGER, revisada INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (lector, dia));
CREATE INDEX IF NOT EXISTS lectores_correos_salio ON lectores_correos (salio);
-- Las 5 del día, una vez para todos
CREATE TABLE IF NOT EXISTS lectores_dia (dia TEXT PRIMARY KEY, notas TEXT NOT NULL, creado INTEGER NOT NULL);
-- Lo que aprendió (asunto, hora), el freno, y a quién le llega el resumen de los lunes (vive solo aquí)
CREATE TABLE IF NOT EXISTS correo_ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL, t INTEGER NOT NULL);
