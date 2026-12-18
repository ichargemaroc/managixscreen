-- Run with the privileged database tool. All fixtures roll back;
-- no existing screen or function is changed.
BEGIN;
DO $$
DECLARE sid uuid := gen_random_uuid(); owner_id uuid := gen_random_uuid(); did uuid := gen_random_uuid();
  token_hash text := md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text);
  observed text;
BEGIN
  INSERT INTO public.subscriptions(user_id, capacity, status) VALUES(owner_id, 2, 'active');
  INSERT INTO public.screens(id, user_id, name, pairing_code)
    VALUES(sid, owner_id, 'Isolated outage test', gen_random_uuid()::text);
  INSERT INTO public.pairing_sessions(device_id, pairing_code, status, screen_id, user_id)
    VALUES(did, gen_random_uuid()::text, 'paired', sid, owner_id);
  INSERT INTO public.device_credentials(device_id, token_hash) VALUES(did, token_hash);
  -- The HTTP unit tests inject content errors; this regression guard verifies
  -- the actual SQL wrapper cannot broadly relabel them as revocation.
  IF pg_get_functiondef('public.device_content_bundle(uuid,text)'::regprocedure)
    ~* 'EXCEPTION\s+WHEN\s+OTHERS' THEN
    RAISE EXCEPTION 'Content errors must propagate unchanged';
  END IF;
  IF public.device_content_bundle(did, token_hash)->'content'->>'screen_id' <> sid::text THEN
    RAISE EXCEPTION 'Authorized device cannot retrieve its content';
  END IF;
  UPDATE public.device_credentials SET revoked_at=now() WHERE device_id=did;
  observed := NULL;
  BEGIN
    PERFORM public.device_content_bundle(did, token_hash);
    RAISE EXCEPTION 'Unexpected authorized revoked device';
  EXCEPTION WHEN OTHERS THEN observed := SQLERRM; END;
  IF observed <> 'DEVICE_CONTENT_UNAUTHORIZED' THEN
    RAISE EXCEPTION 'Revocation marker missing: %', observed;
  END IF;
  RAISE NOTICE 'Content authorization and confirmed revocation tests passed';
END $$;
ROLLBACK;