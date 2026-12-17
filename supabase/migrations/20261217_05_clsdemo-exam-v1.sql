-- =====================================================================
--  clsdemo-exam-v1.sql  ·  DEMO admin class sheet (prefix clsdemo_)  ·  2026-12-17
--
--  EXAM AND CLASS TEST BY ANOTHER TEACHER — arranged in the attendance, ahead of the day
--
--  X1  The office marks a day Exa (Exam) or Test (Class test) in the attendance — on the day or ahead of it — and
--      chooses "Taken by" (the teacher who holds it). When that teacher is not the class's own teacher, the day
--      becomes a planned "cover" of kind 'exam' / 'test' (clsdemo_tsubs.kind): the examiner gets a notice, sees the
--      class in their Today that day (Join, material, chat) like a cover, and the own teacher's Join is closed that
--      day unless the office unticks it. An optional separate link for that day (examLink) and the Join rule
--      (blockOwn) come from the attendance mark too.
--  X2  Changing the examiner moves it (both teachers are told); marking the day anything else, or Exa / Test with
--      no other teacher, takes the exam cover away (the examiner is told).
--  X3  The examiner's "✓ Exam done" (clsdemo_tsubdone) keeps the Exa / Test mark and writes heldBy / heldAt — it
--      never turns the day into Sub. Undo (same day) takes heldAt away.
--  X4  Ordinary covers are unchanged (kind 'cover'). A cover can not be arranged on a day already marked
--      Test — the same as Present / Exam / Leave ("Change the attendance first").
--  X5  Every cover list says its kind: clsdemo_sub_json → kind (and marked.heldAt), the student's sheet
--      (clsdemo_sheet_more → covers[].kind), the teacher's chat list ("Exam today" / "Class test today").
--  Who counts the day in reports (the examiner by default, or both teachers) is the attendance mark's "credit"
--  field ('examiner' | 'both'); the pages read it — nothing here pays anyone.
-- =====================================================================

alter table public.clsdemo_tsubs add column if not exists kind text not null default 'cover';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clsdemo_tsubs_kind_chk') then
    alter table public.clsdemo_tsubs add constraint clsdemo_tsubs_kind_chk check (kind in ('cover', 'exam', 'test'));
  end if;
end $$;

-- X5 · a cover's JSON says its kind, and whether the examiner ticked it held
CREATE OR REPLACE FUNCTION public.clsdemo_sub_json(s clsdemo_tsubs, p_full boolean)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'id', s.id, 'planId', s.plan_id, 'date', s.sdate, 'status', s.status, 'note', s.note,
    'kind', coalesce(s.kind, 'cover'),
    'teacherId', s.teacher_id, 'subId', s.sub_id,
    'link', case when p_full then coalesce(s.link, '') else '' end, 'blockOwn', coalesce(s.block_own, true),
    'teacher', coalesce((select t.data->>'name' from clsdemo_e_teachers() t where t.id = s.teacher_id), s.teacher_id),
    'sub',     coalesce((select t.data->>'name' from clsdemo_e_teachers() t where t.id = s.sub_id), s.sub_id),
    'studentId', case when p_full then pl.data->>'studentId' else null end,
    'student', case when p_full then coalesce(st.data->>'name', pl.data->>'studentId') else clsdemo_s_first(st.data->>'name') end,
    'course', coalesce(pl.data->>'course', ''), 'time', coalesce(public.clsdemo_time_on(pl.data, s.sdate), ''), 'duration', coalesce(pl.data->>'duration', ''),
    'marked', (select jsonb_build_object('status', c.data->>'status', 'takenBy', coalesce(c.data->>'takenBy', ''),
                                         'mark', coalesce(c.data->>'mark', ''), 'activity', coalesce(c.data->>'activity', ''),
                                         'heldBy', coalesce(c.data->>'heldBy', ''), 'heldAt', coalesce(c.data->>'heldAt', ''),
                                         'coverBy', coalesce(c.data->>'coverBy', ''), 'coverCount', coalesce((c.data->>'coverCount')::boolean, false))
                 from clsdemo_e_classes() c where c.data->>'planId' = s.plan_id and c.data->>'date' = to_char(s.sdate, 'YYYY-MM-DD') limit 1))
    from (select 1) one
    left join clsdemo_e_plans() pl on pl.id = s.plan_id
    left join clsdemo_e_students() st on st.id = pl.data->>'studentId'
$function$;

