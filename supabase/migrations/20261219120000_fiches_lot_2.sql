-- POURQUOI — lot 2 des fiches préparé par LOWE (note du 19/12/2026), appliqué sur le oui d'Uriel du
-- même jour : villes écrites comme au référentiel des communes, descriptions des éditions 2027,
-- liens d'inscription, sites et e-mails des organisateurs. Play Azur affichait l'e-mail d'Uriel.
-- Chaque ligne porte l'ancienne valeur : une fiche modifiée entre-temps n'est pas écrasée.
-- La Foire des Sorcières de Mâlain n'y est pas : sa date de clôture reste introuvable.

-- Une correction de données ne prévient personne (cf. 20261215090000_pays_trolls_arbor.sql).
ALTER TABLE events DISABLE TRIGGER on_event_updated;

UPDATE events e SET city = v.city FROM (VALUES
  ('4003be9c', 'Avignon, l''île de la barthelasse', 'Avignon'),
  ('d3b67446', 'bernay', 'Bernay'),
  ('45424a48', 'Bourg en Bresse ', 'Bourg-en-Bresse'),
  ('b3090afc', 'Brignole', 'Brignoles'),
  ('214134d5', 'Brugières', 'Bruguières'),
  ('168c0ed3', 'Clermont ferrand', 'Clermont-Ferrand'),
  ('6e29d72a', 'Clermont-Ferrand ', 'Clermont-Ferrand'),
  ('4bf2cb0e', 'Colmars les alpes ', 'Colmars'),
  ('c498caf0', 'Montcul', 'Colombier-Saugnieu'),
  ('dd4bd560', 'Corde sur ciel', 'Cordes-sur-Ciel'),
  ('791d5c9e', 'cusset', 'Cusset'),
  ('76f0efe0', 'D''Embrun', 'Embrun'),
  ('a8305b94', 'Épinal ', 'Épinal'),
  ('ad38697f', 'Ferney Voltaire', 'Ferney-Voltaire'),
  ('7382c976', 'Haute-rivoire ', 'Haute-Rivoire'),
  ('1ca492ab', 'l''Isle sur le sorgue ', 'L''Isle-sur-la-Sorgue'),
  ('d7e26ebc', 'La garde', 'La Garde'),
  ('7a98357a', 'La Reole ', 'La Réole'),
  ('b9926d82', 'La souterraine', 'La Souterraine'),
  ('5068eec7', 'La marche sur saone', 'Lamarche-sur-Saône'),
  ('7e0cf85a', 'le havre', 'Le Havre'),
  ('2445b61d', 'Le Vernet la Varenne ', 'Le Vernet-Chaméane'),
  ('4ddf04e0', 'Penne mirabeau', 'Les Pennes-Mirabeau'),
  ('16ad2b15', 'Locquignol ', 'Locquignol'),
  ('cd99de80', 'Merville Franceville Plage', 'Merville-Franceville-Plage'),
  ('23b5fc83', 'Monestiés ', 'Monestiés'),
  ('4c83e069', 'MONS', 'Mons'),
  ('a1baaba9', 'Montpellier ', 'Montpellier'),
  ('43614d08', 'Morieres les Avignon ', 'Morières-lès-Avignon'),
  ('c3f9c5a6', 'Orange ', 'Orange'),
  ('742a5c44', 'Peyrolles en Provence', 'Peyrolles-en-Provence'),
  ('791c646f', 'Peyrolles en Provence', 'Peyrolles-en-Provence'),
  ('a47dd1f0', 'provins ', 'Provins'),
  ('b93e445b', 'Rieux minervois', 'Rieux-Minervois'),
  ('5185da5b', 'St-Amand-Montrond', 'Saint-Amand-Montrond'),
  ('86681c51', 'Saint chaptes', 'Saint-Chaptes'),
  ('223c02b8', 'Saint Ciers sur Gironde', 'Saint-Ciers-sur-Gironde'),
  ('77b555fb', 'Saint Jean d''Aulps', 'Saint-Jean-d''Aulps'),
  ('c32ad8e4', 'Saint Jean d''Aulps', 'Saint-Jean-d''Aulps'),
  ('4d5a14d2', 'Saint-maurice-de-gourdans', 'Saint-Maurice-de-Gourdans'),
  ('819051ec', 'Thonon', 'Thonon-les-Bains'),
  ('22665f33', 'Usclas', 'Usclas-d''Hérault'),
  ('5f4238b5', 'Usclas', 'Usclas-d''Hérault')
) v(id, avant, city) WHERE left(e.id::text, 8) = v.id AND e.city = v.avant;

