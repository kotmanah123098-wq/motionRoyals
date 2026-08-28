# Full Security Audit Report

Дата аудиту: 2026-07-03

Проєкт: ресторанний сайт Royals Resto зі статичним frontend, Node/Vercel serverless API, адмінкою, QR-меню, бронюваннями, відгуками та Supabase.

## Executive Summary

Статус перед production: **не готово без ручних виправлень Critical/High пунктів**.

Позитивне:
- `npm audit --audit-level=moderate` не знайшов відомих вразливостей у залежностях.
- `npm run build`, `npm test`, `npm run security:check` проходять.
- Прямі `innerHTML` / `insertAdjacentHTML` DOM sinks у `public/js/*.js` не знайдені; рендер HTML централізований через sanitizer helpers.
- Supabase schema містить `enable row level security` і базові policies.
- Адмінські write-операції меню, налаштувань, бронювань і відгуків у server helpers захищені `requireAdmin`.

Критичні/важливі ризики:
- **Critical:** дефолтні admin credentials присутні у SQL seed, admin UI та deployment docs.
- **High:** production security headers майже відсутні у `vercel.json`.
- **High:** немає видимого rate limiting для login, password reset request, створення бронювань і створення відгуків.
- **Medium/High:** bearer session token зберігається у `sessionStorage`; guest booking token - у `localStorage`.
- **Medium:** Gitleaks/Semgrep scripts зараз лише друкують Docker інструкції, але не запускають сканери.

## Scope

Перевірено:
- `package.json`, npm scripts, ESLint/security tooling.
- `api/**`, `lib/server/**`.
- `public/js/admin-app.js`, `public/js/public-app.js`, `public/js/admin-legacy.js`, `public/js/public-legacy.js`.
- `admin.html`, `index.html`, `public/admin/index.html`.
- `supabase-schema.sql`, `supabase/migrations/**`.
- `.github/workflows/security-check.yml`, `.github/dependabot.yml`.
- `.env.local`, `.env.example` тільки masked-перевіркою без виводу повних значень.

Не перевірено повністю:
- Git history, бо поточна папка не є git repository (`git status` повертає `fatal: not a git repository`).
- Реальний production Supabase project: RLS/policies оцінені за SQL у репозиторії, але не підтверджено, що вони застосовані у live DB.
- Реальний production сайт через OWASP ZAP baseline: потрібен deployed URL.
- Реальний Gitleaks/Semgrep Docker scan: локальні npm scripts наразі лише показують команди запуску.

## Commands Run

Успішно:
- `npm run build`
- `npm run lint` -> 0 errors, 131 warnings
- `npm run security:audit` -> 0 vulnerabilities
- `npm run security:lint` -> 0 errors, 131 warnings
- `npm run security:check` -> audit + lint passed
- `npm test` -> 190 tests passed
- `npm run security:secrets` -> printed Gitleaks Docker instructions only
- `npm run security:semgrep` -> printed Semgrep Docker instructions only

Не застосовується:
- `npm run typecheck` відсутній.

## Finding 1 - Critical - Default Admin Credentials In Code, UI And Docs

Ризик: якщо seed або UI-підказка потрапляє у production, будь-хто може спробувати стандартний admin login/password. Навіть якщо пароль уже змінений у live DB, його наявність у UI/docs привчає до небезпечного deployment-процесу.

Evidence:
- `supabase-schema.sql:343-347` створює admin user з hard-coded password hash input.
- `admin.html:874` показує default login hint у UI.
- `public/js/admin-app.js:472` містить той самий default login hint.
- `public/js/admin-legacy.js:1084` містить legacy comment з default admin login.
- `DEPLOYMENT.md:21-22`, `DEPLOYMENT.md:58` документують default credentials.

Секретні значення у цьому звіті не наведені. У masked scan вони були замінені на `***MASKED***`.

Рекомендація:
- Перед production прибрати default admin seed або зробити одноразовий bootstrap без hard-coded password.
- Прибрати admin credential hints з UI і docs.
- Якщо ці credentials колись використовувалися у live Supabase, змінити пароль і перевірити access logs.

## Finding 2 - High - Missing Production Security Headers

Ризик: XSS/clickjacking/content sniffing/referrer leakage матимуть більший impact, бо глобальних hardening headers немає.

Evidence:
- `vercel.json` містить headers тільки для `/images/(.*)` з `Cache-Control`.
- Немає глобальних `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Frame-Options`/`frame-ancestors`, `Strict-Transport-Security`.

