/* Supabase/Vercel integration layer. All durable data goes through /api/*. */
const RR_ADMIN_SESSION_KEY = 'rr_admin_session';
function rrReadAdminSession() {
  try {
    localStorage.removeItem(RR_ADMIN_SESSION_KEY);
    return JSON.parse(sessionStorage.getItem(RR_ADMIN_SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}
const rrSession = rrReadAdminSession();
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
  token: rrSession && rrSession.token ? rrSession.token : '',
  user: rrSession && rrSession.user ? rrSession.user : null,
  menuItems: [],
  menuByCategory: {},
  menuSignature: '',
  categoryLabels: {...DEFAULT_CAT_LABELS},
  categoryVisuals: JSON.parse(JSON.stringify(DEFAULT_CATEGORY_VISUALS)),
  categoryLabelsSignature: '',
  bookings: [],
  guestServiceNotesByPhone: {},
  reviews: [],
  settings: null,
  settingsSignature: '',
  guestBooking: null,
  guestToken: '',
  currentMenuCat: 'salaty',
  supabaseClient: null
};
let menuViewMode = 'all';
const ADMIN_POLL_INTERVAL_MS = 60000;
let adminPollingTimer = null;
let rrRealtimeStarted = false;
let admMenuDrafts = {};
let admExpandedDescriptions = {};
let admMenuSaving = false;
let pendingBookingApprovalId = '';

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

function rrAuthHeaders() {
  return rrState.token ? { Authorization: `Bearer ${rrState.token}` } : {};
}

async function rrApi(path, options) {
  const init = options || {};
  const authHeaders = rrAuthHeaders();
  const headers = Object.assign({ 'Content-Type': 'application/json' }, authHeaders, init.headers || {});
  const res = await fetch(path, Object.assign({}, init, { headers, credentials: 'same-origin' }));
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && authHeaders.Authorization) {
    rrClearSession();
    updatePublicAuthUI();
  }
  if (!res.ok) throw new Error(data.error || 'Помилка запиту до сервера');
  return data;
}

function rrSaveSession(user, token) {
  const nextToken = token === undefined ? rrState.token : String(token || '');
  rrState.user = user;
  rrState.token = nextToken;
  try {
    localStorage.removeItem(RR_ADMIN_SESSION_KEY);
    sessionStorage.setItem(RR_ADMIN_SESSION_KEY, JSON.stringify({ userId: user.id, role: user.role, user, token: nextToken }));
  } catch {
    /* If sessionStorage is unavailable, the current in-memory login still works for this page. */
  }
}

function rrClearSession() {
  rrState.user = null;
  rrState.token = '';
  try {
    sessionStorage.removeItem(RR_ADMIN_SESSION_KEY);
    localStorage.removeItem(RR_ADMIN_SESSION_KEY);
  } catch {
    /* Session cleanup is best-effort when browser storage is unavailable. */
  }
}

function activeAdminSectionName() {
  const active = document.querySelector('.asec.on');
  return active && active.id ? active.id.replace(/^sec-/, '') : 'dashboard';
}

function isAdminPanelVisible() {
  const adminView = document.getElementById('admin-view');
  return isAdminLoggedIn() && adminView && adminView.style.display !== 'none';
}

async function refreshActiveAdminSection() {
  if (!isAdminPanelVisible() || document.hidden) return;
  try {
    const section = activeAdminSectionName();
    if (section === 'bookings') {
      await refreshAdminBookingsUi();
      return;
    }
    if (section === 'menu') {
      await rrLoadMenu();
      renderAdmCategoryLabels();
      renderAdmMenuTabs();
      renderAdmMenuItems();
      return;
    }
    if (section === 'reviews') {
      await rrLoadReviews();
      renderAdmReviews();
      updateNewBadge();
      return;
    }
    if (section === 'dashboard') {
      await Promise.all([rrLoadAdminBookings(), rrLoadReviews(), rrLoadMenu(), rrLoadSettings()]);
      renderOperationalSettings();
      renderDashboard();
      updateNewBadge();
    }
  } catch (error) {
    console.warn('Admin polling refresh skipped', error);
  }
}

function stopAdminPolling() {
  if (adminPollingTimer) {
    clearInterval(adminPollingTimer);
    adminPollingTimer = null;
  }
}

function startAdminPolling() {
  stopAdminPolling();
  if (!isAdminPanelVisible() || document.hidden) return;
  adminPollingTimer = setInterval(refreshActiveAdminSection, ADMIN_POLL_INTERVAL_MS);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopAdminPolling(); return; }
  if (isAdminPanelVisible()) {
    refreshActiveAdminSection();
    startAdminPolling();
  }
});

function rrApplyCategoryLabels(labels) {
  rrState.categoryLabels = {...DEFAULT_CAT_LABELS, ...(labels || {})};
  Object.keys(DEFAULT_CAT_LABELS).forEach(key => {
    CAT_LABELS[key] = rrState.categoryLabels[key] || DEFAULT_CAT_LABELS[key];
  });
  renderPublicMenuTabs();
}

function rrApplyCategoryVisuals(visuals) {
  rrState.categoryVisuals = Object.keys(DEFAULT_CATEGORY_VISUALS).reduce((result, category) => {
    result[category] = {...DEFAULT_CATEGORY_VISUALS[category], ...(visuals?.[category] || {})};
    return result;
  }, {});
}

function rrCategoryLabelsSignature(labels, visuals) {
  return JSON.stringify({
    labels: {...DEFAULT_CAT_LABELS, ...(labels || {})},
    visuals: {...DEFAULT_CATEGORY_VISUALS, ...(visuals || {})}
  });
}

function menuCategoryLabel(category) {
  return CAT_LABELS[category] || DEFAULT_CAT_LABELS[category] || category;
}

function menuCategoryEditorLabel(category) {
  const visual = rrState.categoryVisuals[category] || DEFAULT_CATEGORY_VISUALS[category];
  return menuCategoryLabel(category).replace(visual.icon, '').replace('🔥', '').replace('🐑', '').trim();
}

function renderPublicMenuTabs() {
  const tabs = document.getElementById('public-menu-tabs');
  if (!tabs) return;
  safeSetHTML(tabs, Object.keys(DEFAULT_CAT_LABELS).map(category =>
    `<button class="mt ${menuViewMode === 'category' && rrState.currentMenuCat === category ? 'on' : ''}" onclick="swTab('${category}',this)">${esc(menuCategoryLabel(category))}</button>`
  ).join('') + `<button id="full-menu-btn" class="mt mt-full" onclick="showFullMenu()" style="display:${menuViewMode === 'category' ? 'inline-flex' : 'none'}">Повне меню</button>`);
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
    active: item.active !== false,
    sort_order: Number.isFinite(Number(item.sort_order)) ? Number(item.sort_order) : 0,
    updated_at: item.updated_at || ''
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

function isAdminLoggedIn() {
  return !!(rrState.user && rrState.user.role === 'admin');
}

function rrUserInitials() {
  const source = (rrState.user && (rrState.user.username || rrState.user.email)) || '?';
  return source.slice(0, 2).toUpperCase();
}

function rrFavorites() {
  return rrState.user && Array.isArray(rrState.user.favorites) ? rrState.user.favorites : [];
}

async function rrLoadSession() {
  try {
    const data = await rrApi('/api/auth/me');
    rrSaveSession(data.user);
  } catch {
    rrClearSession();
  }
}

async function rrLoadMenu() {
  let nextItems;
  let nextLabels;
  let nextVisuals;
  let fallback = false;
  try {
    const data = await rrApi(isAdminLoggedIn() ? '/api/menu?admin=1' : '/api/menu');
    nextLabels = data.categoryLabels;
    nextVisuals = data.categoryVisuals;
    nextItems = data.items || [];
  } catch (error) {
    fallback = true;
    nextLabels = DEFAULT_CAT_LABELS;
    nextVisuals = DEFAULT_CATEGORY_VISUALS;
    nextItems = rrDefaultMenuItems().map((item, index) => Object.assign({ id: 'local-' + index }, item));
  }
  const nextLabelsSignature = rrCategoryLabelsSignature(nextLabels, nextVisuals);
  const nextMenuSignature = rrMenuSignature(nextItems);
  const labelsChanged = rrState.categoryLabelsSignature !== nextLabelsSignature;
  const menuChanged = rrState.menuSignature !== nextMenuSignature;
  if (!labelsChanged && !menuChanged) return;
  if (labelsChanged) {
    rrApplyCategoryLabels(nextLabels);
    rrApplyCategoryVisuals(nextVisuals);
    rrState.categoryLabelsSignature = nextLabelsSignature;
  }
  if (menuChanged) {
    rrGroupMenu(nextItems);
    rrState.menuSignature = nextMenuSignature;
  }
  if (fallback) {
    toast('Supabase недоступний: показано резервне меню');
  }
  renderPublicMenu(menuViewMode === 'category' ? rrState.currentMenuCat : 'all');
}

async function rrLoadReviews() {
  try {
    const data = await rrApi(isAdminLoggedIn() ? '/api/reviews?admin=1' : '/api/reviews');
    rrState.reviews = data.reviews || [];
  } catch {
    rrState.reviews = [];
  }
  renderPublicReviews();
}

async function rrLoadSettings() {
  let nextSettings;
  try {
    const data = await rrApi(isAdminLoggedIn() ? '/api/settings?admin=1' : '/api/settings');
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
  safeSetHTML(target, order.map(day => {
    const item = hours[day] || RR_DEFAULT_SETTINGS.workingHours[day];
    const text = item.enabled === false ? 'вихідний' : `${item.open}–${item.close}`;
    return `${labels[day]}: ${text}`;
  }).join('<br/>'));
}

function rrTransformAuthModal() {
  const wrap = document.querySelector('#auth-m .mk > div');
  if (!wrap) return;
  safeSetHTML(wrap, `
    <div style="display:flex;align-items:center;border-bottom:1px solid rgba(212,175,55,.12);margin-bottom:24px">
      <button style="font-family:'Cinzel',serif;font-size:.62rem;letter-spacing:.1em;text-transform:uppercase;padding:8px 0;margin-right:22px;border:none;border-bottom:2px solid var(--gold);background:transparent;color:var(--gold);cursor:default">Адмін</button>
      <button onclick="closeAuth()" style="background:none;border:none;color:#6a5040;font-size:1.4rem;cursor:pointer;line-height:1;margin-left:auto">×</button>
    </div>
    <div id="auth-admin-tab">
      <p style="font-size:.98rem;color:var(--creamy);margin-bottom:18px;line-height:1.6">Вхід для адміністраторів. Дає доступ до повної панелі управління.</p>
      <div style="margin-bottom:14px"><label class="fl">Логін</label><input type="text" id="adm-u" class="fi" autocomplete="username" onkeydown="if(event.key==='Enter')doAdminLogin()"/></div>
      <div style="margin-bottom:20px"><label class="fl">Пароль</label><input type="password" id="adm-p" class="fi" autocomplete="current-password" onkeydown="if(event.key==='Enter')doAdminLogin()"/></div>
      <button onclick="doAdminLogin()" class="bg" style="width:100%;justify-content:center"><span>Увійти як адмін</span></button>
      <button type="button" onclick="showPasswordResetRequest()" style="margin-top:12px;width:100%;background:none;border:none;color:var(--gold);cursor:pointer;font-size:.86rem;text-decoration:underline">Забули пароль?</button>
      <p id="adm-err" style="display:none;color:#e07040;font-size:.85rem;text-align:center;margin-top:10px"></p>
      <p style="font-size:.72rem;color:#3a2010;text-align:center;margin-top:12px">Введіть облікові дані адміністратора</p>
    </div>
    <div id="reset-request-tab" style="display:none">
      <p style="font-size:.98rem;color:var(--creamy);margin-bottom:18px;line-height:1.6">Введіть email або логін адміністратора. Якщо акаунт існує, на email прийде посилання для скидання пароля.</p>
      <div style="margin-bottom:16px"><label class="fl">Email або логін</label><input type="text" id="reset-identifier" class="fi" autocomplete="username" onkeydown="if(event.key==='Enter')submitPasswordResetRequest()"/></div>
      <button onclick="submitPasswordResetRequest()" class="bg" style="width:100%;justify-content:center"><span>Надіслати інструкцію</span></button>
      <button type="button" onclick="showAdminLoginForm()" style="margin-top:12px;width:100%;background:none;border:none;color:var(--gold);cursor:pointer;font-size:.86rem;text-decoration:underline">Повернутись до входу</button>
      <p id="reset-request-msg" style="display:none;color:#8a7058;font-size:.85rem;text-align:center;margin-top:10px;line-height:1.5"></p>
    </div>
    <div id="reset-confirm-tab" style="display:none">
      <p style="font-size:.98rem;color:var(--creamy);margin-bottom:18px;line-height:1.6">Встановіть новий пароль адміністратора. Посилання діє обмежений час і може бути використане тільки один раз.</p>
      <input type="hidden" id="reset-token"/>
      <div style="margin-bottom:14px"><label class="fl">Новий пароль</label><input type="password" id="reset-new-password" class="fi" autocomplete="new-password" placeholder="Мінімум 8 символів, літери і цифри"/></div>
      <div style="margin-bottom:18px"><label class="fl">Підтвердження</label><input type="password" id="reset-confirm-password" class="fi" autocomplete="new-password" onkeydown="if(event.key==='Enter')submitPasswordResetConfirm()"/></div>
      <button onclick="submitPasswordResetConfirm()" class="bg" style="width:100%;justify-content:center"><span>Встановити новий пароль</span></button>
      <button type="button" onclick="showAdminLoginForm()" style="margin-top:12px;width:100%;background:none;border:none;color:var(--gold);cursor:pointer;font-size:.86rem;text-decoration:underline">Повернутись до входу</button>
      <p id="reset-confirm-msg" style="display:none;color:#e07040;font-size:.85rem;text-align:center;margin-top:10px;line-height:1.5"></p>
    </div>`);
  const resetToken = new URLSearchParams(location.search).get('reset');
  if (resetToken) showPasswordResetConfirm(resetToken);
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

function showAdminLoginForm() {
  ['auth-admin-tab', 'reset-request-tab', 'reset-confirm-tab'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === 'auth-admin-tab' ? 'block' : 'none';
  });
  setTimeout(() => document.getElementById('adm-u')?.focus(), 0);
}

function showPasswordResetRequest() {
  ['auth-admin-tab', 'reset-request-tab', 'reset-confirm-tab'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === 'reset-request-tab' ? 'block' : 'none';
  });
  setTimeout(() => document.getElementById('reset-identifier')?.focus(), 0);
}

function showPasswordResetConfirm(token) {
  ['auth-admin-tab', 'reset-request-tab', 'reset-confirm-tab'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === 'reset-confirm-tab' ? 'block' : 'none';
  });
  const tokenInput = document.getElementById('reset-token');
  if (tokenInput) tokenInput.value = token || '';
  setTimeout(() => document.getElementById('reset-new-password')?.focus(), 0);
}

