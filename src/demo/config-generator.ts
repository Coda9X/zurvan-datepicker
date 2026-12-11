import type { DatePickerSettings } from "../core/types.js";

const localeImports: Readonly<Record<string, string>> = {
  "en-US": "enUS",
  "fa-IR": "faIR",
  "ar-SA": "arSA",
  "he-IL": "heIL",
  "ja-JP": "jaJP",
};

function indent(value: string, spaces: number): string {
  const prefix = " ".repeat(spaces);
  return value.split("\n").map((line) => `${prefix}${line}`).join("\n");
}

export function generateConfiguration(settings: DatePickerSettings): string {
  const localeKey = settings.locale.code.split("-u-")[0] ?? settings.locale.code;
  const localeImport = localeImports[localeKey];
  if (!localeImport) throw new RangeError(`Unsupported built-in locale: ${localeKey}`);

  const entries: readonly (readonly [string, string])[] = [
    ["calendarSystem", JSON.stringify(settings.calendarSystem ?? "gregorian")],
    ["locale", localeImport],
    ["numberingSystem", JSON.stringify(settings.numberingSystem)],
    ["theme", JSON.stringify(settings.theme)],
    ["colorMode", JSON.stringify(settings.colorMode)],
    ["weekStartsOn", String(settings.weekStartsOn)],
    ["highlightedWeekday", String(settings.highlightedWeekday)],
    ["direction", JSON.stringify(settings.direction)],
    ["layout", JSON.stringify(settings.layout)],
    ["outputFormat", JSON.stringify(settings.outputFormat)],
    ["customFormat", JSON.stringify(settings.customFormat)],
    ["density", JSON.stringify(settings.density)],
    ["animation", JSON.stringify(settings.animation)],
    ["displayMode", JSON.stringify(settings.displayMode)],
    ["selectionMode", JSON.stringify(settings.selectionMode)],
    ["availability", indent(JSON.stringify(settings.availability, null, 2), 4).trimStart()],
    ["keepOpenUntilSelection", String(settings.keepOpenUntilSelection)],
    ["alwaysOpen", String(settings.alwaysOpen)],
    ["scrollNavigation", String(settings.scrollNavigation)],
    ["dragToSelectRange", String(settings.dragToSelectRange)],
    ["doubleClickToSelectRange", String(settings.doubleClickToSelectRange)],
    ["allowInput", String(settings.allowInput)],
    ["showClearButton", String(settings.showClearButton)],
    ["inputName", JSON.stringify(settings.inputName)],
    ["secondaryInputEnabled", String(settings.secondaryInputEnabled)],
    ["secondaryInputName", JSON.stringify(settings.secondaryInputName)],
    ["secondaryOutputFormat", JSON.stringify(settings.secondaryOutputFormat)],
    ["secondaryCustomFormat", JSON.stringify(settings.secondaryCustomFormat)],
    ["required", String(settings.required)],
    ["disabledRangePolicy", JSON.stringify(settings.disabledRangePolicy)],
    ["enableShortcuts", String(settings.enableShortcuts)],
    ["rangeShortcuts", JSON.stringify(settings.rangeShortcuts)],
  ];
  const properties = entries.map(([key, value]) => {
    const formattedValue = key === "availability" ? `availability: ${value}` : `${key}: ${value}`;
    return indent(formattedValue, 4);
  });

  return [
    `import { ZurvanDatePicker, ${localeImport} } from "zurvan-datepicker";`,
    `import "zurvan-datepicker/styles.css";`,
    "",
    `const mount = document.querySelector<HTMLElement>("#date-picker");`,
    `if (!mount) throw new Error("Date picker mount point was not found.");`,
    "",
    "const picker = new ZurvanDatePicker(mount, {",
    properties.join(",\n"),
    "});",
    "",
    "// Call picker.destroy() when the host component unmounts.",
  ].join("\n");
}
