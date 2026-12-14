-- clsdemo-online-v1.sql — Demo admin class sheet (clsdemo_ only), 2026-12-11
-- WHO IS ONLINE, for the admin only.
--   · the teacher page, an individual student's class page and a batch student's class page say "I'm here"
--     about once a minute while open (clsdemo_ping_t / _s / _b) — whether their chat is on or not
--   · clsdemo_online_a: the admin's list of who is online now (seen in the last 150 seconds), in three groups
--     (individual students, batch students, teachers), with the chat each has, if any
-- Nobody but the admin can read it. Safe to run again.

create table if not exists public.clsdemo_presence (
  who   text not null,                -- 't:MQT001' · 's:MQ4151'
  kind  text not null check (kind in ('teacher', 'class', 'batch')),
  ref   text not null default '',     -- teacher id · class sheet id · Batch ID
  at    timestamptz not null default now(),
  primary key (who, kind, ref)
);
create index if not exists clsdemo_presence_at on public.clsdemo_presence (at desc);
alter table public.clsdemo_presence enable row level security;
revoke all on table public.clsdemo_presence from public, anon, authenticated;

create or replace function public.clsdemo_presence_put(p_who text, p_kind text, p_ref text)
 returns void language sql security definer set search_path to 'public' as $f$
  insert into public.clsdemo_presence as x (who, kind, ref, at) values (p_who, p_kind, coalesce(p_ref, ''), now())
  on conflict (who, kind, ref) do update set at = now() where x.at < now() - interval '20 seconds'
$f$;
revoke all on function public.clsdemo_presence_put(text, text, text) from public, anon, authenticated;

-- the teacher page
create or replace function public.clsdemo_ping_t(p_session text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare tid text := public.clsdemo_cx_tid(p_session);
begin
  if tid is null then return jsonb_build_object('result', 'error', 'error', 'signed_out'); end if;
  perform public.clsdemo_presence_put('t:' || tid, 'teacher', tid);
  return jsonb_build_object('result', 'success');
end $f$;

-- an individual student's class page (the same checks as the student's chat)
create or replace function public.clsdemo_ping_s(p_token text, p_session text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare c public.clsdemo_classes; s public.clsdemo_ssignin;
begin
  c := public.clsdemo_s_class(p_token);
  if c.id is null or coalesce(c.mq_id, '') = '' then return jsonb_build_object('result', 'error', 'error', 'no_class'); end if;
  s := public.clsdemo_s_need(c.id);
  if s.class_id is not null and not public.clsdemo_s_ok(c.id, s.epoch, p_session) then
    return jsonb_build_object('result', 'error', 'error', 'login');
  end if;
  perform public.clsdemo_presence_put('s:' || c.mq_id, 'class', c.id::text);
  return jsonb_build_object('result', 'success');
end $f$;

-- a batch student's class page (signed in to the batch)
create or replace function public.clsdemo_ping_b(p_token text, p_session text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare b jsonb; r public.clsdemo_batch_sessions%rowtype;
begin
  if length(coalesce(p_token, '')) < 8 then return jsonb_build_object('result', 'error', 'error', 'no_batch'); end if;
  select data into b from public.clsdemo_batches where not deleted and data->>'Share Token' = p_token limit 1;
  if b is null then return jsonb_build_object('result', 'error', 'error', 'no_batch'); end if;
  select * into r from public.clsdemo_batch_sessions where session_token = coalesce(p_session, '') and not deleted;
  if not found or r.batch_id <> (b->>'Batch ID') then return jsonb_build_object('result', 'error', 'error', 'login'); end if;
  perform public.clsdemo_presence_put('s:' || r.student_id, 'batch', r.batch_id);
  return jsonb_build_object('result', 'success');
end $f$;

revoke all on function public.clsdemo_ping_t(text) from public;
revoke all on function public.clsdemo_ping_s(text, text) from public;
revoke all on function public.clsdemo_ping_b(text, text) from public;
grant execute on function public.clsdemo_ping_t(text) to anon, authenticated, service_role;
grant execute on function public.clsdemo_ping_s(text, text) to anon, authenticated, service_role;
grant execute on function public.clsdemo_ping_b(text, text) to anon, authenticated, service_role;

-- the admin's list: who is online now
create or replace function public.clsdemo_online_a(p jsonb default '{}'::jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare
  cut timestamptz := now() - interval '150 seconds';
  t jsonb; s jsonb; b jsonb;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then
    return jsonb_build_object('result', 'error', 'error', 'Not signed in as an admin');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.ref, 'name', coalesce(public.clsdemo_cx_tname(x.ref), x.ref), 'at', x.at) order by x.at desc), '[]'::jsonb)
    into t from public.clsdemo_presence x where x.kind = 'teacher' and x.at > cut;
  select coalesce(jsonb_agg(jsonb_build_object(
           'sid', substr(x.who, 3), 'name', coalesce(nullif(c.data->>'Student Name', ''), public.clsdemo_cx_sname(substr(x.who, 3)), substr(x.who, 3)),
           'course', coalesce(c.data->>'Course', ''), 'classId', x.ref, 'at', x.at,
           'chat', (select a.ref from public.clsdemo_cx_all() a where a.kind = 'class' and a.sid = substr(x.who, 3) order by a.chat_on desc limit 1))
           order by x.at desc), '[]'::jsonb)
    into s from public.clsdemo_presence x left join public.clsdemo_classes c on c.id::text = x.ref
   where x.kind = 'class' and x.at > cut;
  select coalesce(jsonb_agg(jsonb_build_object(
           'sid', substr(x.who, 3), 'name', coalesce(public.clsdemo_cx_sname(substr(x.who, 3)), substr(x.who, 3)),
           'batchId', x.ref, 'batch', coalesce((select a.bname from public.clsdemo_cx_all() a where a.kind = 'batch' and a.ref = x.ref limit 1), nullif(bt.data->>'Name', ''), x.ref), 'course', coalesce(bt.data->>'Course', ''), 'at', x.at,
           'chat', x.ref) order by x.at desc), '[]'::jsonb)
    into b from public.clsdemo_presence x
    left join lateral (select data from public.clsdemo_batches z where not z.deleted and z.data->>'Batch ID' = x.ref limit 1) bt on true
   where x.kind = 'batch' and x.at > cut;
  return jsonb_build_object('result', 'success', 'now', now(), 'teachers', t, 'individual', s, 'batch', b);
end $f$;
revoke all on function public.clsdemo_online_a(jsonb) from public, anon;
grant execute on function public.clsdemo_online_a(jsonb) to authenticated, service_role;
