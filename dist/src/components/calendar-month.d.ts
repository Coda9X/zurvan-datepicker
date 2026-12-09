import type { CalendarDate, CalendarDirection, CalendarLayout, LocaleData } from "../core/types.js";
export interface CalendarMonthViewOptions {
    readonly year: number;
    readonly month: number;
    readonly today: CalendarDate;
    readonly activeDate: CalendarDate;
    readonly selectedDate: CalendarDate | null;
    readonly selectedDates?: readonly CalendarDate[];
    readonly selectedRange?: {
        readonly start: CalendarDate;
        readonly end: CalendarDate;
    } | null;
    readonly isDateDisabled?: (date: CalendarDate) => boolean;
    readonly locale: LocaleData;
    readonly weekStartsOn: number;
    readonly highlightedWeekday: number;
    readonly direction: CalendarDirection;
    readonly layout: CalendarLayout;
    readonly id: string;
}
export declare function renderCalendarMonth(options: CalendarMonthViewOptions): HTMLElement;
//# sourceMappingURL=calendar-month.d.ts.map