import type { CalendarDate, DateOutputFormat } from "./types.js";
export declare function parseDateInput(value: string, locale?: string, customPattern?: string): CalendarDate | null;
export declare function toDateOnlyString(date: CalendarDate): string;
export declare function formatDate(date: CalendarDate, locale: string, format: DateOutputFormat): string;
export declare function formatCustomDate(date: CalendarDate, locale: string, pattern: string): string;
//# sourceMappingURL=date-format.d.ts.map