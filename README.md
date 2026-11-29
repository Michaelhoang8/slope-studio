# Slope Studio

A numerical optimization workbench with an inspectable differentiation engine, four optimizers, and a reproducible fit to real NIST measurements. Rotate a sampled loss surface, follow an optimizer, and inspect the calculation behind any point.

![Running Slope Studio with its computed Rosenbrock surface](docs/screenshots/01-title.jpg)

## Try it

```sh
python run.py --port 8000
```

Open **http://127.0.0.1:8000**. Python 3.10+ and a modern browser suffice. No runtime packages, accounts, API keys, or network requests are required. Node 22+ is used for checks.

1. Choose **Adsorption** to fit 14 observed pressure/volume measurements from NIST's Misra1a reference dataset.
2. Select **BFGS + line search**, move the iteration slider to its final point, and open **Analysis** for the fitted curve and all four optimizer histories.
3. **Parameters** changes the expression and start. **Contours** supports pointer/keyboard placement of the start; **Relief** supports camera rotation.
4. **Keep study** stores validated settings locally. Reopening checks their SHA-256 digest and recomputes. Download settings, complete evidence JSON, trace CSV, or the computed canvas as PNG.

## In practice

These are screenshots from the running application during the [documented browser checks](docs/validation/browser-qa.md), not mockups.

![Dark study selector with computed surfaces](docs/screenshots/09-studies.jpg)

![NIST adsorption, BFGS at iteration 24](docs/screenshots/02-nist-relief.jpg)

![Observed volumes, fitted curve and recovered parameters](docs/screenshots/04-observed-data-fit.jpg)

The recorded BFGS run reached gradient tolerance in **24 updates / 26 objective-and-gradient evaluations**: b1 = `238.942129189`, b2 = `0.000550156431781`, residual sum of squares = `0.124551388944`. Compare the certified values in the [unaltered NIST file](data/Misra1a.dat). First-order methods share a fixed rate; BFGS uses line search. This is not a universally tuned optimizer ranking.

More runtime views: [comparison](docs/screenshots/03-comparison.jpg), [contours](docs/screenshots/05-contours.jpg), [domain error](docs/screenshots/06-domain-error.jpg), [mobile](docs/screenshots/07-mobile.jpg).

## Engineering scope

| Component                | Implemented behavior                                                                                                             |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Expression engine        | Bounded parser, reverse-mode tape, accumulated shared-variable derivatives, explicit domain failures; no eval                    |
| Optimizers               | Gradient descent, momentum, Adam, inverse BFGS with bounded Armijo search and curvature safeguards                               |
| Scientific workflow      | Five studies, observed-data fit, persisted input snapshots, deterministic recomputation, complete trace exports                  |
| Visualization            | Original Canvas 3D height field, contours, trajectories, observed-versus-fitted curve, derivative inspection                     |
| Independent verification | Python reads the original observations and checks all **1,528** adsorption trace points; BFGS compared with NIST's certified fit |
| Local boundary           | Allowlisted loopback server, restrictive CSP, local fonts, Web Worker computation, bounded imports                               |

[Numerical contract](docs/NUMERICS.md) Â· [Architecture and interview walkthrough](docs/ARCHITECTURE.md)

## Job grounding

Requirements were informed by Synopsys' **R&D Engineering, Sr Engineer â€” Python Software Developer**, Paris, job **19000**, posted **October 4, 2026**: scientific routines, workflow state, reliability, testing, and user-facing components. [Primary posting](https://careers.synopsys.com/en/job/paris/r-and-d-engineering-sr-engineer-biomechanical-software-f-m/44408/101580799808) Â· [requirements mapping](docs/job-source.json).

This is an independent portfolio implementation. The senior role is a technical stretch. The project uses JavaScript for its engine and Python for verification; it does not claim employer affiliation, clinical validation, or C++ implementation.

## Verify

```sh
node --test
npm run check
python -m unittest discover -s tests -v
node scripts/benchmark.mjs
python scripts/verify_nist.py
```

**18 JavaScript tests and eight Python tests**, plus independent Python reconciliation. Coverage includes derivative identities, exact optimizer updates, invalid-domain trials, stationary saddles, bounded search termination, parser limits, certified-fit agreement, projection geometry, HTTP boundaries, and rejection of incomplete evidence. CI runs Node 22/24 on Linux and Node 24 on Windows.

[Retained benchmark](docs/validation/benchmark.json) Â· [Independent result](docs/validation/nist-verification.json) Â· [Data provenance and notices](THIRD_PARTY.md)

The observed dataset is small by design: certified values make it useful for numerical validation. The other four studies are analytic examples.
