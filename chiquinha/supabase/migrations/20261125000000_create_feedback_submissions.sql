create table if not exists public.feedbacks (
    id uuid primary key default gen_random_uuid(),
    rating smallint not null check (rating between 1 and 5),
    product_feedback text not null check (char_length(btrim(product_feedback)) between 1 and 2000),
    service_rating text not null check (service_rating in ('Excelente', 'Bom', 'Regular', 'Ruim')),
    improvement text not null default '' check (char_length(improvement) <= 2000),
    comment text not null default '' check (char_length(comment) <= 2000),
    created_at timestamptz not null default now()
);

alter table public.feedbacks enable row level security;
revoke all on table public.feedbacks from anon, authenticated;
grant insert on table public.feedbacks to service_role;
grant insert on table public.feedbacks to anon;

drop policy if exists "Allow anonymous feedback insert" on public.feedbacks;
create policy "Allow anonymous feedback insert"
on public.feedbacks
for insert
to anon
with check (
    rating between 1 and 5
    and char_length(btrim(product_feedback)) between 1 and 2000
    and service_rating in ('Excelente', 'Bom', 'Regular', 'Ruim')
    and char_length(improvement) <= 2000
    and char_length(comment) <= 2000
);