-- X1 · X2 · the attendance keeps the covers in step (adds the Exa / Test branch to the v1 trigger function)
CREATE OR REPLACE FUNCTION public.clsdemo_att_cover_sync()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  pid text := new.data->>'planId'; dt date; sub text := nullif(trim(coalesce(new.data->>'takenBy', '')), '');
  mk  text := coalesce(new.data->>'mark', '');
  own text := coalesce(new.data->>'teacherId', '');
  is_sub boolean := coalesce(new.data->>'status', '') = 'Substitute' and not coalesce(new.deleted, false);
  is_ex  boolean := mk in ('E', 'X') and not coalesce(new.deleted, false) and sub is not null and sub <> own;
  kd  text := case mk when 'E' then 'exam' when 'X' then 'test' else 'cover' end;
  kw  text := case mk when 'E' then 'Exam' when 'X' then 'Class test' else 'Cover class' end;
  lk  text := btrim(coalesce(new.data->>'examLink', ''));
  bo  boolean := coalesce(nullif(new.data->>'blockOwn', '')::boolean, true);
  s public.clsdemo_tsubs; was text; wask text;
begin
  if tg_op = 'UPDATE' and old.data is not distinct from new.data and old.deleted is not distinct from new.deleted then return null; end if;
  if coalesce(new.data->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' then dt := (new.data->>'date')::date; end if;
  if pid is null or dt is null then return null; end if;
  if lk !~* '^https://\S+$' then lk := ''; end if;

  if is_ex then
    -- X1: an exam / class test held by another teacher is a planned cover of that kind
    select x.sub_id, x.kind into was, wask from public.clsdemo_tsubs x where x.plan_id = pid and x.sdate = dt and x.status = 'planned' limit 1;
    update public.clsdemo_tsubs set sub_id = sub, kind = kd, link = lk, block_own = bo, updated_at = now(),
           note = left(kw || coalesce(' · ' || nullif(btrim(coalesce(new.data->>'portion', '')), ''), ''), 300)
     where plan_id = pid and sdate = dt and status = 'planned';
    if not exists (select 1 from public.clsdemo_tsubs where plan_id = pid and sdate = dt and status = 'planned') then
      insert into public.clsdemo_tsubs (plan_id, sdate, teacher_id, sub_id, status, note, link, block_own, kind)
      values (pid, dt, own, sub, 'planned', left(kw || coalesce(' · ' || nullif(btrim(coalesce(new.data->>'portion', '')), ''), ''), 300), lk, bo, kd);
    end if;
    if (was is distinct from sub or wask is distinct from kd) and dt >= public.clsdemo_s_today() - 1 then
      select * into s from public.clsdemo_tsubs x where x.plan_id = pid and x.sdate = dt and x.status = 'planned' limit 1;
      if s.id is not null then
        perform public.clsdemo_sub_notice_r(sub, jsonb_build_object('k', 'cover', 'id', s.id, 'date', to_char(dt, 'YYYY-MM-DD')),
          kw || ' · ' || public.clsdemo_sub_line(s) || ' — the office asks you to take it. It is in your Today on that day.' ||
          case when lk <> '' then ' A separate link is set for it.' else '' end);
        if was is not null and was <> sub then
          perform public.clsdemo_sub_notice(was, kw || ' cancelled for you · ' || public.clsdemo_sub_line(s) || '. Another teacher holds it.');
        end if;
        if own <> '' and was is null then
          perform public.clsdemo_sub_notice_r(own, jsonb_build_object('k', 'student', 'planId', pid),
            kw || ' · ' || public.clsdemo_sub_line(s) || ' — taken by ' || coalesce(public.clsdemo_cx_tname(sub), sub) || '.' ||
            case when bo then ' Your Join is closed that day; the chat stays open.' else '' end);
        end if;
      end if;
    end if;

  elsif is_sub and sub is not null then
    select x.sub_id into was from public.clsdemo_tsubs x where x.plan_id = pid and x.sdate = dt and x.status = 'planned' limit 1;
    update public.clsdemo_tsubs set sub_id = sub, kind = 'cover', updated_at = now()
     where plan_id = pid and sdate = dt and status = 'planned' and (sub_id is distinct from sub or kind <> 'cover');
    if not exists (select 1 from public.clsdemo_tsubs where plan_id = pid and sdate = dt and status = 'planned') then
      insert into public.clsdemo_tsubs (plan_id, sdate, teacher_id, sub_id, status, note)
      values (pid, dt, own, sub, 'planned', 'From attendance');
    end if;
    if was is distinct from sub and dt >= public.clsdemo_s_today() - 1
       and not (coalesce(new.data->>'via', '') = 'teacher-cover' and coalesce(new.data->>'takenBy', '') = sub) then
      select * into s from public.clsdemo_tsubs x where x.plan_id = pid and x.sdate = dt and x.status = 'planned' limit 1;
      if s.id is not null then
        perform public.clsdemo_sub_notice_r(sub, jsonb_build_object('k', 'cover', 'id', s.id, 'date', to_char(dt, 'YYYY-MM-DD')),
          'Cover class · ' || public.clsdemo_sub_line(s) || ' — marked by the office in the attendance.');
      end if;
    end if;

  elsif not coalesce(new.deleted, false) and mk in ('P', 'E', 'L', 'X') then
    for s in update public.clsdemo_tsubs x set status = 'cancelled', updated_at = now()
               where x.plan_id = pid and x.sdate = dt and x.status = 'planned' returning * loop
      perform public.clsdemo_sub_notice_r(s.sub_id, null,
        case when s.kind = 'cover' then 'Cover' else initcap(case s.kind when 'exam' then 'exam' else 'class test' end) end ||
        ' cancelled · ' || public.clsdemo_sub_line(s) || ' — the office marked this day in the attendance (' ||
        coalesce(nullif(new.data->>'status', ''), 'marked') || case when mk in ('E', 'X') then ', by the own teacher' else '' end || ').');
    end loop;

  else
    -- X2: any other mark (or the mark taken away) ends an exam / test cover; covers made from the attendance go too
    for s in update public.clsdemo_tsubs x set status = 'cancelled', updated_at = now()
               where x.plan_id = pid and x.sdate = dt and x.status = 'planned'
                 and (x.kind in ('exam', 'test') or (x.note = 'From attendance' and not (mk = 'A' and not coalesce(new.deleted, false))))
             returning * loop
      if s.kind <> 'cover' then
        perform public.clsdemo_sub_notice_r(s.sub_id, null,
          case s.kind when 'exam' then 'Exam' else 'Class test' end || ' cancelled · ' || public.clsdemo_sub_line(s) || ' — the office changed the attendance.');
      end if;
    end loop;
  end if;
  return null;
end
$function$;

-- X3 · the examiner's "✓ Exam done" keeps the Exa / Test mark (heldBy / heldAt)
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.clsdemo_tsubdone(text, bigint, boolean)'::regprocedure);
  if position('X3 exam' in d) > 0 then return; end if;
  n := replace(d, $a$  select a.data into cur from public.clsdemo_att a where a.id = aid and not a.deleted;
$a$, $b$  select a.data into cur from public.clsdemo_att a where a.id = aid and not a.deleted;
  -- X3 exam / class test: the attendance already says Exa / Test, taken by this teacher
  if coalesce(s.kind, 'cover') <> 'cover' then
    if cur is null or coalesce(cur->>'mark', '') not in ('E', 'X') or coalesce(cur->>'takenBy', '') <> tid then
      return jsonb_build_object('result', 'error', 'error', 'already_marked', 'status', coalesce(cur->>'status', 'changed'));
    end if;
    if p_undo then
      if s.sdate <> td then return public.clsdemo_t_err('too_late'); end if;
      update public.clsdemo_att set data = data - 'heldBy' - 'heldAt', updated_at = now() where id = aid;
      return jsonb_build_object('result', 'success', 'done', false);
    end if;
    update public.clsdemo_att set data = data || jsonb_build_object('heldBy', tid, 'heldAt', at), updated_at = now() where id = aid;
    return jsonb_build_object('result', 'success', 'done', true, 'sub', public.clsdemo_sub_json(s, false));
  end if;
$b$);
  if n = d then raise exception 'clsdemo-exam-v1: tsubdone anchor not found'; end if;
  execute n;
end $$;

-- X4 · no cover on a day already marked Test
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.clsdemo_tsubadmin(jsonb)'::regprocedure);
  if position($q$in ('P', 'E', 'L', 'X')) then$q$ in d) > 0 then return; end if;
  n := replace(d, $q$in ('P', 'E', 'L')) then$q$, $q$in ('P', 'E', 'L', 'X')) then$q$);
  if n = d then raise exception 'clsdemo-exam-v1: tsubadmin anchor not found'; end if;
  execute n;
