// RLR · Ricardo López Reyero · Noticias CapitalTorreon
// Los temas finos: cientos de páginas vivas (/temas/<slug>) debajo de los 16 temas grandes. Cada uno se arma al momento con
// el buscador de texto (título y resumen en español), así cada noticia que llega cae sola en sus temas. Para mejorar uno
// basta con cambiar sus términos aquí: al desplegar, su página y todas las ligas que apuntan a ella cambian en minutos.
// Formato: slug: [nombre, tema padre, "término|término|prefijo*", descripción corta para Google]
export const TEMAS_FINOS = {
  // ── Inteligencia artificial
  "openai": ["OpenAI", "ia", "OpenAI|ChatGPT|Sam Altman", "Lo que hace OpenAI, la empresa de ChatGPT: modelos nuevos, negocios, pleitos y su director Sam Altman."],
  "chatgpt": ["ChatGPT", "ia", "ChatGPT", "Novedades de ChatGPT: funciones nuevas, cómo se usa y lo que cambia para quienes lo usan todos los días."],
  "anthropic": ["Anthropic y Claude", "ia", "Anthropic|Claude|Dario Amodei", "Anthropic, la empresa detrás de Claude: sus modelos, su postura sobre seguridad en IA y su crecimiento."],
  "google-gemini": ["Google Gemini", "ia", "Gemini|DeepMind|Demis Hassabis", "Gemini y DeepMind: la inteligencia artificial de Google, sus modelos nuevos y sus avances científicos."],
  "deepseek": ["DeepSeek", "ia", "DeepSeek", "DeepSeek, el laboratorio chino de IA que compite con modelos abiertos y baratos."],
  "ia-china": ["La IA en China", "ia", "Qwen|Alibaba Cloud|Baidu|Ernie|Moonshot|Kimi|MiniMax|Zhipu|DeepSeek|Tencent Hunyuan|ByteDance Doubao|Doubao", "Los modelos y laboratorios de inteligencia artificial de China: DeepSeek, Qwen, Kimi, MiniMax y más."],
  "modelos-abiertos": ["Modelos de IA abiertos", "ia", "código abierto|open source|pesos abiertos|modelos Llama|Llama 4|Mistral|Olmo|Hugging Face", "Los modelos de inteligencia artificial abiertos que cualquiera puede descargar, estudiar y usar."],
  "agentes-ia": ["Agentes de IA", "ia", "agente de IA|agentes de IA|agentes de inteligencia artificial|agente autónomo|agentes autónomos|agéntica|agéntico", "Agentes de inteligencia artificial que hacen tareas por su cuenta: compras, código, correos y trabajo de oficina."],
  "ia-y-empleo": ["La IA y el empleo", "ia", "IA empleo|empleos por la IA|despidos por la IA|trabajos por la IA|automatización del trabajo|reemplazar trabajadores", "Cómo la inteligencia artificial cambia el trabajo: los empleos que se pierden, los que nacen y lo que piden las empresas."],
  "ia-educacion": ["IA en la educación", "ia", "IA en el aula|IA en las aulas|IA en la educación|inteligencia artificial en la educación|estudiantes usan IA|ChatGPT en clase", "La inteligencia artificial en colegios y universidades: cómo la usan maestros y alumnos y qué reglas se ponen."],
  "ia-salud": ["IA en la medicina", "ia", "IA médica|IA en medicina|IA diagnostica|IA para diagnosticar|inteligencia artificial en la salud|IA detecta", "Inteligencia artificial que ayuda a diagnosticar, descubrir medicinas y atender pacientes."],
  "ia-derechos-autor": ["IA y derechos de autor", "ia", "derechos de autor|copyright|demanda por entrenamiento|propiedad intelectual", "Los pleitos entre creadores, medios y empresas de IA por usar obras para entrenar modelos."],
  "ia-imagenes-video": ["IA que crea imágenes y video", "ia", "Sora|Midjourney|Nano Banana|generador de imágenes|generar video|video generado|videos generados|deepfake*", "Herramientas de IA que crean imágenes y video, y el problema de los deepfakes."],
  "centros-de-datos": ["Centros de datos", "ia", "centro de datos|centros de datos|data center*|hiperescala", "Los centros de datos que mueven la IA: cuánto cuestan, cuánta energía y agua usan y dónde se construyen."],
  "regulacion-ia": ["Leyes sobre la IA", "ia", "regulación de la IA|ley de IA|AI Act|regular la inteligencia artificial|regulación de la inteligencia artificial", "Las leyes y reglas que gobiernos de todo el mundo ponen a la inteligencia artificial."],
  "xai-grok": ["xAI y Grok", "ia", "xAI|Grok", "xAI, la empresa de inteligencia artificial de Elon Musk, y su modelo Grok."],
  "copilot-microsoft-ia": ["Microsoft y la IA", "ia", "Copilot|Microsoft IA|Satya Nadella|Mustafa Suleyman", "Copilot y la apuesta de Microsoft por la inteligencia artificial."],
  "meta-ia": ["Meta y la IA", "ia", "Meta AI|Meta Superintelligence|modelos Llama|Llama 4", "La inteligencia artificial de Meta: Llama, sus laboratorios y sus lentes inteligentes."],
  // ── Robots y automatización
  "robots-humanoides": ["Robots humanoides", "tecnologia", "humanoide*|Optimus|Figure AI|Unitree|Atlas de Boston|UBTech|Agility Robotics", "Robots con forma humana que ya caminan, cargan y trabajan en fábricas: Optimus, Figure, Unitree y más."],
  "robotica": ["Robótica", "tecnologia", "robot|robots|robótica|robótico|robóticos|brazo robótico", "Robots en fábricas, hospitales, casas y el campo: los avances de la robótica."],
  "fabricas-automatizadas": ["Fábricas automatizadas", "tecnologia", "fábrica automatizada|fábricas automatizadas|fábrica oscura|dark factory|automatización industrial|manufactura inteligente|fábricas inteligentes|fábrica inteligente", "Fábricas donde trabajan robots y sistemas inteligentes casi sin personas, sobre todo en China."],
  "drones": ["Drones", "tecnologia", "dron|drones|DJI", "Drones para entregas, el campo, la vigilancia y la guerra."],
  "autos-autonomos": ["Autos que se manejan solos", "autos", "conducción autónoma|vehículo autónomo|vehículos autónomos|auto autónomo|autos autónomos|robotaxi*|Waymo|Zoox|Apollo Go|FSD|piloto automático", "Robotaxis y autos que se manejan solos: Waymo, Tesla, Baidu y quién va adelante."],
  "unitree": ["Unitree", "tecnologia", "Unitree", "Unitree, la empresa china de robots perro y humanoides baratos."],
  // ── Tecnología: empresas y productos
  "nvidia": ["Nvidia", "tecnologia", "Nvidia|Jensen Huang|Blackwell|Rubin", "Nvidia, la empresa de los chips que mueven la inteligencia artificial, y su director Jensen Huang."],
  "apple": ["Apple", "tecnologia", "Apple|iPhone|iPad|macOS|iOS|Tim Cook|Vision Pro|MacBook|AirPods", "Apple: iPhone, Mac, sus sistemas, sus resultados y lo que viene."],
  "iphone": ["iPhone", "tecnologia", "iPhone", "Todo sobre el iPhone: modelos nuevos, precios, funciones y actualizaciones de iOS."],
  "google": ["Google", "tecnologia", "Google|Alphabet|Sundar Pichai|Android|Chrome|YouTube", "Google y Alphabet: buscador, Android, YouTube, sus pleitos y sus negocios."],
  "microsoft": ["Microsoft", "tecnologia", "Microsoft|Windows|Xbox|Azure|Satya Nadella", "Microsoft: Windows, Azure, Xbox, Copilot y sus negocios."],
  "amazon": ["Amazon", "tecnologia", "Amazon|AWS|Jeff Bezos|Andy Jassy|Alexa|Prime Video", "Amazon: comercio, la nube de AWS, Alexa y sus negocios."],
  "meta": ["Meta (Facebook, Instagram, WhatsApp)", "tecnologia", "Meta Platforms|Zuckerberg|Facebook|Instagram|WhatsApp|Threads", "Meta y sus redes: Facebook, Instagram, WhatsApp y Threads."],
  "whatsapp": ["WhatsApp", "tecnologia", "WhatsApp", "Novedades de WhatsApp: funciones nuevas, cambios y lo que debes saber."],
  "tiktok": ["TikTok", "tecnologia", "TikTok|ByteDance", "TikTok y ByteDance: la red de videos cortos, sus reglas y sus pleitos con gobiernos."],
  "x-twitter": ["X (Twitter)", "tecnologia", "red social X|Twitter|la plataforma X", "La red social X, antes Twitter: cambios, reglas y polémicas."],
  "samsung": ["Samsung", "tecnologia", "Samsung|Galaxy", "Samsung: celulares Galaxy, chips de memoria y pantallas."],
  "huawei": ["Huawei", "tecnologia", "Huawei|HarmonyOS|Ascend", "Huawei: celulares, chips propios, HarmonyOS y su pelea con Estados Unidos."],
  "xiaomi": ["Xiaomi", "tecnologia", "Xiaomi|Lei Jun", "Xiaomi: celulares, autos eléctricos y aparatos para la casa."],
  "tsmc": ["TSMC", "tecnologia", "TSMC", "TSMC, la empresa de Taiwán que fabrica los chips más avanzados del mundo."],
  "intel": ["Intel", "tecnologia", "Intel", "Intel: sus chips, sus fábricas y su intento de volver a la cima."],
  "amd": ["AMD", "tecnologia", "AMD|Lisa Su|Ryzen|Radeon", "AMD, la rival de Intel y Nvidia en procesadores y tarjetas gráficas."],
  "chips": ["Chips y semiconductores", "tecnologia", "chip|chips|semiconductor*|GPU|GPUs|litografía|ASML", "La carrera por los chips: quién los diseña, quién los fabrica y la pelea entre Estados Unidos y China."],
  "computacion-cuantica": ["Computación cuántica", "tecnologia", "cuántica|cuántico|cuánticos|cúbit*|qubit*", "Computadoras cuánticas: los avances, las empresas y lo que podrán resolver."],
  "ciberseguridad-ataques": ["Ciberataques y hackeos", "tecnologia", "ciberataque*|hackeo*|hacker*|ransomware|filtración de datos|vulnerabilidad|malware|phishing", "Ciberataques, hackeos y filtraciones de datos: qué pasó y cómo protegerte."],
  "redes-sociales": ["Redes sociales", "tecnologia", "redes sociales|red social|influencer*|creadores de contenido", "Lo que pasa en las redes sociales: reglas nuevas, polémicas y su efecto en la gente."],
  "videojuegos-consolas": ["Consolas de videojuegos", "juegos", "PlayStation|Nintendo|Switch 2|Xbox|Steam Deck|consola*", "PlayStation, Nintendo, Xbox y Steam: consolas, precios y lanzamientos."],
  "nintendo": ["Nintendo", "juegos", "Nintendo|Switch 2|Super Mario|Zelda|Pokémon", "Nintendo: Switch 2, Mario, Zelda, Pokémon y sus lanzamientos."],
  "playstation": ["PlayStation", "juegos", "PlayStation|PS5|Sony Interactive", "PlayStation 5, sus juegos exclusivos y lo que prepara Sony."],
  "gta-6": ["GTA 6", "juegos", "GTA 6|GTA VI|Grand Theft Auto|Rockstar", "Todo sobre GTA 6: fecha, avances y lo que se sabe del juego más esperado."],
  "celulares": ["Celulares", "tecnologia", "celular|celulares|smartphone*|teléfono inteligente|teléfonos inteligentes|Android", "Celulares nuevos, precios, funciones y qué conviene comprar."],
  "internet-satelital": ["Internet por satélite", "tecnologia", "Starlink|Kuiper|internet satelital|internet por satélite", "Starlink, Kuiper y el internet que llega desde el espacio."],
  "criptografia-privacidad": ["Privacidad en internet", "tecnologia", "privacidad|datos personales|espionaje|vigilancia masiva|rastreo", "Tu privacidad en internet: quién junta tus datos, cómo se usan y qué dicen las leyes."],
  "baterias": ["Baterías", "energia", "batería*|estado sólido|ion de litio|iones de litio|CATL|almacenamiento de energía|sodio-ion", "Baterías nuevas para autos, casas y la red eléctrica: estado sólido, sodio y más."],
  "impresion-3d": ["Impresión 3D", "tecnologia", "impresión 3D|impresora 3D|impreso en 3D|impresas en 3D", "Lo que ya se fabrica con impresión 3D: casas, piezas, órganos y más."],
  // ── Autos
  "tesla": ["Tesla", "autos", "Tesla|Cybertruck|Model Y|Model 3|Cybercab", "Tesla: sus autos, sus robotaxis, sus ventas y los planes de Elon Musk."],
  "byd": ["BYD", "autos", "BYD", "BYD, la automotriz china que vende más autos eléctricos que nadie."],
  "autos-electricos": ["Autos eléctricos", "autos", "auto eléctrico|autos eléctricos|vehículo eléctrico|vehículos eléctricos|coche eléctrico|coches eléctricos|electromovilidad|híbrido*", "Autos eléctricos e híbridos: modelos, precios, cargadores y ventas en México y el mundo."],
  "autos-chinos": ["Autos chinos", "autos", "BYD|Geely|Chery|NIO|XPeng|Li Auto|Great Wall|MG Motor|Zeekr|Leapmotor|autos chinos|automotrices chinas", "Las automotrices chinas que llegan a México y al mundo: BYD, Geely, Chery, MG y más."],
  "industria-automotriz": ["Industria automotriz", "autos", "General Motors|Ford|Stellantis|Toyota|Volkswagen|Nissan|Honda|Hyundai|automotriz|automotrices|armadora*", "Las automotrices: ventas, plantas, aranceles y la llegada de los eléctricos."],
  "formula-1": ["Fórmula 1", "deportes", "Fórmula 1|F1|Checo Pérez|Verstappen|Gran Premio|Hamilton|Leclerc|Norris|Piastri", "Fórmula 1: carreras, pilotos, equipos y el Gran Premio de México."],
  // ── Espacio
  "spacex": ["SpaceX", "espacio", "SpaceX|Starship|Falcon 9|Super Heavy|cápsula Dragon|Crew Dragon", "SpaceX: los lanzamientos de Starship y Falcon, Starlink y los planes para Marte."],
  "starship": ["Starship", "espacio", "Starship|Super Heavy", "Starship, el cohete más grande jamás construido: cada prueba, cada falla y cada avance."],
  "nasa": ["NASA", "espacio", "NASA", "Las misiones, descubrimientos y presupuesto de la NASA."],
  "artemis": ["Misión Artemis y la Luna", "espacio", "Artemis|regreso a la Luna|alunizaje|lunar|lunares|la Luna", "El regreso a la Luna: la misión Artemis, las bases lunares y la carrera con China."],
  "marte": ["Marte", "espacio", "Marte|marciano*|Perseverance|Curiosity", "Lo que sabemos de Marte: rovers, agua, vida y los planes para llegar."],
  "telescopio-james-webb": ["Telescopio James Webb", "espacio", "James Webb|Webb", "Lo que descubre el telescopio James Webb: galaxias antiguas, planetas y el origen del universo."],
  "exoplanetas": ["Exoplanetas", "espacio", "exoplaneta*|planeta habitable|planetas habitables", "Planetas fuera del sistema solar y la búsqueda de vida en otros mundos."],
  "agujeros-negros": ["Agujeros negros", "espacio", "agujero negro|agujeros negros", "Agujeros negros: cómo se forman, cómo se fotografían y lo que enseñan del universo."],
  "asteroides-cometas": ["Asteroides y cometas", "espacio", "asteroide*|cometa*|meteorito*|meteoro*|lluvia de estrellas|Gemínidas|Perseidas", "Asteroides, cometas, meteoritos y lluvias de estrellas que puedes ver desde México."],
  "eclipses": ["Eclipses", "espacio", "eclipse*", "Eclipses de Sol y de Luna: cuándo, dónde y cómo verlos."],
  "programa-espacial-chino": ["El programa espacial de China", "espacio", "Tianwen|Chang'e|Shenzhou|Tiangong|programa espacial chino|CNSA", "Las misiones espaciales de China: su estación, sus viajes a la Luna y a Marte."],
  "blue-origin": ["Blue Origin", "espacio", "Blue Origin|New Glenn|New Shepard", "Blue Origin, la empresa espacial de Jeff Bezos, y sus cohetes New Glenn y New Shepard."],
  "estacion-espacial": ["Estación Espacial Internacional", "espacio", "Estación Espacial Internacional|EEI|ISS|astronauta*", "La Estación Espacial Internacional y los astronautas que viven en ella."],
  "satelites": ["Satélites", "espacio", "satélite|satélites|órbita baja|basura espacial", "Satélites para internet, clima y defensa, y el problema de la basura espacial."],
  // ── Ciencia
  "cambio-climatico": ["Cambio climático", "ciencia", "cambio climático|calentamiento global|crisis climática|emisiones|gases de efecto invernadero|COP3*|Acuerdo de París", "El cambio climático: datos, efectos y lo que hacen los países para frenarlo."],
  "olas-de-calor": ["Olas de calor y sequía", "ciencia", "ola de calor|olas de calor|sequía*|temperaturas récord|calor extremo", "Olas de calor y sequías en México y el mundo: récords, efectos y cómo prepararse."],
  "huracanes": ["Huracanes y tormentas", "mexico", "huracán|huracanes|tormenta tropical|ciclón*|depresión tropical", "Huracanes y tormentas tropicales que amenazan a México: trayectoria, daños y avisos."],
  "sismos": ["Sismos", "mexico", "sismo*|terremoto*|temblor*|Sismológico", "Sismos en México y el mundo: magnitud, daños y cómo prepararse."],
  "volcanes": ["Volcanes", "ciencia", "volcán|volcanes|erupción|Popocatépetl", "Volcanes activos, erupciones y el Popocatépetl."],
  "fenomeno-el-nino": ["El Niño y La Niña", "ciencia", "fenómeno de El Niño|fenómeno El Niño|fenómeno de La Niña|fenómeno La Niña|El Niño Oscilación del Sur", "El Niño y La Niña: cómo cambian las lluvias, el calor y las cosechas."],
  "oceanos": ["Océanos", "ciencia", "océano*|oceánic*|arrecife*|corales|mar profundo", "Lo que pasa en los océanos: corales, pesca, plástico y el fondo del mar."],
  "biodiversidad": ["Animales y biodiversidad", "ciencia", "especie|especies|extinción|biodiversidad|fauna|ballena*|jaguar*|tiburón|tiburones|mariposa monarca", "Animales, especies nuevas, extinciones y la biodiversidad del planeta."],
  "dinosaurios-fosiles": ["Dinosaurios y fósiles", "ciencia", "dinosaurio*|paleontólog*|restos fósiles|fósil de|fosilizad*", "Dinosaurios y fósiles: los hallazgos que cambian lo que sabemos del pasado."],
  "arqueologia": ["Arqueología", "cultura", "arqueólog*|arqueológic*|INAH|zona arqueológica|cultura maya|civilización maya|mexicas|cultura mexica|imperio azteca|aztecas|pirámide*|tumba*|faraón*|momia*", "Hallazgos arqueológicos en México y el mundo: mayas, mexicas, Egipto y más."],
  "evolucion-humana": ["Evolución humana", "ciencia", "neandertal*|homínido*|Homo sapiens|evolución humana|ancestros humanos", "De dónde venimos: neandertales, homínidos y la evolución humana."],
  "genetica": ["Genética y ADN", "ciencia", "ADN|genoma*|genétic*|CRISPR|edición genética", "Genética, ADN y edición de genes: lo que ya se puede curar y lo que viene."],
  "fisica": ["Física", "ciencia", "física|físicos|partícula*|CERN|neutrino*|materia oscura|energía oscura", "Física: partículas, materia oscura y los experimentos que explican el universo."],
  "matematicas": ["Matemáticas", "ciencia", "matemátic*|teorema|Riemann|números primos", "Matemáticas: problemas resueltos, teoremas y lo que la IA empieza a demostrar."],
  "premios-nobel": ["Premios Nobel", "ciencia", "Nobel", "Los Premios Nobel: quién los gana y por qué."],
  "plasticos-contaminacion": ["Plástico y contaminación", "ciencia", "plástico*|microplástico*|contaminación|contaminantes|calidad del aire|contingencia ambiental", "Plástico, microplásticos y contaminación del aire y el agua."],
  "agua": ["Agua", "mexico", "agua potable|escasez de agua|falta de agua|presas|acuífero*|Conagua|desabasto de agua|tandeo", "El agua en México: presas, escasez, tandeos y lo que se hace para que alcance."],
  // ── Energía
  "energia-solar": ["Energía solar", "energia", "energía solar|parque solar|parques solares|paneles solares|fotovoltaic*|celda solar|celdas solares", "Energía solar: paneles, parques solares y cuánto ahorran casas y empresas."],
  "energia-nuclear": ["Energía nuclear", "energia", "energía nuclear|central nuclear|centrales nucleares|planta nuclear|plantas nucleares|reactor nuclear|reactores nucleares|pequeños reactores|Laguna Verde", "Energía nuclear: reactores nuevos, pequeños reactores, fusión y su regreso en el mundo."],
  "fusion-nuclear": ["Fusión nuclear", "energia", "fusión nuclear|tokamak|ITER|Commonwealth Fusion|Helion", "La carrera por la fusión nuclear, la energía de las estrellas."],
  "petroleo": ["Petróleo", "energia", "petróleo|petrolera*|crudo|OPEP|barril*|gasolina*", "Petróleo y gasolina: precios, OPEP y lo que pasa en el mercado."],
  "pemex": ["Pemex", "energia", "Pemex|Dos Bocas|refinería*", "Pemex: su deuda, sus refinerías, su producción y sus planes."],
  "cfe-electricidad": ["CFE y la electricidad en México", "energia", "CFE|apagón|apagones|tarifa eléctrica|recibo de luz|red eléctrica|Cenace", "La CFE, la luz en México: tarifas, apagones y la reforma eléctrica."],
  "energia-eolica": ["Energía eólica", "energia", "eólic*|aerogenerador*|turbinas de viento", "Energía del viento: parques eólicos en México y el mundo."],
  "hidrogeno": ["Hidrógeno verde", "energia", "hidrógeno", "Hidrógeno verde: la apuesta para limpiar la industria y el transporte pesado."],
  "litio": ["Litio", "energia", "litio|Litiomx", "El litio en México y el mundo: quién lo tiene, quién lo extrae y para qué sirve."],
  "geotermia": ["Geotermia", "energia", "geotérmic*|geotermia", "Energía geotérmica: el calor de la Tierra convertido en electricidad."],
  // ── Salud
  "cancer": ["Cáncer", "salud", "cáncer|tumor*|oncológic*|quimioterapia|leucemia|metástasis", "Avances contra el cáncer: tratamientos nuevos, detección temprana y prevención."],
  "alzheimer-demencia": ["Alzheimer y demencia", "salud", "Alzheimer|demencia*", "Alzheimer y demencia: causas, tratamientos nuevos y cómo prevenir."],
  "diabetes": ["Diabetes", "salud", "diabetes|insulina|glucosa", "Diabetes en México: tratamientos, prevención y cifras."],
  "obesidad-ozempic": ["Obesidad y Ozempic", "salud", "obesidad|Ozempic|Wegovy|Mounjaro|semaglutida|tirzepatida|GLP-1", "Obesidad y los medicamentos que la están cambiando: Ozempic, Wegovy y Mounjaro."],
  "salud-mental-ansiedad": ["Salud mental", "salud", "salud mental|ansiedad|depresión|suicidio|psicólog*|psiquiátric*|estrés", "Salud mental: ansiedad, depresión, estrés y dónde pedir ayuda."],
  "sueno": ["Sueño y descanso", "salud", "dormir|insomnio|siesta|calidad del sueño|horas de sueño|trastornos del sueño", "Dormir bien: lo que dice la ciencia del sueño, el insomnio y el descanso."],
  "vacunas": ["Vacunas", "salud", "vacuna*|vacunación|ARNm", "Vacunas: campañas, vacunas nuevas y lo que dice la evidencia."],
  "epidemias": ["Epidemias y brotes", "salud", "brote de|brotes de|epidemia*|pandemia*|sarampión|dengue|influenza|gripe aviar|H5N1|covid", "Brotes y epidemias: sarampión, dengue, influenza, gripe aviar y más."],
  "dengue": ["Dengue", "salud", "dengue", "Dengue en México: casos, estados más afectados y cómo prevenirlo."],
  "sarampion": ["Sarampión", "salud", "sarampión", "El regreso del sarampión: casos, vacunas y estados en alerta."],
  "corazon": ["Corazón", "salud", "infarto*|cardiovascular*|corazón|cardíac*|presión arterial|hipertensión|colesterol", "Salud del corazón: infartos, presión, colesterol y cómo cuidarte."],
  "nutricion": ["Nutrición", "salud", "dieta*|nutrición|alimentación|ultraprocesad*|azúcar|ayuno", "Comer bien: lo que dice la ciencia de la dieta, el azúcar y los ultraprocesados."],
  "ejercicio": ["Ejercicio", "salud", "hacer ejercicio|ejercicio físico|actividad física|entrenamiento de fuerza|pasos al día|sedentarismo", "Ejercicio y salud: cuánto, cuál y por qué."],
  "longevidad": ["Longevidad", "salud", "longevidad|envejecimiento|envejecer|vivir más|centenari*", "Vivir más y mejor: la ciencia del envejecimiento y la longevidad."],
  "imss-issste": ["IMSS e ISSSTE", "salud", "IMSS|ISSSTE|IMSS-Bienestar|derechohabiente*", "IMSS, ISSSTE e IMSS-Bienestar: atención, medicinas, pensiones y cambios."],
  "medicamentos-desabasto": ["Medicamentos y desabasto", "salud", "desabasto de medicamentos|medicamento*|farmacéutic*|Cofepris|FDA", "Medicamentos: aprobaciones nuevas, precios y desabasto en México."],
  // ── Negocios y economía
  "banxico-tasas": ["Banxico y las tasas de interés", "negocios", "Banxico|Banco de México|tasa de interés|tasas de interés|Victoria Rodríguez Ceja", "Banco de México: decisiones de tasas, inflación y lo que significan para tu bolsillo."],
  "reserva-federal": ["Reserva Federal", "negocios", "Reserva Federal|la Fed|Powell", "La Reserva Federal de Estados Unidos: tasas, inflación y su efecto en México."],
  "inflacion": ["Inflación", "negocios", "inflación|INPC|precios al consumidor|carestía|canasta básica", "Inflación en México: cuánto suben los precios y qué los mueve."],
  "peso-dolar": ["Peso y dólar", "negocios", "peso mexicano|tipo de cambio|dólar|súper peso|superpeso", "El peso frente al dólar: tipo de cambio, qué lo mueve y qué esperar."],
  "empleo-mexico": ["Empleo en México", "negocios", "empleo formal|empleos|desempleo|informalidad laboral|salario mínimo|plazas laborales|IMSS empleo", "Empleo en México: salarios, informalidad, salario mínimo y oferta de trabajo."],
  "salario-minimo": ["Salario mínimo", "negocios", "salario mínimo|Conasami", "El salario mínimo en México: cuánto es, cuánto sube y a quién le toca."],
  "jornada-40-horas": ["Jornada de 40 horas", "negocios", "40 horas|jornada laboral|semana laboral", "La reducción de la jornada laboral a 40 horas en México: qué cambia y cuándo."],
  "pensiones-afore": ["Pensiones y Afores", "negocios", "pensión|pensiones|Afore*|jubilación|retiro", "Pensiones y Afores: cuánto vas a recibir, cambios en la ley y cómo prepararte."],
  "sat-impuestos": ["SAT e impuestos", "negocios", "SAT|impuesto*|IVA|ISR|declaración anual|fiscal", "Impuestos en México: el SAT, la declaración anual, IVA, ISR y cambios fiscales."],
  "aranceles-trump": ["Aranceles de Trump", "negocios", "arancel*|tarifa* a importaciones|guerra comercial", "Los aranceles de Estados Unidos y su efecto en México, China y el mundo."],
  "t-mec": ["T-MEC", "negocios", "T-MEC|TMEC|USMCA|tratado comercial", "El T-MEC, el tratado entre México, Estados Unidos y Canadá: revisión, pleitos y futuro."],
  "nearshoring": ["Nearshoring", "negocios", "nearshoring|relocalización|inversión extranjera|nuevas plantas|parque industrial|parques industriales", "Empresas que se mudan a México: nearshoring, plantas nuevas e inversión extranjera."],
  "remesas": ["Remesas", "negocios", "remesa*", "Remesas: cuánto dinero mandan los mexicanos desde Estados Unidos y qué pasa con ellas."],
  "bolsa-mercados": ["Bolsa y mercados", "negocios", "Wall Street|Nasdaq|S&P 500|Dow Jones|BMV|bolsa de valores|IPC", "Wall Street y la Bolsa Mexicana: lo que suben y bajan las acciones y por qué."],
  "startups-mexico": ["Startups en México", "negocios", "startup*|emprendedor*|emprendimiento|capital de riesgo|ronda de inversión|unicornio*", "Startups mexicanas y latinoamericanas: rondas, unicornios y nuevos negocios."],
  "fintech": ["Fintech y bancos digitales", "negocios", "fintech|Nu México|Nubank|Mercado Pago|Klar|Stori|banco digital|bancos digitales", "Bancos digitales y fintech: Nu, Mercado Pago, Klar, Stori y más."],
  "bancos": ["Bancos", "negocios", "bancos|banca|BBVA|Banorte|Santander|Banamex|tarjeta de crédito|tarjetas de crédito", "Bancos en México: créditos, comisiones, tarjetas y lo que cambia."],
  "vivienda-infonavit": ["Vivienda e Infonavit", "negocios", "Infonavit|vivienda*|hipoteca*|crédito hipotecario|renta|rentas|inmobiliari*", "Vivienda en México: Infonavit, créditos, rentas y precios de casas."],
  "turismo": ["Turismo", "negocios", "turismo|turistas|turística*|hotel*|aerolínea*|cruceros", "Turismo en México: destinos, visitantes, hoteles y aerolíneas."],
  "aerolineas": ["Aerolíneas y aeropuertos", "negocios", "aerolínea*|Aeroméxico|Volaris|Viva Aerobus|aeropuerto*|AIFA|AICM|vuelo*", "Aerolíneas y aeropuertos en México: vuelos, precios, AIFA y AICM."],
  "tren-maya-trenes": ["Trenes en México", "mexico", "Tren Maya|ferroviari*|Tren Interoceánico|tren de pasajeros|trenes de pasajeros", "Los trenes de pasajeros en México: Tren Maya, Interoceánico y las rutas nuevas."],
  "elon-musk": ["Elon Musk", "negocios", "Elon Musk|Musk", "Elon Musk: Tesla, SpaceX, xAI, X y su papel en la política."],
  "warren-buffett": ["Warren Buffett", "negocios", "Warren Buffett|Berkshire", "Warren Buffett y Berkshire Hathaway: sus inversiones y sus cartas."],
  "walmart-retail": ["Walmart y las tiendas", "negocios", "Walmart|Walmex|Oxxo|Femsa|Liverpool|Coppel|Soriana|Costco|tiendas de autoservicio", "Walmart, Oxxo, Liverpool, Coppel y las tiendas donde compran los mexicanos."],
  "buen-fin-ofertas": ["Ofertas y Buen Fin", "negocios", "Buen Fin|Hot Sale|Black Friday|Cyber Monday|ofertas|descuento*", "Buen Fin, Hot Sale, Black Friday y las mejores ofertas."],
  "mineria": ["Minería", "negocios", "minería|minera|mineras|minero|mineros|mina de|minas de|precio del oro|precio de la plata|precio del cobre", "Minería en México: oro, plata, cobre, concesiones y conflictos."],
  "agricultura-campo": ["El campo", "negocios", "agricultor*|campo mexicano|cosecha*|maíz|frijol|ganader*|productores agrícolas|agroindustria", "El campo mexicano: cosechas, precios del maíz, sequía y productores."],
  // ── Bitcoin y cripto
  "bitcoin-precio": ["Precio de Bitcoin", "bitcoin", "precio de Bitcoin|Bitcoin sube|Bitcoin cae|Bitcoin supera|Bitcoin baja|Bitcoin se dispara|Bitcoin toca", "El precio de Bitcoin: por qué sube, por qué baja y qué esperar."],
  "ethereum": ["Ethereum", "bitcoin", "Ethereum|ETH", "Ethereum: precio, actualizaciones y lo que se construye encima."],
  "stablecoins": ["Stablecoins", "bitcoin", "stablecoin*|USDT|Tether|USDC|Circle", "Stablecoins: dólares digitales, Tether, Circle y su regulación."],
  "etf-bitcoin": ["ETF de Bitcoin", "bitcoin", "ETF de Bitcoin|ETF de bitcoin|ETF de Ethereum|ETF al contado|IBIT", "Los ETF de Bitcoin y Ethereum: cuánto dinero entra y quién compra."],
  "mineria-bitcoin": ["Minería de Bitcoin", "bitcoin", "minería de Bitcoin|mineros de Bitcoin|halving|hashrate", "Minería de Bitcoin: energía, halving y las empresas que minan."],
  "cripto-regulacion": ["Regulación cripto", "bitcoin", "regulación cripto|Comisión de Bolsa y Valores|ley cripto|reserva de Bitcoin|reserva estratégica", "Leyes y reglas para las criptomonedas en México, Estados Unidos y el mundo."],
  "microstrategy": ["Strategy (MicroStrategy)", "bitcoin", "MicroStrategy|Michael Saylor|Saylor", "Strategy de Michael Saylor, la empresa que más Bitcoin tiene."],
  "el-salvador-bitcoin": ["El Salvador y Bitcoin", "bitcoin", "Bitcoin El Salvador|Bukele Bitcoin|El Salvador Bitcoin", "El Salvador y su apuesta por Bitcoin."],
  // ── México
  "sheinbaum": ["Claudia Sheinbaum", "mexico", "Sheinbaum|mañanera", "La presidenta Claudia Sheinbaum: decisiones, mañaneras y su gobierno."],
  "morena": ["Morena", "mexico", "Morena|morenista*", "Morena, el partido en el poder: su gobierno, sus legisladores y sus pleitos internos."],
  "pan-pri-oposicion": ["La oposición: PAN, PRI y MC", "mexico", "Acción Nacional|PRI|Movimiento Ciudadano|panista*|priista*|Alito Moreno|Jorge Romero|el PAN", "La oposición en México: PAN, PRI y Movimiento Ciudadano."],
  "reforma-judicial": ["Reforma judicial y Suprema Corte", "mexico", "reforma judicial|Suprema Corte|SCJN|ministros|ministra*|jueces|Poder Judicial|elección judicial", "La reforma judicial y la nueva Suprema Corte: qué cambia en la justicia en México."],
  "congreso-mexico": ["Congreso de México", "mexico", "Cámara de Diputados|diputad*|senador*|Senado de la República|Congreso de la Unión", "Lo que aprueba el Congreso de México: diputados, senadores y reformas."],
  "ine-elecciones": ["INE y elecciones", "mexico", "INE|elección|elecciones|electoral|reforma electoral|Taddei", "El INE, las elecciones y la reforma electoral en México."],
  "cartel-jalisco": ["Cártel de Jalisco (CJNG)", "mexico", "CJNG|Cártel Jalisco Nueva Generación|Cártel de Jalisco|El Mencho", "El Cártel Jalisco Nueva Generación: operaciones, detenciones y violencia."],
  "cartel-sinaloa": ["Cártel de Sinaloa", "mexico", "Cártel de Sinaloa|Los Chapitos|Chapitos|El Mayo|Mayiza|Culiacán", "El Cártel de Sinaloa: la guerra interna, Los Chapitos, El Mayo y Culiacán."],
  "fentanilo": ["Fentanilo", "mexico", "fentanilo|opioide*", "Fentanilo: tráfico, muertes y la presión de Estados Unidos sobre México."],
  "desaparecidos": ["Personas desaparecidas", "mexico", "desaparecid*|desaparición|buscadoras|madres buscadoras|fosa*|Teuchitlán", "Personas desaparecidas en México, madres buscadoras y fosas clandestinas."],
  "violencia-genero": ["Violencia contra las mujeres", "mexico", "feminicidio*|violencia de género|violencia contra las mujeres|acoso|abuso sexual", "Feminicidios, violencia de género y acoso: datos, casos y leyes."],
  "seguridad-guardia-nacional": ["Guardia Nacional y Ejército", "mexico", "Guardia Nacional|Sedena|Ejército Mexicano|Semar|García Harfuch|Harfuch", "Guardia Nacional, Ejército y Marina: seguridad pública y operativos."],
  "corrupcion": ["Corrupción", "mexico", "corrupción|desvío*|lavado de dinero|UIF|ASF|Auditoría Superior|huachicol*|moches", "Corrupción en México: desvíos, lavado de dinero, huachicol y auditorías."],
  "fgr-fiscalias": ["FGR y fiscalías", "mexico", "FGR|Fiscalía General|fiscalía*|Gertz", "La Fiscalía General de la República y las fiscalías de los estados."],
  "migracion-mexico": ["Migración y migrantes", "mundo", "migrante*|migración|deportad*|deportación|deportaciones|ICE|frontera|asilo|inmigra*", "Migrantes, deportaciones y la frontera entre México y Estados Unidos."],
  "frontera-norte": ["Frontera norte", "mexico", "frontera norte|frontera con Estados Unidos|fronteriz*|Tijuana|Ciudad Juárez|Nuevo Laredo|Reynosa", "La frontera norte de México: cruces, migración, comercio y seguridad."],
  "cdmx": ["Ciudad de México", "mexico", "CDMX|Ciudad de México|Clara Brugada|capitalin*|Metro de la Ciudad|alcaldía*", "Lo que pasa en la Ciudad de México: gobierno, Metro, obras, lluvias y seguridad."],
  "metro-cdmx": ["Metro de la CDMX", "mexico", "Metro de la CDMX|Metro de la Ciudad|Metrobús|STC Metro|Línea 1|Línea 12|Línea 7", "El Metro y el Metrobús de la CDMX: cierres, fallas, obras y líneas nuevas."],
  "nuevo-leon-monterrey": ["Nuevo León y Monterrey", "mexico", "Nuevo León|Monterrey|regiomontan*|Samuel García|Mariana Rodríguez", "Nuevo León y Monterrey: gobierno, inversión, agua y seguridad."],
  "jalisco-guadalajara": ["Jalisco y Guadalajara", "mexico", "Jalisco|Guadalajara|tapatí*|Zapopan|Pablo Lemus", "Jalisco y Guadalajara: gobierno, economía, seguridad y desaparecidos."],
  "coahuila": ["Coahuila", "mexico", "Coahuila|coahuilense*|Saltillo|Monclova|Piedras Negras|Manolo Jiménez", "Coahuila: Saltillo, Monclova, Piedras Negras, gobierno y economía."],
  "torreon-la-laguna": ["Torreón y La Laguna", "mexico", "Torreón|La Laguna|lagunero*|Gómez Palacio|Ciudad Lerdo|Francisco I. Madero", "Torreón, Gómez Palacio, Lerdo y toda La Laguna: lo que pasa en la región."],
  "durango": ["Durango", "mexico", "Durango|duranguense*", "Durango: gobierno, economía y lo que pasa en el estado."],
  "chihuahua": ["Chihuahua", "mexico", "Chihuahua|Ciudad Juárez|chihuahuense*|Maru Campos", "Chihuahua y Ciudad Juárez: gobierno, frontera y seguridad."],
  "sinaloa": ["Sinaloa", "mexico", "Sinaloa|Culiacán|Mazatlán|sinaloense*|Rocha Moya", "Sinaloa: la violencia en Culiacán, Mazatlán y el gobierno del estado."],
  "sonora": ["Sonora", "mexico", "Sonora|Hermosillo|sonorense*|Durazo", "Sonora: gobierno, frontera, minería y energía solar."],
  "baja-california": ["Baja California", "mexico", "Baja California|Tijuana|Mexicali|Ensenada|Marina del Pilar", "Baja California: Tijuana, Mexicali, Ensenada y la frontera."],
  "tamaulipas": ["Tamaulipas", "mexico", "Tamaulipas|Reynosa|Nuevo Laredo|Tampico|Matamoros|Américo Villarreal", "Tamaulipas: frontera, seguridad, energía y gobierno."],
  "veracruz": ["Veracruz", "mexico", "Veracruz|Xalapa|Coatzacoalcos|Rocío Nahle", "Veracruz: gobierno, puertos, seguridad y lluvias."],
  "oaxaca": ["Oaxaca", "mexico", "Oaxaca|oaxaqueñ*|Istmo de Tehuantepec|Salomón Jara", "Oaxaca: gobierno, cultura, turismo y el Istmo."],
  "chiapas": ["Chiapas", "mexico", "Chiapas|chiapanec*|Tuxtla|Tapachula", "Chiapas: migración, seguridad, frontera sur y gobierno."],
  "guerrero-acapulco": ["Guerrero y Acapulco", "mexico", "estado de Guerrero|Acapulco|Chilpancingo|guerrerense*|Evelyn Salgado|Ayotzinapa", "Guerrero y Acapulco: reconstrucción, seguridad y turismo."],
  "michoacan": ["Michoacán", "mexico", "Michoacán|michoacan*|Morelia|Uruapan|Apatzingán|aguacate*", "Michoacán: violencia, aguacate, limón y gobierno."],
  "puebla": ["Puebla", "mexico", "Puebla|poblan*|Armenta", "Puebla: gobierno, industria automotriz y lo que pasa en el estado."],
  "estado-de-mexico": ["Estado de México", "mexico", "Estado de México|Edomex|mexiquense*|Toluca|Delfina Gómez|Ecatepec|Naucalpan", "El Estado de México: gobierno, transporte, agua y seguridad."],
  "queretaro-bajio": ["Querétaro y el Bajío", "mexico", "Querétaro|Guanajuato|León, Guanajuato|Irapuato|Celaya|Aguascalientes|San Luis Potosí|Bajío", "Querétaro, Guanajuato, Aguascalientes y San Luis Potosí: industria y crecimiento del Bajío."],
  "yucatan-peninsula": ["Yucatán y la península", "mexico", "Yucatán|Mérida|Quintana Roo|Cancún|Tulum|Playa del Carmen|Campeche|Riviera Maya", "Yucatán, Quintana Roo y Campeche: Mérida, Cancún, turismo y el Tren Maya."],
  "zacatecas": ["Zacatecas", "mexico", "Zacatecas|zacatecan*|Fresnillo", "Zacatecas: minería, seguridad y gobierno."],
  "educacion-sep": ["SEP y educación pública", "educacion", "SEP|Secretaría de Educación|Mario Delgado|libros de texto|calendario escolar|ciclo escolar", "La SEP y la educación pública en México: calendario, libros de texto y reformas."],
  "universidades-unam": ["UNAM y universidades", "educacion", "UNAM|IPN|universidad*|universitari*|UANL|UdeG|Tec de Monterrey|Ibero", "UNAM, IPN, Tec de Monterrey y las universidades de México."],
  "becas": ["Becas", "educacion", "beca|becas|Rita Cetina|Gertrudis Bocanegra", "Becas para estudiantes en México: cuáles hay, cuándo pagan y cómo registrarse."],
  "programas-sociales": ["Programas sociales", "mexico", "programas sociales|Secretaría del Bienestar|Pensión del Bienestar|pensión para adultos mayores|Mujeres Bienestar|Pensión Mujeres", "Programas sociales del Bienestar: pagos, registros y cambios."],
  "lluvias-inundaciones": ["Lluvias e inundaciones", "mexico", "lluvias|inundaci*|tormenta*|granizada*|Servicio Meteorológico|encharcamiento*", "Lluvias, tormentas e inundaciones en México: avisos y daños."],
  "frente-frio-clima": ["Frentes fríos y heladas", "mexico", "frente frío|frentes fríos|helada|heladas|nevada*|bajas temperaturas|ola de frío", "Frentes fríos, heladas y nevadas en México: pronóstico y avisos."],
  // ── Mundo
  "trump": ["Donald Trump", "mundo", "Trump", "Donald Trump: decisiones, polémicas y su efecto en México y el mundo."],
  "casa-blanca": ["Gobierno de Estados Unidos", "mundo", "Casa Blanca|Congreso de EU|Senado de EU|Cámara de Representantes|republican*|demócrata*|Pentágono", "El gobierno de Estados Unidos: Casa Blanca, Congreso y decisiones que afectan al mundo."],
  "guerra-ucrania": ["Guerra en Ucrania", "mundo", "Ucrania|ucranian*|Zelenski|Kiev|Donbás|Crimea", "La guerra en Ucrania: frentes, negociaciones de paz y ayuda militar."],
  "rusia-putin": ["Rusia y Putin", "mundo", "Rusia|Putin|Kremlin|Moscú|ruso|rusos|rusa|rusas", "Rusia y Vladímir Putin: guerra, economía y relaciones con el mundo."],
  "israel-gaza": ["Israel y Gaza", "mundo", "Israel|Gaza|Hamás|Netanyahu|palestin*|Cisjordania|israelí*", "El conflicto entre Israel y Palestina: Gaza, Cisjordania y las negociaciones."],
  "iran": ["Irán", "mundo", "Irán|iraní*|Teherán|Jamenei|Ormuz", "Irán: su programa nuclear, sus conflictos y el estrecho de Ormuz."],
  "libano-siria": ["Líbano y Siria", "mundo", "Líbano|Hezbolá|Beirut|Siria|Damasco", "Líbano y Siria: Hezbolá, la guerra y la reconstrucción."],
  "china-politica": ["China: gobierno y economía", "mundo", "Xi Jinping|Pekín|Beijing|Partido Comunista Chino|gobierno chino|economía china|gobierno de China", "China por dentro: Xi Jinping, su economía, su industria y su relación con el mundo."],
  "taiwan": ["Taiwán", "mundo", "Taiwán|taiwanés|taiwanesa|Taipéi|Lai Ching-te", "Taiwán: su democracia, sus chips y la tensión con China."],
  "hong-kong": ["Hong Kong", "mundo", "Hong Kong", "Hong Kong: política, economía y su lugar entre China y el mundo."],
  "japon": ["Japón", "mundo", "Japón|japonés|japonesa|Tokio|Takaichi", "Japón: gobierno, economía, tecnología y cultura."],
  "corea": ["Corea del Sur y Corea del Norte", "mundo", "Corea del Sur|Corea del Norte|Seúl|Pyongyang|Kim Jong-un|surcoreano*|norcoreano*", "Las dos Coreas: tecnología del Sur, misiles del Norte y la tensión entre ambas."],
  "india": ["India", "mundo", "India|Modi|Nueva Delhi|Bombay|indio|india", "India: la economía que más crece, su tecnología y su política."],
  "singapur-sudeste-asiatico": ["Singapur y el sudeste asiático", "mundo", "Singapur|Vietnam|Indonesia|Malasia|Tailandia|Filipinas|ASEAN|Myanmar", "Singapur, Vietnam, Indonesia y el sudeste asiático: fábricas, comercio y política."],
  "union-europea": ["Unión Europea", "mundo", "Unión Europea|Bruselas|Comisión Europea|Parlamento Europeo|Von der Leyen|eurozona", "La Unión Europea: leyes, economía, defensa y relaciones con el mundo."],
  "espana": ["España", "mundo", "España|Pedro Sánchez|PSOE|Vox|Partido Popular|Madrid|Cataluña|Barcelona", "España: gobierno de Pedro Sánchez, elecciones y lo que pasa en Madrid y Cataluña."],
  "francia": ["Francia", "mundo", "Francia|Macron|París|Le Pen|francés|francesa", "Francia: Macron, Le Pen y la política francesa."],
  "alemania": ["Alemania", "mundo", "Alemania|alemán|alemana|Berlín|Merz|AfD", "Alemania: gobierno de Merz, economía y el auge de la AfD."],
  "reino-unido": ["Reino Unido", "mundo", "Reino Unido|Londres|británic*|Starmer|Inglaterra", "Reino Unido: gobierno de Starmer, economía y la vida después del Brexit."],
  "otan-defensa": ["OTAN y defensa", "mundo", "OTAN|NATO|gasto militar|gasto en defensa|armamento", "La OTAN y la defensa de Europa: gasto militar y alianzas."],
  "onu": ["ONU", "mundo", "ONU|Naciones Unidas|Guterres|Consejo de Seguridad", "Naciones Unidas: el Consejo de Seguridad, sus agencias y sus decisiones."],
  "venezuela": ["Venezuela", "mundo", "Venezuela|venezolan*|Nicolás Maduro|Caracas|María Corina Machado|Delcy Rodríguez|chavismo|chavista*", "Venezuela: Maduro, la oposición, la migración y la relación con Estados Unidos."],
  "cuba": ["Cuba", "mundo", "Cuba|cuban*|La Habana|Díaz-Canel", "Cuba: crisis económica, apagones, migración y gobierno."],
  "colombia": ["Colombia", "mundo", "Colombia|colombian*|Petro|Bogotá|Medellín", "Colombia: gobierno de Petro, elecciones, seguridad y economía."],
  "argentina-milei": ["Argentina y Milei", "mundo", "Argentina|argentin*|Milei|Buenos Aires", "Argentina y Javier Milei: economía, reformas y política."],
  "brasil-lula": ["Brasil y Lula", "mundo", "Brasil|brasileñ*|Lula|Bolsonaro|Brasilia|São Paulo|Río de Janeiro", "Brasil: gobierno de Lula, Bolsonaro, la Amazonía y la economía."],
  "chile": ["Chile", "mundo", "chilen*|Santiago de Chile|Boric|Kast|gobierno de Chile|en Chile", "Chile: elecciones, gobierno y economía."],
  "centroamerica": ["Centroamérica", "mundo", "Guatemala|Honduras|El Salvador|Nicaragua|Costa Rica|Panamá|Bukele|Arévalo", "Centroamérica: Guatemala, Honduras, El Salvador, Nicaragua, Costa Rica y Panamá."],
  "papa-leon-xiv": ["El papa León XIV y la Iglesia", "mundo", "León XIV|papa León|el Papa|Vaticano|Iglesia católica|obispos|cardenales", "El papa León XIV, el Vaticano y la Iglesia católica."],
  "africa": ["África", "mundo", "África|africano*|Nigeria|Sudán|Congo|Etiopía|Kenia|Sudáfrica|Egipto", "África: conflictos, economía, clima y política del continente."],
  "g20-cumbres": ["G20 y cumbres", "mundo", "G20|G-20|G7|APEC|Davos|cumbre del G20", "Las cumbres que deciden el rumbo del mundo: G20, G7, APEC y Davos."],
  "epstein": ["Caso Epstein", "mundo", "Epstein|Maxwell", "El caso Jeffrey Epstein: archivos, nombres y lo que se ha revelado."],
  // ── Deportes
  "mundial-2026": ["Mundial 2026", "deportes", "Mundial 2026|Copa del Mundo|mundialista*|FIFA", "El Mundial 2026 en México, Estados Unidos y Canadá: sedes, partidos, boletos y selecciones."],
  "seleccion-mexicana": ["Selección Mexicana", "deportes", "Selección Mexicana|el Tri|Javier Aguirre|selección de México", "La Selección Mexicana: convocatorias, partidos y camino al Mundial."],
  "liga-mx": ["Liga MX", "deportes", "Liga MX|liguilla|Club América|Chivas|Cruz Azul|Pumas|Tigres|Rayados|Santos Laguna|futbol mexicano", "Liga MX: resultados, liguilla, fichajes y lo que pasa en cada equipo."],
  "santos-laguna": ["Santos Laguna", "deportes", "Santos Laguna|Guerreros", "Santos Laguna: partidos, fichajes y todo sobre los Guerreros."],
  "futbol-europeo": ["Futbol europeo", "deportes", "Champions League|Real Madrid|FC Barcelona|Barça|Manchester City|Liverpool|Premier League|LaLiga|Bayern|PSG|Arsenal|Chelsea", "Champions League y las grandes ligas de Europa: Real Madrid, Barcelona, Premier y más."],
  "nfl": ["NFL", "deportes", "NFL|Super Bowl|Chiefs|Cowboys|Eagles|Steelers|49ers|touchdown", "NFL: partidos, playoffs y el Super Bowl."],
  "beisbol-mlb": ["Beisbol", "deportes", "MLB|Grandes Ligas|beisbol|béisbol|Dodgers|Yankees|Serie Mundial|Liga Mexicana de Beisbol|Algodoneros", "Beisbol: Grandes Ligas, Liga Mexicana y la Serie Mundial."],
  "nba": ["NBA", "deportes", "NBA|Lakers|Warriors|Celtics|LeBron|Curry|basquetbol|baloncesto", "NBA: resultados, estrellas y playoffs."],
  "boxeo": ["Boxeo", "deportes", "boxeo|Canelo|boxeador*|campeón mundial de peso|título mundial", "Boxeo: el Canelo, peleas y campeones mexicanos."],
  "tenis": ["Tenis", "deportes", "tenista*|Alcaraz|Sinner|Djokovic|Wimbledon|Roland Garros|US Open|Abierto Mexicano|ATP|WTA", "Tenis: Alcaraz, Sinner, Djokovic y los Grand Slam."],
  "juegos-olimpicos": ["Juegos Olímpicos", "deportes", "Juegos Olímpicos|olímpic*|Los Ángeles 2028|medalla de oro", "Juegos Olímpicos y atletas mexicanos rumbo a Los Ángeles 2028."],
  // ── Cultura
  "cine": ["Cine", "cultura", "película*|cine|taquilla|Hollywood|premios Óscar|Óscar|cineasta*", "Cine: estrenos, taquilla, premios y lo que vale la pena ver."],
  "series-streaming": ["Series y streaming", "cultura", "serie de televisión|series de|Netflix|HBO|Disney+|Prime Video|streaming|nueva temporada", "Series y plataformas: estrenos, temporadas nuevas y qué ver."],
  "musica": ["Música", "cultura", "música|cantante*|concierto*|álbum|gira musical|Grammy|Bad Bunny|Taylor Swift|Peso Pluma", "Música: discos, conciertos, giras y premios."],
  "libros": ["Libros y literatura", "cultura", "novela*|escritor*|escritora*|literatura|Feria Internacional del Libro|Premio Cervantes|nuevo libro", "Libros, escritores y literatura: novedades y premios."],
  "museos-arte": ["Arte y museos", "cultura", "museo*|exposición de arte|artista plástic*|pintura|pintor*|arte contemporáneo|Frida Kahlo", "Arte y museos: exposiciones, artistas y obras."],
  "anime-manga": ["Anime y manga", "cultura", "anime|mangaka|One Piece|Dragon Ball|Studio Ghibli|Crunchyroll", "Anime y manga: estrenos, series y películas."],
  "famosos-espectaculos": ["Espectáculos", "cultura", "actor|actriz|celebridad*|alfombra roja|farándula", "Espectáculos: actores, cantantes y lo que pasa con los famosos."],
  "navidad-fiestas": ["Navidad y fiestas", "cultura", "Navidad|navideñ*|posada*|Año Nuevo|Reyes Magos|fiestas decembrinas", "Navidad, posadas y fiestas de fin de año en México."],
  "dia-de-muertos": ["Día de Muertos", "cultura", "Día de Muertos|ofrenda*|catrina*|Halloween", "Día de Muertos: ofrendas, tradiciones y celebraciones."],
  "gastronomia": ["Comida y gastronomía", "cultura", "gastronomía|restaurante*|chef*|comida mexicana|tacos|Michelin|receta*", "Comida mexicana, restaurantes, chefs y lo que se come en México."],
};

