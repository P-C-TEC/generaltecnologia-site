-- Embalagens: cadastradas uma vez no gestor, com tamanho, peso e preço, e ligadas às peças. O cliente
-- escolhe na compra, e o frete sai da embalagem escolhida + o peso das peças.
-- Aplicar ANTES de publicar o código. As colunas caixa_* de produtos continuam até o código antigo
-- sair do ar; depois não são mais lidas.

create table public.embalagens (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) between 1 and 60),
  descricao text not null default '' check (length(descricao) <= 200),
  preco numeric(10, 2) not null default 0 check (preco >= 0),          -- por embalagem; 0 = sem custo
  comprimento_cm integer not null check (comprimento_cm between 1 and 100),
  largura_cm integer not null check (largura_cm between 1 and 100),
  altura_cm integer not null check (altura_cm between 1 and 100),
  peso_g integer not null check (peso_g between 0 and 10000),           -- vazia
  foto text check (length(foto) <= 200),                                -- caminho no bucket produtos
  ativa boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now()
);
alter table public.embalagens enable row level security;

create policy "embalagens: leitura (publica so ativas; admin ve tudo)" on public.embalagens
  for select to anon, authenticated using (ativa or (select private.is_admin()));
create policy "embalagens: admin inclui" on public.embalagens
  for insert to authenticated with check ((select private.is_admin()));
create policy "embalagens: admin altera" on public.embalagens
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- Sem apagar pelo gestor: embalagem que saiu de uso fica desativada.
revoke all on public.embalagens from anon, authenticated;
grant select on public.embalagens to anon, authenticated;
grant insert, update on public.embalagens to authenticated;

-- A ligação fica na peça: [{"id": "<embalagem>", "cabem": 1}], com quantas unidades cabem em cada.
alter table public.produtos
  add column embalagens jsonb not null default '[]'::jsonb check (jsonb_typeof(embalagens) = 'array');
comment on column public.produtos.peso_g is 'Peso de uma peça sozinha, sem a embalagem, em gramas';

-- O que já está à venda continua: a caixa que estava na peça vira a embalagem padrão.
with padrao as (
  insert into public.embalagens (nome, descricao, preco, comprimento_cm, largura_cm, altura_cm, peso_g, ordem)
  values ('Embalagem padrão', 'Caixa simples, bem protegida.', 0, 16, 11, 8, 62, 10)
  returning id
)
update public.produtos set embalagens = jsonb_build_array(jsonb_build_object('id', padrao.id, 'cabem', 1))
from padrao where vende_online;

alter table public.produtos drop constraint produtos_vende_online_completo;
alter table public.produtos add constraint produtos_vende_online_completo check (
  not vende_online or (coalesce(preco, 0) >= 1 and peso_g is not null and jsonb_array_length(embalagens) > 0)
);

alter table public.pedidos add column embalagem text not null default '';
