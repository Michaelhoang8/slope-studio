# Browser verification â€” 2026-11-29

Executed against the running local app at `http://127.0.0.1:8891/`, using the connected Chromium in-app browser. Screenshots are actual JPEG captures, with no compositing or generated interface content. Temporary viewport overrides exercised the 1280Ã—900 and 390Ã—844 breakpoints; the normal browser size was restored afterward. Scrollbars reduce the content width.

| Check | Observed result |
| --- | --- |
| Opening surface | Computed Rosenbrock mesh and trace; title motion pauses through its control |
| Observed data | Adsorption computes four traces; BFGS final point is iteration 24 with loss 1.246e-5 and gradient norm 1.555e-11 |
| Fit inspection | Observed points, fitted curve, b1 238.942129, b2 0.000550156432 and residual SSE 0.124551389 are visible |
| Study history | Keep study stores a snapshot; opening Saved studies recomputes the same 24-update run |
| Contours | Switching from relief displays the sampled contour plot and actual optimizer trajectories |
| Failure | log(x)+y^2 at x=-1 gives an explicit domain error, labels the retained prior result, and disables playback/exports |
| Recovery | Selecting Adsorption again clears the error and computes the expected result |
| Mobile | No horizontal document overflow at 390px; parameters, study selection and analysis remain usable |
| Stationary saddle | All four methods report gradient tolerance at zero updates; explanation states this is not proof of a minimum |
| Evidence export | Downloaded JSON parsed independently; format v2 and four stationary-saddle traces verified |
| CSV export | Actual browser download contains 1,528 adsorption trace rows and all four methods |
| PNG export | Actual downloaded file has PNG signature and 375Ã—530 canvas dimensions for the tested mobile layout |
| Browser console | No captured warnings or errors after these workflows |

The local-history digest, numerical formulas and reduced-motion branches also receive source review; this session did not emulate a changed operating-system motion preference. Automated numerical and HTTP results are retained separately. Screenshots were taken throughout the rebuild; later small wording and history-label refinements may differ from an early capture.

## Screenshot index

- `01-title.jpg`: live computed opening surface.
- `02-nist-relief.jpg`: completed BFGS fit in the main workspace.
- `03-comparison.jpg`: optimizer history chart and comparison drawer.
- `04-observed-data-fit.jpg`: original observations and recovered fit.
- `05-contours.jpg`: same completed numerical study in contour mode.
- `06-domain-error.jpg`: rejected input and explicit retained-result notice.
- `07-mobile.jpg`: running adsorption study at the mobile breakpoint.
- `08-mobile-parameters.jpg`: mobile parameter drawer.

Capture times, image dimensions and file hashes are in `screenshots.json`.
