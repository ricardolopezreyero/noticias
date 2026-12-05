-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- La capa «A tu ritmo» de cada persona: malas noticias por día, noches tranquilas, lo que nunca quiere ver y su dosis diaria
CREATE TABLE IF NOT EXISTS capas (
  quien TEXT PRIMARY KEY,
  datos TEXT NOT NULL,       -- JSON: { malas: [dom..sáb], noche, nunca: [...], dosis, zona }
  cambiado INTEGER NOT NULL
);
