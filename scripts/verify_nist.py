"""Independently reconcile every retained adsorption trace against original NIST observations."""

from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import math

ROOT = Path(__file__).resolve().parents[1]
EXPECTED_SOURCE = "9d3194d537d9a6bbf92eb819504070923a1885d0191f40b6b3aaeedd130b98e2"
EXPECTED_HASH_FILES = {
    "core.js",
    "nist.js",
    "scripts/benchmark.mjs",
    "data/Misra1a.dat",
}
EXPECTED_METHODS = {"gradient", "momentum", "adam", "bfgs"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_contract(report):
    """Reject incomplete or stale evidence before accepting its numerical values."""
    require(report.get("schema") == "slope-benchmark-v2", "Unexpected report schema")
    require(report.get("engine") == "2.0.0", "Unexpected numerical engine")
    hashes = report.get("sourceHashes", {})
    require(set(hashes) == EXPECTED_HASH_FILES, "Expected every source hash")
    for name, expected in hashes.items():
        require(
            hashlib.sha256((ROOT / name).read_bytes()).hexdigest() == expected,
            "Stale source hash: " + name,
        )
    require(
        set(report.get("cases", {}))
        == {"valley", "bowl", "ripples", "saddle", "adsorption"},
        "Expected all five benchmark cases",
    )
    case = report["cases"]["adsorption"]
    settings = case["input"]
    for key, value in {
        "x": 2.5,
        "y": 5,
        "rate": 0.2,
        "steps": 500,
        "clip": 0,
        "tolerance": 1e-10,
    }.items():
        require(settings.get(key) == value, "Unexpected adsorption setting: " + key)
    runs = case.get("runs", [])
    require(
        len(runs) == 4 and {r.get("method") for r in runs} == EXPECTED_METHODS,
        "Expected exactly one full trace per method",
    )
    for run in runs:
        trace = run.get("trace", [])
        require(2 <= len(trace) <= settings["steps"] + 1, "Missing or oversized trace")
        require(
            [p.get("iteration") for p in trace] == list(range(len(trace))),
            "Trace must start at zero and contain every iteration",
        )
        require(
            trace[0]["x"] == settings["x"] and trace[0]["y"] == settings["y"],
            "Trace starts at a different point",
        )
        for p in trace:
            require(
                all(
                    type(p.get(k)) in (int, float) and math.isfinite(p[k])
                    for k in ("x", "y", "value", "dx", "dy", "norm")
                ),
                "Trace values must be finite numbers",
            )
        if run["method"] == "bfgs":
            require(
                run["status"] == "Gradient tolerance reached"
                and trace[-1]["norm"] <= settings["tolerance"],
                "BFGS reference fit must reach gradient tolerance",
            )
        else:
            require(
                run["status"] == "Step budget reached"
                and len(trace) == settings["steps"] + 1,
                "First-order reference trace must contain its full update budget",
            )
    return case


def main():
    raw = (ROOT / "data/Misra1a.dat").read_bytes()
    require(
        hashlib.sha256(raw).hexdigest() == EXPECTED_SOURCE,
        "Original NIST bytes changed",
    )
    lines = raw.decode("ascii").split("Data:   y")[1].splitlines()[1:]
    rows = [tuple(map(float, line.split())) for line in lines if line.strip()]
    require(len(rows) == 14, "Expected 14 observed measurements")
    report = json.loads((ROOT / "docs/validation/benchmark.json").read_text())
    validate_contract(report)
    compared = 0
    maximum_error = 0.0
    for run in report["cases"]["adsorption"]["runs"]:
        moment = [0.0, 0.0]
        variance = [0.0, 0.0]
        previous = None
        for point in run["trace"]:
            if previous is not None and run["method"] != "bfgs":
                step = point["iteration"]
                for axis, derivative, index in [("x", "dx", 0), ("y", "dy", 1)]:
                    gradient = previous[derivative]
                    if run["method"] == "momentum":
                        moment[index] = 0.9 * moment[index] + gradient
                        update = moment[index]
                    elif run["method"] == "adam":
                        moment[index] = 0.9 * moment[index] + 0.1 * gradient
                        variance[index] = 0.999 * variance[index] + 0.001 * gradient**2
                        update = (
                            moment[index]
                            / (1 - 0.9**step)
                            / (math.sqrt(variance[index] / (1 - 0.999**step)) + 1e-8)
                        )
                    else:
                        update = gradient
                    expected = previous[axis] - 0.2 * update
                    require(
                        abs(point[axis] - expected) < 1e-10 * max(1, abs(expected)),
                        "Trace update differs from independent optimizer recurrence",
                    )
            b1, b2 = point["x"] * 100, point["y"] / 10000
            value = dx = dy = 0.0
            for volume, pressure in rows:
                decay = math.exp(-b2 * pressure)
                residual = b1 * (1 - decay) - volume
                value += residual**2 / 10000
                dx += 2 * residual * 100 * (1 - decay) / 10000
                dy += 2 * residual * b1 * decay * pressure / 100000000
            for field, expected in [("value", value), ("dx", dx), ("dy", dy)]:
                error = abs(point[field] - expected) / max(1, abs(expected))
                maximum_error = max(maximum_error, error)
                require(
                    error < 1e-10,
                    str((run["method"], point["iteration"], field, error)),
                )
            require(
                abs(point["norm"] - math.hypot(dx, dy))
                < 1e-10 * max(1, math.hypot(dx, dy)),
                "Incorrect recorded gradient norm",
            )
            compared += 1
            previous = point
    final = next(
        r for r in report["cases"]["adsorption"]["runs"] if r["method"] == "bfgs"
    )["trace"][-1]
    require(abs(final["x"] * 100 - 238.94212918) < 1e-5, "Certified b1 mismatch")
    require(abs(final["y"] / 10000 - 0.00055015643181) < 1e-10, "Certified b2 mismatch")
    require(
        abs(final["value"] * 10000 - 0.12455138894) < 1e-9,
        "Certified residual sum mismatch",
    )
    output = {
        "passed": True,
        "checked_at_utc": datetime.now(timezone.utc).isoformat(),
        "original_source_sha256": EXPECTED_SOURCE,
        "observations": len(rows),
        "trace_points_compared": compared,
        "maximum_scaled_error": maximum_error,
        "certified_parameter_agreement": True,
        "scope": "Independent Python formulas and original NIST observations; all four methods' full traces checked, with BFGS compared to certified fit.",
    }
    (ROOT / "docs/validation/nist-verification.json").write_text(
        json.dumps(output, indent=2) + "\n"
    )
    print(json.dumps(output))


if __name__ == "__main__":
    main()
