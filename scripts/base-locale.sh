#!/usr/bin/env bash
# QUOI      — monte (ou remet à neuf) la base Supabase locale : le schéma réel de la prod, ses fiches
#             festivals publiques, et un compte exposant de test. Rien d'autre.
# POURQUOI  — LOWE développe sur sa branche sans jamais toucher à la prod (Uriel, 13/12/2026). Les
#             migrations ne se rejouent plus sur une base vide (des objets ont été créés en prod hors
#             migration, cf. .claude/rules/supabase.md) : on part donc du schéma de la prod.
# ATTENTION — la prod n'est que lue (dump du schéma, `select`). Aucune donnée personnelle n'est
#             copiée : ni comptes, ni messages, ni bilans, ni prospects. pg_cron n'est pas installé :
#             aucune tâche de la prod ne tourne ici. Chaque lancement efface la base locale.
#
#   bash scripts/base-locale.sh        (Docker Desktop lancé ; ~3 min)
#   Lancé depuis une branche autre que main, il pose aussi le .env.local qui branche l'app sur la
#   base locale. Jamais sur main : le pnpm dev d'Uriel resterait branché sur la base locale.
set -euo pipefail
cd "$(dirname "$0")/.."

# Le dossier principal porte le .env, la CLI et le lien vers la prod ; un dossier de branche, non.
MAIN="$(git rev-parse --path-format=absolute --git-common-dir)/.."
CLI="$MAIN/node_modules/supabase/bin/supabase.exe"
WD="$HOME/.lowe/base-locale"            # dossier de travail : la config locale, sans les migrations
PSQL=(docker exec -i supabase_db_fellowship psql -U postgres -d postgres -q -v ON_ERROR_STOP=1)
export SUPABASE_DB_PASSWORD="$(grep '^SUPABASE_DB_PASSWORD=' "$MAIN/.env" | sed 's/^SUPABASE_DB_PASSWORD=//; s/\r$//; s/^"//; s/"$//')"

# Lit la prod en lecture seule et rend le résultat de la requête en JSON.
prod() { "$CLI" db query --workdir "$MAIN" --linked -o json "select coalesce(json_agg(t), '[]')::text as v from ($1) t" 2>/dev/null \
  | python -c "import json,sys; print(json.load(sys.stdin)['rows'][0]['v'])"; }
# Une requête de la prod qui fabrique des lignes SQL (colonne s), jouées en local.
rejouer() { prod "$1" | python -c "import json,sys; print('\n'.join(r['s'] for r in json.load(sys.stdin)))" | "${PSQL[@]}"; }

echo "1. La pile locale, vide"
mkdir -p "$WD/supabase"
# Sans graines ni journaux (analytics veut un démon Docker exposé sur Windows) ; les fonctions ne tournent pas.
sed -e '/^\[db.seed\]/,/^enabled/ s/^enabled = true/enabled = false/' \
    -e '/^\[analytics\]/,/^enabled/ s/^enabled = true/enabled = false/' supabase/config.toml > "$WD/supabase/config.toml"
"$CLI" stop --workdir "$WD" --no-backup >/dev/null 2>&1 || true
"$CLI" start --workdir "$WD" >"$WD/start.log" 2>&1 || { cat "$WD/start.log"; exit 1; }

echo "2. Le schéma de la prod"
"$CLI" db dump --workdir "$MAIN" --linked --schema public -f "$WD/schema.sql" >"$WD/dump.log" 2>&1 || { cat "$WD/dump.log"; exit 1; }
{
  cat <<'SQL'
drop schema if exists public cascade;
create schema public;
grant usage on schema public to anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
-- Les extensions, placées comme en prod (le dump du schéma public ne les contient pas).
create extension if not exists pg_trgm schema public;
create extension if not exists unaccent schema extensions;
drop extension if exists pg_net;
create extension pg_net schema public;
SQL
  cat "$WD/schema.sql"
  # Ce que la prod a hors du schéma public : la création du profil à l'inscription.
  echo "create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();"
} | "${PSQL[@]}" >/dev/null
# Et les seaux de fichiers avec leurs droits.
rejouer "select format('insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values (%L, %L, %L, %L, %L) on conflict do nothing;',
  id, name, public, file_size_limit, allowed_mime_types) as s from storage.buckets"
rejouer "select format('create policy %I on storage.objects as %s for %s to %s%s%s;', policyname, permissive, cmd,
  array_to_string(roles, ', '), coalesce(' using (' || qual || ')', ''), coalesce(' with check (' || with_check || ')', '')) as s
  from pg_policies where schemaname = 'storage' and tablename = 'objects'"

echo "3. Les données publiques"
# Copiées telles quelles, triggers coupés (aucune notification ne part). Les fiches privées restent en prod.
# Les lignes sont écrites par des inconnus : un délimiteur tiré au sort, refusé s'il paraît dedans.
copier() {
  local data tag="j$(python -c 'import secrets; print(secrets.token_hex(8))')"
  data="$(prod "select * from public.$1 $2")"
  [[ "$data" != *"\$$tag\$"* ]] || { echo "   $1 : délimiteur trouvé dans les données, arrêt"; exit 1; }
  printf "set session_replication_role = replica;\ninsert into public.%s select * from json_populate_recordset(null::public.%s, \$%s\$%s\$%s\$);\n" \
    "$1" "$1" "$tag" "$data" "$tag" | "${PSQL[@]}"
  echo "   $1 : $("${PSQL[@]}" -tAc "select count(*) from public.$1")"
}
copier tags ""
copier events "where not is_private"
copier event_slug_history "where event_id in (select id from public.events where not is_private)"
copier faq_questions ""
copier testimonials ""
copier app_updates ""

echo "4. Le compte exposant de test"
# Mot de passe neuf à chaque remise à neuf, gardé dans $WD/test.env, jamais affiché.
MDP="$(python -c 'import secrets; print(secrets.token_urlsafe(12))')"
printf 'LOCAL_TEST_EMAIL=exposant@fellowship.test\nLOCAL_TEST_PASSWORD=%s\n' "$MDP" > "$WD/test.env"
"${PSQL[@]}" <<SQL
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
  'exposant@fellowship.test', extensions.crypt('$MDP', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
select gen_random_uuid(), id, id::text, json_build_object('sub', id::text, 'email', email), 'email', now(), now()
from auth.users where email = 'exposant@fellowship.test';
SQL

if [ "$(git rev-parse --abbrev-ref HEAD)" != main ]; then
  eval "$("$CLI" status --workdir "$WD" -o env 2>/dev/null | grep -E '^(API_URL|ANON_KEY)=')"
  printf 'VITE_SUPABASE_URL=%s\nVITE_SUPABASE_ANON_KEY=%s\n' "$API_URL" "$ANON_KEY" > .env.local
  echo "   .env.local posé : pnpm dev lit la base locale"
fi

echo "Prête : API http://127.0.0.1:54321, Studio http://127.0.0.1:54323, e-mails dans Mailpit (:54324)."
echo "Compte de test : $WD/test.env"
