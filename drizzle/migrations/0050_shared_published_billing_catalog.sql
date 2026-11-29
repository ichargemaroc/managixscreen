DO $migration$
DECLARE
 item record;
 definition text;
 before_state text;
 after_state text;
BEGIN
 SELECT md5(COALESCE(string_agg(to_jsonb(s)::text, '|' ORDER BY user_id), '')) INTO before_state FROM public.subscriptions s;
 FOR item IN SELECT * FROM (VALUES
 ('public.billing_my_account()', '(published AND catalog_version=s.catalog_version)', 'published'),
 ('public.public_pricing()', ' AND catalog_version=''launch_2026''', ''),
 ('public.billing_launch_quote(uuid,uuid,text)', ' AND catalog_version=s.catalog_version', ''),
 ('public.billing_schedule_downgrade(uuid,uuid[])', ' AND catalog_version=s.catalog_version', '')
 ) AS changes(signature, old_text, new_text)
 LOOP
  SELECT pg_get_functiondef(item.signature::regprocedure) INTO definition;
  IF position(item.old_text IN definition)=0 THEN RAISE EXCEPTION 'Unexpected billing function definition: %', item.signature; END IF;
  EXECUTE replace(definition,item.old_text,item.new_text);
 END LOOP;
 -- Configurable and quote-only published plans also belong to the shared catalog.
 SELECT pg_get_functiondef('public.public_pricing()'::regprocedure) INTO definition;
 EXECUTE replace(definition,' AND monthly_amount IS NOT NULL','');
 SELECT md5(COALESCE(string_agg(to_jsonb(s)::text, '|' ORDER BY user_id), '')) INTO after_state FROM public.subscriptions s;
 IF before_state IS DISTINCT FROM after_state THEN RAISE EXCEPTION 'Existing subscriptions must remain unchanged'; END IF;
 IF (SELECT jsonb_array_length(public.public_pricing()->'plans')) <> (SELECT count(*) FROM public.billing_plans WHERE published) THEN RAISE EXCEPTION 'All published plans must be visible in the shared catalog'; END IF;
END $migration$;
COMMENT ON COLUMN public.billing_plans.catalog_version IS 'Historical compatibility metadata; published plans are offered in one shared catalog.';
COMMENT ON COLUMN public.subscriptions.catalog_version IS 'Historical signup metadata; does not restrict available published plans.';