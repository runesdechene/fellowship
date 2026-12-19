-- POURQUOI — la fiche publique « Test » (adresse test-2026), créée le 07/04/2026 pour un essai,
-- s'affichait dans l'annuaire. Uriel a dit oui à sa suppression définitive le 19/12/2026. Relu juste
-- avant : aucune participation, aucun bilan, avis, note, message ni notification n'y est attaché.
DELETE FROM events WHERE id = 'cdfb46fc-52e6-4aa0-9818-c865e4a7e427' AND name = 'Test';
