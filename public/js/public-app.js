/* Supabase/Vercel integration layer. All durable data goes through /api/*. */
const DEFAULT_CATEGORY_VISUALS = {
  mangal: { icon: '🔥', motion: 'flicker' },
  vertel: { icon: '🐑', motion: 'bob' },
  ryba: { icon: '🐟', motion: 'float' },
  salaty: { icon: '🥗', motion: 'float' },
  zakusky: { icon: '🧀', motion: 'float' },
  garnyry: { icon: '🥔', motion: 'float' },
  napoi: { icon: '🍷', motion: 'float' }
};
const rrState = {
  token: '',
  user: null,
  menuItems: [],
  menuByCategory: {},
  menuSignature: '',
  categoryVisuals: JSON.parse(JSON.stringify(DEFAULT_CATEGORY_VISUALS)),
  bookings: [],
  reviews: [],
  settings: null,
  settingsSignature: '',
  guestBooking: null,
  guestToken: localStorage.getItem('rr_guest_booking_token') || '',
  guestServerTimeOffsetMs: 0,
  guestBookingTimerId: 0,
  currentMenuCat: null
};
let menuViewMode = 'all';
let reviewsCache = [];
const HERO_BACKGROUND_INTERVAL_MS = 300000;
const GUEST_PANEL_RETENTION_MS = 12 * 60 * 60 * 1000;
const PUBLIC_MENU_IMAGE_SIZES = '(max-width: 640px) min(360px, calc(100vw - 32px)), (max-width: 1200px) 50vw, 600px';
const PUBLIC_MENU_RENDER_BATCH_SIZE = 10;
const PUBLIC_MENU_IMAGE_ROOT_MARGIN = '1000px 0px';
let publicMenuImageObserver = null;
let publicMenuRenderToken = 0;
let publicMenuDataLoadScheduled = false;
let publicMenuCache = null;
let publicMenuLoadPromise = null;
let publicMenuRenderedViewKey = '';
let publicMenuRenderedSignature = '';
let publicMobileMenuMode = 'category';
let publicInitialMenuBootMode = '';

function revealMenuReadySite() {
  document.body?.classList.remove('menu-booting');
  document.getElementById('site-preloader')?.remove();
}

