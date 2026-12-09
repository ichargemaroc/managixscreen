CREATE FUNCTION public.set_playlist_ticker_target(p_hash text, p_text text, p_enabled boolean, p_playlist_name text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE k public.playlist_ticker_keys; target public.playlists; target_ids uuid[]; resolved_name text;
BEGIN
  SELECT * INTO k FROM public.playlist_ticker_keys WHERE token_hash=p_hash FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('status',401); END IF;
  IF p_text IS NULL OR length(p_text)>500 OR (p_playlist_name IS NOT NULL AND btrim(p_playlist_name)='') THEN RETURN jsonb_build_object('status',400); END IF;
  resolved_name := btrim(p_playlist_name);
  -- The key's existing playlist binding is the authorization scope, NOT all owner playlists.
  -- Lock authorized candidates before counting; never select an arbitrary name match.
  SELECT array_agg(candidate.id) INTO target_ids FROM (
    SELECT p.id FROM public.playlists p
    WHERE p.id=k.playlist_id AND p.user_id=k.owner_id
      AND (p_playlist_name IS NULL OR p.name COLLATE "C" = resolved_name COLLATE "C")
    ORDER BY p.id FOR UPDATE
  ) candidate;
  IF COALESCE(cardinality(target_ids),0)=0 THEN RETURN jsonb_build_object('status',404); END IF;
  IF cardinality(target_ids)>1 THEN RETURN jsonb_build_object('status',409); END IF;
  UPDATE public.playlists SET ticker=COALESCE(ticker,'{"mode":"loop","seconds":30}'::jsonb)
    || jsonb_build_object('text',p_text,'enabled',COALESCE(p_enabled,(ticker->>'enabled')::boolean,true)),updated_at=now()
    WHERE id=target_ids[1] AND user_id=k.owner_id RETURNING * INTO target;
  IF NOT FOUND THEN RETURN jsonb_build_object('status',404); END IF;
  UPDATE public.playlist_ticker_keys SET last_used_at=now() WHERE playlist_id=k.playlist_id;
  INSERT INTO public.device_commands(screen_id,device_id,user_id,command)
    SELECT p.screen_id,p.device_id,k.owner_id,'refresh_content' FROM public.pairing_sessions p JOIN public.device_credentials c USING(device_id)
    WHERE p.user_id=k.owner_id AND p.status='paired' AND c.revoked_at IS NULL
      AND (SELECT count(*) FROM public.device_commands d WHERE d.device_id=p.device_id AND d.status IN ('pending','delivered') AND d.expires_at>now())<20;
  RETURN jsonb_build_object('status',200,'playlist_name',target.name);
END $$;
REVOKE ALL ON FUNCTION public.set_playlist_ticker_target(text,text,boolean,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_playlist_ticker_target(text,text,boolean,text) TO service_role;