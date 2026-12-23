-- RLR · Lo que lee el monitor de las historias (asuntos) sin recorrer la tabla completa, aunque pasen los años:
-- las que nacieron o siguieron en los últimos días, y las que más medios cuentan (solo las de 5 medios o más, que son pocas).
CREATE INDEX IF NOT EXISTS asuntos_ultima ON asuntos (ultima, primera, medios, notas);
CREATE INDEX IF NOT EXISTS asuntos_contadas ON asuntos (medios DESC, notas DESC, ultima) WHERE medios >= 5;
