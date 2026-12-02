CREATE TABLE public.work_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  seconds integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_sessions TO authenticated;
GRANT ALL ON public.work_sessions TO service_role;
ALTER TABLE public.work_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX work_sessions_user_idx ON public.work_sessions(user_id, started_at);
CREATE POLICY "own sessions select" ON public.work_sessions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own sessions insert" ON public.work_sessions FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own sessions update" ON public.work_sessions FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own sessions delete" ON public.work_sessions FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
ALTER TABLE public.leads ADD COLUMN next_action text NOT NULL DEFAULT '';
ALTER TABLE public.leads ADD COLUMN next_action_date date;
ALTER PUBLICATION supabase_realtime ADD TABLE public.work_sessions;