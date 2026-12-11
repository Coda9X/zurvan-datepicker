# Zurvan Datepicker

Zurvan is a configurable Gregorian, Jalali, Hijri, Hebrew, and Japanese imperial era date picker for browser applications. It is written in strict TypeScript, ships as tree-friendly ESM modules with declarations, and has no runtime dependencies. The showcase includes a live settings panel for the public configuration options.

## Development

```sh
npm install
npm run typecheck
npm test
npm run build
npm run serve
```

Open `http://127.0.0.1:8001/` for the showcase. TypeScript ESM and declaration files are generated in `dist/`.

## Installation and basic use

```sh
npm install zurvan-datepicker
```

```ts
import { ZurvanDatePicker, enUS } from "zurvan-datepicker";
import "zurvan-datepicker/styles.css";

const mount = document.querySelector<HTMLElement>("#date-picker");
if (!mount) throw new Error("Date picker mount point was not found.");

const picker = new ZurvanDatePicker(mount, {
  locale: enUS,
  theme: "obsidian",
  colorMode: "dark",
  outputFormat: "iso",
  inputName: "appointmentDate",
});

picker.updateSettings({ colorMode: "light", theme: "ocean" });
picker.destroy();
```

## Japanese language and calendar

Use the Japanese locale for Japanese labels, month and weekday names, and right-sized localized dates. Set `calendarSystem` to `"japanese"` to format and parse dates using Japan's imperial eras (for example, Gregorian 2026-01-08 is Reiwa 8-01-08). The selected value and form submission remain canonical Gregorian date-only values, so era transitions do not introduce timezone shifts.

```ts
import { ZurvanDatePicker, jaJP } from "zurvan-datepicker";

const picker = new ZurvanDatePicker(mount, {
  locale: jaJP,
  calendarSystem: "japanese",
  numberingSystem: "locale",
  outputFormat: "localized",
  inputName: "appointmentDate",
});
```

The Japanese calendar uses Gregorian month navigation with Japanese month and weekday labels; the year portion of formatted and typed dates uses the imperial era. Era parsing accepts modern eras (Meiji onward), Japanese names and English names or abbreviations, and validates era start/end boundaries.

The host page supplies the mount element. Import the stylesheet once in the application. Browser-visible identity is Zurvan; source attribution is Coda.

## Configuration

Every setting available in the showcase panel can also be supplied in the constructor or changed with `updateSettings()`. The constructor accepts these settings plus the initial value and callbacks shown below.

```ts
import { ZurvanDatePicker, arSA } from "zurvan-datepicker";

const picker = new ZurvanDatePicker(mount, {
  locale: arSA,
  calendarSystem: "islamic",
  numberingSystem: "latn",
  theme: "lavender",
  colorMode: "light",
  weekStartsOn: 6,
  highlightedWeekday: 5,
  direction: "rtl",
  layout: "horizontal",
  outputFormat: "iso",
  customFormat: "YYYY/MM/DD",
  density: "comfortable",
  animation: "performance",
  displayMode: "popover",
  selectionMode: "range",
  availability: {
    disabledWeekdays: [5],
    minDate: { year: 2026, month: 0, day: 1 },
    maxDate: { year: 2026, month: 11, day: 31 },
    rules: [{ type: "day-of-month", effect: "block", startDay: 1, endDay: 3 }],
    ruleCombination: "all",
  },
  keepOpenUntilSelection: true,
  alwaysOpen: false,
  scrollNavigation: true,
  dragToSelectRange: false,
  doubleClickToSelectRange: false,
  allowInput: true,
  showClearButton: true,
  inputName: "appointmentRange",
  secondaryInputEnabled: true,
  secondaryInputName: "appointmentRangeLabel",
  secondaryOutputFormat: "short-month",
  secondaryCustomFormat: "MMM D, YYYY",
  required: true,
  disabledRangePolicy: "all-days",
  enableShortcuts: true,
  rangeShortcuts: ["this-week", "last-30-days"],
  today: { year: 2026, month: 11, day: 10 },
  value: "2026-12-10",
  onChange: (date) => console.log(date),
  onValueChange: (value) => console.log(value),
  onRangeChange: ({ start, end }) => console.log(start, end),
});
```

