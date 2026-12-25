"""Ask PyTorch for the same sums: python -m digits.check_torch

Builds the same network in PyTorch with the saved numbers, then compares its scores, its loss and its gradient for
all 11,274 numbers with the ones worked out by net.py, and three steps of Adam and momentum too.
"""

import json
from pathlib import Path

import numpy as np
import torch
from torch import nn

from digits.net import Adam, Momentum, RMSProp, SHAPES, fresh, gradients, guess

HERE = Path(__file__).parent


def network(params):
    net = nn.Sequential(
        nn.Conv2d(1, 8, 5, padding=2), nn.ReLU(), nn.MaxPool2d(2),
        nn.Conv2d(8, 16, 5, padding=2), nn.ReLU(), nn.MaxPool2d(2),
        nn.Flatten(), nn.Linear(784, 10),
    ).double()  # fmt: skip
    values = [params["conv1"], params["bias1"], params["conv2"], params["bias2"], params["dense"].T, params["bias3"]]
    with torch.no_grad():
        for slot, value in zip(net.parameters(), values):
            slot.copy_(torch.tensor(np.ascontiguousarray(value)))
    return net


def back(net, kind):
    out = {name: getattr(p, kind) if kind != "value" else p.detach() for name, p in zip(SHAPES, net.parameters())}
    return {name: (v.T if name == "dense" else v).numpy() for name, v in out.items()}


def worst(a, b):
    return max(float(np.abs(a[k] - b[k]).max()) for k in SHAPES)


def main():
    results = json.loads((HERE / "results.json").read_text())
    pictures = np.fromfile(HERE / "exam.bin", np.uint8).reshape(-1, 1, 28, 28)[:200] / 255
    answers = np.array([right for _, right, _ in results["exam"]][:200])
    params = fresh(2, np.float64)
    net, x, y = network(params), torch.tensor(pictures), torch.tensor(answers)
    scores = net(x)
    loss = nn.functional.cross_entropy(scores, y)
    loss.backward()
    mine, blame = gradients(params, pictures, answers)
    gaps = {
        "scores": float(np.abs(scores.detach().numpy() - guess(params, pictures)).max()),
        "loss": abs(float(loss) - mine),
        "gradients": worst(back(net, "grad"), blame),
    }
    for name, teacher, theirs in [
        ("adam", Adam(0.003), lambda p: torch.optim.Adam(p, 0.003)),
        ("momentum", Momentum(0.03), lambda p: torch.optim.SGD(p, 0.03, momentum=0.9)),
        ("rmsprop", RMSProp(0.001), lambda p: torch.optim.RMSprop(p, 0.001)),
    ]:
        params = fresh(2, np.float64)
        net = network(params)
        other = theirs(net.parameters())
        for i in range(3):
            pick = slice(50 * i, 50 * i + 50)
            other.zero_grad()
            nn.functional.cross_entropy(net(x[pick]), y[pick]).backward()
            other.step()
            teacher.step(params, gradients(params, pictures[pick], answers[pick])[1])
        gaps[f"three steps of {name}"] = worst(back(net, "value"), params)
    for name, gap in gaps.items():
        print(f"{name:22} {gap:.1e} apart")
    assert max(gaps.values()) < 1e-9, gaps
    print("PyTorch", torch.__version__, "agrees")


if __name__ == "__main__":
    main()
