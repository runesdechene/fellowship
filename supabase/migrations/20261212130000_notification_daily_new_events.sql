-- POURQUOI : chaque soir, une notification nomme les festivals ajoutés (Uriel, 12/12/2026).
-- Seule dans sa migration : une valeur d'enum ne sert pas dans la transaction qui l'ajoute.
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'daily_new_events';
