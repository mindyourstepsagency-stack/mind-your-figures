CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  company text NOT NULL CHECK (company IN ('mys','li','alg')),
  kind text NOT NULL CHECK (kind IN ('in','uit')),
  description text NOT NULL DEFAULT 'Boeking',
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  booked_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own bookings" ON public.bookings FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX bookings_user_date ON public.bookings (user_id, booked_on desc);

CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  business text NOT NULL,
  contact text,
  sector text,
  source text NOT NULL DEFAULT 'Instagram',
  stage text NOT NULL DEFAULT 'Prospect',
  service text NOT NULL DEFAULT 'Website',
  problem text,
  notes text,
  value numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;
GRANT ALL ON public.leads TO service_role;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own leads" ON public.leads FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX leads_user_created ON public.leads (user_id, created_at desc);

CREATE TABLE public.trades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  traded_on date NOT NULL DEFAULT current_date,
  instrument text NOT NULL,
  direction text NOT NULL DEFAULT 'Long' CHECK (direction IN ('Long','Short')),
  grade text NOT NULL DEFAULT 'A',
  r_result numeric(8,2) NOT NULL DEFAULT 0,
  pnl numeric(12,2) NOT NULL DEFAULT 0,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trades TO authenticated;
GRANT ALL ON public.trades TO service_role;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own trades" ON public.trades FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX trades_user_date ON public.trades (user_id, traded_on desc);

ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings, public.leads, public.trades;