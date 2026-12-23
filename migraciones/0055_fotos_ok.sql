-- RLR · la garantía de foto: qué noticias ya se comprobó que sí enseñan una (r: medio, casa, pintada, revisando, no)
CREATE TABLE IF NOT EXISTS fotos_ok (
  art TEXT PRIMARY KEY,
  r TEXT NOT NULL,
  con TEXT,
  t INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS fotos_ok_r ON fotos_ok (r, t);
