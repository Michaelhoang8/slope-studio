"""A small network that learns to read digits, with the learning written out: python -m digits.net

Every step of the sum remembers how to pass blame backwards. Run the sum forwards to get a guess, then backwards
to find out how much each of the 11,274 numbers inside was to blame for getting it wrong. That's backpropagation.
"""

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view


class Tensor:
    """Some numbers, how they were made, and how much each one is to blame."""

    def __init__(self, value, parents=(), back=None):
        self.value = np.asarray(value)
        self.parents = parents
        self.back = back
        self.blame = None

    def add_blame(self, amount):
        self.blame = amount if self.blame is None else self.blame + amount

    def backward(self):
        order, seen = [], set()

        def visit(node):
            if id(node) not in seen:
                seen.add(id(node))
                for parent in node.parents:
                    visit(parent)
                order.append(node)

        visit(self)
        self.blame = np.ones_like(self.value)
        for node in reversed(order):
            if node.back is not None and node.blame is not None:
                node.back(node.blame)


def conv(x, kernel, bias):
    """Slide small patterns over the picture. The edges are padded so the size stays the same."""
    n, channels, h, w = x.value.shape
    out, _, size, _ = kernel.value.shape
    pad = size // 2
    padded = np.pad(x.value, ((0, 0), (0, 0), (pad, pad), (pad, pad)))
    patches = sliding_window_view(padded, (size, size), axis=(2, 3))  # n, channels, h, w, size, size
    flat = patches.transpose(0, 2, 3, 1, 4, 5).reshape(n * h * w, channels * size * size)
    weights = kernel.value.reshape(out, -1)
    value = (flat @ weights.T + bias.value).reshape(n, h, w, out).transpose(0, 3, 1, 2)

    def back(blame):
        per_place = blame.transpose(0, 2, 3, 1).reshape(n * h * w, out)
        kernel.add_blame((per_place.T @ flat).reshape(kernel.value.shape))
        bias.add_blame(per_place.sum(0))
        spread = (per_place @ weights).reshape(n, h, w, channels, size, size)
        total = np.zeros_like(padded)
        for i in range(size):
            for j in range(size):
                total[:, :, i : i + h, j : j + w] += spread[:, :, :, :, i, j].transpose(0, 3, 1, 2)
        x.add_blame(total[:, :, pad : pad + h, pad : pad + w])

    return Tensor(value, (x, kernel, bias), back)


def relu(x):
    """Keep what's above nothing."""
    on = x.value > 0
    return Tensor(x.value * on, (x,), lambda blame: x.add_blame(blame * on))


