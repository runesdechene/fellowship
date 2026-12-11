-- POURQUOI — le Prospecteur (agent du matin) remplace les dix mails par jour de Mathéo : il prépare
-- le lot du jour en brouillons, Uriel les valide et les envoie depuis la page Prospection de
-- l'admin (11/12/2026). Un brouillon par prospect au plus : jamais deux fois le même lot.
-- L'envoi passe toujours par prospect-send ; le brouillon est effacé une fois parti.

create table public.prospect_brouillons (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null unique references public.prospects (id) on delete cascade,
  template_id uuid references public.prospect_templates (id) on delete set null,
  subject text not null,
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.prospect_brouillons enable row level security;

create policy prospect_brouillons_admin on public.prospect_brouillons
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
