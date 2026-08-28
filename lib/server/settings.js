const SETTING_KEY = 'restaurant';
const STORAGE_SETTINGS_PATH = 'settings/restaurant.json';
const { MENU_STORAGE_BUCKET, ensureMenuStorageBucket } = require('./menu-assets.js');

const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const DEFAULT_SETTINGS = {
  restaurant: {
    name: 'Royals Resto',
    phone: '+38 (050) 123-45-67',
    instagram: '@royals_resto_kolchyno',
    address: 'вул. Спортивна, с. Кольчино, 89636'
  },
  about: {
    kicker: 'ПРО НАС',
    title: 'Royals Resto: історія вогню і гостинності',
    intro: 'Наша історія почалася з простого бажання: створити у Кольчино місце, куди приходять не лише по вечерю, а по відчуття теплого вечора, живого вогню і щирої закарпатської гостинності.',
    quote: 'Ми будуємо ресторан навколо трьох речей: чесного продукту, відкритого вогню і сервісу, що памʼятає гостя.',
    chapters: [
      { mark: 'Ідея', title: 'Місце, де вечеря має характер', text: 'Royals Resto виріс із любові до закарпатського столу: щедрого, теплого, неквапного. Ми хотіли зберегти цю душу, але подати її у преміальному форматі, з точністю сервісу і красивою подачею.' },
      { mark: 'Вогонь', title: 'Кухня, що починається з жару дров', text: 'У центрі нашої кухні відкритий вогонь, мангал і вертел. Мʼясо, риба й овочі проходять через живий жар, набирають аромат диму і залишаються чесними на смак, без зайвих прикрас.' },
      { mark: 'Гості', title: 'Гостинність, яку хочеться повторити', text: 'Ми памʼятаємо, що ресторан складається не тільки зі страв. Важливі світло, тиша між розмовами, уважний офіціант, келих вина вчасно і відчуття, що на вас чекали.' }
    ],
    values: [
      { title: 'Живий вогонь', text: 'Мангал і вертел задають смак, аромат і ритм кухні щодня.' },
      { title: 'Закарпатський продукт', text: 'Працюємо з локальними смаками: сирами, травами, грибами, мʼясом і сезонними овочами.' },
      { title: 'Преміальна простота', text: 'Без показної розкоші. Тільки тепла атмосфера, точна подача і якість у деталях.' }
    ],
    images: [
      { key: 'hero', src: 'images/about/royals-fire-chef-craft.webp', alt: 'Ремесло відкритого вогню Royals Resto', caption: 'Живий вогонь, вертел і руки кухаря показують нашу головну чесність: смак народжується поруч із жаром, а не в декораціях.' },
      { key: 'table', src: 'images/about/royals-zakarpattia-table.webp', alt: 'Закарпатський стіл Royals Resto', caption: 'Закарпатський стіл для нас — це сир, дим, лісові гриби, темний хліб і келих вина у теплій тиші.' },
      { key: 'wine', src: 'images/about/royals-wine-meat-evening.webp', alt: 'Вино і мʼясо Royals Resto', caption: 'Вино, мʼясо, сир і темний виноград збирають вечір у теплу, глибоку композицію.' },
      { key: 'cheese', src: 'images/about/royals-local-cheese-bread.webp', alt: 'Сир, хліб і гриби Royals Resto', caption: 'Сир, темний хліб, гриби й трави тримають звʼязок з локальним продуктом Закарпаття.' },
      { key: 'rotisserie', src: 'images/about/royals-rotisserie-fire.webp', alt: 'Вертел Royals Resto', caption: 'Вертел над жаром показує головний ритм кухні: час, дим і терпіння.' },
      { key: 'fish', src: 'images/about/royals-trout-fire-herbs.webp', alt: 'Риба з травами Royals Resto', caption: 'Риба з травами, лимоном і жаром додає історії легший, чистий смак.' }
    ],
    imageStories: [
      { key: 'hero', title: 'Живий вогонь', text: 'У Royals Resto вогонь не декорація, а початок смаку. Саме біля жару страва набирає аромат диму, глибину і ту чесність, яку неможливо замінити технікою.' },
      { key: 'table', title: 'Закарпатський стіл', text: 'Сир, гриби, хліб, копчене мʼясо і келих вина створюють наш настрій гостинності: щедрий, теплий, неквапний і дуже близький до локальної традиції.' },
      { key: 'wine', title: 'Вечір для розмов', text: 'Коли на столі зʼявляються вино, мʼясо, сир і темний виноград, вечеря переходить у довгу розмову. Ми будуємо такі моменти навколо деталей, світла і спокійного сервісу.' },
      { key: 'cheese', title: 'Локальний продукт', text: 'Темний хліб, сир, гриби, часник і трави нагадують, що преміальність починається не з показної розкоші, а з продукту, який має походження, сезон і характер.' },
      { key: 'rotisserie', title: 'Вертел і терпіння', text: 'Вертел вимагає часу: мʼясо повільно проходить через жар, жир, дим і трави. У цьому ритмі народжується смак, який не можна пришвидшити.' },
      { key: 'fish', title: 'Риба і трави', text: 'Риба з лимоном, травами й овочами дає кухні легшу грань. Вона зберігає той самий принцип Royals Resto: чистий продукт, живий жар і точна подача.' }
    ]
  },
  bookingRules: {
    maxGuests: 30,
    editLockHours: 2,
    slotMinutes: 30,
    changeRequestLimit: 1,
    guestEditHint: 'Ви можете редагувати бронювання на сайті не пізніше ніж за 2 години до часу бронювання або зателефонувавши в ресторан.'
  },
  workingHours: {
    sunday: { enabled: true, open: '11:00', close: '00:00' },
    monday: { enabled: true, open: '12:00', close: '23:00' },
    tuesday: { enabled: true, open: '12:00', close: '23:00' },
    wednesday: { enabled: true, open: '12:00', close: '23:00' },
    thursday: { enabled: true, open: '12:00', close: '23:00' },
    friday: { enabled: true, open: '12:00', close: '23:00' },
    saturday: { enabled: true, open: '11:00', close: '00:00' }
  }
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function defaultSettings() {
  return clone(DEFAULT_SETTINGS);
}

function isMissingSettingsTable(error) {
  const code = String((error && error.code) || '');
  const message = String((error && error.message) || '');
  return ['42P01', 'PGRST205'].includes(code)
    || /app_settings/i.test(message)
    || /relation .*app_settings.* does not exist/i.test(message);
}

async function readRestaurantSettings(supabase) {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', SETTING_KEY)
      .maybeSingle();
    if (error) {
      if (isMissingSettingsTable(error)) return readSettingsFromStorage(supabase);
      throw error;
    }
    return normalizeSettings(data && data.value ? data.value : {});
  } catch (error) {
    if (isMissingSettingsTable(error)) return readSettingsFromStorage(supabase);
    return defaultSettings();
  }
}

