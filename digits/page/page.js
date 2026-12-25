const $ = (id) => document.getElementById(id);
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const whole = new Int16Array(bytes(DATA.lessons).buffer), pictures = bytes(DATA.pictures);
const nets = DATA.stops.map((_, i) => unpack(whole.subarray(i * COUNT, (i + 1) * COUNT), DATA.scales[i]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const count = (n) => n.toLocaleString('en-CA');

// ---- the cover ----
{
  let s = 5;
  const roll = () => (s = (s * 48271) % 2147483647) / 2147483647;
  $('marble').innerHTML = Array.from({ length: 330 }, () => {
    const x = roll() * 1440, y = roll() * 330, r = 5 + roll() ** 2 * 26, n = 7 + Math.floor(roll() * 4), turn = roll() * 6;
    const p = Array.from({ length: n }, (_, i) => {
      const a = turn + (i / n) * 2 * Math.PI, d = r * (0.55 + roll() * 0.7);
      return [x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d];
    });
    const mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(0)} ${((a[1] + b[1]) / 2).toFixed(0)}`;
    return `<path d="M${mid(p[n - 1], p[0])}${p.map((q, i) => `Q${q[0].toFixed(0)} ${q[1].toFixed(0)} ${mid(q, p[(i + 1) % n])}`).join('')}Z" fill="#fff"/>`;
  }).join('');
}

// ---- writing ----
const ink = $('ink'), pen = ink.getContext('2d', { willReadFrequently: true }), SIDE = 560;
let stop = DATA.stops.length - 1, picture = null, last = null, dirty = false;

const clear = () => { pen.clearRect(0, 0, SIDE, SIDE); picture = null; };
function stroke(points, to) {
  pen.strokeStyle = '#14171f';
  pen.lineWidth = 42;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(...points);
  pen.lineTo(...to);
  pen.stroke();
}
function read() {
  const all = pen.getImageData(0, 0, SIDE, SIDE).data, side = SIDE / 2, grey = new Float32Array(side * side);
  for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) grey[i * side + j] = all[4 * (2 * i * SIDE + 2 * j) + 3] / 255;
  const out = tidy(grey, side);
  picture = out.some((v) => v > 0) ? out : null;
}
const where = (e) => {
  const box = ink.getBoundingClientRect();
  return [((e.clientX - box.left) / box.width) * SIDE, ((e.clientY - box.top) / box.height) * SIDE];
};
ink.addEventListener('pointerdown', (e) => {
  cancelDemo();
  if (picture?.handed) clear();
  ink.setPointerCapture(e.pointerId);
  last = where(e);
  stroke(last, last);
  dirty = true;
  $('here').hidden = true;
});
ink.addEventListener('pointermove', (e) => {
  if (!last) return;
  const now = where(e);
  stroke(last, now);
  last = now;
  dirty = true;
});
for (const type of ['pointerup', 'pointercancel']) ink.addEventListener(type, () => (last = null));
(function watch() {
  if (dirty) { dirty = false; read(); show(); }
  requestAnimationFrame(watch);
})();

// ---- what it says ----
$('bars').innerHTML = Array.from({ length: 10 }, (_, d) => `<div><i></i>${d}</div>`).join('');
$('stop').max = stop;
$('stop').value = stop;
function show() {
  const p = nets[stop], n = DATA.stops[stop], bars = [...$('bars').children];
  $('shown').textContent = n ? `After ${count(n)} pictures` : 'Before its first lesson';
  $('stop').setAttribute('aria-valuetext', $('shown').textContent);
  const seen = $('seen').getContext('2d'), image = seen.createImageData(28, 28);
  if (!picture) {
    $('answer').textContent = '?';
    $('how').textContent = 'Waiting for you to write something.';
    bars.forEach((b) => { b.className = ''; b.firstChild.style.height = '0'; });
    $('whytext').textContent = 'Once you’ve written something, this shows which bits of it made up its mind.';
    seen.clearRect(0, 0, 28, 28);
    return;
  }
  const got = look(p, picture), order = got.chances.map((c, d) => [c, d]).sort((a, b) => b[0] - a[0]), [sure, digit] = order[0];
  $('answer').textContent = digit;
  $('how').textContent = !n ? 'A wild guess. It hasn’t learned anything yet.' : sure > 0.97 ? `It’s sure that’s a ${digit}.` : sure > 0.7 ? `It thinks that’s a ${digit}.` : `Maybe a ${digit}. Or a ${order[1][1]}.`;
  bars.forEach((b, d) => { b.className = d === digit ? 'top' : ''; b.firstChild.style.height = `${(got.chances[d] * 78).toFixed(1)}%`; });
  const help = credit(p, picture, got, digit), most = Math.max(...help.map(Math.abs)) || 1;
  for (let i = 0; i < 784; i++) {
    const v = picture[i], h = Math.max(-1, Math.min(1, (help[i] / most) * 1.6)), to = h > 0 ? [216, 32, 43] : [27, 70, 181], strong = Math.abs(h) ** 0.6;
    for (let c = 0; c < 3; c++) image.data[4 * i + c] = 255 - v * (255 - (205 * (1 - strong) + to[c] * strong));
    image.data[4 * i + 3] = 255;
  }
  seen.putImageData(image, 0, 0);
  $('whytext').innerHTML = `This is what it gets to look at: 28 dots by 28. <b class="r">Red</b> bits made it say ${digit}. <b class="b">Blue</b> bits argued against.`;
}
$('stop').addEventListener('input', () => { cancelDemo(); stop = +$('stop').value; show(); });
$('rub').addEventListener('click', () => { cancelDemo(); clear(); $('here').hidden = false; show(); });

// ---- the exam's own pictures ----
const paper = (k) => pictures.subarray(k * 784, k * 784 + 784);
function hand(k) {
  clear();
  const dots = paper(k), small = document.createElement('canvas');
  small.width = small.height = 28;
  const s = small.getContext('2d'), image = s.createImageData(28, 28);
  dots.forEach((v, i) => image.data.set([20, 23, 31, v], 4 * i));
  s.putImageData(image, 0, 0);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(small, 0, 0, SIDE, SIDE);
  picture = Float32Array.from(dots, (v) => v / 255);
  picture.handed = true;
  $('here').hidden = true;
  show();
}
let next = DATA.wrong;
$('hand').addEventListener('click', () => { cancelDemo(); hand(next); next = next + 1 < DATA.exam.length ? next + 1 : DATA.wrong; });

// ---- the marks ----
const NAMES = { plain: 'Straight downhill', momentum: 'Keep rolling', rmsprop: 'Mind the slope', adam: 'Both at once' };
const INKS = { plain: '#6b7280', momentum: '#1b46b5', rmsprop: '#0c8a4d', adam: '#d8202b' };
$('mark').textContent = `${count(10000 - DATA.wrong)} right out of 10,000`;
$('marktext').textContent = `That’s its mark in an exam on pictures it had never seen, after ${count(DATA.stops.at(-1))} in lessons. Before the first lesson it got ${count(DATA.marks[DATA.best][0])}, which is just luck.`;
const narrow = matchMedia('(max-width: 900px)');
function chart() {
  const small = narrow.matches, W = small ? 560 : 860, L = small ? 74 : 60;
  $('chart').setAttribute('viewBox', `0 0 ${small ? L + W + 30 : 1160} ${small ? 640 : 470}`);
  // Marks bunch up near the top, so stretch that end: every step up halves the mistakes.
  const x = (i) => L + ((i - 1) / (DATA.stops.length - 2)) * W, y = (m) => 390 - (Math.log(10000 / Math.max(10000 - m, 60)) / Math.log(10000 / 80)) * 360;
  const grid = [5000, 8000, 9000, 9500, 9800, 9900];
  const ends = Object.entries(DATA.marks).map(([id, m]) => [id, m.at(-1)]).sort((a, b) => b[1] - a[1]);
  let used = -Infinity;
  const labels = ends.map(([id, m], i) => {
    if (small) return `<rect x="${L}" y="${472 + i * 40}" width="26" height="26" rx="5" fill="${INKS[id]}"/><text x="${L + 38}" y="${494 + i * 40}">${NAMES[id]}: ${count(m)}</text>`;
    used = Math.max(used + 27, y(m) + 6);
    return `<text x="${x(DATA.stops.length - 1) + 18}" y="${used}" style="fill:${INKS[id]}">${NAMES[id]}: ${count(m)}</text>`;
  }).join('');
  $('chart').innerHTML = grid.map((m) => `<path d="M${L} ${y(m)}H${L + W}" stroke="#14171f" stroke-opacity=".2" stroke-width="2"/><text x="${L - 10}" y="${y(m) + 6}" text-anchor="end">${count(m)}</text>`).join('') +
    DATA.stops.map((n, i) => (i && (!small || i % 2) ? `<text x="${x(i)}" y="420" text-anchor="middle">${n >= 1000 ? `${n / 1000}k` : n}</text>` : '')).join('') +
    `<text x="${L + W / 2}" y="452" text-anchor="middle">Pictures seen in lessons</text>` +
    ends.toReversed().map(([id]) => `<path d="M${DATA.marks[id].map((m, i) => (i ? `${x(i).toFixed(1)} ${y(m).toFixed(1)}` : '')).filter(Boolean).join('L')}" fill="none" stroke="${INKS[id]}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>` +
      DATA.marks[id].map((m, i) => (i ? `<circle cx="${x(i)}" cy="${y(m)}" r="7" fill="${INKS[id]}"><title>${NAMES[id]}, ${count(DATA.stops[i])} pictures: ${count(m)}</title></circle>` : '')).join('')).join('') + labels;
  $('chart').setAttribute('aria-label', `Exam marks out of 10,000 for four ways of learning. ${ends.map(([id, m]) => `${NAMES[id]} ends on ${count(m)}`).join(', ')}.`);
}
chart();
narrow.addEventListener('change', chart);

// ---- the quiz ----
let at = -1, you = 0, tried = 0;
const order = DATA.exam.slice(0, DATA.wrong).map((_, i) => (i * 37 + 11) % DATA.wrong).filter((v, i, all) => all.indexOf(v) === i);
$('quiztext').textContent = `These are the ${DATA.wrong} it got wrong. Some of them are fair enough. What do you think they say?`;
$('keys').innerHTML = Array.from({ length: 10 }, (_, d) => `<button data-key="${d}">${d}</button>`).join('');
function ask() {
  at = (at + 1) % order.length;
  const c = $('hard').getContext('2d'), image = c.createImageData(28, 28);
  paper(order[at]).forEach((v, i) => image.data.set([255 - v * 0.92, 255 - v * 0.91, 255 - v * 0.88, 255], 4 * i));
  c.putImageData(image, 0, 0);
  $('verdict').textContent = tried ? `You’ve got ${you} out of ${tried}. It got none.` : 'Take your time.';
  document.querySelectorAll('#keys button').forEach((b) => { b.disabled = false; b.className = ''; });
}
$('keys').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const [, right, said] = DATA.exam[order[at]], mine = +b.dataset.key;
  tried++;
  you += mine === right;
  $('verdict').textContent = mine === right ? `Yes, it’s a ${right}. The machine said ${said}. That’s ${you} out of ${tried} for you.`
    : `It’s marked as a ${right}. ${mine === said ? `The machine said ${said} too, so you’re in good company.` : `The machine said ${said}.`} That’s ${you} out of ${tried} for you.`;
  document.querySelectorAll('#keys button').forEach((k) => (k.disabled = true));
  b.className = 'you';
  $('another').focus();
});
$('another').addEventListener('click', ask);
ask();

// ---- show how it goes, once, until someone takes over ----
let demo = [];
function cancelDemo() { demo.forEach(clearTimeout); demo = []; }
const start = DATA.exam.findIndex(([, right, said], i) => i >= DATA.wrong && right === 5 && said === 5);
hand(start);
if (!calm) {
  stop = 0;
  $('stop').value = 0;
  show();
  demo = DATA.stops.map((_, i) => setTimeout(() => { stop = i; $('stop').value = i; show(); }, 900 + i * 650));
}
document.body.dataset.ready = 'yes';
