import { addDays, addMonths, createDate, daysInMonth, fromDate, toDate } from "../core/date-utils.js";
import { compareDates, weekday } from "../core/date-utils.js";
import { formatCustomDate, formatDate, parseDateInput, toDateOnlyString } from "../core/date-format.js";
import { isDateDisabled as dateIsDisabled, rangeContainsUnavailableDate } from "../core/date-availability.js";
import { enUS } from "../locales/en-US.js";
import { translate } from "../locales/translate.js";
import { renderCalendarMonth } from "./calendar-month.js";
import { applyTheme, themeNames } from "../core/themes.js";
import { addPersianMonths, daysInPersianMonth, fromPersianDate, toPersianDate } from "../core/persian-calendar.js";
import { addIslamicMonths, daysInIslamicMonth, fromIslamicDate, islamicMonthNames, supportsIslamicCalendar, toIslamicDate } from "../core/islamic-calendar.js";
import { addHebrewMonths, daysInHebrewMonth, fromHebrewDate, hebrewMonthNames, toHebrewDate } from "../core/hebrew-calendar.js";
import type { CalendarDate, DatePickerSettings, DateOutputFormat, DateRange, LocaleData } from "../core/types.js";

export interface DatePickerOptions extends Partial<DatePickerSettings> {
  readonly initialDate?: Date;
  readonly value?: string;
  readonly today?: CalendarDate;
  readonly form?: string;
  readonly locale?: LocaleData;
  readonly onChange?: (date: Date) => void;
  readonly onValueChange?: (value: string | null) => void;
  readonly onRangeChange?: (range: { readonly start: Date; readonly end: Date }) => void;
}

type PickerMenu = "month" | "year" | null;

const outputFormats: readonly DateOutputFormat[] = [
  "localized", "day-number", "short-month", "numeric-slash", "numeric-dash", "iso", "unix-seconds", "unix-milliseconds", "custom",
];

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Readonly<Record<string, string>> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

function isDateOutputFormat(value: string): value is DateOutputFormat {
  return outputFormats.some((format) => format === value);
}

export class ZurvanDatePicker {
  private locale: LocaleData;
  private readonly today: CalendarDate;
  private readonly previousMarkup: string;
  private readonly hadPickerClass: boolean;
  private readonly previousLanguage: string | null;
  private readonly previousDirection: string | null;
  private readonly previousDataAttributes: ReadonlyMap<string, string | null>;
  private readonly previousThemeStyles: ReadonlyMap<string, { readonly value: string; readonly priority: string }>;
  private readonly onChange: ((date: Date) => void) | undefined;
  private readonly onValueChange: DatePickerOptions["onValueChange"];
  private readonly formId: string | undefined;
  private readonly onRangeChange: DatePickerOptions["onRangeChange"];
  private settings: DatePickerSettings;
  private displayedMonth: CalendarDate;
  private activeDate: CalendarDate;
  private selectedDate: CalendarDate | null;
  private selectedDates: CalendarDate[] = [];
  private openMenu: PickerMenu = null;
  private isOpen = false;
  private destroyed = false;
  private rangeStart: CalendarDate | null = null;
  private rangeError = "";
  private selectedRange: DateRange | null = null;
  private pointerStart: CalendarDate | null = null;
  private pointerPreviousRange: DateRange | null = null;
  private pointerMoved = false;
  private suppressClick = false;
  private scrollLocked = false;
  private scrollTimer: ReturnType<typeof setTimeout> | undefined;
  private closeTimer: ReturnType<typeof setTimeout> | undefined;
  private static nextId = 0;
  private readonly id = `zurvan-calendar-${ZurvanDatePicker.nextId++}`;

  constructor(private readonly container: HTMLElement, options: DatePickerOptions = {}) {
    this.locale = options.locale ?? enUS;
    this.validateLocale(this.locale);
    this.today = options.today ? createDate(options.today.year, options.today.month, options.today.day) : fromDate(new Date());
    this.onChange = options.onChange;
    this.onValueChange = options.onValueChange;
    this.formId = options.form;
    this.onRangeChange = options.onRangeChange;
    this.previousMarkup = container.innerHTML;
    this.hadPickerClass = container.classList.contains("zurvan-date-picker");
    this.previousLanguage = container.getAttribute("lang");
    this.previousDirection = container.getAttribute("dir");
    this.previousDataAttributes = new Map(["direction", "density", "animation", "display", "drag-range", "theme", "color-mode"].map((name) => [name, container.getAttribute(`data-${name}`)]));
    this.previousThemeStyles = new Map(["--zurvan-direction", "--zurvan-page", "--zurvan-surface", "--zurvan-raised", "--zurvan-text", "--zurvan-muted", "--zurvan-border", "--zurvan-accent", "--zurvan-on-accent", "--zurvan-soft", "--zurvan-hover", "--zurvan-range", "--zurvan-accent-muted", "--zurvan-shadow", "color-scheme"].map((property) => [property, { value: container.style.getPropertyValue(property), priority: container.style.getPropertyPriority(property) }]));
    this.settings = {
      locale: this.locale,
      calendarSystem: options.calendarSystem ?? "gregorian",
      numberingSystem: options.numberingSystem ?? "locale",
      theme: options.theme ?? "obsidian",
      colorMode: options.colorMode ?? "dark",
      weekStartsOn: options.weekStartsOn ?? this.locale.weekStartsOn,
      highlightedWeekday: options.highlightedWeekday ?? this.locale.highlightedWeekday,
      direction: options.direction ?? this.locale.direction,
      layout: options.layout ?? "horizontal",
      outputFormat: options.outputFormat ?? "localized",
      customFormat: options.customFormat ?? "MMMM D, YYYY",
      density: options.density ?? "comfortable",
      animation: options.animation ?? "performance",
      displayMode: options.displayMode ?? "popover",
      selectionMode: options.selectionMode ?? "single",
      availability: options.availability ?? {},
      keepOpenUntilSelection: options.keepOpenUntilSelection ?? false,
      alwaysOpen: options.alwaysOpen ?? false,
      scrollNavigation: options.scrollNavigation ?? true,
      dragToSelectRange: options.dragToSelectRange ?? false,
      doubleClickToSelectRange: options.doubleClickToSelectRange ?? false,
      allowInput: options.allowInput ?? true,
      showClearButton: options.showClearButton ?? true,
      inputName: options.inputName ?? "",
      secondaryInputEnabled: options.secondaryInputEnabled ?? false,
      secondaryInputName: options.secondaryInputName ?? "",
      secondaryOutputFormat: options.secondaryOutputFormat ?? "iso",
      secondaryCustomFormat: options.secondaryCustomFormat ?? "YYYY-MM-DD",
      required: options.required ?? false,
      disabledRangePolicy: options.disabledRangePolicy ?? "all-days",
      enableShortcuts: options.enableShortcuts ?? false,
      rangeShortcuts: options.rangeShortcuts ?? [],
    };
    this.isOpen = this.settings.alwaysOpen || this.settings.displayMode === "inline";
    this.validateSettings(this.settings);
    this.selectedDate = options.value ? this.parseDate(options.value) : options.initialDate ? fromDate(options.initialDate) : null;
    if (this.selectedDate && this.isDateDisabled(this.selectedDate)) throw new RangeError("The initial date is unavailable.");
    this.selectedDates = this.selectedDate ? [this.selectedDate] : [];
    const initial = this.selectedDate ?? this.today;
    this.displayedMonth = this.monthStart(initial);
    this.activeDate = initial;
    this.render();
    container.addEventListener("click", this.handleClick);
    container.addEventListener("input", this.handleInput);
    container.addEventListener("change", this.handleChange);
    container.addEventListener("keydown", this.handleKeyDown);
    container.addEventListener("contextmenu", this.handleContextMenu);
    document.addEventListener("pointerdown", this.handleOutsidePointerDown);
    this.container.addEventListener("pointerdown", this.handlePointerDown);
    document.addEventListener("pointercancel", this.handlePointerCancel);
    this.container.addEventListener("wheel", this.handleWheel, { passive: false });
    window.addEventListener("resize", this.handleViewportChange);
    window.addEventListener("scroll", this.handleViewportChange, true);
    document.addEventListener("pointermove", this.handlePointerMove);
    document.addEventListener("pointerup", this.handlePointerUp);
  }

