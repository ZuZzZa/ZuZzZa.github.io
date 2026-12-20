// teplyk-ui.js — версія 0.25.0 (має збігатися з fw_version у teplyk.yaml)
// Сторінка керування котлом для ESPHome web_server (v3). Версія разом з прошивкою, див. CHANGELOG.md.
// Покладіть цей файл поруч з boiler.yaml (папка esphome у Home Assistant).
(() => {
  // Назви сутностей — точно як у yaml
  const N = {
    enabled: "Heating",
    status: "Status",
    heating: "Boiler heating",
    failsafe: "Fail-safe active",
    limit: "Overheat limit",
    defPw: "Default password",
    pwNew: "New page password",
    ventEn: "Airing detection",
    ventDrop: "Airing drop",
    ventWin: "Airing window",
    ventPause: "Airing pause",
    mode: "Control mode",
    srcMode: "Data source",
    srcPrio: "Source priority",
    range: "Range",
    logic: "Relay logic",
    fsMode: "Fail-safe mode",
    fsHeat: "Fail-safe heat",
    fsCycle: "Fail-safe cycle",
    fsTimeout: "Data timeout",
    found: "Sensors nearby",
    w: (what) => `Wired sensor ${({"ціль":"target","максимум":"maximum","знайти":"find","температура":"temperature","стан":"status","GPIO":"GPIO"})[what] || what}`,
    wifi: "WiFi signal",
    chipT: "Chip temperature",
    wifiSetup: "Wi-Fi setup",
    uptime: "Uptime",
    version: "Firmware version",
    runMode: "Mode",
    ctrlT: "Control temperature",
    ctrlG: "Control target",
    ctrlN: "Control sensor",
    active: "Active mode",
    ecoDelta: "Eco lower by",
    away: "Away temperature",
    dayFrom: "Day starts",
    nightFrom: "Night starts",
    hToday: "Heating today",
    hYday: "Heating yesterday",
    cToday: "Starts today",
    cYday: "Starts yesterday",
    z: (i, what) => `Zone ${i} ${({"назва":"name","MAC":"MAC","ціль":"target","ціль вночі":"night target","максимум":"maximum","температура":"temperature","джерело":"source","сутність HA":"HA entity","провітрювання, хв":"airing left","скасувати провітрювання":"cancel airing"})[what] || what}`,
    hist: "History",
    tz: "Time zone",
    clock: "Device time",
    tsrc: "Time source",
    manSet: "Set time",
    upd: "Firmware",
    btProxy: "Bluetooth proxy",
    rsToday: "Restarts today",
    rsTotal: "Restarts total",
    rsReason: "Last restart reason",
    heapFree: "Free memory",
    heapBlock: "Largest free block",
  };
  const MODES = ["За датчиком 1", "За датчиком 2", "Дві зони"];
  const SRC = ["Тільки Home Assistant", "Home Assistant + Bluetooth", "Тільки Bluetooth"];
  const PRIO = ["Спершу Home Assistant", "Спершу Bluetooth"];
  const LOGIC = ["Замкнуто = гріти", "Замкнуто = стоп"];
  const FS = ["Вимикати котел", "Гріти за таймером"];
  const RUN = ["Авто (розклад)", "Вдома", "Еко", "Від'їзд"];
  const TZ = ["Україна (Київ)", "Молдова (Кишинів)", "Румунія (Бухарест)", "Польща (Варшава)", "Німеччина (Берлін)",
    "Чехія (Прага)", "Велика Британія (Лондон)", "Португалія (Лісабон)", "Туреччина (Стамбул)", "Грузія (Тбілісі)",
    "ОАЕ (Дубай)", "США (Нью-Йорк)", "Канада (Торонто)"];
  const TSRC = ["Інтернет", "Вручну"];
  const WPINS = ["Вимкнено", "GPIO3", "GPIO5", "GPIO6", "GPIO7", "GPIO10"];

  const S = {};
  let online = false;
  const enc = encodeURIComponent;
  const get = (d, n) => S[d + "/" + n] || {};
  const val = (d, n) => { const e = get(d, n); return e.value !== undefined ? e.value : e.state; };
  const post = (p) => fetch(p, { method: "POST" }).catch(() => {});
  const num = (v) => { const n = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(n) ? n : null; };
  const on = (d, n) => { const e = get(d, n); return typeof e.value === "boolean" ? e.value : String(e.state || "").toUpperCase() === "ON"; };
  const deg = (v) => v == null ? "—" : (document.documentElement.lang === "en" ? v.toFixed(1) : v.toFixed(1).replace(".", ",")) + "°";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const setSelect = (n, opt) => post(`/select/${enc(n)}/set?option=${enc(opt)}`);
  const setNumber = (n, v) => post(`/number/${enc(n)}/set?value=${v}`);
  const setText = (n, v) => post(`/text/${enc(n)}/set?value=${enc(v)}`);
  const setSwitch = (n, v) => post(`/switch/${enc(n)}/${v ? "turn_on" : "turn_off"}`);

  // ---------- мова / language ----------
  // За замовчуванням — мова браузера (українська для uk*, інакше англійська).
  // Вибір зберігається в цьому браузері (localStorage).
  let lang = null;
  try { lang = localStorage.getItem("lang"); } catch (e) {}
  if (lang !== "uk" && lang !== "en")
    lang = (navigator.languages || [navigator.language || ""]).some((l) => /^uk/i.test(l)) ? "uk" : "en";
  document.documentElement.lang = lang;
  const EN = {
    "Котел": "Boiler", "Теплик": "Teplyk", "Налаштування": "Settings", "Закрити налаштування": "Close settings",
    "Зв'язок з пристроєм": "Connection to the device",
    "Опалення": "Heating", "Котел сам тримає температуру": "The boiler keeps the temperature itself",
    "Котел не гріє взагалі": "The boiler does not heat at all",
    "Зупинено: перегрів": "Stopped: overheat", "Одна із зон тепліша за свій максимум": "A zone is warmer than its maximum",
    "Аварійно гріє": "Fail-safe heating", "Аварійний режим": "Fail-safe mode", "Немає даних жодного датчика": "No data from any sensor",
    "Вимкнено": "Off", "Опалення вимкнене вимикачем": "Heating is switched off",
    "Гріє": "Heating", "Пальник працює": "Burner is on", "Чекає": "Idle", "Тепло, котел відпочиває": "Warm enough, the boiler rests",
    "Керує: —": "Controlled by: —", "Керує: немає даних датчиків": "Controlled by: no sensor data",
    "Датчик 1": "Sensor 1", "Датчик 2": "Sensor 2", "Дві зони": "Two zones", "Діапазон": "Range",
    "Режим": "Mode", "Авто": "Auto", "Вдома": "Home", "Еко": "Eco", "Від'їзд": "Away", "Ніч": "Night", "День": "Day",
    "Початок дня": "Day starts", "Початок ночі": "Night starts", "Знизити всі цілі на": "Lower all targets by",
    "Тримати в усіх зонах": "Keep in all zones", "Цілі зон як задано.": "Zone targets as set.",
    "Ціль": "Target", "Ціль вдень": "Day target", "Ціль вночі": "Night target", "Додатково": "More",
    "Максимум (стоп котла)": "Maximum (stops the boiler)",
    "Якщо в цій зоні стане тепліше, котел зупиниться, хоч би що хотіли інші зони.": "If this zone gets warmer, the boiler stops whatever the other zones want.",
    "Немає даних": "No data", "через HA": "via HA", "на зв'язку": "online", "Bluetooth не прив'язано": "Bluetooth not bound",
    "Історія": "History", "Доба": "Day", "Тиждень": "Week", "Місяць": "Month",
    "Натисніть на стовпчик, щоб побачити деталі.": "Tap a bar to see details.",
    "хвилин нагріву": "minutes heating", "годин нагріву": "hours heating",
    "Даних ще немає: перший запис за кілька хвилин після старту": "No data yet: the first record appears a few minutes after start",
    "Датчики поруч": "Sensors nearby", "Bluetooth-датчики, які зараз чує котел. Натисніть, куди прив'язати.": "Bluetooth sensors the device hears right now. Tap where to bind each one.",
    "Поки нікого не чути. Датчики мають бути на прошивці pvvx у форматі BTHome.": "Nothing heard yet. Sensors must run pvvx firmware in BTHome format.",
    "Натисніть, щоб відв'язати": "Tap to unbind",
    "Джерело даних": "Data source", "Звідки брати температуру датчиків": "Where sensor temperatures come from",
    "Тільки HA": "HA only", "HA + Bluetooth": "HA + Bluetooth", "Тільки Bluetooth": "Bluetooth only",
    "Якщо є обидва, брати першим": "If both are available, prefer",
    "Bluetooth не використовується, все через Home Assistant.": "Bluetooth is not used, everything comes through Home Assistant.",
    "Працює без Home Assistant, тільки на прив'язаних Bluetooth-датчиках.": "Works without Home Assistant, on bound Bluetooth sensors only.",
    "Якщо перше джерело замовкне, температура візьметься з другого.": "If the first source goes quiet, the temperature comes from the second.",
    "Датчик HA для зони вибирається в Home Assistant: автоматизація з шаблону «Котел: датчик зони через HA».": "The HA sensor for a zone is chosen in Home Assistant, with an automation from the blueprint “Котел: датчик зони через HA”.",
    "Провідний датчик": "Wired sensor", "Резерв: керує, коли замовкли обидва датчики": "Backup: takes over when both sensors are quiet",
    "Резерв: керує, коли замовкли обидва датчики (вимкнено, рекомендую GPIO5)": "Backup: takes over when both sensors are quiet (off, GPIO5 recommended)",
    "Пін даних": "Data pin", "Вимк.": "Off", "Знайти": "Find", "Перезапустити ESP": "Restart ESP",
    "Не підключено": "Not connected", "На зв'язку": "Online",
    "Шукаю на пінах 3, 5, 6, 7, 10…": "Searching pins 3, 5, 6, 7, 10…",
    "Не знайдено. Якщо щойно підключили, перезапустіть ESP і шукайте ще раз.": "Not found. If you just connected it, restart the ESP and search again.",
    "Не опитується. Виберіть пін або натисніть «Знайти».": "Not polled. Choose a pin or press “Find”.",
    "Дані на пін, 4,7 кОм між даними і 3,3 В.": "Data to the pin, 4.7 kΩ between data and 3.3 V.",
    "Якщо зникнуть усі датчики": "If all sensors go quiet", "Вимкнути котел": "Turn the boiler off", "Гріти за таймером": "Heat on a timer",
    "Гріти": "Heat for", "Кожні": "Every", "Чекати перед цим": "Wait before that", "таймер": "timer", "вимкнути": "off",
    "Час": "Time", "Зараз на пристрої": "Device time now", "З інтернету": "From the internet", "Вручну": "Manual",
    "Час телефона": "Phone time", "Встановити": "Set", "Країна, місто": "Country, city", "вручну": "manual",
    "Годинник іде сам. Після вимкнення світла він продовжить з останнього збереженого часу й відстане на час без живлення, тож тоді перевірте його. Місто потрібне для переходу на літній час.": "The clock runs on its own. After a power cut it continues from the last saved time and falls behind by the outage, so check it then. The city sets daylight saving time.",
    "Час з інтернету, а якщо його немає — з Home Assistant. Від нього залежать розклад «Авто», статистика й графік.": "Time comes from the internet, or from Home Assistant when there is none. The Auto schedule, statistics and chart depend on it.",
    "не синхронізовано": "not synced", "не встановлено": "not set",
    "Bluetooth-проксі": "Bluetooth proxy", "Пересилати в Home Assistant сигнали Bluetooth-пристроїв поруч": "Forward nearby Bluetooth devices to Home Assistant",
    "Лише пасивно: HA бачить датчики, мітки, ваги, але не може підключатися до пристроїв (замки, лампи). Після перемикання пристрій перезапуститься на кілька секунд.": "Passive only: HA sees sensors, tags and scales but cannot connect to devices (locks, lamps). The device restarts for a few seconds after switching.",
    "увімкнено": "on", "вимкнено": "off",
    "Оновлення": "Updates", "Встановлено": "Installed", "Остання на хабі": "Latest on the hub", "Оновити": "Update",
    "Оновлюється… сторінка оновиться сама після перезапуску.": "Updating… the page reloads by itself after the restart.",
    "Є нова версія.": "A new version is available.", "У вас остання версія. Хаб перевіряється раз на 6 годин.": "You have the latest version. The hub is checked every 6 hours.",
    "Ще не перевіряли хаб або він недоступний.": "The hub has not been checked yet or is unreachable.", "є оновлення": "update available",
    "Підключення до котла": "Boiler connection", "Що робить котел, коли контакти реле замкнені": "What the boiler does when the relay contacts are closed",
    "Замкнуто — гріти": "Closed — heat", "Замкнуто — стоп": "Closed — stop", "замкнуто — стоп": "closed — stop", "замкнуто — гріти": "closed — heat",
    "Для Rinnai (CN16). Якщо ESP вимкнеться, котел гріє сам по своєму пульту.": "For Rinnai (CN16). If the ESP goes off, the boiler heats on its own panel.",
    "Якщо ESP вимкнеться, котел не гріє.": "If the ESP goes off, the boiler does not heat.",
    "Мова": "Language",
    "Стан пристрою": "Device health", "Працює без перезапуску": "Running without restart", "Перезапусків сьогодні / всього": "Restarts today / total",
    "Причина останнього": "Last reason", "Вільна пам'ять": "Free memory", "Сигнал Wi-Fi": "Wi-Fi signal", "Температура чипа": "Chip temperature",
    "Якщо перезапусків більше за кількість відключень світла, щось не так: причина підкаже, що саме (живлення, зависання чи пам'ять).": "If there are more restarts than power cuts, something is wrong: the reason shows what (power, a hang or memory).",
    "Провітрювання": "Airing", "Скасувати": "Cancel", "Падіння на": "Drop by", "За": "Within", "Не гріти": "Pause heating for",
    "Якщо в зоні температура різко падає, вважати, що відчинили вікно, і не гріти її": "If a zone suddenly gets colder, assume a window is open and do not heat it",
    "Вимкнено: котел гріє, навіть коли провітрюють.": "Off: the boiler heats even while airing.",
    "Стоїть пароль за замовчуванням": "The default password is in use",
    "Будь-хто в мережі, хто знає «teplyk-setup», може керувати котлом. Змініть його в налаштуваннях, у картці «Вхід на сторінку».": "Anyone on the network who knows “teplyk-setup” can control the boiler. Change it in Settings, in the “Page login” card.",
    "Пізніше": "Later", "Новий пароль": "New password", "Ще раз": "Repeat",
    "Вхід на сторінку": "Page login", "Логін — admin. Новий пароль: 8–32 символи, латиниця, цифри, знаки.": "Login is admin. New password: 8–32 characters, Latin letters, digits, symbols.",
    "Змінити пароль": "Change password",
    "Після зміни браузер попросить увійти з новим паролем. Забули пароль — утримайте кнопку BOOT на платі 10 секунд.": "After the change the browser asks you to log in with the new password. Forgot it? Hold the BOOT button on the board for 10 seconds.",
    "Пароль має бути від 8 до 32 символів.": "The password must be 8 to 32 characters.", "Лише латиниця, цифри й знаки, без пробілів.": "Latin letters, digits and symbols only, no spaces.",
    "Паролі не збігаються.": "The passwords do not match.", "Пароль змінено. Браузер зараз попросить увійти з новим.": "Password changed. The browser will now ask you to log in with the new one.",
    "стандартний пароль": "default password",
    "Оновити прошивку? Котел на хвилину зупиниться, потім пристрій перезапуститься сам.": "Update the firmware? The boiler stops for a minute, then the device restarts by itself.",
    "Перезапустити ESP? Котел на кілька секунд зупиниться.": "Restart the ESP? The boiler stops for a few seconds.",
    "Увімкнути Bluetooth-проксі? Пристрій перезапуститься на кілька секунд.": "Turn the Bluetooth proxy on? The device restarts for a few seconds.",
    "Вимкнути Bluetooth-проксі? Пристрій перезапуститься на кілька секунд.": "Turn the Bluetooth proxy off? The device restarts for a few seconds.", "Чекаю дані датчиків": "Waiting for sensor data", "Аварійно: гріє за таймером": "Fail-safe: heating on a timer",
    "Аварійно: котел вимкнено": "Fail-safe: boiler off", "Опалення вимкнене": "Heating is off", "Межа перегріву": "Overheat limit",
    "Провідний датчик (BT)": "Wired sensor", "Шукаю…": "Searching…", "Не знайдено": "Not found",
    "інтернет": "internet", "Home Assistant": "Home Assistant", "вручну, після перезапуску — перевірте": "manual, check it after the restart",
    "нд": "Sun", "пн": "Mon", "вт": "Tue", "ср": "Wed", "чт": "Thu", "пт": "Fri", "сб": "Sat",
    "Україна (Київ)": "Ukraine (Kyiv)", "Молдова (Кишинів)": "Moldova (Chișinău)", "Румунія (Бухарест)": "Romania (Bucharest)",
    "Польща (Варшава)": "Poland (Warsaw)", "Німеччина (Берлін)": "Germany (Berlin)", "Чехія (Прага)": "Czechia (Prague)",
    "Велика Британія (Лондон)": "United Kingdom (London)", "Португалія (Лісабон)": "Portugal (Lisbon)",
    "Туреччина (Стамбул)": "Türkiye (Istanbul)", "Грузія (Тбілісі)": "Georgia (Tbilisi)", "ОАЕ (Дубай)": "UAE (Dubai)",
    "США (Нью-Йорк)": "USA (New York)", "Канада (Торонто)": "Canada (Toronto)",
    "Україна": "Ukraine", "Молдова": "Moldova", "Румунія": "Romania", "Польща": "Poland", "Німеччина": "Germany", "Чехія": "Czechia",
    "Велика Британія": "United Kingdom", "Португалія": "Portugal", "Туреччина": "Türkiye", "Грузія": "Georgia", "ОАЕ": "UAE", "США": "USA", "Канада": "Canada",
  };
  const durEN = (s) => s.replace(/(\d+) д(?![а-яіїє])/g, "$1 d").replace(/(\d+) год(?![а-яіїє])/g, "$1 h").replace(/(\d+) хв(?![а-яіїє])/g, "$1 min");
  const RX = [
    [/^перезапусків сьогодні (\d+)$/, (m) => `restarts today ${m[1]}`],
    [/^(\d+) КБ$/, (m) => `${m[1]} KB`],
    [/^Провітрювання, ще (\d+) хв$/, (m) => `Airing, ${m[1]} min left`],
    [/^Якщо за (.*) хв стане холодніше на (.*), зона (.*) хв не гріється \(лише тримає мінімум «Від'їзд»\)\. Скінчиться раніше, щойно знову потеплішає\.$/, (m) => `If it gets ${m[2]} colder within ${m[1]} min, the zone is not heated for ${m[3]} min (it only keeps the Away minimum). Ends early as soon as it warms up again.`],
    [/^Зона (\d+)$/, (m) => `Zone ${m[1]}`],
    [/^Назва датчика (\d+)$/, (m) => `Sensor ${m[1]} name`],
    [/^Керує: (.*?)(?: \((Bluetooth|через HA)\))?$/, (m) => `Controlled by: ${m[1] === "Провідний датчик" ? "Wired sensor" : m[1]}${m[2] ? ` (${m[2] === "через HA" ? "via HA" : "Bluetooth"})` : ""}`],
    [/^ціль (.+)$/, (m) => `target ${m[1]}`],
    [/^зараз (.+)$/, (m) => `now ${m[1]}`],
    [/^Сьогодні гріє (.*)$/, (m) => "Heated today " + durEN(m[1]).replace(/, вмикань (\d+)/, ", $1 starts").replace(/ · вчора /, " · yesterday ")],
    [/^Гріє, поки холодно хоч в одній зоні: «(.*)» або «(.*)»\.$/, (m) => `Heats while at least one zone is cold: “${m[1]}” or “${m[2]}”.`],
    [/^Керує «(.*)»\. Якщо він зникне, підхопить «(.*)»\.$/, (m) => `“${m[1]}” is in control. If it goes quiet, “${m[2]}” takes over.`],
    [/^Гріє нижче цілі на (.*)°, вимикається вище цілі на стільки ж\.$/, (m) => `Heats below target by ${m[1]}°, stops above target by the same.`],
    [/^Вдень \(з (.*)\) — денні цілі зон, вночі \(з (.*)\) — нічні\. Зараз (ніч|день)\.$/, (m) => `Day (from ${m[1]}): day targets; night (from ${m[2]}): night targets. Now it is ${m[3] === "ніч" ? "night" : "day"}.`],
    [/^Цілі всіх зон нижчі на (.*)\.$/, (m) => `All zone targets are lower by ${m[1]}.`],
    [/^Усі зони тримають (.*), поки не повернете «Вдома»\.$/, (m) => `All zones hold ${m[1]} until you switch back to “Home”.`],
    [/^Резерв: керує, коли замовкли обидва датчики \((.*)\)$/, (m) => `Backup: takes over when both sensors are quiet (${m[1]})`],
    [/^Знайдено на (GPIO\d+)$/, (m) => `Found on ${m[1]}`],
    [/^Через (.*) хв без жодного датчика \(і провідного теж\) котел гріє (.*) хв кожні (.*) хв\.$/, (m) => `After ${m[1]} min without any sensor (wired included) the boiler heats ${m[2]} min every ${m[3]} min.`],
    [/^Через (.*) хв без жодного датчика котел вимкнеться\. Будинок може вистигнути\.$/, (m) => `After ${m[1]} min without any sensor the boiler turns off. The house may cool down.`],
    [/^джерело: (.*)$/, (m) => `source: ${tr(m[1])}`],
    [/^гріло (.*)$/, (m) => `heated ${durEN(m[1])}`],
    [/^(.*): гріло (.*)$/, (m) => `${tr(m[1])}: heated ${durEN(m[2])}`],
    [/^(.*): даних немає$/, (m) => `${tr(m[1])}: no data`],
    [/^(нд|пн|вт|ср|чт|пт|сб), (.*)$/, (m) => `${EN[m[1]]}, ${m[2]}`],
    [/^працює (.*)$/, (m) => `up ${durEN(m[1])}`],
    [/^(\d+) хв$/, (m) => `${m[1]} min`],
    [/^(.*) · (.*)$/, (m) => `${tr(m[1])} · ${tr(m[2])}`],
    [/^Резерв: провідний датчик (.*) \(ціль (.*)\)$/, (m) => `Backup: wired sensor ${m[1]} (target ${m[2]})`],
    [/^За: (.*) \(ціль (.*)\)$/, (m) => `By: ${m[1]} (target ${m[2]})`],
    [/^⚠ HA надсилає дані іншого датчика \((.*)\), ніж прив'язаний по Bluetooth \((.*)\)(.*)$/, (m) => `⚠ HA sends data from another sensor (${m[1]}) than the one bound over Bluetooth (${m[2]})${m[3]}`],
    [/^(.*) дБм$/, (m) => `${m[1]} dBm`],
  ];
  const CYR = /[А-Яа-яІіЇїЄєҐґ]/;
  function tr(s) {
    if (lang !== "en" || s == null) return s;
    const k = String(s).trim();
    if (!k || !CYR.test(k)) return s;
    if (EN[k] !== undefined) return String(s).replace(k, EN[k]);
    for (const [r, f] of RX) { const m = k.match(r); if (m) return String(s).replace(k, f(m)); }
    return s;
  }
  function translateDom(root) {
    if (lang !== "en") return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const p = n.parentNode;
      if (!p || p.nodeName === "SCRIPT" || p.nodeName === "STYLE") continue;
      if (CYR.test(n.nodeValue)) { const t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    }
    root.querySelectorAll("[aria-label],[title],[placeholder]").forEach((el) => {
      ["aria-label", "title", "placeholder"].forEach((a) => {
        const v = el.getAttribute(a);
        if (v && CYR.test(v)) el.setAttribute(a, tr(v));
      });
    });
  }

  // ---------- стилі ----------
  document.title = tr("Теплик");
  const meta = document.createElement("meta");
  meta.name = "viewport"; meta.content = "width=device-width, initial-scale=1";
  document.head.appendChild(meta);
  const style = document.createElement("style");
  style.textContent = `
    :root{--bg:#f4f4f1;--card:#fff;--fg:#1d1d1b;--mute:#76766f;--line:#e6e6e0;
      --heat:#e4572e;--ok:#2e9e6b;--warn:#d9822b;--btn:#efefea}
    @media (prefers-color-scheme:dark){:root{--bg:#141413;--card:#1f1f1d;--fg:#f2f2ee;
      --mute:#9a9a92;--line:#2e2e2b;--btn:#2a2a27}}
    *{box-sizing:border-box}
    body{margin:0;background:var(--bg);color:var(--fg);
      font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
    main{max-width:460px;margin:0 auto;padding:20px 16px 40px}
    /* широкий екран: картки розкладаються в кілька колонок */
    @media (min-width:760px){
      main{max-width:1180px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
        gap:14px;align-items:start;padding:24px}
      main>.card{margin-bottom:0}
      main>.stack>.card:last-child{margin-bottom:0}
      main>.stack>.card{margin-bottom:14px}
      main>h1,main>.sub,main>.label,main>.foot,main>.wide{grid-column:1/-1;margin-bottom:0}
    }
    h1{font-size:20px;margin:4px 4px 6px;display:flex;justify-content:space-between;align-items:center}
    .sub{color:var(--mute);font-size:14px;margin:0 4px 14px}
    .dot{width:10px;height:10px;border-radius:50%;background:var(--mute);display:inline-block}
    .dot.on{background:var(--ok)}
    .card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px;margin-bottom:14px}
    .title{font-weight:600}
    .label{color:var(--mute);font-size:13px}
    .row{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .pill{display:inline-block;padding:4px 10px;border-radius:999px;font-size:13px;font-weight:600;background:var(--btn);color:var(--mute)}
    .pill.heat{background:color-mix(in srgb,var(--heat) 15%,transparent);color:var(--heat)}
    .pill.warn{background:color-mix(in srgb,var(--warn) 15%,transparent);color:var(--warn)}
    .pill.ok{background:color-mix(in srgb,var(--ok) 15%,transparent);color:var(--ok)}
    button{font:inherit;border:0;border-radius:12px;background:var(--btn);color:var(--fg);cursor:pointer;-webkit-tap-highlight-color:transparent}
    button:active{transform:scale(.96)}
    button:disabled{opacity:.4}
    .switch{width:52px;height:30px;border-radius:999px;background:var(--line);position:relative;padding:0;flex:none}
    .switch::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .15s}
    .switch.on{background:var(--heat)} .switch.on::after{left:25px}
    .seg{display:flex;background:var(--btn);border-radius:12px;padding:3px;margin:10px 0}
    .seg button{flex:1;padding:9px 4px;background:transparent;font-size:13px;color:var(--mute)}
    .seg button.sel{background:var(--card);color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.12)}
    .step{display:flex;align-items:center;gap:8px}
    .step button{width:36px;height:36px;font-size:18px}
    .step span{min-width:58px;text-align:center;font-weight:600}
    .set{padding:9px 0;border-top:1px solid var(--line)}
    .hint{color:var(--mute);font-size:13px;margin-top:8px}
    .zone .big{font-size:44px;font-weight:600;letter-spacing:-1px;line-height:1.1}
    .zone .big small{font-size:20px;color:var(--mute);font-weight:400}
    .zname{font:inherit;font-weight:600;border:0;background:transparent;color:var(--fg);padding:2px 0;
      border-bottom:1px dashed var(--line);width:100%;max-width:220px}
    .zname:focus{outline:none;border-bottom-color:var(--fg)}
    .mac{font-family:ui-monospace,Menlo,monospace;font-size:12px;color:var(--mute)}
    .flist .item{padding:10px 0;border-top:1px solid var(--line)}
    .flist .item:first-child{border-top:0}
    .flist .info{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .flist .mac{word-break:break-all}
    .flist .acts{display:flex;gap:8px;margin-top:8px}
    .flist .acts button{flex:1;min-width:0;padding:8px 6px;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .flist .acts button.bound{background:color-mix(in srgb,var(--ok) 18%,transparent);color:var(--ok)}
    .bars{display:inline-flex;gap:2px;align-items:flex-end;height:12px;margin-left:6px}
    .bars i{width:3px;background:var(--line);border-radius:1px}
    .bars i.f{background:var(--ok)}
    .foot{color:var(--mute);font-size:12px;text-align:center;margin-top:8px}
    .hide{display:none}
    .boiler{display:flex;align-items:center;gap:14px;margin-top:12px;padding:12px;border-radius:14px;background:var(--btn)}
    .boiler svg{width:54px;height:72px;flex:none}
    .boiler .bstate{font-weight:600;font-size:17px}
    .boiler .body{fill:var(--card);stroke:var(--mute);stroke-width:2.5}
    .boiler .pipe{stroke:var(--mute);stroke-width:3;stroke-linecap:round}
    .boiler .win{fill:var(--bg);stroke:var(--line);stroke-width:1.5}
    .boiler .flame{fill:var(--heat);opacity:0;transform-origin:27px 50px}
    .boiler .flame2{fill:#f4b43c;opacity:0;transform-origin:27px 50px}
    .boiler .lamp{fill:var(--line)}
    .boiler .badge{opacity:0}
    .boiler.heat .flame,.boiler.heat .flame2{opacity:1;animation:flick 1.1s ease-in-out infinite alternate}
    .boiler.heat .flame2{animation-duration:.8s}
    .boiler.heat .body{stroke:var(--heat)} .boiler.heat .lamp{fill:var(--heat)}
    .boiler.heat .bstate{color:var(--heat)}
    .boiler.idle .lamp{fill:var(--ok)}
    .boiler.warn .body{stroke:var(--warn)} .boiler.warn .lamp{fill:var(--warn)} .boiler.warn .bstate{color:var(--warn)}
    .boiler.warn .badge{opacity:1}
    .boiler.off svg{opacity:.45} .boiler.off .bstate{color:var(--mute)}
    @keyframes flick{0%{transform:scale(1,1)}50%{transform:scale(.92,1.08)}100%{transform:scale(1.05,.94)}}
    @media (prefers-reduced-motion:reduce){.boiler.heat .flame,.boiler.heat .flame2{animation:none}}
    details.card>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px}
    details.card>summary::-webkit-details-marker{display:none}
    details.card>summary .title{flex:1}
    details.card>summary::after{content:"";width:8px;height:8px;border-right:2px solid var(--mute);
      border-bottom:2px solid var(--mute);transform:rotate(45deg);transition:transform .15s;margin:0 4px 4px}
    details.card[open]>summary::after{transform:rotate(-135deg);margin-bottom:-2px}
    details.card[open]>summary{margin-bottom:8px}
    .hdr{display:flex;align-items:center;gap:12px}
    .vent{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding:8px 10px;
      border-radius:12px;font-size:13px;color:#2a7fb8;background:color-mix(in srgb,#3b82c4 14%,var(--card))}
    .vent button{padding:6px 10px;font-size:12px;flex:none}
    .vent.hide{display:none}
    .pwwarn.hide{display:none}
    .pwwarn.okb{background:color-mix(in srgb,var(--ok) 14%,var(--card));border-color:color-mix(in srgb,var(--ok) 45%,transparent)}
    .pwwarn.okb b{color:var(--ok)}
    .pwwarn{grid-column:1/-1;display:flex;gap:12px;align-items:center;justify-content:space-between;
      padding:12px 14px;margin:0 0 14px;border-radius:14px;font-size:13px;
      background:color-mix(in srgb,var(--warn) 14%,var(--card));border:1px solid color-mix(in srgb,var(--warn) 45%,transparent)}
    .pwwarn b{color:var(--warn);display:block;margin-bottom:2px;font-size:14px}
    .pwwarn button{flex:none;padding:8px 12px;font-size:13px}
    .langb{height:38px;min-width:42px;padding:0 10px;border-radius:12px;font-size:13px;font-weight:600;letter-spacing:.5px}
    .gear{width:38px;height:38px;padding:0;border-radius:12px;display:grid;place-items:center;background:var(--btn)}
    .gear svg{width:20px;height:20px;stroke:var(--fg);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    main[data-tab=set] .sub{display:none}
    .inp{flex:1;min-width:0;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--btn);color:var(--fg);font:inherit;font-size:15px}
    main[data-tab=set] .pm, main[data-tab=main] .ps{display:none!important}
    .chart{width:100%;height:190px;display:block;touch-action:pan-y}
    .chart text{font-size:10px;fill:var(--mute)}
    .chart .bar{fill:var(--heat);opacity:.8}
    .chart .bar.on{opacity:1}
    .chart .grid{stroke:var(--line);stroke-width:1}
    .chart .l1{fill:none;stroke:#3b82c4;stroke-width:1.8}
    .chart .l2{fill:none;stroke:#8a63c9;stroke-width:1.8;stroke-dasharray:4 3}
    .legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mute);margin-top:6px}
    .legend i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin-right:5px}
    details.more>summary{list-style:none;cursor:pointer;color:var(--mute);font-size:13px;padding:9px 0;border-top:1px solid var(--line)}
    details.more>summary::-webkit-details-marker{display:none}
    details.more[open]>summary{color:var(--fg)}
  `;
  document.head.appendChild(style);

  const seg = (id, opts, labels) =>
    `<div class="seg" id="${id}">${opts.map((o, i) => `<button data-v="${esc(o)}">${esc(labels ? labels[i] : o)}</button>`).join("")}</div>`;
  const stepper = (n, step, min, max, unit) =>
    `<div class="step" data-n="${esc(n)}" data-step="${step}" data-min="${min}" data-max="${max}" data-unit="${unit}">
      <button>−</button><span></span><button>+</button></div>`;
  const zoneCard = (i) => `
    <section class="card zone" id="zone${i}">
      <div class="label">Зона ${i}</div>
      <div class="row">
        <input class="zname" id="name${i}" maxlength="32" aria-label="Назва датчика ${i}">
        <span class="pill" id="zst${i}">—</span>
      </div>
      <div class="big" id="zt${i}">—</div>
      <div class="mac" id="zmac${i}"></div>
      <div class="vent hide" id="zvent${i}"><span id="zventT${i}"></span><button id="zventX${i}">Скасувати</button></div>
      <div class="set row" style="margin-top:8px"><span><span id="zlbl${i}">Ціль</span> <span class="label" id="zeff${i}"></span></span>${stepper(N.z(i, "ціль"), 0.5, 10, 30, "deg")}</div>
      <div class="set row" id="znight${i}"><span>Ціль вночі</span>${stepper(N.z(i, "ціль вночі"), 0.5, 10, 30, "deg")}</div>
      <details class="more"><summary>Додатково</summary>
        <div class="set row"><span>Максимум (стоп котла)</span>${stepper(N.z(i, "максимум"), 0.5, 18, 40, "deg")}</div>
        <div class="hint" style="margin-bottom:6px">Якщо в цій зоні стане тепліше, котел зупиниться, хоч би що хотіли інші зони.</div>
      </details>
    </section>`;

  document.body.innerHTML = `
  <main>
    <h1><span id="ttl">Теплик</span><span class="hdr"><span class="dot" id="conn" title="Зв'язок з пристроєм"></span>
      <button class="langb" id="langBtn"></button>
      <button class="gear" id="gear" aria-label="Налаштування"></button></span></h1>
    <div class="sub hide" id="statusText">…</div>
    <div class="pwwarn okb hide" id="wsOk">
      <div><b id="wsOkT"></b><div id="wsOkH"></div></div>
      <button id="wsOkBtn">OK</button>
    </div>
    <div class="pwwarn hide" id="pwWarn">
      <div><b>Стоїть пароль за замовчуванням</b><div>Будь-хто в мережі, хто знає «teplyk-setup», може керувати котлом. Змініть його в налаштуваннях, у картці «Вхід на сторінку».</div></div>
      <button id="pwSkip">Пізніше</button>
    </div>

    <div class="stack pm">
    <section class="card">
      <div class="row">
        <div><div class="title">Опалення</div><div class="label" id="heatHint">—</div></div>
        <button class="switch" id="power" aria-label="Опалення"></button>
      </div>
      <div class="boiler" id="boiler">
        <svg viewBox="0 0 54 72" aria-hidden="true">
          <line class="pipe" x1="17" y1="62" x2="17" y2="70"/><line class="pipe" x1="27" y1="62" x2="27" y2="70"/>
          <line class="pipe" x1="37" y1="62" x2="37" y2="70"/>
          <rect class="body" x="4" y="3" width="46" height="60" rx="7"/>
          <rect class="win" x="11" y="10" width="20" height="9" rx="2"/>
          <circle class="lamp" cx="40" cy="14.5" r="3.2"/>
          <rect class="win" x="13" y="28" width="28" height="28" rx="5"/>
          <path class="flame" d="M27 30c5 6 9 10 9 16a9 9 0 0 1-18 0c0-4 2-6 4-9 0 4 2 6 4 6-1-5 0-9 1-13z"/>
          <path class="flame2" d="M27 40c3 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8z"/>
          <g class="badge"><circle cx="44" cy="54" r="7" fill="var(--warn)"/>
            <rect x="43" y="49" width="2" height="6" rx="1" fill="#fff"/><circle cx="44" cy="57.6" r="1.1" fill="#fff"/></g>
        </svg>
        <div><div class="bstate" id="bstate">…</div><div class="label" id="bsub"></div></div>
      </div>
      <div class="set" style="margin-top:12px">
        <div class="label" id="ctrlName">Керує: —</div>
        <div class="row" style="align-items:baseline">
          <div class="zone"><div class="big" id="ctrlT">—</div></div>
          <div class="label" id="ctrlG"></div>
        </div>
      </div>
      ${seg("mode", MODES, ["Датчик 1", "Датчик 2", "Дві зони"])}
      <div class="hint" id="modeHint"></div>
      <div class="set row"><span>Діапазон</span>${stepper(N.range, 0.1, 0.2, 2, "pm")}</div>
      <div class="hint" id="rangeHint"></div>
      <div class="set hint" id="stats" style="margin-top:4px"></div>
    </section>

    <section class="card">
      <div class="title">Режим</div>
      ${seg("runMode", RUN, ["Авто", "Вдома", "Еко", "Від'їзд"])}
      <div class="hint" id="runHint"></div>
      <div id="schedBox">
        <div class="set row"><span>Початок дня</span>${stepper(N.dayFrom, 0.5, 0, 23.5, "time")}</div>
        <div class="set row"><span>Початок ночі</span>${stepper(N.nightFrom, 0.5, 0, 23.5, "time")}</div>
      </div>
      <div class="set row" id="ecoBox"><span>Знизити всі цілі на</span>${stepper(N.ecoDelta, 0.5, 0.5, 10, "delta")}</div>
      <div class="set row" id="awayBox"><span>Тримати в усіх зонах</span>${stepper(N.away, 0.5, 5, 20, "deg")}</div>
    </section>
    </div>

    <div class="stack pm">
    ${zoneCard(1)}
    ${zoneCard(2)}
    </div>

    <section class="card pm wide" id="histCard">
      <div class="row"><div class="title">Історія</div><span class="label" id="hsum"></span></div>
      <div class="seg" id="hrange"><button data-r="day">Доба</button><button data-r="week">Тиждень</button><button data-r="month">Місяць</button></div>
      <svg class="chart" id="hchart"></svg>
      <div class="legend" id="hleg"></div>
      <div class="hint" id="hinfo">Натисніть на стовпчик, щоб побачити деталі.</div>
    </section>

    <details class="card ps" data-fold="sensors">
      <summary><span class="title">Датчики поруч</span></summary>
      <div class="label">Bluetooth-датчики, які зараз чує котел. Натисніть, куди прив'язати.</div>
      <div class="flist" id="flist"></div>
    </details>

    <details class="card ps" data-fold="source">
      <summary><span class="title">Джерело даних</span><span class="label" id="srcSum"></span></summary>
      <div class="label">Звідки брати температуру датчиків</div>
      ${seg("srcMode", SRC, ["Тільки HA", "HA + Bluetooth", "Тільки Bluetooth"])}
      <div id="prioBox">
        <div class="label">Якщо є обидва, брати першим</div>
        ${seg("srcPrio", PRIO, ["Home Assistant", "Bluetooth"])}
      </div>
      <div class="hint" id="srcHint"></div>
    </details>

    <details class="card ps" data-fold="wired">
      <summary><span class="title">Провідний датчик</span><span class="pill" id="wst">—</span></summary>
      <div class="label" id="wSub">Резерв: керує, коли замовкли обидва датчики</div>
      <div class="big" id="wt" style="font-size:32px;font-weight:600">—</div>
      <div class="label" style="margin-top:8px">Пін даних</div>
      ${seg("wpin", WPINS, ["Вимк.", "3", "5", "6", "7", "10"])}
      <div class="row" style="margin-top:4px">
        <div class="hint" id="wpinHint" style="margin-top:0"></div>
        <button id="wSearch" style="padding:8px 12px;font-size:13px;flex:none">Знайти</button>
      </div>
      <button id="wRestart" class="hide" style="padding:8px 12px;font-size:13px;margin-top:8px;width:100%">Перезапустити ESP</button>
      <div class="set row"><span>Ціль</span>${stepper(N.w("ціль"), 0.5, 10, 30, "deg")}</div>
      <div class="set row"><span>Максимум (стоп котла)</span>${stepper(N.w("максимум"), 0.5, 18, 45, "deg")}</div>
    </details>

    <details class="card ps" data-fold="failsafe">
      <summary><span class="title">Якщо зникнуть усі датчики</span><span class="label" id="fsSum"></span></summary>
      ${seg("fsMode", FS, ["Вимкнути котел", "Гріти за таймером"])}
      <div id="timerSet">
        <div class="set row"><span>Гріти</span>${stepper(N.fsHeat, 5, 5, 60, "min")}</div>
        <div class="set row"><span>Кожні</span>${stepper(N.fsCycle, 15, 30, 180, "min")}</div>
      </div>
      <div class="set row"><span>Чекати перед цим</span>${stepper(N.fsTimeout, 1, 5, 30, "min")}</div>
      <div class="hint" id="fsHint"></div>
    </details>

    <details class="card ps" data-fold="time">
      <summary><span class="title">Час</span><span class="label" id="clkSum"></span></summary>
      <div class="label">Зараз на пристрої</div>
      <div class="big" id="clk" style="font-size:28px;font-weight:600">—</div>
      <div class="label" id="clkSrc"></div>
      ${seg("tsrc", TSRC, ["З інтернету", "Вручну"])}
      <div id="manBox">
        <div class="row" style="gap:8px">
          <input type="date" id="manD" class="inp"><input type="time" id="manT" class="inp">
        </div>
        <div class="row" style="gap:8px;margin-top:8px">
          <button id="manNow" style="flex:1;padding:9px;font-size:13px">Час телефона</button>
          <button id="manGo" style="flex:1;padding:9px;font-size:13px">Встановити</button>
        </div>
      </div>
      <div class="label" style="margin-top:10px">Країна, місто</div>
      <select id="tzSel" class="inp" style="width:100%;margin:8px 0">
        ${TZ.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("")}
      </select>
      <div class="hint" id="tHint"></div>
    </details>

    <details class="card ps" data-fold="vent">
      <summary><span class="title">Провітрювання</span><span class="label" id="ventSum"></span></summary>
      <div class="row">
        <div class="label">Якщо в зоні температура різко падає, вважати, що відчинили вікно, і не гріти її</div>
        <button class="switch" id="ventSw" aria-label="Провітрювання"></button>
      </div>
      <div id="ventSet">
        <div class="set row" style="margin-top:8px"><span>Падіння на</span>${stepper(N.ventDrop, 0.1, 0.5, 3, "delta")}</div>
        <div class="set row"><span>За</span>${stepper(N.ventWin, 1, 2, 14, "min")}</div>
        <div class="set row"><span>Не гріти</span>${stepper(N.ventPause, 5, 5, 60, "min")}</div>
      </div>
      <div class="hint" id="ventHint"></div>
    </details>

    <details class="card ps" data-fold="auth">
      <summary><span class="title">Вхід на сторінку</span><span class="label" id="authSum"></span></summary>
      <div class="label">Логін — admin. Новий пароль: 8–32 символи, латиниця, цифри, знаки.</div>
      <input type="password" id="pw1" class="inp" style="width:100%;margin-top:10px" autocomplete="new-password" placeholder="Новий пароль">
      <input type="password" id="pw2" class="inp" style="width:100%;margin-top:8px" autocomplete="new-password" placeholder="Ще раз">
      <button id="pwGo" style="width:100%;padding:10px;margin-top:10px">Змінити пароль</button>
      <div class="hint" id="pwHint">Після зміни браузер попросить увійти з новим паролем. Забули пароль — утримайте кнопку BOOT на платі 10 секунд.</div>
    </details>

    <details class="card ps" data-fold="btproxy">
      <summary><span class="title">Bluetooth-проксі</span><span class="label" id="bpSum"></span></summary>
      <div class="row">
        <div class="label">Пересилати в Home Assistant сигнали Bluetooth-пристроїв поруч</div>
        <button class="switch" id="bpSw" aria-label="Bluetooth-проксі"></button>
      </div>
      <div class="hint">Лише пасивно: HA бачить датчики, мітки, ваги, але не може підключатися до пристроїв (замки, лампи). Після перемикання пристрій перезапуститься на кілька секунд.</div>
    </details>

    <details class="card ps" data-fold="health">
      <summary><span class="title">Стан пристрою</span><span class="label" id="hSum"></span></summary>
      <div class="set row"><span>Працює без перезапуску</span><b id="hUp">—</b></div>
      <div class="set row"><span>Перезапусків сьогодні / всього</span><b id="hRs">—</b></div>
      <div class="set row"><span>Причина останнього</span><b id="hWhy" style="text-align:right;font-weight:500;font-size:13px">—</b></div>
      <div class="set row"><span>Вільна пам'ять</span><b id="hMem">—</b></div>
      <div class="set row"><span>Сигнал Wi-Fi</span><b id="hWifi">—</b></div>
      <div class="set row"><span>Температура чипа</span><b id="hTemp">—</b></div>
      <div class="hint">Якщо перезапусків більше за кількість відключень світла, щось не так: причина підкаже, що саме (живлення, зависання чи пам'ять).</div>
    </details>

    <details class="card ps" data-fold="update">
      <summary><span class="title">Оновлення</span><span class="label" id="updSum"></span></summary>
      <div class="set row"><span>Встановлено</span><b id="updCur">—</b></div>
      <div class="set row"><span>Остання на хабі</span><b id="updNew">—</b></div>
      <div class="hint" id="updText"></div>
      <button id="updGo" class="hide" style="width:100%;padding:10px;margin-top:10px">Оновити</button>
    </details>

    <details class="card ps" data-fold="relay">
      <summary><span class="title">Підключення до котла</span><span class="label" id="logicSum"></span></summary>
      <div class="label">Що робить котел, коли контакти реле замкнені</div>
      ${seg("logic", LOGIC, ["Замкнуто — гріти", "Замкнуто — стоп"])}
      <div class="hint" id="logicHint"></div>
    </details>

    <div class="foot" id="foot"></div>
  </main>`;

  const $ = (id) => document.getElementById(id);

  // які блоки розгорнуті - запам'ятати в цьому браузері
  document.querySelectorAll("details[data-fold]").forEach((d) => {
    const k = "fold:" + d.dataset.fold;
    d.open = true;
    try { if (localStorage.getItem(k) === "0") d.open = false; } catch (e) {}
    d.addEventListener("toggle", () => { try { localStorage.setItem(k, d.open ? "1" : "0"); } catch (e) {} });
  });

  // ---------- дії ----------
  $("bpSw").onclick = () => {
    const v = !on("switch", N.btProxy);
    if (confirm(tr(`${v ? "Увімкнути" : "Вимкнути"} Bluetooth-проксі? Пристрій перезапуститься на кілька секунд.`))) setSwitch(N.btProxy, v);
  };
  // перемикач мови вгорі: показує мову, на яку перемкне
  $("langBtn").textContent = lang === "en" ? "UA" : "EN";
  $("langBtn").title = lang === "en" ? "Українська" : "English";
  $("langBtn").onclick = () => {
    try { localStorage.setItem("lang", lang === "en" ? "uk" : "en"); } catch (e) {}
    location.reload();
  };
  $("ventSw").onclick = () => setSwitch(N.ventEn, !on("switch", N.ventEn));
  [1, 2].forEach((i) => ($("zventX" + i).onclick = () => post(`/button/${enc(N.z(i, "скасувати провітрювання"))}/press`)));
  $("pwGo").onclick = () => {
    const a = $("pw1").value, b = $("pw2").value;
    const bad = a.length < 8 || a.length > 32 ? "Пароль має бути від 8 до 32 символів."
      : /[^\x21-\x7e]/.test(a) ? "Лише латиниця, цифри й знаки, без пробілів."
      : a !== b ? "Паролі не збігаються." : "";
    if (bad) { $("pwHint").textContent = tr(bad); return; }
    setText(N.pwNew, a);
    $("pw1").value = $("pw2").value = "";
    $("pwHint").textContent = tr("Пароль змінено. Браузер зараз попросить увійти з новим.");
    setTimeout(() => location.reload(), 1500);
  };
  $("pwSkip").onclick = () => {
    try { localStorage.setItem("pwSkip", "1"); } catch (e) {}
    $("pwWarn").classList.add("hide");
  };
  $("tzSel").onchange = (e) => setSelect(N.tz, e.target.value);
  $("tsrc").querySelectorAll("button").forEach((b) => (b.onclick = () => setSelect(N.tsrc, b.dataset.v)));
  const p2 = (n) => String(n).padStart(2, "0");
  const fillNow = () => {
    const d = new Date();
    $("manD").value = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
    $("manT").value = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  };
  fillNow();
  $("manNow").onclick = fillNow;
  $("manGo").onclick = () => {
    if (!$("manD").value || !$("manT").value) return;
    setText(N.manSet, `${$("manD").value} ${$("manT").value}`);
  };
  $("updGo").onclick = () => {
    if (confirm(tr("Оновити прошивку? Котел на хвилину зупиниться, потім пристрій перезапуститься сам.")))
      post(`/update/${enc(N.upd)}/install`);
  };
  $("power").onclick = () => setSwitch(N.enabled, !on("switch", N.enabled));
  $("wSearch").onclick = () => post(`/button/${enc(N.w("знайти"))}/press`);
  $("wRestart").onclick = () => {
    if (confirm(tr("Перезапустити ESP? Котел на кілька секунд зупиниться."))) post(`/button/${enc("Restart")}/press`);
  };
  [["runMode", N.runMode], ["wpin", N.w("GPIO")], ["mode", N.mode], ["srcMode", N.srcMode], ["srcPrio", N.srcPrio], ["fsMode", N.fsMode], ["logic", N.logic]]
    .forEach(([id, n]) => $(id).querySelectorAll("button").forEach((b) => (b.onclick = () => setSelect(n, b.dataset.v))));

  document.querySelectorAll(".step").forEach((el) => {
    const [minus, , plus] = el.children;
    const n = el.dataset.n, step = +el.dataset.step, min = +el.dataset.min, max = +el.dataset.max;
    const send = (d) => {
      const cur = num(val("number", n));
      if (cur == null) return;
      const v = Math.round(Math.min(max, Math.max(min, cur + d)) * 10) / 10;
      S["number/" + n] = Object.assign(get("number", n), { value: v });
      render();
      setNumber(n, v);
    };
    minus.onclick = () => send(-step);
    plus.onclick = () => send(+step);
  });

  [1, 2].forEach((i) => {
    const inp = $("name" + i);
    const save = () => {
      const v = inp.value.trim();
      if (v && v !== val("text", N.z(i, "назва"))) setText(N.z(i, "назва"), v);
    };
    inp.addEventListener("blur", save);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") inp.blur(); });
  });

  $("flist").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const i = b.dataset.zone, mac = b.dataset.mac;
    const other = i === "1" ? "2" : "1";
    // датчик не може бути одночасно в двох зонах
    if (val("text", N.z(other, "MAC")) === mac) setText(N.z(other, "MAC"), "");
    setText(N.z(i, "MAC"), b.dataset.unbind ? "" : mac);
  });

  // ---------- відображення ----------
  function fmtUptime(s) {
    s = num(s); if (s == null) return "";
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return d ? `${d} д ${h} год` : h ? `${h} год ${m} хв` : `${m} хв`;
  }
  const selSeg = (id, v) => $(id).querySelectorAll("button").forEach((b) => b.classList.toggle("sel", b.dataset.v === v));
  const hhmm = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;
  const dur = (hours) => {
    if (hours == null) return "—";
    const m = Math.round(hours * 60);
    return m >= 60 ? `${Math.floor(m / 60)} год ${m % 60} хв` : `${m} хв`;
  };
  const zname = (i) => val("text", N.z(i, "назва")) || `Датчик ${i}`;

  function render() {
    $("conn").classList.toggle("on", online);
    $("statusText").textContent = val("text_sensor", N.status) || "…";

    const enabled = on("switch", N.enabled), heating = on("binary_sensor", N.heating);
    const fs = on("binary_sensor", N.failsafe), lim = on("binary_sensor", N.limit);
    $("power").classList.toggle("on", enabled);
    // іконка котла: гріє / чекає / вимкнено / перегрів / аварійний
    let bc, bt, bs;
    if (lim) { bc = "warn"; bt = "Зупинено: перегрів"; bs = "Одна із зон тепліша за свій максимум"; }
    else if (fs) { bc = heating ? "warn heat" : "warn"; bt = heating ? "Аварійно гріє" : "Аварійний режим"; bs = "Немає даних жодного датчика"; }
    else if (!enabled) { bc = "off"; bt = "Вимкнено"; bs = "Опалення вимкнене вимикачем"; }
    else if (heating) { bc = "heat"; bt = "Гріє"; bs = "Пальник працює"; }
    else { bc = "idle"; bt = "Чекає"; bs = "Тепло, котел відпочиває"; }
    $("boiler").className = "boiler " + bc;
    $("bstate").textContent = bt;
    $("bsub").textContent = bs;
    $("heatHint").textContent = enabled ? "Котел сам тримає температуру" : "Котел не гріє взагалі";

    // датчик, по якому зараз керується котел
    const cT = num(val("sensor", N.ctrlT)), cG = num(val("sensor", N.ctrlG)), cN = val("text_sensor", N.ctrlN) || "";
    const srcWord = (x) => x.replace("(BT)", "(Bluetooth)").replace("(HA)", "(через HA)");
    $("ctrlName").textContent = cN ? `Керує: ${srcWord(cN)}` : "Керує: немає даних датчиків";
    $("ctrlT").innerHTML = cT == null ? "—" : deg(cT).slice(0, -1) + "<small>°C</small>";
    $("ctrlG").textContent = cG != null ? `ціль ${deg(cG)}` : "";

    // режим і ефективні цілі
    const rm = val("select", N.runMode), act = val("text_sensor", N.active) || "Вдома";
    selSeg("runMode", rm);
    const ed = num(val("number", N.ecoDelta)), aw = num(val("number", N.away));
    const eff = (tg, ng) => tg == null ? null : act === "Від'їзд" ? aw
      : act === "Еко" ? (ed == null ? tg : tg - ed) : act === "Ніч" && ng != null ? ng : tg;
    const auto = rm === RUN[0];
    // показувати лише налаштування вибраного режиму
    $("schedBox").classList.toggle("hide", !auto);
    $("ecoBox").classList.toggle("hide", rm !== RUN[2]);
    $("awayBox").classList.toggle("hide", rm !== RUN[3]);
    const df = num(val("number", N.dayFrom)), nf = num(val("number", N.nightFrom));
    $("runHint").textContent =
      auto ? `Вдень (з ${df != null ? hhmm(df) : "…"}) — денні цілі зон, вночі (з ${nf != null ? hhmm(nf) : "…"}) — нічні. Зараз ${act === "Ніч" ? "ніч" : "день"}.`
      : rm === RUN[2] ? `Цілі всіх зон нижчі на ${ed != null ? deg(ed) : "…"}.`
      : rm === RUN[3] ? `Усі зони тримають ${aw != null ? deg(aw) : "…"}, поки не повернете «Вдома».`
      : rm === RUN[1] ? "Цілі зон як задано." : "";
    [1, 2].forEach((i) => {
      const tg = num(val("number", N.z(i, "ціль"))), ng = num(val("number", N.z(i, "ціль вночі")));
      const e = eff(tg, ng);
      $("zlbl" + i).textContent = auto ? "Ціль вдень" : "Ціль";
      $("znight" + i).classList.toggle("hide", !auto);
      const differs = e != null && tg != null && Math.abs(e - tg) > 0.01;
      $("zeff" + i).textContent = differs ? `зараз ${deg(e)}` : "";
    });
    const ht = num(val("sensor", N.hToday)), hy = num(val("sensor", N.hYday));
    const ct = num(val("sensor", N.cToday)), cy = num(val("sensor", N.cYday));
    $("stats").textContent = `Сьогодні гріє ${dur(ht)}${ct != null ? `, вмикань ${ct}` : ""}` +
      (hy != null ? ` · вчора ${dur(hy)}${cy != null ? `, ${cy}` : ""}` : "");

    const mode = val("select", N.mode);
    selSeg("mode", mode);
    // кнопки режиму підписані назвами зон, а не "Датчик 1/2"
    const mb = $("mode").querySelectorAll("button");
    mb[0].textContent = zname(1); mb[1].textContent = zname(2);
    $("modeHint").textContent =
      mode === MODES[2] ? `Гріє, поки холодно хоч в одній зоні: «${zname(1)}» або «${zname(2)}».`
      : mode === MODES[1] ? `Керує «${zname(2)}». Якщо він зникне, підхопить «${zname(1)}».`
      : mode === MODES[0] ? `Керує «${zname(1)}». Якщо він зникне, підхопить «${zname(2)}».` : "";

    const rg = num(val("number", N.range));
    $("rangeHint").textContent = rg != null
      ? `Гріє нижче цілі на ${deg(rg).replace("°", "")}°, вимикається вище цілі на стільки ж.` : "";

    [1, 2].forEach((i) => {
      const t = num(val("sensor", N.z(i, "температура")));
      const src = val("text_sensor", N.z(i, "джерело")) || "";
      $("zt" + i).innerHTML = t == null ? "—" : deg(t).slice(0, -1) + "<small>°C</small>";
      const inp = $("name" + i);
      if (document.activeElement !== inp) inp.value = zname(i);
      const mac = val("text", N.z(i, "MAC")) || "";
      const hae = val("text_sensor", N.z(i, "сутність HA")) || "";
      // попередження, якщо сутність HA, схоже, від іншого датчика, ніж прив'язаний по Bluetooth
      const macTail = mac.replace(/[^0-9a-f]/gi, "").slice(-4).toLowerCase();
      const entTail = (hae.match(/_([0-9a-f]{4})(?:_|$)/i) || [])[1];
      const clash = macTail && entTail && entTail.toLowerCase() !== macTail;
      $("zmac" + i).innerHTML = esc((mac ? `BT ${mac}` : "Bluetooth не прив'язано") + (hae ? ` · HA ${hae}` : "")) +
        (clash ? `<div style="color:var(--warn);font-family:inherit">⚠ HA надсилає дані іншого датчика (${esc(entTail.toUpperCase())}), ніж прив'язаний по Bluetooth (${esc(macTail.toUpperCase())}). Перевірте автоматизацію в HA.</div>` : "");
      const p = $("zst" + i); p.className = "pill";
      if (t == null) { p.textContent = "Немає даних"; p.classList.add("warn"); }
      else { p.textContent = src === "HA" ? "через HA" : src === "BT" ? "Bluetooth" : "на зв'язку"; p.classList.add("ok"); }
    });

    // провідний датчик
    const wt = num(val("sensor", N.w("температура")));
    $("wt").textContent = wt == null ? "—" : deg(wt).slice(0, -1) + " °C";
    const wp = $("wst"); wp.className = "pill";
    if (wt == null) wp.textContent = "Не підключено";
    else { wp.textContent = "На зв'язку"; wp.classList.add("ok"); }
    const wsel = val("select", N.w("GPIO")), wstate = val("text_sensor", N.w("стан")) || "";
    selSeg("wpin", wsel);
    const off = !wsel || wsel === "Вимкнено";
    // пін у підзаголовку: вибраний або рекомендований
    $("wSub").textContent = off
      ? "Резерв: керує, коли замовкли обидва датчики (вимкнено, рекомендую GPIO5)"
      : `Резерв: керує, коли замовкли обидва датчики (${wsel})`;
    if (off && wp.textContent === "Не підключено") wp.textContent = "Вимкнено";
    $("wpinHint").textContent = wstate === "Шукаю…" ? "Шукаю на пінах 3, 5, 6, 7, 10…"
      : wstate === "Не знайдено" ? "Не знайдено. Якщо щойно підключили, перезапустіть ESP і шукайте ще раз."
      : wstate ? wstate + "."
      : off ? "Не опитується. Виберіть пін або натисніть «Знайти»."
      : "Дані на пін, 4,7 кОм між даними і 3,3 В.";
    $("wSearch").disabled = wstate === "Шукаю…";
    $("wRestart").classList.toggle("hide", wstate !== "Не знайдено");

    // знайдені датчики
    const raw = val("text_sensor", N.found) || "";
    const items = raw.split(";").filter(Boolean).map((r) => { const [mac, t, rssi] = r.split(","); return { mac, t: num(t), rssi: num(rssi) }; });
    const m1 = val("text", N.z(1, "MAC")), m2 = val("text", N.z(2, "MAC"));
    const fl = $("flist");
    if (!items.length) fl.innerHTML = `<div class="hint">Поки нікого не чути. Датчики мають бути на прошивці pvvx у форматі BTHome.</div>`;
    else fl.innerHTML = items.map((it) => {
      const bars = it.rssi == null ? 0 : it.rssi > -60 ? 4 : it.rssi > -70 ? 3 : it.rssi > -80 ? 2 : 1;
      const zoneOf = it.mac === m1 ? 1 : it.mac === m2 ? 2 : 0;
      const btn = (i) => zoneOf === i
        ? `<button class="bound" data-zone="${i}" data-mac="${it.mac}" data-unbind="1" title="Натисніть, щоб відв'язати">✓ ${esc(zname(i))}</button>`
        : `<button data-zone="${i}" data-mac="${it.mac}">→ ${esc(zname(i))}</button>`;
      return `<div class="item"><div class="info">
          <div>${deg(it.t)}<span class="bars">${[1, 2, 3, 4].map((k) => `<i class="${k <= bars ? "f" : ""}" style="height:${k * 3}px"></i>`).join("")}</span></div>
          <div class="mac">${it.mac}${it.rssi != null ? ` · ${it.rssi} дБм` : ""}</div></div>
          <div class="acts">${btn(1)}${btn(2)}</div></div>`;
    }).join("");

    // джерело
    const sm = val("select", N.srcMode);
    selSeg("srcMode", sm);
    selSeg("srcPrio", val("select", N.srcPrio));
    $("prioBox").classList.toggle("hide", sm !== SRC[1]);
    $("srcHint").textContent = tr(sm === SRC[0] ? "Bluetooth не використовується, все через Home Assistant."
      : sm === SRC[2] ? "Працює без Home Assistant, тільки на прив'язаних Bluetooth-датчиках."
      : sm === SRC[1] ? "Якщо перше джерело замовкне, температура візьметься з другого." : "");
    if (sm !== SRC[2]) $("srcHint").textContent +=
      " " + tr("Датчик HA для зони вибирається в Home Assistant: автоматизація з шаблону «Котел: датчик зони через HA».");

    // аварійний режим
    const fm = val("select", N.fsMode);
    selSeg("fsMode", fm);
    $("timerSet").classList.toggle("hide", fm !== FS[1]);
    document.querySelectorAll(".step").forEach((el) => {
      const v = num(val("number", el.dataset.n));
      const u = el.dataset.unit;
      el.children[1].textContent = v == null ? "—"
        : u === "deg" ? deg(v) : u === "pm" ? "±" + deg(v) : u === "delta" ? deg(v)
        : u === "time" ? hhmm(v) : v + " хв";
    });
    const heat = num(val("number", N.fsHeat)), cyc = num(val("number", N.fsCycle)), to = num(val("number", N.fsTimeout));
    $("fsHint").textContent = fm === FS[1]
      ? `Через ${to ?? "…"} хв без жодного датчика (і провідного теж) котел гріє ${heat ?? "…"} хв кожні ${cyc ?? "…"} хв.`
      : `Через ${to ?? "…"} хв без жодного датчика котел вимкнеться. Будинок може вистигнути.`;

    $("srcSum").textContent = sm === SRC[0] ? "HA" : sm === SRC[2] ? "Bluetooth" : sm === SRC[1] ? "HA + BT" : "";
    $("fsSum").textContent = fm === FS[1] ? "таймер" : fm === FS[0] ? "вимкнути" : "";
    const lg = val("select", N.logic);
    $("logicSum").textContent = lg === LOGIC[1] ? "замкнуто — стоп" : lg === LOGIC[0] ? "замкнуто — гріти" : "";
    selSeg("logic", lg);
    $("logicHint").textContent = lg === LOGIC[1]
      ? "Для Rinnai (CN16). Якщо ESP вимкнеться, котел гріє сам по своєму пульту."
      : lg ? "Якщо ESP вимкнеться, котел не гріє." : "";

    {
      const ws = String(val("text_sensor", N.wifiSetup) || "");
      let seen = "";
      try { seen = localStorage.getItem("wsOk") || ""; } catch (e) {}
      const show = ws.includes("|") && ws !== seen;
      $("wsOk").classList.toggle("hide", !show);
      if (show) {
        const ssid = ws.slice(0, ws.lastIndexOf("|"));
        $("wsOkT").textContent = lang === "en" ? "Wi-Fi is set up" : "Wi-Fi налаштовано";
        $("wsOkH").textContent = lang === "en" ? `Teplyk is connected to “${ssid}”.` : `Теплик підключено до «${ssid}».`;
        $("wsOkBtn").onclick = () => { try { localStorage.setItem("wsOk", ws); } catch (e) {} $("wsOk").classList.add("hide"); };
      }
    }
    let pwSkip = false;
    try { pwSkip = localStorage.getItem("pwSkip") === "1"; } catch (e) {}
    const defPw = on("binary_sensor", N.defPw);
    $("pwWarn").classList.toggle("hide", !defPw || pwSkip);
    $("authSum").textContent = defPw ? "стандартний пароль" : "";
    const ve = on("switch", N.ventEn);
    $("ventSw").classList.toggle("on", ve);
    $("ventSet").classList.toggle("hide", !ve);
    $("ventSum").textContent = ve ? "увімкнено" : "вимкнено";
    const vd = num(val("number", N.ventDrop)), vw = num(val("number", N.ventWin)), vp = num(val("number", N.ventPause));
    $("ventHint").textContent = ve
      ? `Якщо за ${vw ?? "…"} хв стане холодніше на ${vd != null ? deg(vd) : "…"}, зона ${vp ?? "…"} хв не гріється (лише тримає мінімум «Від'їзд»). Скінчиться раніше, щойно знову потеплішає.`
      : "Вимкнено: котел гріє, навіть коли провітрюють.";
    [1, 2].forEach((i) => {
      const m = num(val("sensor", N.z(i, "провітрювання, хв")));
      $("zvent" + i).classList.toggle("hide", !(m > 0));
      $("zventT" + i).textContent = m > 0 ? `Провітрювання, ще ${m} хв` : "";
    });
    {
      const rt = num(val("sensor", N.rsToday)), ra = num(val("sensor", N.rsTotal));
      const why = String(val("text_sensor", N.rsReason) || "");
      const fm = num(val("sensor", N.heapFree)), wf = num(val("sensor", N.wifi));
      $("hUp").textContent = fmtUptime(val("sensor", N.uptime)) || "—";
      $("hRs").textContent = rt != null ? `${rt} / ${ra ?? "—"}` : "—";
      $("hWhy").textContent = why || "—";
      $("hMem").textContent = fm != null ? `${Math.round(fm / 1024)} КБ` : "—";
      $("hWifi").textContent = wf != null ? `${wf} дБм` : "—";
      const ct = num(val("sensor", N.chipT));
      $("hTemp").textContent = ct != null ? `${deg(ct)}C` : "—";
      $("hSum").textContent = rt != null ? `перезапусків сьогодні ${rt}` : "";
    }
    const bp = on("switch", N.btProxy);
    $("bpSw").classList.toggle("on", bp);
    $("bpSum").textContent = bp ? "увімкнено" : "вимкнено";
    const tzv = val("select", N.tz);
    if (tzv && document.activeElement !== $("tzSel")) $("tzSel").value = tzv;
    const ck = String(val("text_sensor", N.clock) || "");
    const [ckT, ckS] = ck.split(" · ");
    $("clk").textContent = ckT || "—";
    $("clkSrc").textContent = ckS ? `джерело: ${ckS}` : "";
    const ts = val("select", N.tsrc) || TSRC[0];
    $("tsrc").querySelectorAll("button").forEach((b) => b.classList.toggle("sel", b.dataset.v === ts));
    $("manBox").classList.toggle("hide", ts !== TSRC[1]);
    $("clkSum").textContent = ts === TSRC[1] ? "вручну" : (tzv || "").replace(/ \(.*\)/, "");
    $("tHint").textContent = ts === TSRC[1]
      ? "Годинник іде сам. Після вимкнення світла він продовжить з останнього збереженого часу й відстане на час без живлення, тож тоді перевірте його. Місто потрібне для переходу на літній час."
      : "Час з інтернету, а якщо його немає — з Home Assistant. Від нього залежать розклад «Авто», статистика й графік.";
    const u = get("update", N.upd);
    document.querySelector('[data-fold="update"]').classList.toggle("hide", !Object.keys(u).length);
    const uc = u.current_version || val("text_sensor", N.version) || "", ul = u.latest_version || "";
    const ust = String(u.state || u.value || "").toUpperCase();
    $("updCur").textContent = uc ? `v${uc}` : "—";
    $("updNew").textContent = ul ? `v${ul}` : "—";
    const avail = ust.includes("AVAILABLE") || (ul && uc && ul !== uc && !ust.includes("NO UPDATE") && !ust.includes("INSTALL"));
    const inst = ust.includes("INSTALL");
    $("updGo").classList.toggle("hide", !avail || inst);
    $("updText").textContent = inst ? "Оновлюється… сторінка оновиться сама після перезапуску."
      : avail ? (u.summary || "Є нова версія.")
      : ul ? "У вас остання версія. Хаб перевіряється раз на 6 годин."
      : "Ще не перевіряли хаб або він недоступний.";
    $("updSum").textContent = avail ? "є оновлення" : "";
    const w = num(val("sensor", N.wifi)), up = fmtUptime(val("sensor", N.uptime));
    const ver = val("text_sensor", N.version);
    $("foot").textContent = [ver ? `v${ver}` : "", w != null ? `Wi-Fi ${w} дБм` : "", up ? `працює ${up}` : ""]
      .filter(Boolean).join(" · ");
    if (typeof drawHist === "function" && tab === "main") drawHist();
    translateDom(document.body);
  }

  // ---------- вкладки ----------
  let tab = "main";
  try { tab = localStorage.getItem("tab") || "main"; } catch (e) {}
  const setTab = (t) => {
    tab = t === "set" ? "set" : "main";
    document.querySelector("main").dataset.tab = tab;
    $("ttl").textContent = tab === "set" ? "Налаштування" : "Теплик";
    $("gear").innerHTML = tab === "set"
      ? `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>`
      : `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`;
    $("gear").setAttribute("aria-label", tab === "set" ? "Закрити налаштування" : "Налаштування");
    window.scrollTo(0, 0);
    translateDom(document.body);
    try { localStorage.setItem("tab", tab); } catch (e) {}
    if (tab === "main") drawHist(true);
  };
  $("gear").onclick = () => setTab(tab === "set" ? "main" : "set");

  // ---------- історія ----------
  let range = "day", histKey = "", pick = -1, bars = [];
  try { range = localStorage.getItem("hrange") || "day"; } catch (e) {}
  $("hrange").querySelectorAll("button").forEach((b) => (b.onclick = () => {
    range = b.dataset.r; pick = -1;
    try { localStorage.setItem("hrange", range); } catch (e) {}
    drawHist(true);
  }));
  const parseRec = (r) => {
    if (!r || r === "-") return null;
    const [m, a, b] = r.split(",");
    const t = (x) => (x === "" || x == null ? null : +x / 10);
    return { m: +m, t1: t(a), t2: t(b) };
  };
  const hm = (min) => {
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    return h ? `${h} год${m ? ` ${m} хв` : ""}` : `${m} хв`;
  };
  const DAYS = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];
  function histBars() {
    const raw = val("text_sensor", N.hist);
    if (!raw || !String(raw).includes("|")) return null;
    const [lhS, hrs, dys] = String(raw).split("|");
    const lh = +lhS;
    if (range === "day") {
      return hrs.split(";").map((r, i) => {
        const h = (lh - 23 + i) % 24;
        return { rec: parseRec(r), lbl: String(h).padStart(2, "0"), full: `${String(h).padStart(2, "0")}:00–${String((h + 1) % 24).padStart(2, "0")}:00`, max: 60 };
      });
    }
    const all = dys.split(";");
    const n = range === "week" ? 7 : 30, D = Math.floor(lh / 24);
    return all.slice(all.length - n).map((r, i) => {
      const dt = new Date((D - n + 1 + i) * 86400000);
      const dd = dt.getUTCDate(), mo = dt.getUTCMonth() + 1;
      return { rec: parseRec(r), lbl: range === "week" ? DAYS[dt.getUTCDay()] : String(dd),
        full: `${DAYS[dt.getUTCDay()]}, ${dd}.${String(mo).padStart(2, "0")}`, max: 24 * 60 };
    });
  }
  function drawHist(force) {
    $("hrange").querySelectorAll("button").forEach((b) => b.classList.toggle("sel", b.dataset.r === range));
    const svg = $("hchart");
    const W = svg.clientWidth || 600, Hh = 190;
    const raw = String(val("text_sensor", N.hist) || "");
    const key = raw + range + W + pick + (val("text", N.z(1, "назва")) || "") + (val("text", N.z(2, "назва")) || "") + lang;
    if (!force && key === histKey) return;
    histKey = key;
    bars = histBars() || [];
    const z1 = val("text", N.z(1, "назва")) || "Зона 1", z2 = val("text", N.z(2, "назва")) || "Зона 2";
    $("hleg").innerHTML = `<span><i style="background:var(--heat)"></i>${range === "day" ? "хвилин нагріву" : "годин нагріву"}</span>` +
      `<span><i style="background:#3b82c4"></i>${esc(z1)}</span><span><i style="background:#8a63c9"></i>${esc(z2)}</span>`;
    if (!bars.length) {
      svg.innerHTML = `<text x="${W / 2}" y="95" text-anchor="middle">Даних ще немає: перший запис за кілька хвилин після старту</text>`;
      $("hsum").textContent = "";
      translateDom($("histCard"));
      return;
    }
    const total = bars.reduce((s, b) => s + (b.rec ? b.rec.m : 0), 0);
    $("hsum").textContent = `гріло ${hm(total)}`;
    const L = 26, R = 30, T = 8, B = 20, cw = W - L - R, ch = Hh - T - B;
    const bmax = range === "day" ? 60 : Math.max(60, ...bars.map((b) => (b.rec ? b.rec.m : 0)));
    const bmaxH = range === "day" ? 60 : Math.ceil(bmax / 60 / 2) * 2 * 60 || 120;
    const temps = bars.flatMap((b) => (b.rec ? [b.rec.t1, b.rec.t2] : [])).filter((v) => v != null);
    let tmin = temps.length ? Math.floor(Math.min(...temps) - 0.5) : 15, tmax = temps.length ? Math.ceil(Math.max(...temps) + 0.5) : 25;
    if (tmax - tmin < 4) { const c = (tmax + tmin) / 2; tmin = Math.floor(c - 2); tmax = Math.ceil(c + 2); }
    const n = bars.length, bw = cw / n;
    const x = (i) => L + i * bw;
    const yb = (m) => T + ch - (m / bmaxH) * ch;
    const yt = (t) => T + ch - ((t - tmin) / (tmax - tmin)) * ch;
    let g = "";
    for (let k = 0; k <= 2; k++) {
      const yy = T + (ch * k) / 2;
      const bv = bmaxH * (1 - k / 2), tv = tmax - ((tmax - tmin) * k) / 2;
      g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/>`;
      g += `<text x="${L - 4}" y="${yy + 3}" text-anchor="end">${range === "day" ? bv : Math.round(bv / 60)}</text>`;
      g += `<text x="${W - R + 4}" y="${yy + 3}">${Math.round(tv)}°</text>`;
    }
    const step = n > 12 ? Math.ceil(n / (W < 500 ? 6 : 12)) : 1;
    bars.forEach((b, i) => {
      const m = b.rec ? b.rec.m : 0, hgt = Math.max(m > 0 ? 1.5 : 0, T + ch - yb(m));
      g += `<rect class="bar${i === pick ? " on" : ""}" x="${x(i) + bw * 0.15}" y="${T + ch - hgt}" width="${bw * 0.7}" height="${hgt}" rx="2"/>`;
      if ((n - 1 - i) % step === 0) g += `<text x="${x(i) + bw / 2}" y="${Hh - 6}" text-anchor="middle">${b.lbl}</text>`;
    });
    const line = (key, cls) => {
      let d = "", pen = false;
      bars.forEach((b, i) => {
        const v = b.rec ? b.rec[key] : null;
        if (v == null) { pen = false; return; }
        d += `${pen ? "L" : "M"}${(x(i) + bw / 2).toFixed(1)},${yt(v).toFixed(1)}`; pen = true;
      });
      return d ? `<path class="${cls}" d="${d}"/>` : "";
    };
    g += line("t1", "l1") + line("t2", "l2");
    g += `<rect x="${L}" y="0" width="${cw}" height="${Hh}" fill="transparent" id="hhit"/>`;
    if (pick >= 0) g += `<line class="grid" x1="${x(pick) + bw / 2}" x2="${x(pick) + bw / 2}" y1="${T}" y2="${T + ch}" style="stroke:var(--mute);stroke-dasharray:2 2"/>`;
    svg.setAttribute("viewBox", `0 0 ${W} ${Hh}`);
    svg.innerHTML = g;
    translateDom($("histCard"));
    if (pick >= 0 && bars[pick]) {
      const b = bars[pick], r = b.rec;
      $("hinfo").textContent = r
        ? `${b.full}: гріло ${hm(r.m)}` + (r.t1 != null ? ` · ${z1} ${deg(r.t1)}` : "") + (r.t2 != null ? ` · ${z2} ${deg(r.t2)}` : "")
        : `${b.full}: даних немає`;
    }
    translateDom($("histCard"));
    $("hhit").onclick = (e) => {
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const i = Math.floor((px - L) / bw);
      if (i >= 0 && i < n) { pick = i; drawHist(true); }
    };
  }
  window.addEventListener("resize", () => drawHist());

  // ---------- живі дані ----------
  const es = new EventSource("/events");
  es.onopen = () => { online = true; render(); };
  es.onerror = () => { online = false; render(); };
  es.addEventListener("state", (e) => {
    let d; try { d = JSON.parse(e.data); } catch { return; }
    // ESPHome 2026.8+: id = "domain/name"; раніше: name_id
    const k = d.id && d.id.includes("/") ? d.id : d.name_id;
    if (!k) return;
    S[k] = Object.assign(S[k] || {}, d);
    render();
  });
  setTab(tab);
  render();
})();
