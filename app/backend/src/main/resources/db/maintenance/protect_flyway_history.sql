-- Run separately from Flyway. Its migration connection can hold a lock on this table.
BEGIN;
SET LOCAL lock_timeout = '4s';

ALTER TABLE public.flyway_schema_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.flyway_schema_history FROM PUBLIC;

-- Only the PostgreSQL deployment role needs migration metadata.
DO $privileges$
DECLARE
    api_role text;
BEGIN
    FOR api_role IN
        SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
    LOOP
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.flyway_schema_history FROM %I', api_role);
    END LOOP;
END
$privileges$;

COMMIT;
