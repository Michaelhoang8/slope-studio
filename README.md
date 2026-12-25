# Slope Studio

How does a computer learn? Mostly by feeling which way is down, taking a small step, and doing it again. Here you can watch that happen twice: once while it learns to read handwriting, and once on hills you can turn round and look at.

![A handwritten 4 and what the network makes of it, from its first lesson to its last](docs/images/lessons.webp)

**Try it:** download [digits/index.html](digits/index.html) and open it. Write a number with your mouse or finger. It's one file and it works offline.

## Teach it to read

Write a number, then drag the pencil to give the network more lessons. Before any, it's guessing. After 3,000 pictures it gets most of them. After 300,000 it got **9,889 right out of 10,000** in an exam on pictures it had never seen. You can sit the hard part of that exam yourself: the 111 it got wrong.

The network is written from scratch in Python with NumPy, with no machine learning library: the layers, the sums run backwards that make it learn, and four ways of taking a step.

| Way of stepping | After 3,000 | After 30,000 | After 300,000 |
| --- | ---: | ---: | ---: |
| Straight downhill (SGD) | 8,496 | 9,718 | 9,898 |
| Keep rolling (momentum) | 9,068 | 9,764 | 9,837 |
| Mind the slope (RMSProp) | 9,239 | 9,740 | 9,897 |
| Both at once (Adam) | 9,278 | 9,801 | 9,889 |

The clever ones learn faster early on. By the end there's hardly anything in it, and the plainest one came out on top by a hair.

## Which way is down?

Four walkers in thick fog, all trying to reach the lowest point, each with its own way of choosing a step. Turn the hills round, move the start, or type in a sum and make your own.

![Four paths down a bent valley](docs/images/hills.webp)

One of the hills is real: 14 lab measurements from NIST, the US standards lab, who also publish the right answer. The best walker gets there in 24 steps and matches NIST's numbers.

## Run it

Python 3.10 or newer. Nothing to install.

```sh
python run.py --port 8000
```

Then open <http://127.0.0.1:8000>.

To give the network its lessons yourself (about 20 minutes on two cores), get the four MNIST files and:

```sh
pip install numpy
python -m digits.train path/to/mnist
python -m digits.pack path/to/mnist
node digits/build.mjs
```

<details>
<summary>Good to know</summary>

- The network has 11,274 numbers in it: two layers of 5 by 5 patterns (8, then 16), each followed by keeping the biggest of every four, then one layer that adds up ten scores.
- The step size for each way was picked on 5,000 practice pictures held back from the lessons, out of three sizes each. So was the network the page uses. That's why it's the Adam one, even though plain SGD did a touch better in the exam.
- One run each, one starting point. A gap of 10 or 20 marks at the end is luck, not proof.
- What you draw gets shrunk to 20 dots tall and centred by weight, the same way the exam pictures were made. It has only seen single digits, so a letter still gets called a number.
- The red and blue dots show how much each one pushed the score up or down (its slope times how dark it is).
- On the hills, the sums are typed in as text and worked out by a small parser. It never runs what you type as code.

More detail: [how it works](docs/ARCHITECTURE.md) and [the numbers](docs/NUMERICS.md).

</details>

## Checking it

```sh
node --test
python -m unittest discover -s tests
python scripts/verify_nist.py
```

- Every kind of number in the network is nudged by a hair, and the score moves by as much as the backwards sums said it would.
- PyTorch is given the same numbers and has to get the same scores, the same slopes and the same three steps for each clever way: `python -m digits.check_torch`.
- The copy in the browser has to say the same as the Python one about every exam picture on the page.
- For the hills, a separate Python script reads NIST's own file and redoes all 1,528 points on the way down.

## Licences

Code: [MIT](LICENSE). Digits: MNIST, by Yann LeCun, Corinna Cortes and Christopher Burges, from NIST's collections. Measurements: NIST. Fonts: Playpen Sans and Andika, OFL. [Details](THIRD_PARTY.md).