function showResetMessage(id, message, color) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.color = color || '#8a7058';
  el.textContent = message;
  el.style.display = 'block';
}

async function submitPasswordResetRequest() {
  const identifier = document.getElementById('reset-identifier')?.value.trim();
  if (!identifier) return showResetMessage('reset-request-msg', 'Введіть email або логін адміністратора', '#e07040');
  showResetMessage('reset-request-msg', 'Готую інструкцію...', '#8a7058');
  try {
    const data = await rrApi('/api/auth/me', {
      method: 'POST',
      body: JSON.stringify({ action: 'request-password-reset', identifier })
    });
    const suffix = data.setupRequired === 'password_reset_tokens'
      ? ' Потрібно застосувати Supabase migration для password reset tokens.'
      : (data.emailConfigured === false ? ' Email-сервіс ще потрібно підключити в налаштуваннях Vercel.' : '');
    showResetMessage('reset-request-msg', (data.message || 'Перевірте пошту.') + suffix, '#50c080');
  } catch (error) {
    showResetMessage('reset-request-msg', error.message || 'Не вдалося підготувати відновлення пароля', '#e07040');
  }
}

async function submitPasswordResetConfirm() {
  const token = document.getElementById('reset-token')?.value || new URLSearchParams(location.search).get('reset') || '';
  const newPassword = document.getElementById('reset-new-password')?.value || '';
  const confirmPassword = document.getElementById('reset-confirm-password')?.value || '';
  if (!newPassword || !confirmPassword) return showResetMessage('reset-confirm-msg', 'Введіть новий пароль і підтвердження', '#e07040');
  if (newPassword !== confirmPassword) return showResetMessage('reset-confirm-msg', 'Паролі не збігаються', '#e07040');
  if (newPassword.length < 8) return showResetMessage('reset-confirm-msg', 'Мінімум 8 символів', '#e07040');
  if (!/\p{L}/u.test(newPassword) || !/\d/.test(newPassword)) return showResetMessage('reset-confirm-msg', 'Пароль має містити літери та цифри', '#e07040');
  showResetMessage('reset-confirm-msg', 'Оновлюю пароль...', '#8a7058');
  try {
    const data = await rrApi('/api/auth/me', {
      method: 'POST',
      body: JSON.stringify({ action: 'reset-password', token, newPassword, confirmPassword })
    });
    rrSaveSession(data.user, data.token);
    updatePublicAuthUI();
    history.replaceState({ view: 'admin' }, '', '/admin/');
    closeAuth();
    switchToAdmin();
    toast('Пароль оновлено. Ви увійшли в адмін-панель.');
  } catch (error) {
    showResetMessage('reset-confirm-msg', error.message || 'Не вдалося оновити пароль', '#e07040');
  }
}

async function doAdminLogin() {
  const username = document.getElementById('adm-u').value.trim();
  const password = document.getElementById('adm-p').value;
  try {
    const data = await rrApi('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
    if (data.user.role !== 'admin') throw new Error('Доступ дозволено тільки адміністратору');
    rrSaveSession(data.user, data.token);
    closeAuth();
    updatePublicAuthUI();
    switchToAdmin();
    toast('Ласкаво просимо в адмін-панель!');
  } catch (error) {
    rrShowFormError('adm-err', error.message || 'Невірний логін або пароль');
  }
}

function openAuth() {
  rrTransformAuthModal();
  document.getElementById('auth-m').classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => document.getElementById('adm-u')?.focus(), 0);
}

function signOut() {
  stopAdminPolling();
  rrStopRealtime();
  void rrApi('/api/auth/logout', { method: 'POST' }).catch(() => {});
  rrClearSession();
  updatePublicAuthUI();
  switchToPublic();
  const dd = document.getElementById('nav-dd');
  if (dd) dd.style.display = 'none';
  toast('Ви вийшли');
}

function adminLogout() {
  signOut();
}

function rrInstallGuestDropdown() {
  // Guest account UI is disabled; admin access stays separate.
}

function updatePublicAuthUI() {
  const mad = document.getElementById('mob-admin-btn');
  const nab = document.getElementById('nav-admin-btn');
  const wr = document.getElementById('wr-wrap');
  const rp = document.getElementById('rl-prompt');
  if (nab) nab.style.display = 'block';
  if (mad) mad.style.display = 'block';
  if (wr) wr.style.display = 'none';
  if (rp) rp.style.display = 'block';
  const banner = document.getElementById('bk-banner');
  const guest = document.getElementById('bk-guest');
  if (banner) banner.style.display = 'none';
  if (guest) guest.style.display = 'none';
}

function renderPublicMenuCard(it, fav) {
  void fav;
  return `
    <div class="mc">
      ${it.badge || it.isHit || it.isNew ? `<div class="fbg">${esc(it.badge || (it.isHit ? 'ХІТ' : 'НОВИНКА'))}</div>` : ''}
      <div class="mc-iw">
        <img class="mc-img" src="${it.image_url || ''}" alt="${esc(it.name)}" loading="lazy" onerror="this.parentElement.style.background='rgba(212,175,55,.04)'"/>
      </div>
      <div class="mc-bd">
        <h3 class="mc-nm">${esc(it.name)}</h3>
        <p class="mc-dc">${esc(it.description || '')}</p>
        ${it.ingredients ? `<p class="mc-ing">${esc(it.ingredients)}</p>` : ''}
        <div class="mc-meta">
          <span class="mc-rating">${Number(it.rating || 4.7) >= 4.75 ? '★★★★★' : '★★★★☆'} ${Number(it.rating || 4.7).toFixed(1)}</span>
          ${(it.isHit || it.isNew) ? `<span class="mc-wt">${it.isHit ? 'Хіт продажів' : 'Новинка'}</span>` : '<span></span>'}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="mc-wt">${esc(it.weight || '')}</span>
          <span class="mc-pr">${Number(it.price || 0).toLocaleString()} грн</span>
        </div>
      </div>
    </div>`;
}

function renderMenuCategoryTitle(category) {
  const label = menuCategoryLabel(category);
  const visual = rrState.categoryVisuals[category] || DEFAULT_CATEGORY_VISUALS[category];
  if (visual?.icon) {
    const cleanLabel = label.replace(visual.icon, '').replace('🔥', '').replace('🐑', '').trim();
    return `<span class="menu-title-icon motion-${esc(visual.motion)}">${esc(visual.icon)}</span> ${esc(cleanLabel)}`;
  }
  return esc(label);
}

function renderPublicMenuSection(category, fav, includeTitle) {
  const items = rrState.menuByCategory[category] || [];
  if (!items.length) return '';
  return `
    <section class="menu-category" data-menu-category="${category}">
      ${includeTitle ? `<h3 class="menu-category-title">${renderMenuCategoryTitle(category)}</h3>` : ''}
      ${items.map(it => renderPublicMenuCard(it, fav)).join('')}
    </section>`;
}

function renderPublicMenu(cat) {
  const g = document.getElementById('mgrid');
  if (!g) return;
  const fullButton = document.getElementById('full-menu-btn');
  menuViewMode = cat && cat !== 'all' ? 'category' : 'all';
  if (menuViewMode === 'category') rrState.currentMenuCat = cat;
  if (fullButton) fullButton.style.display = menuViewMode === 'category' ? 'inline-flex' : 'none';
  const fav = rrFavorites();

  if (menuViewMode === 'all') {
    const html = Object.keys(CAT_LABELS)
      .map(category => renderPublicMenuSection(category, fav, true))
      .filter(Boolean)
      .join('');
    safeSetHTML(g, html || '<p style="grid-column:1/-1;text-align:center;color:#6a5040;font-style:italic">Меню поки порожнє або Supabase ще не налаштовано.</p>');
    return;
  }

  const html = renderPublicMenuSection(rrState.currentMenuCat, fav, false);
  if (!html) {
    safeSetHTML(g, '<p style="grid-column:1/-1;text-align:center;color:#6a5040;font-style:italic">Меню поки порожнє або Supabase ще не налаштовано.</p>');
    return;
  }
  safeSetHTML(g, html);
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
  const reviewGrid = document.getElementById('rev-grid');
  if (!reviewGrid) return;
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
  safeSetHTML(reviewGrid, all.map(r => `
    <div class="rc rv">
      <div style="color:var(--gold);letter-spacing:.1em;font-size:1rem">${'★'.repeat(r.s || 5)}${'☆'.repeat(5 - (r.s || 5))}</div>
      <p style="font-size:.97rem;line-height:1.75;color:var(--creamy);font-style:italic;margin:12px 0">"${esc(r.t)}"</p>
      <div style="display:flex;align-items:center;gap:10px">
        <div style="width:34px;height:34px;border-radius:50%;background:var(--burg);border:1.5px solid rgba(212,175,55,.3);display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',serif;font-size:.8rem;color:var(--gold);flex-shrink:0">${r.i || '?'}</div>
        <div><p style="font-family:'Playfair Display',serif;font-size:.86rem;color:var(--cream)">${esc(r.a || 'Гість')}</p><p style="font-size:.74rem;color:#5a4030">${esc(r.ag || '')}</p></div>
      </div>
      ${renderReviewThread(r)}
    </div>`).join(''));
  initReveal();
}

function safeDomId(value) {
  return String(value || '').replace(/[^a-zA-Z0-9_-]/g, '_');
}

function renderReviewThread(review) {
  const replies = review.replies || [];
  if (!review.id || !replies.length) return '';
  const domId = safeDomId(review.id);
  const lastAdminReply = [...replies].reverse().find(reply => reply.author_type === 'admin');
  const timeline = replies.map(reply => `
    <div style="border-left:2px solid ${reply.author_type === 'admin' ? 'var(--gold)' : 'rgba(212,175,55,.28)'};padding:10px 0 10px 14px;margin-top:10px">
      <p style="font-family:'Cinzel',serif;font-size:.58rem;letter-spacing:.14em;text-transform:uppercase;color:${reply.author_type === 'admin' ? 'var(--gold)' : '#8a7058'}">${reply.author_type === 'admin' ? 'Відповідь ресторану' : esc(reply.author_name || 'Гість')}</p>
      <p style="font-size:.9rem;line-height:1.65;color:var(--creamy);margin-top:5px">${esc(reply.text || '')}</p>
    </div>`).join('');
  const replyForm = lastAdminReply ? `
    <button type="button" class="bo" onclick="openReviewReplyForm('${domId}')" style="margin-top:12px;padding:9px 14px;font-size:.56rem"><span>Відповісти</span></button>
    <form id="reply-form-${domId}" onsubmit="submitReviewReply(event, '${review.id}', '${lastAdminReply.id}')" style="display:none;margin-top:12px">
      <label class="fl" for="reply-text-${domId}">Ваша відповідь</label>
      <textarea id="reply-text-${domId}" class="fi" rows="3" placeholder="Напишіть повідомлення ресторану"></textarea>
      <button type="submit" class="bg" style="margin-top:10px;padding:10px 16px"><span>Відправити</span></button>
      <p id="reply-sent-${domId}" style="display:none;margin-top:9px;color:var(--gold);font-size:.86rem">Надіслано на модерацію</p>
    </form>` : '';
  return `
    <div style="margin-top:14px">
      <button type="button" class="bo" onclick="toggleReviewReplies('${domId}')" style="padding:6px 10px;font-family:'Cormorant Garamond',serif;font-size:.78rem;font-weight:400;letter-spacing:.03em;text-transform:none;line-height:1.1"><span>Переглянути відповідь ресторану</span></button>
      <div id="review-thread-${domId}" style="display:none;margin-top:12px;border-top:1px solid rgba(212,175,55,.16);padding-top:4px">
        ${timeline}
        ${replyForm}
      </div>
    </div>`;
}

