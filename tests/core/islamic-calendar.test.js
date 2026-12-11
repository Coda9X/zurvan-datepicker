import assert from "node:assert/strict";
import test from "node:test";
import { formatAccessibleDate } from "../../src/core/date-utils.js";
import { formatCustomDate, formatDate, parseDateInput } from "../../src/core/date-format.js";
import { createDate } from "../../src/core/date-utils.js";
import { daysInIslamicMonth, fromIslamicDate, islamicMonthNames, supportsIslamicCalendar, toIslamicDate } from "../../src/core/islamic-calendar.js";
import { arSA } from "../../src/locales/ar-SA.js";
import { enUS } from "../../src/locales/en-US.js";
test("Umm al-Qura conversion round-trips canonical UTC dates", () => {
    assert.equal(supportsIslamicCalendar(), true);
    const gregorian = createDate(2026, 0, 8);
    assert.deepEqual(toIslamicDate(gregorian), { year: 1447, month: 6, day: 19 });
    assert.deepEqual(fromIslamicDate(1447, 6, 19), gregorian);
});
test("Umm al-Qura month lengths and year boundary use published month starts", () => {
    const lengths = Array.from({ length: 12 }, (_, month) => daysInIslamicMonth(1447, month));
    assert.ok(lengths.every((days) => days === 29 || days === 30));
    assert.ok(lengths.reduce((sum, days) => sum + days, 0) === 354 || lengths.reduce((sum, days) => sum + days, 0) === 355);
    const lastDay = daysInIslamicMonth(1447, 11);
    assert.deepEqual(toIslamicDate(fromIslamicDate(1447, 11, lastDay)), { year: 1447, month: 11, day: lastDay });
    assert.deepEqual(toIslamicDate(fromIslamicDate(1448, 0, 1)), { year: 1448, month: 0, day: 1 });
    const shortMonth = lengths.findIndex((days) => days === 29);
    assert.ok(shortMonth >= 0);
    assert.throws(() => fromIslamicDate(1447, shortMonth, 30), RangeError);
    assert.throws(() => fromIslamicDate(1447, 12, 1), RangeError);
});
test("Islamic output and typed dates follow English, Persian, and Arabic locales", () => {
    const gregorian = createDate(2026, 0, 8);
    const english = formatDate(gregorian, "en-US", "localized", "latn", "islamic");
    const persian = formatDate(gregorian, "fa-IR", "localized", "locale", "islamic");
    const arabic = formatDate(gregorian, "ar-SA-u-ca-gregory", "localized", "locale", "islamic");
    assert.match(english, /Rajab/);
    assert.match(persian, /رجب/);
    assert.match(arabic, /رجب/);
    assert.deepEqual(parseDateInput("1447/07/19", "en-US", undefined, "islamic"), gregorian);
    assert.deepEqual(parseDateInput("۱۴۴۷/۰۷/۱۹", "fa-IR", undefined, "islamic"), gregorian);
    assert.deepEqual(parseDateInput("١٤٤٧/٠٧/١٩", "ar-SA-u-ca-gregory", undefined, "islamic"), gregorian);
    assert.equal(formatDate(gregorian, "ar-SA-u-ca-gregory", "numeric-slash", "locale", "islamic"), "١٤٤٧/٠٧/١٩");
    assert.equal(formatDate(gregorian, "fa-IR", "numeric-slash", "locale", "islamic"), "۱۴۴۷/۰۷/۱۹");
    assert.deepEqual(parseDateInput(english, "en-US", undefined, "islamic"), gregorian);
    assert.deepEqual(parseDateInput(persian, "fa-IR", undefined, "islamic"), gregorian);
    assert.deepEqual(parseDateInput(arabic, "ar-SA-u-ca-gregory", undefined, "islamic"), gregorian);
    assert.deepEqual(parseDateInput("1447 Rajab 19", "en-US", "YYYY MMMM D", "islamic"), gregorian);
    assert.equal(formatCustomDate(gregorian, "ar-SA-u-ca-gregory", "D MMMM YYYY", "locale", "islamic").includes("رجب"), true);
    assert.equal(islamicMonthNames("en-US").length, 12);
    assert.match(formatAccessibleDate(gregorian, "ar-SA-u-ca-gregory", "locale", "islamic"), /رجب/);
});
test("Arabic locale is RTL and translates every built-in English interface message", () => {
    assert.equal(arSA.direction, "rtl");
    assert.deepEqual(Object.keys(enUS.messages).filter((key) => !(key in arSA.messages)), []);
});
//# sourceMappingURL=islamic-calendar.test.js.map