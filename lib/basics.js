// Absolute-zero starting point. Before ANY reading passage makes sense, a
// learner needs the alphabet, the four letters that don't exist in Russian,
// and the pronunciation rules that make German readable. Without this the
// app was throwing complete beginners straight into German text.

export const ALPHABET = [
  { letter: 'A a', name: 'а', note: 'как русское «а»' },
  { letter: 'B b', name: 'бэ', note: 'как «б»' },
  { letter: 'C c', name: 'цэ', note: 'обычно «ц», в сочетаниях «к»' },
  { letter: 'D d', name: 'дэ', note: 'как «д»' },
  { letter: 'E e', name: 'э', note: 'как «э»' },
  { letter: 'F f', name: 'эф', note: 'как «ф»' },
  { letter: 'G g', name: 'гэ', note: 'как «г»' },
  { letter: 'H h', name: 'ха', note: 'лёгкий выдох, часто не читается' },
  { letter: 'I i', name: 'и', note: 'как «и»' },
  { letter: 'J j', name: 'йот', note: 'как «й»' },
  { letter: 'K k', name: 'ка', note: 'как «к»' },
  { letter: 'L l', name: 'эль', note: 'мягче русского «л»' },
  { letter: 'M m', name: 'эм', note: 'как «м»' },
  { letter: 'N n', name: 'эн', note: 'как «н»' },
  { letter: 'O o', name: 'о', note: 'как «о»' },
  { letter: 'P p', name: 'пэ', note: 'как «п»' },
  { letter: 'Q q', name: 'ку', note: 'всегда с u: qu = «кв»' },
  { letter: 'R r', name: 'эр', note: 'картавое, из горла' },
  { letter: 'S s', name: 'эс', note: 'перед гласной «з», иначе «с»' },
  { letter: 'T t', name: 'тэ', note: 'как «т»' },
  { letter: 'U u', name: 'у', note: 'как «у»' },
  { letter: 'V v', name: 'фау', note: 'обычно «ф»' },
  { letter: 'W w', name: 'вэ', note: 'как «в»' },
  { letter: 'X x', name: 'икс', note: 'как «кс»' },
  { letter: 'Y y', name: 'ипсилон', note: 'как «ю» в «тюль»' },
  { letter: 'Z z', name: 'цэт', note: 'всегда «ц»' },
];

export const SPECIAL_LETTERS = [
  { letter: 'Ä ä', name: 'а-умлаут', note: 'как «э» в слове «этот»', example: 'Mädchen — девочка' },
  { letter: 'Ö ö', name: 'о-умлаут', note: 'губы как для «о», говорим «э»', example: 'schön — красивый' },
  { letter: 'Ü ü', name: 'у-умлаут', note: 'губы как для «у», говорим «и»', example: 'über — над' },
  { letter: 'ß', name: 'эсцет', note: 'всегда «сс»', example: 'Straße — улица' },
];

export const SOUND_RULES = [
  { combo: 'ei', sound: '«ай»', example: 'ein — один', exampleRu: 'айн' },
  { combo: 'ie', sound: '«и» (долгое)', example: 'sie — она', exampleRu: 'зи' },
  { combo: 'eu / äu', sound: '«ой»', example: 'neu — новый', exampleRu: 'ной' },
  { combo: 'sch', sound: '«ш»', example: 'Schule — школа', exampleRu: 'шуле' },
  { combo: 'ch', sound: '«х» (мягкое)', example: 'ich — я', exampleRu: 'ихь' },
  { combo: 'sp-', sound: '«шп» в начале слова', example: 'sprechen — говорить', exampleRu: 'шпрэхен' },
  { combo: 'st-', sound: '«шт» в начале слова', example: 'Stadt — город', exampleRu: 'штат' },
  { combo: 'v', sound: '«ф»', example: 'Vater — отец', exampleRu: 'фатер' },
  { combo: 'w', sound: '«в»', example: 'Wasser — вода', exampleRu: 'вассер' },
  { combo: 'z', sound: '«ц»', example: 'Zeit — время', exampleRu: 'цайт' },
];

export const FIRST_PHRASES = [
  { de: 'Hallo!', ru: 'Привет!', phonetic: 'халло' },
  { de: 'Guten Morgen!', ru: 'Доброе утро!', phonetic: 'гутен морген' },
  { de: 'Guten Tag!', ru: 'Добрый день!', phonetic: 'гутен так' },
  { de: 'Guten Abend!', ru: 'Добрый вечер!', phonetic: 'гутен абент' },
  { de: 'Tschüss!', ru: 'Пока!', phonetic: 'чюс' },
  { de: 'Auf Wiedersehen!', ru: 'До свидания!', phonetic: 'ауф видерзеен' },
  { de: 'Danke!', ru: 'Спасибо!', phonetic: 'данке' },
  { de: 'Bitte!', ru: 'Пожалуйста!', phonetic: 'битте' },
  { de: 'Entschuldigung!', ru: 'Извините!', phonetic: 'энтшульдигунг' },
  { de: 'Ja / Nein', ru: 'Да / Нет', phonetic: 'я / найн' },
  { de: 'Wie geht es dir?', ru: 'Как у тебя дела?', phonetic: 'ви гейт эс дир' },
  { de: 'Mir geht es gut.', ru: 'У меня всё хорошо.', phonetic: 'мир гейт эс гут' },
  { de: 'Ich heiße…', ru: 'Меня зовут…', phonetic: 'ихь хайсе' },
  { de: 'Ich verstehe nicht.', ru: 'Я не понимаю.', phonetic: 'ихь фэрштээ нихьт' },
  { de: 'Sprechen Sie Russisch?', ru: 'Вы говорите по-русски?', phonetic: 'шпрэхен зи руссиш' },
];

export const ARTICLE_RULE = {
  title: 'Три артикля — der, die, das',
  body: 'В немецком у каждого существительного есть род, и его нужно учить ВМЕСТЕ со словом. Не «Tisch», а «der Tisch». Это самое важное правило для начинающих.',
  items: [
    { article: 'der', gender: 'мужской род', example: 'der Tisch — стол' },
    { article: 'die', gender: 'женский род', example: 'die Lampe — лампа' },
    { article: 'das', gender: 'средний род', example: 'das Buch — книга' },
    { article: 'die', gender: 'множественное число (всегда die)', example: 'die Bücher — книги' },
  ],
};