### Appearance

| Setting | Values | Default | Description |
|---|---|---|---|
| `calendarSystem` | `gregorian`, `persian`, `islamic`, `hebrew` | `gregorian` | Selects the displayed calendar. Persian uses Jalali arithmetic, Islamic uses Umm al-Qura, and Hebrew uses the browser's `Intl` Hebrew calendar data including leap months. |
| `theme` | `obsidian`, `slate`, `ocean`, `forest`, `sage`, `lavender`, `plum`, `rose`, `sand`, `copper`, `arctic`, `mono` | `obsidian` | Selects the palette. |
| `colorMode` | `dark`, `light` | `dark` | Selects the palette variant and native control color scheme. |
| `locale` | `enUS`, `faIR`, `arSA`, or a `LocaleData` object | `enUS` | Supplies month/day names, labels, default direction, and week start. Arabic UI uses right-to-left layout by default. |
| `numberingSystem` | `locale`, `latn` | `locale` | Uses locale digits or Western digits independently of language and direction. |
| `direction` | `ltr`, `rtl` | Locale default | Sets visual reading direction. |
| `layout` | `horizontal`, `vertical` | `horizontal` | Places weeks in rows or weekdays in columns. |
| `weekStartsOn` | `0`–`6` | Locale default | First weekday; Sunday is `0`, Saturday is `6`. |
| `highlightedWeekday` | `0`–`6` | Locale default | Weekday receiving the accent color. |
| `density` | `comfortable`, `compact` | `comfortable` | Controls calendar spacing. |

### Selection and output

| Setting | Values | Default | Description |
|---|---|---|---|
| `selectionMode` | `single`, `range`, `multiple`, `week` | `single` | Select one date, a range, separate dates, or a full week. |
| `outputFormat` | See formats below | `localized` | Controls visible input and primary submitted field formatting. |
| `customFormat` | Pattern string, max 80 characters | `MMMM D, YYYY` | Pattern used when `outputFormat` is `custom`. |
| `disabledRangePolicy` | `all-days`, `endpoints` | `all-days` | Either reject ranges crossing unavailable days or only require valid endpoints. |
| `secondaryInputEnabled` | `boolean` | `false` | Adds a second hidden form value for the same selection. |
| `secondaryOutputFormat` | Date output format | `iso` | Independently formats the second submitted field. |
| `secondaryCustomFormat` | Pattern string, max 80 characters | `YYYY-MM-DD` | Pattern used for a custom secondary output. |

Output formats are `localized`, `day-number`, `short-month`, `numeric-slash`, `numeric-dash`, `iso`, `unix-seconds`, `unix-milliseconds`, and `custom`. Patterns support `YYYY`, `YY`, `MMMM`, `MMM`, `MM`, `M`, `DD`, `D`, `dddd`, and `ddd`, plus literal separators. With `calendarSystem: "persian"`, numeric typed dates use Jalali year/month/day order (for example `1404/01/01`); with `calendarSystem: "islamic"`, they use Hijri year/month/day order (for example `1447/07/19`). ISO form values and Unix timestamps remain Gregorian and date-only values are kept independent of local timezone. Unix values represent midnight UTC for the selected Gregorian date.

The Islamic implementation is specifically **Umm al-Qura** (the Saudi civil calendar), using the browser's `Intl` calendar data. It is not a moon-sighting calendar and does not promise agreement with every country's official announcements. A browser without `Intl` Umm al-Qura support will reject Islamic mode explicitly rather than display Gregorian dates as if they were Hijri. Month lengths and date conversion come from the runtime's calendar data; canonical values and form submissions remain Gregorian date-only values.

The Hebrew calendar uses the runtime's `Intl` Hebrew calendar data and Hebrew locale month names. It supports leap years with 13 months, Hebrew month navigation and localized/custom date entry and output. Select it with `calendarSystem: "hebrew"` and use the `heIL` locale for a Hebrew interface; canonical dates and form submissions remain Gregorian date-only values.

### Input, form, and behavior

