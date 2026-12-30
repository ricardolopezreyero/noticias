// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Top 2026 (/2026): las 10 noticias del año que hay que saber y, cerradas abajo, las otras 90 de las cien.
// Y Coahuila 2026 (/coahuila-2026): las 10 del estado, con la misma forma.
// Escogidas a mano entre más de mil: a cuánta gente le cambiaron la vida y cuánto pesan para 2027. Los datos son los de la fecha
// AL_DIA, no los del primer día. Cada una lleva su foto y sus fuentes: las notas de aquí y, cuando hace falta, una de afuera.
// ─────────────────────────────────────────────────────────────────────────────
import { pagina, esc, cabeceras, BASE, INDEXAR, COLUMNAS, ligaNoticia, nombreMedio, fechaDia, mandar, ACCIONES_JS } from "./sitios.js";

const _RLR = "Ricardo López Reyero";
const filas = (q) => q.all().then((r) => r.results);
const MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");

// f: la nota de la foto · n: las notas de aquí que lo cuentan · x: fuentes de afuera
const DIEZ = [
  { d: "2026-02-28", t: "Estados Unidos e Israel entran en guerra con Irán, y se cierra el estrecho de Ormuz", f: "9d18e584fa941d5829", n: ["9d18e584fa941d5829"], x: [["CNBC", "https://www.cnbc.com/2026/12/28/oil-price-today-wti-brent-hormuz.html"], ["Wikipedia", "https://en.wikipedia.org/wiki/2026_Strait_of_Hormuz_crisis"]],
    q: "Los bombardeos empezaron el 28 de febrero y mataron al líder supremo de Irán, Alí Jamenei. Irán respondió con misiles y cerró el paso por donde salía una cuarta parte del petróleo que viaja por mar. Hubo treguas en abril y en junio, pero se rompieron en julio.",
    p: "El barril pasó de unos 72 dólares a 126 y encareció la vida en todo el mundo. Hoy ronda los 90, los barcos siguen bajo ataque y no hay tregua." },
  { d: "2026-01-03", t: "Estados Unidos captura a Nicolás Maduro en Caracas", f: "f6d83a5073b5a09970", n: ["f6d83a5073b5a09970", "a934efb1271a574365"], x: [["UPI", "https://www.upi.com/Top_News/US/2026/12/18/2026-review-trump-ice-epstein-midterms-maduro/4081797269782"]],
    q: "En la madrugada del 3 de enero, fuerzas estadounidenses bombardearon Caracas y se llevaron al presidente de Venezuela y a su esposa, Cilia Flores, a Nueva York. Murieron unas 80 personas. Los dos se declararon no culpables de narcotráfico.",
    p: "Una potencia sacó por la fuerza al presidente de otro país. Delcy Rodríguez quedó como presidenta interina, y hoy Washington maneja buena parte del dinero del petróleo venezolano." },
  { d: "2026-12-28", t: "Estados Unidos bombardea La Habana y Cuba rompe relaciones", f: "b35aa31232bfb374e7", n: ["f7e30e3c9941f7a47a", "07f1da5467555989ca", "907c155385bbf1f523"],
    q: "Aviones F-35 atacaron con 32 bombas un astillero en el puerto de La Habana. Trump dijo que ahí había drones y misiles que amenazaban a su país; Cuba lo niega y varios expertos lo dudan. El gobierno cubano reportó un herido y dará un plazo para que salgan los diplomáticos estadounidenses.",
    p: "Es el choque más directo entre los dos países desde Bahía de Cochinos, en 1961. Acaba de pasar: los datos todavía pueden cambiar." },
  { d: "2026-11-20", t: "La inteligencia artificial llega a los grandes problemas de las matemáticas", f: "d678673f82769ab318", n: ["1ea596182d04d8e1da", "e1c41cfbd6e9dad00c", "d678673f82769ab318"], x: [["Science", "https://www.science.org/content/article/breakthrough-2026"], ["King's College London", "https://www.kcl.ac.uk/news/openais-navier-stokes-proof-called-into-question"]],
    q: "Un matemático que trabaja en Anthropic presentó una prueba de la hipótesis de Riemann, abierta desde 1859, hecha con la IA Claude. Un programa la dio por correcta, pero nadie la ha podido entender completa. Otra prueba, la que OpenAI anunció en septiembre, sigue en duda.",
    p: "La revista Science lo nombró el avance del año. La pregunta para 2027 es qué hacer cuando una máquina responde algo que las personas aún no pueden explicar." },
  { d: "2026-06-24", t: "Dos terremotos seguidos destruyen el norte de Venezuela", f: "808b052f9044166bcc", n: ["808b052f9044166bcc", "215dc59fb2ab59d7c6", "eddd977ed3ab77380c"],
    q: "Fueron de magnitud 7.2 y 7.5, con 30 segundos entre uno y otro. La Guaira fue lo más dañado. La cifra oficial se quedó en poco más de 6,500 muertos desde agosto; un estudio de diciembre calcula cerca de 34,800.",
    p: "Es el terremoto con más muertos en la historia de Venezuela. Seis meses después, muchas familias siguen buscando a los suyos." },
  { d: "2026-11-03", t: "Los demócratas ganan las dos cámaras del Congreso de Estados Unidos", f: "0f19418963a4d2bd7a", n: ["1e29909d638336bbec", "0f19418963a4d2bd7a"], x: [["UPI", "https://www.upi.com/Top_News/US/2026/12/18/2026-review-trump-ice-epstein-midterms-maduro/4081797269782"]],
    q: "En las elecciones intermedias le quitaron a los republicanos la Cámara de Representantes y el Senado. En votos para la Cámara, fue la mayor ventaja de un partido desde 1974.",
    p: "Desde el 3 de enero, Trump gobierna con un Congreso en contra, que puede frenarle dinero, guerras y nombramientos." },
  { d: "2026-05-16", t: "El ébola se vuelve emergencia mundial", f: "83b07ddcbf7a4284f7", n: ["d3698ee7eb0a743005", "83b07ddcbf7a4284f7", "bcdb12ed71a14e85a2"],
    q: "La Organización Mundial de la Salud declaró la emergencia el 16 de mayo por un brote en la República Democrática del Congo. A finales de diciembre iban más de 14,000 casos confirmados y 7,066 muertes.",
    p: "Es de un tipo poco común, el Bundibugyo, que no tiene vacuna ni tratamiento aprobados. Ya se prueban dos vacunas, pero la guerra en la zona complica todo." },
  { d: "2026-02-22", t: "Muere El Mencho, el hombre más buscado de México", f: "c8e8a49333fefe10e6", n: ["5754918bb059d45789", "c8e8a49333fefe10e6", "edc81b4ea77ea83829"],
    q: "Nemesio Oseguera, líder del Cártel Jalisco Nueva Generación, murió tras un operativo militar en Tapalpa, Jalisco. El cártel respondió con bloqueos e incendios en varios estados. Murieron al menos 25 guardias nacionales.",
    p: "Cayó el jefe del cártel más poderoso del país, y se vio hasta dónde puede responder. En abril detuvieron en Nayarit a su siguiente líder." },
  { d: "2026-04-01", t: "Cuatro astronautas le dan la vuelta a la Luna", f: "f68c7c2950295b6ab5", n: ["4651b7b80d8c5a0c88", "d69ebf5aeeececdf3b"],
    q: "La misión Artemis II de la NASA despegó el 1 de abril y duró unos diez días. Llegó a 406,771 kilómetros de la Tierra, lo más lejos que ha estado una persona.",
    p: "Nadie iba a la Luna desde 1972. Por primera vez fueron una mujer, un astronauta negro y uno que no es de Estados Unidos." },
  { d: "2026-07-19", t: "España gana el Mundial que empezó en México", f: "f3b670b797a98fbe08", n: ["727e112c28d7db2fc3", "f3b670b797a98fbe08"], x: [["Wikipedia", "https://en.wikipedia.org/wiki/2026_FIFA_World_Cup"]],
    q: "Fue el primero con 48 selecciones y con tres países de sede: México, Estados Unidos y Canadá. España le ganó 1-0 a Argentina en tiempo extra, con gol de Ferran Torres.",
    p: "México es el primer país que ha recibido tres Mundiales, y ganó su primer partido de eliminación directa desde 1986. Fueron casi 7 millones de personas a los estadios, un récord." },
];

