-- Ajustes do advisor de desempenho:
--   - admins: auth.jwt() avaliado uma vez por consulta, não por linha;
--   - produtos: uma política de leitura só (pública menos pausados, ou admin vê tudo).
-- private.is_admin() passa a poder ser chamada por anon (sempre devolve false para anon); o schema
-- private não é exposto pela API, então ela continua fora do alcance de RPC.

drop policy "admins: ver a propria linha" on public.admins;
create policy "admins: ver a propria linha" on public.admins
  for select to authenticated
  using (email = (select lower(auth.jwt() ->> 'email')));

grant usage on schema private to anon;
grant execute on function private.is_admin() to anon;

drop policy "produtos: leitura publica (menos pausados)" on public.produtos;
drop policy "produtos: admin le tudo" on public.produtos;
create policy "produtos: leitura (publica menos pausados; admin ve tudo)" on public.produtos
  for select to anon, authenticated
  using (status <> 'pausado' or (select private.is_admin()));
