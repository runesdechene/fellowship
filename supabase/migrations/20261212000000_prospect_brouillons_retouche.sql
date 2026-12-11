-- POURQUOI — un brouillon du lot du jour suit le modèle tant qu'Uriel ne l'a pas retouché : il a
-- corrigé son modèle et le lot gardait l'ancien texte (11/12/2026). `retouche_le` dit qu'un humain a
-- réécrit l'objet ou le texte dans l'aperçu ; nul, le texte se remplit depuis la version actuelle du
-- modèle, à l'affichage comme à l'envoi.

alter table public.prospect_brouillons add column retouche_le timestamptz;
