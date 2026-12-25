import json
import unittest
from pathlib import Path

import numpy as np

from digits.net import SHAPES, TEACHERS, fresh, gradients, guess

HERE = Path(__file__).parents[1] / "digits"
RESULTS = json.loads((HERE / "results.json").read_text())


def lesson(i):
    """The network as it was at one stop."""
    whole = np.fromfile(HERE / "lessons.bin", "<i2")
    size = sum(int(np.prod(s)) for s in SHAPES.values())
    row, at, out = whole[i * size : (i + 1) * size], 0, {}
    for (name, shape), scale in zip(SHAPES.items(), RESULTS["scales"][i]):
        n = int(np.prod(shape))
        out[name] = (row[at : at + n].reshape(shape) * (scale / 32767)).astype(np.float32)
        at += n
    return out


class Digits(unittest.TestCase):
    def test_every_kind_of_blame_is_the_real_slope(self):
        dice = np.random.default_rng(3)
        params, pictures, answers = fresh(0, np.float64), dice.random((3, 1, 28, 28)), np.array([1, 5, 9])
        _, blame = gradients(params, pictures, answers)
        for name, value in params.items():
            for _ in range(8):
                at, h = tuple(dice.integers(0, n) for n in value.shape), 1e-5
                old = value[at]
                value[at] = old + h
                up = gradients(params, pictures, answers)[0]
                value[at] = old - h
                down = gradients(params, pictures, answers)[0]
                value[at] = old
                self.assertAlmostEqual((up - down) / (2 * h), blame[name][at], places=8, msg=name)

    def test_every_teacher_gets_the_mistakes_down(self):
        pictures = np.fromfile(HERE / "exam.bin", np.uint8).reshape(-1, 1, 28, 28)[RESULTS["wrong"] :][:50] / np.float32(255)
        answers = np.array([right for _, right, _ in RESULTS["exam"]])[RESULTS["wrong"] :][:50]
        for way, teacher in TEACHERS.items():
            params, step = fresh(), teacher(RESULTS["rates"][way])
            first = gradients(params, pictures, answers)[0]
            for _ in range(40):
                loss, grads = gradients(params, pictures, answers)
                step.step(params, grads)
            self.assertLess(loss, first / 5, way)

    def test_the_saved_network_says_what_the_record_says(self):
        pictures = np.fromfile(HERE / "exam.bin", np.uint8).reshape(-1, 1, 28, 28) / np.float32(255)
        said = guess(lesson(-1 % len(RESULTS["stops"])), pictures).argmax(1)
        self.assertEqual(said.tolist(), [s for _, _, s in RESULTS["exam"]])


if __name__ == "__main__":
    unittest.main()
