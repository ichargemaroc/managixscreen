CREATE OR REPLACE FUNCTION public.billing_admin_delete_plan(p_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF EXISTS (SELECT 1 FROM public.subscriptions WHERE plan_id = p_id OR scheduled_plan_id = p_id) THEN
    RAISE EXCEPTION 'plan_in_use';
  END IF;
  DELETE FROM public.billing_plans WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'plan_not_found'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.billing_admin_delete_plan(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.billing_admin_delete_plan(uuid) TO authenticated;