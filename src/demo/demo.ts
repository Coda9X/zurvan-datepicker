import { ZurvanDatePicker } from "../index.js";
import { DatePickerSettingsPanel } from "./settings-panel.js";
import type { DatePickerSettings } from "../core/types.js";
import { enUS } from "../locales/en-US.js";
import { translate } from "../locales/translate.js";
import { applyTheme } from "../core/themes.js";
import { generateConfiguration } from "./config-generator.js";
import { fromDate } from "../core/date-utils.js";
import { formatCustomDate, formatDate, toDateOnlyString } from "../core/date-format.js";

const mount = document.querySelector<HTMLElement>("#zurvan-date-picker");
const controls = document.querySelector<HTMLElement>("#zurvan-settings");
const todayPreview = document.querySelector<HTMLTimeElement>("#today-preview");

function renderToday(settings: DatePickerSettings): void {
  if (!todayPreview) return;
  const today = fromDate(new Date());
  todayPreview.dateTime = toDateOnlyString(today);
  todayPreview.textContent = settings.outputFormat === "custom"
    ? formatCustomDate(today, settings.locale.code, settings.customFormat, settings.numberingSystem, settings.calendarSystem)
    : formatDate(today, settings.locale.code, settings.outputFormat, settings.numberingSystem, settings.calendarSystem);
}

if (mount && controls) {
  const settings: DatePickerSettings = {
    locale: enUS,
    numberingSystem: "locale",
    theme: "obsidian",
    colorMode: "dark",
    weekStartsOn: 0,
    highlightedWeekday: enUS.highlightedWeekday,
    direction: "ltr",
    layout: "horizontal",
    outputFormat: "localized",
    customFormat: "MMMM D, YYYY",
    density: "comfortable",
    animation: "performance",
    displayMode: "popover",
    selectionMode: "single",
    availability: {},
    keepOpenUntilSelection: false,
    alwaysOpen: false,
    scrollNavigation: true,
    dragToSelectRange: false,
    doubleClickToSelectRange: false,
    allowInput: true,
    showClearButton: true,
    inputName: "",
    secondaryInputEnabled: false,
    secondaryInputName: "",
    secondaryOutputFormat: "iso",
    secondaryCustomFormat: "YYYY-MM-DD",
    required: false,
    disabledRangePolicy: "all-days",
    enableShortcuts: false,
    rangeShortcuts: [],
  };
  const picker = new ZurvanDatePicker(mount, settings);
  const applyLocale = (locale: DatePickerSettings["locale"], calendarSystem: DatePickerSettings["calendarSystem"] = "gregorian"): void => {
    document.documentElement.lang = locale.code.split("-u-")[0] ?? locale.code;
    document.documentElement.dir = "ltr";
    const intro = document.querySelector<HTMLElement>(".demo-intro");
    if (intro) intro.dir = locale.direction;
    document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((element) => {
      const key = element.dataset["i18n"];
      if (key) {
        element.textContent = translate(locale, key);
        element.dir = locale.direction;
      }
    });
    document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((element) => {
      const key = element.dataset["i18nAria"];
      if (key) element.setAttribute("aria-label", translate(locale, key));
    });
    const calendarBadge = document.querySelector<HTMLElement>('[data-i18n="GREGORIAN"]');
    if (calendarBadge) calendarBadge.textContent = translate(locale, calendarSystem === "persian" ? "PERSIAN" : calendarSystem === "islamic" ? "ISLAMIC" : calendarSystem === "hebrew" ? "HEBREW" : calendarSystem === "japanese" ? "JAPANESE" : "GREGORIAN");
    document.title = translate(locale, "Zurvan Datepicker");
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = translate(locale, "Zurvan date picker UI kit showcase");
  };
  let currentSettings = settings;
  renderToday(currentSettings);
  window.setInterval(() => renderToday(currentSettings), 60_000);
  applyLocale(settings.locale);
  applyTheme(document.documentElement, settings.theme, settings.colorMode);
  new DatePickerSettingsPanel(controls, settings, (next) => {
    currentSettings = next;
    picker.updateSettings(next);
    applyLocale(next.locale, next.calendarSystem);
    renderToday(next);
    applyTheme(document.documentElement, next.theme, next.colorMode);
    const output = document.querySelector<HTMLElement>("#config-output");
    const code = document.querySelector<HTMLElement>("#config-code");
    if (output && code && !output.hidden) code.textContent = generateConfiguration(next);
  });

  const generateButton = document.querySelector<HTMLButtonElement>("#generate-config");
  const copyButton = document.querySelector<HTMLButtonElement>("#copy-config");
  const output = document.querySelector<HTMLElement>("#config-output");
  const code = document.querySelector<HTMLElement>("#config-code");
  const copyStatus = document.querySelector<HTMLElement>("#copy-status");
  generateButton?.addEventListener("click", () => {
    if (!output || !code) return;
    code.textContent = generateConfiguration(currentSettings);
    output.hidden = false;
    if (copyStatus) copyStatus.textContent = "";
  });
  copyButton?.addEventListener("click", async () => {
    if (!code || !copyStatus) return;
    try {
      await navigator.clipboard.writeText(code.textContent ?? "");
      copyStatus.textContent = translate(currentSettings.locale, "Copied");
    } catch {
      copyStatus.textContent = translate(currentSettings.locale, "Copy failed. Select and copy the code manually.");
    }
  });
}
