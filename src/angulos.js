/**
 * Ángulos de educación · Ricardo López Reyero (RLR) · 17-dic-2026
 *
 * GET /api/angulos?dias=21  →  los temas de educación que más están publicando los medios de México, del almacén.
 * Lo lee la sala de prensa de SuperLeads (prensa.superleads.mx) para que cada boletín cruce sus cifras con la noticia
 * del momento. Solo lectura y solo lo que ya es público: titular, medio, fecha y liga de la nota en su medio.
 *
 * Cada tema pide dos cosas en el titular: que toque el tema y que hable de educación. Más vale perder una nota que
 * colar una que no es. Se ordena por
 * cuántos medios distintos lo publicaron (la cobertura es la mejor señal que hay de lo que la gente está leyendo).
 */

const EDUCACION = /escuel|colegio|alumn|estudia(n|r|nte)|universi|maestr[oa]s?\b|docente|\bsep\b|\baulas?\b|preescolar|primaria|secundaria|\bprepa(s|ratorias?)?\b|bachiller|matricula|educa|plantel|\brector|\bunam\b|\bipn\b|\banuies\b/;


export const TEMAS_EDU = [
  { clave: "natalidad", nombre: "Menos niños y escuelas que sobran", re: /natalidad|nacimientos|fecundidad|menos (ninos|alumnos|estudiantes)|matricula (cae|cayo|baja|bajo|disminu|se reduc)|perd\w* .*(alumnos|estudiantes)|alumnos en promedio|cierre de (escuelas|planteles)|cerraran/ },
  { clave: "celulares", nombre: "Celulares y pantallas en el aula", re: /celular|telefonos? movil|smartphone|pantallas|redes sociales/ },
  { clave: "ia", nombre: "Inteligencia artificial en la escuela", re: /inteligencia artificial|\bia\b|chatgpt|gemini|copilot/ },
  { clave: "empleo", nombre: "Carreras, empleo y jóvenes", re: /empleo|mercado laboral|habilidades laborales|ni estudian ni trabajan|\bninis?\b|carreras (del futuro|con mas|mejor pagadas)|desercion|abandono escolar/ },
  { clave: "becas", nombre: "Becas", re: /\bbecas?\b/ },
  { clave: "calendario", nombre: "Calendario, vacaciones y regreso a clases", re: /vacaciones|calendario escolar|regreso a clases|megapuente|dias de descanso|suspen\w* (las )?clases|ciclo escolar 2027/ },
  { clave: "aprendizaje", nombre: "Aprendizaje y resultados", re: /\bpisa\b|matematicas|comprension lectora|aprendizaje|rezago educativo|evaluacion/ },
  { clave: "admision", nombre: "Admisión e inscripciones", re: /admision|preinscripci|reinscripci|inscripcion(es)?|examen de ingreso|lugares disponibles|nuevo ingreso/ },
  { clave: "costos", nombre: "Colegiaturas y gasto de las familias", re: /colegiatura|cuotas escolares|utiles|uniformes|cuesta de enero|gasto en educacion|precio/ },
  { clave: "seguridad", nombre: "Seguridad y violencia escolar", re: /amenaza|tiroteo|\barma\b|violencia|acoso|bullying|agresion|desaparec/ },
  { clave: "salud_mental", nombre: "Salud mental de estudiantes", re: /salud mental|ansiedad|depresion|suicid|bienestar emocional/ },
  { clave: "alimentacion", nombre: "Comida y salud en la escuela", re: /chatarra|alimentacion escolar|comida (saludable|en las escuelas)|desayunos escolares|obesidad/ },
  { clave: "conflictos", nombre: "Paros, huelgas y protestas", re: /huelga|\bparo\b|cnte|sindicato|bloque|toma (de )?instalaciones|marchan|marcharon/ },
  { clave: "ingles", nombre: "Inglés e idiomas", re: /\bingles\b|idiomas|bilingue/ },
];

const sin = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Pura: agrupa las notas en temas y los ordena por medios distintos. Se prueba sola. */
export function agruparAngulos(notas, porTema = 4) {
  const temas = TEMAS_EDU.map((t) => ({ ...t, notas: [], medios: new Set() }));
  for (const n of notas) {
    const tit = sin(n.titulo);
    for (const t of temas) {
      if (!t.re.test(tit)) continue;                                   // el tema, en el titular
      if (!EDUCACION.test(tit)) continue;                              // y la educación, también en el titular
      t.notas.push(n); t.medios.add(n.medio || n.dominio || "");
    }
  }
  return temas.filter((t) => t.notas.length).map((t) => {
    // Una versión por historia: la más reciente de cada titular parecido, y de medios distintos.
    const vistas = new Set(), deMedio = new Set(), ejemplos = [];
    for (const n of t.notas.sort((a, b) => b.publicado - a.publicado)) {
      const k = sin(n.titulo).replace(/[^a-z0-9 ]/g, "").split(" ").filter((p) => p.length > 3).slice(0, 5).join(" ");
      if (vistas.has(k) || deMedio.has(n.medio)) continue;
      vistas.add(k); deMedio.add(n.medio);
      ejemplos.push({ titulo: n.titulo, medio: n.medio, url: n.url, fecha: new Date(n.publicado).toISOString().slice(0, 10) });
      if (ejemplos.length >= porTema) break;
    }
    return { clave: t.clave, nombre: t.nombre, notas: t.notas.length, medios: t.medios.size, ejemplos };
  }).sort((a, b) => b.medios - a.medios || b.notas - a.notas);
}

export async function angulos(env, url) {
  const dias = Math.min(60, Math.max(3, Number(url.searchParams.get("dias")) || 21));
  const desde = Date.now() - dias * 864e5;
  // Primero lo grueso en la base (palabras de educación en el titular); lo fino lo decide agruparAngulos.
  const PALABRAS = ['escuel', 'colegio', 'alumn', 'estudia', 'universi', 'maestr', 'docente', 'SEP ', 'aula', 'preescolar', 'primaria', 'secundaria', 'prepa', 'bachiller', 'matr_cula', 'educa', 'plantel', 'rector', 'UNAM', 'IPN', 'ANUIES'];
  const r = await env.DB.prepare(`SELECT COALESCE(titulo, titulo_orig) AS titulo, resumen, fuente AS medio, dominio, url, publicado
    FROM articulos WHERE publicado > ? AND (pais = 'MX' OR dominio LIKE '%.mx')
      AND (${PALABRAS.map(() => 'COALESCE(titulo, titulo_orig) LIKE ?').join(' OR ')})
    ORDER BY publicado DESC LIMIT 5000`).bind(desde, ...PALABRAS.map((x) => `%${x}%`)).all();
  const temas = agruparAngulos(r.results || []);
  return new Response(JSON.stringify({ ok: true, dias, desde: new Date(desde).toISOString().slice(0, 10), revisadas: (r.results || []).length, temas }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=1800", "access-control-allow-origin": "*" },
  });
}