function toggleReviewReplies(id) {
  const box = document.getElementById(`review-thread-${safeDomId(id)}`);
  if (!box) return;
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

function openReviewReplyForm(domId) {
  const form = document.getElementById(`reply-form-${domId}`);
  if (form) form.style.display = 'block';
}

async function submitReviewReply(event, reviewId, parentReplyId) {
  event.preventDefault();
  const domId = safeDomId(reviewId);
  const field = document.getElementById(`reply-text-${domId}`);
  const text = field ? field.value.trim() : '';
  if (!text) { toast('Напишіть текст відповіді'); return; }
  try {
    await rrApi('/api/reviews', { method: 'POST', body: JSON.stringify({ review_id: reviewId, parent_reply_id: parentReplyId, text }) });
    field.value = '';
    const sent = document.getElementById(`reply-sent-${domId}`);
    if (sent) sent.style.display = 'block';
    toast('Надіслано на модерацію');
  } catch (error) {
    toast(error.message);
  }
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

function saveGuestBookingAccess(token, booking) {
  void token;
  void booking;
}

function updateGuestButton() {
  // Guest booking widget is disabled on the admin page.
}

function markGuestBookingDeleted() {
  rrState.guestBooking = null;
  rrState.guestToken = '';
}

async function loadGuestBooking() {
  rrState.guestBooking = null;
  rrState.guestToken = '';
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

function canGuestEdit(booking) {
  if (!booking || !booking.date || !booking.time) return false;
  if (booking.changes_requested_at || booking.pending_changes || booking.status === 'changes_pending') return false;
  const lockHours = Number(rrSettings().bookingRules?.editLockHours) || 2;
  return new Date(`${booking.date}T${String(booking.time).slice(0, 5)}:00`).getTime() - Date.now() > lockHours * 60 * 60 * 1000;
}

function guestEditUnavailableReason(booking) {
  if (!rrState.guestToken) return 'Редагування доступне тільки для активної заявки з гостьовим доступом';
  if (!booking || !booking.date || !booking.time) return 'Не вдалося визначити час бронювання';
  if (booking.status === 'deleted') return 'Цю заявку видалено адміністратором';
  if (booking.changes_requested_at || booking.pending_changes || booking.status === 'changes_pending') return 'Змінити бронювання можна лише один раз';
  if (!canGuestEdit(booking)) return `Редагування закрито менш ніж за ${rrSettings().bookingRules?.editLockHours || 2} год до бронювання`;
  return '';
}

function openGuestEdit() {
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
  const legacyOnly = !rrState.guestToken;
  const changes = b.pending_changes || null;
  const showEditAction = !legacyOnly && b.status !== 'deleted';
  safeSetHTML(body, `
    <div class="guest-row"><span>Номер заявки</span><span>${esc(b.booking_code || b.id || '—')}</span></div>
    <button type="button" class="bo" onclick="copyBookingCode('${esc(b.booking_code || '')}')" style="width:100%;margin:12px 0">Скопіювати номер заявки</button>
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
    <div class="guest-actions">${showEditAction ? '<button type="button" class="bg" onclick="openGuestEdit()"><span>Змінити</span></button>' : ''}<button type="button" class="bo" onclick="openGuestReview()"><span>Залишити відгук</span></button></div>
    ${guestBookingHelp()}
  `);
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
  try {
    const data = await rrApi('/api/bookings?guest=1', {
      method: 'PATCH',
      headers: { 'x-guest-token': rrState.guestToken },
      body: JSON.stringify(bookingPayloadFromForm('g'))
    });
    saveGuestBookingAccess(rrState.guestToken, data.booking);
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
    const data = await rrApi('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingPayloadFromForm('b'))
    });
    document.getElementById('bk-ok').style.display = 'block';
    const code = data.booking && data.booking.booking_code;
    safeSetHTML(document.getElementById('bk-ok'), code
      ? `<p style="font-family:'Playfair Display',serif;color:var(--gold);font-size:1.05rem">✓ Бронювання прийнято!</p><p style="font-size:.85rem;color:var(--creamy);margin-top:4px">Заявка доступна в адмін-панелі бронювань.</p><p style="font-size:.85rem;color:var(--creamy);margin-top:4px">Номер заявки: <strong>${esc(code)}</strong></p><button type="button" class="bo" onclick="copyBookingCode('${esc(code)}')" style="margin-top:10px">Скопіювати номер заявки</button>`
      : `<p style="font-family:'Playfair Display',serif;color:var(--gold);font-size:1.05rem">✓ Бронювання прийнято!</p><p style="font-size:.85rem;color:var(--creamy);margin-top:4px">Заявка доступна в адмін-панелі бронювань.</p>`);
    e.target.reset();
    buildBookingTimeSlots();
    toast('Бронювання прийнято!');
    setTimeout(() => document.getElementById('bk-ok').style.display = 'none', 300000);
  } catch (error) {
    toast(error.message);
  }
}

function switchToAdmin() {
  if (!isAdminLoggedIn()) { openAuth(); return; }
  const publicView = document.getElementById('public-view');
  const adminView = document.getElementById('admin-view');
  if (publicView) publicView.style.display = 'none';
  if (adminView) adminView.style.display = 'block';
  document.body.style.overflow = 'auto';
  history.pushState({ view: 'admin' }, '', '#admin');
  rrInitRealtime();
  initAdminPanel().finally(startAdminPolling);
}

function switchToPublic() {
  stopAdminPolling();
  const adminView = document.getElementById('admin-view');
  if (adminView) adminView.style.display = 'none';
  if (document.body.dataset.page === 'admin') {
    window.location.href = './';
    return;
  }
  const publicView = document.getElementById('public-view');
  if (publicView) publicView.style.display = 'block';
  if (location.hash === '#admin') history.pushState({ view: 'public' }, '', '#');
}

async function initAdminPanel() {
  document.getElementById('sb-user').textContent = '👤 ' + (rrState.user ? rrState.user.username : 'admin');
  document.getElementById('today-lbl').textContent = new Date().toLocaleDateString('uk-UA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  await Promise.all([rrLoadAdminBookings(), rrLoadReviews(), rrLoadMenu(), rrLoadSettings()]);
  renderOperationalSettings();
  renderDashboard();
  updateNewBadge();
}

async function rrLoadAdminBookings() {
  const data = await rrApi('/api/bookings');
  rrState.bookings = data.bookings || [];
}

async function refreshAdminBookingsUi() {
  await rrLoadAdminBookings();
  renderDashboard();
  renderAdmBookings();
  updateNewBadge();
}

const SETTINGS_DAY_LABELS = {
  monday: 'Понеділок',
  tuesday: 'Вівторок',
  wednesday: 'Середа',
  thursday: 'Четвер',
  friday: 'Пʼятниця',
  saturday: 'Субота',
  sunday: 'Неділя'
};
const SETTINGS_DAY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
let settingsSaveTimer = null;

function renderSettingsHours() {
  const wrap = document.getElementById('settings-hours');
  if (!wrap) return;
  const hours = rrSettings().workingHours || {};
  safeSetHTML(wrap, SETTINGS_DAY_ORDER.map(day => {
    const item = hours[day] || RR_DEFAULT_SETTINGS.workingHours[day];
    return `<div class="settings-hours-row">
      <label style="font-size:.84rem;color:var(--creamy)">${SETTINGS_DAY_LABELS[day]}</label>
      <label style="display:flex;align-items:center;gap:6px;font-size:.76rem;color:#8a7058;justify-self:end">
        <input type="checkbox" id="settings-day-${day}-enabled" ${item.enabled !== false ? 'checked' : ''} onchange="syncOperationalSettingsPreview();scheduleOperationalSettingsSave()"/> працює
      </label>
      <div class="settings-hours-times">
        <input aria-label="Відкриття: ${SETTINGS_DAY_LABELS[day]}" type="time" id="settings-day-${day}-open" class="fi" value="${esc(item.open || '12:00')}" oninput="syncOperationalSettingsPreview()" onchange="scheduleOperationalSettingsSave()" style="padding:7px 9px"/>
        <span class="settings-hours-separator">—</span>
        <input aria-label="Закриття: ${SETTINGS_DAY_LABELS[day]}" type="time" id="settings-day-${day}-close" class="fi" value="${esc(item.close || '23:00')}" oninput="syncOperationalSettingsPreview()" onchange="scheduleOperationalSettingsSave()" style="padding:7px 9px"/>
      </div>
    </div>`;
  }).join(''));
}

function renderOperationalSettings() {
  const settings = rrSettings();
  const restaurant = settings.restaurant || RR_DEFAULT_SETTINGS.restaurant;
  const rules = settings.bookingRules || RR_DEFAULT_SETTINGS.bookingRules;
  const loginField = document.getElementById('s-login');
  if (loginField && rrState.user) loginField.value = rrState.user.username || 'admin';
  const fields = {
    's-phone': restaurant.phone,
    's-ig': restaurant.instagram,
    's-addr': restaurant.address,
    'settings-max-guests': rules.maxGuests,
    'settings-slot-minutes': rules.slotMinutes,
    'settings-guest-hint': rules.guestEditHint
  };
  Object.entries(fields).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) el.value = value;
  });
  renderSettingsHours();
}

function collectOperationalSettings() {
  const current = rrSettings();
  const numberValue = (id, fallback) => {
    const value = document.getElementById(id)?.value;
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  };
  const workingHours = {};
  SETTINGS_DAY_ORDER.forEach(day => {
    workingHours[day] = {
      enabled: Boolean(document.getElementById(`settings-day-${day}-enabled`)?.checked),
      open: document.getElementById(`settings-day-${day}-open`)?.value || RR_DEFAULT_SETTINGS.workingHours[day].open,
      close: document.getElementById(`settings-day-${day}-close`)?.value || RR_DEFAULT_SETTINGS.workingHours[day].close
    };
  });
  return {
    restaurant: {
      name: current.restaurant?.name || RR_DEFAULT_SETTINGS.restaurant.name,
      phone: document.getElementById('s-phone')?.value.trim() || current.restaurant?.phone || RR_DEFAULT_SETTINGS.restaurant.phone,
      instagram: document.getElementById('s-ig')?.value.trim() || current.restaurant?.instagram || RR_DEFAULT_SETTINGS.restaurant.instagram,
      address: document.getElementById('s-addr')?.value.trim() || current.restaurant?.address || RR_DEFAULT_SETTINGS.restaurant.address
    },
    bookingRules: {
      maxGuests: numberValue('settings-max-guests', current.bookingRules?.maxGuests || 30),
      editLockHours: current.bookingRules?.editLockHours || RR_DEFAULT_SETTINGS.bookingRules.editLockHours,
      slotMinutes: numberValue('settings-slot-minutes', current.bookingRules?.slotMinutes || 30),
      changeRequestLimit: current.bookingRules?.changeRequestLimit || RR_DEFAULT_SETTINGS.bookingRules.changeRequestLimit,
      guestEditHint: document.getElementById('settings-guest-hint')?.value.trim() || current.bookingRules?.guestEditHint || RR_DEFAULT_SETTINGS.bookingRules.guestEditHint
    },
    workingHours
  };
}

function syncOperationalSettingsPreview() {
  rrState.settings = collectOperationalSettings();
  renderDashboard();
  buildBookingTimeSlots();
}

function scheduleOperationalSettingsSave() {
  syncOperationalSettingsPreview();
  clearTimeout(settingsSaveTimer);
  settingsSaveTimer = setTimeout(() => saveOperationalSettings({ silent: true, rerender: false }), 550);
}

async function saveOperationalSettings(options = {}) {
  const silent = Boolean(options.silent);
  const rerender = options.rerender !== false;
  try {
    rrState.settings = collectOperationalSettings();
    renderDashboard();
    buildBookingTimeSlots();
    const data = await rrApi('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(rrState.settings)
    });
    rrState.settings = data.settings || rrDefaultSettings();
    if (rerender) renderOperationalSettings();
    renderDashboard();
    buildBookingTimeSlots();
    if (!silent) toast('Налаштування збережено');
  } catch (error) {
    toast(error.message);
  }
}

function rrBookingName(b) { return b.guest_name || b.name || '—'; }
function rrBookingPhone(b) { return b.guest_phone || b.phone || '—'; }
function rrBookingNormalizedPhone(b) { return b.normalized_phone || rrBookingPhone(b); }
function rrBookingGuests(b) { return b.guests_count || b.guests || '—'; }
function rrBookingStatus(b) { return b.status || 'pending'; }
function rrBookingAdminNotes(b) { return b.admin_notes || ''; }
function rrBookingHasGuestServiceNotes(b) { return Boolean(b.has_guest_service_notes || Number(b.guest_service_notes_count || 0) > 0); }
function isPendingBooking(b) { return ['pending', 'new'].includes(rrBookingStatus(b)); }
function hasPendingChanges(b) { return rrBookingStatus(b) === 'changes_pending' && !!b.pending_changes; }

function bookingDateTimeValue(b) {
  const date = String(b?.date || '').slice(0, 10);
  if (!date) return Number.NEGATIVE_INFINITY;
  const time = String(b?.time || '00:00').slice(0, 5) || '00:00';
  const at = new Date(`${date}T${time}:00`);
  const value = at.getTime();
  return Number.isNaN(value) ? Number.NEGATIVE_INFINITY : value;
}

