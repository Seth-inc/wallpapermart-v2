import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  // `generate` only reads the schema and never connects, so it must work
  // without a database URL (e.g. in CI). `push` / `migrate` / `studio`
  // need DATABASE_URL set and will fail with a clear pg error if it isn't.
  ...(databaseUrl ? { dbCredentials: { url: databaseUrl } } : {}),
});