| Setting | Values | Default | Description |
|---|---|---|---|
| `allowInput` | `boolean` | `true` | Allows typing a date into the visible field. ISO-like year/month/day input and localized input are parsed and validated. |
| `showClearButton` | `boolean` | `true` | Shows a control that clears the selection. |
| `required` | `boolean` | `false` | Marks the visible field as required and exposes its state to forms. |
| `inputName` | `string` | `""` | Adds a hidden primary form input with canonical `YYYY-MM-DD` values. |
| `secondaryInputName` | `string` | `""` | Name for the optional formatted secondary hidden input. |
| `form` | Form ID | Unset | Associates generated inputs with a form elsewhere in the document. |
| `displayMode` | `popover`, `inline` | `popover` | Shows a floating calendar or an in-flow calendar. |
| `keepOpenUntilSelection` | `boolean` | `false` | Keeps the popover open until the current selection is completed. |
| `alwaysOpen` | `boolean` | `false` | Keeps the calendar open. Cannot be combined with `keepOpenUntilSelection`. |
| `scrollNavigation` | `boolean` | `true` | Navigates between months with wheel or touchpad scrolling over the picker. |
| `animation` | `performance`, `none`, `full` | `performance` | Selects reduced, disabled, or expressive calendar animation. Reduced-motion preferences are respected. |
| `dragToSelectRange` | `boolean` | `false` | Enables pointer dragging to choose a range. |
| `doubleClickToSelectRange` | `boolean` | `false` | Requires a double-click for the end of a range. |
| `enableShortcuts` | `boolean` | `false` | Shows configured range shortcuts. |
| `rangeShortcuts` | `this-week`, `last-30-days` | `[]` | Shortcuts available when enabled. |

`inputName` receives canonical date-only values. For ranges, both endpoints are included; multiple dates are separated by semicolons. The secondary field receives the same selection formatted with its own format. `onValueChange` receives the canonical value or `null` when cleared. `onChange` receives a `Date` for a single selection, while `onRangeChange` receives `Date` endpoints for a completed range.

### Availability rules

`availability` supports `disabledWeekdays`, `enabledWeekdays`, `disabledDayRanges`, `enabledDayRanges`, `minDate`, `maxDate`, `rules`, and `ruleCombination`. Weekday numbers use JavaScript indexing (`0` Sunday through `6` Saturday); day-of-month ranges are inclusive.

```ts
availability: {
  enabledWeekdays: [0, 1, 2, 3, 4],
  disabledDayRanges: [[1, 3], [20, 31]],
  minDate: { year: 2026, month: 0, day: 1 },
  maxDate: { year: 2026, month: 11, day: 31 },
  rules: [
    { type: "weekday", effect: "allow", weekdays: [1, 2, 3, 4] },
    { type: "day-of-month", effect: "block", startDay: 1, endDay: 3 },
  ],
  ruleCombination: "all",
}
```

Rules are discriminated unions: `weekday` rules take `weekdays`; `day-of-month` rules take `startDay` and `endDay`. Each rule has an `allow` or `block` effect. `ruleCombination` is `all` or `any`. `disabledRangePolicy: "all-days"` rejects a range containing unavailable dates; `"endpoints"` permits unavailable dates inside a range when both endpoints can be selected.

### Controlled dates and callbacks

`today` injects the reference `CalendarDate` used by the Today action and date comparisons, which is useful for deterministic applications and tests. `initialDate` accepts a JavaScript `Date`; `value` accepts a date string. Date-only calculations use `CalendarDate` values and UTC conversion helpers to avoid local-time day shifts.

`onChange(date)` runs for a single selected value. `onValueChange(value)` runs when the form-compatible canonical value changes. `onRangeChange({ start, end })` runs for a completed range. `updateSettings(partialSettings)` applies runtime changes; `destroy()` removes event handlers and restores the mount point's original markup and attributes.

## Built-in themes

Each theme provides dark and light variants. Colors are listed in this order: **page background · picker/panel surface · primary text · muted text · border · accent**. The raised control surface and hover/range shades are derived from the same palette.

