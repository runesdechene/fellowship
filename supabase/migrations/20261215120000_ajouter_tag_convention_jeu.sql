-- POURQUOI : les membres demandent une catégorie pour les conventions de jeu (jeux de société, jeux
-- de rôle) (Uriel, 15/12/2026). Les salons du livre restent sous « Littéraire ». Rangée juste à
-- côté de Geek ; couleurs modifiables ensuite depuis l'administration.
insert into public.tags (name, slug, bg_color, text_color, sort_order)
values ('Convention de jeu', 'convention-jeu', 'hsl(184 47% 22% / 0.1)', 'hsl(184 47% 30%)', 3);
