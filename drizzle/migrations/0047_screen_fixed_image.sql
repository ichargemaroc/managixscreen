ALTER TABLE public.screens ADD COLUMN overlay_media_id uuid REFERENCES public.media(id) ON DELETE SET NULL, ADD COLUMN overlay_settings jsonb;
CREATE OR REPLACE FUNCTION public.validate_screen_overlay() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c jsonb; k text; v numeric;
BEGIN
 IF NEW.overlay_media_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.media WHERE id=NEW.overlay_media_id AND user_id=NEW.user_id AND type='image') THEN RAISE EXCEPTION 'INVALID_OVERLAY_IMAGE'; END IF;
 c:=NEW.overlay_settings;
 IF c IS NOT NULL THEN
  IF jsonb_typeof(c)<>'object' OR NOT(c ?& ARRAY['enabled','x','y','width','height','opacity']) OR jsonb_typeof(c->'enabled')<>'boolean' OR (c - ARRAY['enabled','x','y','width','height','opacity']) <> '{}'::jsonb THEN RAISE EXCEPTION 'INVALID_OVERLAY_SETTINGS'; END IF;
  FOREACH k IN ARRAY ARRAY['x','y','width','height','opacity'] LOOP
   IF jsonb_typeof(c->k)<>'number' THEN RAISE EXCEPTION 'INVALID_OVERLAY_SETTINGS'; END IF;
   v:=(c->>k)::numeric;
   IF v<0 OR v>100 OR (k IN ('width','height') AND v<1) THEN RAISE EXCEPTION 'INVALID_OVERLAY_SETTINGS'; END IF;
  END LOOP;
  IF (c->>'x')::numeric+(c->>'width')::numeric>100 OR (c->>'y')::numeric+(c->>'height')::numeric>100 THEN RAISE EXCEPTION 'INVALID_OVERLAY_BOUNDS'; END IF;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.validate_screen_overlay() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER validate_screen_overlay BEFORE INSERT OR UPDATE OF overlay_media_id,overlay_settings,user_id ON public.screens FOR EACH ROW EXECUTE FUNCTION public.validate_screen_overlay();
CREATE OR REPLACE FUNCTION public.device_content(p_device uuid,p_hash text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid uuid; s public.screens; pid uuid; manifest jsonb; music jsonb; overlay jsonb;
BEGIN
 sid:=public.device_screen(p_device,p_hash); SELECT * INTO s FROM public.screens WHERE id=sid;
 pid:=COALESCE(public.active_schedule_playlist(sid),s.playlist_id); manifest:=public.manifest_playlist(pid,s.user_id);
 IF s.sound_enabled THEN SELECT jsonb_build_object('id',m.track_id,'name',m.name,'path',m.path,'size',m.size,'enabled',m.enabled,'volume',m.volume,'pause_on_video',m.pause_on_video) INTO music FROM public.playlist_music m WHERE m.playlist_id=pid AND m.user_id=s.user_id; END IF;
 IF (s.overlay_settings->>'enabled')::boolean THEN SELECT jsonb_build_object('settings',s.overlay_settings,'media',public.manifest_media(m)) INTO overlay FROM public.media m WHERE m.id=s.overlay_media_id AND m.user_id=s.user_id AND m.type='image'; END IF;
 RETURN jsonb_build_object('screen_id',sid,'assignment_updated_at',s.assignment_updated_at,'display_rotation',s.display_rotation,'slide_transition',COALESCE(manifest->>'slide_transition','default'),'playlist',manifest,'background_music',music,'power',jsonb_build_object('override',s.power_override,'schedule',s.power_schedule),'image_overlay',overlay);
END; $$;
REVOKE ALL ON FUNCTION public.device_content(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.device_content(uuid,text) TO service_role;