"""Teach it, four ways, and keep the exam results: python -m digits.train path/to/mnist

The folder needs the four files of the MNIST set (train-images-idx3-ubyte.gz and so on).
"""

import gzip
import json
import sys
import time
from pathlib import Path

import numpy as np

from digits.net import TEACHERS, fresh, gradients, guess

HERE = Path(__file__).parent
STOPS = [0, 100, 300, 1000, 3000, 10000, 30000, 60000, 120000, 300000]
RATES = {"plain": (0.03, 0.1, 0.3), "momentum": (0.01, 0.03, 0.1), "rmsprop": (0.0003, 0.001, 0.003), "adam": (0.0005, 0.001, 0.003)}
BATCH = 50


def read(folder, name, skip, shape):
    with gzip.open(Path(folder) / name) as file:
        return np.frombuffer(file.read()[skip:], np.uint8).reshape(shape)


def load(folder):
    def pair(kind):
        return (
            read(folder, f"{kind}-images-idx3-ubyte.gz", 16, (-1, 1, 28, 28)),
            read(folder, f"{kind}-labels-idx1-ubyte.gz", 8, -1).astype(np.int64),
        )

    return *pair("train"), *pair("t10k")


def jiggle(pictures, dice):
    """Nobody writes in the same place twice, so tilt, shift and stretch each one a little every time."""
    n = len(pictures)
    tilt, lean = dice.uniform(-0.2, 0.2, n), dice.uniform(-0.15, 0.15, n)
    wide, tall = dice.uniform(0.88, 1.14, n), dice.uniform(0.88, 1.14, n)
    y, x = np.mgrid[0:28, 0:28] - 13.5
    c, s = np.cos(tilt)[:, None, None], np.sin(tilt)[:, None, None]
    u = (c * x + s * y) / wide[:, None, None] + lean[:, None, None] * y + dice.uniform(-2, 2, n)[:, None, None] + 13.5
    v = (-s * x + c * y) / tall[:, None, None] + dice.uniform(-2, 2, n)[:, None, None] + 13.5
    i, j = np.floor(v).astype(int), np.floor(u).astype(int)
    fy, fx = v - i, u - j
    padded = np.pad(pictures[:, 0], ((0, 0), (1, 1), (1, 1)))
    rows = np.arange(n)[:, None, None]

    def at(a, b):
        return padded[rows, np.clip(a + 1, 0, 29), np.clip(b + 1, 0, 29)]

    out = at(i, j) * (1 - fy) * (1 - fx) + at(i, j + 1) * (1 - fy) * fx + at(i + 1, j) * fy * (1 - fx) + at(i + 1, j + 1) * fy * fx
    return out[:, None].astype(np.float32)


def teach(way, rate, pictures, answers, stops, exam):
    """Show it pictures in shuffled order and test it at every stop."""
    dice, params, teacher = np.random.default_rng(1), fresh(), TEACHERS[way](rate)
    shown, order, marks, kept = 0, np.array([], int), [], []
    for stop in stops:
        while shown < stop:
            if len(order) < BATCH:
                order = np.concatenate([order, dice.permutation(len(pictures))])
            pick, order = order[:BATCH], order[BATCH:]
            loss, grads = gradients(params, jiggle(pictures[pick], dice), answers[pick])
            teacher.step(params, grads)
            shown += BATCH
        marks.append(exam(params))
        kept.append({k: v.copy() for k, v in params.items()})
    return marks, kept


def main():
    x, y, tx, ty = load(sys.argv[1])
    x, tx = (x / 255).astype(np.float32), (tx / 255).astype(np.float32)
    # The last 5,000 lessons are for choosing step sizes. The 10,000 exam pictures are never used to choose anything.
    rates, practice = {}, {}
    for way, options in RATES.items():
        scores = {}
        for rate in options:
            marks, _ = teach(way, rate, x[:55000], y[:55000], [20000], lambda p: float((guess(p, x[55000:]).argmax(1) == y[55000:]).mean()))
            scores[rate] = marks[0]
        rates[way] = max(scores, key=scores.get)
        practice[way] = scores[rates[way]]
        print(way, scores, flush=True)
    out = {"stops": STOPS, "rates": rates, "practice": practice, "marks": {}}
    for way in TEACHERS:
        start = time.time()
        marks, kept = teach(way, rates[way], x, y, STOPS, lambda p: int((guess(p, tx).argmax(1) == ty).sum()))
        out["marks"][way] = marks
        print(way, marks, round(time.time() - start), "seconds", flush=True)
        np.savez(HERE / f"runtime-{way}.npz", **{f"{i}/{k}": v for i, p in enumerate(kept) for k, v in p.items()})
    (HERE / "results.json").write_text(json.dumps(out) + "\n", newline="\n")


if __name__ == "__main__":
    main()