Рекомендація:
- Додати headers для `/(.*)`.
- CSP вводити поетапно, бо поточний frontend має inline handlers/static inline JS patterns. Мінімальний перший крок: `default-src 'self'`, контроль `connect-src` для Supabase/Vercel/API, `img-src 'self' data: https:`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`.

## Finding 3 - High - Missing Rate Limits On Public/Auth Endpoints

Ризик: brute force, spam, enumeration pressure, email reset abuse, booking/review spam.

Evidence:
- `lib/server/auth-login.js:15-31` login перевіряє пароль, але rate limit/lockout не видно.
- `lib/server/auth-me.js:65-114` password reset request має generic response, але rate limit не видно.
- `lib/server/bookings.js:385-421` public booking creation не має видимого IP/user rate limit.
- `lib/server/reviews.js:370-393` public review creation не має видимого rate limit/captcha.
- Є rate limit тільки для повторної email-копії бронювання: `lib/server/bookings.js:240-291`.

Рекомендація:
- Додати lightweight rate limit на login/reset/bookings/reviews за IP + identifier.
- Для public forms додати honeypot або Turnstile/hCaptcha, не змінюючи основну бізнес-логіку.
- Логувати тільки metadata, без паролів, tokens або full request body.

## Finding 4 - Medium/High - Bearer Tokens In Web Storage

Ризик: при XSS admin bearer token з `sessionStorage`, а guest booking token з `localStorage` можуть бути викрадені.

Evidence:
- `public/js/admin-app.js:6`, `public/js/admin-app.js:115` читає/пише admin session у `sessionStorage`.
- `public/js/admin-app.js:98` додає `Authorization: Bearer ...`.
- `lib/server/shared.js:105-119` приймає bearer token і перевіряє admin role.
- `public/js/public-app.js:13`, `public/js/public-app.js:1159-1163`, `public/js/public-app.js:1206` працює з guest booking token у `localStorage`.

Поточний стан:
- `sessionStorage` краще за `localStorage` для admin, але все ще доступний JS.
- Guest token має високу ентропію (`crypto.randomBytes(24).toString('hex')` у `lib/server/bookings.js:397`), але localStorage робить його залежним від XSS безпеки.

Рекомендація:
- Для admin розглянути HttpOnly Secure SameSite cookie session або коротший TTL + rotation/revocation.
- Для guest panel оцінити TTL/expiration для `guest_token` і не показувати зайві персональні поля.

## Finding 5 - Medium - XSS Is Improved, But CSP And Browser-Level Verification Still Needed

Ризик: menu/review/booking/settings дані походять з DB/user input і часто рендеряться як HTML templates. Централізований sanitizer знижує ризик, але без CSP будь-який missed sink буде небезпечнішим.

Evidence:
- Пошук не знайшов прямого `innerHTML` / `insertAdjacentHTML` рендера поза sanitizer.
- `public/js/admin-legacy.js:1594-1625` і `public/js/public-legacy.js:1263-1299` містять sanitizer helpers.
- Єдині `template.innerHTML` - всередині sanitizer helpers (`admin-legacy.js:1620`, `public-legacy.js:1289`), не прямий рендер у live DOM.
- `tests/security-xss-sinks.test.cjs` перевіряє, що direct sinks відсутні, а payload-и `<img src=x onerror=alert(1)>`, `<script>alert(1)</script>`, `javascript:alert(1)` покриті escape/sanitizer правилами.

Класифікація sinks:
- Безпечніше/прийнятно: `safeSetHTML`/`safeAppendHTML` для static HTML або HTML templates після sanitizer.
- Сумнівно: sanitizer дозволяє частину static inline handlers, щоб не ламати legacy UI. Це сумісно з поточною логікою, але ускладнить строгий CSP без `'unsafe-inline'`.
- Небезпечних direct sinks після поточного пошуку не знайдено.

Рекомендація:
- Перед production виконати браузерну ручну перевірку payload-ів у назві/описі страви, категорії, ціні, імені гостя, телефоні/email, коментарі бронювання, тексті відгуку, відповіді на відгук і QR-меню.
- Додати CSP у report-only режим, потім посилювати.

## Finding 6 - Medium - Supabase RLS Exists In SQL, But Live State Must Be Verified

Ризик: server code використовує service role для API, тому live RLS важлива насамперед для прямого доступу через anon/authenticated Supabase clients і майбутніх змін.

Evidence:
- `supabase-schema.sql:142-148` вмикає RLS для `users`, `menu_items`, `bookings`, `app_settings`, `password_reset_tokens`, `reviews`, `review_replies`.
- Public menu select policy: `supabase-schema.sql:146-149`.
- Admin menu policies через `auth.jwt().app_metadata.role = admin`: `supabase-schema.sql:152-168`.
- Public approved reviews/replies select: `supabase-schema.sql:171-181`.
- Public booking insert: `supabase-schema.sql:184-187`.
- Password reset tokens revoked from anon/authenticated: `supabase-schema.sql:212-213`.

Ризик/увага:
- Server app має власну users table і власні session tokens, а RLS admin policies перевіряють Supabase Auth JWT `app_metadata`. Оскільки server writes ідуть через service role, це працює, але direct Supabase authenticated clients не будуть автоматично збігатися з custom users table без окремої інтеграції.
- Public `bookings insert with check (true)` прийнятний тільки якщо insert-only і немає select/update для anon. Live grants треба перевірити.

Рекомендація:
- У Supabase dashboard/SQL виконати перевірку enabled RLS та policies для всіх таблиць.
- Переконатися, що anon/authenticated не мають `select` на `bookings`, `users`, `app_settings`, `password_reset_tokens`.
- Перевірити Storage bucket policies для `menu-images`.

## Finding 7 - Medium - Public Registration Creates Guest Users

Ризик: endpoint дозволяє створювати guest акаунти. Якщо ресторану не потрібні public accounts, це зайва surface area.

Evidence:
- `lib/server/auth-register.js:17-47` приймає public `POST`, хешує пароль і створює `role: 'guest'`.
- Role не береться напряму з body, що добре.

Рекомендація:
- Підтвердити, що public registration потрібна.
- Якщо потрібна, додати rate limit/email verification.
- Якщо не потрібна, вимкнути endpoint або закрити feature flag після погодження бізнес-логіки.

## Finding 8 - Medium - Password Reset Request Has No Visible Rate Limit

Ризик: spam на email, token table growth, brute-force pressure на identifier.

Evidence:
- `lib/server/auth-me.js:65-114` створює reset token з TTL 15 хвилин і повертає generic response.
- Token генерується `crypto.randomBytes(32).toString('base64url')` і зберігається як SHA-256 hash, що добре.
- Rate limit/cleanup для repeated requests не видно.

Рекомендація:
- Додати request limit за IP + identifier.
- Додати cleanup старих/used reset tokens.

## Finding 9 - Low/Medium - Object Injection Warnings Mostly False Positive, Some Hardening Remains

Поточний lint:
- `npm run lint` і `npm run security:lint` проходять з 131 warnings, без errors.
- Основний тип warnings: `security/detect-object-injection`, `security/detect-non-literal-require`, `security/detect-non-literal-regexp`.

Оцінка:
- `lib/server/settings.js` використовує whitelist-like normalization (`DAY_KEYS`, known sections/fields). `input[day]` має constant whitelist keys, low risk.
- `lib/server/menu-write.js` `omitColumn(payload, column)` бере `column` з DB schema error, але payload формується через `pickMenuPayload`, тобто allowed fields обмежені. Low risk.
- `lib/server/bookings.js` schema fallback для missing columns має explicit switch whitelist, low risk.
- `lib/server/menu-assets.js` category labels normalizer проходить по known `CAT_LABELS`, low risk.
- Tests/local scripts warnings не є production risk, якщо не запускаються з untrusted input.

Рекомендація:
- Не робити механічні автофікси.
- Для production code поступово замінити dynamic object access на explicit maps/whitelists там, де ключ може прийти з URL/body/localStorage.

## Finding 10 - Low/Medium - Favorites Payload Is Not Strictly Validated

Ризик: authenticated user може зберегти довільний масив у `favorites`, потенційно великий або з не-UUID значеннями. Це не дає міжкористувацького доступу, бо update прив'язаний до `session.id`, але може створити шум/помилки.

Evidence:
- `lib/server/favorites.js:47-55` приймає `body.favorites`, якщо це масив, і записує в `users.favorites`.
- `lib/server/favorites.js:24-31` читає тільки user із `session.id`.

Рекомендація:
- Додати max length і UUID/string whitelist для IDs.

## Finding 11 - Low - External Security Tools Are Documented But Not Executed

Evidence:
- `security:secrets` запускає `node scripts/security-toolkit-help.cjs gitleaks`.
- `security:semgrep` запускає `node scripts/security-toolkit-help.cjs semgrep`.
- Обидві команди лише друкують Docker instructions.

Рекомендація:
- Запустити Gitleaks і Semgrep вручну через Docker за інструкціями з `SECURITY_CHECKLIST.md`.
- Не вставляти secret values у logs.

## Finding 12 - Low/Manual Review - Local Secret Hygiene

Evidence:
- `.env.local` існує і містить masked змінні: Supabase URL/anon key, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `VERCEL_OIDC_TOKEN`.
- `.gitignore` містить `.env`, `.env.local`, `.env*`, `.vercel`.
- Папка `paroli` містить файл `Новий текстовий документ.txt` довжиною 17 байт; вміст не читався у звіті.
- Поточна папка не є git repository, тому історію commit-ів перевірити не можна.

Рекомендація:
- Не комітити `.env.local`, `.vercel`, `paroli/**`.
- Перевірити `paroli/**` вручну і перенести секрети у password manager.
- Запустити Gitleaks на реальному git repository/history.

## Area Review

### Admin

Сильні сторони:
- Admin API mutations у меню/бронюваннях/відгуках/налаштуваннях проходять через `requireAdmin`.
- `publicUser` прибирає `password` з user response.
- Password hash через `bcryptjs`.

Ризики:
- Default credentials у UI/docs/SQL seed.
- Немає login rate limit.
- Token у `sessionStorage`.
- Session token TTL 7 днів, немає явної server-side revocation list.

### Guest Panel / Bookings

Сильні сторони:
- Guest panel використовує high-entropy `guest_token`.
- Guest response прибирає `admin_notes`.
- Guest edit має time lock і one-change pending flow.
- Email copy має rate limit раз на хвилину.

Ризики:
- Booking creation public і без видимого rate limit.
- Guest token у `localStorage`.
- Public booking insert policy у Supabase потребує live verification, що select/update для anon відсутні.

### Reviews

Сильні сторони:
- Public GET повертає approved reviews/replies.
- Public guest replies вимкнені (`403`).
- Admin approve/delete потребує `requireAdmin`.
- New public reviews створюються `pending`.

Ризики:
- Public review creation без видимого rate limit/captcha.
- Review/admin reply text треба додатково browser-test з XSS payloads.

### Menu / QR Menu

Сильні сторони:
- Public menu GET повертає обмежені columns.
- Admin menu writes protected by `requireAdmin`.
- Image upload перевіряє `.webp`, `image/webp` і WEBP signature.
- File paths slugified, random suffix.

Ризики:
- Public menu data рендериться через HTML template flow; sanitizer є, але CSP потрібен.
- Storage bucket public, треба окремо перевірити Supabase Storage policies.

### Settings

Сильні сторони:
- Public settings payload обмежений.
- Admin settings read/write protected для admin mode.
- Normalization обмежує структуру known fields.

Ризики:
- About/settings text може стати XSS vector, якщо sanitizer/CSP буде обійдено.

## Dependency And CI Status

Dependencies:
- Runtime: `@supabase/supabase-js`, `bcryptjs`.
- Dev: `eslint`, `eslint-plugin-security`, `eslint-plugin-no-unsanitized`, `globals`, `sharp`.
- `npm audit --audit-level=moderate`: 0 vulnerabilities.

CI:
- `.github/workflows/security-check.yml` запускає `npm ci`, build, lint, security audit, tests.
- `.github/dependabot.yml` налаштований weekly для npm minor/patch group.

GitHub ручні налаштування:
- Увімкнути Dependabot alerts/security updates у GitHub UI.
- Увімкнути Secret scanning/push protection, якщо доступно для репозиторію.
- Розглянути CodeQL для JavaScript.

## Production Blockers

Перед production треба виконати мінімум:
1. Прибрати/замінити default admin credentials у SQL seed, UI і docs.
2. Додати базові production security headers.
3. Додати rate limit для login, password reset request, booking create, review create.
4. Перевірити live Supabase RLS/grants/storage policies.
5. Запустити Gitleaks по git history.
6. Запустити OWASP ZAP baseline на deployed URL.
7. Ручно протестувати XSS payload-и в меню, бронюваннях, відгуках, admin replies і QR-меню.

## Manual Production Checklist

- Supabase `SUPABASE_SERVICE_ROLE_KEY`: тільки server env, ніколи у frontend.
- RLS policies: `users`, `bookings`, `app_settings`, `password_reset_tokens` не читаються anon/authenticated напряму.
- Admin access: default credentials відсутні, password changed, rate limit активний.
- Bookings: public create обмежений, guest token не відкриває чужі бронювання.
- Reviews: pending moderation працює, spam protection активний.
- QR menu: тільки public menu fields, XSS payloads не виконуються.
- Security headers: CSP, Referrer-Policy, X-Content-Type-Options, Permissions-Policy, frame-ancestors.
- Gitleaks: git history чистий або знайдені secrets rotated.
- OWASP ZAP baseline: немає High findings перед release.

