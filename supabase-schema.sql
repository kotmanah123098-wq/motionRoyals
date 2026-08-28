create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  username text unique not null,
  password text not null,
  role text default 'guest' check (role in ('guest', 'admin')),
  phone text default '',
  favorites jsonb default '[]'::jsonb,
  created_at timestamp default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  ingredients text default '',
  price numeric not null,
  image_url text,
  category text,
  badge text default '',
  weight text default '',
  sort_order integer default 0,
  updated_at timestamp with time zone not null default now(),
  rating numeric(2,1) default 4.7 check (rating between 4.5 and 4.9),
  is_hit boolean default false,
  is_new boolean default false,
  active boolean default true,
  created_at timestamp default now()
);

alter table public.menu_items add column if not exists ingredients text default '';
alter table public.menu_items add column if not exists rating numeric(2,1) default 4.7 check (rating between 4.5 and 4.9);
alter table public.menu_items add column if not exists is_hit boolean default false;
alter table public.menu_items add column if not exists is_new boolean default false;
alter table public.menu_items add column if not exists active boolean default true;
alter table public.menu_items add column if not exists sort_order integer default 0;
alter table public.menu_items add column if not exists updated_at timestamp with time zone not null default now();
create index if not exists idx_menu_items_active_category_created_at
on public.menu_items (active, category, created_at);
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_menu_items_updated_at on public.menu_items;

create trigger trg_menu_items_updated_at
before update on public.menu_items
for each row
execute function public.set_updated_at();

create index if not exists idx_menu_items_active_category_sort
on public.menu_items (active, category, sort_order, created_at);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  guest_name text not null,
  guest_phone text not null,
  date date not null,
  time time not null,
  guests_count integer not null,
  booking_code text unique,
  guest_token text unique,
  occasion text default 'dinner',
  comment text default '',
  admin_notes text default '',
  status text default 'pending',
  pending_changes jsonb,
  changes_requested_at timestamp,
  confirmed_at timestamp,
  last_email_sent_at timestamp with time zone,
  telegram_user_id bigint,
  telegram_username text,
  updated_at timestamp default now(),
  created_at timestamp default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamp default now()
);

create table if not exists public.password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  token_hash text unique not null,
  expires_at timestamp with time zone not null,
  used_at timestamp with time zone,
  ip_address text default '',
  user_agent text default '',
  created_at timestamp with time zone default now()
);

create table if not exists public.guest_service_notes (
  id uuid primary key default gen_random_uuid(),
  normalized_phone text not null,
  note text not null,
  created_by uuid references public.users(id) on delete set null,
  created_by_label text default '',
  created_at timestamp with time zone default now()
);

alter table public.bookings add column if not exists confirmed_at timestamp;
alter table public.bookings add column if not exists booking_code text;
alter table public.bookings add column if not exists guest_token text;
alter table public.bookings add column if not exists occasion text default 'dinner';
alter table public.bookings add column if not exists admin_notes text default '';
alter table public.bookings add column if not exists pending_changes jsonb;
alter table public.bookings add column if not exists changes_requested_at timestamp;
alter table public.bookings add column if not exists last_email_sent_at timestamp with time zone;
alter table public.bookings add column if not exists telegram_user_id bigint;
alter table public.bookings add column if not exists telegram_username text;
alter table public.bookings add column if not exists updated_at timestamp default now();
create unique index if not exists bookings_booking_code_key
on public.bookings (booking_code)
where booking_code is not null;
create unique index if not exists bookings_guest_token_key
on public.bookings (guest_token)
where guest_token is not null;
create index if not exists bookings_last_email_sent_at_idx
on public.bookings (last_email_sent_at);
create index if not exists bookings_telegram_user_id_idx
on public.bookings (telegram_user_id)
where telegram_user_id is not null;
update public.bookings
set status = 'pending'
where status is null or status not in ('pending', 'confirmed', 'changes_pending');

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  author_name text not null,
  rating integer check (rating between 1 and 5),
  text text not null,
  status text default 'pending' check (status in ('pending', 'approved')),
  approved_at timestamp,
  created_at timestamp default now()
);

create table if not exists public.review_replies (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  parent_reply_id uuid references public.review_replies(id) on delete set null,
  author_type text not null check (author_type in ('admin', 'guest')),
  author_name text not null default 'Гість',
  text text not null,
  status text default 'pending' check (status in ('pending', 'approved')),
  approved_at timestamp,
  created_at timestamp default now()
);

