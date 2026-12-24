# Browser verification — dark theme, 2026-11-29

Browser review exercised the running app at http://127.0.0.1:8891/. These nine JPEGs are actual browser captures. The opening and study-picker views used a 1280×720 viewport; numerical desktop views used 1440×1000. Mobile used a 390×844 viewport with a 375px document and no horizontal page overflow. Exact emitted image dimensions differ with scrollbar/capture scaling and are recorded in screenshots.json.

| Check | Observed result |
| --- | --- |
| Opening and study selection | Dark forest surfaces; local Manrope body and Instrument Serif heading fonts loaded |
| NIST relief | BFGS reaches update 24, loss 1.246e-5, gradient norm 1.555e-11 |
| Comparison | Four actual optimizer histories and final values displayed |
| Observed fit | b1 238.942129; b2 0.000550156432; SSE 0.124551389 |
| Domain error | log(x)+y^2 at x=-1 rejected; prior NIST result retained with controls disabled |
| Recovery and contours | Adsorption recomputed to update 24 and displayed in contour mode |
| Mobile | Parameters and computed study usable; no horizontal document overflow |
| Console | No errors or warnings observed in this recapture workflow |

No new download or persisted-history test is claimed by this theme pass. Earlier actual exports and history checks remain documented separately in [browser-qa-before-theme.md](browser-qa-before-theme.md). Mathematical engines are unchanged; their hashes and executed core checks are in theme-validation.json.

## Current screenshot index

- 01-title.jpg: computed opening surface.
- 02-nist-relief.jpg: completed BFGS fit.
- 03-comparison.jpg: four histories and comparison drawer; saved image visually inspected for completed dialog layout.
- 04-observed-data-fit.jpg: observations and recovered fit.
- 05-contours.jpg: completed numerical study after error recovery.
- 06-domain-error.jpg: rejected input and retained-result notice.
- 07-mobile.jpg: adsorption at the mobile breakpoint.
- 08-mobile-parameters.jpg: mobile parameter drawer.
- 09-studies.jpg: dark study selector.

No new video or physical-device testing is claimed.
