import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  schemaFilter: ["splitflow"],
  // Own schema for the migrations table, so the two apps never race to create the shared "drizzle" schema.
  migrations: { schema: "splitflow_migrations", table: "__drizzle_migrations" },
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
