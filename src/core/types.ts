export interface CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export type CalendarDirection = "ltr" | "rtl";
export type CalendarLayout = "horizontal" | "vertical";
export type CalendarSystem = "gregorian" | "persian" | "islamic" | "hebrew" | "japanese";
export type DateOutputFormat = "localized" | "day-number" | "short-month" | "numeric-slash" | "numeric-dash" | "iso" | "unix-seconds" | "unix-milliseconds" | "custom";
export type CalendarDensity = "comfortable" | "compact";
export type AnimationMode = "performance" | "none" | "full";
export type PickerDisplayMode = "popover" | "inline";
export type DateSelectionMode = "single" | "range" | "multiple" | "week";
export type DisabledRangePolicy = "all-days" | "endpoints";
export type DateRangeShortcut = "this-week" | "last-30-days";
export type BuiltInLocaleCode = "en-US" | "fa-IR" | "ar-SA" | "he-IL" | "ja-JP";
export type NumberingSystem = "locale" | "latn";
export type ThemeName = "obsidian" | "slate" | "ocean" | "forest" | "sage" | "lavender" | "plum" | "rose" | "sand" | "copper" | "arctic" | "mono";
export type ColorMode = "dark" | "light";
export interface DateRange { readonly start: CalendarDate; readonly end: CalendarDate; }

export type DateAvailabilityRule =
  | { readonly type: "weekday"; readonly effect: "allow" | "block"; readonly weekdays: readonly number[] }
  | { readonly type: "day-of-month"; readonly effect: "allow" | "block"; readonly startDay: number; readonly endDay: number };

export interface DateAvailability {
  readonly disabledWeekdays?: readonly number[];
  readonly enabledWeekdays?: readonly number[];
  readonly disabledDayRanges?: readonly (readonly [number, number])[];
  readonly enabledDayRanges?: readonly (readonly [number, number])[];
  readonly minDate?: CalendarDate;
  readonly maxDate?: CalendarDate;
  readonly rules?: readonly DateAvailabilityRule[];
  readonly ruleCombination?: "all" | "any";
}

export interface DatePickerSettings {
  readonly calendarSystem?: CalendarSystem;
  readonly locale: LocaleData;
  readonly numberingSystem: NumberingSystem;
  readonly theme: ThemeName;
  readonly colorMode: ColorMode;
  readonly weekStartsOn: number;
  readonly highlightedWeekday: number;
  readonly direction: CalendarDirection;
  readonly layout: CalendarLayout;
  readonly outputFormat: DateOutputFormat;
  readonly customFormat: string;
  readonly density: CalendarDensity;
  readonly animation: AnimationMode;
  readonly displayMode: PickerDisplayMode;
  readonly selectionMode: DateSelectionMode;
  readonly availability: DateAvailability;
  readonly keepOpenUntilSelection: boolean;
  readonly alwaysOpen: boolean;
  readonly scrollNavigation: boolean;
  readonly dragToSelectRange: boolean;
  readonly doubleClickToSelectRange: boolean;
  readonly allowInput: boolean;
  readonly showClearButton: boolean;
  readonly inputName: string;
  readonly secondaryInputEnabled: boolean;
  readonly secondaryInputName: string;
  readonly secondaryOutputFormat: DateOutputFormat;
  readonly secondaryCustomFormat: string;
  readonly required: boolean;
  readonly disabledRangePolicy: DisabledRangePolicy;
  readonly enableShortcuts: boolean;
  readonly rangeShortcuts: readonly DateRangeShortcut[];
}

export interface CalendarCell {
  readonly date: CalendarDate;
  readonly isCurrentMonth: boolean;
  readonly isToday: boolean;
  readonly isSelected: boolean;
  readonly isDisabled: boolean;
}

export interface CalendarMonth {
  readonly year: number;
  readonly month: number;
  readonly weekStartsOn: number;
  readonly cells: readonly CalendarCell[];
}

export interface LocaleData {
  readonly code: string;
  readonly direction: CalendarDirection;
  readonly highlightedWeekday: number;
  readonly messages: Readonly<Record<string, string>>;
  readonly months: readonly string[];
  readonly weekdays: readonly {
    readonly short: string;
    readonly long: string;
  }[];
  readonly weekStartsOn: number;
  readonly actions: {
    readonly previousMonth: string;
    readonly nextMonth: string;
    readonly cancel: string;
    readonly confirm: string;
    readonly startDate: string;
    readonly endDate: string;
    readonly calendar: string;
    readonly today: string;
    readonly outsideMonth: string;
  };
}
