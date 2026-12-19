-- RLR · Las IA arman la cuenta de su persona (/conectar/<código>), reciben su llave y piden su edición
CREATE TABLE IF NOT EXISTS agentes_conexiones (codigo TEXT PRIMARY KEY, secreto TEXT NOT NULL, propuesta TEXT NOT NULL, agente TEXT, creado INTEGER NOT NULL, quien TEXT, conectado INTEGER, llave TEXT, entregada INTEGER);
CREATE TABLE IF NOT EXISTS agentes_llaves (llave TEXT PRIMARY KEY, quien TEXT NOT NULL, agente TEXT, creado INTEGER NOT NULL, usado INTEGER, revocada INTEGER);
CREATE INDEX IF NOT EXISTS agentes_llaves_quien ON agentes_llaves (quien);
CREATE TABLE IF NOT EXISTS agentes_pedidos (quien TEXT NOT NULL, herramienta TEXT NOT NULL, consulta TEXT, creado INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS agentes_pedidos_quien ON agentes_pedidos (quien, creado);
-- Cuántas veces pide cada agente cada cosa, por día (para el monitor)
CREATE TABLE IF NOT EXISTS agentes_uso (dia TEXT NOT NULL, agente TEXT NOT NULL, herramienta TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (dia, agente, herramienta));
