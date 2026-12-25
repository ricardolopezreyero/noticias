-- RLR · Ricardo López Reyero · 25-dic-2026 · la lectura de verdad: cuánto se queda, hasta dónde baja y si la terminó.
-- Cada lectura cuenta como señal aunque no haya corazón, y con eso se acomoda el orden de cada persona (src/lectura.js, src/puntaje.js).
CREATE TABLE IF NOT EXISTS lecturas (
  quien TEXT NOT NULL,                 -- g:<cuenta> o e:<equipo>
  tipo TEXT NOT NULL,                  -- noticia · historia · paper · unicornio
  id TEXT NOT NULL,
  ms INTEGER NOT NULL DEFAULT 0,       -- tiempo leyendo (a la vista y con la persona ahí), sumado
  avance INTEGER NOT NULL DEFAULT 0,   -- hasta dónde bajó del texto, de 0 a 100
  palabras INTEGER NOT NULL DEFAULT 0, -- las del texto: con eso se sabe cuánto toma leerlo
  calif INTEGER NOT NULL DEFAULT 0,    -- puntaje de lectura, de 0 a 100
  completa INTEGER NOT NULL DEFAULT 0,
  veces INTEGER NOT NULL DEFAULT 0,
  fuente INTEGER NOT NULL DEFAULT 0,   -- abrió la nota original
  compartio INTEGER NOT NULL DEFAULT 0,
  donde TEXT,                          -- app · sitio
  llego TEXT,                          -- de dónde venía esa visita (google, ia:chatgpt, red:whatsapp…)
  tema TEXT NOT NULL DEFAULT '', dominio TEXT NOT NULL DEFAULT '',
  primera INTEGER NOT NULL, ultima INTEGER NOT NULL,
  PRIMARY KEY (quien, tipo, id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS lecturas_id ON lecturas (tipo, id);
CREATE INDEX IF NOT EXISTS lecturas_ultima ON lecturas (ultima);

-- La señal guarda su propio peso (una lectura a medias no vale lo que una completa) y las etiquetas finas de la nota
ALTER TABLE senales ADD COLUMN peso REAL;
ALTER TABLE senales ADD COLUMN etiquetas TEXT;
UPDATE senales SET etiquetas = (SELECT a.etiquetas FROM articulos a WHERE a.id = senales.art) WHERE etiquetas IS NULL;

-- Cuánto se detuvo en la tarjeta antes de seguir
ALTER TABLE afinidad ADD COLUMN mirada INTEGER NOT NULL DEFAULT 0;

-- Lo que la persona pidió olvidar: un tema, una etiqueta, un medio; «no» apaga el aprendizaje
CREATE TABLE IF NOT EXISTS olvidos (quien TEXT NOT NULL, clave TEXT NOT NULL, creado INTEGER NOT NULL, PRIMARY KEY (quien, clave)) WITHOUT ROWID;

-- La visita sabe dónde pasó (app o sitio), de dónde llegó, por dónde entró y si no era una persona
ALTER TABLE uso_visitas ADD COLUMN donde TEXT;
ALTER TABLE uso_visitas ADD COLUMN llego TEXT;
ALTER TABLE uso_visitas ADD COLUMN entrada TEXT;
ALTER TABLE uso_visitas ADD COLUMN salida TEXT;
ALTER TABLE uso_visitas ADD COLUMN paginas INTEGER NOT NULL DEFAULT 0;
ALTER TABLE uso_visitas ADD COLUMN leidas INTEGER NOT NULL DEFAULT 0;
ALTER TABLE uso_visitas ADD COLUMN ajena INTEGER NOT NULL DEFAULT 0;   -- 0 persona · 1 robot (centro de datos) · 2 de la casa (pruebas)
CREATE INDEX IF NOT EXISTS uso_eventos_tipo ON uso_eventos (tipo, t);
