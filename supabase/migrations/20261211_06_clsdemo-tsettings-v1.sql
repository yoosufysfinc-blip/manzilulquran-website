-- clsdemo-tsettings-v1.sql — Demo admin class sheet only (clsdemo_). 2026-12-11.
-- Settings → TEACHER PAGE (the academy's WhatsApp group is admin + help desk + students, never the teacher):
--   waInvite  false  "Invite on WhatsApp" / "Both" on the teacher page (individual and batch)
--   waShare   false  "Share on WhatsApp" for a Qur'an passage on the teacher page
--   officeWa  '917025070415'  the office's WhatsApp number: leave requests and "Contact office"
-- clsdemo_csettings (admin) keeps the other keys exactly as before.
-- clsdemo_tcfg(p_session) gives a signed-in teacher only these three.

create or replace function public.clsdemo_csettings(p jsonb default '{}'::jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  a   text  := coalesce(p->>'action', 'get');
  v   jsonb := case when jsonb_typeof(p->'v') = 'object' then p->'v' else '{}'::jsonb end;
  def jsonb := '{"chat": false, "signin": false, "calDays": 36, "minutes": 45, "heldChat": true,
                 "waInvite": false, "waShare": false, "officeWa": "917025070415"}'::jsonb;
  cur jsonb; nx jsonb; ph text;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then
    return jsonb_build_object('result', 'error', 'error', 'Not signed in as an admin');
  end if;
  select value into cur from public.clsdemo_settings where key = 'classDefaults';
  cur := def || case when jsonb_typeof(cur) = 'object' then cur else '{}'::jsonb end;
  if a = 'set' then
    nx := cur;
    if v ? 'chat'     then nx := nx || jsonb_build_object('chat',     coalesce(v->>'chat', '') = 'true'); end if;
    if v ? 'signin'   then nx := nx || jsonb_build_object('signin',   coalesce(v->>'signin', '') = 'true'); end if;
    if v ? 'heldChat' then nx := nx || jsonb_build_object('heldChat', coalesce(v->>'heldChat', '') = 'true'); end if;
    if v ? 'waInvite' then nx := nx || jsonb_build_object('waInvite', coalesce(v->>'waInvite', '') = 'true'); end if;
    if v ? 'waShare'  then nx := nx || jsonb_build_object('waShare',  coalesce(v->>'waShare', '') = 'true'); end if;
    if v ? 'officeWa' then
      ph := regexp_replace(coalesce(v->>'officeWa', ''), '\D', '', 'g');
      if length(ph) = 10 then ph := '91' || ph; end if;
      if length(ph) not between 11 and 15 then
        return jsonb_build_object('result', 'error', 'error', 'Office WhatsApp number: give 10 digits, or the full number with the country code');
      end if;
      nx := nx || jsonb_build_object('officeWa', ph);
    end if;
    if coalesce(v->>'calDays', '') ~ '^\d{1,3}$' then nx := nx || jsonb_build_object('calDays', least(40, greatest(1, (v->>'calDays')::int))); end if;
    if coalesce(v->>'minutes', '') ~ '^\d{1,3}$' then nx := nx || jsonb_build_object('minutes', least(180, greatest(15, (v->>'minutes')::int))); end if;
    if nx is distinct from cur then
      insert into public.clsdemo_settings (key, value, updated_at) values ('classDefaults', nx, now())
      on conflict (key) do update set value = excluded.value, updated_at = now();
      insert into public.clsdemo_log (kind, ref, what, by_, data)
      values ('settings', 'classDefaults', 'Class sheet settings changed', coalesce(auth.jwt()->>'email', ''), jsonb_build_object('from', cur, 'to', nx));
    end if;
    cur := nx;
  elsif a <> 'get' then
    return jsonb_build_object('result', 'error', 'error', 'Unknown action: ' || a);
  end if;
  return jsonb_build_object('result', 'success', 'v', cur);
end $function$;

create or replace function public.clsdemo_tcfg(p_session text default '')
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare tid text; cur jsonb;
begin
  tid := public.clsdemo_t_session(p_session);
  if tid is null then return jsonb_build_object('result', 'error', 'error', 'signed_out'); end if;
  select value into cur from public.clsdemo_settings where key = 'classDefaults';
  cur := '{"waInvite": false, "waShare": false, "officeWa": "917025070415"}'::jsonb
         || case when jsonb_typeof(cur) = 'object' then cur else '{}'::jsonb end;
  return jsonb_build_object('result', 'success',
    'waInvite', coalesce((cur->>'waInvite')::boolean, false),
    'waShare',  coalesce((cur->>'waShare')::boolean, false),
    'officeWa', coalesce(nullif(cur->>'officeWa', ''), '917025070415'));
end $function$;
revoke all on function public.clsdemo_tcfg(text) from public;
grant execute on function public.clsdemo_tcfg(text) to anon, authenticated;