alter table public.reviews add column if not exists status text default 'pending' check (status in ('pending', 'approved'));
alter table public.reviews add column if not exists approved_at timestamp;
update public.reviews
set status = 'approved',
    approved_at = coalesce(approved_at, created_at)
where approved_at is null and status = 'pending';

create index if not exists idx_reviews_status_approved_at
on public.reviews (status, approved_at desc);

create index if not exists review_replies_review_id_created_at_idx
on public.review_replies (review_id, created_at);

create index if not exists review_replies_status_created_at_idx
on public.review_replies (status, created_at);

alter table public.users enable row level security;
alter table public.menu_items enable row level security;
alter table public.bookings enable row level security;
alter table public.app_settings enable row level security;
alter table public.password_reset_tokens enable row level security;
alter table public.guest_service_notes enable row level security;
alter table public.reviews enable row level security;
alter table public.review_replies enable row level security;

drop policy if exists "Public can read menu" on public.menu_items;
create policy "Public can read menu"
on public.menu_items for select
to anon, authenticated
using (true);

drop policy if exists "Only admins can insert menu" on public.menu_items;
create policy "Only admins can insert menu"
on public.menu_items for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Only admins can update menu" on public.menu_items;
create policy "Only admins can update menu"
on public.menu_items for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Only admins can delete menu" on public.menu_items;
create policy "Only admins can delete menu"
on public.menu_items for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Public can read reviews" on public.reviews;
drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews"
on public.reviews for select
to anon, authenticated
using (status = 'approved');

drop policy if exists "Public can read approved review replies" on public.review_replies;
create policy "Public can read approved review replies"
on public.review_replies for select
to anon, authenticated
using (status = 'approved');

drop policy if exists "Public can create bookings" on public.bookings;
create policy "Public can create bookings"
on public.bookings for insert
to anon, authenticated
with check (true);

drop policy if exists "Authenticated can create reviews" on public.reviews;
create policy "Authenticated can create reviews"
on public.reviews for insert
to authenticated
with check (true);

drop policy if exists "Authenticated can create review replies" on public.review_replies;
create policy "Authenticated can create review replies"
on public.review_replies for insert
to authenticated
with check (author_type = 'guest' and status = 'pending');

grant usage on schema public to anon, authenticated, service_role;
grant select on public.menu_items to anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant select on public.review_replies to anon, authenticated;
grant insert on public.bookings to anon, authenticated;
grant insert on public.reviews to authenticated;
grant insert on public.review_replies to authenticated;
grant select, insert, update, delete on public.bookings to service_role;
grant select, insert, update on public.app_settings to service_role;
grant select, insert, update, delete on public.guest_service_notes to service_role;
grant select, insert, update, delete on public.review_replies to service_role;
revoke all on public.password_reset_tokens from anon, authenticated;
revoke all on public.guest_service_notes from anon, authenticated;
grant select, insert, update, delete on public.password_reset_tokens to service_role;

create index if not exists password_reset_tokens_user_id_idx
on public.password_reset_tokens (user_id);

create index if not exists password_reset_tokens_expires_at_idx
on public.password_reset_tokens (expires_at);

create index if not exists password_reset_tokens_unused_idx
on public.password_reset_tokens (token_hash, expires_at)
where used_at is null;

create index if not exists guest_service_notes_phone_created_at_idx
on public.guest_service_notes (normalized_phone, created_at desc);

