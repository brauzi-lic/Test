-- Baseline. Tables arrive in later migrations.
-- PostGIS (paddock and farm geometry, proposal §4.4) is enabled by the first migration
-- that needs it: `CREATE EXTENSION IF NOT EXISTS postgis;`. Aurora supports it; locally it
-- waits for a PostGIS image JFrog Curation allows (see docker-compose.yml).
SELECT 1;
