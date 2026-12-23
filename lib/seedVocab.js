// Starter vocabulary that exists from the very first launch, so an absolute
// beginner never opens the app to an empty screen. Every noun carries its
// article (der/die/das) because in German the article must be memorised with
// the word itself. Phonetics are in Cyrillic since the learner is Russian.

export const SEED_TOPICS = [
  {
    id: 'seed-zahlen', de_title: 'Zahlen', ru_title: 'Числа', emoji: '🔢', level: 'A1',
    items: [
      { de: 'eins', ru: 'один', phonetic: 'айнс' },
      { de: 'zwei', ru: 'два', phonetic: 'цвай' },
      { de: 'drei', ru: 'три', phonetic: 'драй' },
      { de: 'vier', ru: 'четыре', phonetic: 'фир' },
      { de: 'fünf', ru: 'пять', phonetic: 'фюнф' },
      { de: 'sechs', ru: 'шесть', phonetic: 'зэкс' },
      { de: 'sieben', ru: 'семь', phonetic: 'зибен' },
      { de: 'acht', ru: 'восемь', phonetic: 'ахт' },
      { de: 'neun', ru: 'девять', phonetic: 'нойн' },
      { de: 'zehn', ru: 'десять', phonetic: 'цэн' },
    ],
  },
  {
    id: 'seed-familie', de_title: 'Die Familie', ru_title: 'Семья', emoji: '👨‍👩‍👧', level: 'A1',
    items: [
      { de: 'die Mutter', ru: 'мама', phonetic: 'ди муттер' },
      { de: 'der Vater', ru: 'папа', phonetic: 'дер фатер' },
      { de: 'die Schwester', ru: 'сестра', phonetic: 'ди швестер' },
      { de: 'der Bruder', ru: 'брат', phonetic: 'дер брудер' },
      { de: 'die Tochter', ru: 'дочь', phonetic: 'ди тохтер' },
      { de: 'der Sohn', ru: 'сын', phonetic: 'дер зон' },
      { de: 'die Oma', ru: 'бабушка', phonetic: 'ди ома' },
      { de: 'der Opa', ru: 'дедушка', phonetic: 'дер опа' },
      { de: 'die Frau', ru: 'жена / женщина', phonetic: 'ди фрау' },
      { de: 'der Mann', ru: 'муж / мужчина', phonetic: 'дер манн' },
    ],
  },
  {
    id: 'seed-essen', de_title: 'Essen und Trinken', ru_title: 'Еда и напитки', emoji: '🍞', level: 'A1',
    items: [
      { de: 'das Brot', ru: 'хлеб', phonetic: 'дас брот' },
      { de: 'das Wasser', ru: 'вода', phonetic: 'дас вассер' },
      { de: 'die Milch', ru: 'молоко', phonetic: 'ди мильхь' },
      { de: 'das Fleisch', ru: 'мясо', phonetic: 'дас фляйш' },
      { de: 'der Apfel', ru: 'яблоко', phonetic: 'дер апфель' },
      { de: 'das Gemüse', ru: 'овощи', phonetic: 'дас гемюзе' },
      { de: 'der Tee', ru: 'чай', phonetic: 'дер тэ' },
      { de: 'der Kaffee', ru: 'кофе', phonetic: 'дер каффе' },
      { de: 'das Salz', ru: 'соль', phonetic: 'дас зальц' },
      { de: 'der Käse', ru: 'сыр', phonetic: 'дер кэзе' },
    ],
  },
  {
    id: 'seed-farben', de_title: 'Farben', ru_title: 'Цвета', emoji: '🎨', level: 'A1',
    items: [
      { de: 'rot', ru: 'красный', phonetic: 'рот' },
      { de: 'blau', ru: 'синий', phonetic: 'блау' },
      { de: 'grün', ru: 'зелёный', phonetic: 'грюн' },
      { de: 'gelb', ru: 'жёлтый', phonetic: 'гельб' },
      { de: 'schwarz', ru: 'чёрный', phonetic: 'шварц' },
      { de: 'weiß', ru: 'белый', phonetic: 'вайс' },
      { de: 'grau', ru: 'серый', phonetic: 'грау' },
      { de: 'braun', ru: 'коричневый', phonetic: 'браун' },
      { de: 'orange', ru: 'оранжевый', phonetic: 'оранже' },
      { de: 'rosa', ru: 'розовый', phonetic: 'роза' },
    ],
  },
  {
    id: 'seed-verben', de_title: 'Wichtige Verben', ru_title: 'Важные глаголы', emoji: '🏃', level: 'A1',
    items: [
      { de: 'sein', ru: 'быть', phonetic: 'зайн' },
      { de: 'haben', ru: 'иметь', phonetic: 'хабен' },
      { de: 'machen', ru: 'делать', phonetic: 'махен' },
      { de: 'gehen', ru: 'идти', phonetic: 'гейен' },
      { de: 'kommen', ru: 'приходить', phonetic: 'коммен' },
      { de: 'sprechen', ru: 'говорить', phonetic: 'шпрэхен' },
      { de: 'verstehen', ru: 'понимать', phonetic: 'фэрштээн' },
      { de: 'lernen', ru: 'учить', phonetic: 'лернен' },
      { de: 'essen', ru: 'есть (кушать)', phonetic: 'эссен' },
      { de: 'trinken', ru: 'пить', phonetic: 'тринкен' },
    ],
  },
  {
    id: 'seed-tage', de_title: 'Wochentage', ru_title: 'Дни недели', emoji: '📅', level: 'A1',
    items: [
      { de: 'der Montag', ru: 'понедельник', phonetic: 'дер монтаг' },
      { de: 'der Dienstag', ru: 'вторник', phonetic: 'дер динстаг' },
      { de: 'der Mittwoch', ru: 'среда', phonetic: 'дер митвох' },
      { de: 'der Donnerstag', ru: 'четверг', phonetic: 'дер доннерстаг' },
      { de: 'der Freitag', ru: 'пятница', phonetic: 'дер фрайтаг' },
      { de: 'der Samstag', ru: 'суббота', phonetic: 'дер замстаг' },
      { de: 'der Sonntag', ru: 'воскресенье', phonetic: 'дер зонтаг' },
      { de: 'heute', ru: 'сегодня', phonetic: 'хойте' },
      { de: 'morgen', ru: 'завтра', phonetic: 'морген' },
      { de: 'gestern', ru: 'вчера', phonetic: 'гестерн' },
    ],
  },
];
