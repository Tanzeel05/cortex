-- Runs once, automatically, the first time the Postgres container initializes
-- its data volume (docker-entrypoint-initdb.d convention). Local non-Docker
-- setups instead get this via `npm run db:setup` (see scripts/db-setup.ts).
CREATE EXTENSION IF NOT EXISTS vector;
