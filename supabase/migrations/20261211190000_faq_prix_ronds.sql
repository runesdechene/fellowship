-- POURQUOI — prix ajustés le 11/12/2026 pour tomber rond au mois (Uriel) : Éclaireur 4,90 € TTC par
-- mois (58,80 € TTC, 49 € HT par an), Conquérant 9,90 € (118,80 € TTC, 99 € HT par an).
update public.faq_questions set
  answer = 'L’Éclaireur coûte 4,90 € TTC par mois, payés à l’année (58,80 € TTC, soit 49 € HT). Conquérant, qui ajoute le bilan de chaque festival, coûte 9,90 € TTC par mois (118,80 € TTC, soit 99 € HT par an), à son prix de lancement. Les 14 premiers jours sont offerts, et tu arrêtes quand tu veux.'
where id = '32723350-1085-4b98-88ac-c05a6c4a92f5';
