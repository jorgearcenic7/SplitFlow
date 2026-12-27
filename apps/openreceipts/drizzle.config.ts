import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  schemaFilter: ["receipts"],
  migrations: { table: "__drizzle_migrations_receipts" },
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
