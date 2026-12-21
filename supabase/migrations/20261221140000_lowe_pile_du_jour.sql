-- La pile de Lowe se prépare une fois par jour (Uriel, 21/12/2026) : « tous les jours, Lowe te prépare
-- les trucs intéressants ; si tu reviens dans la journée, tu reviendras le lendemain ». Jusqu'ici
-- l'app recalculait la pile à chaque ouverture : une suggestion écartée laissait place à la suivante,
-- un compte à connaître au suivant, et une pile vidée se remplissait au rechargement.
-- La première ouverture du jour fige la liste des notes ; tous les appareils lisent la même.
-- Le jour où Lowe tournera côté serveur, il écrira ici la pile du matin.
-- Purement additif : le code déployé ne lit pas cette table.

CREATE TABLE public.copilot_days (
  actor_id uuid NOT NULL REFERENCES public.actors(id) ON DELETE CASCADE,
  -- Le jour du compte, à l'heure de Paris (todayIso de l'app).
  day date NOT NULL,
  -- Les identifiants des notes du jour (« payment:<festival> », « meet:<compte> »…), dans l'ordre.
  note_ids text[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_id, day)
);
ALTER TABLE public.copilot_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY copilot_days_own ON public.copilot_days
  FOR ALL USING (can_act_as(actor_id)) WITH CHECK (can_act_as(actor_id));