// Las otras 90 de las cien, en orden: [mes-día, la nota, cómo se dice aquí]
const OTRAS = [
  ["01-01", "df9b7b69a183eda9d8", "Una explosión y un incendio en un bar de Crans-Montana dejan 40 muertos"],
  ["01-02", "ac09309424c33b7a8a", "BYD supera a Tesla como el mayor fabricante mundial de autos eléctricos"],
  ["01-07", "3aec2e603c688ac4db", "Un agente de inmigración de Estados Unidos mata a tiros a una mujer de 37 años en Minneapolis"],
  ["01-09", "f701abc89120f7083c", "Rusia lanza un misil Oreshnik contra Lviv, en el oeste de Ucrania"],
  ["01-13", "b342428a81776461fe", "Una ONG reporta al menos 2.000 muertos en las protestas en Irán"],
  ["01-17", "754fa17e3b1c002aac", "La Unión Europea y el Mercosur firman su acuerdo de libre comercio"],
  ["01-17", "b704e3051e6e099042", "Entra en vigor el Tratado de Alta Mar en 60 países de la ONU"],
  ["01-18", "af29d417c8bd6cea25", "Dos trenes de alta velocidad descarrilan en Adamuz, España, y dejan decenas de muertos"],
  ["01-21", "4056f4f802dfe4edf5", "Trump cancela aranceles a ocho países europeos tras un acuerdo con la OTAN sobre Groenlandia"],
  ["01-22", "39c669d9723fcfe543", "Estados Unidos sale de la OMS y se convierte en el primer país miembro en abandonarla"],
  ["01-26", "edcfc9a53165df8608", "Israel recupera los restos del último rehén israelí en la Franja de Gaza"],
  ["01-27", "8fef615824ffb6834a", "La Unión Europea e India firman un acuerdo de libre comercio"],
  ["01-30", "4168e1f16182b9627e", "El Departamento de Justicia de Estados Unidos publica más de 3 millones de documentos sobre Epstein"],
  ["02-05", "abb74946491152d51d", "Expira el tratado New START, último acuerdo de limitación de armas nucleares estratégicas entre Rusia y Estados Unidos"],
  ["02-09", "2380abf5b450e8eb3f", "Jimmy Lai es condenado a 20 años de prisión en Hong Kong por violar la ley de seguridad nacional"],
  ["02-12", "71420c4879fac0896e", "Trump revoca la base legal de la regulación climática federal en Estados Unidos"],
  ["02-14", "91c9ee2326972538db", "Cinco países concluyen que Navalny murió en prisión tras ser envenenado con epibatidina"],
  ["02-19", "ecc352d75d3c65d115", "Policía británica arresta al príncipe Andrés por su vínculo con Jeffrey Epstein"],
  ["02-19", "2ce496027b6359dd27", "Expresidente surcoreano Yoon Suk Yeol es condenado a cadena perpetua"],
  ["02-20", "b15025da9381a3063a", "Corte Suprema de Estados Unidos limita los aranceles presidenciales"],
  ["02-22", "9e475c5f2821a1196a", "Los Juegos Olímpicos de Invierno 2026 cierran con Noruega al frente del medallero"],
  ["02-27", "3aa0d2436c7f0a4812", "Pakistán bombardea Kabul y declara una guerra abierta con Afganistán"],
  ["03-03", "508f4579d15df72bb0", "Israel lanza una ofensiva terrestre en Líbano tras ataques de Hezbolá"],
  ["03-08", "f991aca98c529b6355", "Mojtaba Khamenei es elegido nuevo líder supremo de Irán"],
  ["03-16", "9c429ae1370b6e18d9", "Afganistán acusa a Pakistán de bombardear un centro de rehabilitación en Kabul con más de 400 muertos"],
  ["04-01", "8dbc637bfa7490e3c5", "Fábrica china produce un robot humanoide cada 30 minutos y apunta a 10,000 al año"],
  ["04-12", "a9c17a66aac09900d7", "Péter Magyar gana las elecciones en Hungría y Orbán concede la derrota"],
  ["04-20", "98d6ff5bbcd25902bf", "Tim Cook dejará la dirección de Apple y John Ternus asumirá el cargo el 1 de septiembre"],
  ["04-28", "933f40cfbff064c8c1", "Emiratos Árabes Unidos anuncia su salida de la OPEP y la OPEP+"],
  ["04-29", "cb9b70eb13a39c8c68", "Estados Unidos acusa al gobernador de Sinaloa, Rubén Rocha Moya, de narcotráfico y tráfico de armas"],
  ["05-14", "c71a89c861131b1355", "Xi Jinping y Donald Trump se reúnen en Pekín con empresarios de ambos países"],
  ["05-15", "bbb2d9d024f1b16d57", "La clasificación IPC advierte que 19.5 millones de personas pasan hambre en Sudán"],
  ["05-22", "1c6adfdd1036369000", "México y la Unión Europea firman un acuerdo comercial actualizado que reduce aranceles"],
  ["06-09", "26b2f3308f60243670", "Un estudio reporta 65 conflictos activos en 2025, el mayor número entre Estados desde la Segunda Guerra Mundial"],
  ["06-12", "cc353fa09135060754", "Elon Musk se convierte en el primer billonario en dólares tras la salida a bolsa de SpaceX"],
  ["06-15", "09a55541fb09d22770", "Starmer anuncia la prohibición de redes sociales para menores de 16 años en Reino Unido"],
  ["06-29", "c183bf86d58c539bae", "Las olas de calor en Europa dejan más de 1.300 muertos"],
  ["06-29", "72f6f81a0206ed204a", "Keiko Fujimori gana la elección presidencial de Perú"],
  ["06-30", "57a4540f036935d0c6", "La Corte Suprema de EU falla 6-3 contra la orden de Trump que restringe la ciudadanía por nacimiento"],
  ["07-01", "3a26d23df1a78bbe50", "Estados Unidos anuncia que no renovará el T-MEC firmado en el primer mandato de Trump"],
  ["07-20", "fdd06f7bf4467bbecc", "Un tribunal federal de Nueva York condena a cadena perpetua a El Mayo, cofundador del Cártel de Sinaloa"],
  ["07-20", "321a3ea29874372183", "Keir Starmer renuncia como primer ministro del Reino Unido y lo sucede Andy Burnham"],
  ["07-30", "737e8ffa1a6ab7737b", "Mediadores y Hamás acuerdan implementar la segunda fase del alto el fuego en Gaza"],
  ["07-31", "e60f4de1bddd5404a4", "Unos 60,000 migrantes entran a Ceuta en 24 horas y la cifra de muertos sube a 57"],
  ["08-10", "8d0bf4c6b3363ce551", "Un terremoto en Colombia deja cientos de muertos"],
  ["08-11", "91b57934d141638147", "Un tribunal de Damasco condena a muerte a Bashar al-Assad y a su hermano Maher"],
  ["08-19", "4f2cc89106a835f198", "La deuda nacional de Estados Unidos supera por primera vez los 40 billones de dólares"],
  ["08-20", "62a3eff0d376a5535c", "Un tribunal chino condena a cadena perpetua al fundador de Evergrande por fraude financiero"],
  ["08-25", "8bb9b0575470c30fec", "Las Fuerzas Democráticas Sirias se disuelven y se integran al ejército sirio"],
  ["08-26", "fa672e7c93fb22771e", "Un alud de hielo y roca arrasa pueblos entre Nepal y China: más de 4,500 muertos"],
  ["08-26", "ac5bebd0c1ef858343", "La FDA aprueba el daraxonrasib contra el cáncer de páncreas metastásico"],
  ["08-26", "6be8fca81b3b938578", "Meta pagará hasta 16.700 millones de dólares por demandas de 29 estados"],
  ["08-30", "cc7ec16a2c74b23b3e", "La NASA lanza el telescopio espacial Nancy Grace Roman para estudiar la materia y energía oscuras"],
  ["09-03", "892aeeb100e1e679bb", "OpenAI lanza GPT-6 Astra, la nueva versión de ChatGPT"],
  ["09-09", "833d65c0b117d1e1be", "Agosto de 2026 es el mes más caluroso registrado en el mundo"],
  ["09-09", "353216876dd22c63e4", "México mantiene en PISA 2025 resultados similares a los de hace 25 años"],
  ["09-11", "970340f178aa2ad2cf", "Los hutíes se apoderan de la isla Perim en el estrecho de Bab al-Mandab"],
  ["09-20", "e65a63ef35abb64324", "Ucrania lanza un ataque masivo con más de 1.600 drones contra la región de Moscú"],
  ["09-30", "47585698d48e2f1e43", "Las tropas estadounidenses completan su retirada de Irak tras 23 años de presencia"],
  ["10-04", "32f0c4242d0ad3c177", "Las fuerzas etíopes capturan Mekelle tras la retirada del Frente de Liberación de Tigray"],
  ["10-05", "81cd90833924832f87", "Tres científicos ganan el Nobel de Medicina por sus descubrimientos sobre optogenética"],
  ["10-06", "a05babf6df57bf04a4", "El físico belga Francis Halzen gana el Nobel de Física por el observatorio IceCube"],
  ["10-07", "738f4cf34071e68c36", "Henri B. Kagan y Kensō Soai ganan el Nobel de Química por la autocatálisis asimétrica"],
  ["10-09", "285362d148d3f469e7", "La sudafricana Navi Pillay gana el Nobel de la Paz por su defensa del derecho internacional"],
  ["10-25", "f997c8ea7b407439ba", "Lula vence a Bolsonaro con el 52% de los votos y logra su cuarto mandato"],
  ["10-25", "c5412936b2f7104a26", "María Corina Machado regresa a Venezuela tras su exilio"],
  ["10-25", "ad4689e5e776ec8587", "La Lista Estudiantil gana las elecciones en Serbia con el 53% de los votos"],
  ["10-26", "3419d0d334a9c25648", "Guadalupe Taddei renuncia a la presidencia del INE en medio de acusaciones de sobornos"],
  ["10-28", "c67687e513017790ba", "Dos trenes de alta velocidad chocan en Toledo y dejan al menos 69 muertos"],
  ["10-29", "3fd1b1199ad8ec195c", "Christine Lagarde renuncia a la presidencia del Banco Central Europeo"],
  ["10-30", "4de77d6e879b1b1fae", "Binance confirma el robo de 6,300 millones de dólares en criptomonedas"],
  ["11-05", "b89cd3c7613c8a26e5", "Santiago Peña renuncia tras el colapso del banco ueno en Paraguay"],
  ["11-17", "3da1dac783cff01fae", "Voyager 1 alcanza un día luz de distancia de la Tierra tras casi 18,000 días de viaje"],
  ["11-17", "f32d0fe1e5fa264fe9", "La OPS retira a México, Estados Unidos y Bolivia su estatus de eliminación del sarampión"],
  ["11-19", "c202cb8ccb98ed55ee", "La Corte Internacional de Justicia dictamina que Myanmar cometió genocidio contra los rohingya"],
  ["11-19", "0296114220bd9b839b", "Xi Jinping, Putin y Trump celebran su primera reunión trilateral en Shenzhen"],
  ["11-19", "0b2301f58d00208210", "Anthropic realiza su salida a bolsa y recauda unos 81 mil millones de dólares"],
  ["11-19", "329f75fde5afedc310", "Grand Theft Auto VI se convierte en el mayor lanzamiento de un producto de entretenimiento"],
  ["11-20", "67f445e15e0537c7f8", "Fuerzas especiales mexicanas arrestan a Fausto Isidro Meza Flores, líder de Los Mazatlecos"],
  ["11-23", "ced74bd24deace95d0", "Nvidia reinstala a Jensen Huang como presidente y director ejecutivo"],
  ["11-24", "5c45e0a152c57e8f78", "La COP31 en Antalya cierra sin acuerdo general y sin mención a los combustibles fósiles"],
  ["11-25", "8dcd33f4900a2e0d58", "Un jurado de Brooklyn declara culpable a Huawei en 10 de 12 cargos"],
  ["11-29", "8e8494cb074db2734c", "El Partido Popular de Alberto Núñez Feijóo gana la pluralidad de escaños en España"],
  ["11-30", "35727bdc1915ff2db4", "La Corte Penal Internacional inicia el juicio contra Rodrigo Duterte"],
  ["11-30", "a07e680c0d33cf4e4e", "Análisis de 8.8 millones de personas vincula alimentos ultraprocesados con ocho riesgos de salud"],
  ["12-10", "96a13d3e8089e1785c", "Gadi Eisenkot asume como primer ministro de Israel tras la salida de Netanyahu"],
  ["12-11", "bb78c0cf1863fe87dd", "Putin acepta tregua navideña y canje de 3 mil 404 prisioneros tras llamada con Trump"],
  ["12-15", "ebb3a51c2dc6840132", "FDA aprueba Galleri, primer análisis de sangre para detectar decenas de cánceres en personas sanas"],
  ["12-22", "0b221a0c7045fba59c", "SpaceX atrapa por primera vez una nave Starship en su regreso del espacio"],
  ["12-24", "820c6c021674915bc6", "EU y China amplían su tregua comercial seis meses, hasta el 10 de julio de 2027"],];

