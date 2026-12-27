import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { RUNTIME_MODULES } from "../../../../tools/runtime-modules";

const RUNTIME = new URL("../../public/runtime/", import.meta.url);

/** The files a runtime module needs before it runs, itself included. Dynamic imports load later, so they do not count. */
function importedBy(file: string, found = new Set<string>()): Set<string> {
  if (found.has(file)) return found;
  found.add(file);
  const url = new URL(file, RUNTIME);
  for (const [, path] of readFileSync(url, "utf8").matchAll(/^(?:import|export|\})[^;]*?\bfrom\s*["'](\.[^"']+)["']/gm)) {
    importedBy(new URL(path!, url).href.slice(RUNTIME.href.length), found);
  }
  return found;
}

it("preloads exactly what the runtime imports to start", () => {
  expect([...RUNTIME_MODULES].sort()).toEqual([...importedBy("index.js")].sort());
});
