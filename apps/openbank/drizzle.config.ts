import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  schemaFilter: ["bank"],
  migrations: { table: "__drizzle_migrations_bank" },
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
