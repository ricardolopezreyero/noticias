-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Cómo se usa la app: cada visita (equipo, red, lugar, pantalla) y lo que pasa dentro (clics, lo que abre, cuánto se queda).
-- La app junta los eventos y los manda de un jalón cada ~20 s o al salir: pocas escrituras, muchos datos.

CREATE TABLE IF NOT EXISTS uso_visitas (
  id TEXT PRIMARY KEY,            -- una por cada vez que se abre la app (la genera la página)
  quien TEXT,                     -- g:<cuenta> o e:<equipo>
  equipo TEXT,                    -- el equipo siempre, aunque haya entrado con su cuenta
  correo TEXT, nombre TEXT,
  ip TEXT, pais TEXT, region TEXT, ciudad TEXT, cp TEXT, lat REAL, lon REAL, zona TEXT,
  red TEXT,                       -- compañía de internet (ASN)
  asn INTEGER, colo TEXT, protocolo TEXT,
  ua TEXT, navegador TEXT, nav_version TEXT, so TEXT, so_version TEXT,
  tipo TEXT,                      -- telefono · tableta · computadora
  marca TEXT, modelo TEXT,
  pantalla TEXT, ventana TEXT, dpr REAL, tactil INTEGER,
  idioma TEXT, idiomas TEXT, zona_equipo TEXT,
  como_app INTEGER, tema TEXT, conexion TEXT, memoria REAL, nucleos INTEGER, ahorro INTEGER,
  origen TEXT, referido TEXT,     -- de dónde llegó: aviso, recarga, liga, directo
  version TEXT,                   -- versión de la app
  carga_ms INTEGER, ttfb_ms INTEGER,
  inicio INTEGER NOT NULL, ultimo INTEGER NOT NULL,
  visible_ms INTEGER DEFAULT 0,   -- tiempo con la app en pantalla
  clics INTEGER DEFAULT 0, toques_vacios INTEGER DEFAULT 0,
  tarjetas INTEGER DEFAULT 0,     -- tarjetas que vio (al menos 1 s en pantalla)
  abiertas INTEGER DEFAULT 0,     -- notas que abrió en su medio
  lector INTEGER DEFAULT 0,       -- veces que leyó «Lo importante»
  scroll_max INTEGER DEFAULT 0,   -- lo más abajo que llegó, en pantallas
  errores INTEGER DEFAULT 0,
  envios INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS uso_visitas_inicio ON uso_visitas (inicio);
CREATE INDEX IF NOT EXISTS uso_visitas_quien ON uso_visitas (quien, inicio);

CREATE TABLE IF NOT EXISTS uso_eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visita TEXT NOT NULL,
  quien TEXT,
  t INTEGER NOT NULL,
  tipo TEXT NOT NULL,             -- clic, abrir, lector, favorita, quitar, compartir, recargar, filtro, seccion, ajustes, bienvenida, vio, error…
  que TEXT,                       -- en qué: el botón, la sección, el filtro
  art TEXT,                       -- la noticia, cuando la hay
  valor INTEGER,                  -- ms, posición o cantidad, según el tipo
  extra TEXT
);
CREATE INDEX IF NOT EXISTS uso_eventos_t ON uso_eventos (t);
CREATE INDEX IF NOT EXISTS uso_eventos_visita ON uso_eventos (visita);

-- Quién puede ver el tablero: huella SHA-256 del correo (el correo no va en el repo)
CREATE TABLE IF NOT EXISTS duenos (huella TEXT PRIMARY KEY, creado INTEGER NOT NULL);
