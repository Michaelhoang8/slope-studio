// The same network as net.py, for the page. It can guess, and it can say which dots made it guess that.
export const SHAPES = [['conv1', 8 * 25], ['bias1', 8], ['conv2', 16 * 8 * 25], ['bias2', 16], ['dense', 7840], ['bias3', 10]];
export const COUNT = SHAPES.reduce((n, [, size]) => n + size, 0);

/** One set of numbers: two bytes each, with how big the biggest is for every group. */
export function unpack(whole, scales) {
  const out = {};
  let at = 0;
  SHAPES.forEach(([name, size], i) => {
    out[name] = Float32Array.from(whole.subarray(at, at + size), (v) => (v * scales[i]) / 32767);
    at += size;
  });
  return out;
}

function conv(x, channels, side, kernel, bias) {
  const out = bias.length, y = new Float32Array(out * side * side);
  for (let o = 0; o < out; o++) for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
    let sum = bias[o];
    for (let c = 0; c < channels; c++) for (let a = Math.max(0, 2 - i); a < Math.min(5, side + 2 - i); a++) for (let b = Math.max(0, 2 - j); b < Math.min(5, side + 2 - j); b++)
      sum += x[(c * side + i + a - 2) * side + j + b - 2] * kernel[((o * channels + c) * 5 + a) * 5 + b];
    y[(o * side + i) * side + j] = sum;
  }
  return y;
}
function convBack(blame, channels, side, kernel, out) {
  const x = new Float32Array(channels * side * side);
  for (let o = 0; o < out; o++) for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
    const v = blame[(o * side + i) * side + j];
    if (v) for (let c = 0; c < channels; c++) for (let a = Math.max(0, 2 - i); a < Math.min(5, side + 2 - i); a++) for (let b = Math.max(0, 2 - j); b < Math.min(5, side + 2 - j); b++)
      x[(c * side + i + a - 2) * side + j + b - 2] += v * kernel[((o * channels + c) * 5 + a) * 5 + b];
  }
  return x;
}

/** Keep what's above nothing, then the strongest of every two by two. Remembers where each came from. */
function shrink(x, channels, side) {
  const half = side / 2, y = new Float32Array(channels * half * half), from = new Int32Array(y.length);
  for (let c = 0; c < channels; c++) for (let i = 0; i < half; i++) for (let j = 0; j < half; j++) {
    let best = 0, at = -1;
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const k = (c * side + 2 * i + a) * side + 2 * j + b;
      if (x[k] > best) [best, at] = [x[k], k];
    }
    y[(c * half + i) * half + j] = best;
    from[(c * half + i) * half + j] = at;
  }
  return { y, from };
}
const grow = (blame, from, size) => {
  const x = new Float32Array(size);
  from.forEach((k, i) => { if (k >= 0) x[k] += blame[i]; });
  return x;
};

export function look(p, picture) {
  const a = shrink(conv(picture, 1, 28, p.conv1, p.bias1), 8, 28), b = shrink(conv(a.y, 8, 14, p.conv2, p.bias2), 16, 14);
  const scores = Float64Array.from(p.bias3);
  for (let i = 0; i < 784; i++) for (let d = 0; d < 10; d++) scores[d] += b.y[i] * p.dense[i * 10 + d];
  const top = Math.max(...scores), chances = [...scores].map((s) => Math.exp(s - top)), all = chances.reduce((x, y) => x + y, 0);
  return { scores: [...scores], chances: chances.map((c) => c / all), a, b };
}

/** Pass the credit for one answer back to the dots. Above nothing helped, below nothing got in the way. */
export function credit(p, picture, seen, digit) {
  const last = Float32Array.from({ length: 784 }, (_, i) => p.dense[i * 10 + digit]);
  const middle = convBack(grow(last, seen.b.from, 16 * 196), 8, 14, p.conv2, 16);
  const first = convBack(grow(middle, seen.a.from, 8 * 784), 1, 28, p.conv1, 8);
  return first.map((g, i) => g * picture[i]);
}

/** Turn any drawing into what the lessons looked like: 20 dots tall or wide, with its weight in the middle. */
export function tidy(ink, side) {
  let left = side, right = -1, top = side, low = -1;
  for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) if (ink[i * side + j] > 0.1) {
    left = Math.min(left, j); right = Math.max(right, j); top = Math.min(top, i); low = Math.max(low, i);
  }
  const out = new Float32Array(784);
  if (right < 0) return out;
  const wide = right - left + 1, tall = low - top + 1, step = Math.max(wide, tall) / 20, small = new Float32Array(400);
  const w = wide / step, h = tall / step;
  let sum = 0, mx = 0, my = 0;
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) {
    // Average the ink under each new dot.
    let total = 0, n = 0;
    const y0 = top + (i - (20 - h) / 2) * step, x0 = left + (j - (20 - w) / 2) * step, by = Math.max(1, step / 4);
    for (let y = y0 + by / 2; y < y0 + step; y += by) for (let x = x0 + by / 2; x < x0 + step; x += by) {
      const yi = Math.floor(y), xi = Math.floor(x);
      if (yi >= 0 && xi >= 0 && yi < side && xi < side) total += ink[yi * side + xi];
      n++;
    }
    const v = total / n;
    small[i * 20 + j] = v;
    sum += v; mx += v * j; my += v * i;
  }
  const dx = Math.round(13.5 - mx / sum), dy = Math.round(13.5 - my / sum);
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) {
    const y = i + dy, x = j + dx;
    if (y >= 0 && x >= 0 && y < 28 && x < 28) out[y * 28 + x] = small[i * 20 + j];
  }
  return out;
}
