-- 0015_admin_can_change_roles.sql
-- Admins (not only super admins) may change user roles. The single exception:
-- granting or modifying the super_admin role stays exclusive to super admins,
-- so admins can never mint another super admin (and thus never gain the ability
-- to create users, which remains super-admin-only).

create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    if not public.is_admin() then
      raise exception 'Only admins can change user roles';
    end if;
    -- Only super admins may grant or modify the super_admin role.
    if (new.role = 'super_admin' or old.role = 'super_admin') and not public.is_super_admin() then
      raise exception 'Only super admins can manage the super_admin role';
    end if;
  end if;
  return new;
end;
$$;
