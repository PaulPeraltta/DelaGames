export interface MilRazonesItem {
  id: string;
  category:
    | 'Letras ocultas'
    | 'Anagrama'
    | 'Adivinanza'
    | 'Palabra secreta'
    | 'Completá la frase'
    | 'Ronda doble';
  prompt: string;
  hint: string;
  word: string;
  reference: string;
  verse: string;
  isDouble?: boolean;
}

/**
 * Normalización oficial de Mil Razones: mayúsculas, sin tildes (Unicode NFD)
 * y solo caracteres alfanuméricos.
 */
export function normalizeWord(raw: string): string {
  return raw
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '');
}

export const MIL_RAZONES_POOL: readonly MilRazonesItem[] = [
  {
    id: 'mr-01',
    category: 'Letras ocultas',
    prompt: 'S _ N _ D _ D',
    hint: 'Dios restaura distintas áreas de nuestra vida.',
    word: 'SANIDAD',
    reference: 'Éxodo 15:26',
    verse: 'Yo soy Jehová tu sanador.',
  },
  {
    id: 'mr-02',
    category: 'Anagrama',
    prompt: 'V O P R I S Ó I N',
    hint: 'Ordená las letras: Dios conoce nuestras necesidades.',
    word: 'PROVISIÓN',
    reference: 'Génesis 22:8',
    verse: 'Dios se proveerá de cordero para el holocausto, hijo mío.',
  },
  {
    id: 'mr-03',
    category: 'Adivinanza',
    prompt: '¿Qué regalo no puede dar el mundo?',
    hint: 'Jesús nos lo dejó en la mente y el corazón.',
    word: 'PAZ',
    reference: 'Juan 14:27',
    verse: 'La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da.',
  },
  {
    id: 'mr-04',
    category: 'Palabra secreta',
    prompt: 'P R _ S _ N C _ A',
    hint: 'El Señor está allí.',
    word: 'PRESENCIA',
    reference: 'Ezequiel 48:35',
    verse: 'Y el nombre de la ciudad desde aquel día será Jehová-sama.',
  },
  {
    id: 'mr-05',
    category: 'Completá la frase',
    prompt: 'Tú eres el Dios que me…',
    hint: 'Agar reconoció que no era invisible.',
    word: 'VE',
    reference: 'Génesis 16:13',
    verse: 'Tú eres Dios que ve; porque dijo: ¿No he visto también aquí al que me ve?',
  },
  {
    id: 'mr-06',
    category: 'Letras ocultas',
    prompt: 'P _ S T _ R',
    hint: 'Nada me faltará.',
    word: 'PASTOR',
    reference: 'Salmos 23:1',
    verse: 'Jehová es mi pastor; nada me faltará.',
  },
  {
    id: 'mr-07',
    category: 'Adivinanza',
    prompt: 'Firme, no se mueve y sobre ella se construye.',
    hint: 'Castillo mío y mi libertador.',
    word: 'ROCA',
    reference: 'Salmos 18:2',
    verse: 'Jehová, roca mía y castillo mío, y mi libertador.',
  },
  {
    id: 'mr-08',
    category: 'Completá la frase',
    prompt: 'Dios es…',
    hint: 'El que no lo vive, no conoce a Dios.',
    word: 'AMOR',
    reference: '1 Juan 4:8',
    verse: 'El que no ama, no ha conocido a Dios; porque Dios es amor.',
  },
  {
    id: 'mr-09',
    category: 'Anagrama',
    prompt: 'D N A E R B A',
    hint: 'Ordená las letras: Moisés levantó un altar y lo llamó «el Señor es mi…».',
    word: 'BANDERA',
    reference: 'Éxodo 17:15',
    verse: 'Y Moisés edificó un altar, y llamó su nombre Jehová-nisi.',
  },
  {
    id: 'mr-10',
    category: 'Palabra secreta',
    prompt: 'J _ S T _ C _ A',
    hint: 'Así lo llamarán: «Jehová, … nuestra».',
    word: 'JUSTICIA',
    reference: 'Jeremías 23:6',
    verse: 'Y este será su nombre con el cual le llamarán: Jehová, justicia nuestra.',
  },
  {
    id: 'mr-11',
    category: 'Adivinanza',
    prompt: 'Cuando llega, la oscuridad se va.',
    hint: 'Jehová es mi … y mi salvación.',
    word: 'LUZ',
    reference: 'Salmos 27:1',
    verse: 'Jehová es mi luz y mi salvación; ¿de quién temeré?',
  },
  {
    id: 'mr-12',
    category: 'Letras ocultas',
    prompt: 'R _ F _ G _ O',
    hint: 'Nuestro amparo y fortaleza en la tormenta.',
    word: 'REFUGIO',
    reference: 'Salmos 46:1',
    verse: 'Dios es nuestro amparo y fortaleza, nuestro pronto auxilio en las tribulaciones.',
  },
  {
    id: 'mr-13',
    category: 'Anagrama',
    prompt: 'L E I F',
    hint: 'Ordená las letras: Dios siempre cumple lo que promete.',
    word: 'FIEL',
    reference: '1 Corintios 1:9',
    verse:
      'Fiel es Dios, por el cual fuisteis llamados a la comunión con su Hijo Jesucristo nuestro Señor.',
  },
  {
    id: 'mr-14',
    category: 'Completá la frase',
    prompt: 'Yo Jehová que os…',
    hint: 'Dios aparta a su pueblo para Él.',
    word: 'SANTIFICO',
    reference: 'Levítico 20:8',
    verse: 'Guardad mis estatutos, y ponedlos por obra. Yo Jehová que os santifico.',
  },
  {
    id: 'mr-15',
    category: 'Palabra secreta',
    prompt: 'E T _ R N _',
    hint: 'No tiene principio ni fin.',
    word: 'ETERNO',
    reference: 'Isaías 40:28',
    verse:
      '¿No has sabido, no has oído que el Dios eterno es Jehová, el cual creó los confines de la tierra?',
  },
];

export const MIL_RAZONES_FINAL: MilRazonesItem = {
  id: 'mr-final',
  category: 'Ronda doble',
  prompt: 'M _ S _ R _ C _ R D _ A',
  hint: 'Para siempre es su…',
  word: 'MISERICORDIA',
  reference: 'Salmos 100:5',
  verse:
    'Porque Jehová es bueno; para siempre es su misericordia, y su verdad por todas las generaciones.',
  isDouble: true,
};
