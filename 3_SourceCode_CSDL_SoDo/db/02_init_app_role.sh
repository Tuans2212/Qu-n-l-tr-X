#!/bin/sh
# Pure POSIX shell script (no exit calls) so it works whether executed or sourced
# by postgres:16-alpine's docker-entrypoint.sh (including Windows bind mounts).
set -e

if [ -z "${PG_APP_USER:-}" ] || [ -z "${PG_APP_PASSWORD:-}" ]; then
  echo "[02_init_app_role] PG_APP_USER or PG_APP_PASSWORD is missing" >&2
  return 1 2>/dev/null || false
fi

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  -v app_user="$PG_APP_USER" \
  -v app_pass="$PG_APP_PASSWORD" \
  -v admin_user="$POSTGRES_USER" \
  -v db_name="$POSTGRES_DB" <<'EOSQL'
SELECT set_config('app.init_user', :'app_user', false);
SELECT set_config('app.init_pass', :'app_pass', false);
SELECT set_config('app.init_admin', :'admin_user', false);
SELECT set_config('app.init_db', :'db_name', false);

DO $$
DECLARE
  v_app_user   TEXT := current_setting('app.init_user');
  v_app_pass   TEXT := current_setting('app.init_pass');
  v_admin_user TEXT := current_setting('app.init_admin');
  v_db_name    TEXT := current_setting('app.init_db');
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_app_user) THEN
    EXECUTE format(
      'CREATE ROLE %I NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT LOGIN PASSWORD %L',
      v_app_user, v_app_pass
    );
    RAISE NOTICE '[02_init_app_role] Created least-privilege role %', v_app_user;
  ELSE
    EXECUTE format(
      'ALTER ROLE %I NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT LOGIN PASSWORD %L',
      v_app_user, v_app_pass
    );
    RAISE NOTICE '[02_init_app_role] Updated least-privilege role %', v_app_user;
  END IF;

  EXECUTE 'REVOKE CREATE ON SCHEMA public FROM PUBLIC';
  EXECUTE format('REVOKE ALL PRIVILEGES ON DATABASE %I FROM %I', v_db_name, v_app_user);
  EXECUTE format('REVOKE ALL PRIVILEGES ON SCHEMA public FROM %I', v_app_user);
  EXECUTE format('REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM %I', v_app_user);
  EXECUTE format('REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM %I', v_app_user);

  EXECUTE format('GRANT CONNECT ON DATABASE %I TO %I', v_db_name, v_app_user);
  EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', v_app_user);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO %I', v_app_user);
  EXECUTE format('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO %I', v_app_user);

  EXECUTE format('GRANT DELETE ON TABLE users, bookings TO %I', v_app_user);
  EXECUTE format(
    'REVOKE DELETE, TRUNCATE ON TABLE invoices, invoice_items, payments, utility_readings, staff_salaries, cashflow_entries FROM %I',
    v_app_user
  );

  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT SELECT, INSERT, UPDATE ON TABLES TO %I',
    v_admin_user, v_app_user
  );
  EXECUTE format(
    'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO %I',
    v_admin_user, v_app_user
  );
END $$;
EOSQL
