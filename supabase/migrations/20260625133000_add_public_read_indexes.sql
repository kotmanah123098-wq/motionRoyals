create index if not exists idx_menu_items_active_category_created_at
on public.menu_items (active, category, created_at);

create index if not exists idx_reviews_status_approved_at
on public.reviews (status, approved_at desc);
