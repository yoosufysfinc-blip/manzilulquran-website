-- =====================================================================
-- DEMO · step 1 (2026-12-09)
--   1. Batch ID first in chat lists (admin / teacher); students still see the batch name
--   2. A batch's chat settings are read/changed from the batch itself: clsdemo_chat_a bget / bset
--   3. Live: calendars of every active batch in one call (clsdemo_batch_cals)
--   4. Emergency sub = cover: a "Substitute" mark with a teacher in the attendance keeps the
--      cover record (clsdemo_tsubs) in step, so the substitute's profile shows it either way
-- =====================================================================

-- 1 · titles ---------------------------------------------------------
create or replace function public.clsdemo_cx_list(p_role text, p_tid text default null, p_sid text default null,
                                                  p_kind text default null, p_ref text default null)
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'k', a.kind, 'ref', a.ref, 'on', a.chat_on, 'tid', a.tid, 'sids', to_jsonb(a.sids),
           'ti', case
                   when a.kind = 'batch' and p_role = 's' then a.bname
                   when a.kind = 'batch' then a.ref
                   when p_role = 's' then a.tname
                   else a.sname end,
           'su', case
                   when a.kind = 'batch' and p_role = 's' then 'Batch group'
                   when a.kind = 'batch' and p_role = 'a' then concat_ws(' · ', nullif(a.bname, ''), nullif(a.tname, ''))
                   when a.kind = 'batch' then a.bname
                   when p_role = 'a' then concat_ws(' · ', nullif(a.course, ''), nullif(a.tname, ''))
                   else a.course end)), '[]'::jsonb)
    from public.clsdemo_cx_all() a
   where case p_role
           when 'a' then true
           when 't' then a.tid = p_tid and a.chat_on
           else p_sid = any(a.sids) and a.chat_on end
     and (p_kind is null or a.kind = p_kind)
     and (p_ref is null or a.ref = p_ref)
$$;

-- 2 · the batch's own chat settings ------------------------------------
create or replace function public.clsdemo_chat_a(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb; v_c public.clsdemo_chat_convo; a text := coalesce(p->>'action', '');
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then return public.clsdemo_cx_err('Not signed in as an admin'); end if;
  -- bget / bset: by Batch ID, from the batch sheet (the row is made the first time)
  if a in ('bget', 'bset') then
    if not exists (select 1 from public.clsdemo_batches where not deleted and data->>'Batch ID' = coalesce(p->>'ref', '')) then
      return public.clsdemo_cx_err('no_batch');
    end if;
    insert into public.clsdemo_chat_convo (kind, ref) values ('batch', p->>'ref') on conflict (kind, ref) do nothing;
    select * into v_c from public.clsdemo_chat_convo where kind = 'batch' and ref = p->>'ref';
    if a = 'bget' then
      return jsonb_build_object('result', 'success', 'c', v_c.id, 'on', v_c.chat_on, 'as', v_c.all_send);
    end if;
    p := (p - 'ref') || jsonb_build_object('action', 'set', 'c', v_c.id);
  end if;
  r := public.clsdemo_cx_run('a', 'Admin', 'a', coalesce(public.clsdemo_t_claims()->>'email', ''),
                             public.clsdemo_cx_list('a'), coalesce(p, '{}'::jsonb));
  if a = 'inbox' and r->>'result' = 'success' then
    r := r || jsonb_build_object('art', 'mqa-' || (select v from public.clsdemo_chat_cfg where k = 'admin_rt'));
  end if;
  return r;
end $$;
revoke all on function public.clsdemo_chat_a(jsonb) from public, anon;
grant execute on function public.clsdemo_chat_a(jsonb) to authenticated;

-- 3 · Live: every active batch's calendars in one call -------------------
create or replace function public.clsdemo_batch_cals(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then return public.clsdemo_cx_err('Not signed in as an admin'); end if;
  return jsonb_build_object('result', 'success', 'cals', coalesce((
    select jsonb_object_agg(b.data->>'Batch ID',
             case when cls_util_int(b.data->'Model') >= 2 then public.clsdemo_b_cals(b.data)
                  else public.clsdemo_calendars_for(b.data->>'Batch ID') end)
      from public.clsdemo_batches b
     where not b.deleted and coalesce(nullif(b.data->>'Status', ''), 'Active') = 'Active'), '{}'::jsonb));
end $$;
revoke all on function public.clsdemo_batch_cals(jsonb) from public, anon;
grant execute on function public.clsdemo_batch_cals(jsonb) to authenticated;

-- 4 · emergency sub = cover ------------------------------------------------
-- A planned cover for that class and day takes the teacher who really came; with no cover,
-- one is kept "From attendance". Changing the mark away from Substitute drops only those.
create or replace function public.clsdemo_att_cover_sync() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  pid text := new.data->>'planId'; dt date; sub text := nullif(trim(coalesce(new.data->>'takenBy', '')), '');
  is_sub boolean := coalesce(new.data->>'status', '') = 'Substitute' and not coalesce(new.deleted, false);
begin
  if tg_op = 'UPDATE' and old.data is not distinct from new.data and old.deleted is not distinct from new.deleted then return null; end if;
  if coalesce(new.data->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' then dt := (new.data->>'date')::date; end if;
  if pid is null or dt is null then return null; end if;
  if is_sub and sub is not null then
    update public.clsdemo_tsubs set sub_id = sub, updated_at = now()
     where plan_id = pid and sdate = dt and status = 'planned' and sub_id is distinct from sub;
    if not exists (select 1 from public.clsdemo_tsubs where plan_id = pid and sdate = dt and status = 'planned') then
      insert into public.clsdemo_tsubs (plan_id, sdate, teacher_id, sub_id, status, note)
      values (pid, dt, coalesce(new.data->>'teacherId', ''), sub, 'planned', 'From attendance');
    end if;
  else
    update public.clsdemo_tsubs set status = 'cancelled', updated_at = now()
     where plan_id = pid and sdate = dt and status = 'planned' and note = 'From attendance';
  end if;
  return null;
end $$;
revoke all on function public.clsdemo_att_cover_sync() from public, anon, authenticated;
drop trigger if exists clsdemo_att_cover on public.clsdemo_att;
create trigger clsdemo_att_cover after insert or update on public.clsdemo_att
  for each row execute function public.clsdemo_att_cover_sync();

-- substitutes already marked (last 60 days) get their record now
insert into public.clsdemo_tsubs (plan_id, sdate, teacher_id, sub_id, status, note)
select a.data->>'planId', (a.data->>'date')::date, coalesce(a.data->>'teacherId', ''), a.data->>'takenBy', 'planned', 'From attendance'
  from public.clsdemo_att a
 where not coalesce(a.deleted, false) and a.data->>'status' = 'Substitute' and coalesce(a.data->>'takenBy', '') <> ''
   and coalesce(a.data->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' and (a.data->>'date')::date >= current_date - 60
   and not exists (select 1 from public.clsdemo_tsubs x where x.plan_id = a.data->>'planId' and x.sdate = (a.data->>'date')::date and x.status = 'planned');