// ── Coahuila 2026 ── A quienes atacaron no se les nombra, ni a la víctima: el hecho se entiende sin eso
const COAHUILA = [
  { d: "2026-10-01", t: "Un ataque en una secundaria de Torreón deja una subdirectora muerta y cuatro heridos", f: "8f8c60ae28f9b7a1cd", n: ["8f8c60ae28f9b7a1cd", "4c4012161108571640", "ee381d8bc6571ba0e8"], x: [["La Razón", "https://www.razon.com.mx/estados/2026/10/04/vinculan-a-proceso-a-hermanos-por-ataque-en-secundaria-de-torreon/"]],
    q: "Dos hermanos de 18 años, exalumnos, entraron con armas blancas a la Secundaria General 13, en el ejido La Unión. El 4 de octubre un juez los vinculó a proceso por homicidio y tentativa de homicidio, y quedaron en prisión preventiva.",
    p: "La Fiscalía investiga si estaban ligados a comunidades violentas de internet, y el Tribunal Superior de Justicia del estado estudia nuevas sanciones para menores que participen en hechos así." },
  { d: "2026-10-14", t: "Se cae la venta de Altos Hornos de México", f: "8974de07a2cfab12dd", n: ["8974de07a2cfab12dd", "e60f597b0fa2033cde", "5a1d087ddf78501ee9"], x: [["El Imparcial", "https://www.elimparcial.com/dinero/2026/10/15/jose-arturo-dominguez-arteaga-ofrecio-mil-400-millones-de-dolares-por-ahmsa-pero-solo-deposito-5-mil-pesos-de-los-563-millones-de-dolares-exigidos-como-garantia-jueza-lo-denuncia-ante-la-fgr-y-abre-90-dias-para-negociar-la-venta-con-acreedores/"]],
    q: "Un postor ofreció 1,400 millones de dólares por la acerera de Monclova. Tenía que dejar 56.3 millones en garantía y depositó 5 mil pesos. La jueza desechó la oferta, avisó a la Fiscalía General de la República y dio 90 días a Cargill y Afirme para armar su propuesta.",
    p: "La planta lleva cuatro años parada y afectó a más de 13 mil trabajadores. Afirme ya mandó valuar la maquinaria, pero al cerrar el año todavía no hay una compra firmada." },
  { d: "2026-06-05", t: "Muere Román Alberto Cepeda, alcalde de Torreón", f: "1db2bfa415378116fe", n: ["1db2bfa415378116fe", "0edfcea8a299ce4694", "55b43fca14606e8e48", "644c1d9fe19e8abf92"], x: [["La Jornada", "https://www.jornada.com.mx/noticia/2026/06/05/estados/murio-el-alcalde-de-torreon-roman-alberto-cepeda-tenia-cancer"], ["Milenio", "https://www.milenio.com/estados/roman-alberto-cepeda-alcalde-de-torreon-fallece-60-anos-de-edad"]],
    q: "Tenía 60 años, estaba en tratamiento por cáncer y seguía en el cargo. El 30 de junio el Congreso del estado nombró en su lugar, por unanimidad, a Miguel Ángel Riquelme, que ya había sido alcalde y gobernador.",
    p: "Cambió quién gobierna la ciudad más grande de La Laguna a mitad del periodo. Riquelme dejó el Senado y su lugar lo tomó Gabriel Elizondo." },
  { d: "2026-06-07", t: "El PRI y la UDC ganan los 16 distritos del Congreso de Coahuila", f: "70ab436b514973344d", n: ["69119a997affc7b68e", "dff239c6927f6423de"], x: [["Infobae", "https://www.infobae.com/mexico/2026/06/08/resultados-elecciones-coahuila-2026-pri-se-lleva-carro-completo-morena-acusa-qrgate-y-pan-se-desploma/"], ["UnoTV", "https://www.unotv.com/estados/coahuila/asi-quedo-conformado-congreso-coahuila-periodo-2027-2029/"]],
    q: "Sacaron cerca del 55% de los votos, según el conteo preliminar, y votó la mitad de la gente. El Congreso de 2027 a 2029 queda con 16 diputados del PRI, 5 de Morena, 2 de la UDC, uno del PT y uno de Nuevas Ideas.",
    p: "El PRI conserva la mayoría en uno de los estados que todavía gobierna, y el PAN se quedó sin diputados. Morena denunció compra de votos con códigos QR." },
  { d: "2026-01-16", t: "General Motors despide a 1,900 personas en Ramos Arizpe y en mayo anuncia dos autos nuevos", f: "b2125367a64395df02", n: ["b2125367a64395df02", "b73013a9939ff9ff08", "3b32d2b787d114cea7"], x: [["Proceso", "https://www.proceso.com.mx/nacional/estados/2026/1/16/general-motors-realiza-despido-masivo-en-plantas-de-coahuila-366657.html"], ["Cluster Industrial", "https://clusterindustrial.com.mx/general-motors-ensamblara-chevrolet-groove-y-aveo-en-ramos-arizpe-para-atender-el-mercado-mexicano/"]],
    q: "La planta quitó un turno en enero porque bajó la venta de autos eléctricos en Estados Unidos. En mayo la empresa anunció que ahí armará el Chevrolet Groove y el Aveo para México: unos 80 mil al año hacia 2030.",
    p: "Es una de las fábricas más grandes de la Región Sureste. En el año salieron unos 2,100 trabajadores, según reportes de octubre; falta ver cuántos regresan con los autos nuevos." },
  { d: "2026-09-10", t: "Coahuila es el estado donde menos gente se siente insegura", f: "c9ebdd126f95e8087d", n: ["c9ebdd126f95e8087d"], x: [["UnoTV", "https://www.unotv.com/nacional/estados-mayor-menor-percepcion-inseguridad-mexico-envipe-2026/"], ["El Tiempo", "https://eltiempomx.com/noticia/2026/coahuila-registra-la-menor-percepcion-de-inseguridad-en-mexico-inegi.html"], ["Milenio", "https://www.milenio.com/estados/coahuila-termina-el-2026-con-42-nuevas-desapariciones"]],
    q: "En la encuesta nacional del INEGI, 27.8% de los adultos dijo sentirse inseguro en Coahuila. En todo el país fue 74%. Un año antes, en Coahuila era 37.7%.",
    p: "Es la primera vez que el estado queda en primer lugar. La encuesta mide cómo se siente la gente, no cuántos delitos hay: Milenio contó 42 desapariciones nuevas en el año." },
  { d: "2026-12-21", t: "Agua Saludable para La Laguna cuesta 67% más y entrega una cuarta parte del agua", f: "a1ea1cd3496d8e8529", n: ["a1ea1cd3496d8e8529", "0debfe70b3a721a817", "b35199c40dbb3bca62"], x: [["El Imparcial", "https://www.elimparcial.com/mexico/2026/12/04/luego-de-que-la-asf-detecto-pagos-en-exceso-por-857-millones-de-pesos-en-agua-saludable-para-la-laguna-y-saliera-a-la-luz-un-porsche-de-22-millones-felipe-zatarain-se-separo-de-su-cargo-en-la-conagua-ante-la-investigacion-de-anticorrupcion/"]],
    q: "La obra va en 18,625 millones de pesos, contra 11,141 estimados en 2020. Hoy entrega 24.5% de lo prometido y su final se movió a diciembre de 2027. La Auditoría Superior señaló pagos en exceso por 85.7 millones y el encargado en Conagua dejó el cargo.",
    p: "Es la obra que debe dar agua limpia a nueve municipios de Coahuila y Durango, donde los pozos traen arsénico." },
  { d: "2026-02-20", t: "Pasta de Conchos cumple 20 años y 36 mineros ya tienen nombre", f: "82d5f14f020260b018", n: ["cb27a997f419aa556a", "5f4abfe472920aa907"], x: [["El Chamuco", "https://elchamuco.com.mx/2026/11/10/identifican-a-cuatro-mineros-mas-de-pasta-de-conchos-suman-36-reconocidos-y-cinco-siguen-sin-ser-entregados/"], ["Informador", "https://www.informador.mx/mexico/pasta-de-conchos-confirman-el-rescate-de-36-de-los-63-mineros-31-ya-fueron-identificados-20260728-0193.html"]],
    q: "La explosión del 19 de febrero de 2006 mató a 65 mineros en San Juan de Sabinas. En noviembre iban 36 identificados y 31 entregados a sus familias.",
    p: "Durante años les dijeron a las familias que no se podía. Con esa cuenta, faltan 29 por identificar." },
  { d: "2026-04-30", t: "El gusano barrenador llega al ganado de Coahuila", f: "5ccacd096e6f70d270", n: ["5ccacd096e6f70d270", "fc79d16280fcd03f24", "1e6257e33e433880d5"], x: [["La Razón", "https://www.razon.com.mx/estados/2026/04/30/confirman-en-coahuila-primer-caso-de-gusano-barrenador-en-ganado/"]],
    q: "El primer caso en Coahuila se confirmó en Castaños. Al 17 de diciembre había 39 casos activos, 13 de ellos en Múzquiz. El estado arregló la estación de Acuña por donde cruza el ganado.",
    p: "Por esta plaga está detenida la venta de ganado a Estados Unidos. Por Acuña se prevé reanudarla el 25 de enero de 2027, si se cumplen los requisitos de los dos países." },
  { d: "2026-12-16", t: "Pemex perfora en Hidalgo, Coahuila, y vuelve la discusión del fracking", f: "91e45d3ac9cda697e1", n: ["91e45d3ac9cda697e1", "996a0d7d22685c14d3"], x: [["La Prensa de Coahuila", "https://laprensadecoahuila.com.mx/2026/11/10/inicia-pemex-evaluacion-del-fracking-en-coahuila/"]],
    q: "Grupos ambientalistas denunciaron que se prepara un pozo de gas sin consultar a la gente. La presidenta Sheinbaum lo negó: dijo que son estudios del agua a unos 3 mil metros de profundidad y que antes de extraer se preguntará a las comunidades.",
    p: "En el norte del estado hay gas atrapado en la roca. Sacarlo traería inversión, pero usa mucha agua en una región seca. Falta saber si alcanza y qué dirá la gente de ahí." },
];

