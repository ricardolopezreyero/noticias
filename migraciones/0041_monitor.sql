-- RLR · El monitor público (/monitor, 19-dic-2026): «que todo mundo pueda ver las métricas… todo real y todo expuesto».
-- Solo cuentas por día; nada que identifique a nadie (ni IP, ni equipo, ni correo).
-- clave: p:<página> vistas de personas · o:<origen> de dónde llegaron · u:personas personas distintas del día ·
--        r:<robot> visitas de los robots de los buscadores · ms:sitio / ses:sitio tiempo en las páginas ·
--        c:toque / c:mando tocaron compartir en las páginas y lo que sí mandaron o copiaron
CREATE TABLE IF NOT EXISTS trafico (dia TEXT NOT NULL, clave TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dia, clave)) WITHOUT ROWID;

-- La foto del monitor: se arma en el reloj y la página solo la lee
CREATE TABLE IF NOT EXISTS monitor_foto (clave TEXT PRIMARY KEY, datos TEXT NOT NULL, t INTEGER NOT NULL);

-- Las historias que más medios contaron (la misma noticia en muchos medios); se va guardando el récord de cada una
CREATE TABLE IF NOT EXISTS historias (
  id TEXT PRIMARY KEY,          -- la primera nota de la historia
  titulo TEXT NOT NULL,         -- el titular mejor calificado
  mejor TEXT NOT NULL,          -- la nota con ese titular (para la liga /noticia/<id>)
  medios INTEGER NOT NULL,
  notas INTEGER NOT NULL,
  tema TEXT,
  primera INTEGER NOT NULL,
  ultima INTEGER NOT NULL,
  cambiado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS historias_medios ON historias (medios DESC);