UPDATE events e SET description = v.description FROM (VALUES
  ('2b1624c8', '<p>Deux jours de pop culture au Parc des Expositions d''Avignon : manga, jeux vidéo, cinéma et séries, cosplay, invités, animations, boutiques et créateurs. La 10e édition se tient les 6 et 7 février 2027.</p>'),
  ('8694d5a0', '<p>Première édition de la convention geek et culture asiatique de l''équipe de Kamo Con, les 13 et 14 février 2027 à Micropolis, le parc des expositions de Besançon.</p>'),
  ('6bb07393', '<p>Convention dédiée aux cultures geek et asiatique : mangas, jeux vidéo, cosplay et pop culture. La 5e édition se tient les 3 et 4 avril 2027 au Parc des Expositions de Dijon.</p>'),
  ('214134d5', '<p>Festival des cultures de l''imaginaire, du fantastique et du médiéval, sur le site du Bascala et son parc de 5 hectares. Marché artisanal d''environ 150 artisans, salon du livre de l''imaginaire, concerts folk, celtiques et nordiques, reconstitutions et jeux. Du 6 au 9 mai 2027.</p>'),
  ('15791648', '<p>Salon parisien de la fantasy et de l''imaginaire, organisé par l''association Imagin''Con. La 14e édition se tient du 15 au 17 mai 2027 au Parc Floral de Paris.</p>'),
  ('184fe94f', '<p>Festival médiéval-fantastique inspiré de l''œuvre de Tolkien, porté par un collectif d''associations et de bénévoles. L''édition 2026 réunissait plus de 80 exposants, des concerts, des conférences et des combats à l''épée. Du 15 au 17 mai 2027.</p>'),
  ('ea4475f7', '<p>Festival des littératures de l''imaginaire créé en 2002 par la Ville d''Épinal, gratuit, plus de 40 000 visiteurs. Des espaces y sont loués aux artisans, créateurs, éditeurs et auteurs. La 26e édition se tient du 27 au 30 mai 2027 au Parc du Cours.</p>')
) v(id, description) WHERE left(e.id::text, 8) = v.id AND coalesce(trim(e.description), '') = '';

UPDATE events e SET registration_url = v.url FROM (VALUES
  ('2b1624c8', NULL, 'https://www.geekexpoavignon.fr/contact-2027/'),
  ('6222c580', NULL, 'https://normannia-ffm.fr/'),
  ('7e0cf85a', NULL, 'https://breizhcon.bzh/le-havre/exposer-le-havre/'),
  ('87f3f6f0', NULL, 'https://foiredebrignoles.fr/pre-demande-exposant/'),
  ('6bb07393', NULL, 'https://kamocon.fr/stands/'),
  ('ea4475f7', NULL, 'https://www.imaginales.fr/le-programme/exposants-imaginales-2026/'),
  ('cd99de80', NULL, 'https://cidreetdragon.eu/pratique/marchands'),
  ('f402c0c8', NULL, 'https://www.festival-interceltique.bzh/contact/'),
  ('168c0ed3', 'https://www.clermontgeek.com/content/liste-exposant?page=1', 'https://exposant.gl-events.com/clermontgeek-2027/inscription')
) v(id, avant, url) WHERE left(e.id::text, 8) = v.id AND e.registration_url IS NOT DISTINCT FROM v.avant;

UPDATE events e SET external_url = v.url FROM (VALUES
  ('15791648', 'https://www.salon-fantastique.com/'),
  ('184fe94f', 'https://terresderohan.fr/'),
  ('214134d5', 'https://www.echosetmerveilles.com/'),
  ('8694d5a0', 'https://kamopolis.fr/')
) v(id, url) WHERE left(e.id::text, 8) = v.id AND e.external_url IS NULL;

UPDATE events e SET contact_email = v.email FROM (VALUES
  ('214134d5', NULL, 'artisans.echos@gmail.com'),
  ('cf8aa173', 'contact@runesdechene.com', 'contact@playazur.fr'),
  ('6bb07393', 'kamo.event@gmail.com.', 'kamo.event@gmail.com')
) v(id, avant, email) WHERE left(e.id::text, 8) = v.id AND e.contact_email IS NOT DISTINCT FROM v.avant;

ALTER TABLE events ENABLE TRIGGER on_event_updated;

-- Kamo Con : ses versions suivent, pour qu'un retour à l'une d'elles ne remette pas l'e-mail fautif.
UPDATE event_versions SET contact_email = 'kamo.event@gmail.com'
 WHERE left(event_id::text, 8) = '6bb07393' AND contact_email = 'kamo.event@gmail.com.';
