-- RLR · Las noticias que aún no tienen historia, sin leer la ficha completa de cada una: esa consulta corre cada minuto y era la que más cansaba a la base
CREATE INDEX IF NOT EXISTS articulos_por_asunto ON articulos (publicado, calidad, id) WHERE titulo IS NOT NULL AND calidad >= 4;
