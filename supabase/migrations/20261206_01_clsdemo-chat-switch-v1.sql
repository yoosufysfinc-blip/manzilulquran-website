-- =====================================================================
--  clsdemo-chat-switch-v1.sql  ·  DEMO admin class sheet (prefix clsdemo_)  ·  2026-12-06
--
--  CHAT PER STUDENT. Chat is OFF for every class until the admin switches it on
--  (demo admin → a student → Class → Access → Chat). While it is off:
--    · the teacher page shows no Chat tab, no unread count and no "In chat" invite for that student
--    · the student's class sheet shows no Chat tab
--  The teacher-level chat permission still applies on top of this.
--  Pages: teachers-admin/focus (admin), chatgate.v1.js (teacher page), chat-student.v3.js (student sheet).
--
--  Only NEW objects are made: one table and four functions. No existing table,
--  function or trigger is changed. Safe to run again. UNDO is at the end.
--  Run in Supabase → SQL Editor, in the project of the demo class sheet.
-- =====================================================================

do $$
begin
  if to_regprocedure('public.clsdemo_t_is_admin()') is null then
    raise exception 'clsdemo_t_is_admin() is missing — run the teacher SQL (clsdemo-teachers-v1.sql) first';
  end if;
  if to_regclass('public.clsdemo_plans') is null then
    raise exception 'clsdemo_plans is missing — this is not the demo class sheet project';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1 · the switch, one row per class (plan). No row = off.
-- ---------------------------------------------------------------------
create table if not exists public.clsdemo_chatflags (
  plan_id  text primary key,
  chat_on  boolean not null default false,
  set_by   text,
  set_at   timestamptz not null default now()
);
alter table public.clsdemo_chatflags enable row level security;
revoke all on public.clsdemo_chatflags from anon, authenticated;
-- no policies on purpose: it is read and written only through the functions below

-- ---------------------------------------------------------------------
-- 2 · ADMIN: list the classes with chat on · switch one on or off
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_chat_list(p jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then
    return jsonb_build_object('result','error','error','Not signed in as an admin');
  end if;
  select coalesce(jsonb_object_agg(plan_id, true), '{}'::jsonb) into v
    from public.clsdemo_chatflags where chat_on;
  return jsonb_build_object('result','success','on', v);
end $$;

create or replace function public.clsdemo_chat_set(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_plan text    := coalesce(p->>'planId', '');
  v_on   boolean := coalesce((p->>'on')::boolean, false);
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then
    return jsonb_build_object('result','error','error','Not signed in as an admin');
  end if;
  if v_plan = '' then
    return jsonb_build_object('result','error','error','No class given');
  end if;
  if not exists (select 1 from public.clsdemo_plans where id = v_plan) then
    return jsonb_build_object('result','error','error','No such class: ' || v_plan);
  end if;
  insert into public.clsdemo_chatflags (plan_id, chat_on, set_by, set_at)
       values (v_plan, v_on, coalesce(auth.jwt()->>'email', ''), now())
  on conflict (plan_id) do update
       set chat_on = excluded.chat_on, set_by = excluded.set_by, set_at = now();
  return jsonb_build_object('result','success','planId', v_plan, 'on', v_on);
end $$;

grant execute on function public.clsdemo_chat_list(jsonb) to authenticated;
grant execute on function public.clsdemo_chat_set(jsonb)  to authenticated;

-- ---------------------------------------------------------------------
-- 3 · TEACHER PAGE: which of my students have chat on?
--     The teacher's own sign-in is checked by clsdemo_tme (unchanged);
--     only the classes it returns are answered.
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_chat_flags_t(p_session text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb; ids text[];
begin
  v := to_jsonb(public.clsdemo_tme(
         p_session => p_session,
         p_month   => to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM')));
  if v is null or coalesce(v->>'result', '') <> 'success' then
    return coalesce(v, jsonb_build_object('result','error','error','signed_out'));
  end if;
  select array_agg(x->>'planId') into ids
    from jsonb_array_elements(coalesce(v->'plans', '[]'::jsonb)) x;
  return jsonb_build_object('result','success','on', coalesce(
    (select jsonb_object_agg(f.plan_id, true) from public.clsdemo_chatflags f
      where f.chat_on and f.plan_id = any(coalesce(ids, '{}'::text[]))), '{}'::jsonb));
end $$;
grant execute on function public.clsdemo_chat_flags_t(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4 · STUDENT CLASS SHEET: which of my chat threads are on?
--     The share link (and the student sign-in, when on) is checked by
--     clsdemo_schat (unchanged); only its threads are answered.
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_chat_flags_s(p_token text, p_session text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb; ids text[];
begin
  begin
    v := to_jsonb(public.clsdemo_schat(
           p_token   => p_token,
           p_session => coalesce(p_session, ''),
           p         => '{"action":"threads"}'::jsonb));
  exception when undefined_function then          -- the chat from before the student sign-in
    v := to_jsonb(public.clsdemo_schat(
           p_token   => p_token,
           p         => '{"action":"threads"}'::jsonb));
  end;
  if v is null or coalesce(v->>'result', '') <> 'success' then
    return coalesce(v, jsonb_build_object('result','error','error','no_chat'));
  end if;
  select array_agg(x->>'planId') into ids
    from jsonb_array_elements(coalesce(v->'threads', '[]'::jsonb)) x;
  return jsonb_build_object('result','success','on', coalesce(
    (select jsonb_object_agg(f.plan_id, true) from public.clsdemo_chatflags f
      where f.chat_on and f.plan_id = any(coalesce(ids, '{}'::text[]))), '{}'::jsonb));
end $$;
grant execute on function public.clsdemo_chat_flags_s(text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- CHECK (read only): which classes have chat on
--   select * from public.clsdemo_chatflags order by set_at desc;
-- ---------------------------------------------------------------------

-- =====================================================================
-- UNDO (run only to remove all of the above):
--   drop function if exists public.clsdemo_chat_flags_s(text, text);
--   drop function if exists public.clsdemo_chat_flags_t(text);
--   drop function if exists public.clsdemo_chat_set(jsonb);
--   drop function if exists public.clsdemo_chat_list(jsonb);
--   drop table if exists public.clsdemo_chatflags;
--   notify pgrst, 'reload schema';
-- =====================================================================