// ── Las ediciones ──
const EDICIONES = {
  mundo: { ruta: "/2026", dia: "2026-12-28", nombre: "Top 2026", titulo: "Top 2026: las 10 noticias del año que hay que saber", diez: DIEZ, otras: OTRAS,
    entrada: "Las 10 noticias del año que hay que saber, escogidas entre más de mil por a cuánta gente le cambiaron la vida y cuánto van a pesar en 2027.",
    descripcion: "La guerra con Irán, la captura de Maduro, el ataque a Cuba, la IA en las matemáticas, el Mundial y más: lo que pasó en 2026 y por qué importa.", sigue: [["Coahuila 2026: las 10 del estado", "/coahuila-2026"]] },
  coahuila: { ruta: "/coahuila-2026", dia: "2026-12-30", nombre: "Coahuila 2026", titulo: "Coahuila 2026: las 10 noticias más importantes del año", diez: COAHUILA, otras: [], personas: true,
    entrada: "Las 10 noticias más importantes del estado en el año: qué pasó, por qué importa y dónde leer cada una.",
    descripcion: "El ataque en una secundaria de Torreón, la venta fallida de AHMSA, la muerte del alcalde Román Cepeda, General Motors, el agua de La Laguna y más: Coahuila en 2026.", sigue: [["Top 2026: las 10 del mundo", "/2026"], ["Empresas nuevas en Torreón", "/empresas-nuevas-torreon/2026"], ["Reporteros", "/reporteros"], ["Medios", "/medios"]] },
};

