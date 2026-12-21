// All user-visible text lives here, in one place and in both languages, so the UI never mixes languages and adding
// a translation does not mean touching components.

export type Lang = "ru" | "en";

const ru = {
  // Transport
  prev: "Предыдущая песня",
  play: "Играть",
  stop: "Стоп",
  next: "Следующая песня",
  noSong: "Песня не выбрана",

  // Warnings
  repeatOn: "В REAPER включён повтор — песня зациклится",
  soloOn: "В REAPER включён solo — остальной плейбэк заглушён",
  // Short labels for the row under the screen. The same in both locales, like "online" and "offline" beside them: ALEX
  // read the marks as marks and asked for the words, and these are the words he asked for.
  lastTrack: "LAST TRACK",
  soloOnTag: "SOLO ON",

  // Connection
  // A status word rather than a sentence, and the same word in both locales: this is read at a glance from across a
  // stage, where "online" and "offline" register as the state of a thing rather than as prose. ALEX asked for exactly
  // these two words. The hint below keeps the explanation, and the long one stays in the app's own language.
  online: "online",
  offline: "offline",
  offlineHint:
    "Проверьте Wi-Fi и что REAPER запущен — приложение переподключится само",
  commandLost: "Команда не ушла, нажмите ещё раз",

  // Setlist
  setlist: "Треклист",
  setlistEditor: "Редактор треклиста",
  edit: "Редактировать",
  moveUp: "Выше",
  moveDown: "Ниже",
  enableSong: "Включить или выключить песню в треклисте",
  songs: "Песен",
  noSongs: "В проекте нет ни одного региона с песней",
  allSkipped: "Все песни выключены — включите нужные в редакторе треклиста",

  // Blocks of the programme
  blockStart: "Блок начинается здесь",
  blockStartHint: "Отметить эту песню началом блока",
  blockName: "Название блока",
  blockDefaultName: "Блок",
  endOfBlock: "Конец блока",
  lastSongOfBlock: "Последняя песня блока",

  // Search
  searchPlaceholder: "Поиск песни…",
  searchClear: "Очистить поиск",
  nothingFound: "Ничего не найдено",

  // Bulk actions
  selectAll: "Выбрать всё",
  resetAll: "Сбросить всё",
  saveHint:
    "Выход из редактора сохраняет проект: порядок, выключенные песни и отделения останутся в файле",

  // About
  about: "О программе",
  // The line under the name. Kept in the dictionary rather than in brand.json, so that it follows the language of the
  // reader like everything else on this screen.
  tagline: "Управление плейбэками с телефона или планшета",
  includes: "Включает код",
  // The report button and the letter it opens. The letter carries the version, the build, the browser and the screen
  // size, so a report arrives useful; the user only has to describe the problem or what they are missing.
  reportProblem: "Сообщить о проблеме",
  reportSubject: "CueList — сообщение",
  reportIntro: "Опишите проблему или пожелание:",
  // Writing has three roads, and one button opens them. A single letter was the whole of it until ALEX pointed out what
  // that means on a desktop with no mail program: the browser opens, and then nothing happens at all.
  emailFallback: "Или напишите на:",
  copied: "Детали скопированы — вставьте в сообщение",
  close: "Закрыть",
  version: "Версия",
  author: "Автор",
  contacts: "Связаться",
  site: "Сайт и инструкция",
  checkUpdates: "Проверить обновления на сайте",
  telegram: "Telegram",
  email: "Почта",
  github: "GitHub",
  donate: "Поддержать автора",
  aboutHint:
    "Напишите, если что-то не работает или нужна доработка — отвечу и учту в следующих версиях.",
  customWork:
    "Собрать проект в REAPER под вашу группу? Модифицировать функционал приложения под ваш проект? Брендировать приложение под вас? Обучить работе с приложением? Всё это возможно — свяжитесь со мной, обсудим.",
  customWorkAction: "Связаться с автором",
  customWorkSubject: "CueList — работа под группу",
  customWorkIntro: "Что из этого нужно и для какой группы:",
  privacy:
    "Программа работает только в вашей локальной сети: она обращается к REAPER на вашем компьютере и ничего никуда не отправляет.",
  basedOn: "Основано на",
  licence: "Лицензия",
};

