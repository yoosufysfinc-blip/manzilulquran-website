-- =====================================================================
--  clsdemo-lock-v1.sql  ·  DEMO class sheet (prefix clsdemo_)  ·  2026-12-30
--
--  EVERY PROFILE LINK HAS ITS LOCK BUILT IN  +  WHO TOOK THE CLASS, ON THE TEACHER PAGE
--
--  L1  TEACHER LINK: the link only says who the teacher is. Opening it never signs anyone in; the phone number and
--      the date of birth do, once per phone (clsdemo_tenter). No device limit, as before.
--      The old door without a link (clsdemo_tlogin: phone or teacher ID + date of birth) is closed.
--      A signed-in admin still opens it as a preview.
--  L2  A teacher link nobody has used for 30 days stops working ("New link" makes another). Used = the teacher's
--      page was open while signed in. The 30 days start again with each new link.
--  L3  Every teacher phone signed in now is signed out once (they came in without the lock).
--  L4  STUDENT LINK: the lock is always on. The phone and date of birth come from the sign-in row, else from the
--      class sheet and the student's record. With no date of birth or phone on record nobody but the admin gets in
--      ('no_lock'). The admin's switch can no longer leave a sheet open.
--  A1  clsdemo_tme: each attendance row also says who took the day when it was another teacher — [5] id, [6] name,
--      [7] true when an exam counts for both teachers.
-- =====================================================================

-- ---------- L1 · L2 · L3 ----------
alter table public.clsdemo_tprofiles add column if not exists token_at timestamptz not null default now();

create or replace function public.clsdemo_tprof_token_at() returns trigger
 language plpgsql set search_path to 'public' as $function$
begin
  if new.token is distinct from old.token then new.token_at := now(); end if;
  return new;
end $function$;
revoke all on function public.clsdemo_tprof_token_at() from public, anon, authenticated;
drop trigger if exists clsdemo_tprof_token_at on public.clsdemo_tprofiles;
create trigger clsdemo_tprof_token_at before update on public.clsdemo_tprofiles
  for each row execute function public.clsdemo_tprof_token_at();

create or replace function public.clsdemo_t_link_until(p clsdemo_tprofiles) returns timestamptz
 language sql stable set search_path to 'public' as $function$
  select greatest(p.token_at, coalesce(p.last_seen, p.token_at)) + interval '30 days'
$function$;
revoke all on function public.clsdemo_t_link_until(clsdemo_tprofiles) from public, anon, authenticated;

create or replace function public.clsdemo_t_profile_json(p clsdemo_tprofiles)
 returns jsonb language sql stable set search_path to 'public' as $function$
  select jsonb_build_object('teacherId', p.teacher_id, 'dob', p.dob, 'token', p.token, 'active', p.active,
    'perms', p.perms, 'lastSeen', p.last_seen, 'createdAt', p.created_at,
    'linkAt', p.token_at, 'linkUntil', public.clsdemo_t_link_until(p), 'linkExpired', public.clsdemo_t_link_until(p) < now())
$function$;

