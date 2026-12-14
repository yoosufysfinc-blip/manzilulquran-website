create or replace function public.clsdemo_batt_a(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  a text := coalesce(p->>'action', ''); me text := coalesce(public.clsdemo_t_claims()->>'email', '');
  d date := cls_util_asdate(p->>'date'); b jsonb; st text; tk text; v jsonb; m date; m_end date; s public.clsdemo_bsubs; n bigint;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then return public.clsdemo_cx_err('Not signed in as an admin'); end if;
  d := coalesce(d, public.clsdemo_ba_today());

  if a = 'day' then
    return jsonb_build_object('result', 'success', 'date', to_char(d, 'YYYY-MM-DD'), 'today', to_char(public.clsdemo_ba_today(), 'YYYY-MM-DD'),
      'items', coalesce((
        select jsonb_agg(public.clsdemo_ba_json(x.data, d, false) order by x.data->>'Class Time', x.data->>'Batch ID')
          from public.clsdemo_batches x
         where not x.deleted and coalesce(nullif(x.data->>'Status', ''), 'Active') <> 'Ended'
           and (public.clsdemo_ba_isday(x.data, d)
                or exists (select 1 from public.clsdemo_batt t where t.batch_id = x.data->>'Batch ID' and t.day = d)
                or exists (select 1 from public.clsdemo_bsubs t where t.batch_id = x.data->>'Batch ID' and t.sdate = d and t.status = 'planned'))), '[]'::jsonb));
  end if;

  if a in ('get', 'set', 'marks', 'month', 'cover_save') then
    b := public.clsdemo_ba_batch(coalesce(p->>'batchId', ''));
    if b is null then return public.clsdemo_cx_err('No such batch'); end if;
  end if;

  if a = 'get' then
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, true),
      'teachers', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', coalesce(t.data->>'name', t.id)) order by t.data->>'name'), '[]'::jsonb)
                     from public.clsdemo_teachers t where not coalesce(t.deleted, false) and coalesce(t.data->>'status', 'Active') = 'Active'));
  end if;

  if a = 'set' then
    st := coalesce(p->>'status', '');
    if st not in ('', 'held', 'sub', 'absent', 'off') then return public.clsdemo_cx_err('Unknown status'); end if;
    if d > public.clsdemo_ba_today() and st not in ('off', '') then return public.clsdemo_cx_err('That day has not come yet'); end if;
    tk := nullif(trim(coalesce(p->>'takenBy', '')), '');
    if st = 'sub' then
      if tk is null then return public.clsdemo_cx_err('Pick who took the class'); end if;
      if tk = coalesce(b->>'Teacher ID', '') then return public.clsdemo_cx_err('That is the batch''s own teacher'); end if;
      if not exists (select 1 from public.clsdemo_teachers t where t.id = tk and not coalesce(t.deleted, false)) then return public.clsdemo_cx_err('No such teacher'); end if;
    end if;
    perform public.clsdemo_ba_setstatus(b, d, st, tk, nullif(p->>'minutes', '')::integer, case when p ? 'note' then left(coalesce(p->>'note', ''), 300) end, me);
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, p ? 'roster'));
  end if;

  if a = 'marks' then
    perform public.clsdemo_ba_setmarks(b, d, coalesce(p->'marks', '{}'::jsonb), me);
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, true));
  end if;

  if a = 'month' then
    m := coalesce(to_date(nullif(p->>'month', '') || '-01', 'YYYY-MM-DD'), date_trunc('month', public.clsdemo_ba_today())::date);
    m_end := (m + interval '1 month' - interval '1 day')::date;
    select jsonb_agg(public.clsdemo_ba_json(b, g::date, false) order by g) into v
      from generate_series(m, m_end, interval '1 day') g
     where public.clsdemo_ba_isday(b, g::date)
        or exists (select 1 from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day = g::date);
    return jsonb_build_object('result', 'success', 'month', to_char(m, 'YYYY-MM'), 'today', to_char(public.clsdemo_ba_today(), 'YYYY-MM-DD'),
      'days', coalesce(v, '[]'::jsonb),
      'students', (select coalesce(jsonb_agg(jsonb_build_object('id', k, 'name', public.clsdemo_cx_sname(k), 'present', np, 'absent', na) order by k), '[]'::jsonb)
                     from (select e.key k, count(*) filter (where e.value #>> '{}' = 'P') np, count(*) filter (where e.value #>> '{}' = 'A') na
                             from public.clsdemo_batt t, jsonb_each(t.marks) e
                            where t.batch_id = b->>'Batch ID' and t.day between m and m_end group by e.key) z));
  end if;

  if a = 'covers' then
    return jsonb_build_object('result', 'success', 'covers', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'batchId', x.batch_id, 'name', coalesce(public.clsdemo_ba_batch(x.batch_id)->>'Name', ''),
               'date', to_char(x.sdate, 'YYYY-MM-DD'), 'subId', x.sub_id, 'sub', public.clsdemo_cx_tname(x.sub_id),
               'teacherId', x.teacher_id, 'teacher', public.clsdemo_cx_tname(x.teacher_id), 'note', x.note) order by x.sdate, x.id)
        from public.clsdemo_bsubs x
       where x.status = 'planned' and x.sdate between public.clsdemo_ba_today() - 7 and public.clsdemo_ba_today() + 60
         and (coalesce(p->>'batchId', '') = '' or x.batch_id = p->>'batchId')), '[]'::jsonb));
  end if;

  if a = 'cover_save' then
    tk := nullif(trim(coalesce(p->>'subId', '')), '');
    if d < public.clsdemo_ba_today() - 7 then return public.clsdemo_cx_err('That day is too far back'); end if;
    if tk is null or tk = coalesce(b->>'Teacher ID', '') then return public.clsdemo_cx_err('Pick another teacher'); end if;
    if not exists (select 1 from public.clsdemo_teachers t where t.id = tk and not coalesce(t.deleted, false)) then return public.clsdemo_cx_err('No such teacher'); end if;
    s := public.clsdemo_ba_plansub(b->>'Batch ID', d);
    if s.id is not null then
      update public.clsdemo_bsubs set sub_id = tk, note = left(coalesce(p->>'note', s.note), 300), updated_at = now() where id = s.id;
    else
      insert into public.clsdemo_bsubs (batch_id, sdate, teacher_id, sub_id, note, created_by)
      values (b->>'Batch ID', d, coalesce(b->>'Teacher ID', ''), tk, left(coalesce(p->>'note', ''), 300), me);
    end if;
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, false));
  end if;

  if a = 'cover_cancel' then
    -- a cover the attendance already shows as Sub is a record now: change it in the attendance instead
    if exists (select 1 from public.clsdemo_bsubs x join public.clsdemo_batt t on t.batch_id = x.batch_id and t.day = x.sdate
                where x.id = nullif(p->>'id', '')::bigint and t.status = 'sub' and t.taken_by = x.sub_id) then
      return public.clsdemo_cx_err('Already marked Sub in the batch attendance — change it there');
    end if;
    update public.clsdemo_bsubs set status = 'cancelled', updated_at = now() where id = nullif(p->>'id', '')::bigint and status = 'planned';
    get diagnostics n = row_count;
    return jsonb_build_object('result', case when n > 0 then 'success' else 'error' end);
  end if;

  -- the attendance's batch sheet: every active batch, and one batch's month as a grid (days × students)
  if a = 'grid' then
    m := coalesce(to_date(nullif(p->>'month', '') || '-01', 'YYYY-MM-DD'), date_trunc('month', public.clsdemo_ba_today())::date);
    m_end := (m + interval '1 month' - interval '1 day')::date;
    b := public.clsdemo_ba_batch(coalesce(p->>'batchId', ''));
    return jsonb_build_object('result', 'success', 'month', to_char(m, 'YYYY-MM'), 'today', to_char(public.clsdemo_ba_today(), 'YYYY-MM-DD'),
      'batches', coalesce((select jsonb_agg(jsonb_build_object('batchId', x.data->>'Batch ID', 'name', x.data->>'Name',
                   'teacherId', x.data->>'Teacher ID', 'teacherName', public.clsdemo_cx_tname(x.data->>'Teacher ID'),
                   'days', public.clsdemo_b_days(x.data->'Days'), 'time', x.data->>'Class Time') order by x.data->>'Batch ID')
                   from public.clsdemo_batches x
                  where not x.deleted and coalesce(nullif(x.data->>'Status', ''), 'Active') <> 'Ended'), '[]'::jsonb),
      'teachers', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', coalesce(t.data->>'name', t.id)) order by t.data->>'name'), '[]'::jsonb)
                     from public.clsdemo_teachers t where not coalesce(t.deleted, false) and coalesce(t.data->>'status', 'Active') = 'Active'),
      'grid', case when b is null then null else jsonb_build_object(
        'batchId', b->>'Batch ID', 'name', b->>'Name', 'teacherId', b->>'Teacher ID', 'teacherName', public.clsdemo_cx_tname(b->>'Teacher ID'),
        'days', coalesce((select jsonb_agg(jsonb_build_object('day', to_char(g::date, 'YYYY-MM-DD'), 'scheduled', public.clsdemo_ba_isday(b, g::date),
                    'status', coalesce(t.status, ''), 'takenBy', nullif(t.taken_by, ''), 'takenByName', public.clsdemo_cx_tname(nullif(t.taken_by, '')),
                    'cover', (select public.clsdemo_cx_tname(x.sub_id) from public.clsdemo_bsubs x where x.batch_id = b->>'Batch ID' and x.sdate = g::date and x.status = 'planned' order by x.id desc limit 1),
                    'marks', coalesce(t.marks, '{}'::jsonb)) order by g)
                  from generate_series(m, m_end, interval '1 day') g
                  left join public.clsdemo_batt t on t.batch_id = b->>'Batch ID' and t.day = g::date
                 where public.clsdemo_ba_isday(b, g::date) or t.batch_id is not null), '[]'::jsonb),
        'students', coalesce((select jsonb_agg(z.j order by z.nm) from (
                    select distinct on (r.data->>'Student ID') r.data->>'Student ID' sid,
                           coalesce(nullif(trim(r.data->>'Student Name'), ''), public.clsdemo_cx_sname(r.data->>'Student ID')) nm,
                           jsonb_build_object('id', r.data->>'Student ID',
                             'name', coalesce(nullif(trim(r.data->>'Student Name'), ''), public.clsdemo_cx_sname(r.data->>'Student ID')),
                             'from', case when coalesce(r.data->>'Joined', '') ~ '^\d{4}-\d{2}-\d{2}$' then r.data->>'Joined' end,
                             'till', case when coalesce(r.data->>'Left On', '') ~ '^\d{4}-\d{2}-\d{2}$' then r.data->>'Left On' end,
                             'paused', public.clsdemo_b_rstatus(r.data) = 'Paused') j
                      from public.clsdemo_batch_roster r
                     where not r.deleted and r.data->>'Batch ID' = b->>'Batch ID' and coalesce(r.data->>'Student ID', '') <> ''
                       and (coalesce(r.data->>'Joined', '') !~ '^\d{4}-\d{2}-\d{2}$' or (r.data->>'Joined')::date <= m_end)
                       and (coalesce(r.data->>'Left On', '') !~ '^\d{4}-\d{2}-\d{2}$' or (r.data->>'Left On')::date > m)
                       and not (public.clsdemo_b_rstatus(r.data) = 'Left' and coalesce(r.data->>'Left On', '') !~ '^\d{4}-\d{2}-\d{2}$')
                     order by r.data->>'Student ID', r.id desc) z), '[]'::jsonb)) end);
  end if;

  -- one student's mark from the grid; a mark on a day nobody marked says the class was held by the batch's teacher
  if a = 'gmark' then
    b := public.clsdemo_ba_batch(coalesce(p->>'batchId', ''));
    if b is null then return public.clsdemo_cx_err('No such batch'); end if;
    if d > public.clsdemo_ba_today() then return public.clsdemo_cx_err('That day has not come yet'); end if;
    if coalesce(p->>'v', '') not in ('', 'P', 'A') then return public.clsdemo_cx_err('Unknown mark'); end if;
    st := coalesce((select t.status from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day = d), '');
    if st in ('absent', 'off') then return public.clsdemo_cx_err('No class that day — change the class mark first'); end if;
    perform public.clsdemo_ba_setmarks(b, d, jsonb_build_object(coalesce(p->>'studentId', ''), coalesce(p->>'v', '')), me);
    if st = '' and coalesce(p->>'v', '') <> '' then
      s := public.clsdemo_ba_plansub(b->>'Batch ID', d);   -- a cover planned for the day: the substitute took it
      if s.id is not null then perform public.clsdemo_ba_setstatus(b, d, 'sub', s.sub_id, null, null, me);
      else perform public.clsdemo_ba_setstatus(b, d, 'held', null, null, null, me); end if;
    end if;
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, false),
      'marks', coalesce((select t.marks from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day = d), '{}'::jsonb));
  end if;

  if a = 'teacher' then
    tk := coalesce(p->>'teacherId', '');
    m := coalesce(to_date(nullif(p->>'month', '') || '-01', 'YYYY-MM-DD'), date_trunc('month', public.clsdemo_ba_today())::date);
    m_end := (m + interval '1 month' - interval '1 day')::date;
    return jsonb_build_object('result', 'success', 'month', to_char(m, 'YYYY-MM'),
      'batches', coalesce((select jsonb_agg(jsonb_build_object('batchId', x.data->>'Batch ID', 'name', x.data->>'Name',
                   'days', public.clsdemo_b_days(x.data->'Days'), 'time', x.data->>'Class Time', 'minutes', cls_util_int(x.data->'Minutes'),
                   'students', jsonb_array_length(public.clsdemo_ba_roster(x.data->>'Batch ID', public.clsdemo_ba_today())))
                   order by x.data->>'Batch ID')
                   from public.clsdemo_batches x
                  where not x.deleted and coalesce(nullif(x.data->>'Status', ''), 'Active') = 'Active' and x.data->>'Teacher ID' = tk), '[]'::jsonb),
      'held',    (select count(*) from public.clsdemo_batt t where t.day between m and m_end and t.status = 'held' and t.taken_by = tk),
      'subTook', (select count(*) from public.clsdemo_batt t where t.day between m and m_end and t.status = 'sub' and t.taken_by = tk),
      'absent',  (select count(*) from public.clsdemo_batt t where t.day between m and m_end and t.status = 'absent' and t.teacher_id = tk),
      'covered', (select count(*) from public.clsdemo_batt t where t.day between m and m_end and t.status = 'sub' and t.teacher_id = tk),
      'days', coalesce((select jsonb_agg(jsonb_build_object('batchId', t.batch_id, 'day', to_char(t.day, 'YYYY-MM-DD'), 'status', t.status,
                   'own', t.teacher_id = tk, 'takenBy', nullif(t.taken_by, ''), 'takenByName', public.clsdemo_cx_tname(nullif(t.taken_by, '')), 'present', (select count(*) from jsonb_each_text(t.marks) e where e.value = 'P'),
                   'absentN', (select count(*) from jsonb_each_text(t.marks) e where e.value = 'A')) order by t.day desc, t.batch_id)
                   from public.clsdemo_batt t where t.day between m and m_end and t.status <> '' and (t.taken_by = tk or t.teacher_id = tk)), '[]'::jsonb),
      'covers', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'batchId', x.batch_id, 'date', to_char(x.sdate, 'YYYY-MM-DD'),
                   'subId', x.sub_id, 'sub', public.clsdemo_cx_tname(x.sub_id), 'teacherId', x.teacher_id, 'teacher', public.clsdemo_cx_tname(x.teacher_id), 'note', x.note) order by x.sdate)
                   from public.clsdemo_bsubs x where x.status = 'planned' and (x.sub_id = tk or x.teacher_id = tk)
                    and x.sdate between public.clsdemo_ba_today() - 7 and public.clsdemo_ba_today() + 60), '[]'::jsonb));
  end if;

  return public.clsdemo_cx_err('Unknown action: ' || a);
end $$;