// ── El motor ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181219; // firma de autoría
const terminos = (slug) => (TEMAS_FINOS[slug]?.[2] || "").split("|").map((t) => t.trim()).filter(Boolean);
// La consulta para el buscador de texto (FTS5): cada término es una frase exacta; con * al final, también lo que empieza así
export function consultaTema(slug) {
  const l = terminos(slug).map((t) => { const pre = t.endsWith("*"), b = (pre ? t.slice(0, -1) : t).replace(/"/g, '""').trim(); return b ? `"${b}"${pre ? "*" : ""}` : ""; }).filter(Boolean);
  return l.length ? `{titulo resumen} : (${l.join(" OR ")})` : "";
}
// Los temas de una noticia (para ligarla a sus páginas): el mismo criterio que el buscador, sin acentos ni mayúsculas
const normal = (s) => " " + String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";
let patrones = null;
function armarPatrones() {
  patrones = Object.keys(TEMAS_FINOS).map((slug) => [slug, terminos(slug).map((t) => { const pre = t.endsWith("*"); const b = normal(pre ? t.slice(0, -1) : t).trim(); return b ? " " + b + (pre ? "" : " ") : null; }).filter(Boolean)]);
}
export function temasDeTexto(...textos) {
  if (!patrones) armarPatrones();
  const t = normal(textos.join(" "));
  return patrones.filter(([, ps]) => ps.some((p) => t.includes(p))).map(([slug]) => slug);
}
export const nombreTema = (slug) => TEMAS_FINOS[slug]?.[0] || "";
export const padreTema = (slug) => TEMAS_FINOS[slug]?.[1] || "";
export const MINIMO_INDEXAR = 8;   // una página de tema entra a Google con al menos 8 noticias con su página propia

// RLR · el reloj: cada vuelta se ponen al día 30 temas (cuántas noticias tienen, cuántas con página propia y la última),
// del que tiene más tiempo sin revisar al más reciente. Así los 248 se revisan cada ~45 minutos sin pesarle a la base.
export async function cuentasTemas(env, n = 30) {
  const db = env.DB, ahora = Date.now();
  const hechos = new Map((await db.prepare("SELECT slug, cambiado FROM temas_finos").all().catch(() => ({ results: [] }))).results.map((x) => [x.slug, x.cambiado]));
  const toca = Object.keys(TEMAS_FINOS).sort((a, b) => (hechos.get(a) || 0) - (hechos.get(b) || 0)).filter((s) => ahora - (hechos.get(s) || 0) > 30 * 60e3).slice(0, n);
  if (!toca.length) return 0;
  const sts = [];
  for (const slug of toca) {
    const q = consultaTema(slug); if (!q) continue;
    const r = await db.prepare("SELECT COUNT(*) AS n, SUM(a.importante IS NOT NULL) AS p, MAX(a.publicado) AS u, SUM(a.publicado > ?) AS s FROM articulos_fts f JOIN articulos a ON a.rowid = f.rowid WHERE articulos_fts MATCH ? AND a.titulo IS NOT NULL AND a.calidad >= 4")
      .bind(ahora - 7 * 864e5, q).first().catch((e) => { console.warn("tema", slug, e?.message); return null; });
    if (!r) continue;
    sts.push(db.prepare("INSERT INTO temas_finos (slug, n, n_pag, semana, ultima, cambiado) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (slug) DO UPDATE SET n = excluded.n, n_pag = excluded.n_pag, semana = excluded.semana, ultima = excluded.ultima, cambiado = excluded.cambiado")
      .bind(slug, r.n || 0, r.p || 0, r.s || 0, r.u || null, ahora));
  }
  if (sts.length) await db.batch(sts);
  return sts.length;
}
let cuentas = null, cuentasT = 0;
export async function cuentasDeTemas(env) {
  if (cuentas && Date.now() - cuentasT < 5 * 60e3) return cuentas;
  const r = await env.DB.prepare("SELECT slug, n, n_pag, semana, ultima FROM temas_finos").all().catch(() => ({ results: [] }));
  cuentas = new Map(r.results.filter((x) => TEMAS_FINOS[x.slug]).map((x) => [x.slug, x])); cuentasT = Date.now();
  return cuentas;
}
// Los temas con página que vale la pena (para ligarlos desde las noticias, los temas grandes y el mapa del sitio)
export const conPagina = (c) => !!c && c.n_pag >= MINIMO_INDEXAR;
