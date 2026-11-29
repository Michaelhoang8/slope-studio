import test from "node:test";
import assert from "node:assert/strict";
import { compile, optimize, analyze, example, presets } from "../core.js";
import { normalizedHeight, project } from "../surface3d.js";

test("BFGS reaches the Rosenbrock stationary solution with bounded decreasing steps", () => {
  const run = optimize(
    compile(presets.valley.formula),
    { ...example, tolerance: 1e-10 },
    "bfgs",
  );
  assert.equal(run.status, "Gradient tolerance reached");
  assert(run.trace.at(-1).value < 1e-16);
  for (let i = 1; i < run.trace.length; i++)
    assert(run.trace[i].value <= run.trace[i - 1].value);
  assert(
    run.trace
      .slice(0, -1)
      .every(
        (p) => p.backtracks < 40 && p.acceptedStep > 0 && p.acceptedStep <= 1,
      ),
  );
});
test("NIST observed adsorption fit agrees with independently certified parameters", () => {
  const r = analyze({ ...example, ...presets.adsorption, tolerance: 1e-10 });
  const last = r.runs.find((x) => x.method === "bfgs").trace.at(-1);
  assert(Math.abs(last.x * 100 - 238.94212918) < 1e-5);
  assert(Math.abs(last.y / 10000 - 0.00055015643181) < 1e-10);
  assert(Math.abs(last.value * 10000 - 0.12455138894) < 1e-9);
});
test("Armijo search rejects invalid-domain proposals and preserves finite history", () => {
  const input = {
    ...example,
    formula: "(log(x)-2)^2+y^2",
    x: 100,
    y: 1,
    steps: 300,
    tolerance: 1e-8,
  };
  const run = optimize(compile(input.formula), input, "bfgs");
  assert(
    run.trace.every(
      (p) => p.x > 0 && [p.x, p.y, p.value, p.dx, p.dy].every(Number.isFinite),
    ),
  );
  assert(run.trace.at(-1).value < 1e-10);
});
test("unbounded objective terminates its bounded line search without corrupting the trace", () => {
  const run = optimize(
    compile("-x"),
    { ...example, x: 999999, y: 0, steps: 100 },
    "bfgs",
  );
  assert.equal(run.status, "Line search stopped");
  assert(run.trace.every((p) => p.x <= 1e6 && Number.isFinite(p.value)));
  assert(run.evaluations <= run.trace.length * 41 + 1);
});
test("parser bounds remain enforced for larger observed-data objectives", () => {
  assert.throws(() => compile("x".repeat(10001)));
  assert.throws(() => compile(Array(1000).fill("x").join("+")));
  assert(compile(presets.adsorption.formula).nodes.length < 512);
});
test("3D projection is length preserving and height scaling does not fabricate missing samples", () => {
  const q = project(2, -3, 1.4, 0.47, 0.71);
  assert(Math.abs(Math.hypot(...q) - Math.hypot(2, -3, 1.4)) < 1e-12);
  assert.equal(normalizedHeight(null, { min: 0, max: 9 }), null);
  assert.equal(normalizedHeight(5, { min: 5, max: 5 }), 0);
  assert.equal(normalizedHeight(9, { min: 0, max: 9 }), 1);
});