  updateSettings(settings: Partial<DatePickerSettings>): void {
    const previous = this.settings;
    const wasVisible = this.isOpen || this.settings.alwaysOpen || this.settings.displayMode === "inline";
    const next = { ...this.settings, ...settings };
    this.validateSettings(next);
    this.validateLocale(next.locale);
    const localeChanged = this.locale !== next.locale;
    this.locale = next.locale;
    this.settings = localeChanged
      ? { ...next, highlightedWeekday: next.highlightedWeekday === previous.locale.highlightedWeekday ? next.locale.highlightedWeekday : next.highlightedWeekday }
      : next;
    if (previous.calendarSystem !== next.calendarSystem) this.displayedMonth = this.monthStart(this.activeDate);
    if (previous.availability !== next.availability) {
      if (this.selectedDate && this.isDateDisabled(this.selectedDate)) this.clearSelection(false);
      if (this.selectedRange && this.rangeHasUnavailableDates(this.selectedRange)) {
        this.selectedRange = null;
        this.selectedDate = null;
        this.selectedDates = [];
        this.rangeStart = null;
        this.rangeError = "";
        this.setInputError("");
        this.setTriggerValue();
        this.updateFormValue();
      }
      this.selectedDates = this.selectedDates.filter((date) => !this.isDateDisabled(date));
      if (this.settings.selectionMode === "multiple") {
        this.selectedDate = this.selectedDates.at(-1) ?? null;
        if (this.selectedDates.length === 0) this.setTriggerValue();
        this.updateFormValue();
      }
    }
    if (previous.selectionMode !== next.selectionMode) {
      this.rangeStart = null;
      this.rangeError = "";
      this.selectedRange = null;
      if (next.selectionMode === "range") {
        this.selectedDate = null;
        this.selectedDates = [];
      } else {
        this.selectedDates = this.selectedDate && !this.isDateDisabled(this.selectedDate) ? [this.selectedDate] : [];
        if (this.selectedDates.length === 0) this.selectedDate = null;
      }
      this.setInputError("");
      this.setTriggerValue();
    }
    if (next.alwaysOpen || next.displayMode === "inline") this.isOpen = true;
    else if ((previous.alwaysOpen || previous.displayMode === "inline") && !next.keepOpenUntilSelection && !(next.selectionMode === "range" && this.rangeStart)) this.isOpen = false;
    const isVisible = this.isOpen || next.alwaysOpen || next.displayMode === "inline";
    if (localeChanged || next.calendarSystem !== previous.calendarSystem || wasVisible !== isVisible || next.alwaysOpen !== previous.alwaysOpen || next.keepOpenUntilSelection !== previous.keepOpenUntilSelection || next.displayMode !== previous.displayMode || next.selectionMode !== previous.selectionMode || next.inputName !== previous.inputName || next.secondaryInputEnabled !== previous.secondaryInputEnabled || next.secondaryInputName !== previous.secondaryInputName || next.secondaryOutputFormat !== previous.secondaryOutputFormat || next.secondaryCustomFormat !== previous.secondaryCustomFormat || next.showClearButton !== previous.showClearButton || next.required !== previous.required || next.allowInput !== previous.allowInput || next.enableShortcuts !== previous.enableShortcuts || next.rangeShortcuts !== previous.rangeShortcuts) {
      this.render();
      return;
    }
    this.container.dataset["direction"] = next.direction;
    this.container.dataset["density"] = next.density;
    this.container.dataset["animation"] = next.animation;
    this.container.dataset["display"] = next.displayMode;
    this.container.dataset["dragRange"] = String(next.dragToSelectRange);
    applyTheme(this.container, next.theme, next.colorMode);
    this.updateFormValue();
    this.setTriggerValue();
    const popover = this.container.querySelector<HTMLElement>(".zurvan-picker__popover");
    popover?.classList.toggle("is-inline", next.displayMode === "inline");
    this.renderMenus();
    this.renderCalendar();
    this.syncRangeSummary();
    this.updatePopoverPosition();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.container.removeEventListener("click", this.handleClick);
    this.container.removeEventListener("input", this.handleInput);
    this.container.removeEventListener("change", this.handleChange);
    this.container.removeEventListener("keydown", this.handleKeyDown);
    this.container.removeEventListener("contextmenu", this.handleContextMenu);
    this.container.removeEventListener("pointerdown", this.handlePointerDown);
    document.removeEventListener("pointercancel", this.handlePointerCancel);
    this.container.removeEventListener("wheel", this.handleWheel);
    window.removeEventListener("resize", this.handleViewportChange);
    window.removeEventListener("scroll", this.handleViewportChange, true);
    document.removeEventListener("pointerdown", this.handleOutsidePointerDown);
    document.removeEventListener("pointermove", this.handlePointerMove);
    document.removeEventListener("pointerup", this.handlePointerUp);
    if (this.scrollTimer) clearTimeout(this.scrollTimer);
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.container.innerHTML = this.previousMarkup;
    if (!this.hadPickerClass) this.container.classList.remove("zurvan-date-picker");
    if (this.previousLanguage === null) this.container.removeAttribute("lang");
    else this.container.setAttribute("lang", this.previousLanguage);
    if (this.previousDirection === null) this.container.removeAttribute("dir");
    else this.container.setAttribute("dir", this.previousDirection);
    for (const [name, value] of this.previousDataAttributes) {
      if (value === null) this.container.removeAttribute(`data-${name}`);
      else this.container.setAttribute(`data-${name}`, value);
    }
    for (const [property, previous] of this.previousThemeStyles) {
      if (previous.value) this.container.style.setProperty(property, previous.value, previous.priority);
      else this.container.style.removeProperty(property);
    }
    this.destroyed = true;
  }

  private validateLocale(locale: LocaleData): void {
    if (typeof locale.code !== "string" || locale.code.length === 0) throw new TypeError("Locale code must be a non-empty BCP 47 tag.");
    Intl.getCanonicalLocales(locale.code);
    if (locale.direction !== "ltr" && locale.direction !== "rtl") throw new TypeError("Locale direction must be ltr or rtl.");
    if (locale.months.length !== 12 || locale.weekdays.length !== 7) throw new RangeError("Locale data must contain 12 months and 7 weekdays.");
    if (!Number.isInteger(locale.weekStartsOn) || locale.weekStartsOn < 0 || locale.weekStartsOn > 6) throw new RangeError("Locale weekStartsOn must be between 0 and 6.");
    if (!Number.isInteger(locale.highlightedWeekday) || locale.highlightedWeekday < 0 || locale.highlightedWeekday > 6) throw new RangeError("Locale highlightedWeekday must be between 0 and 6.");
    if (locale.months.some((month) => typeof month !== "string" || month.length === 0)) throw new TypeError("Locale month names must be non-empty strings.");
    if (locale.weekdays.some((day) => !day || !day.short || !day.long)) throw new TypeError("Locale weekday names must include short and long labels.");
    if (Object.values(locale.actions).some((label) => typeof label !== "string" || label.length === 0)) throw new TypeError("Locale action labels must be non-empty strings.");
    if (Object.values(locale.messages).some((label) => typeof label !== "string" || label.length === 0)) throw new TypeError("Locale messages must be non-empty strings.");
  }

