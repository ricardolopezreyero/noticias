-- RLR · Quien pide que su página no aparezca: se borra y no vuelve a crearse sola, aunque sigamos citando a su medio (herramientas/atender.mjs)
CREATE TABLE IF NOT EXISTS retirados (tipo TEXT NOT NULL, id TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (tipo, id));
CREATE TRIGGER IF NOT EXISTS reportero_retirado BEFORE INSERT ON reporteros WHEN EXISTS (SELECT 1 FROM retirados WHERE tipo = 'reportero' AND id = NEW.id) BEGIN SELECT RAISE(IGNORE); END;
CREATE TRIGGER IF NOT EXISTS firma_retirada BEFORE INSERT ON notas_reportero WHEN EXISTS (SELECT 1 FROM retirados WHERE tipo = 'reportero' AND id = NEW.reportero) BEGIN SELECT RAISE(IGNORE); END;