const RR_DEFAULT_SETTINGS = {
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

function rrDefaultSettings() {
  return JSON.parse(JSON.stringify(RR_DEFAULT_SETTINGS));
}

function initHeroBackgroundSlider() {
  const slides = Array.from(document.querySelectorAll('.hero-bg-slide'));
  const nextButton = document.querySelector('[data-hero-bg-next]');
  if (slides.length < 2) return;
  const mobileQuery = window.matchMedia('(max-width: 767px)');

  let activeIndex = Math.max(0, slides.findIndex(slide => slide.classList.contains('is-active')));
  let timerId = 0;

  const activateHeroBackground = index => {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle('is-active', slideIndex === activeIndex);
    });
  };

  const lockMobileHeroBackground = () => {
    const snacksIndex = slides.findIndex(slide => slide.dataset.heroBg === 'snacks');
    if (snacksIndex < 0) return;
    activeIndex = snacksIndex;
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle('is-active', slideIndex === snacksIndex);
    });
  };

  const resetHeroBackgroundTimer = () => {
    if (timerId) window.clearInterval(timerId);
    if (mobileQuery.matches) {
      timerId = 0;
      lockMobileHeroBackground();
      return;
    }
    timerId = window.setInterval(() => activateHeroBackground(activeIndex + 1), HERO_BACKGROUND_INTERVAL_MS);
  };

  const preloadHeroBackgrounds = () => {
    const useMobile = window.matchMedia('(max-width: 767px)').matches;
    slides.slice(1).forEach(slide => {
      const src = useMobile ? slide.dataset.mobileSrc : slide.dataset.desktopSrc;
      if (!src) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  };

  nextButton?.addEventListener('click', () => {
    if (mobileQuery.matches) return;
    activateHeroBackground(activeIndex + 1);
    resetHeroBackgroundTimer();
  });

  resetHeroBackgroundTimer();
  mobileQuery.addEventListener?.('change', resetHeroBackgroundTimer);
  const schedulePreload = window.requestIdleCallback || (callback => window.setTimeout(callback, 1200));
  schedulePreload(preloadHeroBackgrounds);
}

function rrAuthHeaders() {
  return {};
}

async function rrApi(path, options) {
  const init = options || {};
  const headers = Object.assign({ 'Content-Type': 'application/json' }, rrAuthHeaders(), init.headers || {});
  const res = await fetch(path, Object.assign({}, init, { headers }));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Помилка запиту до сервера');
  return data;
}

function rrSaveSession(user, token) {
  void user;
  void token;
}

function rrClearSession() {
  rrState.user = null;
  rrState.token = '';
}

function rrGroupMenu(items) {
  rrState.menuItems = items || [];
  rrState.menuByCategory = rrState.menuItems.reduce((acc, item) => {
    const cat = item.category || 'zakusky';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});
}

function rrMenuSignature(items) {
  return JSON.stringify((items || []).map(item => ({
    id: item.id || '',
    name: item.name || '',
    description: item.description || '',
    ingredients: item.ingredients || '',
    price: item.price || 0,
    image_url: item.image_url || '',
    category: item.category || '',
    badge: item.badge || '',
    weight: item.weight || '',
    rating: item.rating || '',
    is_hit: Boolean(item.is_hit),
    is_new: Boolean(item.is_new),
    active: item.active !== false
  })));
}

function rrSettingsSignature(settings) {
  return JSON.stringify(settings || {});
}

function rrDefaultMenuItems() {
  return Object.keys(CAT_LABELS).flatMap(category => (DEFAULT_MENU[category] || []).map(item => ({
    name: item.n,
    description: item.d,
    ingredients: item.ingredients || '',
    price: item.p,
    image_url: item.img,
    category,
    badge: item.b || '',
    weight: item.w || '',
    rating: item.rating || 4.7,
    is_hit: Boolean(item.isHit),
    is_new: Boolean(item.isNew),
    active: item.active !== false
  })));
}

function getMenu() {
  return rrState.menuByCategory;
}

function rrUserInitials() {
  return '?';
}

function rrFavorites() {
  return [];
}

async function rrLoadSession() {
  return false;
}

function isQrMenuPage() {
  return document.body?.dataset?.page === 'qr-menu';
}

function rrApplyPublicCategoryLabels(labels) {
  if (!labels || typeof labels !== 'object') return;
  Object.keys(labels).forEach(category => {
    if (labels[category]) CAT_LABELS[category] = labels[category];
  });
}

function rrApplyPublicCategoryVisuals(visuals) {
  rrState.categoryVisuals = Object.keys(DEFAULT_CATEGORY_VISUALS).reduce((result, category) => {
    result[category] = {...DEFAULT_CATEGORY_VISUALS[category], ...(visuals?.[category] || {})};
    return result;
  }, {});
}

function scheduleIdleTask(task, options = {}) {
  if (typeof window.requestIdleCallback === 'function') {
    return window.requestIdleCallback(task, options);
  }
  return window.setTimeout(() => task({ didTimeout: false, timeRemaining: () => 0 }), options.timeout || 32);
}

function isMobileMenuFlow() {
  return typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches;
}

function menuLocalImageBase(src) {
  const cleanSrc = String(src || '').split(/[?#]/, 1)[0];
  const match = cleanSrc.match(/^\/images\/menu\/(.+?)\.(?:jpe?g|webp)$/i);
  return match ? `/images/menu/${match[1].replace(/-(?:360|640)$/i, '')}` : '';
}

function menuImageUrlSuffix(src) {
  return String(src || '').match(/[?#].*$/)?.[0] || '';
}

function menuPreferredImageSrc(src) {
  const base = menuLocalImageBase(src);
  return base ? `${base}-640.webp${menuImageUrlSuffix(src)}` : String(src || '');
}

function menuResponsiveSrcset(src) {
  const base = menuLocalImageBase(src);
  const suffix = menuImageUrlSuffix(src);
  return base ? `${base}-360.webp${suffix} 360w, ${base}-640.webp${suffix} 640w` : '';
}

function normalizeMenuImagePath(src) {
  const raw = String(src || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('//') || lower.startsWith('data:') || lower.startsWith('blob:')) return raw;
  let normalized = raw.replace(/\\/g, '/');
  normalized = normalized.replace(/^\.\//, '');
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;
  normalized = normalized.replace(/^\/public\/images\/menu\//i, '/images/menu/');
  normalized = normalized.replace(/^\/+images\/menu\//i, '/images/menu/');
  return normalized;
}

function getMenuItemImageUrl(item) {
  const src = normalizeMenuImagePath(item?.image_url || item?.imageUrl || item?.image || item?.photo || item?.imagePath || '');
  if (item?.category === 'napoi' && /^\/images\/menu\/[^?#]+\.webp$/i.test(src)) {
    return `${src}?v=royals-outpaint-20260717`;
  }
  return src;
}

function menuImageAttrs(src, alt, preload = false) {
  const imageSrc = menuPreferredImageSrc(src);
  const srcset = menuResponsiveSrcset(imageSrc);
  if (!imageSrc) return '';
  const loading = preload ? 'eager' : 'lazy';
  const priority = preload ? 'high' : 'low';
  return `class="mc-img" src="${esc(imageSrc)}"${srcset ? ` srcset="${esc(srcset)}" sizes="${esc(PUBLIC_MENU_IMAGE_SIZES)}"` : ''} alt="${esc(alt || '')}" width="600" height="400" decoding="async" loading="${loading}" fetchpriority="${priority}" onload="this.dataset.loaded='true';this.classList.add('is-loaded')" onerror="this.parentElement.style.background='rgba(212,175,55,.04)'"`;
}

function createMenuImage(slot) {
  if (!slot?.dataset?.menuImg || slot.querySelector('img[data-loaded="true"], img')) return null;
  const attrs = menuImageAttrs(slot.dataset.menuImg, slot.dataset.menuAlt || '');
  if (!attrs) return null;
  const holder = document.createElement('div');
  safeSetHTML(holder, `<img ${attrs}/>`);
  return holder.firstElementChild;
}

function activateMenuImageSlot(slot) {
  if (slot.querySelector('img[data-loaded="true"], img')) {
    slot.removeAttribute('data-menu-observed');
    return;
  }
  const img = createMenuImage(slot);
  slot.removeAttribute('data-menu-observed');
  slot.removeAttribute('data-menu-img');
  slot.removeAttribute('data-menu-alt');
  slot.removeAttribute('data-menu-index');
  if (img) slot.appendChild(img);
}

function initMenuImages(scope = document) {
  const slots = Array.from(scope.querySelectorAll?.('.mc-iw[data-menu-img]:not([data-menu-observed])') || []);
  if (!slots.length) return;
  if (!('IntersectionObserver' in window)) {
    let index = 0;
    const loadNextSlots = () => {
      const end = Math.min(index + PUBLIC_MENU_RENDER_BATCH_SIZE, slots.length);
      while (index < end) activateMenuImageSlot(slots[index++]);
      if (index < slots.length) scheduleIdleTask(loadNextSlots, { timeout: 120 });
    };
    scheduleIdleTask(loadNextSlots, { timeout: 120 });
    return;
  }
  if (!publicMenuImageObserver) {
    publicMenuImageObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        activateMenuImageSlot(entry.target);
        publicMenuImageObserver.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: PUBLIC_MENU_IMAGE_ROOT_MARGIN });
  }
  slots.forEach(slot => {
    slot.setAttribute('data-menu-observed', '1');
    publicMenuImageObserver.observe(slot);
  });
}

function rrMenuApiPath() {
  return isQrMenuPage() ? '/api/menu?qr=1' : '/api/menu';
}

function rrMenuApiOptions() {
  return isQrMenuPage()
    ? { cache: 'no-store', headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } }
    : undefined;
}

async function rrLoadMenu() {
  if (publicMenuLoadPromise) return publicMenuLoadPromise;
  publicMenuLoadPromise = (async () => {
    let nextItems = publicMenuCache;
    let fallback = false;
    if (!nextItems) {
      try {
        const data = await rrApi(rrMenuApiPath(), rrMenuApiOptions());
        nextItems = data.items || [];
        rrApplyPublicCategoryLabels(data.categoryLabels);
        rrApplyPublicCategoryVisuals(data.categoryVisuals);
        publicMenuCache = nextItems;
      } catch (error) {
        fallback = true;
        nextItems = rrDefaultMenuItems().map((item, index) => Object.assign({ id: 'local-' + index }, item));
        publicMenuCache = nextItems;
      }
    }
    const nextSignature = rrMenuSignature(nextItems);
    if (rrState.menuSignature === nextSignature && publicMenuRenderedSignature === nextSignature) return;
    rrGroupMenu(nextItems);
    rrState.menuSignature = nextSignature;
    const initialMenuBoot = !publicMenuRenderedSignature;
    const initialFullMenuBoot = initialMenuBoot;
    if (initialMenuBoot) {
      publicInitialMenuBootMode = initialFullMenuBoot
        ? ((isQrMenuPage() || isMobileMenuFlow()) ? 'mobile' : 'desktop')
        : 'compact';
    }
    const renderCategory = prepareInitialMenuCategory();
    if (fallback) {
      toast('Supabase недоступний: показано резервне меню');
    }
    if (initialFullMenuBoot) {
      renderPublicMenu('all', { renderAllImmediately: true });
    } else {
      renderPublicMenu(renderCategory);
    }
  })();
  try {
    return await publicMenuLoadPromise;
  } finally {
    publicMenuLoadPromise = null;
  }
}

function scheduleMenuDataLoad() {
  if (publicMenuDataLoadScheduled) return publicMenuLoadPromise || Promise.resolve();
  publicMenuDataLoadScheduled = true;
  const loadMenu = () => rrLoadMenu();
  if (document.readyState === 'loading') {
    return new Promise(resolve => {
      document.addEventListener('DOMContentLoaded', () => {
        loadMenu().then(resolve, resolve);
      }, { once: true });
    });
  }
  return loadMenu();
}

async function rrLoadReviews() {
  try {
    const data = await rrApi('/api/reviews');
    rrState.reviews = data.reviews || [];
  } catch {
    rrState.reviews = [];
  }
  renderPublicReviews();
}

async function rrLoadSettings() {
  let nextSettings;
  try {
    const data = await rrApi('/api/settings');
    nextSettings = data.settings || rrDefaultSettings();
  } catch {
    nextSettings = rrDefaultSettings();
  }
  const nextSignature = rrSettingsSignature(nextSettings);
  if (rrState.settingsSignature === nextSignature) return;
  rrState.settings = nextSettings;
  rrState.settingsSignature = nextSignature;
  renderPublicWorkingHours();
  renderAboutSection();
  buildBookingTimeSlots();
}

function scheduleSecondaryPublicDataLoad() {
  const loadSecondaryData = () => {
    Promise.all([rrLoadReviews(), rrLoadSettings()]).catch(() => {});
  };
  const scheduleWhenIdle = () => {
    scheduleIdleTask(loadSecondaryData, { timeout: 2000 });
  };
  if (document.readyState === 'complete') {
    scheduleWhenIdle();
  } else {
    window.addEventListener('load', scheduleWhenIdle, { once: true });
  }
}

function rrSettings() {
  return rrState.settings || rrDefaultSettings();
}

function renderAboutSection() {
  const about = rrSettings().about || RR_DEFAULT_SETTINGS.about;
  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el && value) el.textContent = value;
  };
  setText('about-kicker', about.kicker);
  setText('about-title', about.title);
  setText('about-intro', about.intro);
  setText('about-quote', about.quote);

  const chapters = Array.isArray(about.chapters) && about.chapters.length ? about.chapters : RR_DEFAULT_SETTINGS.about.chapters;
  const chapterWrap = document.getElementById('about-chapters');
  if (chapterWrap) {
    safeSetHTML(chapterWrap, chapters.map(chapter => `
      <article class="about-chapter">
        <div class="about-year">${esc(chapter.mark || '')}</div>
        <div>
          <h3>${esc(chapter.title || '')}</h3>
          <p>${esc(chapter.text || '')}</p>
        </div>
      </article>`).join(''));
  }

  const values = Array.isArray(about.values) && about.values.length ? about.values : RR_DEFAULT_SETTINGS.about.values;
  const valueWrap = document.getElementById('about-values');
  if (valueWrap) {
    safeSetHTML(valueWrap, values.map(value => `
      <article class="about-value">
        <h3>${esc(value.title || '')}</h3>
        <p>${esc(value.text || '')}</p>
      </article>`).join(''));
  }

  const images = Array.isArray(about.images) && about.images.length ? about.images : RR_DEFAULT_SETTINGS.about.images;
  const imageStories = Array.isArray(about.imageStories) && about.imageStories.length ? about.imageStories : RR_DEFAULT_SETTINGS.about.imageStories;
  const storiesByKey = new Map(imageStories.map(story => [story.key, story]));
  const sequenceWrap = document.getElementById('about-sequence');
  if (sequenceWrap) {
    safeSetHTML(sequenceWrap, images.map(image => {
      const story = storiesByKey.get(image.key) || {};
      return `
        <article class="about-sequence-row">
          <figure class="about-photo">
            <img src="${esc(image.src || '')}" alt="${esc(image.alt || '')}" loading="lazy"/>
            <span>${esc(image.caption || '')}</span>
          </figure>
          <div class="about-image-story">
            <h3>${esc(story.title || image.alt || '')}</h3>
            <p>${esc(story.text || image.caption || '')}</p>
          </div>
        </article>`;
    }).join(''));
  }
}

function rrDayKey(date) {
  return ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][date.getDay()];
}

function rrTimeToMinutes(time, close = false, openMinutes = 0) {
  const [hours, minutes] = String(time || '').split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return -1;
  const total = hours * 60 + minutes;
  return close && total <= openMinutes ? total + 24 * 60 : total;
}

function rrMinutesToTime(minutes) {
  const normalized = minutes === 24 * 60 ? 0 : minutes;
  return `${String(Math.floor(normalized / 60)).padStart(2, '0')}:${String(normalized % 60).padStart(2, '0')}`;
}

function rrHoursForDate(dateValue) {
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return rrSettings().workingHours[rrDayKey(date)];
}

function renderPublicWorkingHours() {
  const target = document.getElementById('public-hours-schedule');
  if (!target) return;
  const labels = {
    monday: 'Пн',
    tuesday: 'Вт',
    wednesday: 'Ср',
    thursday: 'Чт',
    friday: 'Пт',
    saturday: 'Сб',
    sunday: 'Нд'
  };
  const order = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const hours = rrSettings().workingHours || {};
  const groups = [];
  order.forEach(day => {
    const item = hours[day] || RR_DEFAULT_SETTINGS.workingHours[day];
    const text = item.enabled === false ? 'вихідний' : `${item.open}–${item.close}`;
    const previous = groups[groups.length - 1];
    if (previous?.text === text) previous.days.push(day);
    else groups.push({ days: [day], text });
  });
  safeSetHTML(target, `<div class="hours-compact">${groups.map(group => {
    const first = labels[group.days[0]];
    const last = labels[group.days[group.days.length - 1]];
    const range = group.days.length > 1 ? `${first}–${last}` : first;
    return `<div class="hours-row"><span class="hours-days">${range}</span><span class="hours-time">${esc(group.text)}</span></div>`;
  }).join('')}</div>`);
}

function rrTransformAuthModal() {
  return false;
}

function switchAuthTab(tab) {
  void tab;
}

function rrShowFormError(id, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message;
  el.style.display = 'block';
}

function openAuth() { return false; }

function signOut() {
  rrClearSession();
  updatePublicAuthUI();
  switchToPublic();
  const dd = document.getElementById('nav-dd');
  if (dd) dd.style.display = 'none';
  toast('Ви вийшли');
}

function rrInstallGuestDropdown() {
  // Guest account UI is disabled on the public site.
}

function updatePublicAuthUI() {
  const wr = document.getElementById('wr-wrap');
  const rp = document.getElementById('rl-prompt');
  if (wr) wr.style.display = 'none';
  if (rp) rp.style.display = 'block';
  const banner = document.getElementById('bk-banner');
  const guest = document.getElementById('bk-guest');
  if (banner) banner.style.display = 'none';
  if (guest) guest.style.display = 'none';
}

function isMobileMenuDetails() {
  return typeof window !== 'undefined' && (isQrMenuPage() || window.matchMedia?.('(max-width: 767px)').matches);
}

function renderPublicMenuCard(it, fav, index = 0) {
  void fav;
  void index;
  const isHit = Boolean(it.isHit ?? it.is_hit);
  const isNew = Boolean(it.isNew ?? it.is_new);
  const itemId = menuItemKey(it);
  const isDrinksCategory = it.category === 'napoi';
  const imageUrl = getMenuItemImageUrl(it);
  const imageMarkup = imageUrl ? `<img ${menuImageAttrs(imageUrl, it.name || '')}/>` : '';
  const badge = it.badge || (isHit ? 'ХІТ' : (isNew ? 'НОВИНКА' : ''));
  const detailsEnabled = isMobileMenuDetails();
  const detailsAttrs = detailsEnabled
    ? ` role="button" tabindex="0" aria-label="Деталі страви ${esc(it.name || '')}" onclick="openMenuDetails(${esc(JSON.stringify(itemId))})" onkeydown="handleMenuCardKey(event, ${esc(JSON.stringify(itemId))})"`
    : '';
  return `
    <div class="mc menu-card-reveal${detailsEnabled ? ' menu-card-interactive' : ''}${isDrinksCategory ? ' menu-card--drinks' : ''}" data-menu-id="${esc(itemId)}" data-menu-category="${esc(it.category || '')}"${detailsAttrs}>
      ${badge ? `<div class="fbg">${esc(badge)}</div>` : ''}
      <div class="mc-iw${isDrinksCategory ? ' mc-iw--drinks' : ''}">${imageMarkup}</div>
      <div class="mc-bd">
        <h3 class="mc-nm">${esc(it.name)}</h3>
        <p class="mc-dc">${esc(it.description || '')}</p>
        ${it.ingredients ? `<p class="mc-ing">${esc(it.ingredients)}</p>` : ''}
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="mc-wt">${esc(it.weight || '')}</span>
          <span class="mc-pr">${Number(it.price || 0).toLocaleString()} грн</span>
        </div>
      </div>
    </div>`;
}

function menuItemKey(item) {
  return String(item?.id || `${item?.category || ''}:${item?.name || ''}:${item?.price || ''}`);
}

function findMenuItemByKey(itemId) {
  const items = publicMenuCache || rrState.menuItems || [];
  return items.find(item => menuItemKey(item) === String(itemId));
}

function handleMenuCardKey(event, itemId) {
  if (!isMobileMenuDetails()) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  openMenuDetails(itemId);
}

function menuDetailsImage(item) {
  const src = menuPreferredImageSrc(getMenuItemImageUrl(item));
  const srcset = menuResponsiveSrcset(src);
  if (!src) return '';
  return `<img class="menu-details-img" src="${esc(src)}"${srcset ? ` srcset="${esc(srcset)}" sizes="min(560px, 100vw)"` : ''} alt="${esc(item.name || '')}" width="600" height="400" decoding="async" loading="lazy"/>`;
}

function menuCategoryLabel(category) {
  return (CAT_LABELS[category] || category || '').replace(/[🔥🐑🥗🐟🧀🥔🍷]/g, '').trim() || category;
}

function availableMenuCategories() {
  const known = Object.keys(CAT_LABELS).filter(category => (rrState.menuByCategory[category] || []).length);
  const extra = Object.keys(rrState.menuByCategory || {}).filter(category => !CAT_LABELS[category] && (rrState.menuByCategory[category] || []).length);
  return [...known, ...extra];
}

function preferredMenuCategory(candidate) {
  const categories = availableMenuCategories();
  if (candidate && (rrState.menuByCategory[candidate] || []).length) return candidate;
  return categories[0] || '';
}

function ensureCurrentMenuCategory(candidate) {
  const category = preferredMenuCategory(candidate);
  rrState.currentMenuCat = category;
  return category;
}

function updatePublicMenuTabsActive(activeCategory) {
  document.querySelectorAll('.mt').forEach(button => {
    const action = button.getAttribute('onclick') || '';
    const isActive = Boolean(activeCategory) && action.includes(`'${activeCategory}'`);
    button.classList.toggle('on', isActive);
  });
}

function prepareInitialMenuCategory() {
  if (menuViewMode === 'category' || !publicMenuRenderedSignature) {
    const category = ensureCurrentMenuCategory(rrState.currentMenuCat);
    if (category) {
      menuViewMode = 'category';
      return category;
    }
  }
  return menuViewMode === 'category' ? ensureCurrentMenuCategory(rrState.currentMenuCat) : 'all';
}

function renderMobileCategoryOverview() {
  renderPublicMenu('all');
}

function renderMobileCategoryNavigation(activeCategory) {
  const categories = availableMenuCategories();
  if (!categories.length) return document.createDocumentFragment();
  const wrap = document.createElement('div');
  wrap.className = 'mobile-category-nav';
  wrap.setAttribute('aria-label', 'Категорії меню');
  categories.forEach(category => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `mobile-category-card${category === activeCategory ? ' is-active' : ''}`;
    button.dataset.menuCategory = category;
    button.setAttribute('aria-pressed', category === activeCategory ? 'true' : 'false');
    button.setAttribute('aria-label', `Показати категорію ${menuCategoryLabel(category)}`);
    safeSetHTML(button, `<span class="mobile-category-name royal-title">${esc(menuCategoryLabel(category).toUpperCase())}</span>`);
    button.addEventListener('click', () => openMobileMenuCategory(category));
    wrap.appendChild(button);
  });
  return wrap;
}

function appendMobileCategoryNavigation(grid) {
  if ((!isMobileMenuFlow() && !isQrMenuPage()) || !grid) return;
  grid.querySelector('.mobile-category-nav')?.remove();
  const nav = renderMobileCategoryNavigation(rrState.currentMenuCat);
  grid.appendChild(nav);
}

function updateMobileCategoryNavigationActive(activeCategory) {
  document.querySelectorAll('.mobile-category-card[data-menu-category]').forEach(button => {
    const active = button.dataset.menuCategory === activeCategory;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function scrollMobileMenuToCategory(category) {
  const target = Array.from(document.querySelectorAll('#mgrid .menu-category[data-menu-category]'))
    .find(section => section.dataset.menuCategory === category);
  if (!target) return;
  const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(() => {
    target.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
  });
}

function scrollMobileMenuToActiveCategory() {
  const target = document.querySelector('#mgrid .mobile-category-heading') || document.querySelector('#mgrid .menu-category');
  if (!target) return;
  const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(() => {
    target.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
  });
}

function openMobileMenuCategory(category) {
  if (menuViewMode === 'all') {
    rrState.currentMenuCat = category;
    updateMobileCategoryNavigationActive(category);
    scrollMobileMenuToCategory(category);
    return;
  }
  publicMobileMenuMode = 'category';
  rrState.currentMenuCat = category;
  renderPublicMenu(category);
  scrollMobileMenuToActiveCategory();
}

function showMobileMenuCategories() {
  publicMobileMenuMode = 'all';
  rrState.currentMenuCat = null;
  renderPublicMenu('all');
}

function openMenuDetails(itemId) {
  if (!isMobileMenuDetails()) return;
  const item = findMenuItemByKey(itemId);
  const modal = document.getElementById('menu-details-modal');
  const body = document.getElementById('menu-details-body');
  if (!item || !modal || !body) return;
  modal.classList.remove('review-details-mode');
  modal.querySelector('.menu-details-card')?.setAttribute('aria-labelledby', 'menu-details-title');
  const isHit = Boolean(item.isHit ?? item.is_hit);
  const isNew = Boolean(item.isNew ?? item.is_new);
  const badge = item.badge || (isHit ? 'ХІТ' : (isNew ? 'НОВИНКА' : ''));
  safeSetHTML(body, `
    ${menuDetailsImage(item)}
    <div class="menu-details-inner">
      <div class="menu-details-head">
        <div>
          ${badge ? `<span class="menu-details-badge">${esc(badge)}</span>` : ''}
          <h3 id="menu-details-title" class="menu-details-title">${esc(item.name || '')}</h3>
        </div>
        <button type="button" class="menu-details-close" onclick="closeMenuDetails()" aria-label="Закрити">×</button>
      </div>
      <div class="menu-details-meta">
        <span class="menu-details-weight">${esc(item.weight || '')}</span>
        <span class="menu-details-price">${Number(item.price || 0).toLocaleString()} грн</span>
      </div>
      ${item.description ? `<p class="menu-details-label">Опис</p><p class="menu-details-text">${esc(item.description)}</p>` : ''}
      ${item.ingredients ? `<p class="menu-details-label">Склад</p><p class="menu-details-text">${esc(item.ingredients)}</p>` : ''}
    </div>`);
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeMenuDetails() {
  const modal = document.getElementById('menu-details-modal');
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.getElementById('menu-details-modal')?.addEventListener('click', e => {
  if (e.target === document.getElementById('menu-details-modal')) closeMenuDetails();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMenuDetails();
});

function renderMenuCategoryTitle(category) {
  const label = CAT_LABELS[category] || category;
  const visual = rrState.categoryVisuals[category] || DEFAULT_CATEGORY_VISUALS[category];
  if (visual?.icon) {
    const cleanLabel = label.replace(visual.icon, '').replace('🔥', '').replace('🐑', '').trim();
    return `<span class="menu-title-icon motion-${esc(visual.motion)}">${esc(visual.icon)}</span> ${esc(cleanLabel)}`;
  }
  return esc(label);
}

function renderPublicMenuSection(category, fav, includeTitle, startIndex = 0) {
  const items = rrState.menuByCategory[category] || [];
  if (!items.length) return '';
  return `
    <section class="menu-category" data-menu-category="${category}">
      ${includeTitle ? `<h3 class="menu-category-title royal-title">${renderMenuCategoryTitle(category)}</h3>` : ''}
      ${items.map((it, index) => renderPublicMenuCard(it, fav, startIndex + index)).join('')}
    </section>`;
}

function buildMenuRenderQueue(cat, fav) {
  if (cat && cat !== 'all') {
    const items = rrState.menuByCategory[cat] || [];
    return items.length ? [{ type: 'section', category: cat, includeTitle: false }, ...items.map((item, index) => ({ type: 'item', category: cat, item, index }))] : [];
  }
  let renderedCount = 0;
  return availableMenuCategories().flatMap(category => {
    const items = rrState.menuByCategory[category] || [];
    if (!items.length) return [];
    const startIndex = renderedCount;
    renderedCount += items.length;
    return [
      { type: 'section', category, includeTitle: true },
      ...items.map((item, index) => ({ type: 'item', category, item, index: startIndex + index }))
    ];
  });
}

function buildMenuBatchFragment(state) {
  if (state.token !== publicMenuRenderToken) return;
  const fragment = document.createDocumentFragment();
  let itemCount = 0;
  const batchSize = state.batchSize || PUBLIC_MENU_RENDER_BATCH_SIZE;
  while (state.index < state.queue.length && itemCount < batchSize) {
    const entry = state.queue[state.index++];
    if (entry.type === 'section') {
      const section = document.createElement('section');
      section.className = 'menu-category';
      section.dataset.menuCategory = entry.category;
      if (entry.includeTitle) {
        const title = document.createElement('h3');
        title.className = 'menu-category-title royal-title';
        safeSetHTML(title, renderMenuCategoryTitle(entry.category));
        section.appendChild(title);
      }
      state.sections.set(entry.category, section);
      fragment.appendChild(section);
      continue;
    }
    const target = state.sections.get(entry.category) || state.grid;
    safeAppendHTML(target, renderPublicMenuCard(entry.item, state.fav, entry.index));
    itemCount += 1;
  }
  return fragment;
}

function appendMenuBatch(state) {
  const fragment = buildMenuBatchFragment(state);
  if (!fragment) return;
  if (fragment.childNodes.length) state.grid.appendChild(fragment);
  initMenuImages(state.grid);
  if (state.index < state.queue.length) {
    scheduleIdleTask(() => appendMenuBatch(state), { timeout: 80 });
  } else if (state.mobileCategoryNav) {
    appendMobileCategoryNavigation(state.grid);
  }
}

function renderPublicMenu(cat, options) {
  const g = document.getElementById('mgrid');
  if (!g) return;
  options = options || {};
  const qrMode = isQrMenuPage();
  const mobileFlow = isMobileMenuFlow() || qrMode;
  if (!cat) cat = 'all';
  if (cat !== 'all' && !(rrState.menuByCategory[cat] || []).length) {
    cat = ensureCurrentMenuCategory(cat);
    if (!cat) cat = 'all';
  }
  menuViewMode = cat && cat !== 'all' ? 'category' : 'all';
  if (menuViewMode === 'category') {
    rrState.currentMenuCat = cat;
  } else {
    rrState.currentMenuCat = null;
  }
  if (!qrMode) updatePublicMenuTabsActive(rrState.currentMenuCat);
  const viewKey = menuViewMode === 'category' ? `category:${rrState.currentMenuCat}` : 'all';
  if (publicMenuRenderedViewKey === viewKey && publicMenuRenderedSignature === rrState.menuSignature && g.querySelector('.mc')) {
    if (mobileFlow) appendMobileCategoryNavigation(g);
    return;
  }
  const fav = rrFavorites();
  const token = ++publicMenuRenderToken;
  const queue = buildMenuRenderQueue(menuViewMode === 'category' ? rrState.currentMenuCat : 'all', fav);

  if (!queue.length) {
    safeSetHTML(g, '<p style="grid-column:1/-1;text-align:center;color:#6a5040;font-style:italic">Меню поки порожнє або Supabase ще не налаштовано.</p>');
    publicMenuRenderedViewKey = '';
    publicMenuRenderedSignature = '';
    return;
  }

  const renderState = {
    token,
    grid: g,
    queue,
    fav,
    index: 0,
    sections: new Map(),
    mobileCategoryNav: mobileFlow,
    batchSize: options.renderAllImmediately || menuViewMode === 'category'
      ? Number.POSITIVE_INFINITY
      : PUBLIC_MENU_RENDER_BATCH_SIZE
  };
  const firstFragment = buildMenuBatchFragment(renderState);
  if (!firstFragment || !firstFragment.childNodes.length) {
    safeSetHTML(g, '<p style="grid-column:1/-1;text-align:center;color:#6a5040;font-style:italic">Меню поки порожнє або Supabase ще не налаштовано.</p>');
    publicMenuRenderedViewKey = '';
    publicMenuRenderedSignature = '';
    return;
  }
  if ((mobileFlow || qrMode) && menuViewMode === 'category') {
    const heading = document.createElement('h3');
    heading.className = 'mobile-category-heading royal-title';
    heading.textContent = menuCategoryLabel(rrState.currentMenuCat);
    firstFragment.prepend(heading);
  }
  g.replaceChildren(firstFragment);
  publicMenuRenderedViewKey = viewKey;
  publicMenuRenderedSignature = rrState.menuSignature;
  initMenuImages(g);
  if (renderState.index < renderState.queue.length) {
    scheduleIdleTask(() => appendMenuBatch(renderState), { timeout: 80 });
  } else if (renderState.mobileCategoryNav) {
    appendMobileCategoryNavigation(g);
  }
}

function fullMenuDomIsReady(expectedItemCount) {
  const grid = document.getElementById('mgrid');
  if (!grid) return false;
  const categories = availableMenuCategories();
  const renderedCategories = new Set(Array.from(grid.querySelectorAll('.menu-category[data-menu-category]'))
    .map(section => section.dataset.menuCategory));
  const menuReady = grid.querySelectorAll('.mc').length === expectedItemCount
    && categories.every(category => renderedCategories.has(category));
  if (!menuReady) return false;
  if (publicInitialMenuBootMode !== 'mobile') return true;
  return grid.querySelectorAll('.mobile-category-nav .mobile-category-card').length === categories.length;
}

async function waitForFullMenuReadyForReveal() {
  if (publicInitialMenuBootMode !== 'desktop' && publicInitialMenuBootMode !== 'mobile') return;
  const expectedItemCount = rrState.menuItems.length;
  while (!fullMenuDomIsReady(expectedItemCount)) {
    await new Promise(resolve => window.requestAnimationFrame(resolve));
  }
  await new Promise(resolve => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)));
}

async function toggleFavorite(id) {
  void id;
  toast('Обране меню вимкнено разом із гостьовою авторизацією');
}

function rrEnsureGuestModal() {
  // Guest account UI is disabled.
}

function openGuestPanel(kind) {
  void kind;
  toast('Гостьовий кабінет вимкнено');
}

function closeGuestPanel() {
  const modal = document.getElementById('guest-modal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
}

async function saveProfile() {
  toast('Гостьовий профіль вимкнено');
}

function reviewAgeLabel(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return 'сьогодні';
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return 'сьогодні';
  if (days < 14) return `${days} ${ukPlural(days, 'день', 'дні', 'днів')} тому`;
  const weeks = Math.floor(days / 7);
  if (weeks < 8) return `${weeks} ${ukPlural(weeks, 'тиждень', 'тижні', 'тижнів')} тому`;
  const months = Math.floor(days / 30);
  return `${months} ${ukPlural(months, 'місяць', 'місяці', 'місяців')} тому`;
}

function ukPlural(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function reviewItemKey(review, index = 0) {
  return String(review?.id || `${review?.a || ''}:${review?.ag || ''}:${index}`);
}

function openReviewModal() {
  const modal = document.getElementById('review-modal');
  if (!modal) return;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => document.getElementById('rv-name')?.focus(), 0);
}

function closeReviewModal() {
  const modal = document.getElementById('review-modal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('review-modal')?.addEventListener('click', e => {
  if (e.target === document.getElementById('review-modal')) closeReviewModal();
});

function renderPublicReviews() {
  const saved = rrState.reviews.filter(r => (r.status || 'approved') === 'approved').map(r => ({
    id: r.id,
    s: r.rating,
    t: r.text,
    a: r.author_name,
    ag: reviewAgeLabel(r.approved_at || r.created_at),
    i: (r.author_name || '?').charAt(0).toUpperCase(),
    replies: r.replies || []
  }));
  const all = [...STATIC_REVIEWS, ...saved];
  reviewsCache = all;
  safeSetHTML(document.getElementById('rev-grid'), all.map((r, index) => {
    const reviewId = reviewItemKey(r, index);
    const domId = `review-${index}-${safeDomId(reviewId)}`;
    const hasRestaurantReply = reviewRestaurantReplies(r).length > 0;
    return `
    <article id="${esc(domId)}" class="rc rv" data-review-id="${esc(reviewId)}" data-review-index="${index}">
      <div class="review-rating">${'★'.repeat(r.s || 5)}${'☆'.repeat(5 - (r.s || 5))}</div>
      <p id="${esc(domId)}-text" class="review-text">"${esc(r.t)}"</p>
      <button type="button" class="review-more" aria-haspopup="dialog" aria-controls="menu-details-modal" onclick="openReviewDetails(event, ${index})">${hasRestaurantReply ? 'читати відгук і відповідь' : 'читати повністю'}</button>
      <div class="review-author">
        <div class="review-author-avatar">${r.i || '?'}</div>
        <div><p class="review-author-name">${esc(r.a || 'Гість')}</p><p class="review-author-age">${esc(r.ag || '')}</p></div>
      </div>
    </article>`;
  }).join(''));
  updateReviewsDisclosure(all.length);
  initReveal();
}

function updateReviewsDisclosure(reviewCount = reviewsCache.length) {
  const section = document.getElementById('reviews');
  const wrap = document.getElementById('reviews-more-wrap');
  const button = document.getElementById('reviews-toggle');
  if (!section || !wrap || !button) return;
  if (typeof window.rrMobileReviewsExpanded !== 'boolean') window.rrMobileReviewsExpanded = false;
  wrap.hidden = reviewCount <= 3;
  if (reviewCount <= 3) window.rrMobileReviewsExpanded = false;
  section.classList.toggle('reviews-expanded', window.rrMobileReviewsExpanded);
  button.setAttribute('aria-expanded', String(window.rrMobileReviewsExpanded));
  button.textContent = window.rrMobileReviewsExpanded ? 'Згорнути відгуки' : 'Переглянути більше';
}

function toggleMobileReviews() {
  window.rrMobileReviewsExpanded = !window.rrMobileReviewsExpanded;
  updateReviewsDisclosure();
}

function safeDomId(value) {
  return String(value || '').replace(/[^a-zA-Z0-9_-]/g, '_');
}

function openReviewDetails(event, reviewIndex) {
  event?.stopPropagation();
  const review = reviewsCache[Number(reviewIndex)];
  const card = document.querySelector(`#rev-grid .rc[data-review-index="${Number(reviewIndex)}"]`);
  const modal = document.getElementById('menu-details-modal');
  const body = document.getElementById('menu-details-body');
  if (!review || !card || !modal || !body) return;

  modal.classList.add('review-details-mode');
  modal.querySelector('.menu-details-card')?.setAttribute('aria-labelledby', 'review-details-title');
  safeSetHTML(body, `
    <div class="menu-details-inner">
      <div class="menu-details-head">
        <div>
          <p class="review-details-stars">${'★'.repeat(review.s || 5)}${'☆'.repeat(5 - (review.s || 5))}</p>
          <h3 id="review-details-title" class="menu-details-title">Відгук гостя</h3>
        </div>
        <button type="button" class="menu-details-close" onclick="closeMenuDetails()" aria-label="Закрити">×</button>
      </div>
      <p class="review-details-text">"${esc(review.t || '')}"</p>
      <div class="review-details-author">
        <div class="review-author-avatar">${esc(review.i || '?')}</div>
        <div><p class="review-author-name">${esc(review.a || 'Гість')}</p><p class="review-author-age">${esc(review.ag || '')}</p></div>
      </div>
      ${renderReviewThread(review)}
    </div>`);
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  modal.querySelector('.menu-details-close')?.focus();
}

function reviewRestaurantReplies(review) {
  return (review.replies || []).filter(reply =>
    reply.author_type === 'admin' && (reply.status || 'approved') === 'approved'
  );
}

function renderReviewThread(review) {
  const replies = reviewRestaurantReplies(review);
  if (!replies.length) return '';
  const timeline = replies.map(reply => `
    <div class="review-restaurant-reply">
      <p class="review-reply-label">Відповідь ресторану</p>
      <p class="review-reply-text">${esc(reply.text || '')}</p>
    </div>`).join('');
  return `
    <div class="review-details-replies">
      ${timeline}
    </div>`;
}

async function subRev(event) {
  if (event) event.preventDefault();
  const author = document.getElementById('rv-name').value.trim();
  const txt = document.getElementById('rv-txt').value.trim();
  if (!author) { toast('Вкажіть імʼя та по батькові'); return; }
  if (!txt) { toast('Напишіть текст відгуку'); return; }
  try {
    await rrApi('/api/reviews', { method: 'POST', body: JSON.stringify({ author_name: author, rating: selectedStars, text: txt }) });
    document.getElementById('rv-name').value = '';
    document.getElementById('rv-txt').value = '';
    setSt(5);
    closeReviewModal();
    const thanks = document.getElementById('rv-thanks');
    if (thanks) thanks.style.display = 'block';
    toast('Дякуємо, ваш відгук дуже важливий для нас.');
  } catch (error) {
    toast(error.message);
  }
}

function fillBookingForm() {
  if (!rrState.user) return;
  const p = document.getElementById('b-p');
  const n = document.getElementById('b-n');
  if (p && rrState.user.phone) p.value = rrState.user.phone;
  if (n) n.value = rrState.user.username || '';
  document.getElementById('bk-banner').style.display = 'flex';
  document.getElementById('bk-guest').style.display = 'none';
  document.getElementById('bk-nm').textContent = '👋 ' + (rrState.user.username || rrState.user.email);
}

function rrGuestsCount(value) {
  const n = String(value || '').match(/\d+/);
  return n ? Number(n[0]) : 1;
}

function buildBookingTimeSlots() {
  const dateInput = document.getElementById('b-d');
  const timeSelect = document.getElementById('b-t');
  if (!dateInput || !timeSelect) return;
  const dateValue = dateInput.value;
  safeSetHTML(timeSelect, '');
  if (!dateValue) {
    safeSetHTML(timeSelect, '<option value="">Оберіть дату спочатку</option>');
    return;
  }
  const hours = rrHoursForDate(dateValue);
  if (!hours || hours.enabled === false) {
    safeSetHTML(timeSelect, '<option value="">Ресторан не працює цього дня</option>');
    return;
  }
  const open = rrTimeToMinutes(hours.open);
  const close = rrTimeToMinutes(hours.close, true, open);
  const step = Number(rrSettings().bookingRules?.slotMinutes) || 30;
  const now = new Date();
  const options = [];
  for (let minutes = open; minutes < close; minutes += step) {
    const value = rrMinutesToTime(minutes);
    const slotDate = new Date(`${dateValue}T${value}:00`);
    if (slotDate <= now) continue;
    options.push(`<option value="${value}">${value}</option>`);
  }
  safeSetHTML(timeSelect, options.length ? options.join('') : '<option value="">Немає доступного часу</option>');
}

function setupBookingForm() {
  const dateInput = document.getElementById('b-d');
  if (!dateInput) return;
  dateInput.min = new Date().toISOString().split('T')[0];
  dateInput.addEventListener('change', buildBookingTimeSlots);
  buildBookingTimeSlots();
}

function bookingPayloadFromForm(prefix = 'b') {
  return {
    guest_name: document.getElementById(`${prefix}-n`).value.trim(),
    guest_phone: document.getElementById(`${prefix}-p`).value.trim(),
    date: document.getElementById(`${prefix}-d`).value,
    time: document.getElementById(`${prefix}-t`).value,
    guests_count: rrGuestsCount(document.getElementById(`${prefix}-g`).value),
    occasion: document.getElementById(`${prefix}-o`).value,
    comment: document.getElementById(`${prefix}-c`).value.trim()
  };
}

function applyGuestServerNow(serverNow) {
  const parsed = Date.parse(serverNow || '');
  if (Number.isFinite(parsed)) {
    rrState.guestServerTimeOffsetMs = parsed - Date.now();
  }
}

function guestServerNowMs() {
  return Date.now() + (Number(rrState.guestServerTimeOffsetMs) || 0);
}

function guestBookingTimeMs(booking) {
  if (!booking) return NaN;
  const apiTime = Date.parse(booking.bookingTime || '');
  if (Number.isFinite(apiTime)) return apiTime;
  if (!booking.date || !booking.time) return NaN;
  return new Date(`${booking.date}T${String(booking.time).slice(0, 5)}:00`).getTime();
}

function guestBookingAccess(booking) {
  const inactive = {
    guestPanelVisible: false,
    canEditReservation: false,
    canSendEmailCopy: false,
    canLeaveReview: false,
    canCopyRequestNumber: false
  };
  if (!booking || booking.status === 'deleted') return inactive;

  const bookingAt = guestBookingTimeMs(booking);
  const hasBookingTime = Number.isFinite(bookingAt);
  const now = guestServerNowMs();
  const lockHours = Number(rrSettings().bookingRules?.editLockHours) || 2;
  const guestPanelVisible = hasBookingTime
    ? now < bookingAt + GUEST_PANEL_RETENTION_MS
    : booking.guestPanelVisible !== false;
  if (!guestPanelVisible) return inactive;

  const beforeEditLock = hasBookingTime
    ? now < bookingAt - lockHours * 60 * 60 * 1000
    : booking.canEditReservation !== false;
  const serverCanEdit = booking.canEditReservation !== false;
  const serverCanSend = booking.canSendEmailCopy !== false;
  const hasPendingChanges = Boolean(booking.changes_requested_at || booking.pending_changes || booking.status === 'changes_pending');

  return {
    guestPanelVisible: true,
    canEditReservation: Boolean(rrState.guestToken && beforeEditLock && serverCanEdit && !hasPendingChanges),
    canSendEmailCopy: Boolean(rrState.guestToken && beforeEditLock && serverCanSend),
    canLeaveReview: booking.canLeaveReview !== false,
    canCopyRequestNumber: booking.canCopyRequestNumber !== false
  };
}

function scheduleGuestBookingTimer() {
  if (rrState.guestBookingTimerId) {
    clearTimeout(rrState.guestBookingTimerId);
    rrState.guestBookingTimerId = 0;
  }
  const bookingAt = guestBookingTimeMs(rrState.guestBooking);
  if (!Number.isFinite(bookingAt)) return;
  const lockHours = Number(rrSettings().bookingRules?.editLockHours) || 2;
  const now = guestServerNowMs();
  const nextBoundary = [bookingAt - lockHours * 60 * 60 * 1000, bookingAt + GUEST_PANEL_RETENTION_MS]
    .filter(time => time > now)
    .sort((a, b) => a - b)[0];
  if (!Number.isFinite(nextBoundary)) return;
  rrState.guestBookingTimerId = setTimeout(() => {
    rrState.guestBookingTimerId = 0;
    if (rrState.guestToken) loadGuestBooking();
    else renderGuestDrawer();
  }, Math.min(nextBoundary - now + 150, 2147483647));
}

function mergeGuestBookingAccess(booking, access) {
  const fields = ['serverNow', 'bookingTime', 'guestPanelVisible', 'canEditReservation', 'canSendEmailCopy', 'canLeaveReview', 'canCopyRequestNumber'];
  return fields.reduce((next, field) => {
    if (Object.prototype.hasOwnProperty.call(access || {}, field)) next[field] = access[field];
    return next;
  }, Object.assign({}, booking));
}

function clearGuestBookingAccess() {
  rrState.guestBooking = null;
  rrState.guestToken = '';
  localStorage.removeItem('rr_guest_booking_token');
  localStorage.removeItem('rr_legacy_guest_booking');
  updateGuestButton();
  scheduleGuestBookingTimer();
}

function saveGuestBookingAccess(token, booking, access = {}) {
  applyGuestServerNow(access.serverNow || booking?.serverNow);
  if (booking === null) {
    clearGuestBookingAccess();
    renderGuestDrawer();
    return;
  }
  rrState.guestToken = token || rrState.guestToken;
  if (rrState.guestToken) localStorage.setItem('rr_guest_booking_token', rrState.guestToken);
  if (!rrState.guestToken) localStorage.removeItem('rr_guest_booking_token');
  rrState.guestBooking = booking ? mergeGuestBookingAccess(booking, access) : rrState.guestBooking;
  if (!rrState.guestToken && rrState.guestBooking) localStorage.setItem('rr_legacy_guest_booking', JSON.stringify(rrState.guestBooking));
  if (rrState.guestToken) localStorage.removeItem('rr_legacy_guest_booking');
  updateGuestButton();
  scheduleGuestBookingTimer();
  renderGuestDrawer();
}

function updateGuestButton() {
  const btn = document.getElementById('guest-booking-btn');
  if (btn) btn.style.display = rrState.guestBooking && guestBookingAccess(rrState.guestBooking).guestPanelVisible ? 'inline-flex' : 'none';
}

function markGuestBookingDeleted() {
  if (!rrState.guestBooking) return;
  rrState.guestBooking = Object.assign({}, rrState.guestBooking, {
    status: 'deleted',
    pending_changes: null
  });
  rrState.guestToken = '';
  localStorage.removeItem('rr_guest_booking_token');
  localStorage.setItem('rr_legacy_guest_booking', JSON.stringify(rrState.guestBooking));
  updateGuestButton();
  scheduleGuestBookingTimer();
  renderGuestDrawer();
}

async function loadGuestBooking() {
  const legacy = localStorage.getItem('rr_legacy_guest_booking');
  if (!rrState.guestToken && legacy) {
    try {
      rrState.guestBooking = JSON.parse(legacy);
      updateGuestButton();
      renderGuestDrawer();
    } catch {
      localStorage.removeItem('rr_legacy_guest_booking');
    }
  }
  if (!rrState.guestToken) return;
  try {
    const data = await rrApi('/api/bookings?guest=1', { headers: { 'x-guest-token': rrState.guestToken } });
    saveGuestBookingAccess(rrState.guestToken, data.booking, data);
  } catch {
    if (rrState.guestBooking) markGuestBookingDeleted();
    else {
      localStorage.removeItem('rr_guest_booking_token');
      rrState.guestToken = '';
      updateGuestButton();
    }
  }
}

async function openGuestDrawer() {
  renderGuestDrawer();
  const drawer = document.getElementById('guest-drawer');
  if (drawer) {
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
  }
  await loadGuestBooking();
}

function closeGuestDrawer() {
  const drawer = document.getElementById('guest-drawer');
  if (drawer) {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }
}

function copyBookingCode(code) {
  navigator.clipboard?.writeText(code).then(() => toast('Номер заявки скопійовано')).catch(() => toast(code));
}

function bookingStatusLabel(status) {
  return { pending: 'Очікує підтвердження', confirmed: 'Підтверджено', changes_pending: 'Зміни на розгляді', deleted: 'Видалено адміністратором' }[status || 'pending'] || 'Очікує підтвердження';
}

function occasionLabel(value) {
  return {
    dinner: 'Звичайна вечеря',
    romantic: 'Романтична вечеря',
    birthday: 'День народження',
    corporate: 'Корпоратив',
    banquet: 'Банкет',
    family: 'Сімейна зустріч',
    other: 'Інше'
  }[value || 'dinner'] || 'Інше';
}

function occasionBadge(value) {
  const key = ['dinner','romantic','birthday','corporate','banquet','family','other'].includes(value) ? value : 'other';
  return `<span class="occasion-badge occasion-${key}">${occasionLabel(key)}</span>`;
}

function guestEditUnavailableReason(booking) {
  if (!rrState.guestToken) return 'Для онлайн-редагування потрібно оновити схему бронювань у Supabase. Поки що для змін зателефонуйте в ресторан.';
  if (!booking || !booking.date || !booking.time) return 'Не вдалося визначити час бронювання';
  if (booking.status === 'deleted') return 'Цю заявку видалено адміністратором';
  if (booking.changes_requested_at || booking.pending_changes || booking.status === 'changes_pending') return 'Змінити бронювання можна лише один раз';
  return '';
}

function openGuestEdit() {
  if (!guestBookingAccess(rrState.guestBooking).canEditReservation) {
    renderGuestDrawer();
    return;
  }
  const reason = guestEditUnavailableReason(rrState.guestBooking);
  if (reason) {
    toast(reason);
    return;
  }
  renderGuestEditForm();
}

function renderGuestDrawer() {
  const body = document.getElementById('guest-drawer-body');
  const b = rrState.guestBooking;
  if (!body) return;
  if (!b) {
    safeSetHTML(body, '<p class="guest-muted">Після бронювання тут зʼявиться ваша активна заявка.</p>');
    return;
  }
  const access = guestBookingAccess(b);
  if (!access.guestPanelVisible) {
    clearGuestBookingAccess();
    safeSetHTML(body, '');
    closeGuestDrawer();
    return;
  }
  const changes = b.pending_changes || null;
  const copyCode = esc(b.booking_code || b.id || '');
  scheduleGuestBookingTimer();
  safeSetHTML(body, `
    <div class="guest-row"><span>Номер заявки</span><span>${esc(b.booking_code || b.id || '—')}</span></div>
    ${access.canCopyRequestNumber ? `<button type="button" class="bo" onclick="copyBookingCode('${copyCode}')" style="width:100%;margin:12px 0">Скопіювати номер заявки</button>` : ''}
    <p class="guest-muted">Збережіть номер заявки. Якщо втратите доступ до цієї сторінки, зателефонуйте нам і назвіть номер заявки.</p>
    <div class="guest-row"><span>Статус</span><span>${bookingStatusLabel(b.status)}</span></div>
    <div class="guest-row"><span>Гість</span><span>${esc(b.guest_name || '—')}</span></div>
    <div class="guest-row"><span>Телефон</span><span>${esc(b.guest_phone || '—')}</span></div>
    <div class="guest-row"><span>Дата</span><span>${fmtD(b.date)}</span></div>
    <div class="guest-row"><span>Час</span><span>${esc(String(b.time || '—').slice(0, 5))}</span></div>
    <div class="guest-row"><span>Гостей</span><span>${esc(b.guests_count || '—')}</span></div>
    <div class="guest-row"><span>Привід</span><span>${occasionBadge(b.occasion)}</span></div>
    <div class="guest-row"><span>Коментар</span><span>${esc(b.comment || '—')}</span></div>
    ${b.status === 'deleted' ? '<div class="guest-change">Заявку видалено адміністратором. Для нового бронювання заповніть форму ще раз або зателефонуйте в ресторан.</div>' : ''}
    ${changes ? `<div class="guest-change">Ваші зміни надіслані адміністратору. Якщо потрібно, ми зателефонуємо для уточнення.</div>` : ''}
    <div class="guest-actions">${access.canEditReservation ? '<button type="button" class="bg" onclick="openGuestEdit()"><span>Змінити</span></button>' : ''}${access.canSendEmailCopy ? '<button type="button" class="bo" onclick="openGuestEmailCopy()"><span>Надіслати копію на email</span></button>' : ''}${access.canLeaveReview ? '<button type="button" class="bo" onclick="openGuestReview()"><span>Залишити відгук</span></button>' : ''}</div>
    ${guestBookingHelp()}
  `);
}

function openGuestEmailCopy() {
  if (!rrState.guestToken || !rrState.guestBooking) {
    toast('Копію можна надіслати тільки для активної заявки з гостьовим доступом');
    return;
  }
  if (!guestBookingAccess(rrState.guestBooking).canSendEmailCopy) {
    renderGuestDrawer();
    return;
  }
  const body = document.getElementById('guest-drawer-body');
  if (!body) return;
  safeSetHTML(body, `
    <form onsubmit="submitGuestEmailCopy(event)" style="display:flex;flex-direction:column;gap:12px">
      <p class="guest-muted">Введіть email, і ми надішлемо копію цього бронювання. Email не зберігається в заявці.</p>
      <div><label class="fl">Email</label><input type="email" id="guest-email-copy" class="fi" autocomplete="email" required></div>
      <button class="bg" type="submit"><span>Надіслати</span></button>
      <button class="bo" type="button" onclick="renderGuestDrawer()">Назад</button>
      <p id="guest-email-copy-msg" class="guest-muted" style="display:none;text-align:center"></p>
    </form>`);
  setTimeout(() => document.getElementById('guest-email-copy')?.focus(), 0);
}

function showGuestEmailCopyMessage(message, color) {
  const el = document.getElementById('guest-email-copy-msg');
  if (!el) return;
  el.style.color = color || '#bda17e';
  el.textContent = message;
  el.style.display = 'block';
}

async function submitGuestEmailCopy(event) {
  event.preventDefault();
  if (!guestBookingAccess(rrState.guestBooking).canSendEmailCopy) {
    renderGuestDrawer();
    return;
  }
  const email = document.getElementById('guest-email-copy')?.value.trim();
  if (!email) return showGuestEmailCopyMessage('Введіть email', '#e07040');
  showGuestEmailCopyMessage('Надсилаю копію...', '#bda17e');
  try {
    const data = await rrApi('/api/bookings?guest=1', {
      method: 'POST',
      headers: { 'x-guest-token': rrState.guestToken },
      body: JSON.stringify({ action: 'email-copy', email })
    });
    applyGuestServerNow(data.serverNow);
    const suffix = data.setupRequired === 'last_email_sent_at'
      ? ' Потрібно оновити схему бронювань у Supabase.'
      : (data.emailConfigured === false ? ' Email-відправку буде активовано після підключення поштового сервісу.' : '');
    showGuestEmailCopyMessage((data.message || 'Копію бронювання надіслано на email') + suffix, data.emailConfigured === false ? '#d4af37' : '#50c080');
  } catch (error) {
    showGuestEmailCopyMessage(error.message || 'Не вдалося надіслати копію бронювання', '#e07040');
  }
}

function guestBookingHelp() {
  return `<div class="guest-change" style="margin-top:14px">
    ${esc(rrSettings().bookingRules?.guestEditHint || RR_DEFAULT_SETTINGS.bookingRules.guestEditHint)}
    <div style="margin-top:10px">
      <a href="tel:+380501234567" style="color:var(--gold);text-decoration:none">+38 (050) 123-45-67</a>
      <div style="color:#8a7058;margin-top:4px">вул. Спортивна, с. Кольчино, Мукачівський р-н</div>
    </div>
  </div>`;
}

function renderGuestEditForm() {
  const b = rrState.guestBooking;
  const body = document.getElementById('guest-drawer-body');
  if (!b || !body) return;
  safeSetHTML(body, `
    <form onsubmit="submitGuestBookingEdit(event)" style="display:flex;flex-direction:column;gap:12px">
      <div><label class="fl">Імʼя</label><input id="g-n" class="fi" value="${esc(b.guest_name || '')}" required></div>
      <div><label class="fl">Телефон</label><input id="g-p" class="fi" value="${esc(b.guest_phone || '')}" required></div>
      <div><label class="fl">Дата</label><input id="g-d" class="fi" type="date" value="${esc(b.date || '')}" required></div>
      <div><label class="fl">Час</label><input id="g-t" class="fi" type="time" value="${esc(String(b.time || '').slice(0,5))}" required></div>
      <div><label class="fl">Кількість людей</label><select id="g-g" class="fi"><option value="1">1–2 особи</option><option value="3">3–4 особи</option><option value="5">5–8 осіб</option><option value="9">9–15 осіб</option><option value="16">16–30 осіб (банкет)</option></select></div>
      <div><label class="fl">Привід</label><select id="g-o" class="fi"><option value="dinner">Звичайна вечеря</option><option value="romantic">Романтична вечеря</option><option value="birthday">День народження</option><option value="corporate">Корпоратив</option><option value="banquet">Банкет</option><option value="family">Сімейна зустріч</option><option value="other">Інше</option></select></div>
      <div><label class="fl">Коментар</label><textarea id="g-c" class="fi" rows="3">${esc(b.comment || '')}</textarea></div>
      <button class="bg" type="submit"><span>Зберегти зміни</span></button>
      <button class="bo" type="button" onclick="renderGuestDrawer()">Назад</button>
    </form>`);
  document.getElementById('g-g').value = String(b.guests_count || 1);
  document.getElementById('g-o').value = b.occasion || 'dinner';
}

async function submitGuestBookingEdit(event) {
  event.preventDefault();
  if (!guestBookingAccess(rrState.guestBooking).canEditReservation) {
    renderGuestDrawer();
    return;
  }
  try {
    const data = await rrApi('/api/bookings?guest=1', {
      method: 'PATCH',
      headers: { 'x-guest-token': rrState.guestToken },
      body: JSON.stringify(bookingPayloadFromForm('g'))
    });
    saveGuestBookingAccess(rrState.guestToken, data.booking, data);
    toast(data.booking.status === 'changes_pending' ? 'Зміни надіслано адміністратору' : 'Заявку оновлено');
  } catch (error) {
    toast(error.message);
  }
}

function openGuestReview() {
  const b = rrState.guestBooking;
  openReviewModal();
  const name = document.getElementById('rv-name');
  if (name && b?.guest_name) name.value = b.guest_name;
}

async function subBook(e) {
  e.preventDefault();
  try {
    const bookingPayload = bookingPayloadFromForm('b');
    const telegramWebApp = window.Telegram?.WebApp;
    if (
      document.body.classList.contains('telegram-mini-app')
      && typeof telegramWebApp?.initData === 'string'
      && telegramWebApp.initData
    ) {
      bookingPayload.telegram_init_data = telegramWebApp.initData;
    }
    const data = await rrApi('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingPayload)
    });
    document.getElementById('bk-ok').style.display = 'block';
    const code = data.booking && data.booking.booking_code;
    safeSetHTML(document.getElementById('bk-ok'), code
      ? `<p style="font-family:'Playfair Display',serif;color:var(--gold);font-size:1.05rem">✓ Бронювання прийнято!</p><p style="font-size:.85rem;color:var(--creamy);margin-top:4px">Бронювання прийнято. Ви можете переглянути або змінити бронювання на сайті через кнопку «Моє бронювання».</p><p style="font-size:.85rem;color:var(--creamy);margin-top:4px">Номер заявки: <strong>${esc(code)}</strong></p><button type="button" class="bo" onclick="copyBookingCode('${esc(code)}')" style="margin-top:10px">Скопіювати номер заявки</button>`
      : `<p style="font-family:'Playfair Display',serif;color:var(--gold);font-size:1.05rem">✓ Бронювання прийнято!</p><p style="font-size:.85rem;color:var(--creamy);margin-top:4px">Деталі бронювання доступні через кнопку «Моє бронювання». Для термінових змін телефонуйте в ресторан.</p>`);
    saveGuestBookingAccess(data.guest_token, data.booking, data);
    e.target.reset();
    buildBookingTimeSlots();
    toast('Бронювання прийнято!');
    setTimeout(() => document.getElementById('bk-ok').style.display = 'none', 300000);
  } catch (error) {
    toast(error.message);
  }
}

function switchToPublic() {
  const publicView = document.getElementById('public-view');
  if (publicView) publicView.style.display = 'block';
  if (location.hash === '#') history.pushState({ view: 'public' }, '', '#');
}

function stLbl(s) {
  return { pending: 'Нова', new: 'Нова', confirmed: 'Схвалено' }[s || 'pending'] || 'Нова';
}

document.addEventListener('DOMContentLoaded', async () => {
  if (isQrMenuPage()) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    await scheduleMenuDataLoad();
    await waitForFullMenuReadyForReveal();
    revealMenuReadySite();
    return;
  }
  initHeroBackgroundSlider();
  rrTransformAuthModal();
  rrInstallGuestDropdown();
  setupBookingForm();
  await scheduleMenuDataLoad();
  await waitForFullMenuReadyForReveal();
  revealMenuReadySite();
  Promise.all([rrLoadSession(), loadGuestBooking()])
    .then(() => updatePublicAuthUI())
    .catch(() => updatePublicAuthUI());
  scheduleSecondaryPublicDataLoad();
});
