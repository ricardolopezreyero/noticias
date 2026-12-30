// RLR · Ricardo López Reyero · Qué noticias salen en los buscadores (no importa nada de nadie: lo usan todos)
// ¿Esta noticia tiene lo suyo como para salir en un buscador? Las que solo repiten una historia que ya tiene página, o de las que solo
// se pudo leer un pedacito, se quedan en el sitio pero no compiten con las buenas.
// Las que un buscador ya enseña (google_ya) no se sacan: ya se ganaron su lugar
// Lo de Coahuila (las notas donde sale una de sus figuras públicas) entra completo desde el 30 de octubre de 2026 y de ahí en adelante, con tal de que
// se haya leído entera y no repita a otra. Lo de antes se queda en el sitio como archivo: se busca y se consulta, pero no se manda a los buscadores
export const COAHUILA_DESDE = Date.parse("2026-10-30T06:00:00Z");
const DE_COAHUILA = `(a.calidad >= 4 AND a.publicado >= ${COAHUILA_DESDE} AND json_extract(a.importante, '$.breve') IS 0 AND EXISTS (SELECT 1 FROM menciones xg JOIN gente xp ON xp.clave = xg.clave AND xp.publica = 1 WHERE xg.art = a.id AND xg.vale = 1 AND xg.peso > 0))`;
export const SI_INDEXA = `(EXISTS (SELECT 1 FROM google_ya g WHERE g.art = a.id) OR (json_extract(a.importante, '$.breve') IS NOT 1 OR a.calidad >= 8) AND (a.calidad >= 6 OR ${DE_COAHUILA}) AND (a.importante IS NOT NULL OR COALESCE(a.origen, '') NOT LIKE 'archivo:%') AND NOT EXISTS (SELECT 1 FROM asunto_notas xn JOIN historias_sitio xh ON xh.asunto = xn.asunto AND xh.estado = 'lista' WHERE xn.art = a.id AND NOT EXISTS (SELECT 1 FROM historia_mejores xm WHERE xm.art = a.id)))`;
// La misma pregunta para una sola nota: la hace su página, para que la página y el sitemap nunca digan cosas distintas. Si la consulta falla, no se saca nada
export const seIndexa = (db, id) => db.prepare(`SELECT ${SI_INDEXA} AS si FROM articulos a WHERE a.id = ?`).bind(id).first().then((x) => !x || !!x.si).catch(() => true);
