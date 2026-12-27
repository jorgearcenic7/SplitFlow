// Points the agent files at the deployed origins before a build. The committed files use the
// local origins below; a deployment sets SPLITFLOW_ORIGIN, OPENBANK_ORIGIN and OPENRECEIPTS_ORIGIN (https, no
// trailing slash) and runs this first. Without them it changes nothing. Safe to run again.
// It edits sources only: rebuild splitflow.network.json afterwards with agents:build.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const LOCAL = {
  SPLITFLOW_ORIGIN: "http://localhost:3000",
  OPENBANK_ORIGIN: "http://127.0.0.1:3001",
  OPENRECEIPTS_ORIGIN: "http://127.0.0.1:3002",
};

// Each file and the origins it names: who may call each partner's bridge, which partners SplitFlow calls,
// and where the scripted demo model of every site runs.
const FILES = [
  ["apps/openbank/public/bridge/bridge-actions.js", "SPLITFLOW_ORIGIN"],
  ["apps/openbank/public/agent-manifest.json", "SPLITFLOW_ORIGIN"],
  ["apps/openreceipts/public/agent-manifest.json", "SPLITFLOW_ORIGIN"],
  ["apps/openreceipts/public/bridge/bridge-actions.js", "SPLITFLOW_ORIGIN"],
  ["apps/splitflow/agents/splitflow.hocon", "OPENBANK_ORIGIN"],
  ["apps/splitflow/agents/splitflow.hocon", "OPENRECEIPTS_ORIGIN"],
  ["apps/splitflow/public/agent-manifest.json", "OPENBANK_ORIGIN"],
  ["apps/splitflow/public/agent-manifest.json", "OPENRECEIPTS_ORIGIN"],
  ["apps/splitflow/public/agent-manifest.json", "SPLITFLOW_ORIGIN"],
  ["apps/splitflow/src/lib/receipts.ts", "OPENRECEIPTS_ORIGIN"],
];

function origin(name) {
  const value = process.env[name]?.trim();
  if (!value) return LOCAL[name];
  if (new URL(value).origin !== value) {
    throw new Error(`${name} must be an origin such as https://example.vercel.app, got "${value}"`);
  }
  return value;
}

for (const [file, name] of FILES) {
  const target = origin(name);
  if (target === LOCAL[name]) continue;
  const path = fileURLToPath(new URL(`../${file}`, import.meta.url));
  const text = await readFile(path, "utf8");
  if (!text.includes(LOCAL[name])) {
    if (text.includes(target)) continue;
    throw new Error(`${file} does not name ${LOCAL[name]}; expected it or ${target}`);
  }
  await writeFile(path, text.replaceAll(LOCAL[name], target));
  console.log(`${file}: ${LOCAL[name]} -> ${target}`);
}
