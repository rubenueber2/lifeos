-- Exclusão de conta pelo próprio usuário (direito de eliminação da LGPD).
-- Rode uma vez no SQL Editor do Supabase. Apaga o login e, em cascata, todos os dados da pessoa.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from public.goals      where user_id = auth.uid();
  delete from public.categories where user_id = auth.uid();
  delete from public.plans      where user_id = auth.uid();
  delete from auth.users        where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
