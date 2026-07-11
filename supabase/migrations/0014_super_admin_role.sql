-- 0014_super_admin_role.sql
-- Introduce a three-tier role model: super_admin > admin > user.
--   • super_admin: the only role that can create/delete users and change roles
--   • admin: full access to everything except user management
--   • user: can only create product requests
--
-- is_admin() now returns true for BOTH admin and super_admin, so every existing
-- admin-gated RLS policy keeps working for super_admins too. Role changes are
-- restricted to super_admins via the guard trigger.

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('super_admin','admin','user'));

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','super_admin'));
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin');
$$;

-- Only super admins may change a user's role (service-role / SQL bypasses).
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_super_admin() then
    raise exception 'Only super admins can change user roles';
  end if;
  return new;
end;
$$;

-- Promote the current primary admin to super_admin so there is always one.
update public.profiles set role = 'super_admin' where email = 'dpatino@arquiluz.com';