def pool(x):
    """Keep the strongest of every two by two."""
    n, c, h, w = x.value.shape
    blocks = x.value.reshape(n, c, h // 2, 2, w // 2, 2).transpose(0, 1, 2, 4, 3, 5).reshape(n, c, h // 2, w // 2, 4)
    winner = blocks.argmax(-1)[..., None]

    def back(blame):
        spread = np.zeros_like(blocks)
        np.put_along_axis(spread, winner, blame[..., None], -1)
        x.add_blame(spread.reshape(n, c, h // 2, w // 2, 2, 2).transpose(0, 1, 2, 4, 3, 5).reshape(n, c, h, w))

    return Tensor(np.take_along_axis(blocks, winner, -1)[..., 0], (x,), back)


def dense(x, weights, bias):
    """Every number in, weighed up ten ways."""
    flat = x.value.reshape(len(x.value), -1)

    def back(blame):
        weights.add_blame(flat.T @ blame)
        bias.add_blame(blame.sum(0))
        x.add_blame((blame @ weights.value.T).reshape(x.value.shape))

    return Tensor(flat @ weights.value + bias.value, (x, weights, bias), back)


def surprise(scores, answers):
    """How surprised it is by the right answer, on average. Softmax and cross-entropy in one."""
    shifted = scores.value - scores.value.max(1, keepdims=True)
    chances = np.exp(shifted)
    chances /= chances.sum(1, keepdims=True)
    rows = np.arange(len(answers))
    value = -np.log(np.maximum(chances[rows, answers], 1e-30)).mean()

    def back(blame):
        wrong = chances.copy()
        wrong[rows, answers] -= 1
        scores.add_blame((wrong * blame / len(answers)).astype(scores.value.dtype))

    return Tensor(value, (scores,), back)


SHAPES = {
    "conv1": (8, 1, 5, 5), "bias1": (8,),
    "conv2": (16, 8, 5, 5), "bias2": (16,),
    "dense": (784, 10), "bias3": (10,),
}


def fresh(seed=0, kind=np.float32):
    """Start from small random numbers, scaled so signals neither blow up nor fade (He et al., 2015)."""
    dice = np.random.default_rng(seed)
    out = {}
    for name, shape in SHAPES.items():
        if name.startswith("bias"):
            out[name] = np.zeros(shape, kind)
        else:
            into = shape[0] if name == "dense" else int(np.prod(shape[1:]))
            out[name] = (dice.standard_normal(shape) * np.sqrt(2 / into)).astype(kind)
    return out


def forward(params, pictures):
    p = {k: v if isinstance(v, Tensor) else Tensor(v) for k, v in params.items()}
    x = Tensor(pictures)
    a = pool(relu(conv(x, p["conv1"], p["bias1"])))
    b = pool(relu(conv(a, p["conv2"], p["bias2"])))
    return dense(b, p["dense"], p["bias3"]), p, x


def gradients(params, pictures, answers):
    scores, p, _ = forward(params, pictures)
    loss = surprise(scores, answers)
    loss.backward()
    return float(loss.value), {k: t.blame for k, t in p.items()}


# ---- four ways to take the hint ----
class Plain:
    """Take a step straight downhill."""

    def __init__(self, rate):
        self.rate = rate

    def step(self, params, grads):
        for k in params:
            params[k] = params[k] - self.rate * grads[k]


class Momentum(Plain):
    """Keep rolling the way you were already going."""

    def __init__(self, rate, keep=0.9):
        super().__init__(rate)
        self.keep, self.speed = keep, {}

    def step(self, params, grads):
        for k in params:
            self.speed[k] = self.keep * self.speed.get(k, 0) + grads[k]
            params[k] = params[k] - self.rate * self.speed[k]


class RMSProp(Plain):
    """Take bigger steps where the ground is flat and smaller ones where it's steep."""

    def __init__(self, rate, keep=0.99):
        super().__init__(rate)
        self.keep, self.size = keep, {}

    def step(self, params, grads):
        for k in params:
            self.size[k] = self.keep * self.size.get(k, 0) + (1 - self.keep) * grads[k] ** 2
            params[k] = params[k] - self.rate * grads[k] / (np.sqrt(self.size[k]) + 1e-8)


class Adam(Plain):
    """Both at once (Kingma and Ba, 2015)."""

    def __init__(self, rate, b1=0.9, b2=0.999):
        super().__init__(rate)
        self.b1, self.b2, self.m, self.v, self.t = b1, b2, {}, {}, 0

    def step(self, params, grads):
        self.t += 1
        for k in params:
            self.m[k] = self.b1 * self.m.get(k, 0) + (1 - self.b1) * grads[k]
            self.v[k] = self.b2 * self.v.get(k, 0) + (1 - self.b2) * grads[k] ** 2
            m, v = self.m[k] / (1 - self.b1**self.t), self.v[k] / (1 - self.b2**self.t)
            params[k] = (params[k] - self.rate * m / (np.sqrt(v) + 1e-8)).astype(params[k].dtype)


TEACHERS = {"plain": Plain, "momentum": Momentum, "rmsprop": RMSProp, "adam": Adam}


def guess(params, pictures, at_once=500):
    return np.concatenate([forward(params, pictures[i : i + at_once])[0].value for i in range(0, len(pictures), at_once)])
