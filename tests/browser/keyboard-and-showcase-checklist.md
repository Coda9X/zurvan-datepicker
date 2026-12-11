# Browser Interaction Verification

## Environment

- Showcase: `http://127.0.0.1:8000/`
- Browser: Codex in-app Chromium
- Date used for deterministic interaction checks: 2026-09
- Mobile viewport: 390 × 844 CSS pixels

## Results

- [x] Showcase loads and exposes the picker, configuration panel, dialog, labeled controls, and day buttons.
- [x] Invalid typed input `2026/13/45` sets `aria-invalid="true"` and announces a validation error.
- [x] Valid ISO-like input `2026/09/25` selects September 25, 2026; the field retains the typed separators.
- [x] Clearing the field clears its value and resets `aria-invalid`.
- [x] Date range selection returns `2026-09-10 – 2026-09-15` and closes the popover.
- [x] Multiple-date selection accumulates dates (`2026-09-10, 2026-09-11, 2026-09-15`).
- [x] Full-week selection for September 16 returns September 13–19, 2026.
- [x] A minimum date of September 22 disables September 21 and permits September 23.
- [x] Enabling secondary form output and assigning distinct names creates hidden fields named `appointmentDate` and `formattedDate`.
- [x] At 390 × 844, the picker opens and the document has no horizontal overflow (`scrollWidth` equals `clientWidth`).
- [x] No browser console errors were captured during these interactions.

## Findings

- **Typed date display is not normalized after commit.** The selected date updates internally and its calendar day is pressed, but the visible field keeps the exact typed string instead of the selected output format. This remained reproducible after Enter and is not a user configuration mistake. Investigate the field commit/format path before release.
- **Hidden form values are redacted by the browser automation surface.** Field names and creation are verified; payload values and an actual form submission still need a non-redacting browser check.

## Not covered by this pass

- Real screen-reader announcements and device touch behavior require assistive technology or physical-device checks.
- Pointer drag/cancel, double-click range completion, edge placement, reduced motion, external form association, required submission, shortcuts, and all allow/block rule combinations were not exercised in this pass.
- The mobile viewport check covered layout overflow and opening the picker; it does not certify target sizing or zoom behavior.
