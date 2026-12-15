-- Catálogo organizado por categoria e status "sob encomenda" (produto mostrado no site, ainda sem
-- peça pronta nem foto real; o dono troca para "ativo" no gestor quando tiver a foto).
alter table public.produtos add column if not exists categoria text;
create index if not exists produtos_categoria_idx on public.produtos (categoria, ordem);

alter table public.produtos drop constraint if exists produtos_status_check;
alter table public.produtos add constraint produtos_status_check
  check (status in ('ativo', 'rascunho', 'esgotado', 'sob_encomenda', 'pausado'));
