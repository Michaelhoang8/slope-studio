# How it works

A run terminates any prior worker, disables result actions, and submits a settings snapshot to worker.js. The worker validates, compiles, computes four traces, and samples the loss surface through core.js. The UI renders the completed result. Errors leave the previous surface visible with an explicit error and disabled result exports.

surface3d.js is an original Canvas triangle renderer, separate from the derivative engine. app.js draws contours, fits and loss history, safe-text tables and native dialog drawers. Fonts are bundled locally.

Canvas labels redraw after the local fonts load.

## State

Unsubmitted form edits do not alter the last completed result or its exports. Experiment JSON contains settings. Evidence JSON adds traces, sampled values, compiled tape, selected-point checks, engine version and observed-data provenance. CSV contains every valid trace point. PNG contains the current computed canvas.

Local history keeps at most 12 settings snapshots with actual UTC timestamps and SHA-256 digests of canonical validated inputs. Opening validates, checks the digest and recomputes. The digest detects accidental changes; it is not a signature. Same-origin scripts can modify storage. This is local convenience storage, not a multi-user database or durable backup.

## Verification

Node tests check independent derivative identities, exact updates, numerical boundaries and certified-fit agreement. Python HTTP tests exercise the actual allowlisted server, Host validation, CSP and HEAD behavior. The benchmark retains five complete deterministic studies with input hashes and execution time, without claiming speed rankings.

A separate Python oracle parses original NIST observations, independently differentiates the loss and reconciles every adsorption trace point.

## The digit page

`digits/net.py` is the whole network and everything that teaches it: two layers of sliding patterns, a layer that adds up, the sums run backwards, and four ways of taking a step. NumPy does the arithmetic and nothing else. `digits/train.py` gives the lessons, `digits/pack.py` shrinks ten snapshots of the winner to two bytes a number, and `digits/net.js` runs them in the browser. The learning rate and the winner were both picked on 5,000 practice pictures held back from the lessons. The 10,000 exam pictures were only ever used for marking.
