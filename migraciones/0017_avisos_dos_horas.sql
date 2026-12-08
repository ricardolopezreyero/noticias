-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- Los avisos pasan a dos al día, uno por vuelta: 10:00 y 13:00. Quien seguía con las horas de antes (8:00 y 19:00) se mueve.
UPDATE avisos SET hora1 = 600, hora2 = 780, dia1 = NULL, dia2 = NULL WHERE hora1 = 480 AND hora2 = 1140;
