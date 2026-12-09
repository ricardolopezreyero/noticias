-- RLR · Noticias CapitalTorreon · toda noticia que se expone queda completa y guardada para siempre
-- lista: cuándo quedó con todos sus elementos (negativo: se intentó varias veces y quedó con lo que se pudo)
ALTER TABLE articulos ADD COLUMN lista INTEGER;
-- La fila de las que ya se le enseñaron a alguien y aún les falta algo
CREATE TABLE IF NOT EXISTS por_completar (
  art TEXT PRIMARY KEY,
  t INTEGER NOT NULL,
  tomada INTEGER,
  intentos INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS por_completar_t ON por_completar (t DESC);