function isBookingExpired(b, now = new Date()) {
  const value = bookingDateTimeValue(b);
  return Number.isFinite(value) && value < now.getTime();
}

function isBookingBeforeToday(b) {
  return isBookingExpired(b);
}

function sortAdminBookings(bookings) {
  return [...(bookings || [])].sort((a, b) => {
    const dateOrder = bookingDateTimeValue(b) - bookingDateTimeValue(a);
    return dateOrder || String(b.created_at || '').localeCompare(String(a.created_at || ''));
  });
}

function renderBookingDateGroupRow(date) {
  return `<tr class="booking-date-group">
    <td colspan="10" style="background:rgba(212,175,55,.07);border-top:1px solid rgba(212,175,55,.18);border-bottom:1px solid rgba(212,175,55,.12);color:var(--gold);font-family:'Cinzel',serif;font-size:.58rem;letter-spacing:.12em;text-transform:uppercase;padding:9px 12px">${fmtD(date)}</td>
  </tr>`;
}

function compactBookingDate(dateValue) {
  const date = String(dateValue || '').slice(0, 10);
  if (!date) return '—';
  const at = new Date(`${date}T00:00:00`);
  if (Number.isNaN(at.getTime())) return date;
  return at.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' });
}

function bookingStatusLabel(b) {
  return isBookingExpired(b) ? 'Протерміновано' : stLbl(b.status);
}

function bookingStatusClass(b) {
  return isBookingExpired(b) ? 'sn-expired' : `sn-${rrBookingStatus(b)}`;
}

function renderMobileBookingSummary(b) {
  return `
    <div class="bk-mobile-row">
      <span class="bk-mobile-date">${compactBookingDate(b.date)}</span>
      <span class="bk-mobile-time">${esc(b.time || '—')}</span>
      <span class="bk-mobile-name">${esc(rrBookingName(b))}</span>
      <span class="bk-mobile-guests">${esc(rrBookingGuests(b))} гості</span>
      <span class="sn ${bookingStatusClass(b)}">${bookingStatusLabel(b)}</span>
    </div>`;
}

function bookingMatchesSearch(b, query) {
  const term = String(query || '').trim().toLowerCase();
  if (!term) return true;
  const digits = term.replace(/\D/g, '');
  const name = rrBookingName(b).toLowerCase();
  const phone = rrBookingPhone(b).toLowerCase();
  const phoneDigits = phone.replace(/\D/g, '');
  const bookingCode = String(b && b.booking_code || '').toLowerCase();
  const bookingCodeDigits = bookingCode.replace(/\D/g, '');
  const bookingCodeLast4 = bookingCodeDigits.slice(-4);
  return name.includes(term)
    || phone.includes(term)
    || bookingCode.includes(term)
    || (!!digits && phoneDigits.includes(digits))
    || (!!digits && bookingCodeLast4 === digits);
}
function bookingComparableFields() {
  return [
    ['date', 'Дата', v => v ? fmtD(v) : '—'],
    ['time', 'Час', v => v || '—'],
    ['guests_count', 'Людей', v => v || '—'],
    ['occasion', 'Привід', v => occasionLabel(v || 'dinner')],
    ['comment', 'Коментар', v => v || '—']
  ];
}
function renderPendingChanges(b) {
  if (!hasPendingChanges(b)) return '';
  const rows = pendingChangeRows(b).map(({ label, oldText, newText }) => {
    return `<div class="dm-row" style="align-items:flex-start">
      <span style="font-size:.78rem;color:#6a5040;white-space:nowrap;margin-right:12px">${label}</span>
      <span style="font-size:.82rem;color:var(--creamy);text-align:right">
        <span style="color:#8a7058;text-decoration:line-through">${esc(oldText)}</span>
        <span style="display:block;color:var(--gold);margin-top:3px">${esc(newText)}</span>
      </span>
    </div>`;
  }).join('');
  return `<div style="margin-top:16px;padding:14px;border:1px solid rgba(212,175,55,.22);background:rgba(212,175,55,.06)">
    <p style="font-family:'Cinzel',serif;font-size:.62rem;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);margin-bottom:10px">Гість вніс зміни</p>
    ${b.changes_requested_at ? `<p style="font-size:.76rem;color:#8a7058;margin-bottom:10px">Запит: ${new Date(b.changes_requested_at).toLocaleString('uk-UA')}</p>` : ''}
    ${rows || '<p style="font-size:.82rem;color:#8a7058">Дані змінено, але різниця не визначена.</p>'}
  </div>`;
}

function pendingChangeRows(b) {
  if (!hasPendingChanges(b)) return [];
  const changes = b.pending_changes || {};
  return bookingComparableFields().map(([key, label, format]) => {
    const oldValue = key === 'guests_count' ? rrBookingGuests(b) : b[key];
    const newValue = changes[key] ?? oldValue;
    if (String(oldValue ?? '') === String(newValue ?? '')) return null;
    return { label, oldText: format(oldValue), newText: format(newValue) };
  }).filter(Boolean);
}

function renderPendingChangesButton(b) {
  if (!hasPendingChanges(b)) return '';
  const rows = pendingChangeRows(b);
  const body = rows.length ? rows.map(row => `
    <div class="change-tip-row">
      <b>${esc(row.label)}</b>
      <span><span class="change-old">${esc(row.oldText)}</span><br><span class="change-new">${esc(row.newText)}</span></span>
    </div>`).join('') : '<div style="font-size:.82rem;color:#8a7058">Дані змінено, але різниця не визначена.</div>';
  return `<span class="change-tip" onclick="event.stopPropagation()">
    <button type="button" class="bo" style="font-size:.54rem;padding:3px 8px">Оновлені зміни</button>
    <span class="change-tip-pop">${body}</span>
  </span>`;
}
function bookingPhoneCell(b) {
  const phone = rrBookingPhone(b);
  return `<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
    <a href="tel:${esc(phone)}" onclick="event.stopPropagation()" style="color:var(--gold);font-size:.82rem">${esc(phone)}</a>
    <button onclick='event.stopPropagation();copyBookingPhone(${JSON.stringify(phone)})' style="background:rgba(212,175,55,.08);border:1px solid rgba(212,175,55,.18);color:var(--gold);padding:3px 7px;cursor:pointer;font-family:'Cinzel',serif;font-size:.5rem;letter-spacing:.06em">Скопіювати номер</button>
  </div>`;
}
function bookingServiceNoteButtonLabel(b) {
  return rrBookingHasGuestServiceNotes(b) ? 'Службова нотатка ⚠' : 'Службова нотатка';
}

function serviceNoteUnavailableMessage(error) {
  const message = String(error && error.message || '').trim();
  return /Схема службових нотаток гостей ще не активована/i.test(message) ? message : '';
}

function bookingServiceNoteButton(b) {
  return `<button onclick="event.stopPropagation();openGuestServiceNotes('${b.id}')" class="bo booking-service-note-btn" style="font-size:.54rem;padding:3px 8px;border-color:rgba(128,82,42,.34);background:rgba(128,82,42,.12);color:#d4af7a">${bookingServiceNoteButtonLabel(b)}</button>`;
}

function bookingDirectNoteButton(b) {
  return `<button onclick="event.stopPropagation();openBookingNotes('${b.id}')" class="bo booking-notes-btn" style="font-size:.54rem;padding:3px 8px">Нотатки</button>`;
}

function bookingAdminTools(b) {
  if (isBookingExpired(b)) {
    return bookingServiceNoteButton(b);
  }
  return `${bookingDirectNoteButton(b)}
    ${bookingServiceNoteButton(b)}
    <button onclick="event.stopPropagation();openBookingReschedule('${b.id}')" class="bo booking-reschedule-btn" style="font-size:.54rem;padding:3px 8px;margin-right:3px">Перенести</button>`;
}
function bookingActionCell(b) {
  const tools = `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">${bookingAdminTools(b)}</div>`;
  if (hasPendingChanges(b)) return `<div>${renderPendingChangesButton(b)}
    <button onclick="event.stopPropagation();approveBookingChanges('${b.id}')" class="bo" style="font-size:.54rem;padding:3px 8px;margin-left:4px">Підтвердити зміни</button>${tools}</div>`;
  if (!isPendingBooking(b)) return `<div><span style="color:#6a5040;font-size:.76rem">Зберігається 7 днів</span>${tools}</div>`;
  return `<div><button onclick="event.stopPropagation();setStatus('${b.id}','confirmed')" class="bo" style="font-size:.54rem;padding:3px 8px;margin-right:3px">Схвалити</button>
    <button onclick="event.stopPropagation();delBooking('${b.id}')" style="background:rgba(80,40,40,.15);border:1px solid rgba(80,40,40,.25);color:#9a5050;padding:3px 8px;cursor:pointer;font-family:'Cinzel',serif;font-size:.54rem">Видалити</button>${tools}</div>`;
}

function isSameGuestBooking(booking, id) {
  if (!rrState.guestBooking) return false;
  return String(rrState.guestBooking.id || '') === String(id || booking?.id || '')
    || (!!booking?.booking_code && booking.booking_code === rrState.guestBooking.booking_code);
}

function syncGuestBookingFromAdminUpdate(booking) {
  if (!booking || !isSameGuestBooking(booking)) return;
  saveGuestBookingAccess(rrState.guestToken, booking);
}

function markGuestBookingDeletedByAdmin(id) {
  if (!isSameGuestBooking(null, id)) return;
  markGuestBookingDeleted();
}

const MOBILE_ADMIN_SECTIONS = new Set(['dashboard', 'bookings', 'reviews']);

function isMobileAdminViewport() {
  return window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
}

function normalizeAdminSectionForViewport(name) {
  return isMobileAdminViewport() && !MOBILE_ADMIN_SECTIONS.has(name) ? 'dashboard' : name;
}

function adminSectionButtons(name) {
  return Array.from(document.querySelectorAll('.slink,.adm-mobile-link')).filter(button =>
    String(button.getAttribute('onclick') || '').includes(`'${name}'`)
  );
}

function adminSectionButton(name) {
  return adminSectionButtons(name).find(button => button.classList.contains('slink')) || adminSectionButtons(name)[0];
}

function showAdmSec(name, btn) {
  const section = normalizeAdminSectionForViewport(name);
  document.querySelectorAll('.asec').forEach(s => s.classList.remove('on'));
  document.querySelectorAll('.slink,.adm-mobile-link').forEach(b => b.classList.remove('on'));
  const target = document.getElementById('sec-' + section);
  if (target) target.classList.add('on');
  adminSectionButtons(section).forEach(button => button.classList.add('on'));
  if (btn && String(btn.getAttribute('onclick') || '').includes(`'${section}'`)) btn.classList.add('on');
  if (section === 'bookings') renderAdmBookings();
  if (section === 'reviews') renderAdmReviews();
  if (section === 'menu') { renderAdmCategoryLabels(); renderAdmMenuTabs(); renderAdmMenuItems(); }
  if (section === 'settings') renderOperationalSettings();
  if (section === 'dashboard') renderDashboard();
  if (isAdminLoggedIn()) {
    refreshActiveAdminSection();
    startAdminPolling();
  }
}

function openAdminSection(name) {
  const section = normalizeAdminSectionForViewport(name);
  showAdmSec(section, adminSectionButton(section));
}

function updateNewBadge() {
  const n = rrState.bookings.filter(isPendingBooking).length;
  ['nb-bk', 'nb-bk-mobile'].forEach(id => {
    const nb = document.getElementById(id);
    if (!nb) return;
    if (n > 0) { nb.textContent = n; nb.style.display = 'inline'; } else nb.style.display = 'none';
  });
}

window.addEventListener('resize', () => {
  if (!isAdminPanelVisible() || !isMobileAdminViewport()) return;
  const section = activeAdminSectionName();
  if (!MOBILE_ADMIN_SECTIONS.has(section)) openAdminSection('dashboard');
});

function minutesToTime(minutes) {
  return rrMinutesToTime(minutes);
}

function restaurantHoursForDate(date = new Date()) {
  const dayHours = rrSettings().workingHours[rrDayKey(date)];
  if (!dayHours || dayHours.enabled === false) return null;
  const open = rrTimeToMinutes(dayHours.open);
  return {
    open,
    close: rrTimeToMinutes(dayHours.close, true, open)
  };
}

function dashboardBookingDateTime(booking) {
  const at = new Date(`${booking.date}T${String(booking.time || '').slice(0, 5)}:00`);
  return Number.isNaN(at.getTime()) ? null : at;
}

function renderRestaurantHoursPanel(now = new Date()) {
  const hours = restaurantHoursForDate(now);
  if (!hours) {
    document.getElementById('ds-hours-status').textContent = 'Зачинено';
    document.getElementById('ds-hours-today').textContent = 'Сьогодні: вихідний';
    document.getElementById('ds-next-slot').textContent = 'Бронювання на сьогодні вимкнені';
    return;
  }
  const minutes = now.getHours() * 60 + now.getMinutes();
  const status = minutes < hours.open
    ? `Відкриється о ${minutesToTime(hours.open)}`
    : minutes >= hours.close
      ? 'Зачинено'
      : 'Відчинено';
  const step = Number(rrSettings().bookingRules?.slotMinutes) || 30;
  const nextSlot = Math.max(hours.open, Math.ceil(minutes / step) * step);
  document.getElementById('ds-hours-status').textContent = status;
  document.getElementById('ds-hours-today').textContent = `Сьогодні: ${minutesToTime(hours.open)}–${minutesToTime(hours.close)}`;
  document.getElementById('ds-next-slot').textContent = nextSlot < hours.close
    ? `Найближчий слот: ${minutesToTime(nextSlot)}`
    : 'Доступні слоти на сьогодні завершились';
}

