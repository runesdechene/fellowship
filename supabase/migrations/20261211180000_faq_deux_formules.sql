-- POURQUOI — la FAQ annonçait encore « 9,99 € HT par mois, ou 99,90 € HT par an » et parlait du
-- « Pro ». Depuis le 11/12/2026 : Éclaireur à 59 € TTC par an, Conquérant à 119 € TTC (Uriel).
update public.faq_questions set
  question = 'Combien coûte Fellowship ?',
  answer = 'L’Éclaireur coûte 59 € TTC par an (49,17 € HT). Conquérant, qui ajoute le bilan de chaque festival, coûte 119 € TTC par an (99,17 € HT), à son prix de lancement. Les 14 premiers jours sont offerts, et tu arrêtes quand tu veux.'
where id = '32723350-1085-4b98-88ac-c05a6c4a92f5';

update public.faq_questions set
  answer = 'Oui. L’Explorer et ton calendrier sur six mois, la communauté et ta vitrine sont gratuits, sans carte bancaire. L’Éclaireur ouvre toute l’année.'
where id = 'c8fcfe48-ab73-4a14-a34e-d82629b7c94e';

update public.faq_questions set
  answer = 'L’Éclaireur te prévient avant chaque clôture, et dès qu’un festival que tu as fait annonce sa nouvelle édition.'
where id = '11136b58-a7bb-4864-a898-5a98f6ef85a0';