const en: typeof ru = {
  prev: "Previous song",
  play: "Play",
  stop: "Stop",
  next: "Next song",
  noSong: "No song selected",

  repeatOn: "Repeat is on in REAPER — the song will loop",
  soloOn: "A track is soloed in REAPER — the rest of the playback is silenced",
  lastTrack: "LAST TRACK",
  soloOnTag: "SOLO ON",

  online: "online",
  offline: "offline",
  offlineHint:
    "Check the Wi-Fi and that REAPER is running — the app reconnects by itself",
  commandLost: "The command did not get through, press again",

  setlist: "Setlist",
  setlistEditor: "Setlist editor",
  edit: "Edit",
  moveUp: "Move up",
  moveDown: "Move down",
  enableSong: "Include or skip the song in the setlist",
  songs: "Songs",
  noSongs: "The project has no named regions",
  allSkipped:
    "Every song is switched off — turn on the ones you play in the setlist editor",

  blockStart: "A block starts here",
  blockStartHint: "Make this song the start of a block",
  blockName: "Block name",
  blockDefaultName: "Block",
  endOfBlock: "End of block",
  lastSongOfBlock: "Last song of the block",

  searchPlaceholder: "Search songs…",
  searchClear: "Clear the search",
  nothingFound: "Nothing found",

  selectAll: "Select all",
  resetAll: "Reset all",
  saveHint:
    "Leaving the editor saves the project: the order, the skipped songs and the blocks stay in the file",

  about: "About",
  tagline: "Control playback from a phone or tablet",
  includes: "Includes code from",
  reportProblem: "Report a problem",
  reportSubject: "CueList — a message",
  reportIntro: "Describe the problem or what you would like to see:",
  emailFallback: "Or write to:",
  copied: "The details are copied — paste them into the message",
  close: "Close",
  version: "Version",
  author: "Author",
  contacts: "Get in touch",
  site: "Website and manual",
  checkUpdates: "Check for updates on the website",
  telegram: "Telegram",
  email: "Email",
  github: "GitHub",
  donate: "Support the author",
  aboutHint:
    "Tell me if something is broken or you need a change — I answer and take it into the next releases.",
  customWork:
    "A REAPER project built around your band? The app changed for the way you work? Your own branding on it? Your crew taught to run it? All of that is possible — contact me and we will talk it over.",
  customWorkAction: "Contact the author",
  customWorkSubject: "CueList — work for a band",
  customWorkIntro: "Which of these you need, and for which band:",
  privacy:
    "The app works inside your local network only: it talks to REAPER on your computer and sends nothing anywhere.",
  basedOn: "Based on",
  licence: "Licence",
};

export type MessageKey = keyof typeof ru;

const MESSAGES: Record<Lang, typeof ru> = { ru, en };

function detectLang(): Lang {
  const languages = [navigator.language, ...(navigator.languages ?? [])];
  return languages.some((l) => l?.toLowerCase().startsWith("ru")) ? "ru" : "en";
}

export const lang: Lang = detectLang();

export function t(key: MessageKey): string {
  return MESSAGES[lang][key] ?? MESSAGES.ru[key] ?? key;
}

/**
 * A number with the word for songs in the right form: "1 песня", "2 песни", "5 песен". Russian needs three forms and
 * English two, and a setlist count is the one place in the app where a number is glued to a noun.
 */
export function songsCount(count: number): string {
  if (lang === "en") {
    return `${count} ${count === 1 ? "song" : "songs"}`;
  }

  const lastTwo = count % 100;
  const last = count % 10;

  if (lastTwo >= 11 && lastTwo <= 14) {
    return `${count} песен`;
  }
  if (last === 1) {
    return `${count} песня`;
  }
  if (last >= 2 && last <= 4) {
    return `${count} песни`;
  }

  return `${count} песен`;
}
