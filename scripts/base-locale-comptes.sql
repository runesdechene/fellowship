-- QUOI     — de faux comptes pour la base LOCALE : huit exposants inventés (personne + enseigne, avatars),
--            leurs participations et amitiés, et Runes de Chêne recréée d'après ses données publiques
--            de production, rattachée au compte local contact@runesdechene.com.
-- POURQUOI — la base locale copie le schéma et les fiches publiques, jamais les comptes : sans eux, le
--            podium, « Les plus suivis » et les amis restent vides (Uriel, 14/12/2026).
-- ATTENTION — LOCAL SEULEMENT. Se joue après scripts/base-locale.sh :
--   docker exec -i supabase_db_fellowship psql -U postgres -d postgres -f - < scripts/base-locale-comptes.sql
--   Les avatars viennent de api.dicebear.com (illustrations, aucune vraie personne). Rejouable.

begin;

-- 1. Les personnes : la création dans auth.users pose l'acteur et la ligne users (handle_new_user).
--    Pas de mot de passe : on se connecte par code, reçu dans Mailpit (http://127.0.0.1:54324).
with p(id, email) as (values
  ('10000000-0000-4000-8000-000000000001'::uuid, 'camille@fellowship.test'),
  ('10000000-0000-4000-8000-000000000002'::uuid, 'mathis@fellowship.test'),
  ('10000000-0000-4000-8000-000000000003'::uuid, 'lea@fellowship.test'),
  ('10000000-0000-4000-8000-000000000004'::uuid, 'hugo@fellowship.test'),
  ('10000000-0000-4000-8000-000000000005'::uuid, 'ines@fellowship.test'),
  ('10000000-0000-4000-8000-000000000006'::uuid, 'theo@fellowship.test'),
  ('10000000-0000-4000-8000-000000000007'::uuid, 'jade@fellowship.test'),
  ('10000000-0000-4000-8000-000000000008'::uuid, 'nora@fellowship.test'))
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email, '', now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from p
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, json_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now()
from auth.users u
where u.email like '%@fellowship.test' and u.email <> 'exposant@fellowship.test'
  and not exists (select 1 from auth.identities i where i.user_id = u.id);

update users u set display_name = v.name, city = v.city,
  avatar_url = 'https://api.dicebear.com/9.x/notionists/svg?backgroundColor=f3d9a4,e9d6c2,c9b8ff,9fe3e0&seed=' || v.name
from (values
  ('10000000-0000-4000-8000-000000000001'::uuid, 'Camille', 'Rennes'),
  ('10000000-0000-4000-8000-000000000002'::uuid, 'Mathis', 'Lyon'),
  ('10000000-0000-4000-8000-000000000003'::uuid, 'Léa', 'Toulouse'),
  ('10000000-0000-4000-8000-000000000004'::uuid, 'Hugo', 'Nantes'),
  ('10000000-0000-4000-8000-000000000005'::uuid, 'Inès', 'Lille'),
  ('10000000-0000-4000-8000-000000000006'::uuid, 'Théo', 'Bordeaux'),
  ('10000000-0000-4000-8000-000000000007'::uuid, 'Jade', 'Strasbourg'),
  ('10000000-0000-4000-8000-000000000008'::uuid, 'Nora', 'Montpellier')) v(id, name, city)
where u.actor_id = v.id;

-- 2. Les enseignes. Les trois « Exposant test » de LOWE (…0a, …0b, …0c) deviennent les trois premières :
--    le podium garde ses chiffres et gagne des noms et des avatars.
insert into actors (id, kind) values
  ('00000000-0000-4000-8000-00000000000a', 'entity'), ('00000000-0000-4000-8000-00000000000b', 'entity'),
  ('00000000-0000-4000-8000-00000000000c', 'entity'), ('00000000-0000-4000-8000-00000000000d', 'entity'),
  ('00000000-0000-4000-8000-00000000000e', 'entity'), ('00000000-0000-4000-8000-00000000000f', 'entity'),
  ('00000000-0000-4000-8000-000000000010', 'entity'), ('00000000-0000-4000-8000-000000000011', 'entity')
on conflict (id) do nothing;

insert into entities (actor_id, type, brand_name, public_slug) values
  ('00000000-0000-4000-8000-00000000000a', 'exposant', 'x', null), ('00000000-0000-4000-8000-00000000000b', 'exposant', 'x', null),
  ('00000000-0000-4000-8000-00000000000c', 'exposant', 'x', null), ('00000000-0000-4000-8000-00000000000d', 'exposant', 'x', null),
  ('00000000-0000-4000-8000-00000000000e', 'exposant', 'x', null), ('00000000-0000-4000-8000-00000000000f', 'exposant', 'x', null),
  ('00000000-0000-4000-8000-000000000010', 'exposant', 'x', null), ('00000000-0000-4000-8000-000000000011', 'exposant', 'x', null)
on conflict (actor_id) do nothing;

update entities e set brand_name = v.brand, public_slug = v.slug, craft_type = v.craft, bio = v.bio,
  city = v.city, location = v.city,
  avatar_url = 'https://api.dicebear.com/9.x/glass/svg?seed=' || v.slug
from (values
  ('00000000-0000-4000-8000-00000000000a'::uuid, 'Atelier des Brumes', 'atelier-des-brumes', 'Maroquinerie', 'Sacs et bourses en cuir tanné végétal, cousus main.', 'Rennes'),
  ('00000000-0000-4000-8000-00000000000b'::uuid, 'La Forge de Lune', 'la-forge-de-lune', 'Forge', 'Couteaux, cornes à boire et ferronnerie d''inspiration nordique.', 'Lyon'),
  ('00000000-0000-4000-8000-00000000000c'::uuid, 'Bois Dormant', 'bois-dormant', 'Bois tourné', 'Bols, chopes et jeux anciens tournés dans le bois local.', 'Toulouse'),
  ('00000000-0000-4000-8000-00000000000d'::uuid, 'Plume & Parchemin', 'plume-et-parchemin', 'Calligraphie', 'Enluminures, sceaux de cire et carnets reliés.', 'Nantes'),
  ('00000000-0000-4000-8000-00000000000e'::uuid, 'Hydromel des Trois Corbeaux', 'hydromel-des-trois-corbeaux', 'Hydromel', 'Hydromels artisanaux, du sec au liquoreux.', 'Lille'),
  ('00000000-0000-4000-8000-00000000000f'::uuid, 'Les Fils d''Yrah', 'les-fils-d-yrah', 'Tissage', 'Capes, tuniques et galons tissés aux cartons.', 'Bordeaux'),
  ('00000000-0000-4000-8000-000000000010'::uuid, 'Céramiques Sauvages', 'ceramiques-sauvages', 'Céramique', 'Grès émaillé, gobelets et pichets de taverne.', 'Strasbourg'),
  ('00000000-0000-4000-8000-000000000011'::uuid, 'Le Grimoire Vert', 'le-grimoire-vert', 'Librairie', 'Livres de fantasy, contes et bestiaires illustrés.', 'Montpellier')
) v(id, brand, slug, craft, bio, city)
where e.actor_id = v.id;

insert into memberships (user_actor_id, entity_actor_id, role)
select p, e, 'owner' from (values
  ('10000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-00000000000a'::uuid),
  ('10000000-0000-4000-8000-000000000002'::uuid, '00000000-0000-4000-8000-00000000000b'::uuid),
  ('10000000-0000-4000-8000-000000000003'::uuid, '00000000-0000-4000-8000-00000000000c'::uuid),
  ('10000000-0000-4000-8000-000000000004'::uuid, '00000000-0000-4000-8000-00000000000d'::uuid),
  ('10000000-0000-4000-8000-000000000005'::uuid, '00000000-0000-4000-8000-00000000000e'::uuid),
  ('10000000-0000-4000-8000-000000000006'::uuid, '00000000-0000-4000-8000-00000000000f'::uuid),
  ('10000000-0000-4000-8000-000000000007'::uuid, '00000000-0000-4000-8000-000000000010'::uuid),
  ('10000000-0000-4000-8000-000000000008'::uuid, '00000000-0000-4000-8000-000000000011'::uuid)) v(p, e)
where not exists (select 1 from memberships m where m.user_actor_id = v.p and m.entity_actor_id = v.e);

-- 3. Runes de Chêne, recopiée de la production (données publiques de la vitrine), même identifiant.
insert into actors (id, kind) values ('558a7cf4-29d3-49ba-bba9-ffb015c97c20', 'entity') on conflict (id) do nothing;
insert into entities (actor_id, type, brand_name, craft_type, bio, banner_url, avatar_url, public_slug, city,
  postal_code, links, banner_position, location, plan, formule)
values ('558a7cf4-29d3-49ba-bba9-ffb015c97c20', 'exposant', 'Runes de Chêne', 'Marque de vêtement',
  E'Porte l''Histoire & scanne ton t-shirt pour découvrir son récit & ses anecdotes 📲\nImpression en Bretagne | 100% biologique | Œuvres d''Artistes\n3500+ lieux anciens sortis de l''oubli',
  'https://trbxpsknbtisqwefqoub.supabase.co/storage/v1/object/public/entity-gallery/558a7cf4-29d3-49ba-bba9-ffb015c97c20/cover/1779954638832-6r8cgm.webp',
  'https://trbxpsknbtisqwefqoub.supabase.co/storage/v1/object/public/avatars/a7ad4ea6-5009-44a7-a532-e58ac4e5a995/1775339649393.png',
  'runesdechene', 'Entreprise nomade', '06390',
  '[{"url":"https://runesdechene.com","type":"website","label":"runesdechene.com"},{"url":"https://instagram.com/runesdechene","type":"instagram","label":"@runesdechene"}]',
  72, 'Entreprise nomade', 'pro', 'conquerant')
on conflict (actor_id) do nothing;

-- Le compte local d'Uriel (créé par l'écran d'inscription) : son nom, sa photo, admin comme en ligne.
update users set display_name = 'Uriel', role = 'admin',
  avatar_url = 'https://trbxpsknbtisqwefqoub.supabase.co/storage/v1/object/public/avatars/a7ad4ea6-5009-44a7-a532-e58ac4e5a995/1779918485183.jpg'
where email = 'contact@runesdechene.com';

insert into memberships (user_actor_id, entity_actor_id, role)
select u.actor_id, '558a7cf4-29d3-49ba-bba9-ffb015c97c20', 'owner' from users u
where u.email = 'contact@runesdechene.com'
  and not exists (select 1 from memberships m where m.user_actor_id = u.actor_id
                  and m.entity_actor_id = '558a7cf4-29d3-49ba-bba9-ffb015c97c20');

-- Ses participations de production, pour les festivals présents en local.
insert into participations (actor_id, event_id, status, visibility)
select '558a7cf4-29d3-49ba-bba9-ffb015c97c20', v.e, v.s::participation_status, v.v::participation_visibility
from (values
  ('5460623d-141e-429d-83ae-31aa4e2b2ba0'::uuid,'inscrit','public'),('5185da5b-e8e4-4cbb-9e4c-b4c4a049114f','inscrit','public'),
  ('b9926d82-4fb9-4e4f-9feb-4172b78caa3b','inscrit','public'),('64ad97cd-e3ff-4d77-a67c-b80e1e571558','interesse','amis'),
  ('b2499afa-826d-4e2d-b898-e7a7bd2a72b5','inscrit','public'),('799a818d-5031-42bc-bcae-d5c228f23ba8','inscrit','public'),
  ('45fea2c0-c9e8-44ce-aac6-438b3b7529f6','inscrit','public'),('4c83e069-5502-4ded-8bca-125b8d15e70a','en_cours','amis'),
  ('f25f5a97-95bd-4444-997d-782079fa0d3c','interesse','amis'),('d1d86b7a-d76a-45af-a5da-3fbc0ac438af','en_cours','public'),
  ('4d3e64db-708d-4a71-b33c-36521b88bec4','interesse','amis'),('dacc3024-e121-448d-9b65-9f8b5eda1ad4','interesse','public'),
  ('6222c580-436f-47c9-8de8-16a2886b8730','refuse','amis'),('80c8ae9e-ce7b-400d-bde6-57f711042d5c','interesse','public'),
  ('022bf386-10d5-48b2-889f-34e08e493b4c','inscrit','public'),('c18d7f5d-0867-430f-b476-d7aa2ed26692','interesse','amis'),
  ('66ac10dd-9946-4ea1-bce2-323c92208afd','interesse','amis'),('214134d5-acc4-4987-a18b-a92ed643b6ae','inscrit','public'),
  ('3709fb94-0da3-47ad-a183-11d7e2812dfe','refuse','amis'),('b3090afc-de79-4e47-809f-b11fa00496b7','inscrit','public'),
  ('cf8aa173-03dc-41f6-847f-403a91ce673a','inscrit','public'),('168c0ed3-981d-4a93-906f-e54a8eb651ee','inscrit','public'),
  ('ea4475f7-833f-4e39-b1ff-3fca933e6feb','interesse','amis'),('d2668058-3e66-44ae-b258-54ee93be6aa4','refuse','amis'),
  ('ffbe0623-759e-4e7f-af4f-c1f90c859636','interesse','public'),('b36d4147-1ff4-4c04-a84d-990afadfe206','inscrit','public'),
  ('27bb4040-bf67-4997-8bb6-80b30b61251c','interesse','amis'),('bd8c5858-bab3-4ca8-af03-a5c710180913','en_cours','amis'),
  ('b8ebd6b3-afcd-4555-b474-cdcd46dd2a4d','inscrit','public'),('4d5a14d2-fd06-4a68-8bc6-fda1cb09c321','inscrit','public'),
  ('9f1e34ec-a5c9-436c-a274-9b7b05bdc430','interesse','amis'),('09742080-c805-45a9-ad55-a87063070982','inscrit','public'),
  ('1ca492ab-601c-48ed-b72f-82de078cdabf','inscrit','public'),('c498caf0-d126-4a8d-9457-d3d289c6e7e6','inscrit','public'),
  ('20116855-e279-4399-9bcf-2a3678140082','inscrit','public'),('c64cfb11-e23c-4750-8468-d7c0d7ba5c75','inscrit','public'),
  ('ce783553-8500-4d83-85eb-463b32957d28','inscrit','public'),('6012a8d0-4fa6-459b-81b4-72e0a43ac2b2','refuse','public'),
  ('4abf2b28-13ab-4704-a5c2-268b21751019','inscrit','public')) v(e, s, v)
where exists (select 1 from events ev where ev.id = v.e)
  and not exists (select 1 from participations p where p.actor_id = '558a7cf4-29d3-49ba-bba9-ffb015c97c20' and p.event_id = v.e);

-- 4. Les nouvelles enseignes (…0d à …11) vont aussi en festival : quelques dates publiques à venir.
with up as (
  select id, row_number() over (order by start_date, id) n from events
  where not is_private and end_date >= current_date and start_date < current_date + 365)
insert into participations (actor_id, event_id, status, visibility)
select a.actor, up.id, case when up.n % 2 = 0 then 'inscrit' else 'interesse' end::participation_status, 'public'
from up cross join (values
  (1, '00000000-0000-4000-8000-00000000000d'::uuid), (2, '00000000-0000-4000-8000-00000000000e'::uuid),
  (3, '00000000-0000-4000-8000-00000000000f'::uuid), (4, '00000000-0000-4000-8000-000000000010'::uuid),
  (5, '00000000-0000-4000-8000-000000000011'::uuid)) a(k, actor)
where (up.n + a.k) % 4 = 0
  and not exists (select 1 from participations p where p.actor_id = a.actor and p.event_id = up.id);

-- 5. Amitiés : Runes de Chêne et cinq enseignes se suivent mutuellement ; quelques suivis à sens unique.
insert into follows (follower_actor, following_actor)
select f, t from (values
  ('558a7cf4-29d3-49ba-bba9-ffb015c97c20'::uuid, '00000000-0000-4000-8000-00000000000a'::uuid),
  ('00000000-0000-4000-8000-00000000000a', '558a7cf4-29d3-49ba-bba9-ffb015c97c20'),
  ('558a7cf4-29d3-49ba-bba9-ffb015c97c20', '00000000-0000-4000-8000-00000000000b'),
  ('00000000-0000-4000-8000-00000000000b', '558a7cf4-29d3-49ba-bba9-ffb015c97c20'),
  ('558a7cf4-29d3-49ba-bba9-ffb015c97c20', '00000000-0000-4000-8000-00000000000d'),
  ('00000000-0000-4000-8000-00000000000d', '558a7cf4-29d3-49ba-bba9-ffb015c97c20'),
  ('558a7cf4-29d3-49ba-bba9-ffb015c97c20', '00000000-0000-4000-8000-00000000000e'),
  ('00000000-0000-4000-8000-00000000000e', '558a7cf4-29d3-49ba-bba9-ffb015c97c20'),
  ('558a7cf4-29d3-49ba-bba9-ffb015c97c20', '00000000-0000-4000-8000-000000000010'),
  ('00000000-0000-4000-8000-000000000010', '558a7cf4-29d3-49ba-bba9-ffb015c97c20'),
  ('00000000-0000-4000-8000-00000000000c', '558a7cf4-29d3-49ba-bba9-ffb015c97c20'),
  ('00000000-0000-4000-8000-00000000000f', '558a7cf4-29d3-49ba-bba9-ffb015c97c20'),
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a')) v(f, t)
where not exists (select 1 from follows x where x.follower_actor = v.f and x.following_actor = v.t);

commit;