insert into public.app_settings (key, value, updated_at)
values (
  'restaurant',
  $${
    "about": {
      "kicker": "ПРО НАС",
      "title": "Royals Resto: історія вогню і гостинності",
      "intro": "Наша історія почалася з простого бажання: створити у Кольчино місце, куди приходять не лише по вечерю, а по відчуття теплого вечора, живого вогню і щирої закарпатської гостинності.",
      "quote": "Ми будуємо ресторан навколо трьох речей: чесного продукту, відкритого вогню і сервісу, що памʼятає гостя.",
      "chapters": [
        {
          "mark": "Ідея",
          "title": "Місце, де вечеря має характер",
          "text": "Royals Resto виріс із любові до закарпатського столу: щедрого, теплого, неквапного. Ми хотіли зберегти цю душу, але подати її у преміальному форматі, з точністю сервісу і красивою подачею."
        },
        {
          "mark": "Вогонь",
          "title": "Кухня, що починається з жару дров",
          "text": "У центрі нашої кухні відкритий вогонь, мангал і вертел. Мʼясо, риба й овочі проходять через живий жар, набирають аромат диму і залишаються чесними на смак, без зайвих прикрас."
        },
        {
          "mark": "Гості",
          "title": "Гостинність, яку хочеться повторити",
          "text": "Ми памʼятаємо, що ресторан складається не тільки зі страв. Важливі світло, тиша між розмовами, уважний офіціант, келих вина вчасно і відчуття, що на вас чекали."
        }
      ],
      "values": [
        {
          "title": "Живий вогонь",
          "text": "Мангал і вертел задають смак, аромат і ритм кухні щодня."
        },
        {
          "title": "Закарпатський продукт",
          "text": "Працюємо з локальними смаками: сирами, травами, грибами, мʼясом і сезонними овочами."
        },
        {
          "title": "Преміальна простота",
          "text": "Без показної розкоші. Тільки тепла атмосфера, точна подача і якість у деталях."
        }
      ],
      "images": [
        {
          "key": "hero",
          "src": "images/about/royals-fire-chef-craft.webp",
          "alt": "Ремесло відкритого вогню Royals Resto",
          "caption": "Живий вогонь, вертел і руки кухаря показують нашу головну чесність: смак народжується поруч із жаром, а не в декораціях."
        },
        {
          "key": "table",
          "src": "images/about/royals-zakarpattia-table.webp",
          "alt": "Закарпатський стіл Royals Resto",
          "caption": "Закарпатський стіл для нас — це сир, дим, лісові гриби, темний хліб і келих вина у теплій тиші."
        },
        {
          "key": "wine",
          "src": "images/about/royals-wine-meat-evening.webp",
          "alt": "Вино і мʼясо Royals Resto",
          "caption": "Вино, мʼясо, сир і темний виноград збирають вечір у теплу, глибоку композицію."
        },
        {
          "key": "cheese",
          "src": "images/about/royals-local-cheese-bread.webp",
          "alt": "Сир, хліб і гриби Royals Resto",
          "caption": "Сир, темний хліб, гриби й трави тримають звʼязок з локальним продуктом Закарпаття."
        },
        {
          "key": "rotisserie",
          "src": "images/about/royals-rotisserie-fire.webp",
          "alt": "Вертел Royals Resto",
          "caption": "Вертел над жаром показує головний ритм кухні: час, дим і терпіння."
        },
        {
          "key": "fish",
          "src": "images/about/royals-trout-fire-herbs.webp",
          "alt": "Риба з травами Royals Resto",
          "caption": "Риба з травами, лимоном і жаром додає історії легший, чистий смак."
        }
      ],
      "imageStories": [
        {
          "key": "hero",
          "title": "Живий вогонь",
          "text": "У Royals Resto вогонь не декорація, а початок смаку. Саме біля жару страва набирає аромат диму, глибину і ту чесність, яку неможливо замінити технікою."
        },
        {
          "key": "table",
          "title": "Закарпатський стіл",
          "text": "Сир, гриби, хліб, копчене мʼясо і келих вина створюють наш настрій гостинності: щедрий, теплий, неквапний і дуже близький до локальної традиції."
        },
        {
          "key": "wine",
          "title": "Вечір для розмов",
          "text": "Коли на столі зʼявляються вино, мʼясо, сир і темний виноград, вечеря переходить у довгу розмову. Ми будуємо такі моменти навколо деталей, світла і спокійного сервісу."
        },
        {
          "key": "cheese",
          "title": "Локальний продукт",
          "text": "Темний хліб, сир, гриби, часник і трави нагадують, що преміальність починається не з показної розкоші, а з продукту, який має походження, сезон і характер."
        },
        {
          "key": "rotisserie",
          "title": "Вертел і терпіння",
          "text": "Вертел вимагає часу: мʼясо повільно проходить через жар, жир, дим і трави. У цьому ритмі народжується смак, який не можна пришвидшити."
        },
        {
          "key": "fish",
          "title": "Риба і трави",
          "text": "Риба з лимоном, травами й овочами дає кухні легшу грань. Вона зберігає той самий принцип Royals Resto: чистий продукт, живий жар і точна подача."
        }
      ]
    }
  }$$::jsonb,
  now()
)
on conflict (key) do update
set value = coalesce(public.app_settings.value, '{}'::jsonb) || excluded.value,
    updated_at = now();

-- Production admin accounts must be created manually with a unique email
-- and strong password. Do not store ready-to-use admin credentials in SQL.

-- Seed or refresh the full 77-item menu with:
--   npm run seed:menu
