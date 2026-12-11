import { compareDates, formatAccessibleDate, weekday } from "../core/date-utils.js";
import { createCalendarMonth } from "../core/calendar-grid.js";
import { orderCalendarCells } from "../core/calendar-layout.js";
import { toPersianDate } from "../core/persian-calendar.js";
import { islamicMonthNames, toIslamicDate } from "../core/islamic-calendar.js";
import { hebrewMonthNames, toHebrewDate } from "../core/hebrew-calendar.js";
import type { CalendarDate, CalendarDirection, CalendarLayout, CalendarSystem, LocaleData } from "../core/types.js";

export interface CalendarMonthViewOptions {
  readonly year: number;
  readonly month: number;
  readonly today: CalendarDate;
  readonly activeDate: CalendarDate;
  readonly selectedDate: CalendarDate | null;
  readonly selectedDates?: readonly CalendarDate[];
  readonly selectedRange?: { readonly start: CalendarDate; readonly end: CalendarDate } | null;
  readonly isDateDisabled?: (date: CalendarDate) => boolean;
  readonly locale: LocaleData;
  readonly numberingSystem?: "locale" | "latn";
  readonly weekStartsOn: number;
  readonly highlightedWeekday: number;
  readonly direction: CalendarDirection;
  readonly layout: CalendarLayout;
  readonly id: string;
  readonly calendarSystem?: CalendarSystem;
}

export function renderCalendarMonth(options: CalendarMonthViewOptions): HTMLElement {
  const calendar = createCalendarMonth({
    year: options.year,
    month: options.month,
    today: options.today,
    weekStartsOn: options.weekStartsOn,
    selectedDate: options.selectedDate,
    ...(options.isDateDisabled ? { isDateDisabled: options.isDateDisabled } : {}),
    ...(options.calendarSystem ? { calendarSystem: options.calendarSystem } : {}),
  });
  const section = document.createElement("section");
  section.className = `zurvan-calendar is-${options.layout}`;
  section.dir = options.direction;
  section.setAttribute("role", "group");
  const persianMonths = options.locale.code.startsWith("fa") || options.locale.code.startsWith("ar")
    ? ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"]
    : options.locale.code.startsWith("he") ? ["פרוורדין", "אורדיבהשת", "חורדאד", "תיר", "מורדאד", "שהריוור", "מהר", "אבאן", "אזר", "די", "בהמן", "אספנד"]
    : ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"];
  const monthLabel = options.calendarSystem === "persian" ? persianMonths[options.month]
    : options.calendarSystem === "islamic" ? islamicMonthNames(options.locale.code, options.year)[options.month]
      : options.calendarSystem === "hebrew" ? hebrewMonthNames(options.locale.code, options.year)[options.month]
      : options.locale.months[options.month];
  const accessibleMonth = `${monthLabel} ${options.year}`;
  section.setAttribute("aria-label", accessibleMonth);
  const header = document.createElement("div");
  header.className = "zurvan-calendar__weekdays";
  if (options.direction === "rtl") header.style.direction = "rtl";
  for (let index = 0; index < 7; index += 1) {
    const weekday = options.locale.weekdays[(index + options.weekStartsOn) % 7];
    const label = document.createElement("span");
    label.className = "zurvan-calendar__weekday";
    const weekdayIndex = (index + options.weekStartsOn) % 7;
    label.dataset["weekday"] = String(weekdayIndex);
    if (weekdayIndex === options.highlightedWeekday) label.classList.add("is-highlighted");
    label.textContent = weekday?.short ?? "";
    label.setAttribute("aria-label", weekday?.long ?? "");
    header.append(label);
  }
  const grid = document.createElement("div");
  grid.className = "zurvan-calendar__days";
  grid.id = options.id;
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", accessibleMonth);
  const visualCells = orderCalendarCells(calendar.cells, options.layout);
  const numberFormatter = new Intl.NumberFormat(options.locale.code, { useGrouping: false, ...(options.numberingSystem === "latn" ? { numberingSystem: "latn" } : {}) });
  for (const cell of visualCells) {
    const button = document.createElement("button");
    const rangeSelected = options.selectedRange !== undefined && options.selectedRange !== null
      && compareDates(cell.date, options.selectedRange.start) >= 0
      && compareDates(cell.date, options.selectedRange.end) <= 0;
    const selected = cell.isSelected || rangeSelected || options.selectedDates?.some((date) => compareDates(date, cell.date) === 0) === true;
    button.type = "button";
    button.className = "zurvan-day";
    if (!cell.isCurrentMonth) button.classList.add("is-outside");
    if (cell.isToday) button.classList.add("is-today");
    if (selected) button.classList.add("is-selected");
    const range = options.selectedRange;
    if (range) {
      const low = compareDates(range.start, range.end) <= 0 ? range.start : range.end;
      const high = low === range.start ? range.end : range.start;
      if (compareDates(cell.date, low) >= 0 && compareDates(cell.date, high) <= 0) button.classList.add("is-range");
      if (compareDates(cell.date, low) === 0) button.classList.add("is-range-start");
      if (compareDates(cell.date, high) === 0) button.classList.add("is-range-end");
    }
    button.disabled = cell.isDisabled;
    button.tabIndex = compareDates(cell.date, options.activeDate) === 0 ? 0 : -1;
    button.dataset["date"] = `${cell.date.year}-${String(cell.date.month + 1).padStart(2, "0")}-${String(cell.date.day).padStart(2, "0")}`;
    button.dataset["weekday"] = String(weekday(cell.date));
    if (weekday(cell.date) === options.highlightedWeekday) button.classList.add("is-highlighted-weekday");
    const displayedDay = options.calendarSystem === "persian" ? toPersianDate(cell.date).day
      : options.calendarSystem === "islamic" ? toIslamicDate(cell.date).day
        : options.calendarSystem === "hebrew" ? toHebrewDate(cell.date).day : cell.date.day;
    button.textContent = numberFormatter.format(displayedDay);
    button.setAttribute("aria-pressed", String(selected));
    const states = [
      cell.isToday ? options.locale.actions.today : "",
      !cell.isCurrentMonth ? options.locale.actions.outsideMonth : "",
    ].filter(Boolean);
    button.setAttribute("aria-label", [formatAccessibleDate(cell.date, options.locale.code, options.numberingSystem, options.calendarSystem), ...states].join(", "));
    grid.append(button);
  }
  section.append(header, grid);
  return section;
}