create or replace function public.clsdemo_tlink(p_token text, p_device text default ''::text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare r public.clsdemo_tprofiles;
begin
  select * into r from public.clsdemo_tprofiles where token = coalesce(p_token, '') and length(coalesce(p_token, '')) >= 20;
  if r.teacher_id is null then return clsdemo_t_err('invalid_link'); end if;
  if not clsdemo_t_usable(r.teacher_id) then return clsdemo_t_err('paused'); end if;
  if clsdemo_t_is_admin() then return clsdemo_t_newsession(r.teacher_id, p_device) || jsonb_build_object('admin', true); end if;
  if clsdemo_t_link_until(r) < now() then return clsdemo_t_err('expired'); end if;
  return jsonb_build_object('result', 'login', 'name', split_part(btrim(coalesce(clsdemo_t_teacher(r.teacher_id)->>'name', '')), ' ', 1));
end $function$;

create or replace function public.clsdemo_tenter(p_token text, p_phone text, p_dob text, p_device text default ''::text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare r public.clsdemo_tprofiles; t jsonb; k text; fails int;
begin
  select * into r from public.clsdemo_tprofiles where token = coalesce(p_token, '') and length(coalesce(p_token, '')) >= 20;
  if r.teacher_id is null then return clsdemo_t_err('invalid_link'); end if;
  if not clsdemo_t_usable(r.teacher_id) then return clsdemo_t_err('paused'); end if;
  if clsdemo_t_link_until(r) < now() then return clsdemo_t_err('expired'); end if;
  k := 'link:' || r.teacher_id;
  perform pg_advisory_xact_lock(hashtext('clsdemo_tenter:' || r.teacher_id));
  select count(*) into fails from public.clsdemo_tfails where login = k and at > now() - interval '30 minutes';
  if fails >= 5 then return clsdemo_t_err('locked'); end if;
  t := clsdemo_t_teacher(r.teacher_id);
  if length(clsdemo_t_digits(t->>'whatsapp')) < 9 and length(clsdemo_t_digits(t->>'phone')) < 9 then return clsdemo_t_err('no_phone'); end if;
  if r.dob is null or clsdemo_s_date(p_dob) is distinct from r.dob
     or not (clsdemo_s_samephone(p_phone, t->>'whatsapp') or clsdemo_s_samephone(p_phone, t->>'phone')) then
    insert into public.clsdemo_tfails (login) values (k);
    delete from public.clsdemo_tfails where at < now() - interval '1 day';
    return clsdemo_t_err('wrong');
  end if;
  delete from public.clsdemo_tfails where login = k;
  return clsdemo_t_newsession(r.teacher_id, p_device);
end $function$;
revoke all on function public.clsdemo_tenter(text, text, text, text) from public;
grant execute on function public.clsdemo_tenter(text, text, text, text) to anon, authenticated;

revoke all on function public.clsdemo_tlogin(text, text, text) from public, anon, authenticated;
delete from public.clsdemo_tsessions;

-- ---------- L4 ----------
create or replace function public.clsdemo_s_need(p_class text)
 returns clsdemo_ssignin language plpgsql stable security definer set search_path to 'public' as $function$
declare s public.clsdemo_ssignin; c public.clsdemo_classes; st jsonb;
begin
  select * into c from public.clsdemo_classes x where x.id = p_class;
  if c.id is null then return null; end if;
  select * into s from public.clsdemo_ssignin x where x.class_id = p_class;
  if s.class_id is null then s.class_id := p_class; s.epoch := 1; s.phone := ''; s.updated_at := now(); end if;
  if length(s.phone) < 9 then s.phone := clsdemo_t_digits(c.data->>'Phone'); end if;
  if s.dob is null then
    select x.data into st from public.clsdemo_e_students() x where x.id = c.mq_id limit 1;
    s.dob := clsdemo_s_date(st->>'dob');
  end if;
  s.active := true;
  return s;
end $function$;

insert into public.clsdemo_ssignin (class_id, phone, dob, active, updated_at)
select c.id, n.phone, n.dob, true, now()
  from public.clsdemo_classes c cross join lateral public.clsdemo_s_need(c.id) n
 where not coalesce(c.deleted, false) and length(n.phone) >= 9 and n.dob is not null
on conflict (class_id) do update set phone = excluded.phone, dob = excluded.dob, active = true, updated_at = now()
 where not public.clsdemo_ssignin.active or length(public.clsdemo_ssignin.phone) < 9 or public.clsdemo_ssignin.dob is null;

do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.clsdemo_slogin(text, text, text, text)'::regprocedure);
  if position('no_lock' in d) = 0 then
    n := replace(d, $q$  if btrim(coalesce(p_phone, '')) = '' or$q$, $q$  if length(s.phone) < 9 or s.dob is null then return clsdemo_t_err('no_lock'); end if;
  if btrim(coalesce(p_phone, '')) = '' or$q$);
    if n = d then raise exception 'clsdemo-lock-v1: slogin anchor not found'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('public.clsdemo_sadmin(jsonb)'::regprocedure);
  if position('lock v1' in d) = 0 then
    n := replace(d, $q$    if on_ and (ph = '' or d is null) then$q$, $q$    on_ := on_ or (ph <> '' and d is not null);   -- lock v1: a sheet with both is always locked
    if on_ and (ph = '' or d is null) then$q$);
    if n = d then raise exception 'clsdemo-lock-v1: sadmin anchor not found'; end if;
    execute n;
  end if;
end $$;

-- ---------- A1 ----------
create or replace function public.clsdemo_att_by(d jsonb, own text) returns text
 language sql immutable set search_path to 'public' as $function$
  select case when x.v is not null and x.v <> coalesce(own, '') then x.v end from (select nullif(btrim(case
    when d->>'status' = 'Substitute' or d->>'mark' = 'S' then d->>'takenBy'
    when d->>'mark' in ('E', 'X') or (d->>'status' = 'Completed' and d->>'activity' in ('Exam', 'Test')) then d->>'takenBy'
    when d->>'mark' in ('A', 'L', 'T') or d->>'status' in ('Student Absent', 'Student Leave', 'Teacher Absent') then d->>'coverBy'
  end), '') v) x
$function$;
revoke all on function public.clsdemo_att_by(jsonb, text) from public, anon, authenticated;

do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.clsdemo_tme_base(text, text)'::regprocedure);
  if position('clsdemo_att_by' in d) > 0 then return; end if;
  n := replace(d, $q$coalesce(c.data->>'makeup', ''))), '[]'::jsonb)$q$, $q$coalesce(c.data->>'makeup', ''),
             coalesce(clsdemo_att_by(c.data, tid), ''), coalesce(clsdemo_cx_tname(clsdemo_att_by(c.data, tid)), ''),
             coalesce(c.data->>'credit', '') = 'both')), '[]'::jsonb)$q$);
  if n = d then raise exception 'clsdemo-lock-v1: tme anchor not found'; end if;
  execute n;
end $$;
