-- POURQUOI : Uriel a validé l'e-mail du mardi sur un envoi de test (12/12/2026) ; il part désormais à
-- tous les exposants qui n'ont pas coupé les e-mails des Nouveautés.
-- 7 h UTC : 8 h l'hiver, 9 h l'été. Le mardi : le lundi, les exposants roulent.
SELECT cron.schedule('email-nouveaux-festivals', '0 7 * * 2', 'select public.festivals_lancer_email()');