function dashboardTask(text, target) {
  return `<button type="button" onclick="openAdminSection('${target}')" style="width:100%;text-align:left;background:rgba(212,175,55,.06);border:1px solid rgba(212,175,55,.12);color:var(--creamy);padding:10px 12px;cursor:pointer;font-family:'Cormorant Garamond',serif;font-size:.88rem">${text}</button>`;
}

function renderDashboardTasks({ pendingBookings, changeRequests, pendingReviews, menuWithoutImages }) {
  const tasks = [];
  if (pendingBookings) tasks.push(dashboardTask(`${pendingBookings} нових бронювань потребують дзвінка`, 'bookings'));
  if (changeRequests) tasks.push(dashboardTask(`${changeRequests} запитів на перенесення від гостей`, 'bookings'));
  if (pendingReviews) tasks.push(dashboardTask(`${pendingReviews} відгуків очікують модерації`, 'reviews'));
  if (menuWithoutImages && !isMobileAdminViewport()) tasks.push(dashboardTask(`${menuWithoutImages} позицій меню без фото`, 'menu'));
  safeSetHTML(document.getElementById('ds-tasks'), tasks.length
    ? tasks.join('')
    : '<p style="font-size:.88rem;color:#6a5040;line-height:1.5">Немає термінових задач.</p>');
}

function renderNextBooking(bookings) {
  const upcoming = bookings
    .map(booking => ({ booking, at: dashboardBookingDateTime(booking) }))
    .filter(item => item.at && item.at.getTime() >= Date.now())
    .sort((a, b) => a.at - b.at);
  const target = document.getElementById('ds-next-booking');
  if (!upcoming.length) {
    safeSetHTML(target, '<p style="font-size:.88rem;color:#6a5040;line-height:1.5">Майбутніх бронювань немає.</p>');
    return;
  }
  const rows = upcoming.slice(0, 2).map(({ booking: b }) => `
    <div style="border-bottom:1px solid rgba(212,175,55,.08);padding:0 0 10px;margin-bottom:10px">
      <p style="font-family:'Playfair Display',serif;font-size:1.08rem;color:var(--cream)">${fmtD(b.date)} · ${esc(b.time || '—')}</p>
      <p style="font-size:.88rem;color:var(--creamy);margin-top:4px">${esc(rrBookingName(b))} · ${esc(rrBookingGuests(b))} гостей</p>
      <p style="font-size:.8rem;color:#8a7058;margin-top:3px">${esc(rrBookingPhone(b))}</p>
      <button onclick="openBkDetail('${esc(b.id)}')" class="bo" style="width:100%;margin-top:8px;font-size:.56rem">Відкрити бронювання</button>
    </div>`).join('');
  safeSetHTML(target, `
    <div style="display:flex;flex-direction:column">
      ${rows}
      ${upcoming.length > 2 ? `<button onclick="openAdminSection('bookings')" class="bo" style="width:100%;font-size:.56rem">Переглянути всі</button>` : ''}
    </div>`);
}

function renderDashboard() {
  const bk = rrState.bookings || [];
  const menuItems = rrState.menuItems || [];
  const reviews = rrState.reviews || [];
  const today = new Date().toISOString().split('T')[0];
  const pendingBookings = bk.filter(isPendingBooking).length;
  const changeRequests = bk.filter(hasPendingChanges).length;
  const pendingReviews = reviews.filter(r => (r.status || 'pending') === 'pending').length
    + reviews.reduce((sum, r) => sum + ((r.replies || []).filter(reply => (reply.status || 'pending') === 'pending').length), 0);
  const menuWithoutImages = menuItems.filter(item => !(item.image_url || item.image)).length;
  const categoriesCount = new Set(menuItems.map(item => item.category).filter(Boolean)).size;
  const ratedReviews = reviews.filter(review => Number.isFinite(Number(review.rating)));
  const averageRating = ratedReviews.length
    ? (ratedReviews.reduce((sum, review) => sum + Number(review.rating), 0) / ratedReviews.length).toFixed(1)
    : '—';

  document.getElementById('ds-new').textContent = pendingBookings;
  document.getElementById('ds-tod').textContent = bk.filter(b => b.date === today).length;
  document.getElementById('ds-change').textContent = changeRequests;
  document.getElementById('ds-con').textContent = bk.filter(b => b.status === 'confirmed').length;
  document.getElementById('ds-menu-total').textContent = menuItems.length;
  document.getElementById('ds-menu-cats').textContent = categoriesCount;
  document.getElementById('ds-menu-no-img').textContent = menuWithoutImages;
  document.getElementById('ds-reviews-total').textContent = reviews.length;
  document.getElementById('ds-reviews-pending').textContent = pendingReviews;
  document.getElementById('ds-reviews-rating').textContent = averageRating;

  renderRestaurantHoursPanel();
  renderDashboardTasks({ pendingBookings, changeRequests, pendingReviews, menuWithoutImages });
  renderNextBooking(bk);
  updateNewBadge();
}

function renderAdmBookings() {
  const filter = document.getElementById('bk-filter').value;
  const query = document.getElementById('bk-search') ? document.getElementById('bk-search').value : '';
  let bk = rrState.bookings || [];
  if (filter) bk = bk.filter(b => b.status === filter);
  if (query) bk = bk.filter(b => bookingMatchesSearch(b, query));
  bk = sortAdminBookings(bk);
  const tb = document.getElementById('bk-body'), em = document.getElementById('bk-empty');
  if (!bk.length) { safeSetHTML(tb, ''); em.style.display = 'block'; return; }
  em.style.display = 'none';
  let lastDate = '';
  safeSetHTML(tb, bk.map((b, i) => {
    const currentDate = String(b.date || '');
    const groupRow = currentDate !== lastDate ? renderBookingDateGroupRow(currentDate) : '';
    const rowClass = isBookingExpired(b) ? 'booking-row-expired' : 'booking-row-active';
    lastDate = currentDate;
    return `${groupRow}
    <tr class="${rowClass}" onclick="openBkDetail('${b.id}')">
      <td class="bk-mobile-summary">${renderMobileBookingSummary(b)}</td>
      <td data-label="Заявка" style="font-size:.72rem;color:#5a4030">${esc(b.booking_code || '#' + String(i + 1).padStart(3, '0'))}</td>
      <td data-label="Гість">${esc(rrBookingName(b))}</td>
      <td data-label="Телефон">${bookingPhoneCell(b)}</td>
      <td data-label="Дата і час">${fmtD(b.date)} ${b.time || ''}</td>
      <td data-label="Людей">${esc(rrBookingGuests(b))}</td>
      <td data-label="Привід" style="font-size:.82rem">${occasionBadge(b.occasion)}</td>
      <td data-label="Коментар" style="font-size:.82rem;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(b.comment || '')}">${esc(b.comment || '—')}${rrBookingAdminNotes(b) ? '<div style="color:var(--gold);font-size:.68rem;margin-top:4px">Є нотатки</div>' : ''}</td>
      <td data-label="Статус"><span class="sn ${bookingStatusClass(b)}">${bookingStatusLabel(b)}</span>${hasPendingChanges(b) ? '<div style="color:var(--gold);font-size:.7rem;margin-top:4px">Гість вніс зміни</div>' : ''}</td>
      <td data-label="Дії" style="white-space:nowrap">
        ${bookingActionCell(b)}
      </td>
    </tr>`;
  }).join(''));
  updateNewBadge();
}

async function setStatus(id, st) {
  if (st !== 'confirmed') {
    toast('Бронювання можна тільки схвалити або видалити');
    return;
  }
  openApproveBookingConfirm(id);
}

async function applyBookingStatus(id, st) {
  try {
    const data = await rrApi('/api/bookings', { method: 'PATCH', body: JSON.stringify({ id, status: st }) });
    syncGuestBookingFromAdminUpdate(data.booking);
    await refreshAdminBookingsUi();
    toast('Бронювання схвалено');
  } catch (error) {
    toast(error.message);
  }
}

