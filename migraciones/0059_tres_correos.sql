-- RLR · los tres correos de bienvenida: la zona de la persona (para que salgan a sus 3:33) y la ficha para dejar de recibirlos
ALTER TABLE correos ADD COLUMN zona TEXT NOT NULL DEFAULT 'America/Monterrey';
ALTER TABLE correos ADD COLUMN ficha TEXT;
CREATE UNIQUE INDEX correos_ficha ON correos (ficha);
