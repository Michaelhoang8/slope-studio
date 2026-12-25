"""Boil the lessons down to what the page carries: python -m digits.pack path/to/mnist

Keeps the best teacher's network at every stop, in two bytes a number, and some exam pictures: every one it got
wrong at the end, and 150 others.
"""

import json
import sys
from pathlib import Path

import numpy as np

from digits.net import SHAPES, guess
from digits.train import load

HERE = Path(__file__).parent


def main():
    results = json.loads((HERE / "results.json").read_text())
    # The teacher is picked on the practice pictures, not the exam.
    best = max(results["practice"], key=results["practice"].get)
    kept = np.load(HERE / f"runtime-{best}.npz")
    whole, scales = [], []
    for i in range(len(results["stops"])):
        row = []
        for name in SHAPES:
            value = kept[f"{i}/{name}"].ravel()
            top = float(np.abs(value).max()) or 1.0
            row.append(top)
            whole.append(np.round(value / top * 32767).astype("<i2"))
        scales.append(row)
    np.concatenate(whole).tofile(HERE / "lessons.bin")
    _, _, pictures, answers = load(sys.argv[1])
    # Judge the network the page will really use, rounding and all.
    last = {}
    for name, value, top in zip(SHAPES, whole[-len(SHAPES) :], scales[-1]):
        last[name] = (value.astype(np.float32) * np.float32(top / 32767)).reshape(SHAPES[name])
    scores = guess(last, (pictures / 255).astype(np.float32))
    said = scores.argmax(1)
    wrong = np.flatnonzero(said != answers)
    # Rounding the numbers to two bytes tipped one picture its way. The page shows the rounded network, so mark that.
    results["marks"][best][-1] = len(answers) - len(wrong)
    right = np.random.default_rng(4).choice(np.flatnonzero(said == answers), 150, replace=False)
    pick = np.concatenate([wrong, np.sort(right)])
    pictures[pick].tofile(HERE / "exam.bin")
    results.update(
        best=best, scales=scales, wrong=len(wrong),
        exam=[[int(i), int(answers[i]), int(said[i])] for i in pick],
        # A few raw scores, so the page's copy of the sums can be checked against these.
        check=[[round(float(x), 4) for x in scores[i]] for i in pick[::12]],
    )
    (HERE / "results.json").write_text(json.dumps(results, separators=(",", ":")) + "\n", newline="\n")
    print(best, len(wrong), "wrong", len(pick), "pictures")


if __name__ == "__main__":
    main()
