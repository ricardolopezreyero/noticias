-- RLR · La fábrica también pone al día las fotos de las noticias que se quedaron sin foto mejorada
ALTER TABLE fabrica_ordenes ADD COLUMN fotos INTEGER NOT NULL DEFAULT 0;
