import { analyze, example, presets } from "../core.js";
import { nist } from "../nist.js";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../", import.meta.url),
  sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const cases = {};
for (const key of ["valley", "bowl", "ripples", "saddle", "adsorption"]) {
  const result = analyze({ ...example, ...presets[key], tolerance: 1e-10 });
  cases[key] = { input: result.input, runs: result.runs };
}
const sourceHashes = {};
for (const file of [
  "core.js",
  "nist.js",
  "scripts/benchmark.mjs",
  "data/Misra1a.dat",
])
  sourceHashes[file] = sha(await readFile(new URL(file, root)));
const report = {
  schema: "slope-benchmark-v2",
  executedAt: new Date().toISOString(),
  runtime: process.version,
  engine: "2.0.0",
  sourceHashes,
  nistSource: nist.source_url,
  cases,
};
await mkdir(new URL("docs/validation/", root), { recursive: true });
await writeFile(
  new URL("docs/validation/benchmark.json", root),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify({
    cases: Object.keys(cases).length,
    methods: 4,
    nistBfgs: cases.adsorption.runs
      .find((r) => r.method === "bfgs")
      .trace.at(-1),
  }),
);
