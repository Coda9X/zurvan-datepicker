import type { CalendarDate } from "./types.js";
export declare function createDate(year: number, month: number, day: number): CalendarDate;
export declare function fromDate(date: Date): CalendarDate;
export declare function toDate(date: CalendarDate): Date;
export declare function toUTCDate(date: CalendarDate): Date;
export declare function dateKey(date: CalendarDate): number;
export declare function compareDates(left: CalendarDate, right: CalendarDate): number;
export declare function addDays(date: CalendarDate, amount: number): CalendarDate;
export declare function addMonths(date: CalendarDate, amount: number): CalendarDate;
export declare function startOfMonth(date: CalendarDate): CalendarDate;
export declare function daysInMonth(year: number, month: number): number;
export declare function weekday(date: CalendarDate): number;
export declare function formatAccessibleDate(date: CalendarDate, locale: string): string;
//# sourceMappingURL=date-utils.d.ts.map