async function writeRestaurantSettings(supabase, input) {
  const settings = normalizeSettings(input);
  const { data, error } = await supabase
    .from('app_settings')
    .upsert({ key: SETTING_KEY, value: settings, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (error) {
    if (isMissingSettingsTable(error)) return writeSettingsToStorage(supabase, settings);
    throw error;
  }
  return normalizeSettings(data && data.value ? data.value : settings);
}

async function readSettingsFromStorage(supabase) {
  try {
    const { data, error } = await supabase.storage.from(MENU_STORAGE_BUCKET).download(STORAGE_SETTINGS_PATH);
    if (error || !data) return defaultSettings();
    const text = typeof data.text === 'function' ? await data.text() : Buffer.from(await data.arrayBuffer()).toString('utf8');
    return normalizeSettings(JSON.parse(text));
  } catch {
    return defaultSettings();
  }
}

async function writeSettingsToStorage(supabase, settings) {
  await ensureMenuStorageBucket(supabase);
  const normalized = normalizeSettings(settings);
  const body = Buffer.from(JSON.stringify(normalized, null, 2), 'utf8');
  const { error } = await supabase.storage.from(MENU_STORAGE_BUCKET).upload(STORAGE_SETTINGS_PATH, body, {
    cacheControl: '60',
    contentType: 'application/json',
    upsert: true
  });
  if (error) throw error;
  return normalized;
}

function normalizeSettings(input = {}) {
  const base = defaultSettings();
  return {
    restaurant: normalizeRestaurant(input.restaurant, base.restaurant),
    about: normalizeAbout(input.about, base.about),
    bookingRules: normalizeBookingRules(input.bookingRules, base.bookingRules),
    workingHours: normalizeWeeklyHours(input.workingHours, base.workingHours)
  };
}

function normalizeRestaurant(input = {}, fallback) {
  return {
    name: String(input.name || fallback.name).trim(),
    phone: String(input.phone || fallback.phone).trim(),
    instagram: String(input.instagram || fallback.instagram).trim(),
    address: String(input.address || fallback.address).trim()
  };
}

function normalizeAbout(input = {}, fallback) {
  return {
    kicker: stringOrFallback(input.kicker, fallback.kicker),
    title: stringOrFallback(input.title, fallback.title),
    intro: stringOrFallback(input.intro, fallback.intro),
    quote: stringOrFallback(input.quote, fallback.quote),
    chapters: normalizeTextEntries(input.chapters, fallback.chapters, ['mark', 'title', 'text']),
    values: normalizeTextEntries(input.values, fallback.values, ['title', 'text']),
    images: normalizeTextEntries(input.images, fallback.images, ['key', 'src', 'alt', 'caption']),
    imageStories: normalizeTextEntries(input.imageStories, fallback.imageStories, ['key', 'title', 'text'])
  };
}

function normalizeTextEntries(input, fallback, fields) {
  const source = Array.isArray(input) && input.length ? input : fallback;
  const rows = source.map((entry, index) => {
    const fallbackEntry = fallback[index] || {};
    return fields.reduce((acc, field) => {
      acc[field] = stringOrFallback(entry && entry[field], fallbackEntry[field] || '');
      return acc;
    }, {});
  }).filter(entry => fields.some(field => entry[field]));
  return rows.length ? rows : clone(fallback);
}

function stringOrFallback(value, fallback) {
  const normalized = String(value || '').trim();
  return normalized || fallback;
}

function normalizeBookingRules(input = {}, fallback) {
  return {
    maxGuests: clampInteger(input.maxGuests, fallback.maxGuests, 1, 100),
    editLockHours: clampInteger(input.editLockHours, fallback.editLockHours, 0, 168),
    slotMinutes: normalizeSlotMinutes(input.slotMinutes, fallback.slotMinutes),
    changeRequestLimit: clampInteger(input.changeRequestLimit, fallback.changeRequestLimit, 0, 5),
    guestEditHint: String(input.guestEditHint || fallback.guestEditHint).trim()
  };
}

function normalizeWeeklyHours(input = {}, fallback) {
  const hours = {};
  for (const day of DAY_KEYS) {
    hours[day] = normalizeDayHours(input[day], fallback[day]);
  }
  return hours;
}

function normalizeDayHours(input = {}, fallback) {
  const enabled = typeof input.enabled === 'boolean' ? input.enabled : fallback.enabled !== false;
  const open = normalizeTime(input.open || fallback.open);
  const close = normalizeTime(input.close || fallback.close);
  if (enabled && (!open || !close || open === close)) {
    const err = new Error('Некоректні робочі години');
    err.statusCode = 400;
    throw err;
  }
  return {
    enabled,
    open: open || fallback.open,
    close: close || fallback.close
  };
}

function normalizeSlotMinutes(value, fallback) {
  const minutes = clampInteger(value, fallback, 15, 120);
  return [15, 30, 45, 60, 90, 120].includes(minutes) ? minutes : fallback;
}

function clampInteger(value, fallback, min, max) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function normalizeTime(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return '';
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return '';
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function timeToMinutes(time, { close = false, openMinutes = 0 } = {}) {
  const [hours, minutes] = String(time || '').split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return -1;
  const total = hours * 60 + minutes;
  if (close && total <= openMinutes) return total + 24 * 60;
  return total;
}

function workingHoursForDate(date, settings = defaultSettings()) {
  const parsed = date instanceof Date ? date : new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const day = DAY_KEYS[parsed.getDay()];
  return normalizeSettings(settings).workingHours[day];
}

function isWithinWorkingHours(date, time, settings = defaultSettings()) {
  const hours = workingHoursForDate(date, settings);
  if (!hours || !hours.enabled) return false;
  const open = timeToMinutes(hours.open);
  const close = timeToMinutes(hours.close, { close: true, openMinutes: open });
  const minutes = timeToMinutes(time);
  return minutes >= open && minutes < close;
}

module.exports = {
  DAY_KEYS,
  defaultSettings,
  isWithinWorkingHours,
  normalizeSettings,
  readRestaurantSettings,
  timeToMinutes,
  workingHoursForDate,
  writeRestaurantSettings
};
