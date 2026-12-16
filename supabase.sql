create table perfiles(user_id uuid primary key references auth.users on delete cascade,
  rol text not null check(rol in('admin','inventario','vendedor','consulta')));
create table docs(coll text check(coll in('productos','ops','gastos')), id text, data jsonb not null, primary key(coll,id));
create table auditoria(n bigserial primary key, fecha timestamptz default now(), usuario uuid, coll text, id text, antes jsonb, despues jsonb);

create function rol() returns text language sql stable security definer set search_path=public as
$$ select rol from perfiles where user_id=auth.uid() $$;

create function puede(c text,d jsonb) returns boolean language sql stable as $$
 select coalesce(case rol() when 'admin' then true
  when 'inventario' then c='productos' or (c='ops' and d->>'tipo' in('compra','ajuste'))
  when 'vendedor' then c='ops' and d->>'tipo'='venta' else false end,false) $$;

alter table perfiles enable row level security;
alter table docs enable row level security;
alter table auditoria enable row level security;
create policy p on perfiles for select using(user_id=auth.uid());
create policy leer on docs for select using(rol() is not null and (coll<>'gastos' or rol() in('admin','consulta')));
create policy crear on docs for insert with check(puede(coll,data));
create policy editar on docs for update using(puede(coll,data)) with check(puede(coll,data));
create policy ver_log on auditoria for select using(rol()='admin');
revoke all on docs,perfiles,auditoria from anon,authenticated;
grant select,insert,update on docs to authenticated;
grant select on perfiles,auditoria to authenticated;

create function merge_doc(c text,i text,patch jsonb) returns void language plpgsql as $$
begin update docs set data=data||patch where coll=c and id=i;
 if not found then raise exception 'Sin permiso o registro inexistente'; end if; end $$;

-- Bitácora y bloqueo de existencias negativas (en el servidor)
create function controlar() returns trigger language plpgsql security definer set search_path=public as $$
declare p text; s numeric;
begin
 insert into auditoria(usuario,coll,id,antes,despues)
  values(auth.uid(),new.coll,new.id,case when tg_op='UPDATE' then old.data end,new.data);
 if new.coll='ops' then
  perform pg_advisory_xact_lock(1);
  for p in select distinct l->>'id' from jsonb_array_elements(new.data->'lineas') l loop
   select coalesce(sum((l->>'cant')::numeric*case when d.data->>'tipo'='venta' then -1 else 1 end),0) into s
   from docs d, jsonb_array_elements(d.data->'lineas') l
   where d.coll='ops' and l->>'id'=p and coalesce(d.data->>'estado','')<>'Anulado'
    and not (d.data->>'tipo'='compra' and d.data->>'estado' is distinct from 'Recibida');
   if s<0 then raise exception 'Existencias insuficientes de %',p; end if;
  end loop;
 end if;
 return new;
end $$;
create trigger controlar after insert or update on docs for each row execute function controlar();