function openApproveBookingConfirm(id) {
  pendingBookingApprovalId = String(id || '');
  const modal = document.getElementById('booking-approve-modal');
  if (!modal || !pendingBookingApprovalId) return;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeApproveBookingConfirm() {
  pendingBookingApprovalId = '';
  const modal = document.getElementById('booking-approve-modal');
  if (modal) modal.classList.remove('open');
  if (!document.getElementById('bk-modal')?.classList.contains('open')) {
    document.body.style.overflow = '';
  }
}

async function confirmApproveBooking() {
  const id = pendingBookingApprovalId;
  closeApproveBookingConfirm();
  if (!id) return;
  await applyBookingStatus(id, 'confirmed');
}

async function approveBookingChanges(id) {
  try {
    const data = await rrApi('/api/bookings', { method: 'PATCH', body: JSON.stringify({ id, action: 'approve_changes' }) });
    syncGuestBookingFromAdminUpdate(data.booking);
    await refreshAdminBookingsUi();
    closeBkModal();
    toast('Зміни підтверджено');
  } catch (error) {
    toast(error.message);
  }
}

async function delBooking(id) {
  if (!confirm('Видалити це бронювання?')) return;
  try {
    await rrApi('/api/bookings', { method: 'DELETE', body: JSON.stringify({ id }) });
    markGuestBookingDeletedByAdmin(id);
    await refreshAdminBookingsUi();
    closeBkModal();
    toast('Бронювання видалено');
  } catch (error) {
    toast(error.message);
  }
}

async function copyBookingPhone(phone) {
  try {
    await navigator.clipboard.writeText(phone);
    toast('Номер скопійовано');
  } catch {
    const input = document.createElement('input');
    input.value = phone;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
    toast('Номер скопійовано');
  }
}

function bookingTimeOptions(dateValue, selectedValue = '') {
  if (!dateValue) return '<option value="">Оберіть дату спочатку</option>';
  const hours = rrHoursForDate(dateValue);
  if (!hours) return '<option value="">Оберіть дату спочатку</option>';
  if (hours.enabled === false) return '<option value="">Ресторан не працює цього дня</option>';
  const open = rrTimeToMinutes(hours.open);
  const close = rrTimeToMinutes(hours.close, true, open);
  const step = Number(rrSettings().bookingRules?.slotMinutes) || 30;
  const now = new Date();
  const selected = String(selectedValue || '').slice(0, 5);
  const options = [];
  for (let minutes = open; minutes < close; minutes += step) {
    const value = rrMinutesToTime(minutes);
    const slotDate = new Date(`${dateValue}T${value}:00`);
    if (slotDate <= now && value !== selected) continue;
    options.push(`<option value="${value}"${value === selected ? ' selected' : ''}>${value}</option>`);
  }
  if (selected && !options.some(option => option.includes(`value="${selected}"`))) {
    options.unshift(`<option value="${esc(selected)}" selected>${esc(selected)}</option>`);
  }
  return options.length ? options.join('') : '<option value="">Немає доступного часу</option>';
}

function refreshBookingRescheduleTimes(id, selectedValue = '') {
  const dateInput = document.getElementById(`booking-date-${id}`);
  const timeSelect = document.getElementById(`booking-time-${id}`);
  if (!dateInput || !timeSelect) return;
  safeSetHTML(timeSelect, bookingTimeOptions(dateInput.value, selectedValue));
}

function openBookingReschedule(id) {
  const b = rrState.bookings.find(x => x.id === id);
  if (!b) return;
  if (isBookingExpired(b)) {
    toast('Протерміноване бронювання не можна переносити');
    openBkDetail(id);
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  safeSetHTML(document.getElementById('bk-detail'), `
    <div style="display:flex;flex-direction:column;gap:14px">
      <div>
        <p style="font-family:'Cinzel',serif;font-size:.62rem;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);margin-bottom:4px">Перенести бронювання</p>
        <p style="font-size:.86rem;color:var(--creamy)">${esc(rrBookingName(b))} · ${esc(rrBookingPhone(b))}</p>
      </div>
      <div><label class="fl">Нова дата</label><input type="date" id="booking-date-${esc(id)}" class="fi" min="${today}" value="${esc(b.date || today)}" onchange="refreshBookingRescheduleTimes('${esc(id)}')"/></div>
      <div><label class="fl">Новий час</label><select id="booking-time-${esc(id)}" class="fi"></select></div>
    </div>`);
  safeSetHTML(document.getElementById('bk-actions'), `
    <button onclick="saveBookingReschedule('${esc(id)}')" class="bg" style="flex:1;justify-content:center;padding:10px">Зберегти перенесення</button>
    <button onclick="openBkDetail('${esc(id)}')" class="bo" style="flex:1;justify-content:center;padding:10px">Назад</button>`);
  document.getElementById('bk-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
  refreshBookingRescheduleTimes(id, b.time || '');
}

async function saveBookingReschedule(id) {
  const dateInput = document.getElementById(`booking-date-${id}`);
  const timeSelect = document.getElementById(`booking-time-${id}`);
  if (!dateInput || !timeSelect || !dateInput.value || !timeSelect.value) {
    toast('Вкажіть дату і час перенесення');
    return;
  }
  try {
    const data = await rrApi('/api/bookings', {
      method: 'PATCH',
      body: JSON.stringify({ id, date: dateInput.value, time: timeSelect.value })
    });
    syncGuestBookingFromAdminUpdate(data.booking);
    await refreshAdminBookingsUi();
    closeBkModal();
    toast('Бронювання перенесено');
  } catch (error) {
    toast(error.message);
  }
}

async function loadGuestServiceNotes(phone) {
  const data = await rrApi(`/api/bookings?action=service-notes&phone=${encodeURIComponent(phone)}`);
  const normalizedPhone = String(data.normalized_phone || phone || '');
  rrState.guestServiceNotesByPhone[normalizedPhone] = data.notes || [];
  return {
    normalized_phone: normalizedPhone,
    notes: data.notes || []
  };
}

function guestServiceNotesHistory(notes, statusMessage = '') {
  if (notes === null) {
    return '<p style="font-size:.86rem;color:#8a7058">Завантаження історії нотаток...</p>';
  }
  if (statusMessage) {
    return `<div style="border:1px solid rgba(128,82,42,.28);background:rgba(128,82,42,.1);color:#d8bc8a;padding:10px 12px;font-size:.84rem;line-height:1.55">${esc(statusMessage)}</div>`;
  }
  if (!notes.length) {
    return '<p style="font-size:.86rem;color:#8a7058">Службових нотаток по цьому номеру ще немає.</p>';
  }
  return notes.map(note => `
    <div style="border:1px solid rgba(128,82,42,.24);background:linear-gradient(180deg, rgba(94,56,30,.18), rgba(56,36,24,.16));padding:10px 12px;margin-bottom:9px">
      <div style="font-size:.72rem;color:#d4af7a;margin-bottom:6px">${esc(new Date(note.created_at || Date.now()).toLocaleString('uk-UA'))}</div>
      <div style="font-size:.88rem;color:var(--creamy);line-height:1.55">${esc(note.note || '')}</div>
    </div>`).join('');
}

function renderGuestServiceNotesModal(booking, notes, draft = '', statusMessage = '') {
  safeSetHTML(document.getElementById('bk-detail'), `
    <div style="display:flex;flex-direction:column;gap:14px">
      <div>
        <p style="font-family:'Cinzel',serif;font-size:.62rem;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);margin-bottom:4px">Службова нотатка гостя</p>
        <p style="font-size:.86rem;color:var(--creamy);margin-bottom:6px">${esc(rrBookingName(booking))} · ${esc(rrBookingNormalizedPhone(booking))}</p>
        <p style="font-size:.84rem;color:#bca17c;line-height:1.6">Ця нотатка зберігається за номером телефону гостя і буде показуватись у наступних бронюваннях з цього номера.</p>
      </div>
      <div>
        <p style="font-family:'Cinzel',serif;font-size:.58rem;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);margin-bottom:8px">Історія нотаток</p>
        ${guestServiceNotesHistory(notes, statusMessage)}
      </div>
      <div>
        <label class="fl" for="guest-service-note-${esc(booking.id)}">Додати нотатку</label>
        <textarea id="guest-service-note-${esc(booking.id)}" class="fi" rows="6" placeholder="Наприклад: любить тихий столик, передзвонювати після 18:00">${esc(draft)}</textarea>
      </div>
    </div>`);
  safeSetHTML(document.getElementById('bk-actions'), `
    <button onclick="saveGuestServiceNote('${esc(booking.id)}')" class="bg" style="flex:1;justify-content:center;padding:10px">Зберегти</button>
    <button onclick="closeBkModal()" class="bo" style="flex:1;justify-content:center;padding:10px">Скасувати</button>`);
  document.getElementById('bk-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

async function openGuestServiceNotes(id) {
  const booking = rrState.bookings.find(x => x.id === id);
  if (!booking) return;
  renderGuestServiceNotesModal(booking, null, '');
  try {
    const payload = await loadGuestServiceNotes(rrBookingNormalizedPhone(booking));
    const refreshedBooking = rrState.bookings.find(x => x.id === id) || booking;
    renderGuestServiceNotesModal(refreshedBooking, payload.notes, '');
  } catch (error) {
    toast(error.message);
    renderGuestServiceNotesModal(booking, [], '', serviceNoteUnavailableMessage(error));
  }
}

async function saveGuestServiceNote(id) {
  const booking = rrState.bookings.find(x => x.id === id);
  const textarea = document.getElementById(`guest-service-note-${id}`);
  if (!booking || !textarea) return;
  try {
    const payload = await rrApi('/api/bookings?action=service-notes', {
      method: 'POST',
      body: JSON.stringify({
        phone: rrBookingNormalizedPhone(booking),
        note: textarea.value
      })
    });
    rrState.guestServiceNotesByPhone[String(payload.normalized_phone || rrBookingNormalizedPhone(booking))] = payload.notes || [];
    await refreshAdminBookingsUi();
    const refreshedBooking = rrState.bookings.find(x => x.id === id) || booking;
    renderGuestServiceNotesModal(refreshedBooking, payload.notes || [], '');
    toast('Службову нотатку збережено');
  } catch (error) {
    toast(error.message);
    renderGuestServiceNotesModal(booking, [], textarea.value, serviceNoteUnavailableMessage(error));
  }
}

function openBookingNotes(id) {
  const b = rrState.bookings.find(x => x.id === id);
  if (!b) return;
  safeSetHTML(document.getElementById('bk-detail'), `
    <div style="display:flex;flex-direction:column;gap:14px">
      <div>
        <p style="font-family:'Cinzel',serif;font-size:.62rem;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);margin-bottom:4px">Внутрішні нотатки адміністратора</p>
        <p style="font-size:.86rem;color:var(--creamy)">${esc(rrBookingName(b))} · ${fmtD(b.date)} ${esc(b.time || '')}</p>
      </div>
      <textarea id="booking-notes-${esc(id)}" class="fi" rows="7" placeholder="Наприклад: передзвонити після 18:00, просить тихий столик">${esc(rrBookingAdminNotes(b))}</textarea>
    </div>`);
  safeSetHTML(document.getElementById('bk-actions'), `
    <button onclick="saveBookingNotes('${esc(id)}')" class="bg" style="flex:1;justify-content:center;padding:10px">Зберегти нотатку</button>
    <button onclick="openBkDetail('${esc(id)}')" class="bo" style="flex:1;justify-content:center;padding:10px">Назад</button>`);
  document.getElementById('bk-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

async function saveBookingNotes(id) {
  const textarea = document.getElementById(`booking-notes-${id}`);
  if (!textarea) return;
  try {
    await rrApi('/api/bookings', {
      method: 'PATCH',
      body: JSON.stringify({ id, admin_notes: textarea.value })
    });
    await refreshAdminBookingsUi();
    closeBkModal();
    toast('Нотатку збережено');
  } catch (error) {
    toast(error.message);
  }
}

function openBkDetail(id) {
  const b = rrState.bookings.find(x => x.id === id);
  if (!b) return;
  const adminTools = bookingAdminTools(b);
  const primaryAction = hasPendingChanges(b)
    ? `${renderPendingChangesButton(b)}<button onclick="approveBookingChanges('${b.id}')" class="bg" style="flex:1;justify-content:center;padding:10px">Підтвердити зміни</button>`
    : isPendingBooking(b)
      ? `<button onclick="openApproveBookingConfirm('${b.id}');closeBkModal()" class="bg" style="flex:1;justify-content:center;padding:10px">✓ Схвалити</button>`
      : '<span style="color:#6a5040;font-size:.82rem">Схвалене бронювання зберігається 7 днів без редагування або ручного видалення</span>';
  const deleteAction = isPendingBooking(b)
    ? `<button onclick="delBooking('${b.id}')" class="bdanger booking-delete-detail" style="justify-content:center;padding:10px 16px;text-align:center">Видалити бронювання</button>`
    : '';
  safeSetHTML(document.getElementById('bk-detail'), `
    <div style="display:flex;flex-direction:column;gap:0">
      ${dr('№ Заявки', esc(b.booking_code || b.id || '—'))}
      ${dr('👤 Гість', esc(rrBookingName(b)))}
      ${dr('📞 Телефон', bookingPhoneCell(b))}
      ${dr('📅 Дата', fmtD(b.date))}
      ${dr('🕐 Час', b.time || '—')}
      ${dr('👥 Людей', esc(rrBookingGuests(b)))}
      ${dr('🎉 Привід', occasionBadge(b.occasion))}
      ${b.comment ? dr('💬 Коментар', `<em style="color:#9a8060">${esc(b.comment)}</em>`) : ''}
      ${rrBookingAdminNotes(b) ? dr('📝 Нотатки адміна', `<em style="color:#9a8060">${esc(rrBookingAdminNotes(b))}</em>`) : ''}
      ${dr('📊 Статус', `<span class="sn ${bookingStatusClass(b)}">${bookingStatusLabel(b)}</span>`)}
      ${dr('🕒 Заявка', new Date(b.created_at || Date.now()).toLocaleString('uk-UA'))}
      ${b.confirmed_at ? dr('✅ Схвалено', new Date(b.confirmed_at).toLocaleString('uk-UA')) : ''}
      ${renderPendingChanges(b)}
    </div>`);
  safeSetHTML(document.getElementById('bk-actions'), `
    <div class="bk-action-stack">
      <div class="bk-action-row">${primaryAction}${adminTools}</div>
      ${deleteAction ? `<div class="bk-delete-row">${deleteAction}</div>` : ''}
    </div>`);
  document.getElementById('bk-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

document.getElementById('booking-approve-modal')?.addEventListener('click', e => {
  if (e.target === document.getElementById('booking-approve-modal')) closeApproveBookingConfirm();
});

function exportCSV() {
  const bk = rrState.bookings || [];
  if (!bk.length) { toast('Немає бронювань'); return; }
  const h = ['Номер заявки', 'ID', 'Імʼя', 'Телефон', 'Дата', 'Час', 'Людей', 'Привід', 'Коментар', 'Нотатки адміна', 'Статус', 'Є зміни', 'Дата заявки'];
  const rows = bk.map(b => [b.booking_code || '', b.id, rrBookingName(b), rrBookingPhone(b), b.date || '', b.time || '', rrBookingGuests(b), occasionLabel(b.occasion), b.comment || '', rrBookingAdminNotes(b), stLbl(b.status), hasPendingChanges(b) ? 'Так' : 'Ні', b.created_at || '']);
  const csv = [h, ...rows].map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
  const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,\uFEFF' + encodeURIComponent(csv); a.download = 'bookings.csv'; a.click();
}

function renderAdmCategoryLabels() {
  const box = document.getElementById('adm-category-labels');
  if (!box) return;
  safeSetHTML(box, `
    <p style="margin:0 0 4px;color:#bca17c;font-size:.72rem;font-weight:600;letter-spacing:.055em;text-transform:uppercase">Категорії меню</p>
    <p style="margin:0 0 12px;color:#80674f;font-size:.76rem">Для кожної категорії можна змінити назву, іконку та характер її руху.</p>
    <div class="cat-edit-grid">
      ${Object.keys(DEFAULT_CAT_LABELS).map(category => {
        const visual = rrState.categoryVisuals[category] || DEFAULT_CATEGORY_VISUALS[category];
        return `
        <div class="cat-edit-card">
          <div class="cat-edit-name">
            <label for="cat-${category}">Назва · ${esc(DEFAULT_CAT_LABELS[category].replace(/[🔥🐑]/g, '').trim())}</label>
            <input id="cat-${category}" class="me-inp" type="text" value="${esc(menuCategoryEditorLabel(category))}" onchange="saveCategoryLabel('${category}',this.value)" onkeydown="if(event.key==='Enter')this.blur()" style="width:100%;box-sizing:border-box;margin-top:4px"/>
          </div>
          <div>
            <label for="cat-icon-${category}">Іконка</label>
            <input id="cat-icon-${category}" class="me-inp cat-edit-icon" type="text" maxlength="16" value="${esc(visual.icon)}" onchange="saveCategoryVisual('${category}','icon',this.value)" onkeydown="if(event.key==='Enter')this.blur()" style="width:100%;box-sizing:border-box;margin-top:4px"/>
          </div>
          <div>
            <label for="cat-motion-${category}">Рух</label>
            <select id="cat-motion-${category}" class="me-inp cat-edit-motion" onchange="saveCategoryVisual('${category}','motion',this.value)" style="width:100%;box-sizing:border-box;margin-top:4px">
              <option value="float" ${visual.motion === 'float' ? 'selected' : ''}>Плавання</option>
              <option value="flicker" ${visual.motion === 'flicker' ? 'selected' : ''}>Мерехтіння</option>
              <option value="bob" ${visual.motion === 'bob' ? 'selected' : ''}>Підстрибування</option>
              <option value="none" ${visual.motion === 'none' ? 'selected' : ''}>Без руху</option>
            </select>
          </div>
        </div>
      `;}).join('')}
    </div>`);
}

async function saveCategoryLabel(category, value) {
  const nextLabels = {...CAT_LABELS, [category]: value};
  try {
    const data = await rrApi('/api/menu?action=categories', {
      method: 'PUT',
      body: JSON.stringify({ categoryLabels: nextLabels })
    });
    rrApplyCategoryLabels(data.categoryLabels);
    rrApplyCategoryVisuals(data.categoryVisuals);
    renderAdmCategoryLabels();
    renderAdmMenuTabs();
    renderPublicMenu(menuViewMode === 'category' ? rrState.currentMenuCat : 'all');
    toast('Назву розділу оновлено');
  } catch (error) {
    toast(error.message);
    renderAdmCategoryLabels();
  }
}

async function saveCategoryVisual(category, field, value) {
  const current = rrState.categoryVisuals[category] || DEFAULT_CATEGORY_VISUALS[category];
  const nextVisuals = {
    ...rrState.categoryVisuals,
    [category]: {...current, [field]: value}
  };
  try {
    const data = await rrApi('/api/menu?action=categories', {
      method: 'PUT',
      body: JSON.stringify({ categoryVisuals: nextVisuals })
    });
    rrApplyCategoryLabels(data.categoryLabels);
    rrApplyCategoryVisuals(data.categoryVisuals);
    renderAdmCategoryLabels();
    renderPublicMenu(menuViewMode === 'category' ? rrState.currentMenuCat : 'all');
    toast('Оформлення категорії оновлено');
  } catch (error) {
    toast(error.message);
    renderAdmCategoryLabels();
  }
}

function renderAdmMenuTabs() {
  safeSetHTML(document.getElementById('adm-menu-tabs'), Object.entries(CAT_LABELS).map(([k, v]) =>
    `<button onclick="swAdmMenuCat('${k}')" style="padding:6px 14px;border:1px solid ${k === admMenuCat ? 'var(--gold)' : 'rgba(212,175,55,.2)'};background:${k === admMenuCat ? 'rgba(212,175,55,.1)' : 'transparent'};color:${k === admMenuCat ? 'var(--gold)' : '#7a5a40'};cursor:pointer;font-family:'Cinzel',serif;font-size:.56rem;letter-spacing:.1em;text-transform:uppercase;transition:all .2s">${esc(v)}</button>`
  ).join(''));
}

function normalizeMenuDraftValue(field, value) {
  if (field === 'price' || field === 'rating') return Number(value || 0);
  if (field === 'sort_order') return Number.isFinite(Number(value)) ? Number(value) : 0;
  if (field === 'active' || field === 'is_hit' || field === 'is_new') return Boolean(value);
  return String(value ?? '').trim();
}

function admMenuItemWithDraft(item) {
  const draft = admMenuDrafts[item.id] || {};
  return Object.assign({}, item, draft);
}

function admMenuDirtyCount() {
  return Object.keys(admMenuDrafts).filter(id => Object.keys(admMenuDrafts[id] || {}).length).length;
}

function updateAdmMenuSaveState() {
  const dirtyCount = admMenuDirtyCount();
  const saveButton = document.getElementById('adm-menu-save-btn');
  const cancelButton = document.getElementById('adm-menu-cancel-btn');
  const status = document.getElementById('adm-menu-save-status');
  if (saveButton) {
    saveButton.disabled = admMenuSaving || dirtyCount === 0;
    saveButton.textContent = admMenuSaving ? 'Збереження...' : 'Зберегти зміни';
  }
  if (cancelButton) cancelButton.disabled = admMenuSaving || dirtyCount === 0;
  if (status) {
    status.textContent = admMenuSaving
      ? 'Збереження змін меню...'
      : (dirtyCount ? `Є незбережені зміни: ${dirtyCount}` : 'Усі зміни збережено');
    status.style.color = dirtyCount || admMenuSaving ? '#d4af37' : '#7a6044';
  }
}

function editMenuDraft(id, field, value) {
  const item = rrState.menuItems.find(x => String(x.id) === String(id));
  if (!item || admMenuSaving) return;
  const nextValue = normalizeMenuDraftValue(field, value);
  const currentValue = normalizeMenuDraftValue(field, item[field]);
  const nextDraft = Object.assign({}, admMenuDrafts[id] || {});
  if (nextValue === currentValue) delete nextDraft[field];
  else nextDraft[field] = nextValue;
  if (Object.keys(nextDraft).length) admMenuDrafts[id] = nextDraft;
  else delete admMenuDrafts[id];
  updateAdmMenuSaveState();
}

function cancelAdmMenuChanges() {
  if (admMenuSaving) return;
  admMenuDrafts = {};
  admExpandedDescriptions = {};
  renderAdmMenuItems();
  toast('Незбережені зміни скасовано');
}

function isAdmMenuDescriptionExpanded(id) {
  return Boolean(admExpandedDescriptions[String(id)]);
}

function expandAdmMenuDescription(id) {
  const key = String(id || '');
  if (!key) return;
  admExpandedDescriptions[key] = true;
  renderAdmMenuItems();
  requestAnimationFrame(() => {
    const textarea = document.getElementById(`adm-menu-desc-${key}`);
    if (!textarea) return;
    textarea.focus();
    const length = textarea.value.length;
    try {
      textarea.setSelectionRange(length, length);
    } catch {}
  });
}

function collapseAdmMenuDescription(id) {
  const key = String(id || '');
  if (!key || !admExpandedDescriptions[key]) return;
  delete admExpandedDescriptions[key];
  renderAdmMenuItems();
}

function admMenuSavePayload(item) {
  const next = admMenuItemWithDraft(item);
  return {
    id: next.id,
    name: next.name,
    description: next.description,
    ingredients: next.ingredients || '',
    price: Number(next.price || 0),
    image_url: next.image_url || next.image || '',
    category: next.category || '',
    badge: next.badge || '',
    weight: next.weight || '',
    rating: Number(next.rating || 4.7),
    is_hit: Boolean(next.is_hit ?? next.isHit ?? false),
    is_new: Boolean(next.is_new ?? next.isNew ?? false),
    active: next.active !== false,
    sort_order: Number.isFinite(Number(next.sort_order)) ? Number(next.sort_order) : 0
  };
}

async function saveAdmMenuChanges() {
  const dirtyIds = Object.keys(admMenuDrafts).filter(id => Object.keys(admMenuDrafts[id] || {}).length);
  if (!dirtyIds.length || admMenuSaving) return;
  admMenuSaving = true;
  updateAdmMenuSaveState();
  try {
    for (const id of dirtyIds) {
      const item = rrState.menuItems.find(x => String(x.id) === String(id));
      if (!item) continue;
      await rrApi('/api/menu/' + encodeURIComponent(id), {
        method: 'PUT',
        body: JSON.stringify(admMenuSavePayload(item))
      });
    }
    admMenuDrafts = {};
    await rrLoadMenu();
    renderAdmMenuTabs();
    renderAdmMenuItems();
    renderPublicMenu(menuViewMode === 'category' ? rrState.currentMenuCat : 'all');
    toast('Зміни збережено');
  } catch (error) {
    toast(error.message || 'Не вдалося зберегти зміни. Спробуйте ще раз.');
    updateAdmMenuSaveState();
  } finally {
    admMenuSaving = false;
    updateAdmMenuSaveState();
  }
}

function renderAdmMenuItems() {
  const items = rrState.menuByCategory[admMenuCat] || [];
  const list = document.getElementById('adm-menu-list');
  const toolbar = `
    <div class="adm-menu-savebar" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;padding:12px;border:1px solid rgba(212,175,55,.14);background:rgba(255,255,255,.025)">
      <button id="adm-menu-save-btn" class="bg" type="button" onclick="saveAdmMenuChanges()" style="font-size:.58rem;padding:9px 16px">Зберегти зміни</button>
      <button id="adm-menu-cancel-btn" class="bo" type="button" onclick="cancelAdmMenuChanges()" style="font-size:.58rem;padding:8px 14px">Скасувати зміни</button>
      <span id="adm-menu-save-status" style="font-size:.78rem;color:#7a6044">Усі зміни збережено</span>
    </div>`;
  if (!items.length) {
    safeSetHTML(list, toolbar + '<p style="color:#4a3520;font-style:italic;text-align:center;padding:16px">Немає страв</p>');
    updateAdmMenuSaveState();
    return;
  }
  safeSetHTML(list, toolbar + items.map(sourceItem => {
    const it = admMenuItemWithDraft(sourceItem);
    const dirty = Boolean(admMenuDrafts[sourceItem.id] && Object.keys(admMenuDrafts[sourceItem.id]).length);
    const descriptionExpanded = isAdmMenuDescriptionExpanded(sourceItem.id);
    return `
    <div class="me-row${dirty ? ' me-row-dirty' : ''}${descriptionExpanded ? ' me-row-expanded' : ''}" style="${dirty ? 'border-color:rgba(212,175,55,.42);background:rgba(212,175,55,.045)' : ''}">
      <div class="me-photo">
        <img src="${it.image_url || ''}" alt="${esc(it.name)}" onerror="this.style.opacity='.25'"/>
        <label class="me-upload">Фото<input type="file" accept=".webp,image/webp" onchange="uploadMenuImage('${it.id}',this)"/></label>
      </div>
      <input class="me-inp" type="text" value="${esc(it.name)}" oninput="editMenuDraft('${it.id}','name',this.value)" style="flex:1.25;min-width:90px" placeholder="Назва"/>
      <div style="display:flex;flex-direction:column;gap:5px;flex:${descriptionExpanded ? '1 1 100%' : '1.65 1 120px'};min-width:${descriptionExpanded ? '100%' : '120px'}">
        <textarea id="adm-menu-desc-${it.id}" class="me-inp" rows="${descriptionExpanded ? '4' : '1'}" onfocus="expandAdmMenuDescription('${it.id}')" oninput="editMenuDraft('${it.id}','description',this.value)" style="width:100%;resize:none;overflow:hidden;line-height:1.45;min-height:${descriptionExpanded ? '96px' : '34px'};padding:${descriptionExpanded ? '8px 10px' : '5px 6px'};white-space:pre-wrap" placeholder="Опис">${esc(it.description || '')}</textarea>
        ${descriptionExpanded ? `<div style="display:flex;justify-content:flex-end"><button type="button" class="bo" onclick="collapseAdmMenuDescription('${it.id}')" style="font-size:.56rem;padding:5px 10px">Згорнути опис</button></div>` : ''}
      </div>
      <input class="me-inp" type="text" value="${esc(it.weight || '')}" oninput="editMenuDraft('${it.id}','weight',this.value)" style="width:66px" placeholder="Вага"/>
      <input class="me-inp" type="number" value="${Number(it.price || 0)}" oninput="editMenuDraft('${it.id}','price',this.value)" style="width:76px;text-align:right" placeholder="Ціна"/>
      <input class="me-inp" type="text" value="${esc(it.badge || '')}" oninput="editMenuDraft('${it.id}','badge',this.value)" style="width:88px" placeholder="Бейдж"/>
      <label style="width:74px;display:flex;flex-direction:column;gap:4px;color:#bca17c;font-size:.62rem;letter-spacing:.06em;text-transform:uppercase">
        <span>Порядок</span>
        <input class="me-inp" type="number" value="${Number(it.sort_order || 0)}" oninput="editMenuDraft('${it.id}','sort_order',this.value)" style="width:74px;text-align:right" title="Порядок" placeholder="0"/>
      </label>
      <label style="display:flex;align-items:center;gap:5px;color:#bca17c;font-size:.76rem;white-space:nowrap">
        <input type="checkbox" ${it.active !== false ? 'checked' : ''} onchange="editMenuDraft('${it.id}','active',this.checked)"/> Видима
      </label>
      <button onclick="delMenuItem('${it.id}')" style="background:rgba(196,74,31,.1);border:1px solid rgba(196,74,31,.2);color:var(--fire);padding:4px 8px;cursor:pointer;font-size:.85rem;flex-shrink:0">×</button>
    </div>`;
  }).join(''));
  updateAdmMenuSaveState();
}

async function isValidWebpFile(file) {
  if (!file || !file.name.toLowerCase().endsWith('.webp') || file.type !== 'image/webp') return false;
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  return header.length >= 12
    && String.fromCharCode(...header.slice(0, 4)) === 'RIFF'
    && String.fromCharCode(...header.slice(8, 12)) === 'WEBP';
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Не вдалося прочитати фото'));
    reader.readAsDataURL(file);
  });
}

async function uploadMenuImage(id, input) {
  const file = input && input.files ? input.files[0] : null;
  if (!file) return;
  if (!(await isValidWebpFile(file))) {
    toast('не правильний формат фото, тільки формат webp');
    input.value = '';
    return;
  }
  input.disabled = true;
  try {
    const dataUrl = await fileToDataUrl(file);
    await rrApi('/api/menu?action=image-upload', {
      method: 'POST',
      body: JSON.stringify({ itemId: id, fileName: file.name, contentType: file.type, data: dataUrl })
    });
    await rrLoadMenu();
    renderAdmMenuItems();
    toast('Фото страви оновлено');
  } catch (error) {
    toast(error.message);
  } finally {
    input.disabled = false;
    input.value = '';
  }
}

function updMenuItem(id, field, value) {
  editMenuDraft(id, field, value);
}

async function delMenuItem(id) {
  if (!confirm('Видалити страву?')) return;
  await rrApi('/api/menu/' + encodeURIComponent(id), { method: 'DELETE', body: JSON.stringify({}) });
  await rrLoadMenu();
  renderAdmMenuItems();
  toast('Страву видалено');
}

async function addMenuItem() {
  await rrApi('/api/menu', {
    method: 'POST',
    body: JSON.stringify({ name: 'Нова страва', description: 'Опис страви', weight: '—', price: 200, image_url: '', category: admMenuCat, badge: '' })
  });
  await rrLoadMenu();
  renderAdmMenuItems();
}

async function resetMenuToDefault() {
  if (!confirm('Повернути стандартне меню? Всі зміни будуть втрачені.')) return;
  await rrApi('/api/menu-reset', { method: 'POST', body: JSON.stringify({ items: rrDefaultMenuItems() }) });
  await rrLoadMenu();
  renderAdmMenuItems();
  toast('Меню скинуто до початкового');
}

let activeAdmReviewId = null;

function reviewHasRestaurantReply(review) {
  return (review.replies || []).some(reply => reply.author_type === 'admin')
    || Boolean(review.admin_reply_text || review.restaurant_reply || review.reply);
}

function renderAdmReviewActions(review) {
  return `
    <div class="adm-review-actions">
      ${(review.status || 'pending') !== 'approved' ? `<button onclick="event.stopPropagation();approveReview('${review.id}')" class="bo" style="font-size:.54rem;padding:6px 10px">Схвалити</button>` : ''}
      ${(review.status || 'pending') !== 'approved' ? `<button onclick="event.stopPropagation();toggleAdminReplyBox('review','${review.id}')" class="bo" style="font-size:.54rem;padding:6px 10px">Відповісти та схвалити</button>` : ''}
      <button onclick="event.stopPropagation();delReview('${review.id}')" style="background:none;border:none;color:#9a5050;cursor:pointer;font-size:.95rem;flex-shrink:0" title="Видалити">Видалити</button>
    </div>
    ${renderAdminReplyBox('review', review.id, `publishReviewWithReply('${review.id}')`)}`;
}

function toggleAdmReviewDetail(id) {
  const review = (rrState.reviews || []).find(item => String(item.id) === String(id));
  if (!review) return;
  activeAdmReviewId = String(activeAdmReviewId) === String(review.id) ? null : review.id;
  renderAdmReviews();
}

function renderAdmReviewExpanded(review) {
  return `
    <div class="adm-review-expanded" onclick="event.stopPropagation()">
      <div style="border:1px solid rgba(212,175,55,.12);background:rgba(255,255,255,.02);padding:13px 14px;margin-top:12px">
        <p style="font-family:'Cinzel',serif;font-size:.58rem;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:8px">Відгук гостя</p>
        <p style="font-size:.94rem;color:#d9c5a6;line-height:1.6;font-style:italic">"${esc(review.text || '')}"</p>
      </div>
      ${reviewHasRestaurantReply(review) || (review.replies || []).length ? renderAdmReplyThread(review) : '<p style="font-size:.86rem;color:#6a5040;margin-top:14px">Відповіді ресторану ще немає.</p>'}
      ${renderAdmReviewActions(review)}
    </div>`;
}

function closeAdmReviewModal() {
  activeAdmReviewId = null;
  document.body.style.overflow = '';
  renderAdmReviews();
}

function refreshOpenAdmReviewDetail(id = activeAdmReviewId) {
  if (!id) return;
  activeAdmReviewId = id;
  renderAdmReviews();
}

function renderAdmReviews() {
  const rv = rrState.reviews || [];
  const rl = document.getElementById('adm-rv-list'), em = document.getElementById('adm-rv-empty'), rc = document.getElementById('rv-cnt');
  const pendingCount = rv.filter(r => (r.status || 'pending') === 'pending').length
    + rv.reduce((sum, r) => sum + ((r.replies || []).filter(reply => (reply.status || 'pending') === 'pending').length), 0);
  rc.textContent = `${rv.length} відгуків${pendingCount ? ' / ' + pendingCount + ' очікують' : ''}`;
  if (!rv.length) { safeSetHTML(rl, ''); em.style.display = 'block'; return; }
  em.style.display = 'none';
  safeSetHTML(rl, rv.map(r => {
    const expanded = String(activeAdmReviewId) === String(r.id);
    return `
    <div class="adm-review-card${expanded ? ' adm-review-card-expanded' : ''}" onclick="toggleAdmReviewDetail('${r.id}')" aria-expanded="${expanded ? 'true' : 'false'}" style="background:rgba(255,255,255,.02);border:1px solid rgba(212,175,55,.08);padding:14px 16px;margin-bottom:9px">
      <div style="flex:1">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
          <span style="color:var(--gold);font-size:.88rem">${'★'.repeat(r.rating || 5)}${'☆'.repeat(5 - (r.rating || 5))}</span>
          <span style="font-family:'Playfair Display',serif;font-size:.88rem;color:var(--cream)">${esc(r.author_name || 'Гість')}</span>
          <span class="sn ${reviewStatusClass(r.status)}">${reviewStatusLabel(r.status)}</span>
          <span style="font-size:.72rem;color:#4a3020">${new Date(r.created_at).toLocaleDateString('uk-UA')}</span>
          ${reviewHasRestaurantReply(r) ? '<span class="adm-review-has-reply">Є відповідь ресторану</span>' : ''}
        </div>
        <p style="font-size:.88rem;color:#9a8060;font-style:italic">"${esc(r.text)}"</p>
      </div>
      ${expanded ? renderAdmReviewExpanded(r) : ''}
    </div>`;
  }).join(''));
}

function renderAdmReplyThread(review) {
  const replies = review.replies || [];
  if (!replies.length) return '';
  return `
    <div class="adm-review-thread">
      <p style="font-family:'Cinzel',serif;font-size:.58rem;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:8px">Гілка відгуку</p>
      ${replies.map(reply => renderAdmReplyItem(reply)).join('')}
    </div>`;
}

function renderAdmReplyItem(reply) {
  const isPendingGuest = reply.author_type === 'guest' && (reply.status || 'pending') !== 'approved';
  const actionBox = isPendingGuest ? `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px">
      <button onclick="event.stopPropagation();approveReviewReply('${reply.id}')" class="bo" style="font-size:.54rem;padding:6px 10px">Схвалити</button>
      <button onclick="event.stopPropagation();toggleAdminReplyBox('reply','${reply.id}')" class="bo" style="font-size:.54rem;padding:6px 10px">Відповісти та схвалити</button>
      <button onclick="event.stopPropagation();delReviewReply('${reply.id}')" style="background:none;border:none;color:#704030;cursor:pointer;font-size:.95rem" title="Видалити">🗑️</button>
    </div>
    ${renderAdminReplyBox('reply', reply.id, `publishReplyWithResponse('${reply.id}')`)}` : '';
  return `
    <div style="border-left:2px solid ${reply.author_type === 'admin' ? 'var(--gold)' : 'rgba(212,175,55,.28)'};padding:9px 0 9px 12px;margin-top:8px;background:rgba(255,255,255,.015)">
      ${isPendingGuest ? `<span class="sn sn-pending" style="margin-bottom:6px;display:inline-flex">Відповідь на вашу відповідь</span>` : ''}
      <p style="font-family:'Cinzel',serif;font-size:.56rem;letter-spacing:.12em;text-transform:uppercase;color:${reply.author_type === 'admin' ? 'var(--gold)' : '#8a7058'}">${reply.author_type === 'admin' ? 'Ресторан' : esc(reply.author_name || 'Гість')} · ${reviewStatusLabel(reply.status)}</p>
      <p style="font-size:.86rem;color:#b89d7a;line-height:1.55;margin-top:4px">"${esc(reply.text || '')}"</p>
      ${actionBox}
    </div>`;
}

function renderAdminReplyBox(kind, id, submitCall) {
  const domId = `${kind}-${safeDomId(id)}`;
  return `
    <div id="admin-reply-box-${domId}" onclick="event.stopPropagation()" style="display:none;margin-top:10px;border:1px solid rgba(212,175,55,.14);padding:10px;background:rgba(212,175,55,.035)">
      <label class="fl" for="admin-reply-text-${domId}">Відповідь ресторану</label>
      <textarea id="admin-reply-text-${domId}" class="fi" rows="3" placeholder="Напишіть відповідь ресторану"></textarea>
      <button onclick="event.stopPropagation();${submitCall}" class="bg" style="margin-top:10px;padding:10px 14px;font-size:.56rem"><span>Опублікувати відповідь</span></button>
    </div>`;
}

function toggleAdminReplyBox(kind, id) {
  const box = document.getElementById(`admin-reply-box-${kind}-${safeDomId(id)}`);
  if (!box) return;
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

function readAdminReplyText(kind, id) {
  const field = document.getElementById(`admin-reply-text-${kind}-${safeDomId(id)}`);
  return field ? field.value.trim() : '';
}

function reviewStatusLabel(status) {
  return status === 'approved' ? 'Схвалено' : 'Очікує';
}

function reviewStatusClass(status) {
  return status === 'approved' ? 'sn-confirmed' : 'sn-pending';
}

async function approveReview(id) {
  try {
    await rrApi('/api/reviews', { method: 'PATCH', body: JSON.stringify({ id, status: 'approved' }) });
    await rrLoadReviews();
    renderAdmReviews();
    renderPublicReviews();
    refreshOpenAdmReviewDetail(id);
    toast('Відгук схвалено');
  } catch (error) {
    toast(error.message);
  }
}

async function publishReviewWithReply(id) {
  const text = readAdminReplyText('review', id);
  if (!text) { toast('Напишіть відповідь ресторану'); return; }
  try {
    await rrApi('/api/reviews', { method: 'PATCH', body: JSON.stringify({ id, status: 'approved', admin_reply_text: text }) });
    await rrLoadReviews();
    renderAdmReviews();
    renderPublicReviews();
    refreshOpenAdmReviewDetail(id);
    toast('Відгук і відповідь опубліковано');
  } catch (error) {
    toast(error.message);
  }
}

async function approveReviewReply(id) {
  try {
    await rrApi('/api/reviews', { method: 'PATCH', body: JSON.stringify({ reply_id: id, status: 'approved' }) });
    await rrLoadReviews();
    renderAdmReviews();
    renderPublicReviews();
    refreshOpenAdmReviewDetail();
    toast('Відповідь схвалено');
  } catch (error) {
    toast(error.message);
  }
}

async function publishReplyWithResponse(id) {
  const text = readAdminReplyText('reply', id);
  if (!text) { toast('Напишіть відповідь ресторану'); return; }
  try {
    await rrApi('/api/reviews', { method: 'PATCH', body: JSON.stringify({ reply_id: id, status: 'approved', admin_reply_text: text }) });
    await rrLoadReviews();
    renderAdmReviews();
    renderPublicReviews();
    refreshOpenAdmReviewDetail();
    toast('Відповідь гостя схвалено і відповідь ресторану опубліковано');
  } catch (error) {
    toast(error.message);
  }
}

async function delReview(id) {
  if (!confirm('Видалити відгук?')) return;
  await rrApi('/api/reviews', { method: 'DELETE', body: JSON.stringify({ id }) });
  await rrLoadReviews();
  renderAdmReviews();
  closeAdmReviewModal();
  toast('Відгук видалено');
}

async function delReviewReply(id) {
  if (!confirm('Видалити відповідь?')) return;
  await rrApi('/api/reviews', { method: 'DELETE', body: JSON.stringify({ reply_id: id }) });
  await rrLoadReviews();
  renderAdmReviews();
  renderPublicReviews();
  refreshOpenAdmReviewDetail();
  toast('Відповідь видалено');
}

async function clearAllReviews() {
  if (!confirm('Видалити ВСІ відгуки?')) return;
  await rrApi('/api/reviews', { method: 'DELETE', body: JSON.stringify({}) });
  await rrLoadReviews();
  renderAdmReviews();
  closeAdmReviewModal();
}

async function clearAllBookings() {
  if (!confirm('Очистити нові заявки? Схвалені бронювання залишаться на 7 днів.')) return;
  await rrApi('/api/bookings', { method: 'DELETE', body: JSON.stringify({}) });
  await rrLoadAdminBookings();
  renderDashboard();
  renderAdmBookings();
  updateNewBadge();
  toast('Нові бронювання видалено');
}

function stLbl(s) {
  return { pending: 'Нова', new: 'Нова', confirmed: 'Схвалено', changes_pending: 'Зміни на розгляді' }[s || 'pending'] || 'Нова';
}

async function rrInitRealtime() {
  if (rrRealtimeStarted || !isAdminLoggedIn()) return;
  rrRealtimeStarted = true;
  try {
    const cfg = await rrApi('/api/config');
    if (!cfg.url || !cfg.anonKey) { rrRealtimeStarted = false; return; }
    const mod = await import('https://esm.sh/@supabase/supabase-js@2');
    rrState.supabaseClient = mod.createClient(cfg.url, cfg.anonKey);
    rrState.supabaseClient
      .channel('public-menu-items')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => rrLoadMenu())
      .subscribe();
  } catch {
    rrRealtimeStarted = false;
    /* Realtime updates are optional; the next page load still refreshes public data. */
  }
}

function rrStopRealtime() {
  try {
    if (rrState.supabaseClient && typeof rrState.supabaseClient.removeAllChannels === 'function') {
      rrState.supabaseClient.removeAllChannels();
    }
  } catch {
    /* Realtime cleanup is best-effort. */
  }
  rrState.supabaseClient = null;
  rrRealtimeStarted = false;
}

document.addEventListener('DOMContentLoaded', async () => {
  rrTransformAuthModal();
  await rrLoadSession();
  updatePublicAuthUI();
});
