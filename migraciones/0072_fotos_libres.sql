-- RLR · fotos de uso libre (Wikimedia Commons) para las noticias del archivo que no tienen la de su medio
-- art: la noticia · f: su archivo en Commons (ahí están el autor y la licencia) · de: qué se ve (el artículo de donde sale)
CREATE TABLE IF NOT EXISTS fotos_libres (art TEXT PRIMARY KEY, f TEXT NOT NULL, de TEXT NOT NULL) WITHOUT ROWID;
