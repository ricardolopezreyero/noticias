-- RLR · Capital: las rondas de levantamiento de capital (cada una una sola vez, aunque la publiquen diez medios),
-- los fondos e inversionistas que las ponen y las personas de esos fondos que salen en las noticias (src/capital.js)
ALTER TABLE rondas_notas ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE rondas_notas ADD COLUMN agrupada INTEGER;

CREATE TABLE IF NOT EXISTS rondas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,              -- ronda | fondo (una firma que levanta su propio fondo para invertir)
  empresa TEXT NOT NULL,
  llave TEXT NOT NULL,
  pais TEXT, sector TEXT, etapa TEXT,
  usd REAL NOT NULL DEFAULT 0,
  monto_orig TEXT,
  valuacion_usd REAL NOT NULL DEFAULT 0,
  fecha TEXT NOT NULL,             -- AAAA-MM-DD del anuncio
  notas INTEGER NOT NULL DEFAULT 0,
  cambiado INTEGER
);
CREATE INDEX IF NOT EXISTS rondas_fecha ON rondas (tipo, fecha);
CREATE INDEX IF NOT EXISTS rondas_llave ON rondas (llave);

-- Lo que dijo cada nota de cada ronda (de aquí se recalcula la ronda: monto = mediana de lo que dicen los medios)
CREATE TABLE IF NOT EXISTS ronda_notas (
  ronda INTEGER NOT NULL,
  art TEXT NOT NULL,
  idx INTEGER NOT NULL,
  empresa TEXT, pais TEXT, sector TEXT, etapa TEXT,
  usd REAL, monto_orig TEXT, valuacion_usd REAL, fecha TEXT,
  lideres TEXT, inversionistas TEXT,   -- JSON: nombres como los dice la nota
  PRIMARY KEY (art, idx)
);
CREATE INDEX IF NOT EXISTS ronda_notas_ronda ON ronda_notas (ronda);

CREATE TABLE IF NOT EXISTS fondos (
  id TEXT PRIMARY KEY,             -- para la liga: /capital/<id>
  llave TEXT NOT NULL UNIQUE,      -- para reconocerlo aunque cada medio lo escriba distinto
  nombre TEXT NOT NULL,
  tipo TEXT, sitio TEXT, linkedin TEXT, x TEXT,
  promotor TEXT, promotor_cargo TEXT, promotor_linkedin TEXT,
  sede TEXT, fundado INTEGER, descripcion TEXT, fuentes TEXT,
  investigado INTEGER,             -- cuándo se investigó (null = falta)
  rondas INTEGER NOT NULL DEFAULT 0, lidera INTEGER NOT NULL DEFAULT 0, propios INTEGER NOT NULL DEFAULT 0,
  usd REAL NOT NULL DEFAULT 0, usd_lidera REAL NOT NULL DEFAULT 0,
  notas INTEGER NOT NULL DEFAULT 0,
  ultima TEXT,
  vistas INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS fondos_orden ON fondos (rondas DESC, notas DESC);

-- Quién entró a qué ronda: lidera 1 = encabeza, 0 = participa, 2 = es su propio fondo
CREATE TABLE IF NOT EXISTS ronda_fondos (
  ronda INTEGER NOT NULL,
  fondo TEXT NOT NULL,
  lidera INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ronda, fondo)
);
CREATE INDEX IF NOT EXISTS ronda_fondos_fondo ON ronda_fondos (fondo);

-- En qué notas sale nombrado cada fondo (para «el más mencionado»)
CREATE TABLE IF NOT EXISTS fondo_menciones (
  fondo TEXT NOT NULL,
  art TEXT NOT NULL,
  ronda INTEGER NOT NULL,
  PRIMARY KEY (fondo, art, ronda)
);
CREATE INDEX IF NOT EXISTS fondo_menciones_ronda ON fondo_menciones (ronda);

-- Las personas de cada fondo que salen en las noticias (socios que hablan, que encabezan la ronda…)
CREATE TABLE IF NOT EXISTS capital_personas (
  fondo TEXT NOT NULL,
  nombre TEXT NOT NULL,
  cargo TEXT,
  art TEXT NOT NULL,
  PRIMARY KEY (fondo, nombre, art)
);
CREATE INDEX IF NOT EXISTS capital_personas_art ON capital_personas (art);
ALTER TABLE rondas_notas ADD COLUMN personas TEXT;
