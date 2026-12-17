-- RLR · la edición del día: cada mañana un lote de hasta 100 noticias, escogidas de unas 1,000 candidatas.
-- dia = la fecha (en la zona de la persona) de la edición; NULL en los lotes viejos de recarga.
ALTER TABLE lotes ADD COLUMN dia TEXT;
CREATE INDEX IF NOT EXISTS lotes_dia ON lotes (quien, dia);
