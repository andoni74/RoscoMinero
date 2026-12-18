// Banco de 25 preguntas de EL ROSCO MINERO – MEATZALDEA (portado de rosco_questions.gd).
// mode: 'starts' = empieza por · 'contains' = contiene
// alternatives (opcional): otras respuestas que también se dan por buenas.
// Para cambiar una pregunta basta con editar su línea.

export const QUESTIONS = [
  { letter: 'A', mode: 'starts', clue: 'Empresa minera que explotó Bodovalle.', answer: 'AGRUMINSA' },
  { letter: 'B', mode: 'starts', clue: 'Gran explotación minera a cielo abierto junto al Museo Minero.', answer: 'BODOVALLE' },
  { letter: 'C', mode: 'starts', clue: '¿Qué sustancia utilizaban las antiguas lámparas mineras para producir el gas que les proporcionaba luz?', answer: 'CARBURO' },
  { letter: 'D', mode: 'starts', clue: 'Nombre de la dirigente obrera conocida como Pasionaria.', answer: 'DOLORES' },
  { letter: 'E', mode: 'starts', clue: 'Centro de interpretación ambiental de la zona minera.', answer: 'EKOETXEA' },
  { letter: 'F', mode: 'starts', clue: 'Transporte que comunica Trapagaran con la zona alta minera.', answer: 'FUNICULAR' },
  { letter: 'G', mode: 'starts', clue: 'Municipio donde se encuentra la cueva de Urallaga.', answer: 'GALDAMES' },
  { letter: 'H', mode: 'starts', clue: 'Mineral de hierro también conocido como oligisto.', answer: 'HEMATITES', alternatives: ['HEMATITE', 'HEMATITA'] },
  { letter: 'I', mode: 'starts', clue: 'Vía verde entre Pobeña y Kobaron.', answer: 'ITSASLUR' },
  { letter: 'J', mode: 'starts', clue: 'Pago por una jornada de trabajo.', answer: 'JORNAL' },
  { letter: 'L', mode: 'starts', clue: 'Mineral de hierro de color amarillo o pardo negruzco.', answer: 'LIMONITA' },
  { letter: 'M', mode: 'starts', clue: 'Apellido del ingeniero escocés relacionado con la explotación minera de Kobaron.', answer: 'MAC LENNAN' },
  { letter: 'N', mode: 'starts', clue: '¿Cómo se denomina cada una de las alturas o cotas de trabajo en que se organiza una mina subterránea?', answer: 'NIVEL' },
  { letter: 'Ñ', mode: 'contains', clue: 'Barrio costero de Muskiz vinculado a los antiguos cargaderos de mineral.', answer: 'POBEÑA' },
  { letter: 'O', mode: 'starts', clue: 'Compañía minera de capital británico.', answer: 'ORCONERA' },
  { letter: 'P', mode: 'starts', clue: 'Centro de interpretación ambiental de los Montes de Triano.', answer: 'PEÑAS NEGRAS' },
  { letter: 'Q', mode: 'contains', clue: 'Herramienta de hierro sobre la que se golpeaba el metal.', answer: 'YUNQUE' },
  { letter: 'R', mode: 'starts', clue: '¿Cómo se denomina la excavación minera realizada a cielo abierto?', answer: 'RAJO' },
  { letter: 'S', mode: 'starts', clue: 'Carbonato de hierro extraído en Bodovalle.', answer: 'SIDERITA' },
  { letter: 'T', mode: 'starts', clue: 'Municipio al que pertenece La Arboleda.', answer: 'TRAPAGARAN' },
  { letter: 'U', mode: 'starts', clue: 'Cueva también conocida como La Magdalena.', answer: 'URALLAGA' },
  { letter: 'V', mode: 'starts', clue: 'Nombre de una variedad de mineral de hierro.', answer: 'VENA' },
  { letter: 'X', mode: 'contains', clue: 'Sustancia utilizada para provocar la voladura de la roca.', answer: 'EXPLOSIVO' },
  { letter: 'Y', mode: 'starts', clue: 'Lugar donde existe una concentración natural de mineral.', answer: 'YACIMIENTO' },
  { letter: 'Z', mode: 'starts', clue: 'Nombre en euskera de La Arboleda.', answer: 'ZUGAZTIETA' },
];

/** Minúsculas, sin tildes, espacios ni signos (la Ñ se respeta). */
export function normalize(value) {
  return value
    .toLowerCase()
    .normalize('NFC')
    .replace(/ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0001/g, 'ñ')
    .replace(/[^a-z0-9ñ]/g, '');
}

export function isCorrect(answer, question) {
  const given = normalize(answer);
  return [question.answer, ...(question.alternatives ?? [])].some((option) => normalize(option) === given);
}