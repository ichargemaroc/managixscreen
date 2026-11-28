ALTER TABLE public.screens ADD COLUMN IF NOT EXISTS power_override text;
ALTER TABLE public.screens ADD COLUMN IF NOT EXISTS power_schedule jsonb;
ALTER TABLE public.screens DROP CONSTRAINT IF EXISTS screens_power_override_check;
ALTER TABLE public.screens ADD CONSTRAINT screens_power_override_check CHECK (power_override IS NULL OR power_override IN ('standby','awake'));

CREATE OR REPLACE FUNCTION public.validate_screen_power_schedule() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE d jsonb;
BEGIN
 IF NEW.power_schedule IS NULL THEN RETURN NEW; END IF;
 IF jsonb_typeof(NEW.power_schedule)<>'object'
  OR jsonb_typeof(NEW.power_schedule->'enabled')<>'boolean'
  OR COALESCE(NEW.power_schedule->>'start','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  OR COALESCE(NEW.power_schedule->>'end','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  OR length(COALESCE(NEW.power_schedule->>'timezone','')) NOT BETWEEN 1 AND 64
  OR NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name=NEW.power_schedule->>'timezone')
  OR jsonb_typeof(NEW.power_schedule->'days')<>'array'
  OR jsonb_array_length(NEW.power_schedule->'days')>7 THEN
  RAISE EXCEPTION 'Horaires de fonctionnement invalides';
 END IF;
 FOR d IN SELECT * FROM jsonb_array_elements(NEW.power_schedule->'days') LOOP
  IF jsonb_typeof(d)<>'number' OR (d::text)::int NOT BETWEEN 0 AND 6 THEN RAISE EXCEPTION 'Jour invalide'; END IF;
 END LOOP;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS validate_screen_power_schedule ON public.screens;
CREATE TRIGGER validate_screen_power_schedule BEFORE INSERT OR UPDATE OF power_schedule ON public.screens FOR EACH ROW EXECUTE FUNCTION public.validate_screen_power_schedule();

CREATE OR REPLACE FUNCTION public.device_content(p_device uuid,p_hash text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid uuid; s public.screens; pid uuid; manifest jsonb; music jsonb;
BEGIN
 sid:=public.device_screen(p_device,p_hash); SELECT * INTO s FROM public.screens WHERE id=sid;
 pid:=COALESCE(public.active_schedule_playlist(sid),s.playlist_id); manifest:=public.manifest_playlist(pid,s.user_id);
 IF s.sound_enabled THEN SELECT jsonb_build_object('id',m.track_id,'name',m.name,'path',m.path,'size',m.size,'enabled',m.enabled,'volume',m.volume,'pause_on_video',m.pause_on_video) INTO music FROM public.playlist_music m WHERE m.playlist_id=pid AND m.user_id=s.user_id; END IF;
 RETURN jsonb_build_object('screen_id',sid,'assignment_updated_at',s.assignment_updated_at,'display_rotation',s.display_rotation,'slide_transition',COALESCE(manifest->>'slide_transition','default'),'playlist',manifest,'background_music',music,'power',jsonb_build_object('override',s.power_override,'schedule',s.power_schedule));
END; $$;
REVOKE ALL ON FUNCTION public.device_content(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.device_content(uuid,text) TO service_role;