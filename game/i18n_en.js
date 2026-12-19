/* Английский интерфейс (канон п. 39). Грузится только в английском режиме (window.QQ_LANG === "en"),
   после graph_en.js и до engine.js. Русская версия этот файл не видит и не меняется.

   Как работает: движок пишет интерфейс по-русски, как раньше; этот слой переводит то, что попало
   на экран. Словарь ключуется русской строкой (она и есть «ru» в паре ru→en):
   - EXACT — точная строка (после обрезки пробелов);
   - PAT — шаблоны для строк с числами и подстановками;
   - составные строки «a · b · c» и «…» в «ёлочках» переводятся по частям;
   - HTML — целые блоки прозы из index.html (вступление, «О чём игра», «Об игре и помощь», титры).
   Перевод идёт по текстовым узлам и атрибутам (aria-label, title, placeholder, alt) — сразу и через
   MutationObserver. Всё, что осталось с кириллицей, копится в window.QQ_I18N_MISSING (для e2e).
   window.QQ_T(s) — перевод строки для мест, где текст не попадает в DOM (canvas, «поделиться»). */
(function () {
  "use strict";
  var TITLE = "The One Who Stayed"; // английское название (автор, 27.11.2026; канон п. 36)
  var TITLE_HTML = '<span class="h-a">The One</span><br><span class="h-b" data-t="Who Stayed">Who Stayed</span>';
  var CYR = /[А-Яа-яЁё]/;

  var STEP = { "один шаг": "one step", "два шага": "two steps", "три шага": "three steps", "четыре шага": "four steps", "пять шагов": "five steps" };
  var LACK = { "силы": "strength", "ума": "brains", "чуткости": "heart", "воли": "will", "дара": "gift", "сил": "strength", "упрямства": "stubbornness" };

  var EXACT = {
    // шапка и меню
    "Я": "Me", "Пути": "Paths", "Моя жизнь": "My Life", "Хор": "Choir", "Режим автора: состояние": "Author mode: state",
    "меню ↓": "menu ↓", "12 · Кемерово": "12 · Kemerovo", "Кемерово": "Kemerovo",
    "Кузбасс, 1996–2061. Одна жизнь, девять дорог и Хор тех, кем я был и кто не вернулся.": "The Kuzbass, 1996–2061. One life, nine roads, and a Choir of everyone I was who never came back.",
    "Продолжить": "Continue", "Новая жизнь": "New Life", "с лета 1996-го, мне семь": "from the summer of 1996, I'm seven",
    "Одна жизнь": "One Life", "как у всех людей: одна смерть, и отката нет": "like everyone else: one death, no rewind",
    "Разделы": "Sections", "О чём игра": "What this game is about", "Эверетт, квантовое бессмертие и правила дара": "Everett, quantum immortality and the rules of the gift",
    "Тетрадь Хора": "The Choir Notebook", "все, кем я был и кто не вернулся": "everyone I was who never came back",
    "все развилки: что прожито, а что ещё в тумане": "every fork: what I've lived and what's still in the fog",
    "дороги к финалам, где я уже был или куда иду": "roads to endings I've reached or am heading for",
    "Письмо деда": "Grandfather's Letter", "что на самом деле происходит. Все разгадки": "what's really going on. Every answer",
    "Дополнение · «Трое до рассвета»": "Expansion · Three Before Dawn",
    "ночь без откатов: успеть спасти троих, пока молва не дошла до участкового": "a night with no rewinds: save three people before the rumor reaches the local cop",
    "Дополнение · «Сорок первая строка»": "Expansion · The Forty-First Line (Russian only)",
    "ночь Глеба Ростоцкого: дрейф, Реестр везунчиков и мир, где мама жива": "Gleb Rostotsky's night: the Drift, the Registry of the Lucky, and a world where Mom is alive",
    "звук: вкл": "sound: on", "звук: выкл": "sound: off", "об игре и помощь": "about & help", "ещё…": "more…", "титры": "credits",
    "сохранить прогресс в файл": "save progress to a file", "загрузить из файла": "load from a file", "код": "code", "Код": "Code", "ввести": "enter",
    "режим автора: вкл": "author mode: on", "режим автора: выкл": "author mode: off", "аналитика: вкл": "analytics: on", "аналитика: выкл": "analytics: off",
    "начать всё заново (стереть прогресс)": "start over (erase all progress)", "точно? нажми ещё раз — всё сотрётся": "sure? tap again and everything is erased",
    "Разрешить анонимную статистику? Без имени и почты: общие счётчики игроков («эту смерть получили…») и Яндекс Метрика.": "Allow anonymous statistics? No name, no email: shared player counters (\"this death was found by…\") and Yandex Metrica.",
    "разрешить": "allow", "нет": "no",
    "Стол у окна: лампа, детская панамка в вишнях, тельняшка, шахтёрская лампа с жетоном 246, письмо «Коле», наручные часы, камертон, всё на ворохе дедовых записок; за окном комета над шахтой": "A table by the window: a lamp, a child's sun hat with cherries, a striped sailor's shirt, a miner's lamp with tag 246, a letter \"For Kolya\", a wristwatch, a tuning fork, all on a heap of Grandfather's notes; outside, a comet over the mine",
    // предметы натюрморта
    "панамка": "the sun hat", "тельняшка": "the striped shirt", "часы": "the watch", "настольная лампа": "the desk lamp", "камертон": "the tuning fork",
    "окно": "the window", "шахтёрская лампа": "the miner's lamp", "письмо «Коле»": "the letter \"For Kolya\"",
    "поплавок": "a fishing float", "очки для чтения": "reading glasses", "сухая гвоздика": "a dried carnation", "пробка от «Жигулёвского»": "a Zhigulevskoye bottle cap",
    "гильза": "a shell casing", "двушка": "a two-kopeck coin", "огарок свечи": "a candle stub", "ещё не прожито": "not lived yet", "пусто": "empty",
    // вступление и согласие
    "Начать": "Begin", "В меню": "To the menu", "Разрешаю": "Allow", "Не сейчас": "Not now",
    // глава, сцена, выборы
    "Дальше": "Next", "Открыть Хор": "Open the Choir", "Открыть «Мою жизнь»": "Open My Life", "Титры": "Credits", "В главное меню": "Main menu", "в главное меню": "main menu",
    "≈ в другом мире всё было не так": "≈ in another world it was different", "◌ тело помнит": "◌ the body remembers", "◌ иначе, чем в прошлый раз": "◌ not like last time",
    "Хор помнит…": "The Choir remembers…", "Отката нет. И не надо.": "No rewind. And no need for one.", "Отката нет.": "No rewind.",
    "⋯ ты это уже прожил": "⋯ you've lived this already", "⋯ ты это уже видел": "⋯ you've seen this already",
    "Рыбаки молчат. Я почти никого из них не знаю, и они меня, кажется, тоже.": "The Fishermen are silent. I hardly know any of them, and I don't think they know me either.",
    "в другом мире я выбрал это": "in another world I chose this", "в прошлой жизни я выбрал это": "in a past life I chose this", "◌ память другой жизни": "◌ memory of another life",
    "не надо": "don't", "❄ холодок в затылке: здесь что-то не так": "❄ a chill at the back of my neck: something's wrong here", "◌ Хор о чём-то знает": "◌ the Choir knows something",
    "— — —": "— — —", "эта жизнь ещё пишется": "this life is still being written",
    "не хватает близости": "not close enough", "мир слишком сдвинулся": "the world has drifted too far", "мир ещё не сдвинулся": "the world hasn't drifted yet",
    "Хор ещё не знает столько смертей": "the Choir doesn't know that many deaths yet", "Хор ещё не прожил столько жизней": "the Choir hasn't lived that many lives yet",
    "в этой жизни этого не было": "that didn't happen in this life", "закрыто": "locked", "Я помню…": "I remember…", "ещё закрыто": "still locked",
    // смерть, пробуждение, лента
    "◀◀ держи, чтобы перемотать": "◀◀ hold to rewind", "Перемотать назад: удерживай или нажми": "Rewind: hold or tap", "▶ держи, чтобы вдохнуть": "▶ hold to breathe in",
    "28 ИЮЛЯ 1996, ОКОЛО ПОЛУДНЯ": "28 JULY 1996, AROUND NOON",
    "Воздух кончается раньше, чем темнота.": "The air runs out before the dark does.",
    "Сверху, через воду, тонкий девчачий голос считает: «…двадцать девять… тридцать…»": "From above, through the water, a thin girl's voice is counting: \"…twenty-nine… thirty…\"",
    "Потом чья-то рука хватает меня за майку раньше, чем кончается счёт.": "Then somebody's hand grabs my shirt before the counting runs out.",
    "Сверху, через воду, тонкий девчачий голос считает: «…сто девяносто… сто девяносто один…»": "From above, through the water, a thin girl's voice is counting: \"…one hundred ninety… one hundred ninety-one…\"",
    "Потом не остаётся ничего, даже счёта.": "Then there's nothing left, not even the counting.",
    "Андрей Николаевич Самохин": "Andrei Nikolayevich Samokhin", "7 лет. Чёрная заводь. Утонул у коряги.": "Age 7. Black Backwater. Drowned by the snag.",
    "Ника считает:": "Nika is counting:", "В ТОМ МИРЕ": "IN THAT WORLD", "в том мире": "in that world", "Тот, кто остался": TITLE,
    "сохранить картинку": "save the image", "ВКонтакте": "VK", "↗ поделиться надгробием": "↗ share the headstone", "редкая": "rare",
    "Если тебе сейчас тяжело не только в игре — в разделе": "If things are hard for you outside the game too, the", "«Об игре и помощь»": "About & help",
    "есть телефоны, по которым ответят.": "section has numbers where someone will answer.",
    "■ держи. Отката не будет": "■ hold on. There will be no rewind",
    "Хор молчит. Этот я не встанет за минуту до смерти и ничего из неё не вынесет. Так умирают все остальные.": "The Choir is silent. This me won't wake up a minute before his death and won't take anything away from it. That's how everyone else dies.",
    "Та же минута. Только теперь я знаю, чем она кончается.": "The same minute. Only now I know how it ends.",
    "…и я снова здесь, на несколько шагов раньше. Тело ещё помнит, как умирало, а голова уже прикидывает, где я ошибся.": "…and I'm here again, a few steps earlier. My body still remembers dying, and my head is already working out where I went wrong.",
    "Вдохнуть": "Breathe in", "Посмотреть ленту": "Look at the tape", "Вдохнуть и остаться в этой минуте": "Breathe in and stay in this minute",
    "Хор помнит больше. Вернуться ещё дальше назад": "The Choir remembers more. Go back further", "Хор помнит": "The Choir remembers",
    "◀◀ тяни ленту или тронь засечку": "◀◀ pull the tape or touch a notch", "лента этой жизни": "the tape of this life", "сейчас": "now",
    "↩ здесь началось": "↩ it started here", "◌ отсюда тянется": "◌ it runs from here", "дар не дотягивается": "the gift can't reach this far",
    "дальше лента склеена": "beyond that the tape is spliced", "дальше Хор не помнит": "beyond that the Choir doesn't remember",
    "туда, где всё началось, дар пока не дотягивается": "the gift can't reach back to where it all started yet", "Остаться в этой минуте": "Stay in this minute",
    // «Моя жизнь», «Пути», Тетрадь, «Я»
    "выбирал": "chose", "видел": "saw", "не видел": "didn't see", "смерть в Журнале": "death in the Notebook", "эта жизнь": "this life", "финал": "ending",
    "туман: ещё не прожито": "fog: not lived yet", "Тапни по сцене — откроется карточка с её развилками.": "Tap a scene to open a card with its forks.",
    "Уменьшить": "Zoom out", "Увеличить": "Zoom in", "вписать": "fit", "я здесь": "I'm here", "к якорю": "to the anchor", "тетрадь": "notebook", "Схема карандашом в тетради": "Pencil chart in a notebook", "обвёл — выбирал": "circled — chose", "буква — видел": "letter — seen", "ещё не видел": "not seen yet", "маркер — эта жизнь": "highlighter — this life", "двойная рамка — финал": "double box — ending", "стёрто — ещё не прожито": "erased — not lived yet", "щипок, Ctrl+колесо, тяни": "pinch, Ctrl+wheel, drag",
    "Куда ведут дороги": "Where the roads lead",
    "Здесь только дороги, по которым я уже шёл: к финалам, где я был, и к тем, куда иду в этой жизни (до сегодняшнего дня, не дальше). Подсказки открываются по ступеням: каким надо стать, главные развилки, весь путь.": "Only the roads I've already walked are here: to endings I've reached, and to the ones I'm heading for in this life (up to today, no further). Hints open in steps: who to become, the key forks, the whole road.",
    "Те, кем я был. Каждая строка — я, который не вернулся.": "The ones I was. Every line is a me who never came back.",
    "№": "No.", "когда": "when", "где и как": "where and how", "кто видел": "who saw", "Звук": "Sound", "Об игре": "About",
    "← Все пути": "← All paths", "умереть и вернуться": "die and come back", "Подсказка: каким стать": "Hint: who to become", "Путь до сегодня": "The road so far",
    "Главные развилки": "Key forks", "Весь путь": "The whole road", "Развернуть": "Expand", "Свернуть": "Collapse", "Показать в «Моей жизни»": "Show in My Life",
    "Пока ни одной дороги. Проживи — и она появится здесь: финал, до которого дошёл, или тот, к которому идёшь.": "No roads yet. Live, and one will appear here: an ending you reached, or the one you're heading for.",
    "пригодилось": "came in handy", "ещё не пригодилось": "hasn't come in handy yet", "просто память": "just a memory", "◌ и в другой жизни": "◌ in another life too",
    "Что я знаю": "What I know", "около полудня": "around noon",
    "Чёрная заводь. Утонул в семь лет. Вытащили через 252 секунды.": "Black Backwater. Drowned at seven. Pulled out after 252 seconds.",
    "Ника считала вслух.": "Nika counted out loud.", "Тетрадь пока пустая.": "The Notebook is empty for now.",
    "Что я вынес": "What I took away", "Это осталось от смертей этой жизни. Эхо-выбор, открытый такой памятью, подписан ⟲.": "This is what the deaths of this life left behind. An echo choice opened by such a memory is marked ⟲.",
    "Что со мной было": "What happened to me", "Это помнит не только тот, кто это пережил. Это помнит сюжет.": "It isn't only the one who lived through it who remembers. The story remembers too.",
    "Жизнь ещё не начата.": "No life has been started yet.",
    "Как батя": "Like Dad", "Участок": "The Section", "Эталон": "The Standard", "Физфак": "Physics", "Сорок два": "Forty-Two", "Партия": "The Survey Party",
    "Сварной": "Welder", "Куда угодно": "Anywhere", "Голоса": "Voices", "Остаться": "Stay", "пролог": "prologue", "якорь": "anchor", "после": "after",
    "ФИНАЛ": "ENDING", "⊣ ТУПИК": "⊣ DEAD END", "ЯКОРЬ": "ANCHOR", "жизнь ?": "life ?", "смерть, которой ещё не было": "a death that hasn't happened yet",
    "Моя жизнь: схема всех развилок": "My Life: a map of every fork", "убрать": "clear", "смерть": "death", "Смерть, которой ещё не было.": "A death that hasn't happened yet.",
    "тупик": "dead end", "Этот финал ещё скрыт.": "This ending is still hidden.", "Ещё не прожито.": "Not lived yet.", "Закрыть": "Close", "одна жизнь": "one life",
    "откроется, когда пройдёшь жизнь горноспасателя до конца": "opens once you've lived the mine rescuer's life to the end",
    "в разработке": "in development",
    "Убрать подсказки": "Hide hints",
    "выключить режим автора": "turn off author mode",
    "Начать заново?": "Start over?", "нажми ещё раз: эта жизнь оборвётся, Хор и «Моя жизнь» останутся": "tap again: this life will end, the Choir and My Life will stay",
    "Начать одну жизнь?": "Start One Life?",
    "Браузер не даёт прочитать сохранения.": "The browser won't let the game read saves.", "Сохранять пока нечего: ни одной жизни ещё не прожито.": "Nothing to save yet: no life has been lived.",
    "Прогресс сохранён в файл. Его можно загрузить на другом устройстве.": "Progress saved to a file. You can load it on another device.",
    "Файл не читается.": "The file can't be read.", "Это не файл сохранения этой игры.": "This isn't a save file for this game.", "заменить": "replace", "не надо": "don't",
    "Браузер не даёт записать сохранения.": "The browser won't let the game write saves.",
    "открыто: дополнение и письмо деда": "unlocked: the expansion and Grandfather's letter", "замки снова закрыты (кроме ?dev)": "locks closed again (except ?dev)",
    "все концы отмечены пройденными": "all endings marked as reached", "пройдено": "reached", "иду сюда": "heading here", "такого кода нет": "no such code",
    // «Детство», перечитать, титры
    "Детство": "Childhood", "Детство ты уже прожил, и не раз. Можно прожить его заново, а можно сразу перейти к выпускному.": "You've lived childhood before, more than once. You can live it again, or skip straight to graduation.",
    "Прожить детство заново": "Live childhood again", "Детство как в прошлый раз": "Childhood like last time", "Детство одним листом": "Childhood on one page",
    "все выборы детства на одном экране, без текста": "every childhood choice on one screen, no text", "К выпускному": "On to graduation",
    "лето 2007-го, мне восемнадцать": "summer 2007, I'm eighteen", "Назад к «Моей жизни»": "Back to My Life", "закрыть титры": "close the credits", "коснись — пауза": "tap to pause",
    // стихии (подсказки на точках Тетради)
    "вода": "water", "холод": "cold", "огонь": "fire", "воздух": "air", "порода": "rock", "люди": "people", "дорога": "the road",
    "А": "A", "Б": "B", "В": "C", "Г": "D", "Д": "E", "Е": "F", "Ж": "G", "З": "H", // буквы вариантов (LETTERS в движке)
    "Русский": "Русский",
    "ВОДА": "WATER", "ХОЛОД": "COLD", "ОГОНЬ": "FIRE", "ВОЗДУХ": "AIR", "ПОРОДА": "ROCK", "ЛЮДИ": "PEOPLE", "ДОРОГА": "ROAD"
  };

  function n(s) { return +s; }
  var PAT = [
    [/^Влияет: ([\s\S]*)$/, function (m) { return "Affects: " + m[1]; }],
    [/^мне (\d+)$/, function (m) { return "age " + m[1]; }],
    [/^◌ другая жизнь · (.*)$/, function (m) { return "◌ another life · " + T(m[1]); }],
    [/^в первый раз так же выбрали (\d+)% игроков(.*)$/, function (m) { return "the first time, " + m[1] + "% of players chose the same" + dev(m[2]); }],
    [/^сюда дошли (\d+)% игроков(?: \((\d+) из (\d+|\?\?)\))?(?: · в среднем за ([\d.]+) \S+ и (\d+) \S+)?$/, function (m) {
      return m[1] + "% of players made it this far" + (m[2] ? " (" + m[2] + " of " + m[3] + ")" : "") + (m[4] ? " · on average after " + m[4] + " " + (n(m[4]) === 1 ? "life" : "lives") + " and " + m[5] + " " + (n(m[5]) === 1 ? "death" : "deaths") : "");
    }],
    [/^≈ в другом мире всё было не так · (.*)$/, function (m) { return "≈ in another world it was different · " + T(m[1]); }],
    [/^осталось (\d+) секунд, (.*)$/, function (m) { return m[1] + " seconds left, " + m[2]; }],
    [/^⏱ (\d+) с$/, function (m) { return "⏱ " + m[1] + " s"; }],
    [/^(не успеть · )?−(\d+) с$/, function (m) { return (m[1] ? "too late · " : "") + "−" + m[2] + " s"; }],
    [/^⟲ память: (.*)$/, function (m) { return "⟲ memory: " + m[1]; }],
    [/^◌ память другой жизни: (.*)$/, function (m) { return "◌ memory of another life: " + m[1]; }],
    [/^\+ в памяти: (.*)$/, function (m) { return "+ remembered: " + m[1]; }],
    [/^не хватает (.+)$/, function (m) { return "not enough " + m[1].split(/ (или|и) /).map(function (w) { return w === "или" ? "or" : w === "и" ? "and" : (LACK[w] || w); }).join(" "); }],
    [/^слишком много (.+)$/, function (m) { return "too much " + m[1].split(" и ").map(function (w) { return LACK[w] || w; }).join(" and "); }],
    [/^(.*) · хватило$/, function (m) { return m[1] + " · enough"; }],
    [/^(.*) · не хватило, выручило другое$/, function (m) { return m[1] + " · not enough, something else pulled me through"; }],
    [/^(.*) · не хватило$/, function (m) { return m[1] + " · not enough"; }],
    [/^дар дотягивается на (.+), дальше лента засвечена$/, function (m) { return "the gift reaches back " + (STEP[m[1]] || m[1]) + ", beyond that the tape is burned"; }],
    [/^эту смерть получили (\d+)% игроков(.*)$/, function (m) { return m[1] + "% of players got this death" + dev(m[2]); }],
    [/^Открыто сцен: (\d+) из (\d+|\?\?)$/, function (m) { return "Scenes opened: " + m[1] + " of " + m[2]; }],
    [/^финалов:? (\d+) из (\d+|\?\?)$/, function (m) { return "endings " + m[1] + " of " + m[2]; }],
    [/^смертей:? (\d+) из (\d+|\?\?)$/, function (m) { return "deaths " + m[1] + " of " + m[2]; }],
    [/^…и я здесь: (.*)\. Дальше — не прожито\.$/, function (m) { return "…and I'm here: " + m[1] + ". Beyond this, not lived yet."; }],
    [/^Хор знает (\d+) смертей из (\d+|\?\?)$/, function (m) { return "the Choir knows " + m[1] + " deaths of " + m[2]; }],
    [/^стихий (\d+) из (\d+|\?\?)$/, function (m) { return "elements " + m[1] + " of " + m[2]; }],
    [/^прожито жизней:? (\d+)(?: из (\d+|\?\?))?$/, function (m) { return "lives lived " + m[1] + (m[2] ? " of " + m[2] : ""); }],
    [/^Жизнь (\d+)$/, function (m) { return "Life " + m[1]; }],
    [/^жизнь (\d+)$/, function (m) { return "life " + m[1]; }],
    [/^Общий Хор: в среднем каждый из нас умирал (\d+) раза?\.(.*)$/, function (m) { return "The shared Choir: on average each of us has died " + m[1] + (n(m[1]) === 1 ? " time." : " times.") + dev(m[2]); }],
    [/^Моя самая редкая смерть: ✝ (.+), (\d{4}) — её нашли (\d+)% игроков(.*)\.$/, function (m) { return "My rarest death: ✝ " + T(m[1]) + ", " + m[2] + " — found by " + m[3] + "% of players" + dev(m[4]) + "."; }],
    [/^развилок: (\d+) из (\d+|\?\?)$/, function (m) { return "forks: " + m[1] + " of " + m[2]; }],
    [/^дорожек открыто: (\d+) из (\d+|\?\?)$/, function (m) { return "lanes open: " + m[1] + " of " + m[2]; }],
    [/^впереди: (\d+|\?\?) финалов$/, function (m) { return "ahead: " + m[1] + " endings"; }],
    [/^(\d+|\?\?) смертей$/, function (m) { return m[1] + " deaths"; }],
    [/^(\d+|\?\?) сцен$/, function (m) { return m[1] + " scenes"; }],
    [/^Подсвечен путь к «(.+)»\.$/, function (m) { return "Highlighted: the road to “" + T(m[1]) + "”."; }],
    [/^в Журнале: (.*)$/, function (m) { return "in the Notebook: " + m[1]; }],
    [/^(.*?)(?: · )?ещё не найдено смертей: (\d+)$/, function (m) { return (m[1] ? T(m[1]) + " · " : "") + "deaths not found yet: " + m[2]; }],
    [/^откроется, когда увидишь (\d+) финала?о?в? из (\d+|\?\?) \(сейчас (\d+)\)$/, function (m) { return "opens once you've seen " + m[1] + " of " + m[2] + " endings (now " + m[3] + ")"; }],
    [/^(\d+) (строка|строки|строк)$/, function (m) { return m[1] + (n(m[1]) === 1 ? " line" : " lines"); }],
    [/^В файле: прожито жизней (\d+), строк в Тетради Хора (\d+)(?:, сохранено ([\d-]+))?\. Текущий прогресс на этом устройстве заменится\.$/, function (m) {
      return "In the file: " + m[1] + " lives lived, " + m[2] + " lines in the Choir Notebook" + (m[3] ? ", saved " + m[3] : "") + ". Your current progress on this device will be replaced.";
    }],
    [/^(— )?Мне было (\d+)\. ([\s\S]*)$/, function (m) { return (m[1] || "") + "I was " + m[2] + ". " + m[3]; }],
    [/^✓ ([\s\S]+)$/, function (m) { var r = tr(m[1]); return r == null ? null : "✓ " + r; }],
    [/^финалы: (\d+) из (\d+|\?\?)$/, function (m) { return "endings: " + m[1] + " of " + m[2]; }],
    [/^тупики: (\d+) из (\d+|\?\?)$/, function (m) { return "dead ends: " + m[1] + " of " + m[2]; }],
    [/^режим автора: (вкл|выкл)$/, function (m) { return "author mode: " + (m[1] === "вкл" ? "on" : "off"); }],
    [/^В([\d.]+)$/, function (m) { return "L" + m[1]; }],
    [/^🔒 (.+)$/, function (m) { var r = tr(m[1]); return r == null ? null : "🔒 " + r; }],
    [/^режим автора: (\d+) финала?о?в? из (\d+|\?\?)$/, function (m) { return "author mode: " + m[1] + " of " + m[2] + " endings"; }],
    [/^«(.+)»$/, function (m) { return "“" + T(m[1]) + "”"; }],
    [/^(\d+)$/, null]
  ];
  function dev(s) { return (s || "").replace(/ из /g, " of ").replace(/смертей/g, "deaths").replace(/игроков/g, "players"); }

  var cache = Object.create(null);
  function tr(s) {
    if (!CYR.test(s)) return s;
    if (s in cache) return cache[s];
    var out = null;
    if (Object.prototype.hasOwnProperty.call(EXACT, s)) out = EXACT[s];
    for (var i = 0; out == null && i < PAT.length; i++) {
      var m = PAT[i][0].exec(s);
      if (m && PAT[i][1]) { var r = PAT[i][1](m); if (r && !CYR.test(r)) out = r; }
    }
    if (out == null && s.indexOf(" · ") > 0) { // составная строка: по частям
      var parts = s.split(" · ").map(tr);
      if (parts.every(function (p) { return p != null; })) out = parts.join(" · ");
    }
    cache[s] = out;
    return out;
  }
  function T(s) { var r = tr(s); return r == null ? s : r; }

  // ---------- целые блоки прозы из index.html
  var HTML = {
    // письмо деда (#lore) — полный перевод; русский источник: index.html/play.html #lore и docs/lore_ded.md
    "#lore .lore-letter": "<p class=\"mono kicker\">A letter from the next crack over</p><h3>To Andryusha. From the next crack over</h3><p>I'm writing to you from where nobody grows old. You and I never met: I was gone three years before you were born. But I hear you, all of you, every minute of yours, and every death too. That's how the thing we share works. If you've read this far, you've come far enough to understand. The rest I'll tell you myself.</p><h3>The Tuning Fork</h3><p>On the twelfth of April, sixty-one, the day Gagarin flew around the globe, I dove through a hole in the ice on the Ob Sea, the reservoir near Novosibirsk, and struck the tuning fork on myself. It was foolish, a boy's stunt, but I had done my sums. By then I already knew from Everett that at every event the world splits into branches, and the observer in each branch is sure there was only one outcome. I wanted to see what happens to a man who is supposed to die.</p><p>I did die that night. And I woke up a minute before my death, on the ice, with my sleeves soaked. Ever since, my brain has rung like a tuning fork after you strike it: one note, thin, and it hears the neighboring branches. When a neighboring me dies, his last minute flows into me. I passed this gift on to your father, sleeping. And through your father it came to you. Awake this time.</p><p>On the watch I wore back then, a Shturmanskie, a Soviet navigator's watch, I had them engrave \"SYNCHRONIZE WATCHES. 12.04.61\". Read the date backwards and you get four-twelve. I loved rhymes like that. Later it turned out the rhyme was no joke. It was the hour when everything happens.</p><h3>Four-twelve</h3><p>Toward morning a person's body is at its coldest, and the tuning fork needs cold. That's why your father wakes up every night at four-twelve and smokes on the balcony, though he knows nothing about me. That's why I began my experiments at four-twelve. And that's why at four-twelve everything will come together.</p><p>The laboratory under the Glubokaya mine, six hundred and forty meters down, was built for me. It's cold there, dark, and there's almost no cosmic background. Forty experiments in twenty-five years. Forty times I died down there on purpose and came back.</p><h3>Experiment 41</h3><p>On the twenty-eighth of January, eighty-six, at four-twelve, there was a gas outburst in the mine. Up above hung the same comet that will hang over you. I tried to bring the shift out, six men. I died and rewound, died and rewound. I called Vadim, my student, one last time and said: \"Synchronize watches. I've lost count of how many times I've been here.\"</p><p>My rewind was short, a few minutes. And in those minutes there wasn't a single version where all six lived. I went through every one. That's when I understood what you will have to understand too: the gift is not all-powerful. It saves you only where there is a second of choice.</p><p>In your world I died seventh. But from the inside, Andryusha, nobody sees his own death. Somewhere I walked out of that outburst. Only the branch where that's possible lies so far away that there's no grandmother of yours in it, and no father of yours. That's where I live now. That's what I mean when I say the next crack over.</p><h3>How your gift works</h3><p>You die, and you're standing a minute before your death. You haven't become stronger, or smarter, or kinder: another you died, the one next door, who chose differently. All you got was his memory. That's why death for you isn't a punishment. It's knowledge. It took me twenty-five years to learn to remember it.</p><p>The louder the tuning fork rings in you, the further back you can rewind. At first a single step, then several. A quiet gift gives you only a chill at the back of your neck: something's wrong. A strong one shows you the trouble before it happens.</p><p>All the ones who died in your place don't go anywhere. Their last minutes ring in you on one note, like a kettle just before it clicks off. When I was young I sang in the miners' choir, which is why they called me the Choirmaster. So this I called the Choir. The notebook you keep has the same columns as mine: when, where and how, who saw.</p><h3>Why the world drifts</h3><p>If you just survive, the world stays almost the same. If you bend fate to suit yourself on purpose, to win, to cheat, to sell your death, then every time you get moved into a branch where what you wanted came true. Branches like that are unlikely, and something around you is off in them. Only what you didn't remember yourself changes. In your head everything is right, but the sign at the mine gate already reads differently. Your father, it turns out, quit smoking. The street has another name.</p><p>A little of that drift is just strange small things. A lot of it is a world where nobody knows you. I know what I'm talking about. That's where I went.</p><h3>Blood</h3><p>In ninety-six, in the hospital, they took two vials of your blood. Vadim Lunyov took them, my student. He came passing himself off as \"a doctor from Tomsk.\" In ninety-eight, the year of the default, when the department hadn't been paid in half a year, he sold those vials and a copy of my archive to a foreign foundation called Orpheus. He has suffered over it all his life. Don't hold more against him than he holds against himself.</p><p>By the forties they'll make a \"Second Chance\" out of your blood: one rewind after death, for those who can pay. Every such procedure is a copy of your tuning fork and rings in your key. One night you'll hear them: strangers' voices on your note.</p><p>And after that comes what I feared most. People who think they won't die stop being afraid of war. Each of them is sure he'll be the one in the branch that survives. They'll call that war the Wager. They'll cut down the forests in Shoria for it, and by sixty-one the Tom will run dry.</p><h3>The Wall</h3><p>The gift doesn't save you from a slow death. From dust in the lungs, from cancer, from old age. There's no moment there in which the you next door might have chosen otherwise: a person simply fades. Your father, whom neither methane nor a cave-in could take, will die of dust. And by seventy-two you too, whoever you become, will run up against this wall. You'll have nothing left to branch from.</p><h3>The seam</h3><p>When all your lives stop branching, they'll have to come together into one. It will happen on the twenty-eighth of July, twenty sixty-one, at four-twelve, exactly sixty-five years after you drowned. For four minutes, until four-sixteen, the end of your life will touch its beginning. Under the night water you'll see a July day and a boy by the snag.</p><p>It's the only place where you can pass through time. There's no time machine: there's only this seam and one night. That's why you'll come to the backwater from any life, from Bangkok, from Yakutia, on foot from the river's source. Whoever doesn't come will dissolve in the distance.</p><h3>Who pulled you out</h3><p>You pulled yourself out.</p><p>The old man in the striped sailor's shirt who came out of the willows in ninety-six, brought you back and left his storm jacket on you, was you at seventy-two. Your grandmother recognized you in him and whispered \"Tisha…?\" She didn't mistake the face: at seventy-two a grandson looks like his grandfather. The scar on the old man's palm and the boy's is the same one, from the same snag.</p><p>The glint on the bottom that you dove for is your own watch. It slipped off the old man's wrist in the seam and stopped at four-twelve a few minutes before you dove. My real watch was with Vadim the whole time: before going down to the lab we took off all metal. If you brought it up from the bottom, then now the same Shturmanskie is with you and with Vadim both. One thing from two branches.</p><p>The storm jacket goes around in a circle too. You left it on yourself as a boy, your grandmother kept it in her trunk, your father gave it to you, saying, \"Must be Granddad's.\" It isn't mine, Andryusha. It's no one's. It has no beginning.</p><p>If in sixty-one you do exactly in the water what you saw in ninety-six, the loop will close clean. Do even one thing differently, and you'll get one more world, a little further from ours.</p><h3>What you can do after</h3><p>Once you've pulled yourself out, you'll find yourself in the willows, and you'll have several roads. Which of them are open depends on who you've become.</p><p>You can go back nowhere and step sideways, into the worlds where nobody grows old. That's immortality, pure, and loneliness. We'll be close, you and I, but we won't meet. Now and then you'll hear my \"Synchronize watches\" from the next crack over.</p><p>You can go back to your one and only life and let the gift fade. If the world hasn't drifted too far and someone is there waiting for you.</p><p>You can not dive at all. Then there's no carrier, no blood, no Orpheus, no Wager, and the Tom runs full. Sonka will change the flowers on a small headstone.</p><p>You can open the Choir to everyone, not just yourself. For one minute everyone will remember how they died in a neighboring world, and every copy of your tuning fork will go silent.</p><p>You can stand on the seam and not leave, and go from there to everyone who is about to die. That's what I was trying to do in eighty-six. You'll manage it.</p><p>And there's one more road, the hardest. To stay in ninety-six. To have a beer with your own young father. To go to Vadim and prove to him who you are, so that he doesn't sell the vials. For that you need to know his whole truth, close the loop clean, and not let the world drift. If you make it, the boy will grow up with the gift but without the world's trouble. And you'll be buried unidentified.</p><p>I'd choose the last one. But I already chose for six men once and lost count. Choose for yourself.</p><h3>Numbers I loved</h3><p>Two hundred and fifty-two is four minutes, twelve seconds, in seconds. That's how long you lay under the water, how far Nika counted.</p><p>Forty-one is my last experiment. Forty-two is the same experiment on you, the one that will work someday.</p><p>Sixty-five years, from your Root to the seam.</p><p>And forty. If one day you pull the boy out faster, Nika will only count to forty. Then the gift won't wake, and he'll live one life, like everybody. That's a good ending too. Maybe the best one.</p><p>Synchronize watches, Andryusha.</p><p>Your grandfather, Tikhon Savelyevich Samokhin. The Choirmaster.</p>",
    "#askstats .ask-wrap": '<p class="mono kicker">Before we start</p><h2>May I keep count?</h2>' +
      '<p class="ilead">I have one favor to ask. Please let the game collect anonymous statistics.</p>' +
      '<p>I\'m making this game on my own, and I really need to know where players get stuck, which deaths they find most often, and at what point they give up. Without that I\'m editing blind.</p>' +
      '<p>No personal data: no name, no email, no contacts. The game only sends a random number and markers like "reached graduation" or "died on the bridge." The Yandex Metrica counter sees the usual technical details of a visit, such as your device and browser type.</p>' +
      '<p>In return you\'ll see how many players found the same death as you, and how many made the same choice.</p>' +
      '<p class="dim tiny">If you change your mind, the menu has an "analytics: on/off" button. Details are under "About &amp; help."</p>' +
      '<div class="ask-btns"><button id="ask-yes" class="choice main-cta"><span class="cta-l">Allow</span></button><button id="ask-no" class="choice main-cta ghost-choice"><span class="cta-l">Not now</span></button></div>',
    "#intro .intro-wrap": '<div class="islide" data-k="0">' +
      '<p class="mono kicker">Princeton, 1957</p>' +
      '<p class="ilead">In 1957 a young physicist named Hugh Everett proposed an unusual explanation of how quantum mechanics works.</p>' +
      '<p>According to quantum theory, a particle can be in several states at once. Yet when we measure it, we always get just one of the possible results. Why this happens, and what becomes of the other possibilities, physicists still can\'t say for certain.</p>' +
      '<p>Everett suggested that the other possibilities don\'t disappear. Each of them plays out in its own branch of the universe. In one branch the particle ends up in one state, in another it ends up in another. And in each of these branches there is an observer for whom his own version of events is the one that happened.</p>' +
      '<p>That is how the many-worlds interpretation of quantum mechanics was born.</p>' +
      '<p>If the theory is true, then each of us exists in countless versions too. Somewhere we made a different decision, met different people, or lived a completely different life.</p>' +
      '<p class="mono kicker ikick2">Quantum immortality</p>' +
      '<p class="ilead">The many-worlds interpretation gave rise to another curious hypothesis: quantum immortality.</p>' +
      '<p>Imagine that a chance event gives a person a fifty percent chance of survival. According to this hypothesis, in one branch of the universe he dies, and in another he stays alive.</p>' +
      '<p>To the people around him, he may be dead. But he himself goes on experiencing the world in the branch where he survived.</p>' +
      '<p>Follow this logic, and no matter how many times a person comes close to death, he will always find himself among the living.</p>' +
      '<p>Of course, this is only a hypothesis. There is no scientific evidence for it.</p>' +
      '<p>But imagine that one day it turned out to be true.</p>' +
      '<p>What if, after dying, you opened your eyes and found that you were still alive? What if the world around you was familiar, the same people were beside you, but some events of your life had gone quite differently?</p>' +
      '<p>And above all, what if you remembered both lives?</p>' +
      '<p class="ilead">That is where our story begins.</p></div>',
    ".title-head h1": TITLE_HTML,
    "#title .warn": '<summary><span class="age mono">16+</span> Heavy themes: death, suicide, war. If you\'re struggling, <button class="link" id="warn-help">helplines</button>. <span class="warn-more">more</span></summary>' +
      '<p>The game contains death, including the death of a child, suicidal thoughts, mental illness and refusing treatment, gambling with a deadly outcome, mine disasters, and a fictional war. If you\'re having a hard time right now, the "About &amp; help" section lists phone numbers where someone will answer.</p>',
    "#howto .znanie": '<p class="mono kicker">Science and fiction</p>' +
      '<h2>What this game is about</h2>' +
      '<p class="lead">Andrei was born in Kemerovo in 1989. In the summer of 1996 he drowned in Black Backwater on the Tom River. Four minutes and twelve seconds later he was breathing again.</p>' +
      '<p>Since then a great deal in his life has changed, including his very idea of what death is.</p>' +
      '<p>The game is built on two ideas: the many-worlds interpretation of quantum mechanics and the hypothesis of quantum immortality.</p>' +
      '<p class="tiny"><button id="btn-intro-again" class="link">reread the introduction</button></p>' +
      '<h3>Hugh Everett and the many-worlds interpretation</h3>' +
      '<p>In 1957 a young American physicist, Hugh Everett, proposed his own answer to one of the fundamental questions of quantum mechanics.</p>' +
      '<p>According to quantum theory, a particle can be in several states at once. Yet when we measure it, we always get only one result. In the traditional interpretation the other possibilities vanish: the so-called collapse of the wave function takes place.</p>' +
      '<p>Everett suggested that there is no collapse at all. Every possible result comes true, but each in its own branch of the universe.</p>' +
      '<p>In one branch the experiment ends with one result, in another with another. And in each of them there is an observer who sees only the result he got himself.</p>' +
      '<p>A curious thing follows from this idea: if the universe really works this way, then somewhere there are other versions of each of us. People who once made a different choice, met different people, and lived completely different lives.</p>' +
      '<p>Today this concept is known as the many-worlds interpretation of quantum mechanics. It remains one of the most debated interpretations of quantum theory.</p>' +
      '<figure class="diagram"><svg viewBox="0 0 320 170" role="img" aria-label="Diagram: a life branches; there is no observer in the branches where he dies, so he always ends up in a living branch">' +
      '<g fill="none" stroke-width="2" stroke-linecap="round"><path d="M20 85 H90" class="d-live"/><path d="M90 85 C120 85 120 40 150 40" class="d-dead"/><path d="M90 85 C120 85 120 125 150 125" class="d-live"/><path d="M150 125 C180 125 180 95 210 95" class="d-live"/><path d="M150 125 C180 125 180 155 210 155" class="d-dead"/><path d="M210 95 C240 95 240 70 270 70" class="d-dead"/><path d="M210 95 C240 95 240 115 300 115" class="d-live"/></g>' +
      '<g class="d-cross" font-size="16" text-anchor="middle"><text x="158" y="45">✝</text><text x="218" y="160">✝</text><text x="278" y="75">✝</text></g><circle cx="20" cy="85" r="4" class="d-dot"/><circle cx="300" cy="115" r="4" class="d-dot"/>' +
      '<text x="20" y="108" class="d-label" text-anchor="middle">1996</text><text x="300" y="138" class="d-label" text-anchor="middle">2061</text></svg>' +
      '<figcaption>Every fork splits the world. Where I died, I\'m no longer there, and nobody is left to notice. That\'s why, from the inside, I always end up in a living branch.</figcaption></figure>' +
      '<h3>Quantum immortality</h3>' +
      '<p>Another hypothesis grew out of the many-worlds interpretation: quantum immortality. In the late twentieth century it was discussed by scientists such as Hans Moravec and Max Tegmark.</p>' +
      '<p>Imagine an event after which a person may either die or stay alive.</p>' +
      '<p>If the many-worlds interpretation is right, both outcomes come true in different branches of the universe. In one the person dies. In the other he survives.</p>' +
      '<p>To the people around him he may be dead. But from his own point of view, his existence goes on in the branch where he stayed alive.</p>' +
      '<p>If such a situation happens again and again, each time he will find himself among the survivors.</p>' +
      '<p>This is a thought experiment, not a proven law of physics. But Andrei\'s story begins with exactly this assumption.</p>' +
      '<h3>Where the science ends</h3>' +
      '<p>In the world of the game, quantum immortality really exists. But Andrei has a trait that other people don\'t.</p>' +
      '<p>He can keep the memories of the life he has lived and carry his mind into neighboring branches of the universe. Sometimes into events that have already happened to him. Sometimes into a life he never lived.</p>' +
      '<p>For everyone around him, things unfold naturally. They remember their own history, their own actions, and their own relationships with Andrei.</p>' +
      '<p>But he remembers the other versions too.</p>' +
      '<p>Gradually it turns out that his meddling doesn\'t go unnoticed. By changing his own fate, Andrei also changes the world he ends up in. The further he goes, the less that world resembles the one he once left.</p>' +
      '<p>That is what the story of the game is built on.</p>' +
      '<h3>How it works in the game</h3>' +
      '<ul class="rules">' +
      '<li><b>Death.</b> The hero\'s death doesn\'t end the game. His mind goes on in another branch of the universe, where he stayed alive, and he keeps the memories of what he lived through.</li>' +
      '<li><b>Return.</b> Andrei can go back to events of his past. How far back he can reach depends on his state and the experience he has gathered. Not every mistake can be fixed right away.</li>' +
      '<li><b>The Choir.</b> The shadows of those Andrei was in other lives. They keep the memory of his past and gradually become part of his inner world.</li>' +
      '<li><b>Chance.</b> There is no chance. Events in the game depend on the hero\'s decisions, his actions, and the kind of person he has become. Every choice shapes the life that follows. Even the same choice can lead to different consequences in different lives.</li>' +
      '<li><b>Growth.</b> Instead of the usual numerical stats, the game describes Andrei\'s inner state. In the "Me" section you can see how his personality changes under the weight of what he has lived through.</li>' +
      '<li><b>And more.</b> The game has many other mechanics. Discovering them is up to the player.</li>' +
      '</ul>' +
      '<h3>A story to live through</h3>' +
      '<p>This is the story of an ordinary man who was given the chance to live more than one life.</p>' +
      '<p>He can fix mistakes, win back what was lost, change his own past. But with every new attempt it gets harder for him to tell which of his lives was the real one.</p>' +
      '<p>And whether anything is left at all of the world where it all began.</p>',
    "#about": '<button class="close ghost">×</button><h2>About &amp; help</h2>' +
      '<p>This is a story about one ordinary life in which you can\'t die. Death in the game is neither a punishment nor advice. It is the memory of those who didn\'t come back, and of those who waited for them.</p>' +
      '<p>If you\'re feeling bad right now and want to talk to someone: <b>findahelpline.com</b> lists free, confidential helplines in most countries. In the US, call or text <b>988</b>. In the UK and Ireland, Samaritans: <b>116 123</b>. In Russia: <b>8-800-333-44-34</b> (adults) and <b>8-800-2000-122</b> (children and teens), both free. Emergency services: <b>112</b> (<b>911</b> in North America).</p>' +
      '<p>The voices, the gift and the rewinds in the game are fiction. In real life, don\'t stop taking medication without a doctor.</p>' +
      '<p>All characters, mines, organizations, Orpheus, Second Chance, the Wager, and all events after 2026 are fictional. Any resemblance to real people, companies or states is coincidental.</p>' +
      '<p id="privacy-note" class="tiny">The game doesn\'t ask for a name, an email or registration. Progress is stored only in your browser and in a file you save yourself. Statistics are turned on only if you allow them. Then the game sends our server (Supabase) a random number with no name or email, plus markers: which deaths, endings and choices you\'ve had, and which scene you\'re in now. That\'s where shared numbers like "312 of 1,840 players got this death" come from. Yandex Metrica receives anonymized visit data: a cookie ID, IP address, device and browser type, and which chapters and endings are open. This helps me see where players give up. Other players\' shared numbers are visible without permission. You can turn this off with the "analytics" button in the menu or by clearing the site\'s data.</p>',
    "#credits .cr-in": '<p class="cr-kick mono">28.07.2061 · 04:12 · Kemerovo</p>' +
      '<h1 class="cr-title"><span>The One</span><br>Who Stayed</h1>' +
      '<p class="cr-sub">A text game about quantum immortality.</p>' +
      '<h3>Idea</h3>' +
      '<p>At seven, Andrei Samokhin drowned. But he stayed alive.</p>' +
      '<p>A gift he inherited from his physicist grandfather by way of his coal-miner father let him live several different lives. With every return, not only his fate changed but also the world he lived in.</p>' +
      '<h3>Author</h3>' +
      '<p class="cr-name">Basker</p>' +
      '<p>The idea, the game world, the plot and the characters are the author\'s work. Every story decision and the final edit of the game belong to the author.</p>' +
      '<h3>English version</h3>' +
      '<p>Adapted from the Russian with an AI translator and reviewed scene by scene.</p>' +
      '<h3>Game engine</h3>' +
      '<p>The game engine was built with an AI assistant to the author\'s technical specifications.</p>' +
      '<p>It runs "My Life," "Roads" and "The Choir\'s Notebook," the transitions between lives, saving the hero\'s state, and checking the story\'s connections.</p>' +
      '<h3>Illustrations</h3>' +
      '<p>The illustrations were made with neural networks from the author\'s descriptions. The images were selected by hand and matched to each scene with its content and the game\'s overall visual style in mind.</p>' +
      '<h3>Music</h3>' +
      '<p class="cr-name">Basker</p>' +
      '<p>The soundtrack is built on three original compositions by the author.</p>' +
      '<p>From them, variations were made with a neural network for the hero\'s different lives, events and moods.</p>' +
      '<h3>Scientific basis</h3>' +
      '<p>The game is based on the many-worlds interpretation of quantum mechanics, proposed by Hugh Everett in 1957, and the quantum immortality hypothesis discussed by Hans Moravec and Max Tegmark.</p>' +
      '<p>These ideas were the starting point for the game\'s world. Everything that happens to Andrei Samokhin is fiction.</p>' +
      '<h3>From the author</h3>' +
      '<p class="cr-small">All characters and the names of mines and organizations are fictional. Events taking place after 2026 are fiction as well.</p>' +
      '<p>But Kemerovo, the Tom River and the spoil heaps are real.</p>' +
      '<p>And so is that childhood, when all of this was still our world.</p>' +
      '<p>When in summer we went out to play first thing in the morning and came home when the streetlights came on. When everyone in the yard had their own bike, their own construction site, and their own secret place the grown-ups weren\'t supposed to know about.</p>' +
      '<p>When we waited for our father to come home from work and recognized his footsteps on the landing. When he finally came in, and you could drop everything, because now the whole family was together.</p>' +
      '<p>When cartoons were on TV, the grown-ups talked about something grown-up in the kitchen, and a whole summer lay ahead.</p>' +
      '<p>Much of what seemed ordinary in childhood looks quite different in memory over the years.</p>' +
      '<p>That is how I wanted to keep this world in the game: familiar, a little forgotten, with all its yards, streets and people.</p>' +
      '<p class="cr-end">Thank you for getting to know this story.</p>' +
      '<p class="cr-hand">Synchronize watches.</p>' +
      '<p class="cr-kick mono">© 2026 Basker</p>'
  };

  // ---------- проход по DOM
  var ATTR = ["aria-label", "title", "placeholder", "alt"];
  var MISSING = window.QQ_I18N_MISSING = Object.create(null);
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|CODE)$/;
  function inDev(el) { return el && el.closest && el.closest(".dev-panel, #dev-menu, .dbg, .devcap, .dv-path, #debug, #lore"); }
  function doText(node) {
    var v = node.nodeValue;
    if (!v || !CYR.test(v)) return;
    var p = node.parentNode;
    if (p && (SKIP.test(p.nodeName) || inDev(p))) return;
    var s = v.trim(), r = tr(s);
    if (r != null) { if (r !== s) node.nodeValue = v.replace(s, r); }
    else MISSING[s] = (MISSING[s] || 0) + 1;
  }
  function doAttrs(el) {
    if (!el.getAttribute || inDev(el)) return;
    for (var i = 0; i < ATTR.length; i++) {
      var a = el.getAttribute(ATTR[i]);
      if (a && CYR.test(a)) { var r = tr(a.trim()); if (r != null) el.setAttribute(ATTR[i], r); else MISSING[a] = (MISSING[a] || 0) + 1; }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, 5 /* SHOW_ELEMENT | SHOW_TEXT */, null), x;
    while ((x = w.nextNode())) { if (x.nodeType === 3) doText(x); else doAttrs(x); }
  }
  for (var sel in HTML) { var el = document.querySelector(sel); if (el) el.innerHTML = HTML[sel]; }
  document.title = TITLE;
  // DLC-2 «Сорок первая строка» в английскую версию пока не входит (автор, 26.11) — в английском меню его нет
  var st = document.createElement("style"); st.textContent = "#btn-dlc2{display:none!important}"; document.head.appendChild(st);
  walk(document.body);
  var busy = false;
  new MutationObserver(function (list) {
    if (busy) return;
    busy = true;
    try {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === "childList") for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
        else if (m.type === "characterData") doText(m.target);
        else if (m.type === "attributes") doAttrs(m.target);
      }
    } finally { busy = false; }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });

  window.QQ_T = T;
  window.QQ_I18N = { tr: tr, T: T, title: TITLE, exact: EXACT };
})();
