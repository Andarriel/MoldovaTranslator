import type { DocumentProblem } from '../documents/WordDocument';
import type { Direction } from '../engine';

type Forms = readonly [one: string, few: string, many: string];

/** Picks the Russian plural form: 1 слово, 2 слова, 5 слов. */
export function plural(count: number, [one, few, many]: Forms): string {
  const tens = count % 100;
  const units = count % 10;
  if (units === 1 && tens !== 11) return `${count} ${one}`;
  if (units >= 2 && units <= 4 && (tens < 12 || tens > 14)) return `${count} ${few}`;
  return `${count} ${many}`;
}

export const WORDS: Forms = ['слово', 'слова', 'слов'];

export const LANGUAGES: Readonly<Record<Direction, { source: string; target: string }>> = {
  'ro-md': { source: 'Румынский', target: 'Молдавский' },
  'md-ro': { source: 'Молдавский', target: 'Румынский' },
};

export const strings = {
  title: 'Переводчик',
  open: 'Открыть',
  openHint: 'Открыть документ Word (.docx)',
  save: 'Сохранить в Word',
  paste: 'Вставить',
  copy: 'Копировать',
  copyHint: 'Копировать весь перевод',
  swap: 'Поменять языки',
  clear: 'Очистить',
  smaller: 'Уменьшить шрифт',
  bigger: 'Увеличить шрифт',
  corrections: 'Мои исправления',
  help: 'Справка',
  close: 'Закрыть',
  sourcePlaceholder: 'Напишите или вставьте текст…',
  targetPlaceholder: 'Здесь появится перевод',
  saved: 'Всё сохранено',
  notSaved: 'Не удалось сохранить текст в браузере',
  copied: 'Перевод скопирован',
  copyFailed: 'Не получилось скопировать. Выделите перевод и нажмите Ctrl+C',
  pasteFailed: 'Щёлкните в левый лист и нажмите Ctrl+V',
  pasted: 'Текст вставлен',
  cleared: 'Текст очищен.',
  restore: 'Вернуть текст',
  remembered: 'Исправление запомнено',
  forgotten: 'Исправление удалено',
  offline: 'Работает без интернета',
  document: {
    opened: 'Документ открыт',
    close: 'Закрыть документ',
    status: 'Проверьте слова и сохраните перевод в Word',
    downloaded: 'Файл сохранён в «Загрузки»',
    readOnly: 'Текст документа меняйте в Word',
    /** "урок.docx" → "урок (молдавский).docx" */
    fileName: (name: string | null, language: string) =>
      name === null ? 'Перевод.docx' : `${name.replace(/\.docx$/i, '')} (${language.toLowerCase()}).docx`,
    problems: {
      'old-format': 'Это старый формат Word или файл с паролем. Откройте его в Word и сохраните как «Документ Word (*.docx)» без пароля',
      'not-word': 'Этот файл не открывается. Нужен документ Word (.docx)',
    } satisfies Record<DocumentProblem, string>,
  },
  panel: {
    title: 'Проверка слов',
    intro: 'Эти слова стоит проверить. Нажмите на слово, чтобы изменить его.',
    nothing: 'Сомнительных слов нет.',
    empty: 'Здесь появятся слова, которые стоит проверить.',
    noAccents: 'Текст набран без букв ă, â, î, ș, ț. Программа угадывает их сама, поэтому проверьте перевод внимательнее.',
    restoreAccents: 'Угадывать буквы',
    anyWord: 'Нажмите на любое слово в переводе, чтобы исправить его.',
    question: (word: string) => `Как написать «${word}»?`,
    own: 'Свой вариант:',
    save: 'Запомнить',
    cancel: 'Отмена',
    forget: 'Удалить исправление',
  },
  book: {
    empty: 'Пока пусто. Нажмите на слово в переводе, исправьте его, и оно появится здесь.',
    intro: 'Эти слова программа всегда пишет так, как вы указали.',
    withoutAccents: 'в тексте без ă, ș, ț',
    remove: (word: string) => `Удалить «${word}»`,
    export: 'Сохранить в файл',
    import: 'Загрузить из файла',
    fileName: 'мои-исправления.json',
    imported: (count: number) => `Загружено: ${plural(count, WORDS)}`,
    importFailed: 'Этот файл не подходит. Выберите файл, сохранённый этой программой',
  },
  helpSteps: [
    ['Напишите или вставьте текст', 'в левый лист. Перевод появится справа сам.'],
    ['Проверьте слова', 'с красной волнистой чертой: у них бывает несколько написаний. Они же собраны справа.'],
    ['Исправьте любое слово:', 'нажмите на него в переводе. Программа запомнит ваш вариант.'],
    ['Сохраните перевод', 'кнопкой «Сохранить в Word». Или нажмите «Копировать» и вставьте его куда нужно.'],
  ],
  helpDocuments:
    'Готовый урок не нужно копировать: нажмите «Открыть» и выберите документ Word (.docx). Программа переведёт текст, а таблицы, картинки и оформление останутся как были. Ваш файл не изменится: перевод сохранится в новый.',
  helpStorage:
    'Текст и исправления хранятся только в этом браузере и никуда не отправляются. Чтобы перенести исправления на другой компьютер, откройте «Мои исправления» и сохраните их в файл.',
  helpFixed: 'Формулы (H2SO4), римские цифры (XX) и ссылки не переводятся.',
} as const;
