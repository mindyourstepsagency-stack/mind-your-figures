ALTER TABLE public.leads ADD COLUMN client_plan jsonb;
COMMENT ON COLUMN public.leads.client_plan IS 'Client plan input and generated plan snapshot, saved together with the lead.';