const liga = (x) => (x.imp ? ligaNoticia(x) : x.url), fuera = (x) => (x.imp ? "" : ' target="_blank" rel="noopener"');
const Mayus = (t) => t[0].toUpperCase() + t.slice(1);

export async function paginaAnuario(env, claro, edicion = "mundo") {
  const E = EDICIONES[edicion], { diez, otras: OTRAS_, dia: AL_DIA } = E;
  const ids = [...new Set([...diez.flatMap((x) => [x.f, ...x.n]), ...OTRAS_.map((x) => x[1])])];
  const por = new Map((await filas(env.DB.prepare(`SELECT ${COLUMNAS} FROM articulos a WHERE a.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)))).map((x) => [x.id, x]));
  const canonica = BASE + E.ruta, { titulo, descripcion } = E;
  // Quiénes salieron en las noticias del estado: las figuras públicas que ya tienen su página con todo lo que se ha publicado de ellas
  const gente = E.personas ? await filas(env.DB.prepare("SELECT slug, nombre FROM gente WHERE publica = 1 AND fija = 1 AND slug IS NOT NULL AND notas >= 100 ORDER BY notas DESC LIMIT 20")).catch(() => []) : [];
  const centro = (x) => (/^\d{1,3},\d{1,3}$/.test(x?.foto_c || "") ? ` style="object-position:${x.foto_c.replace(",", "% ")}%"` : "");
  const fuentes = (x) => { const v = new Set(); return [...x.n.map((i) => por.get(i)).filter((a) => a && !v.has(a.dominio) && v.add(a.dominio)).map((a) => `<a href="${esc(liga(a))}"${fuera(a)}>${esc(nombreMedio(a.fuente, a.dominio))}</a>`), ...(x.x || []).map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`)].join(", "); };
  const una = (x, i) => { const f = por.get(x.f); return `<li class="y-una" id="n${i + 1}">
    ${f ? `<figure class="y-foto"><img src="/foto/${esc(f.id)}" alt="${esc(f.titulo)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"${centro(f)} onerror="this.parentNode.remove()"><figcaption>Foto: ${esc(nombreMedio(f.fuente, f.dominio))}</figcaption></figure>` : ""}
    <div class="y-tx"><p class="y-cual"><b>${i + 1}</b><time datetime="${x.d}">${esc(fechaDia(x.d))}</time></p>
    <h2>${esc(x.t)}</h2><p>${esc(x.q)}</p><p><strong>Por qué importa.</strong> ${esc(x.p)}</p><p class="h-de">Fuentes: ${fuentes(x)}</p></div></li>`; };
  const meses = MES.map((m, i) => [m, OTRAS_.filter((x) => +x[0].slice(0, 2) === i + 1 && por.has(x[1]))]).filter(([, l]) => l.length), otras = meses.reduce((a, [, l]) => a + l.length, 0);
  const cuerpo = `<section class="s-hero"><h1>${esc(E.nombre)}</h1><p>${esc(E.entrada)}</p><p class="s-cuenta">Con lo que se sabía el <time datetime="${AL_DIA}">${esc(fechaDia(AL_DIA))}</time>.</p>
    <div class="s-arriba y-no"><button type="button" class="boton s-comp h-comp" data-u="${canonica}" data-t="${esc(titulo)}">Compartir</button></div></section>
  <ol class="y-diez">${diez.map(una).join("")}</ol>
  ${otras ? `<details class="y-otras y-no"><summary>Las otras ${otras} que completan las ${otras + diez.length} del año</summary><p class="s-cuenta">En el orden en que pasaron. Las cifras son las de ese día; algunas cambiaron después.</p>
  ${meses.map(([m, l]) => `<h3>${Mayus(m)}</h3><ul>${l.map(([d, id, t]) => { const a = por.get(id); return `<li><time datetime="2026-${d}">${+d.slice(3)}</time><a href="${esc(liga(a))}"${fuera(a)}>${esc(t)}</a> <span class="h-de">${esc(nombreMedio(a.fuente, a.dominio))}</span></li>`; }).join("")}</ul>`).join("")}</details>` : ""}
  ${gente.length ? `<section class="s-bloque y-no" aria-labelledby="y-gente"><h2 class="s-h2" id="y-gente">Quién hace noticia en Coahuila</h2><nav class="s-chips" aria-label="Personas">${gente.map((g) => `<a class="s-chip" href="/personas/${esc(g.slug)}">${esc(g.nombre)}</a>`).join("")}</nav></section>` : ""}
  <nav class="s-chips y-no" aria-label="Sigue con">${E.sigue.map(([t, u]) => `<a class="s-chip" href="${u}">${esc(t)}</a>`).join("")}</nav>
  <div class="y-no">${mandar(canonica, titulo)}</div>
  <div class="s-aviso" role="status" hidden></div><script>${ACCIONES_JS}</script>`;
  const fecha = AL_DIA + "T18:00:00.000Z";
  const ld = { "@context": "https://schema.org", "@type": "Article", "@id": canonica, url: canonica, mainEntityOfPage: canonica, headline: titulo, description: descripcion, inLanguage: "es-MX", datePublished: fecha, dateModified: fecha, temporalCoverage: "2026", image: [`${BASE}/og/l${E.ruta}.jpg`], author: { "@id": BASE + "/#casa" }, publisher: { "@id": BASE + "/#casa" }, isAccessibleForFree: true,
    mainEntity: { "@type": "ItemList", numberOfItems: diez.length, itemListElement: diez.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.t, url: `${canonica}#n${i + 1}` })) } };
  return new Response(pagina({ titulo, descripcion, canonica, robots: INDEXAR, tipo: "article", migas: [[E.nombre, canonica]], claro, cuerpo, ld }), { headers: cabeceras() });
}
