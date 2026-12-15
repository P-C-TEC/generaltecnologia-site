-- P&C TEC 3D: catálogo de produtos (projeto Supabase pc-tec-3d, ref wxhbcgqnscrxkntrpoyb).
-- Aplicada pelo conector do Supabase; esta cópia fica no repositório como registro.
--
-- Quem lê e quem escreve:
--   - qualquer pessoa (anon) lê os produtos que não estão "pausado". Rascunho também aparece:
--     é como o catálogo já está publicado (7 dos 8 produtos ainda são rascunho). Para tirar um
--     produto do site, o status é "pausado";
--   - escrever (produtos e fotos) só quem entrou com o link mágico E tem o e-mail na tabela
--     admins. A tabela admins só é alterada pelo painel do Supabase (SQL), nunca pelo site.

create schema if not exists private;

-- ---------- admins (allowlist por e-mail) ----------
create table public.admins (
  email text primary key check (email = lower(email) and position('@' in email) > 1),
  criado_em timestamptz not null default now()
);
alter table public.admins enable row level security;

-- Cada pessoa logada só enxerga a própria linha (o painel usa isso para saber se tem acesso)
create policy "admins: ver a propria linha" on public.admins
  for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));

-- is_admin() fica num schema fora da API: não pode ser chamado por RPC
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- ---------- produtos ----------
create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome text not null check (length(trim(nome)) > 0),
  descricao text not null default '',
  preco numeric(10, 2) check (preco is null or preco >= 0),        -- null = "Sob consulta"
  status text not null default 'rascunho'
    check (status in ('ativo', 'rascunho', 'esgotado', 'pausado')),
  ordem integer not null default 0,
  linha text,
  cores text[] not null default '{}',
  variacoes text[] not null default '{}',
  personalizacao text[] not null default '{}',
  medidas_texto text,
  material text,
  credito text,                                                      -- licença/crédito público (CC BY)
  -- [{ "caminho": "produtos/<slug>/<arquivo>.webp" ou "/3d/catalogo/<arquivo>.webp",
  --    "legenda": "...", "tipo": "foto|previa|simulacao", "largura": 1200, "altura": 900 }]
  fotos jsonb not null default '[]'::jsonb check (jsonb_typeof(fotos) = 'array'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index produtos_ordem_idx on public.produtos (ordem, nome);
alter table public.produtos enable row level security;

create policy "produtos: leitura publica (menos pausados)" on public.produtos
  for select to anon, authenticated
  using (status <> 'pausado');

create policy "produtos: admin le tudo" on public.produtos
  for select to authenticated
  using ((select private.is_admin()));

create policy "produtos: admin inclui" on public.produtos
  for insert to authenticated
  with check ((select private.is_admin()));

create policy "produtos: admin altera" on public.produtos
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "produtos: admin remove" on public.produtos
  for delete to authenticated
  using ((select private.is_admin()));

create or replace function private.tocar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;
create trigger produtos_atualizado_em
  before update on public.produtos
  for each row execute function private.tocar_atualizado_em();

-- Permissões explícitas (o RLS acima decide as linhas)
revoke all on public.produtos, public.admins from anon, authenticated;
grant select on public.produtos to anon, authenticated;
grant insert, update, delete on public.produtos to authenticated;
grant select on public.admins to authenticated;

-- ---------- fotos: bucket público "produtos" ----------
-- Público para ler pela URL pública. Não há política de SELECT para anon: ninguém lista o bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produtos', 'produtos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "fotos produtos: admin ve" on storage.objects
  for select to authenticated
  using (bucket_id = 'produtos' and (select private.is_admin()));

create policy "fotos produtos: admin envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'produtos' and (select private.is_admin()));

create policy "fotos produtos: admin altera" on storage.objects
  for update to authenticated
  using (bucket_id = 'produtos' and (select private.is_admin()))
  with check (bucket_id = 'produtos' and (select private.is_admin()));

create policy "fotos produtos: admin remove" on storage.objects
  for delete to authenticated
  using (bucket_id = 'produtos' and (select private.is_admin()));
