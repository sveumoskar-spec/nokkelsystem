-- =============================================================
-- Cetho Nøkkelregister - Supabase database-oppsett
-- Kjør dette i Supabase SQL Editor (app.supabase.com)
-- =============================================================

-- Eiendommer
create table if not exists properties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  created_at timestamptz default now()
);

-- Nøkler
create table if not exists keys (
  id uuid primary key default gen_random_uuid(),
  key_number text not null unique,
  property_id uuid references properties(id) on delete set null,
  lock_area text not null,
  total_copies int not null default 1,
  copies_available int not null default 1,
  status text not null default 'available' check (status in ('available', 'loaned')),
  created_at timestamptz default now()
);

-- Leietakere
create table if not exists tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  unit text,
  property_id uuid references properties(id) on delete set null,
  phone text,
  email text,
  created_at timestamptz default now()
);

-- Utlån
create table if not exists key_loans (
  id uuid primary key default gen_random_uuid(),
  key_id uuid references keys(id) on delete cascade,
  tenant_id uuid references tenants(id) on delete set null,
  loaned_at timestamptz not null default now(),
  returned_at timestamptz,
  loaned_by text,
  signature_image text,
  notes text,
  created_at timestamptz default now()
);

-- Indekser
create index if not exists idx_keys_property on keys(property_id);
create index if not exists idx_loans_key on key_loans(key_id);
create index if not exists idx_loans_tenant on key_loans(tenant_id);
create index if not exists idx_loans_returned on key_loans(returned_at);

-- Funksjon: reduser kopier ved utlån
create or replace function decrement_copies(key_id uuid)
returns void language plpgsql as $$
begin
  update keys
  set
    copies_available = greatest(copies_available - 1, 0),
    status = case when copies_available - 1 <= 0 then 'loaned' else 'available' end
  where id = key_id;
end;
$$;

-- Funksjon: øk kopier ved innlevering
create or replace function increment_copies(key_id uuid)
returns void language plpgsql as $$
begin
  update keys
  set
    copies_available = least(copies_available + 1, total_copies),
    status = 'available'
  where id = key_id;
end;
$$;

-- Row Level Security (RLS) - alle innloggede brukere har tilgang
alter table properties enable row level security;
alter table keys enable row level security;
alter table tenants enable row level security;
alter table key_loans enable row level security;

create policy "Innloggede brukere kan lese properties" on properties for select using (auth.role() = 'authenticated');
create policy "Innloggede brukere kan skrive properties" on properties for all using (auth.role() = 'authenticated');

create policy "Innloggede brukere kan lese keys" on keys for select using (auth.role() = 'authenticated');
create policy "Innloggede brukere kan skrive keys" on keys for all using (auth.role() = 'authenticated');

create policy "Innloggede brukere kan lese tenants" on tenants for select using (auth.role() = 'authenticated');
create policy "Innloggede brukere kan skrive tenants" on tenants for all using (auth.role() = 'authenticated');

create policy "Innloggede brukere kan lese key_loans" on key_loans for select using (auth.role() = 'authenticated');
create policy "Innloggede brukere kan skrive key_loans" on key_loans for all using (auth.role() = 'authenticated');
