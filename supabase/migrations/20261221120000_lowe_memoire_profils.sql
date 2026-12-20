-- Lowe, le copilote de l'accueil, retient chaque réponse d'un compte, sur tous ses appareils :
-- jusqu'ici « Plus tard » vivait dans le navigateur, et le téléphone avait tout oublié.
-- Le profil est écrit chaque matin par une routine IA (Uriel, 21/12/2026) à partir de cette mémoire
-- et des dates du compte ; l'app le lit pour trier ses notes, et s'en passe s'il manque.
-- Purement additif : le code déployé ne lit aucune de ces tables.

-- Une ligne par note répondue : la dernière réponse fait foi.
CREATE TABLE public.copilot_answers (
  actor_id uuid NOT NULL REFERENCES public.actors(id) ON DELETE CASCADE,
  -- L'identifiant stable de la note : « meet:<compte> », « suggestion:<festival> », « payment:<festival> »…
  note_id text NOT NULL,
  kind text NOT NULL,
  answer text NOT NULL CHECK (answer IN ('yes', 'no', 'later')),
  -- Jusqu'à quand la note se tait ; vide : pour toujours (un « non ») ou sans objet (un « oui »).
  until timestamptz,
  answered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_id, note_id)
);
ALTER TABLE public.copilot_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY copilot_answers_own ON public.copilot_answers
  FOR ALL USING (can_act_as(actor_id)) WITH CHECK (can_act_as(actor_id));

-- Le profil d'un compte, tel que la routine du matin le comprend. Le compte le lit, ne l'écrit pas :
-- seule la routine écrit, avec la clé de service.
CREATE TABLE public.copilot_profiles (
  actor_id uuid PRIMARY KEY REFERENCES public.actors(id) ON DELETE CASCADE,
  -- { portrait, likes: [catégories], avoids: [catégories] } ; d'autres champs viendront avec la routine.
  profile jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.copilot_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY copilot_profiles_read_own ON public.copilot_profiles
  FOR SELECT USING (can_act_as(actor_id));
