import type { CalendarDate, CalendarMonth } from "./types.js";
export interface CalendarGridOptions {
    readonly year: number;
    readonly month: number;
    readonly today: CalendarDate;
    readonly weekStartsOn: number;
    readonly selectedDate?: CalendarDate | null;
    readonly isDateDisabled?: (date: CalendarDate) => boolean;
}
export declare function createCalendarMonth(options: CalendarGridOptions): CalendarMonth;
//# sourceMappingURL=calendar-grid.d.ts.map