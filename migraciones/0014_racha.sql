-- RLR · Ricardo López Reyero · Noticias CapitalTorreon
-- La racha: cuántos días seguidos se ha informado cada quien (un día cuenta si abrió una noticia o vio al menos 10 tarjetas).
-- dia: el último día que contó (fecha local del equipo, AAAA-MM-DD); aviso: el último día en que se le recordó.
CREATE TABLE IF NOT EXISTS rachas (quien TEXT PRIMARY KEY, dias INTEGER NOT NULL DEFAULT 0, mejor INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0, dia TEXT, aviso TEXT, cambiado INTEGER NOT NULL);
-- La última vez que abrió la app (para contar lo nuevo desde entonces)
CREATE TABLE IF NOT EXISTS presencia (quien TEXT PRIMARY KEY, visto INTEGER NOT NULL);
-- Qué cuenta usa cada equipo: el número del ícono se pide sin la sesión (lo pide la app en segundo plano)
CREATE TABLE IF NOT EXISTS equipo_cuenta (equipo TEXT PRIMARY KEY, quien TEXT NOT NULL, cambiado INTEGER NOT NULL);
-- Invitaciones que quien invitó todavía no ha visto en la app
ALTER TABLE referidos ADD COLUMN visto INTEGER;
