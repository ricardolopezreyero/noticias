-- RLR · Ricardo López Reyero · El reconocimiento a quienes traen lectores (/gracias): cada quien decide si sale con su nombre.
-- publico = 1 solo si la persona lo prendió en Ajustes → Invitar; nombre = su primer nombre y la inicial de su apellido.
ALTER TABLE codigos ADD COLUMN publico INTEGER NOT NULL DEFAULT 0;
ALTER TABLE codigos ADD COLUMN nombre TEXT;