  private validateSettings(settings: DatePickerSettings): void {
    if (!["gregorian", "persian", "islamic", "hebrew", "japanese"].includes(settings.calendarSystem ?? "gregorian")) throw new TypeError("Unsupported calendar system.");
    if (settings.calendarSystem === "islamic" && !supportsIslamicCalendar()) throw new Error("This browser does not support the Umm al-Qura calendar through Intl.");
    if (settings.calendarSystem === "hebrew" && new Intl.DateTimeFormat("en-u-ca-hebrew").resolvedOptions().calendar !== "hebrew") throw new Error("This browser does not support the Hebrew calendar through Intl.");
    if (settings.calendarSystem === "japanese" && new Intl.DateTimeFormat("ja-JP-u-ca-japanese").resolvedOptions().calendar !== "japanese") throw new Error("This browser does not support the Japanese calendar through Intl.");
    if (!themeNames.includes(settings.theme)) throw new TypeError("Unsupported color theme.");
    if (settings.colorMode !== "dark" && settings.colorMode !== "light") throw new TypeError("Unsupported color mode.");
    if (settings.alwaysOpen && settings.keepOpenUntilSelection) throw new TypeError("alwaysOpen and keepOpenUntilSelection cannot both be enabled.");
    if (!Number.isInteger(settings.weekStartsOn) || settings.weekStartsOn < 0 || settings.weekStartsOn > 6) {
      throw new RangeError("weekStartsOn must be between 0 and 6.");
    }
    if (!Number.isInteger(settings.highlightedWeekday) || settings.highlightedWeekday < 0 || settings.highlightedWeekday > 6) {
      throw new RangeError("highlightedWeekday must be between 0 and 6.");
    }
    if (settings.direction !== "ltr" && settings.direction !== "rtl") throw new TypeError("direction must be ltr or rtl.");
    if (settings.layout !== "horizontal" && settings.layout !== "vertical") throw new TypeError("layout must be horizontal or vertical.");
    if (!isDateOutputFormat(settings.outputFormat)) throw new TypeError("Unsupported date output format.");
    if (!["single", "range", "multiple", "week"].includes(settings.selectionMode)) throw new TypeError("Unsupported selection mode.");
    if (settings.disabledRangePolicy !== "all-days" && settings.disabledRangePolicy !== "endpoints") throw new TypeError("Unsupported disabled range policy.");
    if (typeof settings.inputName !== "string") throw new TypeError("inputName must be a string.");
    if (typeof settings.secondaryInputEnabled !== "boolean") throw new TypeError("secondaryInputEnabled must be a boolean.");
    if (typeof settings.secondaryInputName !== "string") throw new TypeError("secondaryInputName must be a string.");
    if (!isDateOutputFormat(settings.secondaryOutputFormat)) throw new TypeError("Unsupported secondary output format.");
    if (typeof settings.secondaryCustomFormat !== "string" || settings.secondaryCustomFormat.length > 80) throw new RangeError("secondaryCustomFormat must not exceed 80 characters.");
    if (settings.displayMode !== "popover" && settings.displayMode !== "inline") throw new TypeError("Unsupported display mode.");
    if (settings.density !== "comfortable" && settings.density !== "compact") throw new TypeError("Unsupported density.");
    if (!["performance", "none", "full"].includes(settings.animation)) throw new TypeError("Unsupported animation mode.");
    if (typeof settings.customFormat !== "string" || settings.customFormat.length > 80) throw new RangeError("customFormat must not exceed 80 characters.");
    const availability = settings.availability;
    for (const day of [...(availability.disabledWeekdays ?? []), ...(availability.enabledWeekdays ?? [])]) {
      if (!Number.isInteger(day) || day < 0 || day > 6) throw new RangeError("Weekday rules must be between 0 and 6.");
    }
    for (const [start, end] of [...(availability.disabledDayRanges ?? []), ...(availability.enabledDayRanges ?? [])]) {
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > 31 || start > end) throw new RangeError("Day ranges must be between 1 and 31.");
    }
    for (const rule of availability.rules ?? []) {
      if (rule.effect !== "allow" && rule.effect !== "block") throw new TypeError("Availability rule effect must be allow or block.");
      if (rule.type === "weekday") {
        if (rule.weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) throw new RangeError("Weekday rules must be between 0 and 6.");
      } else if (rule.type === "day-of-month") {
        if (!Number.isInteger(rule.startDay) || !Number.isInteger(rule.endDay) || rule.startDay < 1 || rule.endDay > 31 || rule.startDay > rule.endDay) throw new RangeError("Availability day ranges must be between 1 and 31.");
      } else throw new TypeError("Unsupported availability rule.");
    }
    if (availability.minDate) createDate(availability.minDate.year, availability.minDate.month, availability.minDate.day);
    if (availability.maxDate) createDate(availability.maxDate.year, availability.maxDate.month, availability.maxDate.day);
    if (availability.minDate && availability.maxDate && compareDates(availability.minDate, availability.maxDate) > 0) throw new RangeError("minDate must not be after maxDate.");
  }

  private readonly handleClick = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLInputElement>("[data-trigger='true']");
    if (trigger && this.settings.allowInput) {
      if (!this.isOpen && !this.settings.alwaysOpen && this.settings.displayMode !== "inline") this.open(false, true);
      return;
    }
    if (target.closest("[data-action='toggle']") || trigger) {
      if (this.settings.alwaysOpen || this.settings.displayMode === "inline") {
        this.open(true);
        return;
      }
      if (this.settings.selectionMode === "range" && this.rangeStart) return;
      if (this.isOpen && this.settings.keepOpenUntilSelection && !this.selectedDate) return;
      this.isOpen ? this.close() : this.open(true);
      return;
    }
    if (target.closest("[data-action='clear']")) {
      this.clearSelection();
      return;
    }
    const dayButton = target.closest<HTMLButtonElement>("button[data-date]");
    if (dayButton?.dataset["date"] && this.container.contains(dayButton)) {
      const date = this.parseDate(dayButton.dataset["date"]);
      if (dayButton.disabled || this.isDateDisabled(date)) return;
      if (this.suppressClick) { this.suppressClick = false; return; }
      if (this.settings.selectionMode === "range") {
        if (this.settings.doubleClickToSelectRange && this.rangeStart && event instanceof MouseEvent && event.detail === 1) {
          this.activeDate = date;
          this.setInputError("Double-click a date to complete the range.");
          return;
        }
        this.selectRangePoint(date);
      } else if (this.settings.selectionMode === "multiple") this.toggleMultipleDate(date);
      else if (this.settings.selectionMode === "week") this.selectWeek(date);
      else this.select(date);
      return;
    }
    const monthButton = target.closest<HTMLButtonElement>("button[data-month]");
    if (monthButton?.dataset["month"] !== undefined) {
      this.openMenu = null;
      const currentParts = this.displayParts(this.displayedMonth);
      this.setDisplayedMonth(currentParts.year, Number(monthButton.dataset["month"]));
      this.container.querySelector<HTMLButtonElement>("[data-action='month-toggle']")?.focus();
      return;
    }
    const yearButton = target.closest<HTMLButtonElement>("button[data-year]");
    if (yearButton?.dataset["year"]) {
      this.openMenu = null;
      this.setDisplayedMonth(Number(yearButton.dataset["year"]), this.displayParts(this.displayedMonth).month);
      this.container.querySelector<HTMLButtonElement>("[data-action='year-toggle']")?.focus();
      return;
    }
    const action = target.closest<HTMLButtonElement>("button[data-action]")?.dataset["action"];
    if (action === "previous") this.changeMonth(-1);
    if (action === "next") this.changeMonth(1);
    if (action === "month-toggle") this.toggleMenu("month");
    if (action === "year-toggle") this.toggleMenu("year");
    if (action === "today") this.selectToday();
    if (action === "cancel-range") this.cancelRange();
    if (action === "shortcut-this-week") this.selectShortcut("this-week");
    if (action === "shortcut-last-30-days") this.selectShortcut("last-30-days");
  };

  private readonly handleContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private readonly handleViewportChange = (): void => this.updatePopoverPosition();

  private readonly handleInput = (event: Event): void => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.dataset["trigger"] === "true") {
      const parsed = this.parseInputValue(target.value);
      const valid = target.value.trim() === "" || parsed !== null;
      this.setInputError(valid ? "" : "Enter a valid date as YYYY-MM-DD or a localized date.");
      if (target.value.trim() === "") this.clearSelection();
      return;
    }
  };

  private readonly commitYearInput = (target: HTMLInputElement): void => {
    const year = Number(target.value);
    const maximumYear = this.settings.calendarSystem === "islamic" ? 1600 : 9999;
    if (!Number.isInteger(year) || year < 1 || year > maximumYear) {
      target.value = String(this.displayParts(this.displayedMonth).year);
      return;
    }
    this.setDisplayedMonth(year, this.displayParts(this.displayedMonth).month, false);
    this.renderCalendar();
  };

  private readonly handleChange = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (target.dataset["yearEntry"] === "true") {
      this.commitYearInput(target);
      return;
    }
    if (target.dataset["trigger"] !== "true" || !this.settings.allowInput) return;
    const value = target.value.trim();
    if (!value) {
      this.clearSelection();
      return;
    }
    const parsed = this.parseInputValue(value);
    if (parsed) this.commitInputDate(parsed);
    else this.setInputError("Enter a valid date as YYYY-MM-DD or a localized date.");
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (!this.settings.dragToSelectRange || this.settings.selectionMode !== "range" || event.button !== 0) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>("button[data-date]");
    if (!button?.dataset["date"] || button.disabled) return;
    this.pointerStart = this.parseDate(button.dataset["date"]);
    this.pointerPreviousRange = this.selectedRange;
    this.pointerMoved = false;
  };

  private readonly handlePointerCancel = (): void => {
    if (!this.pointerStart) return;
    this.pointerStart = null;
    this.pointerMoved = false;
    this.selectedRange = this.pointerPreviousRange;
    this.pointerPreviousRange = null;
    this.renderCalendar();
  };

  private readonly handlePointerUp = (): void => {
    if (!this.pointerStart) return;
    this.pointerStart = null;
    if (!this.pointerMoved || !this.selectedRange) {
      this.pointerPreviousRange = null;
      this.renderCalendar();
      this.pointerMoved = false;
      return;
    }
    if (this.settings.disabledRangePolicy === "all-days" && this.rangeContainsDisabledDate(this.selectedRange)) {
      this.rangeStart = this.selectedRange.start;
      this.rangeError = "The range cannot include unavailable dates.";
      this.setInputError(this.rangeError);
      this.selectedRange = { start: this.rangeStart, end: this.rangeStart };
      this.pointerPreviousRange = null;
      this.renderCalendar();
      this.pointerMoved = false;
      return;
    }
    this.pointerMoved = false;
    this.pointerPreviousRange = null;
    this.suppressClick = true;
    this.selectedDate = this.selectedRange.end;
    this.activeDate = this.selectedRange.end;
    this.rangeStart = null;
    this.setTriggerValue();
    this.updateRangeSummary();
    this.onRangeChange?.({ start: toDate(this.selectedRange.start), end: toDate(this.selectedRange.end) });
    this.onValueChange?.(`${toDateOnlyString(this.selectedRange.start)}/${toDateOnlyString(this.selectedRange.end)}`);
    setTimeout(() => { this.suppressClick = false; }, 0);
    if (!this.settings.alwaysOpen && this.settings.displayMode !== "inline") this.closeAfterAnimation();
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.pointerStart) return;
    const target = document.elementFromPoint(event.clientX, event.clientY);
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>("button[data-date]");
    if (!button?.dataset["date"] || button.disabled) return;
    const end = this.parseDate(button.dataset["date"]);
    if (this.settings.disabledRangePolicy === "all-days") {
      const candidate = compareDates(this.pointerStart, end) <= 0
        ? { start: this.pointerStart, end }
        : { start: end, end: this.pointerStart };
      if (this.rangeHasUnavailableDates(candidate)) return;
    }
    if (compareDates(this.pointerStart, end) !== 0) this.pointerMoved = true;
    if (!this.pointerMoved) return;
    this.selectedRange = compareDates(this.pointerStart, end) <= 0
      ? { start: this.pointerStart, end }
      : { start: end, end: this.pointerStart };
    this.updateRangeHighlight();
  };

  private readonly handleWheel = (event: WheelEvent): void => {
    const target = event.target;
    if (!(target instanceof Element) || !target.closest(".zurvan-picker__popover")) return;
    if (!this.isOpen) return;
    if (target.closest(".zurvan-picker__menu")) return;
    event.preventDefault();
    if (!this.settings.scrollNavigation || Math.abs(event.deltaY) < 12 || this.scrollLocked) return;
    this.scrollLocked = true;
    this.changeMonth(event.deltaY > 0 ? 1 : -1);
    this.scrollTimer = setTimeout(() => { this.scrollLocked = false; }, 280);
  };

  private readonly handleOutsidePointerDown = (event: PointerEvent): void => {
    const target = event.target;
    if (target instanceof Node && !this.container.contains(target)) {
      if (this.settings.alwaysOpen || this.settings.displayMode === "inline") {
        if (this.openMenu) this.closeMenu();
        return;
      }
      const rangePending = this.settings.selectionMode === "range" && (this.rangeStart !== null || !this.selectedRange);
      const selectionPending = this.settings.keepOpenUntilSelection && !this.selectedDate;
      if (this.isOpen && !rangePending && !selectionPending) this.close();
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.dataset["trigger"] === "true") {
      if (event.key === "Escape") {
        event.preventDefault();
        if (this.rangeStart) this.cancelRange();
        else this.close(true);
      } else if (event.key === "Enter" && target.value.trim()) {
        const parsed = this.parseInputValue(target.value);
        if (parsed) this.commitInputDate(parsed);
        else target.reportValidity();
        event.preventDefault();
      } else if (event.key === "Escape" && this.rangeStart) {
        event.preventDefault();
        this.cancelRange();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.open(true);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        this.open(true);
      }
      return;
    }
    if (target instanceof HTMLInputElement && target.dataset["yearEntry"] === "true" && event.key === "Enter") {
      event.preventDefault();
      this.commitYearInput(target);
      this.closeMenu();
      return;
    }
    if (event.key === "Escape" && this.openMenu) {
      event.preventDefault();
      this.closeMenu(true);
      return;
    }
    if (event.key === "Escape" && this.rangeStart) {
      event.preventDefault();
      this.cancelRange();
      return;
    }
    if (target instanceof HTMLButtonElement && target.getAttribute("role") === "option") {
      const options = Array.from(this.container.querySelectorAll<HTMLButtonElement>("[role='option']"));
      const index = options.indexOf(target);
      const nextIndex = event.key === "ArrowDown" ? index + 1
        : event.key === "ArrowUp" ? index - 1
          : event.key === "Home" ? 0
            : event.key === "End" ? options.length - 1
              : index;
      if (nextIndex !== index) {
        event.preventDefault();
        options[Math.max(0, Math.min(nextIndex, options.length - 1))]?.focus();
      }
      return;
    }
    if (!(target instanceof HTMLButtonElement) || !target.dataset["date"]) {
      if (event.key === "Escape" && this.isOpen) this.close(true);
      return;
    }
    const focused = this.parseDate(target.dataset["date"]);
    const horizontal = this.settings.layout === "horizontal";
    const left = horizontal ? (this.settings.direction === "rtl" ? 1 : -1) : (this.settings.direction === "rtl" ? 7 : -7);
    const right = -left;
    const movement: Readonly<Record<string, number>> = {
      ArrowLeft: left,
      ArrowRight: right,
      ArrowUp: horizontal ? -7 : -1,
      ArrowDown: horizontal ? 7 : 1,
    };
    if (event.key in movement) {
      event.preventDefault();
      this.moveFocus(addDays(focused, movement[event.key] ?? 0));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const offset = (toDate(focused).getDay() - this.settings.weekStartsOn + 7) % 7;
      this.moveFocus(addDays(focused, event.key === "Home" ? -offset : 6 - offset));
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      this.moveFocus(addMonths(focused, event.key === "PageUp" ? -1 : 1));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (this.settings.selectionMode === "range") this.selectRangePoint(focused);
      else if (this.settings.selectionMode === "multiple") this.toggleMultipleDate(focused);
      else if (this.settings.selectionMode === "week") this.selectWeek(focused);
      else this.select(focused);
    } else if (event.key === "Escape") {
      event.preventDefault();
      this.close(true);
    }
  };

  private open(focusDay = false, focusTrigger = false): void {
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.closeTimer = undefined;
    if (this.isOpen) {
      if (focusDay) this.focusActiveDate();
      return;
    }
    this.isOpen = true;
    if (this.settings.alwaysOpen || this.settings.displayMode === "inline") this.updateExpandedState(true);
    else this.render();
    if (focusDay) this.focusActiveDate();
    else if (focusTrigger) this.container.querySelector<HTMLInputElement>("[data-trigger='true']")?.focus();
  }

  private close(returnFocus = false): void {
    if (!this.isOpen) return;
    if (this.settings.alwaysOpen || this.settings.displayMode === "inline") return;
    if (this.settings.selectionMode === "range" && (!this.selectedRange || this.rangeStart)) return;
    this.isOpen = false;
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.closeTimer = undefined;
    this.openMenu = null;
    this.render();
    if (returnFocus) this.container.querySelector<HTMLInputElement>("[data-trigger='true']")?.focus();
  }

  private closeMenu(returnFocus = false): void {
    if (!this.openMenu) return;
    const menu = this.openMenu;
    this.openMenu = null;
    this.renderMenus();
    if (returnFocus) this.container.querySelector<HTMLButtonElement>(`[data-action='${menu}-toggle']`)?.focus();
  }

  private commitInputDate(date: CalendarDate): void {
    if (this.isDateDisabled(date)) {
      this.setInputError("This date is unavailable.");
      return;
    }
    const isRange = this.settings.selectionMode === "range";
    this.selectedDate = isRange ? null : date;
    this.selectedRange = isRange ? { start: date, end: date } : null;
    this.rangeStart = isRange ? date : null;
    this.rangeError = "";
    this.selectedDates = isRange ? [] : [date];
    this.activeDate = date;
    this.displayedMonth = this.monthStart(date);
    this.setInputError("");
    if (!isRange) {
      this.onChange?.(toDate(date));
      this.onValueChange?.(toDateOnlyString(date));
    }
    this.refreshDisplayedMonth();
    this.setTriggerValue();
    if (isRange) {
      this.open();
      this.setInputError(this.settings.doubleClickToSelectRange ? "Double-click a date to complete the range." : "Choose an end date to complete the range.");
    }
  }

  private clearSelection(render = true): void {
    this.selectedDate = null;
    this.selectedRange = null;
    this.rangeStart = null;
    this.rangeError = "";
    this.selectedDates = [];
    const input = this.container.querySelector<HTMLInputElement>("[data-trigger='true']");
    if (input) {
      input.value = "";
      this.setInputError("");
    }
    this.onValueChange?.(null);
    if (render) this.renderCalendar();
    this.updateFormValue();
  }

  private setInputError(message: string): void {
    const localizedMessage = message ? translate(this.locale, message) : "";
    const input = this.container.querySelector<HTMLInputElement>("[data-trigger='true']");
    input?.setCustomValidity(localizedMessage);
    input?.setAttribute("aria-invalid", String(Boolean(localizedMessage)));
    const error = this.container.querySelector<HTMLElement>("[data-input-error='true']");
    if (error) error.textContent = localizedMessage;
  }

  private updateFormValue(): void {
    const value = this.rangeStart ? "" : this.settings.selectionMode === "multiple"
      ? this.selectedDates.map(toDateOnlyString).join(",") : this.selectedRange
      ? `${toDateOnlyString(this.selectedRange.start)}/${toDateOnlyString(this.selectedRange.end)}`
      : this.selectedDate ? toDateOnlyString(this.selectedDate) : "";
    const hidden = this.container.querySelector<HTMLInputElement>("[data-form-value='true']");
    if (hidden) hidden.value = value;
    const secondary = this.container.querySelector<HTMLInputElement>("[data-secondary-form-value='true']");
    if (secondary) secondary.value = this.formatFormSelection();
  }

  private updatePopoverPosition(): void {
    const popover = this.container.querySelector<HTMLElement>(".zurvan-picker__popover:not(.is-inline)");
    const trigger = this.container.querySelector<HTMLInputElement>("[data-trigger='true']");
    if (!popover || !trigger || this.settings.displayMode !== "popover") return;
    const rect = trigger.getBoundingClientRect();
    const gap = 8;
    const height = Math.min(popover.scrollHeight, window.innerHeight - 24);
    const below = window.innerHeight - rect.bottom - gap;
    const above = rect.top - gap;
    const placeAbove = below < height && above > below;
    const top = placeAbove ? Math.max(12, rect.top - height - gap) : Math.min(window.innerHeight - height - 12, rect.bottom + gap);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - popover.offsetWidth - 12));
    popover.style.position = "fixed";
    popover.style.top = `${top}px`;
    popover.style.left = `${left}px`;
    popover.style.right = "auto";
    popover.style.maxHeight = `${Math.max(120, window.innerHeight - 24)}px`;
    popover.style.overflowY = "auto";
    popover.classList.toggle("is-above", placeAbove);
  }

  private toggleMenu(menu: Exclude<PickerMenu, null>): void {
    this.openMenu = this.openMenu === menu ? null : menu;
    this.renderMenus();
    if (this.openMenu) {
      this.container.querySelector<HTMLButtonElement>("[role='option'][aria-selected='true']")?.focus();
    } else {
      this.container.querySelector<HTMLButtonElement>(`[data-action='${menu}-toggle']`)?.focus();
    }
  }

  private select(date: CalendarDate): void {
    if (this.isDateDisabled(date)) return;
    this.selectedRange = null;
    this.rangeStart = null;
    this.selectedDate = date;
    this.selectedDates = [date];
    this.activeDate = date;
    this.displayedMonth = this.monthStart(date);
    this.onChange?.(toDate(date));
    this.onValueChange?.(toDateOnlyString(date));
    this.refreshDisplayedMonth();
    this.setTriggerValue();
    if (this.settings.animation === "full") this.animateSelection(date);
    if (!this.settings.alwaysOpen && this.settings.displayMode !== "inline") this.closeAfterAnimation();
  }

  private selectRangePoint(date: CalendarDate, closeDelay = 340): void {
    if (this.isDateDisabled(date)) return;
    if (!this.rangeStart) {
      this.rangeStart = date;
      this.rangeError = "";
      this.selectedRange = { start: date, end: date };
      this.selectedDate = null;
      this.selectedDates = [];
      this.activeDate = date;
      this.renderCalendar();
      this.setTriggerValue();
      this.setInputError("Choose an end date to complete the range.");
      if (this.settings.animation === "full") this.animateSelection(date);
      this.focusActiveDate();
      return;
    }
    const range = compareDates(this.rangeStart, date) <= 0
      ? { start: this.rangeStart, end: date }
      : { start: date, end: this.rangeStart };
    if (this.rangeHasUnavailableDates(range)) {
      this.selectedRange = { start: this.rangeStart, end: this.rangeStart };
      this.rangeError = "The range cannot include unavailable dates.";
      this.setInputError(this.rangeError);
      this.activeDate = date;
      this.renderCalendar();
      return;
    }
    this.selectedRange = range;
    this.rangeStart = null;
    this.rangeError = "";
    this.selectedDate = date;
    this.selectedDates = [];
    this.activeDate = date;
    this.displayedMonth = this.monthStart(date);
    this.refreshDisplayedMonth();
    this.setTriggerValue();
    this.onRangeChange?.({ start: toDate(range.start), end: toDate(range.end) });
    this.onValueChange?.(`${toDateOnlyString(range.start)}/${toDateOnlyString(range.end)}`);
    if (this.settings.animation === "full") this.animateSelection(date);
    if (!this.settings.alwaysOpen && this.settings.displayMode !== "inline") this.closeAfterAnimation(closeDelay);
  }

  private selectToday(): void {
    if (this.isDateDisabled(this.today)) return;
    const source = this.container.querySelector<HTMLButtonElement>(`button[data-date="${this.dateValue(this.activeDate)}"]`);
    const sourceRect = source?.getBoundingClientRect();
    if (this.settings.selectionMode === "range") {
      this.selectRangePoint(this.today, 620);
      const todayButton = this.container.querySelector<HTMLButtonElement>(".zurvan-day.is-today");
      if (this.settings.animation === "full" && todayButton && sourceRect) this.animateTravel(sourceRect, todayButton);
      todayButton?.focus();
      return;
    }
    if (this.settings.selectionMode === "week") {
      this.selectWeek(this.today, 620);
      const todayButton = this.container.querySelector<HTMLButtonElement>(".zurvan-day.is-today");
      if (this.settings.animation === "full" && todayButton && sourceRect) this.animateTravel(sourceRect, todayButton);
      todayButton?.focus();
      return;
    }
    if (this.settings.selectionMode === "multiple") {
      this.setMultipleDate(this.today, false);
      const todayButton = this.container.querySelector<HTMLButtonElement>(".zurvan-day.is-today");
      if (this.settings.animation === "full" && todayButton && sourceRect) this.animateTravel(sourceRect, todayButton);
      todayButton?.focus();
      return;
    }
    const previous = this.activeDate;
    this.activeDate = this.today;
    this.displayedMonth = this.monthStart(this.today);
    this.selectedDate = this.today;
    this.selectedDates = [this.today];
    this.selectedRange = null;
    this.onChange?.(toDate(this.today));
    this.onValueChange?.(toDateOnlyString(this.today));
    this.refreshDisplayedMonth(compareDates(this.today, previous) < 0 ? -1 : 1);
    const todayButton = this.container.querySelector<HTMLButtonElement>(".zurvan-day.is-today");
    if (this.settings.animation === "full" && todayButton && sourceRect) this.animateTravel(sourceRect, todayButton);
    todayButton?.focus();
    if (!this.settings.alwaysOpen && this.settings.displayMode !== "inline") this.closeAfterAnimation(620);
  }

  private toggleMultipleDate(date: CalendarDate): void {
    this.setMultipleDate(date, true);
  }

  private setMultipleDate(date: CalendarDate, toggle: boolean): void {
    if (this.isDateDisabled(date)) return;
    const index = this.selectedDates.findIndex((entry) => compareDates(entry, date) === 0);
    if (index >= 0 && toggle) this.selectedDates.splice(index, 1);
    else if (index < 0) this.selectedDates.push(date);
    this.selectedDates.sort(compareDates);
    this.selectedDate = this.selectedDates.at(-1) ?? null;
    this.activeDate = date;
    this.displayedMonth = this.monthStart(date);
    this.refreshDisplayedMonth();
    this.setTriggerValue();
    this.onValueChange?.(this.selectedDates.map(toDateOnlyString).join(","));
    if (this.settings.animation === "full") this.animateSelection(date);
  }

  private selectWeek(date: CalendarDate, closeDelay = 340): void {
    const offset = (weekday(date) - this.settings.weekStartsOn + 7) % 7;
    const start = addDays(date, -offset);
    const end = addDays(start, 6);
    if (this.rangeHasUnavailableDates({ start, end })) return;
    this.selectedRange = { start, end };
    this.selectedDate = end;
    this.selectedDates = Array.from({ length: 7 }, (_, index) => addDays(start, index));
    this.activeDate = date;
    this.displayedMonth = this.monthStart(date);
    this.refreshDisplayedMonth();
    this.setTriggerValue();
    this.onValueChange?.(`${toDateOnlyString(start)}/${toDateOnlyString(end)}`);
    this.onRangeChange?.({ start: toDate(start), end: toDate(end) });
    if (!this.settings.alwaysOpen && this.settings.displayMode !== "inline") this.closeAfterAnimation(closeDelay);
  }

  private rangeContainsDisabledDate(range: DateRange): boolean {
    return rangeContainsUnavailableDate(range, this.settings.availability);
  }

  private rangeHasUnavailableDates(range: DateRange): boolean {
    return this.settings.disabledRangePolicy === "endpoints"
      ? this.isDateDisabled(range.start) || this.isDateDisabled(range.end)
      : this.rangeContainsDisabledDate(range);
  }

  private cancelRange(): void {
    this.rangeStart = null;
    this.selectedRange = null;
    this.rangeError = "";
    this.setTriggerValue();
    this.renderCalendar();
  }

  private selectShortcut(shortcut: "this-week" | "last-30-days"): void {
    if (!this.settings.enableShortcuts || this.settings.selectionMode !== "range") return;
    const end = shortcut === "this-week" ? addDays(this.today, 6 - ((weekday(this.today) - this.settings.weekStartsOn + 7) % 7)) : this.today;
    const start = shortcut === "this-week" ? addDays(end, -6) : addDays(this.today, -29);
    const range = { start, end };
    if (this.rangeHasUnavailableDates(range)) return;
    this.selectedRange = range;
    this.selectedDate = end;
    this.selectedDates = [];
    this.activeDate = end;
    this.displayedMonth = this.monthStart(end);
    this.refreshDisplayedMonth();
    this.setTriggerValue();
    this.onRangeChange?.({ start: toDate(start), end: toDate(end) });
    this.onValueChange?.(`${toDateOnlyString(start)}/${toDateOnlyString(end)}`);
    if (!this.settings.alwaysOpen && !this.settings.keepOpenUntilSelection && this.settings.displayMode !== "inline") this.closeAfterAnimation();
  }

  private isDateDisabled(date: CalendarDate): boolean {
    return dateIsDisabled(date, this.settings.availability);
  }

  private changeMonth(amount: number): void {
    const current = this.displayParts(this.displayedMonth);
    const next = this.settings.calendarSystem === "persian"
      ? addPersianMonths(current.year, current.month, amount)
      : this.settings.calendarSystem === "islamic" ? addIslamicMonths(current.year, current.month, amount)
      : this.settings.calendarSystem === "hebrew" ? addHebrewMonths(current.year, current.month, amount)
      : (() => { const absolute = current.year * 12 + current.month + amount; return { year: Math.floor(absolute / 12), month: ((absolute % 12) + 12) % 12 }; })();
    this.setDisplayedMonth(next.year, next.month, true, Math.sign(amount));
  }

  private setDisplayedMonth(year: number, month: number, render = true, animationDirection = 0): void {
    this.displayedMonth = this.settings.calendarSystem === "persian" ? fromPersianDate(year, month, 1)
      : this.settings.calendarSystem === "islamic" ? fromIslamicDate(year, month, 1)
      : this.settings.calendarSystem === "hebrew" ? fromHebrewDate(year, month, 1) : createDate(year, month, 1);
    const activeParts = this.displayParts(this.activeDate);
    if (activeParts.year !== year || activeParts.month !== month) {
      const maxDay = this.settings.calendarSystem === "persian" ? daysInPersianMonth(year, month)
        : this.settings.calendarSystem === "islamic" ? daysInIslamicMonth(year, month)
        : this.settings.calendarSystem === "hebrew" ? daysInHebrewMonth(year, month) : daysInMonth(year, month);
      this.activeDate = this.settings.calendarSystem === "persian"
        ? fromPersianDate(year, month, Math.min(activeParts.day, maxDay))
        : this.settings.calendarSystem === "islamic" ? fromIslamicDate(year, month, Math.min(activeParts.day, maxDay))
        : this.settings.calendarSystem === "hebrew" ? fromHebrewDate(year, month, Math.min(activeParts.day, maxDay))
        : createDate(year, month, Math.min(activeParts.day, maxDay));
    }
    if (render) this.refreshDisplayedMonth(animationDirection);
  }

  private moveFocus(date: CalendarDate): void {
    let next = date;
    const direction = compareDates(date, this.activeDate) < 0 ? -1 : 1;
    for (let distance = 0; distance < 366; distance += 1) {
      if (!this.isDateDisabled(next)) break;
      next = addDays(next, direction);
    }
    if (this.isDateDisabled(next)) return;
    this.activeDate = next;
    const nextParts = this.displayParts(next);
    const displayedParts = this.displayParts(this.displayedMonth);
    if (nextParts.year !== displayedParts.year || nextParts.month !== displayedParts.month) {
      this.displayedMonth = this.monthStart(next);
    }
    this.refreshDisplayedMonth();
    this.focusActiveDate();
  }

  private focusActiveDate(): void {
    this.container.querySelector<HTMLButtonElement>(`button[data-date="${this.dateValue(this.activeDate)}"]`)?.focus();
  }

  private render(): void {
    const actions = this.locale.actions;
    this.container.classList.add("zurvan-date-picker");
    this.container.lang = this.locale.code;
    this.container.dir = this.settings.direction;
    this.container.style.setProperty("--zurvan-direction", this.settings.direction === "rtl" ? "rtl" : "ltr");
    this.container.dataset["direction"] = this.settings.direction;
    this.container.dataset["density"] = this.settings.density;
    this.container.dataset["animation"] = this.settings.animation;
    this.container.dataset["display"] = this.settings.displayMode;
    this.container.dataset["dragRange"] = String(this.settings.dragToSelectRange);
    applyTheme(this.container, this.settings.theme, this.settings.colorMode);
    this.container.innerHTML = `
      <div class="zurvan-picker__field-wrap">
        <input class="zurvan-picker__trigger" type="text" data-trigger="true" aria-haspopup="dialog" aria-controls="${this.id}" aria-describedby="${this.id}-input-error" aria-expanded="${this.isOpen}" aria-label="${escapeHtml(translate(this.locale, "Choose date"))}" aria-required="${this.settings.required}" autocomplete="off" ${this.settings.required ? "required" : ""} ${this.settings.allowInput ? "" : "readonly"} placeholder="${escapeHtml(translate(this.locale, "Select a date"))}"${this.formId ? ` form="${escapeHtml(this.formId)}"` : ""}>
        <span class="zurvan-visually-hidden" id="${this.id}-input-error" data-input-error="true" role="status" aria-live="polite"></span>
        <button type="button" class="zurvan-picker__trigger-icon" data-action="toggle" aria-label="${escapeHtml(translate(this.locale, "Open calendar"))}" aria-expanded="${this.isOpen}"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4.5" width="14" height="13" rx="2"></rect><path d="M6.5 2.5v4M13.5 2.5v4M3 8h14"></path></svg></button>
        ${this.settings.showClearButton ? `<button type="button" class="zurvan-picker__clear" data-action="clear" aria-label="${escapeHtml(translate(this.locale, "Clear date"))}">×</button>` : ""}
        ${this.settings.inputName ? `<input type="hidden" data-form-value="true" name="${escapeHtml(this.settings.inputName)}" value="${this.selectedDate ? toDateOnlyString(this.selectedDate) : ""}"${this.formId ? ` form="${escapeHtml(this.formId)}"` : ""}>` : ""}
        ${this.settings.secondaryInputEnabled && this.settings.secondaryInputName ? `<input type="hidden" data-secondary-form-value="true" name="${escapeHtml(this.settings.secondaryInputName)}" value="${escapeHtml(this.formatFormSelection())}"${this.formId ? ` form="${escapeHtml(this.formId)}"` : ""}>` : ""}
      </div>
      ${(this.isOpen || this.settings.alwaysOpen || this.settings.displayMode === "inline") ? `<section class="zurvan-picker__popover${this.settings.displayMode === "inline" ? " is-inline" : ""}" role="dialog" aria-label="${escapeHtml(actions.calendar)}">
        <header class="zurvan-picker__header">
          <button type="button" data-action="previous" class="zurvan-icon-button" aria-label="${escapeHtml(actions.previousMonth)}">‹</button>
          <div class="zurvan-picker__month-year">
            <div class="zurvan-picker__menu-wrap">
              <button type="button" class="zurvan-picker__menu-trigger" data-action="month-toggle" aria-label="${escapeHtml(translate(this.locale, "Month"))}" aria-expanded="${this.openMenu === "month"}"><span data-month-label>${escapeHtml(this.monthNames()[this.displayParts(this.displayedMonth).month] ?? "")}</span><span aria-hidden="true">⌄</span></button>
              <div class="zurvan-picker__month-menu-slot"></div>
            </div>
            <div class="zurvan-picker__menu-wrap zurvan-picker__year-wrap">
              <input class="zurvan-picker__year-entry" data-year-entry="true" type="number" min="1" max="${this.settings.calendarSystem === "islamic" ? 1600 : 9999}" step="1" inputmode="numeric" aria-label="${escapeHtml(translate(this.locale, "Year"))}" value="${this.displayParts(this.displayedMonth).year}">
              <button type="button" class="zurvan-picker__menu-trigger zurvan-picker__year-toggle" data-action="year-toggle" aria-label="${escapeHtml(translate(this.locale, "Choose year"))}" aria-expanded="${this.openMenu === "year"}">⌄</button>
              <div class="zurvan-picker__year-menu-slot"></div>
            </div>
          </div>
          <button type="button" data-action="next" class="zurvan-icon-button" aria-label="${escapeHtml(actions.nextMonth)}">›</button>
        </header>
        <div class="zurvan-picker__today-row"><button type="button" data-action="today" ${this.isDateDisabled(this.today) ? "disabled" : ""}>${escapeHtml(actions.today)}</button></div>
        ${this.settings.enableShortcuts && this.settings.selectionMode === "range" ? `<div class="zurvan-picker__shortcuts">${this.settings.rangeShortcuts.includes("this-week") ? `<button type="button" data-action="shortcut-this-week">${escapeHtml(translate(this.locale, "This week"))}</button>` : ""}${this.settings.rangeShortcuts.includes("last-30-days") ? `<button type="button" data-action="shortcut-last-30-days">${escapeHtml(translate(this.locale, "Last 30 days"))}</button>` : ""}</div>` : ""}
        <div class="zurvan-picker__calendar-slot"></div>
        ${this.settings.selectionMode === "range" || this.settings.selectionMode === "week" ? `<div class="zurvan-picker__range-summary"><output data-range-start></output><span>${escapeHtml(translate(this.locale, "to"))}</span><output data-range-end></output>${this.settings.selectionMode === "range" && this.rangeStart ? `<button type="button" data-action="cancel-range">${escapeHtml(this.locale.actions.cancel)}</button>` : ""}<span data-range-error role="status" aria-live="polite"></span></div>` : ""}
      </section>` : ""}`;
    this.setTriggerValue();
    this.renderMenus();
    this.renderCalendar();
    this.updatePopoverPosition();
  }

  private setTriggerValue(): void {
    const trigger = this.container.querySelector<HTMLInputElement>("[data-trigger='true']");
    if (trigger) {
      trigger.value = this.selectedDate || this.selectedRange ? this.formatSelection() : "";
      this.setInputError("");
    }
    this.updateFormValue();
  }

  private formatDateValue(date: CalendarDate): string {
    return this.settings.outputFormat === "custom"
      ? formatCustomDate(date, this.locale.code, this.settings.customFormat, this.settings.numberingSystem, this.settings.calendarSystem)
      : formatDate(date, this.locale.code, this.settings.outputFormat, this.settings.numberingSystem, this.settings.calendarSystem);
  }

  private formatFormSelection(): string {
    const formatOne = (date: CalendarDate): string => this.settings.secondaryOutputFormat === "custom"
      ? formatCustomDate(date, this.locale.code, this.settings.secondaryCustomFormat, this.settings.numberingSystem, this.settings.calendarSystem)
      : formatDate(date, this.locale.code, this.settings.secondaryOutputFormat, this.settings.numberingSystem, this.settings.calendarSystem);
    if (this.rangeStart) return "";
    if (this.settings.selectionMode === "multiple") return this.selectedDates.map(formatOne).join("; ");
    if (this.selectedRange) return `${formatOne(this.selectedRange.start)} – ${formatOne(this.selectedRange.end)}`;
    return this.selectedDate ? formatOne(this.selectedDate) : "";
  }

  private formatSelection(): string {
    if (this.settings.selectionMode === "range" && this.selectedRange) {
      return this.rangeStart
        ? `${this.formatDateValue(this.rangeStart)} – …`
        : `${this.formatDateValue(this.selectedRange.start)} – ${this.formatDateValue(this.selectedRange.end)}`;
    }
    if (this.settings.selectionMode === "multiple") return this.selectedDates.map((date) => this.formatDateValue(date)).join(", ");
    if (this.settings.selectionMode === "week" && this.selectedRange) return `${this.formatDateValue(this.selectedRange.start)} – ${this.formatDateValue(this.selectedRange.end)}`;
    return this.selectedDate ? this.formatDateValue(this.selectedDate) : "";
  }

  private updateRangeSummary(): void {
    const start = this.container.querySelector<HTMLOutputElement>("[data-range-start]");
    const end = this.container.querySelector<HTMLOutputElement>("[data-range-end]");
    if (start) start.textContent = this.rangeStart ? this.formatDateValue(this.rangeStart) : this.selectedRange ? this.formatDateValue(this.selectedRange.start) : translate(this.locale, "Start date");
    if (end) end.textContent = this.rangeStart ? translate(this.locale, "Choose end") : this.selectedRange ? this.formatDateValue(this.selectedRange.end) : translate(this.locale, "End date");
    const error = this.container.querySelector<HTMLElement>("[data-range-error]");
    if (error) error.textContent = this.rangeError;
  }

  private syncRangeSummary(): void {
    const popover = this.container.querySelector<HTMLElement>(".zurvan-picker__popover");
    if (!popover) return;
    const existing = popover.querySelector<HTMLElement>(".zurvan-picker__range-summary");
    if (this.settings.selectionMode === "single" || this.settings.selectionMode === "multiple") {
      existing?.remove();
      return;
    }
    if (!existing) {
      const summary = document.createElement("div");
      summary.className = "zurvan-picker__range-summary";
      const start = document.createElement("output");
      start.dataset["rangeStart"] = "true";
      const separator = document.createElement("span");
      separator.textContent = translate(this.locale, "to");
      const end = document.createElement("output");
      end.dataset["rangeEnd"] = "true";
      summary.append(start, separator, end);
      popover.append(summary);
    }
    this.updateRangeSummary();
  }

  private updateExpandedState(expanded: boolean): void {
    this.container.querySelector<HTMLInputElement>("[data-trigger='true']")?.setAttribute("aria-expanded", String(expanded));
    this.container.querySelector<HTMLButtonElement>("[data-action='toggle']")?.setAttribute("aria-expanded", String(expanded));
  }

  private animateSelection(date: CalendarDate): void {
    if (!this.usesFullAnimation()) return;
    const button = this.container.querySelector<HTMLButtonElement>(`button[data-date="${this.dateValue(date)}"]`);
    if (!button) return;
    button.classList.remove("is-selection-animating");
    void button.offsetWidth;
    button.classList.add("is-selection-animating");
    setTimeout(() => button.classList.remove("is-selection-animating"), 300);
  }

  private animateTravel(sourceRect: DOMRect, destination: HTMLButtonElement): void {
    if (!this.usesFullAnimation()) return;
    const destinationRect = destination.getBoundingClientRect();
    destination.animate([
      { transform: `translate(${-destinationRect.left + sourceRect.left}px, ${-destinationRect.top + sourceRect.top}px) scale(.72)`, opacity: .35, borderRadius: "50%" },
      { transform: "translate(0, 0) scale(1)", opacity: 1, borderRadius: "7px" },
    ], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
    destination.classList.add("is-selection-animating");
    setTimeout(() => destination.classList.remove("is-selection-animating"), 420);
  }

  private closeAfterAnimation(delay = 340): void {
    if (this.usesFullAnimation()) {
      if (this.closeTimer) clearTimeout(this.closeTimer);
      this.closeTimer = setTimeout(() => { this.closeTimer = undefined; this.close(true); }, delay);
    }
    else this.close(true);
  }

  private usesFullAnimation(): boolean {
    return this.settings.animation === "full" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  private updateRangeHighlight(): void {
    if (!this.selectedRange) return;
    const [start, end] = compareDates(this.selectedRange.start, this.selectedRange.end) <= 0
      ? [this.selectedRange.start, this.selectedRange.end]
      : [this.selectedRange.end, this.selectedRange.start];
    for (const button of this.container.querySelectorAll<HTMLButtonElement>("button[data-date]")) {
      const dateValue = button.dataset["date"];
      if (!dateValue) continue;
      const date = this.parseDate(dateValue);
      const isStart = compareDates(date, start) === 0;
      const isEnd = compareDates(date, end) === 0;
      const isInRange = compareDates(date, start) >= 0 && compareDates(date, end) <= 0;
      button.classList.toggle("is-selected", isInRange);
      button.classList.toggle("is-range", isInRange);
      button.classList.toggle("is-range-start", isStart);
      button.classList.toggle("is-range-end", isEnd);
      button.setAttribute("aria-pressed", String(isInRange));
    }
  }

  private refreshDisplayedMonth(animationDirection = 0): void {
    const displayed = this.displayParts(this.displayedMonth);
    const monthLabel = this.container.querySelector<HTMLElement>("[data-month-label]");
    if (monthLabel) monthLabel.textContent = this.monthNames()[displayed.month] ?? "";
    const yearInput = this.container.querySelector<HTMLInputElement>("[data-year-entry='true']");
    if (yearInput) yearInput.value = String(displayed.year);
    this.renderMenus();
    this.renderCalendar(animationDirection);
  }

  private renderMenus(): void {
    const displayed = this.displayParts(this.displayedMonth);
    const monthButton = this.container.querySelector<HTMLButtonElement>("[data-action='month-toggle']");
    const yearButton = this.container.querySelector<HTMLButtonElement>("[data-action='year-toggle']");
    monthButton?.setAttribute("aria-expanded", String(this.openMenu === "month"));
    yearButton?.setAttribute("aria-expanded", String(this.openMenu === "year"));

    const monthSlot = this.container.querySelector<HTMLElement>(".zurvan-picker__month-menu-slot");
    monthSlot?.replaceChildren();
    if (monthSlot && this.openMenu === "month") {
      const menu = document.createElement("div");
      menu.className = "zurvan-picker__menu";
      menu.setAttribute("role", "listbox");
      menu.setAttribute("aria-label", translate(this.locale, "Month"));
      this.monthNames().forEach((month, index) => {
        const option = document.createElement("button");
        option.type = "button";
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", String(index === displayed.month));
        option.dataset["month"] = String(index);
        option.textContent = month;
        menu.append(option);
      });
      monthSlot.append(menu);
    }

    const yearSlot = this.container.querySelector<HTMLElement>(".zurvan-picker__year-menu-slot");
    yearSlot?.replaceChildren();
    if (yearSlot && this.openMenu === "year") {
      const menu = document.createElement("div");
      menu.className = "zurvan-picker__menu zurvan-picker__year-menu";
      menu.setAttribute("role", "listbox");
      menu.setAttribute("aria-label", translate(this.locale, "Year"));
      const options = document.createElement("div");
      options.className = "zurvan-picker__year-options";
      const maximumYear = this.settings.calendarSystem === "islamic" ? 1600 : 9999;
      const firstYear = Math.max(1, displayed.year - 100);
      const lastYear = Math.min(maximumYear, displayed.year + 100);
      const numberFormatter = new Intl.NumberFormat(this.locale.code, { useGrouping: false, numberingSystem: this.settings.numberingSystem === "latn" ? "latn" : undefined });
      for (let year = firstYear; year <= lastYear; year += 1) {
        const option = document.createElement("button");
        option.type = "button";
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", String(year === displayed.year));
        option.dataset["year"] = String(year);
        option.textContent = numberFormatter.format(year);
        options.append(option);
      }
      menu.append(options);
      yearSlot.append(menu);
    }

    if (this.openMenu) {
      const selectedOption = this.container.querySelector<HTMLButtonElement>("[role='option'][aria-selected='true']");
      const menu = selectedOption?.closest<HTMLElement>(".zurvan-picker__menu");
      if (selectedOption && menu) {
        menu.scrollTop = selectedOption.offsetTop - menu.offsetTop - (menu.clientHeight - selectedOption.offsetHeight) / 2;
      }
    }
  }

  private renderCalendar(animationDirection = 0): void {
    if (!this.isOpen && !this.settings.alwaysOpen && this.settings.displayMode !== "inline") return;
    const slot = this.container.querySelector<HTMLElement>(".zurvan-picker__calendar-slot");
    if (!slot) return;
    const displayed = this.displayParts(this.displayedMonth);
    const calendar = renderCalendarMonth({
      year: displayed.year,
      month: displayed.month,
      today: this.today,
      activeDate: this.activeDate,
      selectedDate: this.settings.selectionMode === "range" ? null : this.selectedDate,
      selectedDates: this.settings.selectionMode === "multiple" ? this.selectedDates : [],
      locale: this.locale,
      numberingSystem: this.settings.numberingSystem,
      weekStartsOn: this.settings.weekStartsOn,
      highlightedWeekday: this.settings.highlightedWeekday,
      direction: this.settings.direction,
      layout: this.settings.layout,
      id: this.id,
      ...(this.settings.calendarSystem ? { calendarSystem: this.settings.calendarSystem } : {}),
      selectedRange: this.selectedRange,
      isDateDisabled: (date) => this.isDateDisabled(date),
    });
    if (animationDirection !== 0 && this.settings.animation !== "none") calendar.dataset["transition"] = animationDirection > 0 ? "next" : "previous";
    else if (this.settings.animation === "full") calendar.dataset["transition"] = "refresh";
    slot.replaceChildren(calendar);
    this.updateRangeSummary();
    this.container.querySelector<HTMLButtonElement>("[data-action='toggle']")?.setAttribute("aria-controls", this.id);
    slot.closest<HTMLElement>(".zurvan-picker__popover")?.classList.toggle("is-compact", this.settings.density === "compact");
  }

  private displayParts(date: CalendarDate): CalendarDate {
    return this.settings.calendarSystem === "persian" ? toPersianDate(date)
      : this.settings.calendarSystem === "islamic" ? toIslamicDate(date)
      : this.settings.calendarSystem === "hebrew" ? toHebrewDate(date) : date;
  }

  private monthStart(date: CalendarDate): CalendarDate {
    const parts = this.displayParts(date);
    return this.settings.calendarSystem === "persian" ? fromPersianDate(parts.year, parts.month, 1)
      : this.settings.calendarSystem === "islamic" ? fromIslamicDate(parts.year, parts.month, 1)
      : this.settings.calendarSystem === "hebrew" ? fromHebrewDate(parts.year, parts.month, 1) : createDate(parts.year, parts.month, 1);
  }

  private monthNames(): readonly string[] {
    if (this.settings.calendarSystem === "islamic") return islamicMonthNames(this.locale.code, this.displayParts(this.displayedMonth).year);
    if (this.settings.calendarSystem === "hebrew") return hebrewMonthNames(this.locale.code, this.displayParts(this.displayedMonth).year);
    if (this.settings.calendarSystem !== "persian") return this.locale.months;
    return this.locale.code.startsWith("fa") || this.locale.code.startsWith("ar")
      ? ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"]
      : ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"];
  }

  private parseDate(value: string): CalendarDate {
    const parsed = parseDateInput(value);
    if (!parsed) throw new RangeError("Date value must use YYYY-MM-DD format.");
    return parsed;
  }

  private parseInputValue(value: string): CalendarDate | null {
    if (this.settings.outputFormat === "day-number" && /^\d{1,2}$/.test(value.trim())) {
      try {
        const displayed = this.displayParts(this.displayedMonth);
        return this.settings.calendarSystem === "persian" ? fromPersianDate(displayed.year, displayed.month, Number(value))
          : this.settings.calendarSystem === "islamic" ? fromIslamicDate(displayed.year, displayed.month, Number(value))
          : this.settings.calendarSystem === "hebrew" ? fromHebrewDate(displayed.year, displayed.month, Number(value))
            : createDate(displayed.year, displayed.month, Number(value));
      } catch {
        return null;
      }
    }
    return parseDateInput(value, this.locale.code, this.settings.outputFormat === "custom" ? this.settings.customFormat : undefined, this.settings.calendarSystem);
  }

  private dateValue(date: CalendarDate): string {
    return `${date.year}-${String(date.month + 1).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
  }
}
