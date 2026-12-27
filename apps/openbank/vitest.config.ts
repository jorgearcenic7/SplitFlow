import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // One worker shares one embedded database (src/db/test-db.ts): starting PGlite costs more than every test together.
  test: { isolate: false, maxWorkers: 1 },
});
