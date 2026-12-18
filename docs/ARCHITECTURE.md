# Architecture and walkthrough

A run terminates any prior worker, disables result actions, and submits a settings snapshot to worker.js. The worker validates, compiles, computes four traces, and samples the loss surface through core.js. The UI renders the completed result. Errors leave the previous surface visible with an explicit error and disabled result exports.

surface3d.js is an original Canvas triangle renderer, separate from the derivative engine. app.js draws contours, fits and loss history, safe-text tables and native dialog drawers. Fonts are bundled locally.

The complete interface, including study selection, uses dark forest surfaces. Manrope covers controls and plotted labels; Instrument Serif supplies display titles. Their publisher OFL notices and exact font hashes are in `assets/fonts/`. Canvas labels redraw after the local fonts load. Theme changes do not alter derivative evaluation, objective sampling, optimization traces or NIST data.

## State

Unsubmitted form edits do not alter the last completed result or its exports. Experiment JSON contains settings. Evidence JSON adds traces, sampled values, compiled tape, selected-point checks, engine version and observed-data provenance. CSV contains every valid trace point. PNG contains the current computed canvas.

Local history keeps at most 12 settings snapshots with actual UTC timestamps and SHA-256 digests of canonical validated inputs. Opening validates, checks the digest and recomputes. The digest detects accidental changes; it is not a signature. Same-origin scripts can modify storage. This is local convenience storage, not a multi-user database or durable backup.

## Verification

Node tests check independent derivative identities, exact updates, numerical boundaries and certified-fit agreement. Python HTTP tests exercise the actual allowlisted server, Host validation, CSP and HEAD behavior. The benchmark retains five complete deterministic studies with input hashes and execution time, without claiming speed rankings.

A separate Python oracle parses original NIST observations, independently differentiates the loss and reconciles every adsorption trace point. [Browser checks](validation/browser-qa.md) exercise actual controls, storage, output states, errors and responsive layouts.

## Discussing the project

“I built a workbench to make numerical optimization inspectable. You can enter a mathematical expression, compare four methods, and examine the derivatives behind each step. I added a real NIST dataset with certified parameters so I could check the result against an external reference, then wrote a separate Python calculation to verify the JavaScript traces.”

Demonstrate Adsorption's final BFGS step and fitted curve. Explain parameter scaling and line search versus a fixed rate. Switch to the stationary saddle to demonstrate that zero gradient alone does not prove a minimum.

A concrete debugging example: at the coordinate boundary, a tiny proposal rounded back to the same point and initially passed Armijo through floating-point equality. Rejecting unchanged proposals produces a bounded search stop. A retained test checks finite history and bounded evaluations.

Describe its scope as a browser-based two-variable workbench and local verifier, rather than a clinical product or production production system.