| Theme | Dark | Light |
|---|---|---|
| **Obsidian** | `#1B2028` · `#111416` · `#E9EDF2` · `#8B96A5` · `#343A42` · `#ED075B` | `#F4F6F8` · `#FFFFFF` · `#1D232B` · `#687384` · `#D8DEE6` · `#D80650` |
| **Slate** | `#1C2430` · `#121923` · `#E8EEF7` · `#91A0B4` · `#344153` · `#6D9EFF` | `#F2F5FA` · `#FFFFFF` · `#202B3A` · `#68788E` · `#D6DFEA` · `#386FD6` |
| **Ocean** | `#14252B` · `#0E1B20` · `#E2F2F3` · `#89A9AE` · `#2D454B` · `#35C4C2` | `#EFF8F8` · `#FFFFFF` · `#18363B` · `#638287` · `#D0E3E4` · `#087F83` |
| **Forest** | `#18271F` · `#101A14` · `#E7F1E9` · `#91A99A` · `#34483A` · `#65C98B` | `#F1F7F1` · `#FFFFFF` · `#203B2A` · `#6A8371` · `#D5E3D7` · `#287A49` |
| **Sage** | `#252923` · `#191D17` · `#ECEFE5` · `#A1A78F` · `#41483B` · `#B6C77A` | `#F6F7F0` · `#FFFFFF` · `#30382A` · `#777F68` · `#DEE2D2` · `#687B37` |
| **Lavender** | `#242033` · `#171426` · `#EEEAF8` · `#AAA0C3` · `#403854` · `#B69AFF` | `#F6F3FC` · `#FFFFFF` · `#302747` · `#7C718F` · `#E0D9EF` · `#7655C7` |
| **Plum** | `#2A1D29` · `#1B121B` · `#F2E8F0` · `#B49AAE` · `#493447` · `#D28AC0` | `#FBF3F9` · `#FFFFFF` · `#3B2637` · `#896F83` · `#EAD8E6` · `#A44988` |
| **Rose** | `#2B2024` · `#1D1519` · `#F5E9EC` · `#B49A9F` · `#4A363D` · `#F18AA5` | `#FFF5F6` · `#FFFFFF` · `#402B31` · `#92777D` · `#EED9DE` · `#C64F70` |
| **Sand** | `#29251E` · `#1C1914` · `#F3EEE3` · `#B4A78F` · `#494235` · `#E3B45F` | `#FAF6EC` · `#FFFFFF` · `#3C3325` · `#8B7B61` · `#E8DECA` · `#A66B16` |
| **Copper** | `#29211D` · `#1B1512` · `#F1E9E3` · `#B19B8D` · `#49382F` · `#D98B61` | `#FAF4EF` · `#FFFFFF` · `#3D2B22` · `#8D7466` · `#E9D9CF` · `#A8532C` |
| **Arctic** | `#1C2830` · `#111C23` · `#EAF4F8` · `#94AAB5` · `#354953` · `#69C8E8` | `#F1FAFD` · `#FFFFFF` · `#203743` · `#6F8792` · `#D5E8EF` · `#1685AA` |
| **Mono** | `#17191C` · `#101214` · `#F0F1F2` · `#9A9EA3` · `#34383D` · `#C4C8CD` | `#F5F5F5` · `#FFFFFF` · `#202226` · `#70747A` · `#DADCE0` · `#565B62` |

The default is Obsidian dark. The showcase panel exposes theme and mode selectors; applications can configure the same values through `theme` and `colorMode` or update them at runtime. Raised controls, hover, selection, and range shades are coordinated with each palette's base colors.

## Project structure

- `src/core/`: Gregorian date-only calculations, Jalali and Umm al-Qura calendar conversion, formatting, availability rules, and theme palettes.
- `src/locales/`: English, Persian, and Arabic locale definitions and translated messages.
- `src/components/`: picker, calendar rendering, and interaction behavior.
- `src/demo/`: TypeScript showcase and live configuration panel.
- `src/styles/`: picker, demo, and settings panel styles.
- `tests/`: TypeScript tests for date formatting, calendar layouts, and Gregorian/Jalali behavior.
- `index.html`: browser showcase entry point.

Source implementation by Coda. Browser-facing library identity: Zurvan.
