-- GrowDrops: migración para entrar con Google
-- Ejecutar UNA SOLA VEZ en Cloudflare > D1 > tu base > Console.
-- Solo agrega una columna e índice a "users". No borra ni cambia datos.

ALTER TABLE users ADD COLUMN google_sub TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub
  ON users (google_sub);
