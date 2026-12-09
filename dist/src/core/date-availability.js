import { addDays, compareDates, weekday } from "./date-utils.js";
export function isDateDisabled(date, availability) {
    const day = weekday(date);
    if (availability.minDate && compareDates(date, availability.minDate) < 0)
        return true;
    if (availability.maxDate && compareDates(date, availability.maxDate) > 0)
        return true;
    if (availability.enabledWeekdays && !availability.enabledWeekdays.includes(day))
        return true;
    if (availability.disabledWeekdays?.includes(day))
        return true;
    const inRange = (range) => date.day >= range[0] && date.day <= range[1];
    if (availability.enabledDayRanges && !availability.enabledDayRanges.some(inRange))
        return true;
    if (availability.disabledDayRanges?.some(inRange))
        return true;
    if (availability.rules?.length) {
        const any = availability.ruleCombination === "any";
        let accepted = !any;
        for (const rule of availability.rules) {
            const within = rule.type === "weekday"
                ? rule.weekdays.includes(day)
                : date.day >= rule.startDay && date.day <= rule.endDay;
            const matches = rule.effect === "allow" ? within : !within;
            if (any && matches) {
                accepted = true;
                break;
            }
            if (!any && !matches) {
                accepted = false;
                break;
            }
        }
        if (!accepted)
            return true;
    }
    return false;
}
export function rangeContainsDisabledDate(range, predicate) {
    for (let cursor = range.start; compareDates(cursor, range.end) <= 0; cursor = addDays(cursor, 1)) {
        if (predicate(cursor))
            return true;
    }
    return false;
}
export function rangeContainsUnavailableDate(range, availability) {
    const [start, end] = compareDates(range.start, range.end) <= 0
        ? [range.start, range.end]
        : [range.end, range.start];
    if (availability.minDate && compareDates(start, availability.minDate) < 0)
        return true;
    if (availability.maxDate && compareDates(end, availability.maxDate) > 0)
        return true;
    const hasWeekdayRules = Boolean(availability.enabledWeekdays)
        || Boolean(availability.disabledWeekdays?.length)
        || Boolean(availability.rules?.some((rule) => rule.type === "weekday"));
    const hasDayRules = Boolean(availability.enabledDayRanges)
        || Boolean(availability.disabledDayRanges?.length)
        || Boolean(availability.rules?.some((rule) => rule.type === "day-of-month"));
    if (!hasWeekdayRules && !hasDayRules)
        return false;
    // Weekday and day-of-month rules repeat every 400 Gregorian years.
    const sampleEnd = end.year - start.year > 400 ? addDays(start, 146096) : end;
    return rangeContainsDisabledDate({ start, end: sampleEnd }, (date) => isDateDisabled(date, availability));
}
//# sourceMappingURL=date-availability.js.map