-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Medios favoritos de cada quien, los textos de aviso ya redactados y los dos correos de bienvenida

-- Los medios que cada persona quiere ver primero (feed vacío = se busca dentro del sitio)
CREATE TABLE medios_propios (
  quien TEXT NOT NULL,
  dominio TEXT NOT NULL,
  nombre TEXT NOT NULL,
  feed TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL,
  PRIMARY KEY (quien, dominio)
) WITHOUT ROWID;

-- El aviso de cada noticia se redacta una vez: título correcto y lo esencial
ALTER TABLE articulos ADD COLUMN aviso TEXT;

-- Los dos correos de bienvenida: paso 1 sale al entrar, paso 2 dos horas después
CREATE TABLE correos (
  quien TEXT PRIMARY KEY,
  correo TEXT NOT NULL,
  nombre TEXT NOT NULL DEFAULT '',
  paso INTEGER NOT NULL DEFAULT 0,
  siguiente INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL
);
CREATE INDEX correos_siguiente ON correos (paso, siguiente);
