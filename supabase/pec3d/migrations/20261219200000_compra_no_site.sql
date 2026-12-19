-- Compra no próprio site: dados da embalagem em cada produto e a tabela de pedidos.
-- Aplicar ANTES de publicar o código (o catálogo passa a ler a coluna vende_online).

-- ---------- produtos: o que a compra online precisa ----------
alter table public.produtos
  add column if not exists vende_online boolean not null default false,
  add column if not exists peso_g integer check (peso_g between 1 and 30000),
  add column if not exists caixa_comprimento_cm integer check (caixa_comprimento_cm between 1 and 100),
  add column if not exists caixa_largura_cm integer check (caixa_largura_cm between 1 and 100),
  add column if not exists caixa_altura_cm integer check (caixa_altura_cm between 1 and 100),
  add column if not exists dias_producao integer not null default 3 check (dias_producao between 0 and 60);
comment on column public.produtos.peso_g is 'Peso de uma unidade já embalada, em gramas';

-- Ligar a compra online sem preço ou sem medidas deixaria o cliente parado no frete.
-- (coalesce: num check, "null" passaria como se estivesse certo)
alter table public.produtos add constraint produtos_vende_online_completo check (
  not vende_online
  or (coalesce(preco, 0) >= 1 and peso_g is not null and caixa_comprimento_cm is not null
      and caixa_largura_cm is not null and caixa_altura_cm is not null)
);

-- ---------- pedidos ----------
-- Quem grava é só o servidor do site (chave secreta). O gestor lê e muda a situação, com 2º fator.
-- Valores em centavos, para a conta bater com a do meio de pagamento.
create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity (start with 1001) unique,
  situacao text not null default 'aguardando'
    check (situacao in ('aguardando', 'pago', 'em_producao', 'enviado', 'entregue', 'cancelado')),
  itens jsonb not null check (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) > 0),
  personalizacao text not null default '',
  cliente jsonb not null,      -- nome, email, telefone, cpf
  endereco jsonb,              -- null na retirada
  frete jsonb not null,        -- id, nome, prazo
  valor_itens integer not null check (valor_itens > 0),
  valor_frete integer not null check (valor_frete >= 0),
  valor_total integer not null check (valor_total = valor_itens + valor_frete),
  pagamento jsonb,             -- o que o meio de pagamento confirmou
  pago_em timestamptz,
  rastreio text check (length(rastreio) <= 60),
  criado_em timestamptz not null default now()
);
create index pedidos_criado_em_idx on public.pedidos (criado_em desc);
alter table public.pedidos enable row level security;

create policy "pedidos: admin le" on public.pedidos
  for select to authenticated using ((select private.is_admin()));
create policy "pedidos: admin muda a situacao" on public.pedidos
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

revoke all on public.pedidos from anon, authenticated;
grant select on public.pedidos to authenticated;
grant update (situacao, rastreio) on public.pedidos to authenticated;
grant select, insert, update, delete on public.pedidos to service_role;

-- Quem desistiu antes de pagar não vira cadastro: some em 30 dias.
create extension if not exists pg_cron;
select cron.schedule('apagar-pedidos-nao-pagos', '20 6 * * *',
  $$delete from public.pedidos where pago_em is null and criado_em < now() - interval '30 days'$$);
