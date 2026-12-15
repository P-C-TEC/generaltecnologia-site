-- Gestor com dois fatores: além do link mágico (1º fator), quem escreve precisa ter confirmado o
-- código do app autenticador (TOTP) nesta sessão. O Supabase marca isso no token como aal2.
-- Sem aal2, is_admin() é falso: a pessoa entra, mas não lê os pausados nem grava produto ou foto.
-- A linha da própria pessoa em admins continua legível com aal1 (o gestor usa para saber se deve
-- pedir o segundo fator ou mostrar "Sem acesso").
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (
       select 1 from public.admins a
       where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
     );
$$;
