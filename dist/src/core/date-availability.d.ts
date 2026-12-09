import type { CalendarDate, DateAvailability, DateRange } from "./types.js";
export declare function isDateDisabled(date: CalendarDate, availability: DateAvailability): boolean;
export declare function rangeContainsDisabledDate(range: DateRange, predicate: (date: CalendarDate) => boolean): boolean;
export declare function rangeContainsUnavailableDate(range: DateRange, availability: DateAvailability): boolean;
//# sourceMappingURL=date-availability.d.ts.map