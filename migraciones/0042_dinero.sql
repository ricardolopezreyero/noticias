-- RLR · Papers monetizables (19-dic-2026). Ricardo: «los papers más monetizables, no en 10 años, sino papers que se
-- puedan monetizar el año que sigue… de cada 1,000, 6 nada más: 3 tops y 3 no tops… que sea visual».
ALTER TABLE papers ADD COLUMN dinero_pts INTEGER;                       -- primera pasada (0 a 100): ¿se puede cobrar en 12 meses?
ALTER TABLE papers ADD COLUMN dinero_rev INTEGER NOT NULL DEFAULT 0;    -- 0 falta · >0 revisado (ms) · <0 tomado (−ms)
ALTER TABLE papers ADD COLUMN dinero TEXT;                              -- JSON: el análisis a fondo (producto, quién paga, 12 meses…)
ALTER TABLE papers ADD COLUMN dinero_fondo INTEGER;                     -- calificación del análisis a fondo (0 a 100)
ALTER TABLE papers ADD COLUMN dinero_nivel INTEGER NOT NULL DEFAULT 0;  -- 2 muy monetizable · 1 monetizable · 0 no
CREATE INDEX IF NOT EXISTS papers_dinero ON papers (dinero_nivel, dinero_fondo);
CREATE INDEX IF NOT EXISTS papers_dinero_rev ON papers (dinero_rev);
