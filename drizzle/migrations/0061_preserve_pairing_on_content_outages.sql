CREATE OR REPLACE FUNCTION public.device_content_bundle(p_device uuid, p_hash text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  authorized_screen uuid;
  content jsonb;
  entitlement jsonb;
  wall_data jsonb;
  layout_data jsonb;
  music_settings jsonb;
  music_tracks jsonb := '[]'::jsonb;
BEGIN
  -- Only a successful lookup proving missing authorization emits the legacy
  -- revocation marker. The credential lock prevents concurrent revocation.
  SELECT p.screen_id INTO authorized_screen
  FROM public.pairing_sessions p JOIN public.device_credentials c USING (device_id)
  WHERE p.device_id = p_device AND c.token_hash = p_hash
    AND c.revoked_at IS NULL AND p.status = 'paired'
  FOR UPDATE OF c;
  IF authorized_screen IS NULL THEN
    RAISE EXCEPTION 'DEVICE_CONTENT_UNAUTHORIZED';
  END IF;
  -- Never relabel a content/database failure as credential revocation.
  content := public.device_content(p_device, p_hash);
  entitlement := public.device_entitlement(p_device, p_hash);
  IF COALESCE((entitlement->>'active')::boolean, false) THEN
    wall_data := public.device_wall(p_device, p_hash);
    layout_data := public.device_layout(p_device, p_hash);
    IF wall_data IS NULL AND layout_data IS NULL THEN
      SELECT jsonb_build_object('enabled', p.music_enabled, 'volume', p.music_volume, 'pause_on_video', p.music_pause_on_video)
      INTO music_settings FROM public.screens s
      JOIN public.playlists p ON p.id = (content->'playlist'->>'id')::uuid AND p.user_id = s.user_id
      WHERE s.id = (content->>'screen_id')::uuid AND s.sound_enabled;
      IF music_settings IS NOT NULL AND COALESCE((music_settings->>'enabled')::boolean, false) THEN
        SELECT COALESCE(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'size', m.size, 'path', m.path) ORDER BY t.position, t.id), '[]'::jsonb)
        INTO music_tracks FROM public.playlist_music_tracks t
        JOIN public.media m ON m.id = t.media_id AND m.type = 'audio' AND m.size BETWEEN 1 AND 52428800
        JOIN public.screens s ON s.id = (content->>'screen_id')::uuid AND s.user_id = t.user_id AND s.user_id = m.user_id
        WHERE t.playlist_id = (content->'playlist'->>'id')::uuid;
      END IF;
    END IF;
  END IF;
  RETURN jsonb_build_object('content', content, 'entitlement', entitlement, 'wall', wall_data, 'layout', layout_data, 'music_settings', music_settings, 'music_tracks', music_tracks);
END;
$$;
REVOKE ALL ON FUNCTION public.device_content_bundle(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.device_content_bundle(uuid, text) TO service_role;