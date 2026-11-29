# Numerical contract

## Expression engine

Accepts x/y, decimal/scientific constants, + - \* /, parentheses, literal integer powers ^0 through ^8, and sin, cos, exp, log, sqrt. Unary minus follows power precedence. No arbitrary code execution, implicit multiplication or variable exponents.

Forward evaluation records values and local derivatives. Reverse accumulation seeds the output adjoint with one and adds each contribution to its input. Repeated x/y references share nodes and accumulate contributions. The interface exposes the complete tape.

Central differences use h = 1e-5 × max(1, |coordinate|); error is scaled by max(1, |automatic|, |numerical|). Invalid neighboring probes are unavailable. Agreement is diagnostic and can suffer cancellation.

Limits: 10,000 characters, 1,500 tokens, 512 tape nodes, 32 nesting levels, constants at most 1e6 in magnitude. Values and derivatives must be finite and at most 1e100 in magnitude. Division by zero and nonpositive log arguments fail. sqrt(0) is valid for surface values but rejected for gradients because its local derivative is infinite. No algebraic simplification removes singularities. Arithmetic is JavaScript binary64.

## Optimizers

All methods share start, budget and raw-gradient stopping tolerance. The first three share rate and optional norm clipping:

- Gradient descent: point -= rate × gradient.
- Momentum: v = 0.9v + gradient; point -= rate × v.
- Adam: moment decay 0.9/0.999, bias correction, epsilon 1e-8 outside the square root.
- BFGS: initialize the 2×2 inverse Hessian to identity; direction = -H × gradient. Reset H on a nonfinite/non-descent direction. Try alpha=1, then halve, for at most 40 trials. Accept only finite bounded points satisfying Armijo decrease, c1=1e-4. Reject a proposal that rounds to the unchanged point. Apply the inverse-BFGS update only if s·y > max(1e-12 × norm(s) × norm(y), Number.MIN_VALUE); otherwise reset H. Nonfinite H updates also reset.

BFGS does not use the shared fixed rate or clipping. Its trace records accepted steps, backtracks and cumulative evaluations. Invalid evaluated trials count; proposals rejected before evaluation do not. This Armijo implementation has no Wolfe conditions, constraints, trust region or limited-memory approximation.

Trace zero is the initial point. N updates allow N+1 valid points. Failures preserve valid history. BFGS can reject invalid-domain trials and continue; exhausted search reports a stop, not convergence. Coordinates beyond ±1e6 stop first-order runs and reject BFGS trials. Gradient tolerance means stationarity only: the saddle at (0,0) is not a minimum.

Starts/plot bounds: ±100; spans at least 0.01. Fixed rate 1e-6–1; steps 1–2,000 integer; clip 0–10,000 (0 disables); tolerance 1e-12–1. Imported settings: at most 50 KB, validated before use.

## Observed adsorption study

Misra, D., NIST (1978), Dental Research Monomolecular Adsorption Study: 14 observed pressure/volume pairs in the [original NIST/ITL StRD file](../data/Misra1a.dat). Raw bytes are unchanged; [metadata](../data/source.json) records SHA-256. No units absent from the source are invented.

Model: volume = b1 × (1 − exp(−b2 × pressure)). Coordinates: x = b1/100, y = b2×10000. Objective: residual sum of squares / 10000. The preset uses NIST's second start (b1=250, b2=0.0005). Only optimization coordinates and objective scale are transformed.

The Python verifier reads the original file, independently differentiates the residual sum, and checks loss and both derivatives at every point of all four traces. Final BFGS parameters and unscaled residual sum are compared with NIST's certified values. This is a numerical reference study, not clinical validation or predictive accuracy.

## Visualization

64×64 cell-center samples determine color/height via log(1 + value − sampled minimum). Main relief triangulates them; the animated title uses stride two. Undefined cells are gray in contours and absent from the mesh. Relief uses orthographic projection, normalized extents and an artistic shadow.

Actual traces are drawn as overlays without hidden-line occlusion. Out-of-bounds points are omitted/clipped; plot bounds do not constrain optimization. Contours interpolate samples; they do not establish exact level sets or a global minimum. Loss charts use sign(f) × log(1+|f|), retaining negative objectives.

Title motion is pausable and defaults off with reduced-motion preference. Playback starts on request. PNG exports use the current viewport and device pixel ratio capped at 2.