end $$;

-- X5 · the student's sheet and the teacher's chat list say the kind
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.clsdemo_sheet_more(clsdemo_classes)'::regprocedure);
  if position($q$'kind', coalesce(s.kind$q$ in d) > 0 then return; end if;
  n := replace(d, $q$'link', coalesce(s.link, '')) order by s.sdate)$q$, $q$'link', coalesce(s.link, ''), 'kind', coalesce(s.kind, 'cover')) order by s.sdate)$q$);
  if n = d then raise exception 'clsdemo-exam-v1: sheet_more anchor not found'; end if;
  execute n;

  d := pg_get_functiondef('public.clsdemo_cx_covlist(text)'::regprocedure);
  if position('Exam today' in d) > 0 then return; end if;
  n := replace(d, $q$concat_ws(' · ', 'Cover today', nullif(a.course, ''))$q$,
    $q$concat_ws(' · ', coalesce((select case x.kind when 'exam' then 'Exam today' when 'test' then 'Class test today' end from public.clsdemo_tsubs x
       where x.sub_id = p_tid and x.status = 'planned' and x.plan_id = a.ref and x.sdate = public.clsdemo_s_today() limit 1), 'Cover today'), nullif(a.course, ''))$q$);
  if n = d then raise exception 'clsdemo-exam-v1: cx_covlist anchor not found'; end if;
  execute n;
end $$;
