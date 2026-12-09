# Zurvan Datepicker

Zurvan is a modular Gregorian date picker for the browser. The first phase provides a single-field popover, custom month and year menus, configurable week ordering, calendar direction and layout, date output formats, availability rules, date-range selection, and keyboard navigation.

## Development

```sh
npm install
npm run typecheck
npm test
npm run build
npm run serve
```

Open `http://127.0.0.1:8001/` to view the showcase. The authored library, demo behavior, and tests are TypeScript. `tsc` emits ESM and declaration files to `dist/`; that directory is generated and ignored by Git.

## Use the library

```ts
import { ZurvanDatePicker } from "zurvan-datepicker";
import "zurvan-datepicker/styles.css";

const picker = new ZurvanDatePicker(document.querySelector("#date-picker")!, {
  weekStartsOn: 0,
  direction: "ltr",
  layout: "horizontal",
  outputFormat: "localized",
  inputName: "dateIso",
  secondaryInputEnabled: true,
  secondaryInputName: "dateDisplay",
  secondaryOutputFormat: "short-month",
  animation: "performance",
  density: "comfortable",
  availability: { disabledWeekdays: [5] },
  onChange: (date) => console.log(date),
  onRangeChange: ({ start, end }) => console.log(start, end),
});

picker.updateSettings({ weekStartsOn: 1, direction: "rtl", layout: "vertical", outputFormat: "iso" });
picker.destroy();
```

The host page must provide an `HTMLElement` mount point. `weekStartsOn` accepts Sunday `0` through Saturday `6`. Output formats include `localized`, `day-number`, `short-month`, `numeric-slash`, `numeric-dash`, `iso`, `unix-seconds`, `unix-milliseconds`, and `custom`. Custom patterns accept `YYYY`, `YY`, `MMMM`, `MMM`, `MM`, `M`, `DD`, `D`, `dddd`, and `ddd` tokens. `selectionMode: "range"` enables two-click range selection; `dragToSelectRange` enables pointer dragging and is disabled by default. `doubleClickToSelectRange` requires a double-click for the range end.

`inputName` adds the primary hidden form field with the canonical date-only value. `secondaryInputEnabled`, `secondaryInputName`, and `secondaryOutputFormat` add a second hidden field for the same selected date(s), formatted independently. Use `secondaryCustomFormat` for a custom pattern on the secondary field. Range and week values join both formatted endpoints with ` – `; multiple selections are separated with `; `. The visible input display remains controlled by `outputFormat` and is independent of the two submitted fields.

`availability` accepts `disabledWeekdays`, `enabledWeekdays`, `disabledDayRanges`, `enabledDayRanges`, `minDate`, and `maxDate`. Weekday indices follow JavaScript (`0` Sunday through `6` Saturday), and day ranges are inclusive. The showcase includes controls for layout, formatting, density, animation, placement, selection behavior, availability presets, and min/max dates.

## Project structure

- `src/core/`: Gregorian calculations and month grids.
- `src/locales/`: month, weekday, and action labels.
- `src/components/`: browser UI and keyboard behavior.
- `src/demo/`: showcase setup and interactive settings panel.
- `src/styles/`: library and showcase styles.
- `tests/`: TypeScript tests for date formatting, calendar layouts, and Gregorian behavior.
- `index.html`: browser showcase.

Phase two will add other calendar systems and languages, configurable themes, and deeper component customization.

Source implementation by Coda. Browser-facing library identity: Zurvan.
