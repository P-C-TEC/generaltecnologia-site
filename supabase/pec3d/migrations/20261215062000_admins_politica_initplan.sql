-- O advisor só reconhece auth.jwt() avaliado uma vez quando a chamada inteira está no (select ...).
drop policy "admins: ver a propria linha" on public.admins;
create policy "admins: ver a propria linha" on public.admins
  for select to authenticated
  using (email = lower((select auth.jwt()) ->> 'email'));
